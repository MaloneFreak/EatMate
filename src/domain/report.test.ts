import { describe, expect, it } from 'vitest';
import type { Clock } from './dates';
import { buildDemoMeals } from './demo';
import { insightText, reportToAIPrompt, reportToMarkdown } from './exportText';
import { FoodIndex } from './foodIndex';
import { periodEndingOn } from './periods';
import { buildReport } from './report';
import type { Meal } from './types';
import { createFormat } from '../i18n/format';
import { messagesFor } from '../i18n/messages';

const index = new FoodIndex();
const pt = { t: messagesFor('pt'), f: createFormat('pt-BR'), index };
const period = { start: '2026-10-12', end: '2026-10-18' };

describe('buildReport', () => {
  const meals = buildDemoMeals('2026-10-18', index);
  const report = buildReport({ meals, index, period, profileName: 'Pedro' });

  it('resume o período', () => {
    expect(report.totalDays).toBe(7);
    expect(report.registeredDays).toBe(7);
    expect(report.mealsCount).toBe(30);
    expect(report.days).toHaveLength(7);
    expect(report.score?.grade).toMatch(/[A-E]/);
    expect(report.previous).toBeNull();
  });

  it('conta os marcadores de consumo', () => {
    const feijao = report.markers.find((m) => m.key === 'feijao')!;
    expect(feijao.days).toBe(7);
    const adocadas = report.markers.find((m) => m.key === 'adocadas')!;
    expect(adocadas.count).toBeGreaterThan(0);
  });

  it('gera destaques positivos e de atenção', () => {
    expect(report.positives.length).toBeGreaterThan(0);
    expect(report.attention.length).toBeGreaterThan(0);
    expect(report.attention.map((i) => i.key)).toContain('sugary');
    const texts = report.attention.map((i) => insightText(i, pt.t, pt.f));
    expect(texts.join(' ')).toMatch(/bebidas adoçadas/i);
  });

  it('usa as mesmas porções de frutas e verduras na nota e no resumo', () => {
    expect(report.fruitsAndVegetablesPerDay).toBeCloseTo(report.score!.facts.fvPerDay);
  });

  it('no relatório ao vivo, a nota de hoje só cobra as refeições que já passaram', () => {
    const morning = meals.filter((m) => m.date !== period.end || m.type === 'cafe_manha');
    const build = (clock?: Clock) =>
      buildReport({
        meals: morning,
        index,
        period,
        profileName: 'Pedro',
        ...(clock ? { clock } : {}),
      });
    const live = build({ today: period.end, now: '08:30' });
    const full = build();
    expect(live.days[6]!.score!).toBeGreaterThan(full.days[6]!.score!);
    expect(live.days.slice(0, 6)).toEqual(full.days.slice(0, 6));
    // Na nota dos 7 dias também: nem as metas nem o destaque de refeições cobram o resto de hoje.
    expect(live.score!.total).toBeGreaterThan(full.score!.total);
    expect(live.score!.facts.mainMealsShare).toBeGreaterThan(full.score!.facts.mainMealsShare);
    // À noite, com tudo registrado, é a mesma conta de um dia completo.
    const whole = { meals, index, period, profileName: 'Pedro' };
    expect(buildReport({ ...whole, clock: { today: period.end, now: '21:00' } })).toEqual(
      buildReport(whole),
    );
  });

  it('o jantar que ainda não aconteceu não conta como refeição sem registro', () => {
    const without = (type: string, ...dates: string[]) =>
      meals.filter((m) => m.type !== type || !dates.includes(m.date));
    const skipped = (now: string) =>
      buildReport({
        meals: without('jantar', '2026-10-13', '2026-10-15', period.end),
        index,
        period,
        profileName: '',
        clock: { today: period.end, now },
      }).attention.find((i) => i.key === 'skipped_meals')?.n;
    expect(skipped('15:00')).toBeUndefined();
    // No dia seguinte, o jantar de ontem ficou mesmo sem registro.
    expect(
      buildReport({
        meals: without('jantar', '2026-10-13', '2026-10-15', period.end),
        index,
        period,
        profileName: '',
        clock: { today: '2026-10-19', now: '08:00' },
      }).attention.find((i) => i.key === 'skipped_meals')?.n,
    ).toBe(3);
  });

  it('comendo igual toda semana, registrar o café da manhã não derruba a nota', () => {
    const weeks = ['2026-10-11', '2026-10-18'].flatMap((end) =>
      buildDemoMeals(end, index).map((m) => ({ ...m, id: `${end}-${m.id}` })),
    );
    const total = (list: Meal[], end: string, clock: Clock) =>
      buildReport({ meals: list, index, period: periodEndingOn(end), profileName: '', clock })
        .score!.total;
    const changes = [12, 13, 14, 15, 16, 17, 18].map((day) => {
      const clock = { today: `2026-10-${day}`, now: '08:30' };
      const before = weeks.filter((m) => m.date < clock.today);
      const breakfast = weeks.filter((m) => m.date === clock.today && m.type === 'cafe_manha');
      return (
        total([...before, ...breakfast], clock.today, clock) -
        total(before, `2026-10-${day - 1}`, clock)
      );
    });
    // O dia que sai da conta e o café de hoje mexem um pouco na nota, para cima ou para baixo.
    const average = changes.reduce((sum, c) => sum + c, 0) / changes.length;
    expect(Math.abs(average)).toBeLessThan(0.5);
    expect(Math.min(...changes)).toBeGreaterThanOrEqual(-2);
  });

  it('considera a quantidade digitada na nota do dia', () => {
    const total = (quantity?: string) =>
      buildReport({
        meals: [
          {
            id: 'm1',
            date: '2026-10-15',
            type: 'almoco',
            items: [
              { id: 'a', name: 'Arroz', foodId: 'arroz' },
              { id: 'b', name: 'Coca', foodId: 'refrigerante', ...(quantity ? { quantity } : {}) },
            ],
            createdAt: 0,
            updatedAt: 0,
          },
        ],
        index,
        period,
        profileName: '',
      }).days.find((d) => d.date === '2026-10-15')!.score!;
    expect(total('1 lata')).toBe(total());
    expect(total('3 latas')).toBeLessThan(total());
  });

  it('temperos não contam como dia com verdura', () => {
    const seasoned = buildReport({
      meals: [
        {
          id: 'm1',
          date: '2026-10-15',
          type: 'almoco',
          items: [
            { id: 'a', name: 'Frango', foodId: 'frango' },
            { id: 'b', name: 'Alho', foodId: 'alho' },
          ],
          createdAt: 0,
          updatedAt: 0,
        },
      ],
      index,
      period,
      profileName: '',
    });
    expect(seasoned.markers.find((m) => m.key === 'verduras')!.days).toBe(0);
    expect(seasoned.fruitsAndVegetablesPerDay).toBe(0);
  });

  it('lista os alimentos mais frequentes', () => {
    expect(report.topFoods[0]).toMatchObject({ name: 'Arroz', grade: 'A' });
  });

  it('compara com o período anterior quando há dados', () => {
    const previousWeek = buildDemoMeals('2026-10-11', index).map((m) => ({
      ...m,
      id: `prev-${m.id}`,
    }));
    const withPrevious = buildReport({
      meals: [...meals, ...previousWeek],
      index,
      period,
      profileName: 'Pedro',
    });
    expect(withPrevious.previous).toMatchObject({ startDate: '2026-10-05', endDate: '2026-10-11' });
    expect(withPrevious.score?.total).toBe(report.score?.total);
  });

  it('marca dias sem registro e itens não reconhecidos', () => {
    const few: Meal[] = [
      {
        id: 'm1',
        date: '2026-10-15',
        type: 'almoco',
        items: [
          { id: 'a', name: 'Arroz', foodId: 'arroz' },
          { id: 'b', name: 'Xpto' },
        ],
        createdAt: 0,
        updatedAt: 0,
      },
    ];
    const r = buildReport({ meals: few, index, period, profileName: '' });
    expect(r.registeredDays).toBe(1);
    expect(r.unclassified).toEqual(['Xpto']);
    expect(r.days.filter((d) => d.mealsCount === 0)).toHaveLength(6);
    expect(r.attention).toContainEqual({ key: 'incomplete', n: 1, of: 7 });
    expect(insightText({ key: 'incomplete', n: 1, of: 7 }, pt.t, pt.f)).toMatch(
      /registrou 1 dia de 7/,
    );
  });

  it('suplementos aparecem na contagem por grupo, mas não entram em mais nada', () => {
    const log = (id: string, date: string, foods: string[]): Meal => ({
      id,
      date,
      type: 'cafe_manha',
      items: foods.map((foodId, i) => ({ id: `${id}${i}`, name: foodId, foodId })),
      createdAt: 0,
      updatedAt: 0,
    });
    const build = (meals: Meal[]) => buildReport({ meals, index, period, profileName: 'Pedro' });
    const plain = build([log('a', '2026-10-13', ['banana', 'aveia'])]);
    const report = build([
      log('a', '2026-10-13', ['banana', 'aveia', 'creatina']),
      // Dia só com suplemento: não é um dia com refeição.
      log('b', '2026-10-14', ['creatina']),
    ]);
    expect(report.score).toEqual(plain.score);
    expect(report.registeredDays).toBe(1);
    expect(report.unclassified).toEqual([]);
    expect(report.classifiedCount).toBe(2);
    expect(report.topFoods).toEqual(plain.topFoods);
    expect(report.gradeDistribution).toEqual(plain.gradeDistribution);
    expect(report.novaDistribution).toEqual(plain.novaDistribution);
    expect(report.mealRegularity).toEqual(plain.mealRegularity);
    expect(report.groups.find((g) => g.group === 'suplementos')).toMatchObject({ count: 2 });
  });

  it('funciona sem nenhum registro', () => {
    const empty = buildReport({ meals: [], index, period, profileName: 'Pedro' });
    expect(empty.score).toBeNull();
    expect(empty.positives).toEqual([]);
    expect(reportToMarkdown(empty, pt)).toContain('sem dados suficientes');
  });
});

describe('exportação', () => {
  const report = buildReport({
    meals: buildDemoMeals('2026-10-18', index),
    index,
    period,
    profileName: 'Pedro',
  });

  it('gera Markdown com o diário completo', () => {
    const md = reportToMarkdown(report, pt);
    expect(md).toContain('# Relatório alimentar — EatMate');
    expect(md).toContain('**Nome:** Pedro');
    expect(md).toContain('12/10/2026 a 18/10/2026');
    expect(md).toContain(`- ${insightText(report.positives[0]!, pt.t, pt.f)}`);
    expect(md).toContain('## Diário alimentar');
    expect(md).toContain('Pão integral [A]');
    expect(md).toContain('Domingo, 18 de outubro');
  });

  it('gera um pedido pronto para IA', () => {
    const prompt = reportToAIPrompt(report, pt);
    expect(prompt).toMatch(/^Olá! Sou Pedro/);
    expect(prompt).toContain('cultura alimentar brasileira');
    expect(prompt).toContain('## Diário alimentar');
  });
});

it('gera o texto no idioma escolhido', () => {
  const en = new FoodIndex([], 'en');
  const data = buildReport({
    meals: buildDemoMeals('2026-10-18', en),
    index: en,
    period,
    profileName: '',
  });
  const md = reportToMarkdown(data, { t: messagesFor('en'), f: createFormat('en-US'), index: en });
  expect(md).toContain('Brown rice');
  const de = new FoodIndex([], 'de');
  const deMd = reportToMarkdown(data, {
    t: messagesFor('de'),
    f: createFormat('de-DE'),
    index: de,
  });
  expect(deMd).toContain('Nachmittagssnack');
  expect(deMd).not.toContain('\u00ad');
  const same = buildReport({
    meals: buildDemoMeals('2026-10-18', index),
    index,
    period,
    profileName: '',
  });
  expect(data.score?.total).toBe(same.score?.total);
});

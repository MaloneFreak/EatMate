import { describe, expect, it } from 'vitest';
import { FoodIndex } from './foodIndex';
import { gradeFromScore } from './grades';
import { parseFoodText } from './parser';
import { mainMealsSoFar } from './meals';
import { computeScore, mealQuality, varietyTarget, type ScoreDay } from './scoring';
import type { MealType } from './types';

const index = new FoodIndex();

const items = (text: string) =>
  parseFoodText(text, index).map(({ foodId, quantity }) => ({
    food: index.get(foodId),
    quantity,
  }));

/** Monta dias de teste a partir de texto: [[tipo, "arroz, feijão"], ...] por dia. */
function days(...spec: [MealType, string][][]): ScoreDay[] {
  return spec.map((meals, i) => ({
    date: `2026-10-${String(10 + i).padStart(2, '0')}`,
    meals: meals.map(([type, text]) => ({
      type,
      items: items(text),
    })),
  }));
}

const repeat = <T>(n: number, value: T): T[] => Array.from({ length: n }, () => value);

describe('gradeFromScore', () => {
  it('converte pontos em letras', () => {
    expect(gradeFromScore(100)).toBe('A');
    expect(gradeFromScore(85)).toBe('A');
    expect(gradeFromScore(84)).toBe('B');
    expect(gradeFromScore(70)).toBe('B');
    expect(gradeFromScore(69)).toBe('C');
    expect(gradeFromScore(55)).toBe('C');
    expect(gradeFromScore(40)).toBe('D');
    expect(gradeFromScore(39)).toBe('E');
    expect(gradeFromScore(0)).toBe('E');
  });
});

describe('computeScore', () => {
  it('retorna null sem dados', () => {
    expect(computeScore([])).toBeNull();
    expect(computeScore([{ date: '2026-10-10', meals: [] }])).toBeNull();
    expect(computeScore(days([['almoco', 'xpto desconhecido']]))).toBeNull();
  });

  it('dá A para uma alimentação equilibrada e variada', () => {
    const healthy = days(
      [
        ['cafe_manha', 'café, pão integral, ovo mexido, mamão'],
        ['almoco', 'arroz, feijão, frango grelhado, alface, tomate, cenoura'],
        ['cafe_tarde', 'iogurte natural, banana'],
        ['jantar', 'sopa de legumes, brócolis, abobrinha'],
      ],
      [
        ['cafe_manha', 'café com leite, tapioca, melão'],
        ['almoco', 'arroz integral, lentilha, peixe assado, beterraba, couve, laranja'],
        ['cafe_tarde', 'maçã, castanhas'],
        ['jantar', 'omelete, salada, batata-doce, pepino'],
      ],
      [
        ['cafe_manha', 'café, cuscuz, ovo, abacaxi'],
        ['almoco', 'arroz, feijão, carne moída, chuchu, repolho, quiabo'],
        ['cafe_tarde', 'uva, aveia'],
        ['jantar', 'frango, mandioca, espinafre, tomate'],
      ],
    );
    const result = computeScore(healthy)!;
    expect(result.grade).toBe('A');
    expect(result.total).toBeGreaterThanOrEqual(85);
  });

  it('dá D ou E para uma alimentação baseada em ultraprocessados', () => {
    const junk = days(
      ...repeat(3, [
        ['cafe_manha', 'achocolatado, biscoito recheado'],
        ['almoco', 'x-burguer, batata frita, refrigerante'],
        ['cafe_tarde', 'salgadinho, refrigerante'],
        ['jantar', 'pizza, refrigerante'],
      ] as [MealType, string][]),
    );
    const result = computeScore(junk)!;
    expect(['D', 'E']).toContain(result.grade);
    expect(result.total).toBeLessThan(40);
  });

  it('dá B para o "prato feito" tradicional sem muitas frutas', () => {
    const traditional = days(
      ...repeat(7, [
        ['cafe_manha', 'café com leite, pão francês, manteiga'],
        ['almoco', 'arroz, feijão, bife, salada'],
        ['cafe_tarde', 'banana'],
        ['jantar', 'arroz, feijão, frango, salada'],
      ] as [MealType, string][]),
    );
    const result = computeScore(traditional)!;
    expect(result.grade).toBe('B');
  });

  it('penaliza refeições principais faltando', () => {
    const full = computeScore(
      days([
        ['cafe_manha', 'café, pão'],
        ['almoco', 'arroz, feijão'],
        ['jantar', 'sopa'],
      ]),
    )!;
    const partial = computeScore(days([['almoco', 'arroz, feijão, café, pão, sopa']]))!;
    const regularity = (r: typeof full) =>
      r.components.find((c) => c.key === 'regularidade')!.score;
    expect(regularity(full)).toBe(100);
    expect(regularity(partial)).toBe(33);
  });

  it('ignora itens não reconhecidos', () => {
    const withUnknown = computeScore(days([['almoco', 'arroz, feijão, xpto']]))!;
    const without = computeScore(days([['almoco', 'arroz, feijão']]))!;
    expect(withUnknown.total).toBe(without.total);
  });

  it('água e café têm meio peso na média', () => {
    const quality = (text: string) =>
      computeScore(days([['almoco', text]]))!.components.find((c) => c.key === 'qualidade')!.score;
    // refrigerante (E = 0) + água (A = 100, peso 0,5) → 33
    expect(quality('refrigerante, água')).toBe(33);
  });

  describe('porções', () => {
    const lunch = (text: string) =>
      computeScore(
        days([
          ['cafe_manha', 'pão com ovo e café'],
          ['almoco', `arroz, feijão, frango, ${text}`],
          ['jantar', 'sopa'],
        ]),
      )!;

    it('o mesmo prato tem quase a mesma nota, escrito com mais ou menos detalhe', () => {
      const short = lunch('salada').total;
      const detailed = lunch('alface, tomate, cebola, cenoura, pepino').total;
      expect(detailed).toBeGreaterThanOrEqual(short);
      expect(detailed - short).toBeLessThanOrEqual(4);
    });

    it('quanto mais ultraprocessado, menor a nota', () => {
      const [one, two, six] = ['1 lata', '2 latas', '6 latas'].map(
        (quantity) => lunch(`salada, ${quantity} de refrigerante`).total,
      );
      expect(two).toBeLessThan(one!);
      expect(six).toBeLessThan(two!);
    });

    it('temperos não contam para a meta de frutas e verduras', () => {
      expect(lunch('alho, cebola, salsinha').facts.fvPerDay).toBe(0);
    });

    it('beber mais água não melhora uma alimentação ruim', () => {
      const junk = (water: string) =>
        computeScore(days([['almoco', `x-burguer, batata frita, refrigerante, ${water}`]]))!.total;
      expect(junk('8 copos de água')).toBe(junk('água'));
    });
  });

  it('meta de variedade cresce com os dias', () => {
    expect(varietyTarget(1)).toBe(8);
    expect(varietyTarget(3)).toBe(12);
    expect(varietyTarget(7)).toBe(20);
    expect(varietyTarget(30)).toBe(20);
  });
});

describe('suplementos', () => {
  const plate = 'arroz, feijão, frango, salada, banana';

  it('não mudam a nota nem a variedade', () => {
    const plain = computeScore(days([['almoco', plate]]));
    const withSupplements = computeScore(
      days([['almoco', `${plate}, creatina, 5 g de colágeno, 2 cápsulas de ômega 3`]]),
    );
    expect(withSupplements).toEqual(plain);
    expect(mealQuality(items(`${plate}, creatina`))).toBe(mealQuality(items(plate)));
  });

  it('sozinhos não têm nota', () => {
    expect(mealQuality(items('creatina'))).toBeNull();
    expect(computeScore(days([['cafe_manha', 'creatina']]))).toBeNull();
  });
});

describe('mealQuality', () => {
  it('considera as quantidades', () => {
    expect(mealQuality(items('arroz, feijão, 1 lata de refrigerante'))).toBe('B');
    expect(mealQuality(items('arroz, feijão, 4 latas de refrigerante'))).toBe('D');
  });

  it('retorna null sem alimentos reconhecidos', () => {
    expect(mealQuality([])).toBeNull();
    expect(mealQuality(items('xpto'))).toBeNull();
  });
});

describe('nota do dia em andamento', () => {
  const today = '2026-10-10';
  const day = (entries: [MealType, string][], now: string, date = today) =>
    computeScore([
      {
        ...days(entries)[0]!,
        ...(date === today
          ? {
              dueMeals: mainMealsSoFar(
                entries.map(([type]) => type),
                now,
              ),
            }
          : {}),
      },
    ])!;
  const breakfast: [MealType, string] = ['cafe_manha', 'café com leite, pão integral, mamão'];
  const lunch: [MealType, string] = ['almoco', 'arroz, feijão, frango, salada'];
  const dinner: [MealType, string] = ['jantar', 'sopa, torrada'];

  it('um bom café da manhã não perde pontos pelo que ainda não aconteceu', () => {
    expect(day([breakfast], '08:00').grade).toBe('A');
    expect(day([breakfast], '08:00', '2026-10-09').grade).toBe('C');
  });

  it('um café da manhã ruim continua com nota ruim', () => {
    expect(day([['cafe_manha', 'achocolatado, bolacha recheada']], '08:00').grade).toBe('E');
  });

  it('com o jantar registrado, é a mesma nota do dia completo', () => {
    const meals = [breakfast, lunch, dinner];
    expect(day(meals, '20:00')).toEqual(day(meals, '20:00', '2026-10-09'));
  });

  it('a refeição esquecida só pesa quando a hora dela passa', () => {
    const regularity = (now: string) =>
      day([breakfast], now).components.find((c) => c.key === 'regularidade')!.score;
    expect(regularity('14:00')).toBe(100);
    expect(regularity('19:00')).toBe(50);
  });

  it('numa semana, hoje pesa só pelo que já passou', () => {
    const full: [MealType, string][] = [breakfast, lunch, dinner];
    const week = days(full, full, full, full, full, full, [breakfast]);
    const score = (dueMeals?: MealType[]) =>
      computeScore(week.map((d, i) => (i === 6 && dueMeals ? { ...d, dueMeals } : d)))!;
    // 6 dias e um terço: 19 refeições principais, e porções por dia na mesma medida.
    const morning = score(['cafe_manha']);
    expect(morning.facts.mainMealsShare).toBe(1);
    expect(score().facts.mainMealsShare).toBeCloseTo(19 / 21);
    expect(morning.facts.fvPerDay * (19 / 3)).toBeCloseTo(score().facts.fvPerDay * 7);
    expect(morning.facts.varietyTarget).toBe(18);
    // Pular o café pesa uma refeição em 19, e não o dia inteiro.
    const skipped = days(full, full, full, full, full, full, [lunch]);
    skipped[6]!.dueMeals = ['cafe_manha', 'almoco'];
    expect(computeScore(skipped)!.facts.mainMealsShare).toBeCloseTo(19 / 20);
  });
});

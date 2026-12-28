import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays } from '../domain/dates';
import { FoodIndex } from '../domain/foodIndex';
import { CLASSIFY_OPTIONS } from '../domain/groups';
import { buildReport } from '../domain/report';
import { readName, rereadings, unknownNames } from '../domain/reread';
import type { WeeklyGoal } from '../domain/types';
import {
  BACKUP_LIMITS,
  BackupError,
  exportBackup,
  importBackup,
  parseBackup,
  readBackupFile,
} from './backup';
import { db } from './db';
import { readMirror } from './mirror';
import {
  applyRereadings,
  classifyFood,
  clearAllData,
  deleteMeal,
  deleteReport,
  ensureWeeklyReports,
  getSettings,
  isReportStale,
  leaveUnknown,
  migrateReports,
  regenerateReport,
  saveMeal,
  saveProfileName,
  saveReportForPeriod,
  setFavorite,
  syncWithMirror,
  updateSettings,
} from './repo';

async function logDays(start: string, count: number, text = 'Arroz') {
  for (let i = 0; i < count; i++) {
    await saveMeal({
      date: addDays(start, i),
      type: 'almoco',
      items: [{ name: text, foodId: 'arroz' }],
    });
  }
}

beforeEach(async () => {
  await clearAllData();
});

describe('relatórios semanais automáticos', () => {
  it('só começam depois de 7 dias registrados', async () => {
    await logDays('2026-10-01', 6);
    expect(await ensureWeeklyReports('2026-10-20')).toHaveLength(0);
    await logDays('2026-10-07', 1);
    const created = await ensureWeeklyReports('2026-10-20');
    expect(created.map((r) => [r.weekNumber, r.startDate, r.endDate])).toEqual([
      [1, '2026-10-01', '2026-10-07'],
    ]);
    expect((await getSettings()).weekAnchor).toBe('2026-10-01');
  });

  it('não duplica e não recria relatórios excluídos', async () => {
    await saveProfileName('Pedro');
    await logDays('2026-10-01', 14);
    expect(await ensureWeeklyReports('2026-10-15')).toHaveLength(2);
    expect(await ensureWeeklyReports('2026-10-15')).toHaveLength(0);
    const first = (await db.reports.toArray()).find((r) => r.weekNumber === 1)!;
    expect(first.data.profileName).toBe('Pedro');
    await deleteReport(first.id);
    expect(await ensureWeeklyReports('2026-10-15')).toHaveLength(0);
    expect(await db.reports.count()).toBe(1);
  });

  it('detecta relatório desatualizado e gera novamente', async () => {
    await logDays('2026-10-01', 7);
    const [report] = await ensureWeeklyReports('2026-10-08');
    const index = new FoodIndex();
    expect(isReportStale(report!, await db.meals.toArray(), index)).toBe(false);

    await saveMeal({
      date: '2026-10-03',
      type: 'jantar',
      items: [{ name: 'Refrigerante', foodId: 'refrigerante' }],
    });
    expect(isReportStale(report!, await db.meals.toArray(), index)).toBe(true);

    const regenerated = await regenerateReport(report!.id);
    expect(regenerated?.id).toBe(report!.id);
    expect(regenerated?.weekNumber).toBe(1);
    expect(isReportStale(regenerated!, await db.meals.toArray(), index)).toBe(false);
    expect(regenerated?.data.mealsCount).toBe(8);
  });

  it('salvar um período existente atualiza em vez de duplicar', async () => {
    await logDays('2026-10-01', 7);
    const period = { start: '2026-10-02', end: '2026-10-08' };
    const a = await saveReportForPeriod(period);
    const b = await saveReportForPeriod(period);
    expect(a.id).toBe(b.id);
    expect(a.kind).toBe('personalizado');
    expect(await db.reports.count()).toBe(1);
  });
});

describe('relatório salvo com o dia em andamento', () => {
  afterEach(() => void vi.useRealTimers());

  it('guarda a nota que estava na tela', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 9, 7, 8, 30) });
    // Seis dias completos e, hoje, só o café da manhã.
    for (const day of [1, 2, 3, 4, 5, 6, 7]) {
      for (const type of ['cafe_manha', 'almoco', 'jantar'] as const) {
        if (day === 7 && type !== 'cafe_manha') continue;
        const items = ['mamao', 'arroz', 'salada'].map((id) => ({ name: id, foodId: id }));
        await saveMeal({ date: `2026-10-0${day}`, type, items });
      }
    }
    const period = { start: '2026-10-01', end: '2026-10-07' };
    const onScreen = buildReport({
      meals: await db.meals.toArray(),
      index: new FoodIndex(),
      period,
      profileName: '',
      clock: { today: '2026-10-07', now: '08:30' },
    });
    const morning = await saveReportForPeriod(period);
    expect(morning.data).toEqual(onScreen);
    // Gerado de novo no dia seguinte, conta o dia inteiro.
    vi.setSystemTime(new Date(2026, 9, 8, 8, 30));
    const nextDay = await saveReportForPeriod(period);
    expect(nextDay.data.score!.total).toBeLessThan(morning.data.score!.total);
  });
});

describe('relatórios da versão 1', () => {
  it('são gerados novamente no formato atual, mantendo o título', async () => {
    await logDays('2026-10-01', 7);
    const [report] = await ensureWeeklyReports('2026-10-08');
    // Formato antigo: textos prontos em português.
    const legacy = {
      ...report!,
      data: {
        ...report!.data,
        version: 1,
        positives: ['Boa variedade.'],
        attention: ['Poucas frutas.'],
      },
    };
    await db.reports.put(legacy as unknown as typeof report & object);
    expect(await migrateReports()).toBe(1);
    const migrated = await db.reports.get(report!.id);
    expect(migrated?.data.version).toBe(2);
    expect(migrated?.weekNumber).toBe(1);
    expect(migrated?.data.attention.every((i) => typeof i.key === 'string')).toBe(true);
    expect(await migrateReports()).toBe(0);
  });

  it('são aceitos ao importar um backup antigo', async () => {
    await logDays('2026-10-01', 7);
    const [report] = await ensureWeeklyReports('2026-10-08');
    const backup = await exportBackup();
    const old = JSON.parse(JSON.stringify(backup));
    old.reports[0].data.version = 1;
    old.reports[0].data.positives = ['Boa variedade.'];
    await importBackup(parseBackup(JSON.stringify(old)));
    expect((await db.reports.get(report!.id))?.data.version).toBe(2);
  });
});

describe('alimentos personalizados', () => {
  it('classifica um alimento desconhecido e reaproveita pelo nome', async () => {
    const fruta = CLASSIFY_OPTIONS.find((o) => o.key === 'fruta')!;
    const doce = CLASSIFY_OPTIONS.find((o) => o.key === 'doce')!;
    const a = await classifyFood('Cambuci', fruta);
    const b = await classifyFood('cambuci', doce);
    expect(b.id).toBe(a.id);
    expect(b.grade).toBe('E');
    expect(await db.customFoods.count()).toBe(1);
  });
});

describe('suplementos personalizados', () => {
  const suplemento = CLASSIFY_OPTIONS.find((o) => o.key === 'suplemento')!;

  it('são salvos sem nota e voltam do backup', async () => {
    const food = await classifyFood('Suplemento da farmácia', suplemento);
    expect(food).toMatchObject({ group: 'suplementos', custom: true });
    expect(food).not.toHaveProperty('grade');
    expect(food).not.toHaveProperty('nova');

    const { customFoods } = parseBackup(JSON.stringify(await exportBackup()));
    expect(customFoods).toEqual([food]);
  });

  it('trocar para suplemento tira a nota que o alimento tinha', async () => {
    await classifyFood(
      'Cambuci',
      CLASSIFY_OPTIONS.find((o) => o.key === 'fruta')!,
    );
    expect(await classifyFood('Cambuci', suplemento)).not.toHaveProperty('grade');
  });

  it('o backup ainda recusa os outros alimentos sem nota', () => {
    const customFoods = [
      { id: 'a', name: 'Sem nota', group: 'frutas' },
      { id: 'b', name: 'Com nota', group: 'frutas', grade: 'A', nova: 1 },
    ];
    const parsed = parseBackup(JSON.stringify({ app: 'eatmate', meals: [], customFoods }));
    expect(parsed.customFoods.map((f) => f.id)).toEqual(['b']);
  });
});

describe('backup', () => {
  it('exporta e importa sem perder dados', async () => {
    await saveProfileName('Pedro');
    await logDays('2026-10-01', 8);
    await classifyFood('Cambuci', CLASSIFY_OPTIONS[0]!);
    await ensureWeeklyReports('2026-10-09');
    const backup = await exportBackup();

    await clearAllData();
    const summary = await importBackup(parseBackup(JSON.stringify(backup)));
    expect(summary).toEqual({ meals: 8, customFoods: 1, reports: 1 });
    expect(await db.meals.count()).toBe(8);
    expect((await db.kv.get('profile'))?.value).toMatchObject({ name: 'Pedro' });
    // Os registros do arquivo já estão num backup: o lembrete só conta o que vier depois.
    expect((await getSettings()).lastBackupAt).toBe(Date.parse(backup.exportedAt));

    // Importar de novo não duplica.
    await importBackup(parseBackup(JSON.stringify(backup)));
    expect(await db.meals.count()).toBe(8);
  });

  it('traz a meta da semana, sem trocar a que já foi escolhida neste aparelho', async () => {
    const goal: WeeklyGoal = { key: 'doces', days: 5, since: '2026-10-01' };
    await updateSettings({ goal });
    const backup = parseBackup(JSON.stringify(await exportBackup()));
    await clearAllData();
    await importBackup(backup);
    expect((await getSettings()).goal).toEqual(goal);

    const other: WeeklyGoal = { key: 'feijao', days: 3, since: '2026-10-05' };
    await updateSettings({ goal: other });
    await importBackup(backup);
    expect((await getSettings()).goal).toEqual(other);
  });

  it('não troca uma refeição corrigida pela versão antiga do arquivo', async () => {
    const meal = await saveMeal({
      date: '2026-10-01',
      type: 'almoco',
      items: [{ name: 'Arroz', foodId: 'arroz' }],
    });
    const backup = parseBackup(JSON.stringify(await exportBackup()));
    const items = [{ name: 'Feijão', foodId: 'feijao' }];
    vi.spyOn(Date, 'now').mockReturnValue(meal.updatedAt + 1000);
    await saveMeal({ ...meal, items });
    await importBackup(backup);
    expect((await db.meals.get(meal.id))?.items).toMatchObject(items);
    expect(readMirror().meals[meal.id]?.items).toMatchObject(items);

    // Uma refeição excluída volta: é para isso que se restaura um backup.
    await deleteMeal(meal.id);
    await importBackup(backup);
    expect((await db.meals.get(meal.id))?.items).toMatchObject([{ name: 'Arroz' }]);
  });

  it('traz a frequência do lembrete, sem trocar a que já foi escolhida', async () => {
    await updateSettings({ backupReminder: 'daily' });
    const backup = parseBackup(JSON.stringify(await exportBackup()));
    await clearAllData();
    await importBackup(backup);
    expect((await getSettings()).backupReminder).toBe('daily');
    await updateSettings({ backupReminder: 'off' });
    await importBackup(backup);
    expect((await getSettings()).backupReminder).toBe('off');
  });

  it('duas mudanças de configuração ao mesmo tempo não se apagam', async () => {
    await Promise.all([
      updateSettings({ backupReminder: 'daily' }),
      updateSettings({ goalInviteDismissed: true }),
    ]);
    const both = { backupReminder: 'daily', goalInviteDismissed: true };
    expect(await getSettings()).toMatchObject(both);
    expect(readMirror().settings).toMatchObject(both);
  });

  it('junta os favoritos do arquivo com os deste aparelho', async () => {
    await setFavorite({ name: 'Arroz', foodId: 'arroz' }, true);
    await setFavorite({ name: 'Café', foodId: 'cafe' }, true);
    const backup = parseBackup(JSON.stringify(await exportBackup()));
    await clearAllData();
    expect((await getSettings()).favorites).toBeUndefined();

    await setFavorite({ name: 'Banana', foodId: 'banana' }, true);
    await setFavorite({ name: 'café', foodId: 'cafe' }, true);
    await importBackup(backup);
    expect((await getSettings()).favorites?.map((f) => f.name)).toEqual([
      'Banana',
      'café',
      'Arroz',
    ]);
  });

  it('lê só favoritos válidos, sem repetir', () => {
    const read = (favorites: unknown) =>
      parseBackup(JSON.stringify({ app: 'eatmate', meals: [], settings: { favorites } })).settings
        ?.favorites;
    expect(
      read([
        { name: ' Arroz ', foodId: 'arroz', extra: 1 },
        { name: 'arroz' },
        { name: '' },
        { foodId: 'cafe' },
        'Café',
        null,
        { name: 'x'.repeat(10_000), foodId: 'x'.repeat(10_000) },
      ]),
    ).toEqual([{ name: 'Arroz', foodId: 'arroz' }, { name: 'x'.repeat(BACKUP_LIMITS.text) }]);
    expect(read('Arroz')).toBeUndefined();
    const many = Array.from({ length: BACKUP_LIMITS.favorites + 5 }, (_, i) => ({ name: `f${i}` }));
    expect(read(many)).toHaveLength(BACKUP_LIMITS.favorites);
  });

  it('recusa arquivos que não são backup', () => {
    expect(() => parseBackup('não é json')).toThrow(new BackupError('invalidJson'));
    expect(() => parseBackup('{"foo": 1}')).toThrow(new BackupError('notEatmate'));
  });

  it('ignora registros inválidos', () => {
    const parsed = parseBackup(
      JSON.stringify({
        app: 'eatmate',
        meals: [
          { id: 'ok', date: '2026-10-01', type: 'almoco', items: [{ name: 'Arroz' }] },
          { id: 'bad-date', date: '01/10/2026', type: 'almoco', items: [] },
          { id: 'bad-type', date: '2026-10-01', type: 'brunch', items: [] },
        ],
      }),
    );
    expect(parsed.meals.map((m) => m.id)).toEqual(['ok']);
  });

  it('recusa arquivos grandes demais antes de ler', async () => {
    const file = { size: BACKUP_LIMITS.fileBytes + 1, text: vi.fn() } as unknown as Blob;
    await expect(readBackupFile(file)).rejects.toThrow(new BackupError('tooLarge'));
    expect(file.text).not.toHaveBeenCalled();
  });

  it('recusa backups com registros demais', () => {
    const meals = Array.from({ length: BACKUP_LIMITS.meals + 1 }, () => ({}));
    expect(() => parseBackup(JSON.stringify({ app: 'eatmate', meals }))).toThrow(
      new BackupError('tooLarge'),
    );
  });

  it('corta textos longos e descarta campos desconhecidos', () => {
    const long = 'x'.repeat(10_000);
    const parsed = parseBackup(
      JSON.stringify({
        app: 'eatmate',
        profile: { name: long },
        meals: [
          {
            id: long,
            date: '2026-10-01',
            type: 'almoco',
            notes: long,
            items: [{ name: long, quantity: long, foodId: long }],
          },
        ],
        customFoods: [
          {
            id: 'f1',
            name: 'Cambuci',
            group: 'frutas',
            grade: 'A',
            nova: 1,
            aliases: [long, 42],
            tags: ['agua', 'inventada', 'agua'],
          },
        ],
      }),
    );
    expect(parsed.profile?.name).toHaveLength(BACKUP_LIMITS.name);
    const meal = parsed.meals[0]!;
    expect(meal.id).not.toBe(long);
    expect(meal.notes).toHaveLength(BACKUP_LIMITS.notes);
    expect(meal.items[0]!.name).toHaveLength(BACKUP_LIMITS.text);
    expect(meal.items[0]!.quantity).toHaveLength(BACKUP_LIMITS.text);
    expect(meal.items[0]!.foodId).toBeUndefined();
    const food = parsed.customFoods[0]!;
    expect(food.aliases).toEqual(['x'.repeat(BACKUP_LIMITS.text)]);
    expect(food.tags).toEqual(['agua']);
  });
});

describe('backup com relatórios corrompidos', () => {
  it('descarta relatórios com estrutura inválida e mantém os válidos', async () => {
    await saveProfileName('Pedro');
    await logDays('2026-10-01', 8);
    await ensureWeeklyReports('2026-10-09');
    const backup = await exportBackup();
    const valid = backup.reports[0]!;
    const broken = { ...valid, id: 'quebrado', data: { ...valid.data, score: { total: 'muito' } } };
    const parsed = parseBackup(
      JSON.stringify({ ...backup, reports: [valid, broken, { id: 'x' }] }),
    );
    expect(parsed.reports.map((r) => r.id)).toEqual([valid.id]);
  });
});

describe('favoritos', () => {
  it('toques seguidos não se atropelam', async () => {
    const items = ['Arroz', 'Feijão', 'Café'].map((name) => ({ name }));
    await Promise.all(items.map((item) => setFavorite(item, true)));
    expect((await getSettings()).favorites).toEqual(items);
    await Promise.all([setFavorite(items[0]!, false), setFavorite(items[1]!, false)]);
    expect((await getSettings()).favorites).toEqual([items[2]]);
  });

  it('voltam da cópia de segurança local se o banco se perder', async () => {
    await setFavorite({ name: 'Arroz', foodId: 'arroz' }, true);
    await db.kv.clear();
    await syncWithMirror();
    expect((await getSettings()).favorites).toEqual([{ name: 'Arroz', foodId: 'arroz' }]);
  });
});

describe('releitura do histórico', () => {
  const index = new FoodIndex();
  const found = async () =>
    rereadings(unknownNames(await db.meals.orderBy('date').toArray(), index), (name) =>
      readName(name, index),
    );
  const log = (date: string, name: string) =>
    saveMeal({ date, type: 'almoco', items: [{ name }, { name: 'Arroz', foodId: 'arroz' }] });
  const names = async () =>
    (await db.meals.orderBy('date').toArray()).map((m) => [m.items[0]!.name, m.items[0]!.foodId]);

  it('classifica o que foi aceito, no banco e na cópia local, e lembra do que foi recusado', async () => {
    await log('2026-10-01', 'Tapioca');
    await log('2026-10-02', 'Macarao');
    const [tapioca, pasta] = await found();
    await applyRereadings([tapioca!], [pasta!], index);

    expect(await names()).toEqual([
      ['Tapioca', 'tapioca'],
      ['Macarao', undefined],
    ]);
    const copy = Object.values(readMirror().meals).find((m) => m.date === '2026-10-01')!;
    expect(copy.items[0]!.foodId).toBe('tapioca');
    expect((await getSettings()).leftUnknown).toEqual(['macarao|macarrao']);
    // Nada a repor: os dois lados têm a mesma versão.
    expect(await syncWithMirror()).toBe(0);
  });

  it('deixa desatualizado o relatório dos dias que mudaram', async () => {
    await log('2026-10-01', 'Tapioca');
    await log('2026-10-08', 'Feijoada');
    const report = await saveReportForPeriod({ start: '2026-10-01', end: '2026-10-07' });
    const other = await saveReportForPeriod({ start: '2026-10-08', end: '2026-10-14' });
    const tapioca = (await found()).filter((r) => r.key === 'tapioca');
    await applyRereadings(tapioca, [], index);
    const meals = await db.meals.toArray();
    expect(isReportStale(report, meals, index)).toBe(true);
    expect(isReportStale(other, meals, index)).toBe(false);
  });

  it('desfaz tudo, menos a refeição que a pessoa editou depois', async () => {
    const first = await log('2026-10-01', 'Tapioca');
    const second = await log('2026-10-02', 'Tapioca');
    await log('2026-10-03', 'Macarao');
    const [tapioca, pasta] = await found();
    const undo = await applyRereadings([tapioca!], [pasta!], index);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await saveMeal({ ...second, items: [{ name: 'Tapioca', foodId: 'tapioca', quantity: '2' }] });
    await undo();

    expect(await names()).toEqual([
      ['Tapioca', undefined],
      ['Tapioca', 'tapioca'],
      ['Macarao', undefined],
    ]);
    expect((await getSettings()).leftUnknown).toEqual([]);
    expect(await syncWithMirror()).toBe(0);
    expect((await db.meals.get(first.id))!.items).toEqual(first.items);
  });

  it('parte da versão mais nova da refeição, mesmo que só a cópia local a tenha', async () => {
    const meal = await log('2026-10-01', 'Tapioca');
    const [tapioca] = await found();
    await saveMeal({ ...meal, notes: 'na feira' });
    // O banco perdeu a última gravação (Safari) e ficou com a versão mais antiga.
    await db.meals.put({ ...meal, updatedAt: meal.updatedAt - 1 });
    await applyRereadings([tapioca!], [], index);
    const saved = (await db.meals.get(meal.id))!;
    expect(saved.notes).toBe('na feira');
    expect(saved.items[0]!.foodId).toBe('tapioca');
  });

  it('não traz de volta uma refeição excluída', async () => {
    const meal = await log('2026-10-01', 'Tapioca');
    const [tapioca] = await found();
    await deleteMeal(meal.id);
    await applyRereadings([tapioca!], [], index);
    expect(await db.meals.count()).toBe(0);
  });

  it('leva as recusas no backup e soma as duas listas ao importar', async () => {
    await leaveUnknown(['a|arroz'], true);
    const text = JSON.stringify({
      app: 'eatmate',
      meals: [],
      settings: { leftUnknown: ['b|bolo', 'a|arroz', 3, '', 'x'.repeat(500)] },
    });
    const backup = parseBackup(text);
    expect(backup.settings?.leftUnknown).toEqual(['b|bolo', 'a|arroz']);
    await importBackup(backup);
    expect((await getSettings()).leftUnknown).toEqual(['a|arroz', 'b|bolo']);
    await leaveUnknown(['a|arroz'], false);
    expect((await getSettings()).leftUnknown).toEqual(['b|bolo']);
  });
});

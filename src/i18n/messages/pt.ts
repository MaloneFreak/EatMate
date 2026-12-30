import type { AvoidGoalKey, GoalDayStatus } from '../../domain/goal';
import type { ClassifyKey } from '../../domain/groups';
import type { Reason } from '../../domain/reasons';
import type {
  FoodGroup,
  GoalKey,
  Grade,
  InsightKey,
  MarkerKey,
  MealType,
  Nova,
  ScoreComponentKey,
  ScoreFacts,
} from '../../domain/types';
import type { Format } from '../format';

/*
 * Textos do app em português (o idioma de referência: os outros idiomas
 * seguem exatamente esta estrutura, ver `Messages`).
 *
 * `**texto**` vira negrito na tela (componente `Rich`).
 */

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
const days = (n: number) => plural(n, '1 dia', `${n} dias`);
const times = (n: number) => plural(n, '1 vez', `${n} vezes`);

export const pt = {
  common: {
    back: 'Voltar',
    close: 'Fechar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    delete: 'Excluir',
    remove: 'Remover',
    today: 'Hoje',
    yesterday: 'Ontem',
    undo: 'Desfazer',
    loading: 'Carregando',
    backupFile: 'Arquivo de backup',
    days,
    meals: (n: number) => plural(n, '1 refeição', `${n} refeições`),
    daysOf: (n: number, total: number) => `${n} de ${total} dias`,
  },

  grades: {
    labels: {
      A: 'Excelente',
      B: 'Boa',
      C: 'Regular',
      D: 'Precisa melhorar',
      E: 'Precisa de atenção',
    } satisfies Record<Grade, string>,
    messages: {
      A: 'Sua alimentação está ótima! Continue assim.',
      B: 'Você está no caminho certo — pequenos ajustes podem levar ao A.',
      C: 'Há bons hábitos, mas também espaço para melhorar.',
      D: 'Sua alimentação precisa de alguns ajustes. Veja as dicas do relatório.',
      E: 'Que tal começar com pequenas trocas no dia a dia? O relatório mostra por onde começar.',
    } satisfies Record<Grade, string>,
    badge: (grade: Grade, label: string) => `Nota ${grade} — ${label}`,
    unclassified: 'Sem classificação',
    unscored: 'Sem nota',
    /** Sob o açúcar e o mel, ao registrar: explica a letra. */
    sweetener:
      'É quase só açúcar, por isso o E. A letra avalia o alimento em si. Anote quanto usou: 1 colher de chá pesa menos na nota da refeição.',
    scale: (grade: Grade, label: string) => `Nota ${grade} na escala de A a E: ${label}`,
    thermometer: (score: number, grade: Grade) =>
      `Termômetro: ${score} de 100 pontos, nota ${grade}`,
  },

  /** "Por que esta nota?": abre ao tocar na letra de um alimento. */
  why: {
    title: (grade: Grade) => `Por que a nota ${grade}?`,
    open: (name: string) => `Ver o motivo da nota de ${name}`,
    hint: 'Toque na letra de um alimento para ver o motivo da nota.',
    ratedAs: (name: string, food: string) => `${name}, avaliado como ${food.toLowerCase()}`,
    custom: (category: string) =>
      `Você classificou este alimento como “${category}”. A nota é a dessa categoria, não a deste produto.`,
    processing: 'Processamento',
    good: 'A favor',
    bad: 'Contra',
    tryInstead: 'Para variar',
    note: 'A letra avalia o alimento em si. A nota da refeição junta tudo o que você comeu.',
    noteLow: 'De vez em quando, não estraga a semana.',
    reasons: {
      fresh: 'É fresco e tem fibras e vitaminas.',
      fiber: 'Tem fibras.',
      fiber_protein: 'Tem fibras e proteína vegetal.',
      whole: 'É integral, com mais fibras.',
      basic: 'É simples: tem pouco açúcar, sal e gordura.',
      protein: 'É boa fonte de proteína.',
      calcium: 'Tem cálcio e proteína.',
      good_fats: 'Tem gorduras boas.',
      low_sat_fat: 'Tem pouca gordura saturada.',
      no_sugar: 'Não tem açúcar.',
      homemade: 'Junta vários ingredientes em uma refeição completa.',
      seasoning: 'Dá sabor e ajuda a usar menos sal.',
      ultra: 'É ultraprocessado, feito com aditivos e ingredientes industriais.',
      cured: 'Leva carne processada, com bastante sal e conservantes.',
      alcohol: 'Tem álcool: quanto menos, melhor.',
      almost_sugar: 'É quase só açúcar.',
      sugar: 'Tem bastante açúcar.',
      some_sugar: 'Tem algum açúcar.',
      juice: 'Tem o açúcar da fruta, mas quase nenhuma fibra.',
      dried_fruit: 'O açúcar da fruta fica mais concentrado.',
      sweeteners: 'Leva adoçante no lugar do açúcar.',
      sat_fat: 'Tem bastante gordura saturada.',
      some_sat_fat: 'Tem alguma gordura saturada.',
      fat: 'Tem bastante gordura.',
      fried: 'É frito.',
      dense: 'É concentrado: um pouco já tem muita energia.',
      salt: 'Tem bastante sal.',
      pure_salt: 'É sal puro, e o excesso faz mal à pressão.',
      refined: 'É feito com farinha ou amido refinado, com poucas fibras.',
      red_meat: 'É carne vermelha: vale alternar com peixe, frango, ovo e feijão.',
      recipe: 'O preparo costuma levar gordura e sal.',
      varies: 'A receita varia: pode levar açúcar, gordura ou sal.',
    } satisfies Record<Reason, string>,
  },

  mealTypes: {
    cafe_manha: 'Café da manhã',
    lanche_manha: 'Lanche da manhã',
    almoco: 'Almoço',
    cafe_tarde: 'Café da tarde',
    jantar: 'Jantar',
    ceia: 'Ceia',
  } satisfies Record<MealType, string>,

  groups: {
    frutas: 'Frutas',
    verduras_legumes: 'Verduras e legumes',
    leguminosas: 'Feijões e leguminosas',
    cereais: 'Cereais, pães, raízes e tubérculos',
    carnes_ovos: 'Carnes, peixes e ovos',
    leite_derivados: 'Leite e derivados',
    oleaginosas: 'Castanhas e sementes',
    bebidas: 'Água, café e chás',
    bebidas_adocadas: 'Sucos e bebidas adoçadas',
    doces: 'Doces e guloseimas',
    lanches: 'Lanches, salgados e fast food',
    pratos: 'Pratos e preparações',
    gorduras_molhos: 'Gorduras, molhos e temperos',
    alcool: 'Bebidas alcoólicas',
    suplementos: 'Suplementos',
  } satisfies Record<FoodGroup, string>,

  nova: {
    1: 'In natura ou minimamente processados',
    2: 'Ingredientes culinários (óleos, açúcar, manteiga)',
    3: 'Processados',
    4: 'Ultraprocessados',
  } satisfies Record<Nova, string>,

  classify: {
    title: (name: string) => `O que é “${name}”?`,
    description: 'Escolha a categoria que mais combina. O EatMate vai lembrar da próxima vez.',
    done: (name: string, category: string) =>
      `“${name}” classificado como ${category.toLowerCase()}.`,
    options: {
      fruta: { label: 'Fruta', examples: 'banana, maçã, manga' },
      verdura: { label: 'Verdura ou legume', examples: 'alface, cenoura, abobrinha' },
      leguminosa: { label: 'Feijão ou leguminosa', examples: 'feijão, lentilha, grão-de-bico' },
      cereal: { label: 'Arroz, massa, raiz ou tubérculo', examples: 'arroz, macarrão, mandioca' },
      pao: { label: 'Pão, torrada ou bolacha salgada', examples: 'pão francês, torrada' },
      carne: { label: 'Carne, frango, peixe ou ovo', examples: 'bife, frango, tilápia, ovo' },
      embutido: { label: 'Embutido', examples: 'presunto, salsicha, linguiça' },
      laticinio: { label: 'Leite, iogurte ou queijo', examples: 'leite, iogurte, queijo' },
      oleaginosa: { label: 'Castanha ou semente', examples: 'castanha, amendoim, chia' },
      bebida: { label: 'Água, café ou chá sem açúcar', examples: 'água, café, chá' },
      adocada: { label: 'Suco ou bebida adoçada', examples: 'refrigerante, suco de caixinha' },
      doce: { label: 'Doce ou sobremesa', examples: 'bolo, chocolate, pudim' },
      lanche: { label: 'Lanche, salgado ou fast food', examples: 'coxinha, hambúrguer, pizza' },
      prato_caseiro: { label: 'Prato caseiro', examples: 'feito em casa com alimentos frescos' },
      prato_pronto: {
        label: 'Prato pronto ou congelado',
        examples: 'lasanha congelada, sopa de pacote',
      },
      gordura: { label: 'Molho, óleo ou gordura', examples: 'maionese, manteiga, azeite' },
      alcool: { label: 'Bebida alcoólica', examples: 'cerveja, vinho, caipirinha' },
      suplemento: { label: 'Suplemento', examples: 'creatina, colágeno, vitaminas' },
    } satisfies Record<ClassifyKey, { label: string; examples: string }>,
  },

  score: {
    components: {
      qualidade: 'Qualidade nutricional',
      processamento: 'Grau de processamento',
      frutas_verduras: 'Frutas, verduras e legumes',
      variedade: 'Variedade',
      regularidade: 'Regularidade das refeições',
    } satisfies Record<ScoreComponentKey, string>,
    details: {
      qualidade: (s: ScoreFacts) => `Média das notas dos alimentos: ${s.averageGrade}`,
      processamento: (s: ScoreFacts, f: Format) =>
        `${f.percent(s.inNaturaShare)} in natura ou minimamente processados · ${f.percent(s.ultraShare)} ultraprocessados`,
      frutas_verduras: (s: ScoreFacts, f: Format) =>
        `${f.decimal(s.fvPerDay)} porções por dia (meta: ${s.fvTarget})`,
      variedade: (s: ScoreFacts) =>
        `${s.distinctGood} alimentos diferentes com nota A, B ou C (meta: ${s.varietyTarget})`,
      regularidade: (s: ScoreFacts, f: Format) =>
        `${f.percent(s.mainMealsShare)} das refeições principais registradas (café da manhã, almoço e jantar)`,
    } satisfies Record<ScoreComponentKey, (s: ScoreFacts, f: Format) => string>,
    weight: (percent: number) => `peso ${percent}%`,
    delta: (delta: number) =>
      delta === 0
        ? 'Igual aos 7 dias anteriores'
        : `${delta > 0 ? '+' : '−'}${Math.abs(delta)} ${Math.abs(delta) === 1 ? 'ponto' : 'pontos'} em relação aos 7 dias anteriores`,
  },

  markers: {
    feijao: 'Feijão e outras leguminosas',
    frutas: 'Frutas',
    verduras: 'Verduras e legumes',
    embutidos: 'Hambúrguer e embutidos',
    adocadas: 'Refrigerantes e bebidas adoçadas',
    salgadinhos: 'Macarrão instantâneo, salgadinhos e biscoitos salgados',
    doces: 'Biscoito recheado, doces e guloseimas',
  } satisfies Record<MarkerKey, string>,

  /** `n` e `of` vêm de cada destaque (ver `Insight`). */
  insights: {
    fv_great: (n: number, _of: number, f: Format) =>
      `Ótimo consumo de frutas, verduras e legumes: ${f.decimal(n)} porções por dia em média.`,
    fv_good: (n: number, of: number, f: Format) =>
      `Bom consumo de frutas, verduras e legumes (${f.decimal(n)} porções por dia). Falta pouco para a meta de ${of}.`,
    beans_most: (n: number, of: number) =>
      `Feijão ou outras leguminosas em ${n} de ${of} dias — ótima fonte de fibras, ferro e proteína.`,
    few_ultra: (n: number, _of: number, f: Format) =>
      `Poucos ultraprocessados: apenas ${f.percent(n)} dos itens.`,
    no_sugary: () => 'Nenhum refrigerante ou bebida adoçada no período.',
    regular_meals: () =>
      'Refeições principais (café da manhã, almoço e jantar) registradas com regularidade.',
    breakfast_daily: () => 'Café da manhã registrado em todos os dias.',
    variety_good: (n: number) => `Boa variedade: ${n} alimentos diferentes de boa qualidade.`,
    water: (n: number, of: number) =>
      `Água registrada em ${n} de ${of} dias. Continue se hidratando!`,
    whole_grains: (n: number) => `Cereais integrais apareceram ${times(n)}.`,
    in_natura: (n: number, _of: number, f: Format) =>
      `${f.percent(n)} dos itens foram alimentos in natura ou minimamente processados — a base de uma alimentação saudável.`,
    fv_low: (n: number, of: number, f: Format) =>
      `Poucas frutas, verduras e legumes: ${f.decimal(n)} porções por dia em média (o recomendado é pelo menos ${of}).`,
    fruits_few: (n: number, of: number) => `Frutas apareceram em apenas ${days(n)} de ${of}.`,
    vegetables_few: (n: number, of: number) =>
      `Verduras e legumes apareceram em apenas ${days(n)} de ${of}.`,
    ultra_high: (n: number, _of: number, f: Format) =>
      `Ultraprocessados representaram ${f.percent(n)} dos itens. Prefira alimentos in natura e preparações caseiras.`,
    sugary: (n: number) =>
      `Refrigerantes e bebidas adoçadas apareceram ${times(n)}. Troque por água, água com gás e limão ou suco natural sem açúcar.`,
    sweets: (n: number, of: number) => `Doces e guloseimas apareceram em ${n} de ${of} dias.`,
    processed_meat: (n: number) =>
      `Hambúrguer e embutidos apareceram ${times(n)} — costumam ter muito sódio e conservantes.`,
    salty_snacks: (n: number) =>
      `Salgadinhos de pacote, biscoitos salgados ou macarrão instantâneo apareceram ${times(n)}.`,
    fast_food: (n: number) => `Lanches, salgados e fast food apareceram ${times(n)}.`,
    alcohol: (n: number) => `Bebidas alcoólicas apareceram ${times(n)}.`,
    no_breakfast: (n: number) => `Sem café da manhã registrado em ${n} dias.`,
    skipped_meals: (n: number) =>
      `Almoço ou jantar ficaram sem registro em ${n} dias. Se você pulou refeições, tente manter horários regulares.`,
    beans_low: (n: number, of: number) =>
      `Feijão apareceu pouco (${days(n)} de ${of}). Arroz com feijão é uma combinação nutritiva e bem brasileira.`,
    variety_low: (n: number) =>
      `Pouca variedade: ${n} alimentos diferentes de boa qualidade. Variar ajuda a obter mais nutrientes.`,
    incomplete: (n: number, of: number) =>
      `Você registrou ${days(n)} de ${of}. Registros completos deixam o relatório mais fiel.`,
    unclassified: (n: number) =>
      n === 1
        ? '1 item não foi reconhecido e ficou fora do cálculo. Você pode classificá-lo editando a refeição.'
        : `${n} itens não foram reconhecidos e ficaram fora do cálculo. Você pode classificá-los editando a refeição.`,
  } satisfies Record<InsightKey, (n: number, of: number, f: Format) => string>,

  /** Dicas baseadas no Guia Alimentar para a População Brasileira (Ministério da Saúde). */
  tips: [
    'Faça de alimentos in natura ou minimamente processados — frutas, verduras, legumes, arroz, feijão, ovos — a base da sua alimentação.',
    'Use óleos, gorduras, sal e açúcar em pequenas quantidades ao temperar e cozinhar.',
    'Limite alimentos processados, como conservas, queijos e pães industrializados.',
    'Evite ultraprocessados, como refrigerantes, biscoitos recheados, salgadinhos de pacote e macarrão instantâneo.',
    'Coma com regularidade e atenção, em ambientes tranquilos e, sempre que possível, em companhia.',
    'Prefira fazer compras em feiras, sacolões e mercados com variedade de alimentos frescos.',
    'Cozinhar é um ótimo hábito: experimente uma receita nova nesta semana.',
    'Planeje as refeições da semana — fica mais fácil fugir dos lanches de última hora.',
    'Ao comer fora, prefira lugares que servem comida feita na hora.',
    'Desconfie de propagandas de alimentos: elas vendem produtos, não saúde.',
    'Arroz com feijão é uma combinação completa e bem brasileira: tem fibras, ferro e proteínas.',
    'Tente incluir uma fruta no café da manhã e outra no lanche da tarde.',
    'Beba água ao longo do dia — deixar uma garrafinha por perto ajuda a lembrar.',
    'Troque o refrigerante por água com gás e limão ou por um suco natural sem açúcar.',
    'Encher metade do prato com verduras e legumes é um jeito fácil de chegar às 5 porções diárias.',
    'Prefira a fruta inteira ao suco: ela tem mais fibras e sacia mais.',
    'Castanhas, frutas e iogurte natural são ótimas opções de lanche no lugar de biscoitos.',
    'Varie as cores do prato: cada cor de vegetal traz nutrientes diferentes.',
  ],

  nav: {
    label: 'Navegação principal',
    home: 'Início',
    history: 'Histórico',
    add: 'Registrar refeição',
    reports: 'Relatórios',
    profile: 'Perfil',
  },

  update: {
    available: 'Nova versão do EatMate disponível.',
    update: 'Atualizar',
    updating: 'Atualizando…',
    later: 'Depois',
  },

  locked: {
    title: 'Termômetro da alimentação',
    text: (days: number) =>
      `Registre o que você come por ${days} dias para ver a qualidade da sua alimentação, com nota de A a E, e receber seu primeiro relatório.`,
    progress: (n: number, total: number) => `${n} de ${total} dias registrados`,
    count: (n: number, total: number) => `${n} de ${total} dias`,
    missing: (n: number) => (n === 1 ? 'falta 1 dia' : `faltam ${n} dias`),
    registered: 'registrados',
    example: 'Ver um relatório de exemplo',
  },

  onboarding: {
    title: 'Bem-vindo ao EatMate',
    subtitle: 'Seu diário alimentar simples, sem contar calorias.',
    features: [
      {
        title: 'Registre o que você comeu',
        text: 'Do seu jeito, na hora ou depois: "café com leite e pão na chapa".',
      },
      {
        title: 'Termômetro da alimentação',
        text: 'Depois de 7 dias, veja a qualidade da sua alimentação em uma nota de A a E.',
      },
      {
        title: 'Relatórios para compartilhar',
        text: 'Mostre ao seu nutricionista ou cole em uma IA para receber sugestões.',
      },
    ],
    nameLabel: 'Como podemos te chamar?',
    namePlaceholder: 'Seu nome',
    start: 'Começar',
    restore: 'Já usa o EatMate? Restaurar backup',
    restored: (meals: number) => `Backup restaurado: ${meals} refeições.`,
    askName: 'Agora é só dizer como podemos te chamar.',
    privacy: 'Seus dados ficam guardados só neste aparelho.',
  },

  dashboard: {
    hello: (name: string) => `Olá, ${name}!`,
    ctaTitle: 'Registrar refeição',
    ctaSubtitle: 'O que você comeu agora ou mais cedo?',
    thermoTitle: 'Qualidade da sua alimentação',
    seeReport: 'Ver relatório completo',
    noScore:
      'Ainda não há alimentos reconhecidos suficientes nos últimos 7 dias para calcular a nota.',
    today: 'Hoje',
    seeDay: 'Ver dia',
    add: 'Adicionar',
    registered: 'Registrado',
    streak: 'dias seguidos',
    registeredDays: 'dias registrados',
    meals7: 'refeições em 7 dias',
    tip: 'Dica do dia',
    repeatTitle: (meal: string) => `${meal}: o mesmo de novo?`,
    repeat: 'Repetir',
    repeatEdit: 'Mudar algo',
    repeatUndone: 'Registro desfeito.',
    backupTitle: 'Hora de fazer backup',
    backupNever:
      'Você ainda não fez nenhum backup. Salve uma cópia dos seus registros no Google Drive, no iCloud ou onde preferir.',
    backupSince: (n: number) =>
      `Seu último backup foi ${n === 1 ? 'ontem' : `há ${n} dias`}. Salve uma cópia dos registros novos no Google Drive, no iCloud ou onde preferir.`,
    backupSave: 'Fazer backup',
    backupLater: 'Agora não',
    backupSettings: 'Dá para mudar ou desligar este lembrete em **Perfil**.',
  },

  /** Alimentos do histórico que estavam sem classificação e o app reconhece agora. */
  reread: {
    title: 'Mais alimentos reconhecidos',
    text: (n: number) =>
      n === 1
        ? '1 alimento do seu histórico estava sem classificação. Agora o EatMate sabe qual é.'
        : `${n} alimentos do seu histórico estavam sem classificação. Agora o EatMate sabe quais são.`,
    review: 'Conferir',
    leave: 'Deixar como está',
    left: 'Tudo bem, o histórico continua como estava.',
    sheetTitle: 'Atualizar o histórico',
    sheetText:
      'Desmarque o que não estiver certo. A nota dos dias em que eles aparecem pode mudar.',
    times: (n: number) => (n === 1 ? '1 vez' : `${n} vezes`),
    apply: (n: number) => (n === 1 ? 'Atualizar 1 alimento' : `Atualizar ${n} alimentos`),
    done: (n: number) =>
      n === 1 ? 'Histórico atualizado com 1 alimento.' : `Histórico atualizado com ${n} alimentos.`,
    undone: 'O histórico voltou a ser como era.',
  },

  foodInput: {
    label: 'O que você comeu?',
    placeholder: 'Ex.: "arroz, feijão e salada"',
    add: 'Adicionar',
    suggestions: 'Sugestões de alimentos',
    nothingFound:
      'Não encontrei nenhum alimento nesse texto. Tente algo como "arroz, feijão e salada".',
    notEaten:
      'Entendi que você não comeu isso, então não há nada para adicionar. Escreva só o que você comeu.',
  },

  favorites: {
    title: 'Favoritos:',
    edit: 'Editar',
    editLabel: 'Editar favoritos',
    showAll: (n: number) => `Ver todos (${n})`,
    star: (name: string) => `Favorito: ${name}`,
    /** Aviso ao marcar o primeiro. */
    added: (name: string) => `${name} está nos favoritos. Da próxima vez, é só um toque.`,
    /** Para quem ainda não tem favoritos. */
    hint: 'Toque na estrela do que você sempre come. Da próxima vez, é só um toque para adicionar.',
    sheetTitle: 'Seus favoritos',
    sheetText: 'Toque na estrela para tirar um alimento da lista.',
  },

  mealForm: {
    newTitle: 'Registrar refeição',
    editTitle: 'Editar refeição',
    notFound: 'Refeição não encontrada',
    notFoundText: 'Ela pode ter sido excluída.',
    when: 'Quando?',
    date: 'Data',
    time: 'Horário (opcional)',
    future: 'Não dá para registrar refeições no futuro.',
    which: 'Qual refeição?',
    alreadyBefore: (meal: string) => `Você já registrou ${meal.toLowerCase()} neste dia.`,
    editExisting: 'Editar o registro existente',
    alreadyAfter: 'ou salve este como um registro separado.',
    what: 'O que você comeu?',
    hint: 'Escreva um alimento por vez ou a frase inteira — o EatMate separa os itens.',
    items: 'Itens da refeição',
    notRecognized: 'Não reconhecido · classificar',
    typed: (typed: string) => `Você escreveu “${typed}”`,
    undoTypo: 'Não é isso',
    undoTypoOf: (typed: string) => `Não é isso: voltar para “${typed}”`,
    quantityPlaceholder: '+ quantidade (ex.: 2 fatias)',
    quantityOf: (name: string) => `Quantidade de ${name}`,
    removeItem: (name: string) => `Remover ${name}`,
    empty: 'Nenhum alimento adicionado ainda.',
    quality: 'Qualidade média desta refeição',
    repeat: 'Repetir uma refeição:',
    frequent: 'Você costuma comer:',
    notes: 'Observações (opcional)',
    notesPlaceholder: 'Ex.: comi fora, estava com muita fome…',
    saveChanges: 'Salvar alterações',
    save: 'Salvar refeição',
    changesSaved: 'Alterações salvas!',
    saved: (meal: string) => `${meal} registrado!`,
    saveError: 'Não foi possível salvar. Tente novamente.',
    deleteError: 'Não foi possível excluir a refeição. Tente de novo.',
    deleteTitle: 'Excluir esta refeição?',
    deleteMessage: (meal: string, date: string) => `${meal} de ${date}.`,
    deleted: 'Refeição excluída.',
    restored: 'Refeição de volta.',
    draftTitle: 'Você tem um registro não salvo',
    draftContinue: 'Continuar',
    draftDiscard: 'Descartar',
    draftKept: 'Rascunho guardado. Abra o registro de novo para continuar.',
    deleteLabel: 'Excluir refeição',
  },

  history: {
    title: 'Histórico',
    count: (n: number) => `${n} ${n === 1 ? 'dia registrado' : 'dias registrados'}`,
    emptyTitle: 'Nenhum registro ainda',
    emptyText: 'Os dias em que você registrar refeições vão aparecer aqui.',
    register: 'Registrar refeição',
    search: 'Buscar alimento',
    searchPlaceholder: 'Buscar alimento (ex.: pizza)',
    noMatch: (query: string) => `Nenhum dia com “${query}”.`,
  },

  day: {
    title: 'Dia',
    invalid: 'Data inválida',
    deleteMealTitle: (meal: string) => `Excluir ${meal.toLowerCase()}?`,
    deleteDayTitle: 'Excluir todos os registros do dia?',
    deleteDayMessage: (meals: number, date: string) =>
      `${meals} ${meals === 1 ? 'refeição' : 'refeições'} de ${date} serão excluídas.`,
    deleteDayConfirm: 'Excluir dia',
    dayRestored: 'Registros do dia de volta.',
    dayDeleted: 'Registros do dia excluídos.',
    empty: 'Nenhum registro neste dia',
    registerHere: 'Registrar refeição neste dia',
    summary: 'Resumo do dia',
    grade: (label: string) => `Nota do dia: ${label}`,
    gradeSoFar: (label: string) => `Nota até agora: ${label}`,
    soFarNote: 'O dia ainda não acabou: só contam as refeições até agora.',
    noGrade: 'Sem nota',
    items: (n: number) => plural(n, '1 item', `${n} itens`),
    fruitsAndVegetables: (n: number, f: Format) =>
      `${f.decimal(n)} ${n > 0 && n < 1.95 ? 'porção' : 'porções'} de frutas e verduras`,
    fruitsAndVegetablesGoal: (n: number, goal: number, f: Format) =>
      `${f.decimal(n)} de ${goal} porções de frutas e verduras`,
    ultraProcessed: (n: number) => `${n} ${n === 1 ? 'ultraprocessado' : 'ultraprocessados'}`,
    unclassified: (n: number) => `${n} sem classificação`,
    edit: (meal: string) => `Editar ${meal}`,
    delete: (meal: string) => `Excluir ${meal}`,
    repeatToday: 'Repetir hoje',
    repeatTodayOf: (meal: string) => `Repetir hoje: ${meal}`,
    missingLabel: 'Refeições principais sem registro',
    missing: (meal: string) => `${meal} não registrado`,
    addHere: 'Adicionar refeição neste dia',
    deleteAll: 'Excluir todos os registros do dia',
  },

  report: {
    footnote:
      'As notas de A a E e o grau de processamento são estimativas automáticas, inspiradas no Nutri-Score e no Guia Alimentar para a População Brasileira. Este relatório não substitui a orientação de um(a) nutricionista.',
    generatedAt: (date: string) => `Gerado em ${date}`,
    noScore: 'Não há alimentos reconhecidos suficientes neste período para calcular a nota.',
    kpis: {
      days: 'dias registrados',
      meals: 'refeições',
      fruitsAndVegetables: 'porções de frutas e verduras por dia',
      ultraProcessed: 'de ultraprocessados',
    },
    highlights: 'Destaques',
    positives: 'Pontos positivos',
    attention: 'Pontos de atenção',
    breakdown: 'Como a nota foi calculada',
    breakdownText: 'Cinco critérios, cada um de 0 a 100, com pesos diferentes.',
    markers: 'Marcadores de consumo',
    markersText: (days: number) =>
      `Em quantos dos ${days} dias registrados cada grupo apareceu (inspirado no SISVAN, do Ministério da Saúde).`,
    markersGood: 'O ideal é consumir todos os dias',
    markersAvoid: 'O ideal é evitar',
    status: { good: 'Ótimo', warn: 'Pode melhorar', bad: 'Atenção' },
    distributions: 'Qualidade e processamento',
    gradesTitle: 'Notas dos alimentos (A a E)',
    gradesLabel: (list: string) => `Distribuição das notas: ${list}`,
    processingTitle: 'Grau de processamento',
    processingLabel: (list: string) => `Grau de processamento: ${list}`,
    groups: 'Grupos de alimentos',
    group: 'Grupo',
    times: 'Vezes',
    daysColumn: 'Dias',
    meals: 'Refeições',
    mealsText: (days: number) => `Em quantos dos ${days} dias registrados cada refeição aparece.`,
    mealDays: (meal: string, days: number) => `${meal}: ${days} dias`,
    of: 'de',
    topFoods: 'Alimentos mais frequentes',
    dayByDay: 'Dia a dia',
    diary: 'Diário alimentar completo',
    diaryText: 'Tudo o que foi registrado no período, para mostrar ao seu nutricionista.',
    notes: 'Obs.:',
    noRecord: 'Sem registro.',
  },

  reportActions: {
    title: 'Usar este relatório',
    text: 'Cole em uma IA (ChatGPT, Gemini, Claude…) para receber sugestões de melhoria, ou salve em PDF para levar ao seu nutricionista.',
    copyForAI: 'Copiar para usar em uma IA',
    print: 'PDF / Imprimir',
    share: 'Compartilhar',
    copyText: 'Copiar texto',
    download: 'Baixar arquivo',
    copiedForAI: 'Copiado! Agora é só colar na IA de sua preferência.',
    copied: 'Relatório copiado.',
    copyFailed: 'Não foi possível copiar.',
    shareFailed: 'Não foi possível compartilhar neste aparelho.',
    fileName: 'eatmate relatorio',
  },

  currentReport: {
    header: 'Relatório',
    title: 'Últimos 7 dias',
    live: 'Ao vivo',
    notice:
      'Este relatório se atualiza sozinho conforme você registra, e as refeições que ainda faltam hoje não baixam a nota. Ao fim de cada semana, uma cópia é guardada no seu histórico de relatórios.',
    exportTitle: 'Relatório alimentar',
    savedInHistory: 'Salvo no histórico',
    updateInHistory: 'Atualizar no histórico',
    saveInHistory: 'Salvar no histórico',
    updated: 'Relatório atualizado no histórico.',
    saved: 'Relatório salvo no histórico.',
  },

  exampleReport: {
    header: 'Relatório de exemplo',
    title: 'Exemplo',
    badge: 'Dados fictícios',
    notice:
      'Este é um exemplo com uma semana inventada. Seu relatório de verdade aparece depois de 7 dias de registros.',
    register: 'Registrar uma refeição',
  },

  evolution: {
    title: 'Evolução da nota',
    range: 'Período do gráfico',
    month: '1 mês',
    quarter: '3 meses',
    all: 'Tudo',
    pick: 'Evolução da nota: escolha um dia',
    change: (points: number, date: string) =>
      points === 0
        ? `Igual a ${date}`
        : `${points > 0 ? '+' : '−'}${Math.abs(points)} ${Math.abs(points) === 1 ? 'ponto' : 'pontos'} desde ${date}`,
    explain: 'Cada ponto é a nota dos 7 dias até aquela data, a mesma do termômetro.',
  },

  goal: {
    title: 'Meta da semana',
    invite: 'Escolha um objetivo simples, como comer feijão em 5 dias, e acompanhe por aqui.',
    choose: 'Escolher meta',
    later: 'Agora não',
    laterNote: 'Quando quiser, escolha uma meta em Perfil.',
    change: 'Mudar meta',
    names: {
      frutas_verduras: 'Frutas e verduras',
      feijao: 'Feijão e outras leguminosas',
      cafe_manha: 'Café da manhã',
      adocadas: 'Sem bebidas adoçadas',
      doces: 'Sem doces',
      embutidos: 'Sem hambúrguer e embutidos',
      salgadinhos: 'Sem salgadinhos',
    } satisfies Record<GoalKey, string>,
    /** O que tira o dia da meta: um teste garante que o app conta mesmo cada exemplo. */
    examples: {
      adocadas: 'Refrigerante, suco de caixinha, achocolatado, cappuccino e energético.',
      doces: 'Chocolate, bolo, sorvete, biscoito doce, brigadeiro e geleia.',
      embutidos: 'Hambúrguer, linguiça, salsicha, bacon, presunto e salame.',
      salgadinhos: 'Salgadinho, biscoito salgado e macarrão instantâneo.',
    } satisfies Record<AvoidGoalKey, string>,
    servingsPerDay: (n: number) => `${n} porções de frutas e verduras por dia`,
    progress: (done: number, target: number) => `${done} de ${days(target)}`,
    reached: (done: number) => `Meta cumprida: ${days(done)}`,
    outOfReach: (next: string) =>
      `A meta não fecha mais nesta semana, mas cada dia ainda vale. A próxima começa em ${next}.`,
    todayServings: (n: number, goal: number, f: Format) =>
      `Hoje: ${f.decimal(n)} de ${goal} porções`,
    todayDone: 'Hoje já conta',
    todayOpen: 'Hoje ainda falta',
    todayEmpty: 'Hoje ainda não tem registro',
    todayAvoiding: 'Hoje, tudo certo até agora',
    todayMissed: 'Hoje não conta, amanhã é outro dia',
    previous: (done: number, reached: boolean) =>
      `Semana anterior: ${days(done)}${reached ? ', meta cumprida' : ''}`,
    dayStatus: {
      feito: 'conta para a meta',
      aberto: 'ainda pode contar',
      nao: 'não contou',
      futuro: 'ainda não chegou',
    } satisfies Record<GoalDayStatus, string>,
    pickTitle: 'Escolha uma meta',
    pickText: 'Uma só, para ficar fácil de acompanhar.',
    pickBaseline: 'Cada opção mostra como foram os seus últimos 7 dias.',
    baseline: (done: number, registered: number) =>
      `${done} de ${registered} ${registered === 1 ? 'dia registrado' : 'dias registrados'}`,
    baselineServings: (n: number, f: Format) =>
      `Média de ${f.decimal(n)} ${n >= 2 ? 'porções' : 'porção'} por dia`,
    servingHint: 'Uma fruta vale uma porção. A salada do almoço, também.',
    servings: 'Quantas porções por dia?',
    days: 'Em quantos dias da semana?',
    week: (start: string, end: string) =>
      `A semana da meta vai de ${start} a ${end} e depois recomeça sozinha.`,
    avoidNote: 'Só contam os dias com registro, depois que o dia termina.',
    save: 'Salvar meta',
    saved: 'Meta salva!',
    other: 'Escolher outra meta',
    remove: 'Remover meta',
    removed: 'Meta removida.',
    none: 'Você ainda não escolheu uma meta.',
    summary: (goal: string, target: number) => `${goal}, em ${days(target)} da semana`,
  },

  swaps: {
    title: 'Trocas que ajudam',
    text: 'O que mais se repetiu nestes 7 dias. Os pontos são da primeira opção, trocando todas as vezes.',
    times: (n: number) => times(n),
    gain: (n: number) => `+${n} pontos`,
    swapFor: 'Troque por',
    all: (from: number, to: number) =>
      `Com todas elas, a nota iria de **${from}** para **${to}**. São ideias: fique com as que fazem sentido para você.`,
    today: 'Troca do dia',
    todayText: 'Os pontos são na nota dos 7 dias, trocando todas as vezes.',
    seeAll: 'Ver as trocas',
  },

  reports: {
    title: 'Relatórios',
    subtitle: 'Seu histórico de relatórios semanais',
    week: (n: number) => `Semana ${n}`,
    custom: 'Relatório personalizado',
    current: 'Relatório atual',
    currentText: 'Últimos 7 dias, atualizado em tempo real',
    info: 'A cada semana encerrada, um relatório é salvo aqui automaticamente. Se você corrigir algum registro depois, é só gerar o relatório novamente.',
    list: 'Relatórios salvos',
    generatedAt: (date: string) => `Gerado em ${date}`,
    stale: 'Desatualizado',
    regenerate: 'Gerar novamente',
    regenerateNow: 'Gerar novamente com os dados atuais',
    regenerated: (title: string) => `${title} gerado novamente com os dados atuais.`,
    regeneratedOne: 'Relatório gerado novamente com os dados atuais.',
    delete: 'Excluir',
    deleteLabel: 'Excluir relatório',
    deleteTitle: (title: string) => `Excluir “${title}”?`,
    deleteWeekly:
      'Seus registros de refeições continuam salvos. Você pode gerar este relatório de novo quando quiser.',
    deleteCustom: 'Seus registros de refeições continuam salvos.',
    deleted: 'Relatório excluído.',
    deleteError: 'Não foi possível excluir o relatório. Tente de novo.',
    emptyTitle: 'Nenhum relatório salvo ainda',
    emptyUnlocked:
      'O primeiro relatório semanal aparece aqui quando a semana terminar. Você também pode salvar o relatório atual.',
    emptyLocked: 'Seus relatórios aparecem aqui depois de 7 dias de registros.',
    other: 'Gerar relatório de outro período',
    lastDay: 'Último dia do período',
    covers: (period: string) => `O relatório vai cobrir os 7 dias de ${period}.`,
    pickDate: 'Escolha uma data.',
    generate: 'Gerar relatório',
    generated: 'Relatório gerado.',
    notFound: 'Relatório não encontrado',
    notFoundText: 'Ele pode ter sido excluído.',
    staleNotice: 'Você alterou registros deste período depois que este relatório foi gerado.',
    /** O relatório foi gerado com uma versão antiga do cálculo da nota. */
    scoreNotice:
      'O cálculo da nota mudou depois que este relatório foi gerado: agora as quantidades contam. Gere novamente para atualizar a nota.',
  },

  profile: {
    title: 'Perfil',
    name: 'Seu nome',
    saveName: 'Salvar nome',
    nameSaved: 'Nome atualizado.',
    language: 'Idioma',
    languageHint:
      'Muda os textos do app, dos relatórios e os nomes que o EatMate reconhece quando você digita o que comeu.',
    appearance: 'Aparência',
    themes: { system: 'Automático', light: 'Claro', dark: 'Escuro' },
    install: 'Instalar o app',
    installed: 'Você já está usando o EatMate instalado. 🎉',
    installText:
      'Instale o EatMate para abrir direto da tela inicial, como um aplicativo, mesmo sem internet.',
    installButton: 'Instalar EatMate',
    installIOS:
      'No iPhone, abra no Safari, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.',
    installOther: 'No menu do navegador, procure **Instalar app** ou **Adicionar à tela inicial**.',
    data: 'Seus dados',
    dataSummary: (meals: number, days: number, reports: number) =>
      `${meals} refeições em ${days} dias · ${reports} relatórios. Tudo fica salvo apenas neste aparelho — faça um backup de vez em quando para não perder nada se trocar de celular.`,
    lastBackup: 'Último backup:',
    never: 'nunca',
    export: 'Exportar backup',
    import: 'Importar backup',
    exported: 'Backup salvo nos seus arquivos.',
    saveCloud: 'Salvar no Drive ou iCloud',
    saveCloudHint:
      'No menu que abrir, escolha **Drive** (Android) ou **Salvar em Arquivos** e depois Google Drive ou iCloud Drive (iPhone). Para recuperar, toque em **Importar backup** e escolha o arquivo.',
    shared: 'Backup salvo.',
    reminder: 'Lembrete de backup',
    reminderOptions: { off: 'Desligado', daily: 'Todo dia', weekly: 'Toda semana' },
    reminderHint:
      'O lembrete aparece na tela inicial quando há registros novos que ainda não estão em nenhum backup.',
    importTitle: 'Importar backup?',
    importMessage: (meals: number, reports: number) =>
      `O arquivo tem ${meals} refeições e ${reports} relatórios. Eles serão juntados aos seus dados atuais — nada será apagado.`,
    importConfirm: 'Importar',
    imported: (meals: number) => `Backup importado: ${meals} refeições.`,
    customFoods: 'Meus alimentos',
    customFoodsText: 'Alimentos que você classificou. Toque no lápis para mudar a categoria.',
    changeCategory: (name: string) => `Mudar categoria de ${name}`,
    removeFood: (name: string) => `Remover ${name}`,
    removeFoodTitle: (name: string) => `Remover “${name}”?`,
    removeFoodMessage:
      'Os registros com este alimento continuam salvos, mas ficam sem classificação.',
    foodRemoved: 'Alimento removido.',
    reclassified: 'Classificação atualizada.',
    method: {
      title: 'Como a nota é calculada?',
      intro:
        'Cada alimento tem uma nota de **A** (melhor) a **E**, inspirada no Nutri-Score europeu, e um grau de processamento segundo o **Guia Alimentar para a População Brasileira** (in natura, ingredientes culinários, processados e ultraprocessados).',
      criteria: 'A nota da semana vai de 0 a 100 e combina cinco critérios:',
      items: {
        qualidade: 'Qualidade nutricional dos alimentos',
        processamento: 'Grau de processamento',
        frutas_verduras: 'Frutas, verduras e legumes (meta: 5 porções por dia)',
        variedade: 'Variedade de alimentos',
        regularidade: 'Regularidade do café da manhã, almoço e jantar',
      } satisfies Record<ScoreComponentKey, string>,
      servings:
        'A quantidade conta, sem precisar pesar nada: **8 fatias de pizza** pesam mais que uma. Sem quantidade, cada item vale uma porção comum. Verduras do mesmo prato somam como uma salada, de até 2 porções, e temperos como alho, cebola e limão não contam como porção.',
      supplements:
        'Suplementos como **creatina, colágeno e vitaminas** ficam no diário, mas não têm nota: não melhoram nem pioram o resultado.',
      letters: (thresholds: string, min: number) =>
        `Depois, os pontos viram letra: ${thresholds} e E abaixo de ${min}.`,
      threshold: (grade: Grade, min: number) => `${grade} a partir de ${min}`,
      disclaimer:
        'As notas são estimativas para ajudar você a perceber padrões — não substituem a orientação de um(a) nutricionista.',
    },
    danger: 'Apagar dados',
    dangerText: 'Remove todas as refeições, relatórios e configurações deste aparelho.',
    eraseAll: 'Apagar todos os dados',
    eraseTitle: 'Apagar todos os dados?',
    eraseMessage:
      'Todas as refeições, relatórios e configurações deste aparelho serão apagados. Se quiser guardar uma cópia, exporte um backup antes.',
    eraseConfirm: 'Apagar tudo',
    version: (version: string) => `EatMate ${version} · seus dados ficam só com você.`,
  },

  backup: {
    invalidJson: 'O arquivo não é um backup válido do EatMate (JSON inválido).',
    notEatmate: 'Este arquivo não parece ser um backup do EatMate.',
    tooLarge: 'O arquivo é grande demais para ser um backup do EatMate.',
    readError: 'Não foi possível ler o arquivo.',
    importError: 'Não foi possível importar o arquivo.',
  },

  notFound: {
    title: 'Página não encontrada',
    text: 'Este endereço não existe no EatMate.',
    home: 'Voltar ao início',
    errorTitle: 'Algo deu errado',
    errorText: 'Seus dados continuam salvos neste aparelho. Tente recarregar o app.',
    reload: 'Recarregar o app',
  },

  /** Relatório em texto (Markdown), para colar em uma IA, no WhatsApp ou em um e-mail. */
  export: {
    title: 'Relatório alimentar',
    name: 'Nome',
    period: 'Período',
    periodValue: (start: string, end: string, registered: number, total: number) =>
      `${start} a ${end} (${registered} de ${total} dias registrados)`,
    meals: 'Refeições registradas',
    items: 'Itens',
    overall: 'Nota geral',
    noData: 'sem dados suficientes',
    previous: (period: string) => `Período anterior (${period})`,
    howCalculated: 'Como a nota foi calculada',
    weight: (percent: number) => `peso ${percent}%`,
    positives: 'Pontos positivos',
    attention: 'Pontos de atenção',
    markers: 'Marcadores de consumo alimentar',
    markersIntro: (days: number) => `Dias com consumo, de ${days} dias registrados:`,
    idealDaily: 'ideal: todos os dias',
    idealAvoid: 'ideal: evitar',
    grades: 'Qualidade dos alimentos (escala A a E)',
    nova: 'Grau de processamento (classificação NOVA)',
    groups: 'Grupos de alimentos',
    groupLine: (group: string, count: number, days: string) => `${group}: ${count}x em ${days}`,
    fruitsAndVegetables: (perDay: string) =>
      `Frutas, verduras e legumes: média de ${perDay} porções por dia.`,
    mealsTitle: 'Refeições registradas',
    mealLine: (meal: string, n: number, days: string) => `${meal}: ${n} de ${days}`,
    topFoods: 'Alimentos mais frequentes',
    diary: 'Diário alimentar',
    dayGrade: (grade: Grade) => `nota do dia: ${grade}`,
    noRecord: '(sem registro)',
    note: 'Observação',
    footer: (date?: string) =>
      `Gerado pelo EatMate${date ? ` em ${date}` : ''}. As notas (A a E) e o grau de processamento são estimativas automáticas, inspiradas no Nutri-Score e no Guia Alimentar para a População Brasileira. Este relatório não substitui a orientação de um(a) nutricionista.`,
    aiIntro: (name: string, period: string) =>
      `Olá! ${name ? `Sou ${name} e registrei` : 'Registrei'} minha alimentação no app EatMate. Abaixo está o meu relatório de ${period}.`,
    aiAsk: [
      'Com base nele, por favor:',
      '1. Avalie os pontos fortes e fracos da minha alimentação;',
      '2. Sugira melhorias práticas e realistas, respeitando a cultura alimentar brasileira;',
      '3. Proponha trocas simples para os itens com nota D ou E;',
      '4. Monte um exemplo de cardápio para um dia, com café da manhã, almoço, lanche e jantar.',
    ],
    aiNote:
      'Observação: as notas A–E e o grau de processamento foram estimados automaticamente pelo app.',
  },
};

export type Messages = typeof pt;

# EatMate — guia de desenvolvimento

O EatMate é um **PWA** (aplicativo web instalável) sem servidor: React 19, TypeScript, Vite, React Router, Dexie (IndexedDB), vite-plugin-pwa, Vitest e Playwright. Os dados ficam no navegador de cada pessoa.

## Rodando no computador

Requisitos: [Node.js](https://nodejs.org/) 22 ou mais novo.

```bash
npm install
npm run dev        # abre em http://localhost:5173
```

| Comando                                                                         | O que faz                                                                                                    |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `npm run build`                                                                 | gera a versão final em `dist/`                                                                               |
| `npm run preview`                                                               | serve a versão final localmente                                                                              |
| `npm test`                                                                      | testes unitários (Vitest)                                                                                    |
| `npm run test:e2e`                                                              | testes de ponta a ponta no navegador (Playwright) — na primeira vez, rode `npx playwright install chromium`  |
| `npm run lint` / `npm run typecheck` / `npm run format`                         | qualidade do código                                                                                          |
| `npm run icons`                                                                 | gera os ícones PNG a partir do desenho em SVG                                                                |
| `SCREENSHOTS_DIR=./capturas npm run screenshots`                                | tira capturas de todas as telas com dados de exemplo                                                         |
| `README_SHOTS_DIR=docs/screenshots/en README_SHOTS_LANG=en npm run screenshots` | refaz as 4 capturas do README (início, registro, relatório e histórico) em inglês (`en`) ou português (`pt`) |

## Como o projeto está organizado

```
src/
├── domain/            regras do app, sem interface (fáceis de testar)
│   ├── foods.ts           base de alimentos (nota A–E, NOVA, grupo, apelidos em português)
│   ├── foodNames/         nomes e apelidos dos alimentos em en, es, de, fr e it, e os nomes internacionais
│   ├── lang/              regras de cada idioma para entender o texto (plural, números, unidades…)
│   ├── parser.ts          entende o texto digitado ("2 fatias de pão…", "a cup of coffee…")
│   ├── tokens.ts          o texto em palavras, com as regras do idioma (base do parser e dos dois seguintes)
│   ├── negation.ts        o que a pessoa disse que não comeu ("não comi arroz, só salada")
│   ├── quantity.ts        números, metades e frações ("metade de um abacate", "uma xícara e meia")
│   ├── typos.ts           palavras parecidas, pelas letras e pelo som ("macarao", "linguissa")
│   ├── servings.ts        quantidade digitada → porções (quanto cada item pesa na nota)
│   ├── scoring.ts         nota de 0 a 100 e letra A–E
│   ├── evolution.ts       a nota do termômetro em cada dia, para o gráfico de evolução
│   ├── goal.ts            meta da semana: objetivos, andamento e sugestão
│   ├── repeat.ts          quais refeições oferecer para repetir
│   ├── favorites.ts       alimentos marcados com a estrela: ordem e quantidade da última vez
│   ├── reread.ts          releitura do histórico: o que estava com "?" e o app reconhece hoje
│   ├── reasons.ts         por que esta nota: o que pesa a favor e contra em cada alimento
│   ├── swaps.ts           trocas que ajudam: alternativas de cada alimento e o ganho na nota
│   ├── report.ts          monta o relatório (marcadores, grupos, diário…)
│   ├── insights.ts        pontos positivos e de atenção (como chaves; o texto vem das mensagens)
│   ├── periods.ts         semanas, relatórios automáticos, "desatualizado"
│   └── exportText.ts      relatório em texto (Markdown) e pedido para a IA
├── i18n/              idiomas da interface
│   ├── messages/          textos de cada idioma (pt.ts é a referência; os outros seguem o mesmo tipo)
│   ├── format.ts          datas e números no formato de cada país (Intl)
│   └── I18nProvider.tsx   idioma escolhido (Perfil → Idioma) ou o do aparelho
├── data/              banco local (IndexedDB via Dexie), backup e relatórios salvos
├── components/        peças da interface (termômetro, escala A–E, relatório…)
├── screens/           as telas do app
└── styles/            visual (tema claro e escuro, impressão/PDF)
e2e/                   testes de ponta a ponta (Playwright), em português e em outros idiomas
```

## Idiomas

- **Textos da interface:** `src/i18n/messages/pt.ts` define todos os textos. Cada idioma (`en.ts`, `es.ts`…) tem exatamente a mesma estrutura — o TypeScript avisa se faltar algum texto. Para incluir um idioma novo, crie o arquivo de mensagens, as regras em `src/domain/lang/`, a tabela de alimentos em `src/domain/foodNames/` e adicione o código em `src/domain/language.ts` e `src/i18n/languages.ts`.
- **Erros de escrita:** `fixTypos` (em `parser.ts`) só olha para palavras que não estão em nenhum alimento e só troca se o resultado for um alimento. O item guarda o texto digitado em `typed`, para a tela mostrar e desfazer (não é salvo com a refeição). Em `lang/<idioma>.ts`, `sounds` diz que letras soam igual ("ss" e "ç") e `notTypos` lista palavras comuns que se parecem com comida, mas não são ("filha" não é "folha"). Se o app trocar uma palavra do dia a dia por comida, inclua-a em `notTypos`.
- **O que não foi comido:** `dropNotEaten` (em `negation.ts`) roda antes da leitura dos alimentos e tira do texto o que foi negado. As palavras de cada idioma ficam em `negation`, em `lang/<idioma>.ts`, e os comentários de `NegationRules` (`lang/types.ts`) explicam cada lista. A regra para casos novos: na dúvida, o alimento fica, porque um item a mais aparece na tela e um item que sumiu passa despercebido. Por isso a vírgula encerra a negação ("não comi arroz, feijão" registra o feijão). `negation.test.ts` repete frases com todos os alimentos da base, para uma palavra nova não quebrar o nome de um alimento. "Sem queijo" não passa por aqui: é um detalhe do alimento e fica no nome.
- **Alimentos:** a nota, o grupo e o grau de processamento ficam em `foods.ts` (um só lugar). Cada idioma só traduz os nomes (`foodNames/<idioma>.ts`: `id → [nome, apelidos…]`). Os testes conferem se todos os alimentos foram traduzidos e se nenhum nome aparece em dois alimentos diferentes.
- **Nomes internacionais:** `foodNames/international.ts` guarda os nomes escritos do mesmo jeito em vários idiomas ("burrata", "quark", "ramen", "tiramisu", marcas…). Eles valem em todos os idiomas, depois da tabela do idioma: se a palavra já tem outro sentido ali ("latte" é leite em italiano; "feta" é fatia na Argentina), vale o do idioma. Nomes comuns em algum idioma ("pasta", "toast", "empanada"…) ficam só nas tabelas de cada idioma.
- **Relatórios salvos** guardam números e chaves, não frases. Por isso, trocar o idioma muda também os relatórios antigos. Relatórios da versão 1 (que guardavam o texto em português) são gerados novamente no formato novo ao abrir o app ou ao importar um backup.

## Onde os dados ficam

- **Banco principal:** IndexedDB (via Dexie), em `src/data/db.ts` e `src/data/repo.ts`.
- **Cópia de segurança automática:** `src/data/mirror.ts` guarda no `localStorage` cada refeição, alimento personalizado, perfil e configuração, **antes** de gravar no banco. Em alguns aparelhos (Safari no iPhone) o IndexedDB às vezes demora ou deixa de confirmar uma gravação; se o app recarregasse nessa hora, o registro se perderia. Ao abrir o app (e ao voltar para ele), `syncWithMirror` repõe no banco o que estiver faltando e copia para o `localStorage` o que só existe no banco. Relatórios não entram na cópia: são gerados de novo a partir das refeições.
- **Backup na nuvem:** `src/lib/saveBackup.ts` manda o arquivo de backup pelo menu de compartilhar do celular (Web Share com arquivos), de onde a pessoa escolhe Google Drive, iCloud etc.; sem esse menu (computador), o arquivo é baixado. O Chrome não compartilha arquivos JSON, então lá o mesmo conteúdo vai como `.txt` (a importação aceita os dois). O arquivo é montado com os dados já carregados na tela, porque o iPhone só abre o menu logo depois do toque.
- **Rascunhos:** `src/data/drafts.ts` guarda no `localStorage`, a cada mudança, o que foi escrito e ainda não foi salvo: um rascunho para a refeição nova e um para cada refeição em edição. Ao abrir o registro de novo, a tela oferece continuar ou descartar. Eles valem por 7 dias e não entram no backup.
- **Importar um backup:** junta com o que já está no aparelho. Se a mesma refeição (ou relatório) está nos dois, vale a versão mais nova; uma refeição excluída no aparelho volta.
- **Lembrete de backup:** `src/domain/backupReminder.ts` decide quando a tela inicial mostra o lembrete: há registros novos desde o último backup e já passou 1 dia (diário) ou 7 dias (semanal, o padrão) do calendário. Não há notificações: notificações com o app fechado exigiriam um servidor de push.
- **Favoritos:** ficam nas configurações (`settings.favorites`), então já entram na cópia de segurança e no backup; ao importar, as duas listas são somadas. Um favorito guarda só o nome do item e o alimento. A quantidade e a ordem saem das refeições registradas (`favorites.ts`), para não haver um segundo lugar a atualizar.
- **Releitura do histórico:** `src/domain/reread.ts` lê de novo os nomes sem classificação, e a tela inicial (`RereadCard`) oferece os que o app reconhece agora. A leitura é feita aos poucos (`useRereadings`), para não travar a tela. Nada muda sem confirmação: `applyRereadings` atualiza as refeições aceitas, guarda as recusas em `settings.leftUnknown` (par nome e alimento, que também vai no backup) e devolve como desfazer. Se um nome passa a ser reconhecido como outro alimento, ele é oferecido de novo.
- **Gravações não travam a tela:** cada gravação espera a confirmação do banco por no máximo 1,5 s (`writeOptions.timeoutMs`); se demorar mais, o registro já está garantido na cópia local. Se o banco recusar a gravação, a cópia é desfeita e a tela mostra o erro.

## Como a nota é calculada

A base tem **314 alimentos** reconhecidos por mais de **2.700 nomes e apelidos** em português (e tabelas equivalentes nos outros idiomas). Cada alimento tem:

- uma **nota de A a E**, estimada a partir da lógica do [Nutri-Score](https://www.santepubliquefrance.fr/en/nutri-score) (açúcar, gordura saturada, sal e calorias pesam contra; fibras, proteínas, frutas, verduras e leguminosas pesam a favor);
- o **grau de processamento** da classificação NOVA, usada no [Guia Alimentar para a População Brasileira](https://www.gov.br/saude/pt-br/assuntos/saude-brasil/publicacoes-para-promocao-a-saude/guia_alimentar_populacao_brasileira_2ed.pdf).

**Suplementos** (creatina, colágeno, pré-treino, vitaminas…) são a exceção: o app os reconhece, mas eles não têm nota nem NOVA e ficam fora de todas as contas. Uma refeição só com suplemento não conta como refeição. Use `isScored` (`groups.ts`) antes de ler `grade` ou `nova`.

| Critério                                                       | Peso |
| -------------------------------------------------------------- | ---- |
| Qualidade nutricional (média das notas dos alimentos)          | 40%  |
| Grau de processamento (mais in natura, menos ultraprocessados) | 20%  |
| Frutas, verduras e legumes (meta: 5 porções por dia)           | 20%  |
| Variedade de alimentos de boa qualidade                        | 10%  |
| Regularidade do café da manhã, almoço e jantar                 | 10%  |

Os três primeiros critérios usam **porções**, não o número de itens. As regras ficam em [`src/domain/servings.ts`](../src/domain/servings.ts):

- **Quantidade digitada vira porções aproximadas**, de 0,5 a 4 por item (até 2 para frutas e verduras): "2 fatias" de pizza são 1 porção; "200 g" de brócolis, 2 (o teto). Sem quantidade, ou se ela não diz quanto foi ("grande"), o item vale 1.
- **Frações de algo grande contam pelo tamanho inteiro:** "1/4 de melão" são 1,5 porção, porque um melão tem 6 (`SERVINGS_IN_WHOLE`). "1 melão" continua valendo 1: quem escreve assim costuma querer dizer uma porção.
- **Verduras sem quantidade na mesma refeição são um prato só:** a primeira vale 1 porção (1,25 para misturas, como "salada"), cada outra soma 0,25, até 2 no total.
- **Temperos** (alho, cebola, cheiro-verde, limão, sal e adoçante) não são porção de fruta ou verdura e têm meio peso nas médias. **Água, café e chá** valem sempre 1: beber mais não dilui o resto.
- **As medidas dos seis idiomas ficam numa tabela só**, porque a quantidade é salva como foi digitada e a pessoa pode trocar de idioma. Ao incluir uma unidade em `lang/`, inclua também em `servings.ts` (um teste avisa se faltar).

**A nota de hoje é parcial.** Enquanto o dia não acaba, as metas de frutas e verduras, variedade e regularidade valem um terço por refeição principal que já passou (`mainMealsSoFar`, em `meals.ts`); com o jantar registrado, a conta é a do dia completo. Isso vale para toda nota que inclui hoje: a do dia e a dos 7 dias, no termômetro, no gráfico de evolução, nas trocas e no relatório. Nos 7 dias, hoje pesa como a parte do dia que já passou: de manhã, a média é de 6 dias e um terço. Um relatório salvo no meio do dia guarda a nota que estava na tela; gerado de novo depois, conta o dia inteiro.

Ao mudar o cálculo, aumente `SCORE_VERSION` em `scoring.ts`: os relatórios salvos não mudam sozinhos, mas aparecem como desatualizados, com o aviso de que o cálculo mudou.

Letras: **A** ≥ 85, **B** ≥ 70, **C** ≥ 55, **D** ≥ 40 e **E** abaixo disso. O relatório também traz os **marcadores de consumo** do formulário do SISVAN (Ministério da Saúde). O código está em [`src/domain/scoring.ts`](../src/domain/scoring.ts).

## Publicando o site (GitHub Pages)

O workflow [`deploy.yml`](../.github/workflows/deploy.yml) publica o app a cada push na branch `main`. Para funcionar:

1. A branch padrão do repositório deve ser a `main` (**Settings → General → Default branch**). O ambiente `github-pages` só aceita publicar a partir das branches liberadas em **Settings → Environments → github-pages**.
2. Em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions**.
3. Para publicar na hora: **Actions → Publicar no GitHub Pages → Run workflow**.

Enquanto o Pages não estiver ativado, o workflow não falha: ele só pula a publicação e deixa um aviso. Como o app usa caminhos relativos e rotas com `#`, ele também funciona em qualquer hospedagem de arquivos estáticos (Netlify, Vercel, Cloudflare Pages…) — basta publicar a pasta `dist/`.

O workflow [`ci.yml`](../.github/workflows/ci.yml) roda formatação, lint, tipos, testes unitários, build e os testes no navegador a cada push.

## Criando uma nova versão (Release)

1. Atualize `version` no `package.json` (ex.: `1.1.0`) e escreva as novidades no topo do [`CHANGELOG.md`](../CHANGELOG.md), numa seção `## [1.1.0] - AAAA-MM-DD`.
2. Depois que isso estiver na `main`, crie a versão de um destes jeitos:
   - **Pelo site do GitHub:** **Actions → Criar versão (Release) → Run workflow** e informe a versão (`1.1.0`); ou
   - **Pelo terminal:** `git tag v1.1.0 && git push origin v1.1.0`.
3. O workflow [`release.yml`](../.github/workflows/release.yml) roda os testes, gera o build, anexa o arquivo `eatmate-web-v1.1.0.zip` (para quem quiser hospedar o app em outro lugar) e publica a Release com as notas do `CHANGELOG.md`.

Quem já usa o app recebe a atualização sozinho: o EatMate mostra o aviso "Nova versão disponível".

## Ideias para próximas versões

- Sincronizar entre aparelhos (com conta opcional).
- Integração direta com uma IA (por exemplo, a API do Claude) para gerar sugestões dentro do app.
- Lembretes de registro nos horários das refeições.
- Registro de água e de como a pessoa se sentiu após comer.
- Escanear código de barras de produtos (Open Food Facts) para usar o Nutri-Score oficial do produto.

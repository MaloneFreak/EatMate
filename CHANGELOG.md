# Histórico de mudanças

Todas as mudanças importantes do EatMate ficam registradas aqui. As versões seguem o [versionamento semântico](https://semver.org/lang/pt-BR/).

## [Não lançado]

### Novidades

- **Por que esta nota?** Toque na letra de um alimento, ao registrar, na tela do dia ou em **Alimentos mais frequentes**, para ver o que pesa a favor e contra, o grau de processamento e, quando houver, opções para variar. Nos seis idiomas. As notas não mudam.
- **Por que mel e açúcar têm nota E:** ao registrar um deles, uma frase explica que a letra avalia o alimento em si e que uma quantidade pequena pesa menos na nota da refeição.

- **Rascunho da refeição:** sair sem salvar guarda o que você escreveu por 7 dias. Ao abrir o registro de novo, escolha **Continuar** ou **Descartar**. Vale também ao editar uma refeição.
- **Desfazer ao excluir:** depois de excluir uma refeição ou um dia, o aviso traz o botão **Desfazer**.
- **Botão voltar do Android:** com uma janela aberta, fecha só a janela, sem trocar de tela (no Chrome e em navegadores parecidos).

### Correções

- **Café com mel vale o mesmo que café com açúcar.** Antes, "café com açúcar" era um item só, com nota C, mas "café com mel" virava café e mel (E), e a nota da refeição ficava pior. Agora os dois têm nota C. Refeições já salvas não mudam.
- **Salvar registra também o que ficou escrito no campo**, sem precisar de Enter ou "+". Antes, esse texto era ignorado sem aviso.
- **Importar um backup antigo não desfaz o que você corrigiu depois dele**, e o arquivo agora traz a frequência do lembrete de backup.
- **O app não fica mais parado na abertura** quando o banco de dados do aparelho não responde: um aviso oferece recarregar.
- O histórico e os relatórios não dizem mais, por um instante, que estão vazios.
- Falhas ao salvar, excluir ou gerar relatórios mostram um aviso em todas as telas.
- O aviso de versão nova não aparece no meio de um registro, e o app instalado procura versões novas quando volta a aparecer.
- **O aviso de atualização não se repete mais.** Quando saíam várias versões seguidas, **Atualizar** instalava só a primeira e o mesmo aviso voltava. Agora vai direto para a mais nova.
- O iPad mostra as instruções certas para instalar o app.

## [1.8.1] - 2026-12-25

### Correções

- **Nomes das refeições inteiros:** em celulares, nomes como "Almoço" e "Breakfast" quebravam no meio da palavra no quadro **Hoje**. Agora ocupam a largura toda do quadro. Na tela de registrar, o mesmo foi corrigido para os nomes longos em alemão e inglês.

## [1.8.0] - 2026-12-25

### Novidades

- **Histórico atualizado:** o que ficou com "?" em registros antigos ganha nota quando o EatMate passa a reconhecer. Um aviso na tela inicial mostra quantos alimentos são.
  - Em **Conferir**, você vê cada alimento, a nota, quantas vezes ele aparece e o que tinha escrito. Desmarque o que não estiver certo: ele fica como estava e não é oferecido de novo.
  - Nada muda sem você confirmar, e dá para desfazer logo depois.
  - A nota dos dias em que esses alimentos aparecem pode mudar. Os relatórios já salvos continuam iguais e aparecem como desatualizados, para você gerar de novo se quiser.

## [1.7.0] - 2026-12-25

### Novidades

- **Favoritos:** toque na estrela de um alimento ao registrar uma refeição, e da próxima vez ele aparece logo abaixo do campo de texto. Um toque adiciona, outro tira.
  - A quantidade já vem preenchida com a da última vez, e dá para mudar antes de salvar.
  - Aparecem primeiro os favoritos que você mais come naquela refeição: o café no café da manhã, o arroz no almoço.
  - Em **Editar**, ao lado da lista, você tira o que não quer mais. Os favoritos vão junto no backup.

### Correções

- **Abrir um registro logo depois de salvar outro não volta mais para o início.** Quem tocava em **Registrar refeição** menos de meio segundo depois de salvar era levado de volta à tela inicial e perdia o que tinha começado a escrever.

## [1.6.2] - 2026-12-25

### Correções

- **O app entende o que você não comeu**, nos seis idiomas. Antes, "não comi arroz, só salada" registrava também o arroz. Agora fica só a salada.
  - Vale para "arroz, mas não feijão", "nem arroz nem feijão", "salada em vez de arroz", "troquei o refrigerante por água", "pulei a sobremesa" e para o "não" no fim: "salada sim, arroz não".
  - Quem comeu menos também comeu: "não comi muito arroz" e "não gostei do bolo" continuam registrando o alimento. Na dúvida, o item aparece na lista e você tira com um toque.
  - Se não sobrar nada para registrar, o app avisa que entendeu que você não comeu aquilo. Enquanto você escreve "não comi…", ele não sugere alimentos.
- **Metades e frações contam como você escreveu.** "Metade de um abacate" valia um inteiro. Agora o app entende "metade de", "um quarto de", "uma banana e meia", "uma xícara e meia", "meia dúzia", "um par de ovos" e "½".
  - "Pizza meia calabresa e meia mussarela" é uma pizza só, e "meio-dia" não é mais uma quantidade.
  - Uma fração de melancia, melão, abacaxi ou frango conta pelo tamanho deles: "1/4 de melão" são 1,5 porção. Isso vale também para refeições antigas; os relatórios já salvos não mudam.

## [1.6.1] - 2026-12-25

### Correções

- **A nota dos 7 dias não cai mais só porque o dia começou.** Ao registrar o café da manhã, o termômetro contava hoje como um dia inteiro e cobrava o almoço, o jantar e as frutas que ainda não tinham acontecido. Para quem come igual toda semana, isso tirava 2 ou 3 pontos de manhã, que voltavam até a noite. Agora hoje conta só pelas refeições que já passaram, como na nota do dia.
  - O gráfico de evolução, as trocas e o relatório salvo mostram a mesma nota do termômetro.
  - As notas dos dias completos e os relatórios já salvos não mudam.

## [1.6.0] - 2026-12-24

### Novidades

- **Meta da semana:** escolha um objetivo simples e em quantos dias quer cumpri-lo, como "4 porções de frutas e verduras por dia, em 5 dias" ou "sem bebidas adoçadas, em 4 dias". A tela inicial mostra os 7 dias da meta, o que falta hoje e como foi a semana anterior.
  - São sete objetivos: frutas e verduras, feijão, café da manhã, e dias sem bebidas adoçadas, doces, embutidos ou salgadinhos. Ao escolher, você vê como foram os seus últimos 7 dias, e o app sugere um passo possível, não o ideal de uma vez.
  - A semana começa no dia em que você escolhe e depois recomeça sozinha. O andamento sai das refeições registradas: corrigir um dia corrige a meta também.
  - É opcional. O convite aparece depois de 3 dias de registros e some com **Agora não**. Dá para escolher, mudar ou remover a meta em **Perfil**.
- **Trocas que ajudam:** o relatório atual mostra até três trocas a partir do que você mais repetiu na semana, como refrigerante por água ou biscoito recheado por fruta. Cada uma vem com alternativas e com os pontos que renderia na sua nota, calculados com os seus próprios registros.
  - O que apareceu só uma vez não gera sugestão, e o que você já costuma comer aparece primeiro entre as alternativas.
  - Na tela inicial, dia sim, dia não, a dica do dia dá lugar a uma dessas trocas.

### Correções

- **Açúcar e mel não contam mais como doce no relatório.** Antes, "café com leite e açúcar" contava como um dia com doces, mas "café com açúcar" não. Agora nenhum dos dois conta. A nota não muda.
- **O primeiro toque depois de "Começar" não se perde mais.** Ao entrar pela primeira vez, o app abria a tela inicial, voltava às boas-vindas e abria de novo, tudo em um instante. Um toque nesse intervalo podia ser desfeito.

## [1.5.0] - 2026-12-24

### Novidades

- **Repetir uma refeição com um toque:** a tela inicial oferece o que você costuma comer naquele horário ("Café da manhã: o mesmo de novo?"). Toque em **Repetir** e está registrado, com as mesmas quantidades. Se foi sem querer, o aviso tem **Desfazer**. Se algo mudou, toque em **Mudar algo** antes de salvar.
- **Repetir também no formulário e no Histórico:** ao registrar, escolha uma das suas refeições de costume e ajuste o que quiser. No **Histórico**, toda refeição de outro dia tem o botão **Repetir hoje**.
- **A nota do dia aparece na tela inicial**, no cartão "Hoje", com as porções de frutas e verduras que você já comeu.
- **A nota de hoje agora é justa desde o café da manhã.** Antes, a tela do dia cobrava logo cedo as 5 porções de frutas e verduras e as três refeições do dia inteiro, e um bom café da manhã podia ficar com C. Agora ela mostra a **nota até agora**, que só conta as refeições que já passaram. As notas dos outros dias, dos 7 dias e dos relatórios salvos não mudam.
- **Gráfico de evolução em Relatórios:** veja como a sua nota mudou no último mês, em 3 meses ou desde o começo. Toque ou arraste o dedo na linha para ver a nota de cada data. Ele aparece logo depois da primeira semana de registros.

### Correções

- **A tela inicial acompanha o relógio.** Antes, com o app aberto de um dia para o outro, "Hoje" continuava mostrando o dia anterior.

## [1.4.0] - 2026-12-24

### Novidades

- **Erros de escrita são corrigidos:** "macarao", "linguissa", "xuxu", "pop corn" e "pao intregal" agora viram o alimento certo, e as sugestões também aparecem com a palavra errada. O app sempre mostra o que você escreveu. Se ele se enganar, toque em **Não é isso** para voltar ao texto original. Na dúvida entre dois alimentos, ele não troca nada e deixa você classificar.
- **Suplementos:** creatina, colágeno, pré-treino, hipercalórico, aminoácidos, ômega 3, vitaminas e outros agora são reconhecidos e aparecem no diário **sem nota**. Eles não mudam a nota, a variedade nem o relatório. Se o app não conhecer o seu, dá para classificá-lo como suplemento.
- **8 alimentos novos com nota própria:** alfajor, bubble tea, cerveja sem álcool, carne vegetal, kani, prato congelado, sal e adoçante.
- **Quase 2.000 nomes novos nos seis idiomas**, como palha italiana, pasta de pistache, fricassê, barreado, empanada, coração de galinha, pirão e x-burger. Diminutivos também valem: "arrozinho", "saladinha", "suquinho".

### Melhorias

- **A nota ficou mais justa: agora as quantidades contam.** "8 fatias de pizza" pesam mais que uma, e "6 latas" de refrigerante pesam mais que uma lata. Continua sem precisar pesar nem contar calorias: sem quantidade, cada item vale uma porção comum. Funciona nos seis idiomas, com medidas caseiras ("2 fatias", "3 colheres de sopa"), contagens ("10 uvas", "meio abacate"), peso e volume ("200 g", "600 ml").
- **O mesmo prato tem quase a mesma nota, escrito com mais ou menos detalhe.** Antes, trocar "salada" por "alface, tomate, cebola, cenoura e pepino" podia somar 17 pontos no dia. Agora as verduras do mesmo prato somam como uma salada, de até 2 porções.
- **Alho, cebola, cheiro-verde e limão não contam mais como porção de fruta ou verdura.**
- **As notas podem mudar um pouco**, inclusive as de dias que já passaram. Os relatórios salvos continuam como estavam e aparecem como desatualizados: toque em **Gerar novamente** para usar o cálculo novo.

### Correções

- **O que você não comeu não conta mais.** Em "hambúrguer sem queijo", o queijo fica de fora. "Zero açúcar" e "sugar free" não somam açúcar.
- **"Purê de batata doce" não soma mais um doce, e "banana frita" não soma mais uma batata frita.** O mesmo vale para casos parecidos em inglês e espanhol, como "sweet popcorn" e "pavo asado".
- **Cerveja e vinho sem álcool não contam mais como álcool.**

## [1.3.0] - 2026-11-19

### Novidades

- **Backup na nuvem:** em **Perfil → Salvar no Drive ou iCloud**, o backup vai pelo menu de compartilhar do celular para o Google Drive (Android) ou para o app Arquivos, no iCloud Drive ou no Google Drive (iPhone). Para recuperar, é só importar o arquivo.
- **Lembrete de backup:** a tela inicial avisa quando há registros novos sem backup. O aviso é semanal, mas pode ser diário ou desligado em **Perfil → Lembrete de backup**, e "Agora não" adia o aviso.

### Melhorias

- Ao restaurar um backup, a data do último backup passa a ser a do arquivo. O app só volta a lembrar quando houver registros novos.

## [1.2.0] - 2026-10-29

### Novidades

- **O app conhece muito mais alimentos.** Em português, os nomes reconhecidos passaram de cerca de 1.100 para mais de 2.200, e todos os idiomas ganharam nomes novos: queijos (burrata, quark, halloumi, feta, brie…), pratos de vários países (ramen, poke, curry, falafel, tabule, tiramisu…), frutas e verduras brasileiras (jaca, pinha, bacuri, taioba, ora-pro-nóbis…), peixes, carnes, cervejas, chocolates e outras marcas.
- **16 alimentos novos, com nota própria:** cordeiro, pato, alcachofra, couve-de-bruxelas, erva-doce, brotos, algas, jaca, pinha, falafel, tempeh, muesli, cuscuz marroquino, grãos integrais (cevada, bulgur, trigo sarraceno…), ramen e temperos e especiarias (canela, pimenta, vinagre…).
- **Nomes internacionais valem em todos os idiomas:** "burrata", "quark" ou "tiramisu" são reconhecidos em português, inglês, espanhol, alemão, francês e italiano.

### Correções

- "Queijo brie", "arroz basmati" e outros nomes seguidos do mesmo alimento viram um item só. Antes, o alimento contava duas vezes na nota.
- Em alemão, francês e italiano, especiarias e ervas secas (canela, gengibre, alecrim, tomilho, ervas de Provença…) não contam mais como porção de verdura.

## [1.1.0] - 2026-10-25

### Melhorias

- **O app abre mais rápido.** A primeira abertura baixa só o idioma escolhido, não os seis; relatórios e perfil são baixados quando abertos pela primeira vez. As bibliotecas ficam num arquivo à parte, que continua em cache entre as versões. Tudo segue funcionando sem internet.
- **Telas estreitas:** a escala de notas do relatório não passa mais da borda em celulares de 320 px, a data do registro não fica cortada (a hora desce para a linha de baixo), e títulos e rótulos da barra de navegação se ajustam à largura da tela.
- Campos em foco não ficam escondidos atrás da barra de navegação.
- O app instalado pode girar para a horizontal (tablets e Chromebooks).

### Segurança

- **Backup importado com limites:** arquivos acima de 20 MB ou com registros demais são recusados antes de travar o aparelho; nomes, observações e apelidos longos são cortados; marcações desconhecidas e campos extras são descartados.
- **Cópia de segurança local sem estourar:** quando o armazenamento do navegador enche, a cópia passa a guardar só os últimos 60 dias, em vez de parar de proteger os registros.
- Política de segurança de conteúdo (CSP): o app só carrega scripts, estilos, fontes e imagens do próprio site.
- O app não abre dentro de um iframe de outro site (proteção contra clickjacking).
- As GitHub Actions ficam fixadas pelo SHA do commit, o CI verifica vulnerabilidades conhecidas nas dependências e o Dependabot mantém tudo atualizado.

## [1.0.2] - 2026-10-18

### Correções

- **Seus registros não se perdem mais.** Em alguns celulares (principalmente iPhone), o armazenamento do navegador às vezes demorava ou deixava de confirmar uma gravação; se o app recarregasse nessa hora (por exemplo, numa atualização), o registro sumia. Agora cada alteração é guardada também numa cópia de segurança automática no aparelho, e ao abrir o app tudo o que estiver faltando é reposto. Atualizar o app nunca apaga o histórico.
- **Salvar só volta para o início com a refeição guardada.** A versão 1.0.1 voltava antes de a gravação terminar; agora o app espera a confirmação (no máximo um instante, já que a cópia de segurança garante o registro) e, se der erro, avisa e mantém você no formulário.

## [1.0.1] - 2026-10-18

### Correções

- **Salvar uma refeição volta para a tela anterior na hora**, e o aviso "Alterações salvas!" aparece assim que a gravação termina. Antes, em alguns celulares, o app ficava parado no formulário e o aviso só aparecia depois de voltar manualmente. O mesmo vale para excluir uma refeição, um dia ou um relatório.
- O botão de voltar não fica mais parado quando o app instalado é reaberto direto em uma tela: ele leva para o início.
- A setinha do seletor de idioma ficou alinhada, um pouco mais para dentro.

## [1.0.0] - 2026-10-18

Primeira versão do EatMate. 🎉

### Novidades

- **Registro de refeições do seu jeito:** escreva frases inteiras como _"tomei café com leite e comi 2 torradas"_ e o app separa os alimentos, com sugestões enquanto você digita, quantidades e observações. Dá para registrar na hora ou em dias anteriores.
- **Café da manhã, lanche da manhã, almoço, café da tarde, jantar e ceia**, com o horário sugerido automaticamente.
- **Termômetro da alimentação:** depois de 7 dias com registro, a tela inicial mostra a nota da semana (0 a 100) e a letra de **A a E**, no estilo do Nutri-Score.
- **Relatório completo:** como a nota foi calculada, pontos positivos e de atenção, marcadores de consumo, qualidade e grau de processamento dos alimentos, grupos alimentares, regularidade das refeições, alimentos mais frequentes, nota dia a dia e o diário completo.
- **Use o relatório onde quiser:** copiar para uma IA (ChatGPT, Gemini, Claude…), salvar em PDF para o nutricionista, compartilhar pelo WhatsApp ou baixar o arquivo.
- **Histórico de dias:** veja, edite ou exclua qualquer refeição ou o dia inteiro, com busca por alimento.
- **Histórico de relatórios:** um relatório é salvo automaticamente a cada semana. Se você corrigir algum dia depois, ele aparece como desatualizado e pode ser gerado de novo.
- **6 idiomas:** português, inglês, espanhol, alemão, francês e italiano — na interface, nos relatórios e no reconhecimento dos alimentos. O app abre no idioma do aparelho e pode ser trocado em **Perfil → Idioma**.
- **Funciona como aplicativo:** dá para instalar na tela inicial do celular e usar sem internet.
- **Privacidade:** sem cadastro e sem servidor — os dados ficam só no seu aparelho. Backup e restauração para trocar de celular.
- Tema claro e escuro, alimentos personalizados e um relatório de exemplo para ver como tudo funciona antes dos 7 dias.

[1.8.1]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.8.1
[1.8.0]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.8.0
[1.7.0]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.7.0
[1.6.2]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.6.2
[1.6.1]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.6.1
[1.6.0]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.6.0
[1.5.0]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.5.0
[1.4.0]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.4.0
[1.3.0]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.3.0
[1.2.0]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.2.0
[1.1.0]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.1.0
[1.0.2]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.0.2
[1.0.1]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.0.1
[1.0.0]: https://github.com/MaloneFreak/EatMate/releases/tag/v1.0.0

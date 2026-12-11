# Inventor (11–12 anos): implantação da proposta visual

Proposta no canvas: https://claude.ai/artifact/VFErXjEf6icJh3pDSG1u5B (26 telas e o mapa,
11/12/2026). Branch `qa/inventor-visual-20261211`, empilhada na do Construtor
(`qa/construtor-visual-20261211`, que já tem o Explorador): o Explorador e o Construtor entram na
staging primeiro.

## Como a faixa é escolhida

- Plataforma: `bandVisual(band)` (`community-kids/src/lib/band-visual.ts`) responde também
  `inventor`. Use `jeitoDeProjeto(visual)` onde a regra é do Construtor e do Inventor (o plano, a
  lista de casos, o acervo em lista, os topos `ConstrutorTopo`) e `tamanhoFx(visual)` para o
  modificador das peças `fx-*` (`ex`, `co`, `in`). O Inventor usa as telas do Construtor um passo
  mais densas e acrescenta o que é dele, com `visual === 'inventor'` só onde a tela muda de fato.
- Ferramentas: `creatorBandDeProjeto(band)` (core) é a pergunta "é o jeito do Construtor?" e vale
  para o Inventor; `creatorBandIsInventor(band)` e `StudioFeatures.inventor` (o host liga junto
  com `construtor`) marcam o que é só do Inventor. `creatorBandVisual` responde `construtor` para o
  Inventor: as galerias das quatro ferramentas são as do Construtor. `creatorBandLayout` continua
  só Faísca e Explorador.
- O roxo da faixa é `#6b3fd1` (`AGE_BANDS.inventor.defaultColor`), com o degrau `#4a2a9c`.

## Feito

| Lote | O quê |
| --- | --- |
| I0 | `bandVisual` com o Inventor, `jeitoDeProjeto` e `tamanhoFx`; tamanhos `--in` no `faisca.css`; menu com os ladrilhos do Inventor e só o grupo da página aberto (ele tem também Oficinas e Ranking); `creatorBandIsInventor`, `creatorBandDeProjeto` e `StudioFeatures.inventor` |
| I1 | Início: "Qual parte você vai testar agora?", as partes da aula em grade com o estado, a hipótese em aberto do diário, Continuar o teste, a meta do dia em anel (members dá `streak.xpToday`); primeira vez com "O que você já fez?" (nunca, blocos, código: `priorBlocks` e `priorCode`) |
| I2 | Trilha no roxo, a etapa de agora com o cartão ao lado e o baú no fim; o curso com o herói roxo |
| I3 | Aula: a investigação em quatro passos (reproduzir, hipótese com Sei/Suponho/Vou verificar, uma mudança, mesmo caso), o diário de testes fechado pela verificação do servidor, a faixa que fala da hipótese, o fim "Investigação concluída!" com testes e hipóteses e o "Conte o que você aprendeu" em três partes |
| I4 | Criar com o nível do Inventor (Jogo 2D e 3D, a frase do core) e "Novo na sua faixa: Ponte"; acervo com o formato de cada criação e a hora |
| I5 | Comunidade com os começos do Inventor (Testei e…, Uma sugestão para a parte…, Fiquei com uma dúvida…); Mostrar no Mural com "Como jogar" e "O que você fez e testou" no post |
| I6 | Oficinas com "Como você quer participar", guardado no aparelho como lembrete |
| I7 | Meu espaço com o diário de testes e "Como prefiro receber ajuda" (preferências da plataforma); o "Não achou?" do Como fazer ensina o pedido de ajuda em três partes |
| I8 | Estúdio: as partes do projeto embaixo do palco, com o estado de cada uma |
| I10 | Ponte: "O que o texto quer dizer" embaixo do código |
| I11 | Zappy: "Antes de usar, teste nos casos que você já conhece" |
| I15 | Pensa: o quadro inicial com o projeto, as partes ligadas por "depende de" e os cartões Dúvida, Hipótese, Verifiquei e Fonte |
| I1b | Primeira vez: "Qual tema você quer?" (espaço, floresta, cidade, fundo do mar) em `projectTheme`, com o primeiro projeto de três partes no tema |
| I2b | Curso: "Antes de começar" com as trilhas para relembrar que o Members já oferece |
| I3b | Aula: o teste só vai para o diário depois de uma mudança no projeto (o Estúdio avisa pelo `onStudioProjectChange`); na bancada, "Quem mais usa o que você mudou" lista as outras pilhas com a mesma variável ou função; a Ponte abre na aula para quem respondeu "Já escrevi código" (`priorCode`) |
| I6b | Oficina: a pergunta "Só para quem conduz" (`toTeacher` na mensagem da sala; a turma não vê) |
| I7b | Recados: o "Preciso de ajuda" do Inventor em três partes (queria, acontece, já tentei) |
| I9 | Estúdio: a categoria de objetos se chama "Fichas e coleções"; no Investigar, a lista de fichas em tabela com a célula que mudou acesa |
| I11b | A marca "veio do Zappy" é a do Construtor (no `data` do bloco); o Mural do Inventor conta esses blocos no "De onde veio" (tipo `zappy` em `core/mural/origem`) |
| I12 | Jogo 3D, pelo Investigar: "Onde está" com x, y e z em palavras (a ponte lê `position` e o z) e a câmera lenta (um quadro a cada 150 ms pela pausa do motor) |
| I13 | Pinta: "o que muda" de cada quadro em relação ao anterior (vetor pelo `motionId`, pixel pelas camadas); a trava por grupo já existia (o cadeado tranca o grupo inteiro) |
| I14 | Molda: frente, lado e cima juntas (fotos da cena, a vista do palco não muda) e o tamanho em casas comparado com outra peça |
| I15b | Pensa: o planejador por etapas com "depende de" (das dependências das missões), estimei e revisei, "O que você precisa aprender", "Para a próxima vez" (no aparelho) e as ideias do Zappy marcadas |
| I16 | Tablet: tocar no bloco da gaveta e depois no lugar do encaixe (aparelho de toque) |
| — | Galerias das ferramentas: a do Construtor; Molda e Pinta com as casas da mesa, o giro de 45° e a casa do mapa do Construtor; o tablet em pé com a barra de baixo |

## O que fica neste aparelho (sem backend novo)

- O diário de testes: `sz:diario:<perfil>` (até 60 entradas, formato validado).
- O "Conte o que você aprendeu": `sz:aprendi:<perfil>:<aula>:sei|suponho|verificar`.
- O jeito de participar das Oficinas: `sz:oficina:jeito:<perfil>`.
- As partes do projeto no Estúdio: `sz:estudio:partes:<projeto>`.
- As notas do planejador do Pensa: `sz:pensa:plano:<projeto>`.

A frente do Construtor criou a tabela do que a criança conta na aula (`lesson_learner_notes`,
members 0320, com exclusão, junção de perfis e a leitura do responsável no Família), com os tipos
`reflexao`, `previsao` e `aprendi`. Levar o Inventor para a conta é acrescentar tipos a ela: a
hipótese de cada parte (com o rótulo Sei, Suponho ou Vou verificar e o resultado do teste) e o
"aprendi" em três partes. Isso pede uma migration nova (a CHECK dos tipos) e o acerto com a frente
do Construtor; até lá, o diário e o "aprendi" do Inventor ficam no aparelho.

## Pendente

Ficaram de fora três itens que pedem mudança maior do que esta frente:
- **"Testar só esta parte" (Estúdio):** o código do jogo sai do IR de todas as pilhas, e o IR não
  conhece bloco desligado. Rodar só as pilhas de uma parte pede uma variante do IR (ou do
  gerador) e uma prévia de sessão que não grave no projeto.
- **Vista de cima no Jogo 3D:** a câmera é do motor 3D, e os tetos de tamanho dos três motores não
  têm folga (`three3dInvestigation.ts`). Pede subir um teto ou uma variante do motor, como a do
  Investigar.
- **Tamanho das criações no acervo:** o índice das criações na nuvem não traz o tamanho; pede o
  campo no índice (o selo "Imagem" do Construtor já mostra as imagens baixadas).

Também fica para depois:
- levar o diário e o "aprendi" do Inventor para a conta (`lesson_learner_notes`, ver acima);
- a conferência logada com um perfil Inventor na staging e a medida de desempenho do Início, da
  aula e do Estúdio.

## Como conferir

- Testes:
  - community-kids: `band-visual`, `diario-de-testes`, `meta-do-dia`, `inventor-inicio`,
    `inventor-trilha`, `inventor-aula`, `inventor-oficinas`, `inventor-espaco`,
    `comecos-de-comentario`, `construtor-acervo`, `explorador-curso`, `faisca-home`;
  - core: `pedagogical-presentation`, `preferences`;
  - members: `streak-week` e `db/activity-dates`;
  - studio: `InventorPartes`, `InventorVocabulario`, `ShareDialog`, `projectOrigin`;
  - pensa: `inventorStarterBoard`;
  - pinta: `galleryHeaderUi`;
  - molda: `pedagogicalPresentation`.
- Navegador: `node packages/community-kids/tests/kids-platform-browser.mjs` (roda no CI).
- Os cursos da trilha Criação de Jogos · Inventor ainda não existem: a trilha mostra o que o admin
  criar para a faixa.

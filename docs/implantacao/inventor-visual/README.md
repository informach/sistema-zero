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
| — | Galerias das ferramentas: a do Construtor; Molda e Pinta com as casas da mesa, o giro de 45° e a casa do mapa do Construtor; o tablet em pé com a barra de baixo |

## O que fica neste aparelho (sem backend novo)

- O diário de testes: `sz:diario:<perfil>` (até 60 entradas, formato validado).
- O "Conte o que você aprendeu": `sz:aprendi:<perfil>:<aula>:sei|suponho|verificar`.
- O jeito de participar das Oficinas: `sz:oficina:jeito:<perfil>`.
- As partes do projeto no Estúdio: `sz:estudio:partes:<projeto>`.

A frente do Construtor criou a tabela do que a criança conta na aula (`lesson_learner_notes`,
members 0320, com exclusão, junção de perfis e a leitura do responsável no Família), com os tipos
`reflexao`, `previsao` e `aprendi`. Levar o Inventor para a conta é acrescentar tipos a ela: a
hipótese de cada parte (com o rótulo Sei, Suponho ou Vou verificar e o resultado do teste) e o
"aprendi" em três partes. Isso pede uma migration nova (a CHECK dos tipos) e o acerto com a frente
do Construtor; até lá, o diário e o "aprendi" do Inventor ficam no aparelho.

## Pendente

- Estúdio:
  - "Testar só esta parte": pede que o runtime rode só as pilhas de uma parte;
  - "Quem mais usa o que você mudou" na aula: pede que o Estúdio conte ao player quais pilhas usam o
    bloco mudado;
  - "Testar o caso" que só libera depois de uma mudança: pede o aviso de mudança do Estúdio ao player;
  - fichas e coleções: usar a categoria Objetos que já existe (hoje dentro de Programação e liberada
    por nível) com o nome Fichas e a tabela da coleção no Investigar;
  - Jogo 3D com "Onde está" em x, y e z explicados, vista de cima e câmera lenta;
  - o bloco que veio do Zappy marcado no projeto e nos créditos do Mural (o mesmo pendente do
    Construtor);
  - a Ponte aberta desde a primeira aula para quem respondeu "Já escrevi código".
- Pinta: o quadro anterior em transparência, os grupos e o ritmo já existem; faltam o "o que muda"
  de cada quadro e a trava por grupo de camadas.
- Molda: as três vistas juntas (frente, cima, ao lado de uma referência) e a escala comparada.
- Pensa: o planejador com etapas, "depende de", estimativa revista e a ideia do Zappy marcada.
- Plataforma:
  - a escolha do tema na primeira vez (pede projetos de entrada por tema na autoria);
  - o "Antes de começar" do curso com a aula para relembrar (pede a ligação na autoria);
  - o tamanho e as imagens exportadas no acervo;
  - o pedido de ajuda estruturado fora da aula (pede pedido de ajuda sem aula no members);
  - a pergunta só para quem conduz dentro da oficina (hoje é o Pedir ajuda da sala).
- Tablet deitado: tocar no bloco e depois no lugar do encaixe.
- Conferência logada com um perfil Inventor na staging e a medida de desempenho do Início, da aula
  e do Estúdio, depois do merge.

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

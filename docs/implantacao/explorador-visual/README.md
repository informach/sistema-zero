# Explorador (7–8 anos): proposta visual na plataforma e nas ferramentas

Proposta aprovada em 11/12/2026: canvas "Explorador: proposta visual da plataforma e das ferramentas"
(22 pranchas, Guia de Perfis Pedagógicos + Duolingo). Branch `qa/explorador-visual-20261211`, feita
sobre a staging que já tinha o visual da Faísca (`fx-*`, `components/kids/faisca/*`).

## A regra que vale para todas as telas

- Quem decide o visual por faixa é `community-kids/src/lib/band-visual.ts` (`bandVisual(band)`), e nas
  ferramentas `creatorBandLayout(band)` do core (`core/src/creator-tools/pedagogical-presentation.ts`).
  Nenhuma tela compara `band === 'faisca'` sozinha: Faísca e Explorador dividem as peças `fx-*`, e o
  Explorador usa os modificadores `--ex` (um passo menores).
- Os componentes do Explorador moram em `components/kids/explorador/`.

## Entregue

| Lote | O que mudou |
|---|---|
| L0 | Menu com ladrilhos para os 5 itens (com o Mural), Me ajuda e Recados no rodapé; barra de baixo no tablet em pé (`bandTabletBar`). |
| L1 | Início: retomada com as partes da aula, números no topo (dias, moedas, XP), coluna do dia (missões, liga, semana dos dias seguidos), criações com miniatura; primeira vez com duas escolhas e "Você já montou blocos antes?" (`priorBlocks` nas preferências da plataforma). Members: `streak.weekDays` (dias civis de São Paulo com XP, `listActivityDates`). |
| L2 | Aprender: trilha em caminho compacto (nome ao lado do nó, barra de feitos, Caminho/Lista no banner) com a coluna do dia (liga, missões, desafios, relembrar). Curso: capa, Continuar, as aulas em cartões com estado e "Neste curso você ganha". Members: `hasCertificate` no detalhe do curso. |
| L3 | Aula: barra de cima (sair, progresso, moedas, Me ajuda), "Seu plano" com os objetivos da parte, faixa verde/amarela de cada verificação, fim com XP, moedas e previsões certas (`onPredictionResult` no contexto da aula). |
| L5 | Criar (cartões, Nova criação, atalhos por ferramenta), Meu espaço (percurso em números grandes), Liga (fila das divisões e linha de quem sobe), Me ajuda (busca aberta, assuntos, recado e chamar um adulto). |
| L7 | Estúdio: `features.explorador`; as gavetas da Cena Viva com ícone e nome embaixo (`data-sz-explorador`). |
| L9 | Pinta: barra por toque da Faísca (Maior, Menor, Girar, Copiar, Na frente, Atrás, Apagar), prévia "Ver mexer", camadas "Partes". |
| L10 | Molda: Tamanho, Mover e Girar por toque, sem números de posição, medidas e espelho por eixo; vistas em botões. |
| L11 | Pensa: quadro inicial do plano do jogo (Começo, Acontece, Final, Do que preciso, O que eu quero fazer, Meus passos). |

## Feito depois (branch do Construtor)

- Molda: letras e números nas bordas do chão (`SceneGroundLabels`) e o "Onde está" da peça ("Na casa B2").
- Pinta: as Partes só aparecem quando a criança as abre em Mais ferramentas.
- **L6 Mural (11/12/2026)**: no Explorador, o cartão do Mural é grande (capa, nome, quem fez e o
  coração) e o topo tem "Mostrar uma criação": a criança escolhe um jogo do Estúdio guardado na conta,
  marca os três combinados (`COMBINADOS_DO_MURAL` em `@sistemazero/core/mural/pedidos`) e pede para um
  adulto. O pedido fica em `members.mural_requests` (members 0321; exclusão, purga e junção cobertas);
  o responsável com `manage_consents` aprova ou recusa (recado curto opcional) no acompanhamento do
  Família. Aprovado, a criança coloca no Mural pelo Compartilhar do Estúdio: o
  `studioPublishStandalone` do Kids, no Mural dos Criadores, só publica o projeto da criança do
  Explorador com o pedido aprovado (403 `MURAL_PEDIDO_NECESSARIO` sem ele) e o marca `publicado`. As
  outras faixas publicam como antes. Rotas: `/members/mural/pedidos*` e
  `/members/parents/children/:profileId/mural-pedidos*`; BFFs `/api/mural/pedidos` (Kids) e
  `/api/familia/children/:id/mural-pedidos*` (Família).
- **L8 Estúdio, motor da Cena Viva (11/12/2026)**: só num projeto da Cena Viva com
  `features.explorador`. A prévia do Estúdio leva a dica `window.__szCenaVivaJeito = "explorador"`
  (`cena-viva/stageHint.ts`, como a dica do palco parado); o player, o site exportado e a
  conferência não a têm, e a Faísca e as outras faixas rodam o palco de sempre.
  - **Bloco aceso**: o motor guarda a linha do script do aluno de cada passo (a cauda
    `__SZ_USER_JS_TAIL` do interceptor) e avisa as linhas que rodam (juntando 60 ms) pelo
    `__szCenaVivaPassos` da ponte; a prévia confere (`readCenaRunningLines`), põe no
    `highlightStore.cenaRunningLines` e o editor acende o bloco de cada linha pelo mapa de origem
    (classe `sz-cv-aceso`). O mapa da cena passou a apontar o corpo de cada "Quando" na linha dele.
  - **Palco**: nome embaixo de Rodar, Parar e Começo; o Parar deixa tudo onde está e o Começo volta
    casas e estrelas; "Estrelas" com o número ao lado; o selo "Repetindo: vez N de M".
  - **"Uma mudança, um teste"** embaixo do cabeçalho do palco (`UmaMudancaUmTeste.tsx`): conta as
    mudanças no programa desde o último Rodar e sugere rodar depois de cada uma; "Voltar a uma
    versão" abre as Versões.
  - **Versões** na barra de cima (`ExploradorVersoes.tsx`), no Estúdio livre: "Guardar esta versão"
    faz uma cópia em Meus projetos (`duplicateProject`, como o Construtor) e a janela lista as
    versões do projeto com "Abrir". O Histórico do Pro não foi ligado: ele restaura a árvore de
    arquivos, e num projeto de blocos a fonte é o estado dos blocos.

## Falta (próxima rodada)

- **L4 "Conte o que você mudou"**: guardar a reflexão da aula (voz transcrita, frase, desenho). Pede
  tabela nova no members com dado da criança, que entra nas rotinas de exclusão, junção de perfis,
  conversão da Jornada e inventário (`learner-removal-coverage`, `members-merge-plan`,
  `subject-domain-inventory`) e no acompanhamento do Família.
- **Estúdio**: a dica fixa do Zappy no editor (`presentation.help`).
- **Previsão da aula**: a cena `cena-viva` no bloco de previsão (hoje as cenas são uma lista fechada
  por curso) e o visual do Explorador no `PredictionQuiz`.

## Como conferir

- Testes: `community-kids/tests/explorador-*.test.tsx`, `faisca-home.test.tsx`; `members/tests/unit/streak-week.test.ts`
  e `members/tests/db/activity-dates.test.ts`; `core` (preferências e `creatorBandLayout`); `pinta`
  (`faiscaVector.test.tsx`), `molda` (`pedagogicalPresentation.test.tsx`), `pensa`
  (`exploradorStarterBoard.test.ts`, e2e `board.spec.ts`), `studio` (`cena-viva/__tests__/faisca.test.ts`,
  `cena-viva/__tests__/explorador.test.ts`, `components/blocks/faiscaEditor.test.ts`,
  `components/preview/UmaMudancaUmTeste.test.tsx`, `components/layout/ExploradorVersoes.test.tsx` e o
  "jeito do Explorador" de `PreviewIframe.test.tsx`), `member-shell` (`cena-viva-band.test.ts`).
- Navegador: `node packages/community-kids/tests/kids-platform-browser.mjs` (roda no CI) fotografa o
  Início e a trilha do Explorador em 375, 768 e 1280 px em `.cache/fase1-familias/kids-platform/`.
- Os cursos da trilha Criação de Jogos · Explorador ainda não existem: a trilha mostra o que o admin
  criar para a faixa.

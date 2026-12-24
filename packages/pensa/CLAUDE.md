# @sistemazero/pensa

Biblioteca React de planejamento de jogos para crianças. O propósito é definir o jogo completo escolhido, organizá-lo em missões funcionais e facilitar a retomada do projeto. A especificação vigente é [2026-10-16-pensa-reestruturacao-spec.md](../../docs/plans/2026-10-16-pensa-reestruturacao-spec.md); os lotes estão no [plano de implementação](../../docs/superpowers/plans/2026-10-16-pensa-reestruturacao.md).

## O quadro do Pensa do Família (17/12/2026, em construção por lotes)

Canvas "Pensa do Família · proposta" (https://claude.ai/artifact/PpDtmtNf68vjEs42yn9FBu). Só a
conta adulta do Família muda; o Kids e os editores das aulas continuam com o `PensaBoardApp`.
- `board/adulto/model.ts` (lote A): funções puras sobre o documento de sempre. Os tipos de cartão
  (`ADULT_CARD_KINDS`: ícone, nome, cor, pergunta), `adultCardKind` (o `slot` manda; Decisão e
  Dúvida pelo `role`), `writeQuestion`/`writeNode` (escrever cria o cartão da pergunta; apagar o
  texto tira o cartão que não tem ligação, etiqueta, imagem, referência nem grupo),
  `adultStarterBoard` (vazio, "Minha ideia": as perguntas são só da tela até ganharem texto),
  `suggestedTitle`, `planCandidates`, `manualMissions` (uma missão por cartão), `addAnnotation`
  ("Como foi?"), `isPreChangeBoard` e o exemplo `adultExampleBoard` ("Corrida até o mar").
  Duplicar um cartão de pergunta vira Anotação (uma pergunta, um cartão).
- Teste: `board/adulto/model.test.ts`.
- **Lotes B e C (o quadro, o plano e "Meus planos").** Entrada: `PensaAdultApp` (`index.ts`), que o
  `PensaClient` do member-shell monta na audiência adulta. Raiz `div.pensa-planner.pz-ad`
  (`data-pz-tool="pensa"`); quatro telas: `board`, `flow` (montar o plano), `plan` e `gallery`.
  - `useAdultBoard.ts`: rascunho LOCAL por cima do `usePensaBoard` (o `change` de lá recusa edição
    com gravação no ar). O quadro novo é virtual até o primeiro texto (`create` já com ele); a
    entrega espera 400 ms da última letra e o `usePensaBoard` mais 700 ms. Sete estados do salvar
    (`AdultSaveState`); "Guardado na conta" só com o servidor confirmando. Conflito: "Ver o que
    mudou" (`CompareDialog`), "Usar a versão guardada" (`keepStored`) ou "Guardar o meu como cópia".
  - `AdultDesk.tsx`: a mesa (cartões absolutos, fios tracejados, grupos que arrastam pelo título,
    teclado no cartão) e a `AdultList` (os mesmos cartões; subir/descer não move no quadro).
    `deskCards` junta os nós reais com as perguntas virtuais e o rascunho do "+ Cartão".
  - `AdultPanels.tsx`: o "…" do cartão (`CardMenu`), Perguntas (vai ao cartão ou cria o que
    falta), Organizar (etiquetas, referência https, ligações, grupos), Desenhar, a troca de
    ferramenta (`FAMILIA_TOOLS`), Preferências (`sz:pensa:prefs:adulto`: perguntas de apoio, texto
    maior, menos movimento), o nome e a comparação.
  - `AdultPlan.tsx`: `PlanFlow` em três passos (escolher os cartões com o texto que vai ser usado;
    "Como montar" com a sugestão automática, que pede confirmação de 1 crédito e o quadro guardado,
    ou escrever as missões, que não usa créditos; revisar). Cancelar em qualquer passo não muda o
    quadro. Trocar um plano com progresso pede `ReplaceDialog` e guarda o anterior numa cópia
    ("<título> (anterior)", `writeById` com `fresh`). `PlanView`: progresso, próximo passo,
    checklist com registro, "De onde veio", "Como foi?" (vira cartão Anotação) e "Fica para depois".
  - `AdultGallery.tsx`: "Meus planos" (continuar de onde parei, filtros Todos/Com plano/Só ideia,
    ladrilhos com o resumo do plano do Members). Esconde o quadro sem cartões (`cards === 0`).
  - O último quadro aberto volta sozinho (`sz:pensa:ultimo:<viewer>`). Abaixo de 560px a tela abre
    na Lista (o cartão principal tem 500px); entre isso e o quadro inteiro, a mesa abre centrada na
    ideia principal.
  - CSS: `.pensa-planner.pz-ad` e `.pensa-planner .pz-ad-*` no fim de `pensa.css`, com os papéis do
    Família (`--sz-familia-*`, que seguem o `data-sz-palette`) e a reserva do canvas. Abaixo de
    640px os rótulos das ferramentas, do "Ver como" e dos botões do cabeçalho ficam só para o
    leitor de tela (recorte, nunca `display: none`, senão o botão perde o nome).
  - Playground: `?familia=1` monta o `PensaAdultApp` sobre o servidor de quadros do localStorage
    (a lista dele devolve `plan` e `cards` como o Members).
  - Cópias: "Abrir cópia de um quadro" na galeria lê um `.pensa.json` (até 2 MB, passa pelo
    `PensaBoardDocumentSchema`; o resto vira recado) e o abre como quadro NOVO (`openExample`);
    "Baixar uma cópia" fica em cada ladrilho (`state.read(id)`) e nas Preferências do quadro.
  - O botão de menu do host (`chrome.menu`, `HostMenuButton`) entra antes do Voltar.
  - **Moldura do Família (lote D):** `PensaHostChrome.frame` (o `EditorFrameInfo` do
    `@sistemazero/ui/editor-frame`) dá a lista do seletor de ferramentas (`familiaTools(frame)`, com
    `FAMILIA_TOOLS` de reserva), a navegação (`onNavigate` no clique simples), o nome da coleção
    ("Meus planos") e o da ação do rodapé ("Montar plano de jogo"). O cabeçalho do Pensa já era o da
    moldura; a fonte desses textos passou a ser o `lib/criar.ts` do Família.
  - O cartão solto que perde todo o texto sai do documento, mas volta como o rascunho do
    "+ Cartão" no mesmo lugar e com o cursor (`write`): reescrever não perde o foco.
  - A barra de ferramentas é um ponto só do Tab (`rovingTabs`, `data-roving`, refeito a cada
    render porque botões ligam e desligam); setas, Home e End andam nela.
  - Teste: `board/adulto/PensaAdultApp.test.tsx` (escrever sem nomear, nome pelo lápis, falha ao
    guardar, só leitura, conflito, plano manual sem o cartão desmarcado, voltar sem criar, abrir
    e baixar cópia, arquivo errado, Tab da barra, menu do host, cartão que fica) e
    `board/adulto/model-b.test.ts`.

## As marcas das ideias e a capa feita no aparelho (19/12/2026, lote 3 das galerias da Faísca)

- `PensaHostAdapter.ideaMarks?: PensaIdeaMarks` (o contrato do Pinta) e `board/faisca/ideaMarks.ts`
  (`usePensaIdeaMarks`): uma leitura por montagem do `PensaBoardApp`, depois da lista; esconde as
  tiradas em TODA faixa (`shownItems`) e aplica o nome novo do responsável por `state.writeById`
  (régua `pensaIdeaName` do core), confirmando `applied`. As vencidas o SERVIDOR apaga de vez ao
  listar as marcas (o Pensa não apaga nada sozinho). Com as marcas, o "Tirar daqui" da galeria grava
  a marca (sem `DELETE`); sem elas, apaga como antes.
- **Capa feita no aparelho** (decisão 4): `board/faisca/capa.ts` (`faiscaPrecisaDeCapa`,
  `faiscaCapa`): só quando o Quem ou o Onde é desenho (traços ou desenho do Pinta), o Onde ao fundo
  e o Quem na frente num canvas 160 × 120, WebP (JPEG onde não há), até 20 000 caracteres; sem
  canvas, `null`. `usePensaBoard(..., coverFor)` calcula UMA vez por tentativa de gravação e manda
  `cover` no PUT (a repetição leva a mesma); o `PensaBoardApp` liga só na Faísca, fora da aula. O
  Members guarda a capa na miniatura do quadro da Faísca. Na galeria, a capa do aparelho (`thumb`
  `data:image/webp|jpeg|png`) vence as figuras (ela tem as duas coisas).
- Testes: o bloco "as marcas das ideias" de `PensaBoardApp.gallery.test.tsx`, `capa.test.ts` e o
  caso da capa em `usePensaBoard.test.tsx`. O desenho da capa só se confere num navegador de
  verdade (happy-dom sem canvas).

## Regras do produto

- Missões mostram objetivo, regras e como conferir. Nunca transforme o plano em tutorial de blocos, linhas de código ou checklist de implementação.
- O plano cobre todos os requisitos aceitos, com dependências reais e um teste final do jogo. Não reduza silenciosamente o escopo a um protótipo.
- A definição distingue pedidos da criança, sugestões ainda não aceitas, adaptações e ideias futuras. Recursos indisponíveis precisam de alternativas viáveis e escolha explícita.
- Uma única missão `setup` prepara o jogo em blocos com extensões oficiais recomendadas. Instalar exige clique na oficina e usa o instalador nativo. No Estúdio Pro não há instalação fictícia de extensões de blocos.
- Missões futuras podem ser consultadas em leitura. Executar, concluir e reconferir seguem a disponibilidade atual fornecida pelo servidor.
- Arte pronta e arte incorporada ao jogo são resultados distintos. Não condicione a conclusão no Pinta/Molda a uma importação no Estúdio.

## Arquitetura e fronteiras

`src/index.ts` exporta `PensaApp`, tipos de chrome/adapter/transport e `PensaApiError`. `src/core/types.ts` contém somente a integração do browser. Todo contrato de domínio vem de `@sistemazero/core/pensa`; não crie schemas paralelos nos componentes ou hosts.

`PensaApp` só orquestra estado e ações e escolhe a tela (ver "Telas" abaixo). `usePensaProject` valida as respostas canônicas com schemas core, preserva a view durante refresh e acompanha operações persistidas. Mutações de projeto devolvem `PensaProjectView`; sair da equipe e apagar o jogo são respostas diretas, pois removem o acesso. Mutações de missão devolvem `PensaMissionHandoff`.

O host injeta `PensaHostAdapter`: `transport.request`, `viewerId`, tema, renderers de voz/narração e navegação `onOpenMission`/`onOpenGame`. Não busque capacidades no browser para decidir o plano ou recalcular a próxima missão. `nextAction` e `availability` são decisões do servidor; inclusive em equipe e no Estúdio Pro. As únicas rotas são `/api/pensa/projects`, `/missions`, `/operations` e seus recursos canônicos, além de `/credits`.

O painel e a sessão de missão das oficinas são compartilhados: `@sistemazero/ui/pensa-mission-content`, `/pensa-mission-panel` e `/pensa-mission-session`. Dentro do planner a missão aparece no desenho do Canvas pelo `MissionBrief` (o mesmo contrato funcional: objetivo, preparação, regras e conferências). O host `community-kids` resolve a criação salva, confirma a gravação na conta e envia referências com `saveRevision` real. Não invente revisões, declare progresso após apenas salvar localmente nem use o navegador como autoridade de entregas.

## Estado e concorrência

- Revisões aceitas são imutáveis. Mudanças são rascunhos, com impacto e versões de progresso conferidas no aceite.
- Escritas usam `requestId` e as revisões de concorrência do contrato. Repetir uma tentativa após falha de rede preserva o ID da mesma operação; uma nova intenção recebe outro ID.
- A operação em andamento é retomável. `/operations/:id/work` recebe JSON com `requestId`; falhas oferecem nova tentativa.
- Progresso, entregas, anotações, equipe e checkpoints ficam no servidor. O browser guarda apenas texto não enviado por perfil/jogo/conversa e preferências visuais.
- Não remonte o editor ao atualizar progresso. Confira identidade de perfil, missão e revisão após operações assíncronas antes de aplicar uma resposta.
- Checkpoints usam a criação real do jogo e sua revisão salva. A restauração conservadora é coordenada pelo host com `restoredSaveRevision` fornecido pelo servidor.
- O Members lê e restaura o jogo no armazenamento da fonte das criações (o antigo ou o canônico; virada, lote V6b). Nada muda no app nem no contrato. Na pausa da virada, a restauração recebe 503 com `retry-after`. Ver a seção "Virada, lote V6b" em `docs/implantacao/escola/README.md`.
- Narração referencia conteúdo por identidade e revisão canônicas. Texto de ajuda aceita apenas links internos permitidos via `PensaMessageText`, sem HTML arbitrário.

## Interface

Preserve a identidade existente: Nunito/Baloo, tokens `--pz-*`, claro/escuro, chrome compartilhado, foco visível, alvos de toque e movimento reduzido. Cartões não deslocam no hover. Checkboxes/radios não recebem a largura de campos textuais. Janelas usam `useDialogFocus`, devolvem foco e impedem fechamento durante gravação.

### Telas (redesenho aprovado em 20/10/2026, Canvas "Pensa · proposta de design e copy")

O planner é uma tela da plataforma Kids com a assinatura do Pensa: chão azul-claro, cartões brancos de 24px sem borda, Baloo 2 800 nos títulos, Nunito no texto, botões com o degrau 3D (`pz-btn--action|card|danger`, afundam no aperto e não andam no hover), âmbar no ícone, nas ideias e no mapa, azul só para ação. Cada quadro do Canvas virou um componente:

| Quadro | Código |
| --- | --- |
| Meus jogos | `screens/GameList.tsx` (abas Em andamento/Guardados com contagem, cartão "Nova ideia de jogo", cartões dos jogos, "Entrar no jogo de um amigo"; no celular o botão de nova ideia fica preso no pé) |
| Nova ideia | `screens/NewIdea.tsx` (trilha ZERO, o Zappy pedindo a ideia, caixa com exemplo, voz do host e `IDEA_SEEDS`, só no Kids, que apenas preenchem a caixa) |
| Montando o plano | `screens/Generating.tsx` (os três passos saem de `operation.step`; "Parar" cancela) |
| Pergunta do Zappy | `screens/Clarify.tsx` (`pendingChoices[0]` em cartões ou resposta livre; no projeto aceito, o mesmo cartão entra no topo da coluna) |
| O plano para conferir | `screens/Proposal.tsx` + `GameCard.tsx` (carta do jogo, adaptações) + `PlanMissionList` (rodapé fixo: Agora não volta à lista sem descartar; Quero mudar uma coisa abre o campo; Este é o meu jogo aceita) |
| Projeto em andamento | `screens/ProjectWorkspace.tsx`: próxima missão na cor da oficina (`MissionBrief` em ladrilhos), `MissionMap` (trilha por etapa), carta resumida, ideias para depois e `ChatPanel` ao lado (coluna fixa) |
| No celular | o mesmo `ProjectWorkspace` com `narrow` (planner abaixo de 900px, `useNarrow` mede o contêiner): abas Plano, Conversa e Carta do jogo no pé, `MissionMapCompact` com a missão atual e as vizinhas |
| Missão aberta | `MissionDialog.tsx` (folha à direita; de baixo no celular). Ler é livre; executar segue `availability` |
| Mudar uma parte | `screens/ChangeReview.tsx` (rascunho com `baseRevisionId`: contagens do `impact`, antes/depois do resumo, missões que mudam; Deixar como está = `DELETE /draft`) |
| Equipe | `PensaTeamDialog.tsx` |
| Cuidar do jogo | `CareMenu.tsx` (três pontos: pausar, Guardados, versões, apagar; menu com setas/Esc) + `VersionsDialog`/`ProjectCare.tsx` + `ConfirmDialog` (`tone="action"` no voltar de versão) |
| Jogo pronto | `screens/Finished.tsx` (`nextAction.type === 'completed'`; "Colocar no jogo" preenche a conversa, não manda sozinho) |
| Estados | `States.tsx`: ideias acabaram (Zappy dormindo; o Enviar some), esperando a equipe, "Deu um tropeço. A sua ideia está guardada.", esqueleto, "O Pensa não abriu agora", faixa de pausado/Guardados, faixa de suporte, avisos curtos (`notify`) |

- **Contexto:** `context.tsx` (`usePensaUi`) dá a audiência, a copy (`core/copy.ts`), o medidor, o Zappy (`mascotImages`, só Kids; `speaking` cai no `happy`) e `readOnly`. Leitura do plano para a tela em `core/planView.ts` (só ordena e agrupa).
- **Adulto:** sem Zappy, sem sementes, "créditos" no medidor e na conversa. Nada de hex nos componentes: tudo `--pz-*`.
- **Suporte só leitura:** `adapter.readOnly` liga direto; sem ele, a primeira recusa `IMPERSONATION_READONLY` do BFF liga (o transporte do `PensaApp` observa). Ações que gravam ficam desligadas com "Só a criança mexe no jogo"; a conversa fica só para leitura. O `/pensa` do Kids passa `supportReadOnly={isReadonlyImpersonation(session)}` ao `PensaClient` (a faixa aparece desde o primeiro quadro); o adulto nunca monta o Pensa numa sessão de suporte só leitura (`getCreativeToolsState` devolve `readonly` e a página mostra o `ToolNotice`).
- **Estado por jogo:** a tela da mudança, o texto em edição e a missão aberta guardam o id do jogo (`changeFor`/`editingFor`/`previewState`) e somem sozinhos quando outro jogo abre; um efeito de limpeza atrasado apagava a escolha recém-feita. `?ajuda=` abre o jogo do link na aba Conversa uma vez só (`helpTabPending`).
- **Pergunta no projeto aceito:** o cartão de escolha no topo da coluna não tem campo próprio; "Responder do meu jeito na conversa" leva ao campo da conversa (dois campos com o mesmo id quebravam o rótulo e o foco). Sem ideias, a pergunta e o "Quero mudar uma coisa" mostram o cartão de ideias acabadas.
- **CSS:** `pensa.css` só tem classes `pz-*` dentro de `.pensa-planner`, resets por `:where` (especificidade zero) e o escopo de tema é `.pensa-theme-light|dark`, o seletor que o `tool-chrome.css` conhece (o antigo `data-pensa-theme` e a `sz-tool-band--cream` não casavam com nada). Tons derivados por `color-mix(in oklab, …)`. A tinta sobre o âmbar (`--pz-on-amber`) lê `--sz-tool-on-sig-pensa` do `tool-chrome.css` (âmbar escuro, 7,38:1), com a mesma conta como reserva no playground sem host.
- **Links da ajuda:** `PensaMessageText` aceita `/cursos`, `/como-fazer`, `/ajuda`, `/estudio`, `/pinta` e `/molda`.
- Elementos do Canvas sem dado no servidor ficaram de fora: "Próxima: …" no cartão da lista, nomes da equipe na capa do cartão, campos "Objetivo/Se cair/Fim" da carta, "Enquanto isso, adiante no Pinta" na espera, "Sair da visão" na faixa de suporte (a faixa global do host já faz) e "não gastou uma ideia" no tropeço.

Os painéis de oficina podem recolher para uma linha de título e estado. Falhas continuam visíveis. A anotação “Onde parei” não é um checklist. A preparação usa “Já preparei”; as outras conclusões descrevem a conferência do resultado.

## Desenvolvimento e verificação

Código TypeScript consumido diretamente; sem build de biblioteca. O host transpila o pacote e importa `tool-chrome.css` antes de `pensa/styles.css`.

```sh
bun run dev
bun run typecheck
bun test src
bun run e2e
```

O playground usa `playground/project-server.ts`, um servidor em memória sem provedor pago. `?vazio=1` começa antes do primeiro envio; o exemplo tem nove missões funcionais (uma de arte no Pinta e a integração no Estúdio). `?cena=` abre cada quadro do Canvas (`lista`, `vazio`, `organizando`, `pergunta`, `proposta`, `projeto`, `mudanca`, `pronto`, `esperando`, `tropeco`, `ideias`, `abrindo`, `falha`, `pausado`, `suporte`), `?adulto=1` liga a audiência adulta, `?theme=dark` o escuro e `?shell=0` tira a barra lateral simulada de 250px. As imagens do Zappy vêm de `community-kids/public` (`publicDir`). Fixtures aceitas e rascunhos devem passar por `validatePensaPlan`, com cobertura de requisitos, dependências, teste final e recursos por missão. Não confunda passar em `parse` com um plano semanticamente válido.

Os testes de interface cobrem primeiro envio/idempotência, ajuda contextual, preparação, reconferência, links seguros e foco (`PensaApp.functional.test.tsx`), e cada tela e estado do Canvas, abas do celular, adulto e suporte (`PensaApp.screens.test.tsx`). A integração de salvamento, troca de perfil, entregas e navegação fica em `community-kids/tests`; os painéis em Studio/Pinta e o contrato visual em UI têm testes próprios. E2E cobre definir, aceitar e consultar o plano, equipe e tela estreita.


## Quadros livres por perfil pedagógico (10/12/2026)

`PensaBoardApp` é a entrada manual: texto, traços e imagens privadas, ligações, grupos,
lista e versões. `PensaApp` mantém os planos/missões anteriores. O host passa apresentação
por faixa e autorização de IA separadamente. `adapter.aiAllowed=false` também desliga geração
no planejador antigo, preservando leitura. A capacidade histórica `pensa` significa planejador
com Zappy; o quadro manual independe dela.

Rotas `/api/pensa/boards` e recursos `/versions`/`help` usam identidade autenticada do BFF.
Documentos e imagens ficam no armazenamento privado canônico do Members; o playground é QA
local. Não enviar conteúdo a IA no salvamento: ajuda exige pedido, registro salvo selecionado,
revisão atual e autorização/cota no servidor. Sugestão só vira registro após aceite explícito.
A gravação usa CAS e requestId estável na repetição; histórico tem metadados e carrega uma versão
por vez. Nunca resolver concorrência sobrescrevendo silenciosamente nem reutilizar rascunho
entre perfis. `CreatorPresentationControls` no chrome altera apenas apoios confirmados.

### A galeria dos quadros por faixa (11/12/2026)

`PensaBoardApp` (sem quadro aberto) pergunta `creatorBandVisual(presentation.band)` (core) e veste
as peças de `@sistemazero/ui/creator-gallery-band` (receitas no `tool-chrome.css`). Sem faixa e do
Inventor em diante, a galeria de sempre (cartão "Nova ideia", "Abrir cópia", capas). Nas três faixas
o cartão "Nova ideia" sai e o botão grande da abertura chama o MESMO `createBoard` (o quadro de
partida da faixa); "Abrir cópia de um quadro" fica numa linha própria. Faísca: o Zappy
(`adapter.mascotImages.happy`) e o "Nova ideia" enorme, blocos grandes, os recentes primeiro
(desde 15/12/2026 é a `FaiscaGallery`, seção "Quadro Faísca").
Explorador: a frase e o "Nova ideia", as capas de sempre, os recentes primeiro. Construtor: "Na sua
faixa: Com o Zappy", "Novo projeto", a tabela (`CreatorGalleryTable`/`CreatorGalleryRow`, "Mudou …")
e o "Ordenar". O `GameList` (os planos de jogo) NÃO mudou. Testes:
`board/PensaBoardApp.gallery.test.tsx`.

## Quadro Faísca (15/12/2026, Canvas "Pensa Faísca · estudo e redesenho do quadro")

Na faixa Faísca (`creatorBandVisual(presentation.band) === 'faisca'`, fora de aula), a galeria e o
quadro aberto são telas próprias, desenhadas com as medidas do canvas (1180 × 820): a
`FaiscaGallery` e o `FaiscaBoard`. As duas têm cabeçalho próprio (`FaiscaHeader`): o `PensaBoardApp`
esconde o `ScreenHeader` e o parágrafo de ajuda (`faiscaScreen`) e passa os avisos (suporte, erro,
recado, conflito) pela prop `notices`, logo abaixo do cabeçalho. A ajuda da faixa fica no "⋯" da
galeria ("Como o Pensa ajuda a criança"). Cinco lugares fixos (Quem?, Onde?, Primeiro, Depois, No
final), cada um com UM item e um balão. Sem schema novo: tudo é `PensaBoardDocument`.

- **Peças** (`board/faisca/`): `FaiscaUi.tsx` (ícones `FX_PATHS`/`FxIcon`, `ActionGlyph` (o ícone da
  Cena Viva pintado por máscara na cor de `--fx-ink`), `SlotChip` nos tamanhos do canvas, `FxSay`,
  `FxMenu` (menu de verdade: setas, Home/End, Esc), `FaiscaHeader`, `FxDialog` (com
  `useDialogFocus`), `FxToast`, `FxNameDialog`), `FaiscaArt.tsx` (`ItemArt`: figura, desenho, desenho
  do Pinta ou ação; a ação com quem faz vira o selo no canto), `FaiscaSheets.tsx` (as janelas) e
  `StoryView.tsx`. Nenhuma cor nos componentes: tudo em `.pensa-planner .pz-fx*` no fim de
  `pensa.css` (a cor da gaveta entra só como a variável `--fx-ink`).
- **O fluxo do "+"** (como no canvas): o "+" do lugar abre **Escolher** (`ChooseSheet`, a pergunta
  do lugar e ladrilhos grandes: "O que faz" só nos passos, "Desenhar", "Escolher figura" e "Do
  Pinta" em Quem e Onde quando o host dá `pintaDrawings`). Daí: **Figuras** (`FiguresSheet`, as
  abas "Figuras prontas" e "Meus desenhos do Pinta"), **Ações** (`ActionsSheet`, as dez ações na cor
  da gaveta) ou **Desenhar** (`DrawSheet`, Desfazer, Limpar e "Pronto"). "Voltar" volta para
  Escolher. Tocar num item cheio mostra a barra escura (`role="toolbar"`, setas andam): Trocar
  (abre Escolher), Contar (o balão) e Apagar. Esc tira a seleção.
- **Modelo** (`board/faisca/model.ts`, puro): o lugar é um `group` com o rótulo `faisca:quem|onde|
  primeiro|depois|final`; o item é filho do grupo. Figura = nó de texto com `figura:<id>` (o SVG sai
  de `@sistemazero/core/cena-art`, o mesmo `pronta:<id>` da Cena Viva); ação = texto com `acao:<id>`
  (`FAISCA_ACTIONS`: ícone de `CENA_ICONS`, gaveta e bloco da Cena Viva); desenho = `drawing`
  (traços simplificados, 50 × 2000 pontos; a cor não é guardada, o schema não tem cor); desenho do
  Pinta = `image` com `pinta:<id>`. O texto do nó é a legenda (até 120). `faiscaSlots(doc)` devolve
  `null` para qualquer quadro que não caiba (nó solto, dois itens num lugar, cenário fora do Onde,
  ação fora dos passos, imagem com outro rótulo...): esse quadro abre no quadro livre de sempre.
- **Quadro antigo:** `upgradeFaiscaBoard` converte em memória o inicial de antes (Quem?/Onde?/O que
  acontece? e os três textos); grava na primeira mudança, pelo `state.change`. O quadro novo nasce
  de `faiscaStarterBoard` = `faiscaEmptyBoard`.
- **Edição:** `setFaiscaItem` mantém o id do nó (desfazer e CAS como sempre); trocar ou apagar o
  Quem refaz as frases de ação que ainda são a frase gerada ("O sapo pula" vira "Alguém pula"), e
  nunca o que a criança escreveu. Trocar mantém a legenda escrita. Apagar mostra "Apagou … ·
  Desfazer" (6 s, `state.travel('undo')`). O balão é editado dentro dele ("Falar" do host e
  "Pronto"; Esc desiste), com `renderVoiceInput`.
- ⭐ **Vozes:** texto fixo da plataforma (perguntas do Zappy, nomes de figura e de ação, frase gerada)
  vai ao `adapter.renderPlatformListen({textos, rotulo})`, a voz do Zappy (ElevenLabs) no host. O que
  a criança escreveu (balão, nome da ideia) vai com `textoLivre: true` (voz do aparelho, nunca áudio
  público: proteção do menor). `faiscaCaptionIsFree` decide; sem o adaptador, o "Ouvir" não aparece.
- ⭐ **Os botões do host vestidos de canvas:** o "Ouvir" (`ZappyOuvirButton`, pílula com texto) fica
  dentro de `.pz-fx-say--N`, que o veste de círculo azul-claro de N px (texto com `font-size: 0`, o
  rótulo segue no `aria-label`); o "Falar" (`VoiceInputButton`) fica em `.pz-fx-mic` (pílula; vermelha
  com `is-listening`; o recado de estado só para o leitor de tela). O `pensa.css` entra sem camada
  nos hosts, então vence as utilitárias do Tailwind. Mudou a estrutura de um desses botões no
  member-shell: confira os prints da Faísca.
- **Cabeçalho do quadro:** voltar para "Minhas ideias" (`state.back`, desligado enquanto grava),
  o selo "Guardado"/"Guardando…" (só o ícone abaixo de 980px), Desfazer, Refazer e o "⋯" para um
  adulto: Mudar o nome, Versões guardadas (`state.history`/`state.version`; voltar a uma versão é um
  `onChange`, uma gravação nova), Baixar uma cópia, Abrir o quadro livre (o MESMO documento, só nesta
  sessão, `freeBoard`; "Voltar ao quadro da história" volta) e Apagar este quadro (a confirmação de
  sempre do `PensaBoardApp`).
- **A fileira do Zappy:** o selo do próximo lugar vazio, a pergunta dele e o "Ouvir"; o lugar da vez
  fica azul e o "+" dele pulsa (`pfvez`, parado com movimento reduzido). Com os cinco cheios: "Que
  história legal!", "Ver minha história" e "Fazer no Estúdio".
- **Minhas ideias** (`FaiscaGallery`), desde 19/12/2026 no MESMO molde das galerias do Estúdio,
  do Pinta e do Molda da Faísca (canvas "Galerias do Pensa e do Molda da Faísca (5–6 anos):
  proposta", https://claude.ai/artifact/TmELwfP542pUUGdqGHYSGA; decisões dela: aceitas todas as
  recomendações). O desenho de 16/12 (faixas `sz-tool-*`, Procurar, Importar) saiu.
  - **Tela:** "Minhas ideias" com o Ouvir da página (nunca o nome de uma ideia), o selo `saved`; o
    Zappy ("Toque numa ideia para continuar a história. Ou comece uma nova!"; vazia: "Vamos contar
    a sua primeira ideia?"); "Continuar" (a mais nova, com a capa e os pontinhos); os dois começos
    "Nova ideia" e "Começar de uma história"; "Todas as minhas ideias" em ladrilhos ("Ver mais
    ideias" depois de 6). Saíram Procurar, Importar, Baixar uma cópia, Mudar o nome e o "Como o
    Pensa ajuda a criança" (são do adulto, no Família, lote 3).
  - **Ladrilho** (`data-pz-faisca-ideia`): a capa (o Onde ao fundo, o Quem na frente; senão a capa
    feita no aparelho em `thumb`, se for `data:image/webp|jpeg|png`; senão a lâmpada tracejada), os
    cinco pontinhos (`faisca.filled`; verdes com os cinco; `role="img"` "N de 5 partes da história
    prontas"), "No Estúdio", o nome com o Ouvir da voz do APARELHO (`textoLivre`), segurar 550 ms
    diz o nome, e o "⋯" (`Mais coisas para <nome>`) com só "Fazer uma cópia" (`state.writeById`
    com `fresh`, "Cópia de …") e "Tirar daqui". Só leitura: sem começos nem "⋯".
  - ⭐ **Tirar daqui** não pede confirmação: o ladrilho some com "Tirei esta ideia daqui." e
    "Desfazer"; o `DELETE` (`state.removeById`) só sai depois de 6 s, ao abrir outra ideia, num
    segundo tirar, ao fechar o aviso ou ao sair da galeria. Recusado, a ideia volta com o recado.
    (Até o lote 3 apaga de vez, como antes; no lote 3 vira a marca de 30 dias.)
  - **Começar de uma história** (`JanelaDasHistorias`, `data-pz-faisca-historias`): as quatro de
    `board/faisca/historiasProntas.ts` (`FAISCA_HISTORIAS_PRONTAS`: sapo/lagoa, gato/praia,
    foguete/noite, cachorro/floresta, cada uma com três ações), capa, os três passos e o Ouvir
    (voz do Zappy); escolher e "Começar com …" = `state.create(quadroDaHistoria(h))`, gravada na
    hora (nasce com o nome e as cinco partes).
  - **Ideia vazia não é guardada:** "Nova ideia" chama `state.create(faiscaStarterBoard(), {
    rascunho: true })` (`usePensaBoard.create` confirma o documento inicial, então não fica
    `dirty`); a primeira parte posta grava. Quem sai sem pôr nada não deixa ideia.
  - **Nome automático** (decisão 3): o `PensaBoardApp` passa toda mudança do `FaiscaBoard` por
    `comNomeDaHistoria(antes, depois)`: enquanto o título é o automático (`faiscaTitleIsAuto` do
    core: "Minha ideia" ou o `faiscaStoryTitle` da história de antes), ele vira o da história de
    agora ("O gato na praia", "Uma ideia na floresta", "O foguete de noite"). O nome que um adulto
    escreveu fica.
  - Estados: espera ("Buscando suas ideias"), leitura que falha ("Suas ideias não vieram agora.
    Elas continuam guardadas.", "Tentar de novo" = `state.back`, "Começar uma ideia mesmo assim") e
    a chegada do responsável (`chegada`, lote 3).
  - CSS: `.pensa-planner .pz-fxg-*` no fim do `pensa.css` (o arranjo `.pin-fx-*` do Pinta na cor do
    Pensa, #b55a00/#7a3b00), sobre as peças `fx-*` de `@sistemazero/ui/faixa-faisca.css` (o Kids
    importa; o playground passou a importar).
- **O resumo da galeria.** O item da lista tem `faisca` (core `PensaBoardListSchema`, opcional e
  nulo): `pensaFaiscaSummary` = `{filled, quem, onde}` (os lugares cheios e as figuras de Quem e
  Onde, para a capa), que o Members calcula ao salvar (coluna `pensa_boards.faisca`, migration
  0333). Nulo ou ausente (quadro livre, salvo antes da coluna) = sem capa nem marcas. "No Estúdio"
  vem de `adapter.ideasInStudio(boardIds, signal)`, chamado uma vez por lista com
  `AbortController`; o host olha os projetos `ideia-<quadro>` do aparelho
  (`pensaIdeaProjectsExisting` de `@sistemazero/studio/pensa-cena`). Falha não mostra selo.
- **Meus desenhos do Pinta.** Com `adapter.pintaDrawings` (`list(signal)` e `image(id, signal)`), o
  "Do Pinta" e a aba "Meus desenhos do Pinta" põem o desenho num lugar (a vazia e a que falha têm o
  recado próprio). O desenho entra como nó `image` com o rótulo `pinta:<id>` (data URL WebP de
  até 256 px e 350.000 caracteres); o nome é "o desenho" nas frases. `readPensaFaiscaStory` conta
  a imagem como figura nula (o Estúdio cai no personagem padrão). O host
  (`member-shell/src/lib/pensa-pinta-drawings.ts`) só liga no Kids, com a criança que tem o Pinta.
- **Ver minha história** (`StoryView`, só com os cinco cheios): Começo, Primeiro, Depois e No final,
  uma página por vez, com a figura grande (`ItemArt big`), a frase e Voltar / "Ouvir esta página" /
  Próximo ("Contar de novo" na última). A frase é da plataforma (voz do Zappy); o balão da criança
  aparece à parte, com `textoLivre`. A frase nunca leva o texto escrito pela criança (o teste confere).
- **Fazer no Estúdio** (só com `adapter.onOpenStudio`): sem projeto, abre a ponte (`BridgeSheet`: "O
  palco já vem pronto", com o Onde e o Quem, e "Você põe os blocos", cada passo com o bloco da
  gaveta ou o tracejado "Você escolhe o bloco no Estúdio"; "Agora não" e "Abrir no Estúdio"). Com o
  projeto já no aparelho (`linked`), o botão vira "Abrir no Estúdio" e vai direto. O `PensaBoardApp`
  grava antes (`flush`), relê a história do documento SALVO (`readPensaFaiscaStory`) e chama
  `onOpenStudio({story, boardId})`. O nome com artigo da figura ("o sapo") vem de
  `faiscaFigureArticle` (core).
- **A passagem** (`board/faisca/FaiscaPassagem.tsx`, Estados da Faísca parte 2, 16/12/2026):
  enquanto abre, `FxPassagemIndo` ("Levando sua ideia para o Estúdio", as duas figuras com os
  pontinhos, `role="status"`); a falha é `FxNaoVeio` ("O Estúdio não abriu / Sua ideia continua no
  Pensa.", o Zappy pensando, Ouvir, "Tentar de novo" e "Ficar no Pensa"), na ponte e na fileira do
  Zappy. "Meus desenhos do Pinta" usa a mesma peça: a lista que não veio ("Seus desenhos não vieram
  agora / Sua história continua aqui.", relê) e o desenho que não veio ("O desenho não veio", tenta o
  MESMO desenho). CSS `.pz-fx-passagem*` em `pensa.css`.
- **O catálogo das ações mora no core** (`@sistemazero/core/pensa`, `faisca.ts`: `FAISCA_ACTIONS`,
  `FAISCA_DRAWERS`, `faiscaAction`); `model.ts` reexporta.
- **CSS:** `.pensa-planner .pz-fx*` no fim de `pensa.css`. O quadro mede a si mesmo
  (`container-type` no `.pz-fx-board`: sem o fantasma do lugar abaixo de 1000px, uma coluna abaixo
  de 700px); as janelas medem a tela. ⚠️ Não ponha `container-type` num ancestral das janelas ou do
  recado "Apagou": a contenção de layout vira bloco de contenção do `position: fixed`.
- **Testes:** `board/faisca/model.test.ts`, `FaiscaBoard.test.tsx` (o fluxo do "+", a barra,
  vozes, história, ponte, versões), `FaiscaGallery.test.tsx`, `historiasProntas.test.ts`,
  `faiscaStarterBoard.test.ts`, os casos
  da Faísca de `PensaBoardApp.gallery.test.tsx` e os e2e da Faísca de `e2e/board.spec.ts` (1180 × 820
  e 820, sem rolagem lateral; tiram um print de cada janela, para comparar com o canvas). O
  playground imita o "Ouvir" e o "Falar" do host com a mesma estrutura, tem dois desenhos do Pinta de
  mentira (`PLAYGROUND_DRAWINGS`; `?desenhos=0` dá a lista vazia) e `?estudio=1` marca todas as
  ideias como "No Estúdio".

## "Minhas ideias" do Explorador (24/12/2026)

- Galeria em `src/board/explorador/`; planos prontos em `src/components/explorador/ExploradorPlanos.tsx`. O quadro
  aberto continua o de sempre.
- Quem, onde e o passo saem da leitura de cada quadro (2 por vez, quando o cartão aparece), pelo nome do grupo.
- `aiOff` esconde a ajuda da IA.
- As figuras ficam em `FigurasDosQuadros.tsx`: não crie `Quadros.tsx`, que no Windows colide com `quadros.ts`.
- Ícones vêm de `@sistemazero/ui/creator-gallery-band-icones`; `zod` não é dependência daqui.

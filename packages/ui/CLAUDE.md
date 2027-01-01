# CLAUDE.md — @sistemazero/ui

## As peças do Kids: o design system no código (24/12/2026)

O design system "Sistema Zero Kids" (fonte: `docs/propostas/padrao-plataforma-2026-12-24/`) vive em
`src/kids/`. Toda tela do Kids, da Faísca ao Realizador, é montada com estas peças.

- **Régua** (`regua.ts`): as medidas das sete faixas, as cores com função e os estados. Gera
  `regua.css` (`bun run regua:gen`; o teste reprova o arquivo desatualizado). O app põe `data-band`
  no `<html>`, e cada peça lê `--fx-*`. O que muda de uma faixa para outra muda AQUI, nunca na tela.
- **Peças** (`*.tsx` + `pecas.css`, classes `kz-*`): botão, ação com figura, ladrilho, voltar, fechar,
  Ouvir, selo, guardado, estrelas, cartão, grade, porta, criação, foto, escolhas, passos, abas, campo, figura, balão,
  cabeçalho, janela, recado, espera, aviso curto, aviso de falha, faixa de resposta, festa, tela do
  adulto, barra, placa, parada e convite. `Cartao cor` é o destaque na cor do lugar.
- **De onde a tela importa:** `@sistemazero/member-shell/components/kids`, que já traz o Zappy
  animado e a voz dele. O `@sistemazero/ui/kids` puro fica para os pacotes das ferramentas.
  `Janela`, `Festa` e `Recado` de lá pedem `ouvir` (as frases fixas, ou `null` quando não há o que
  ler): assim nenhuma tela esquece a voz.
- **Página do servidor** (sem `'use client'`) não passa função nem ícone solto para uma peça: o React
  recusa, e só quando a página abre. A parte com ícone ou clique vira um componente do cliente. Quem
  confere é `packages/community-kids/tests/design-system/servidor.test.ts`.
- **Janela, festa ou recado?** `Janela` pergunta ou responde por cima da tela; `Festa` comemora o que é
  raro, em tela cheia, e vira cartão do Arquiteto em diante (os prêmios vão em `Ganhos`); `Recado` ocupa
  o lugar do que faltou, e com `daPagina` é a página inteira.
- **`dialog:modal` tem `z-index` de propósito.** O navegador já põe a janela por cima de tudo, mas a barra
  que divide as colunas da aula (`react-resizable-panels`) ouve o toque na página inteira e só o devolve a
  quem declara estar acima dela. Sem isso, a faixa da janela em cima da barra não responde.
- **A cor do botão vem do papel** (`seguir` amarelo, `terminar` verde, `denovo` e `projeto` azul,
  `adulto` marinho, `tirar` vermelho, `outro` branco). A tela não passa cor, letra nem altura:
  `className` só posiciona.
- **Peças que o Kids divide com o Família e a Escola** (o Ouvir, os blocos da aula) olham
  `usePecasDoKids()`: o `Providers` do Kids liga, e fora dele fica o desenho da casa.
- **Tela menor:** o que fica lado a lado no computador vira partes com `AbasDaTela`, e a barra guarda o
  resto em "Mais opções". O desenho das partes, só a palavra do Arquiteto em diante e a letra saem da peça;
  a tela só passa nome, ícone e, na Faísca e no Explorador, o Ouvir em `aoLado`. Na `TelaDaFerramenta`,
  `medeAltura` liga a conta da altura: baixa e estreita (como na aula), a coluna continua ao lado e o
  trabalho aparece inteiro. Celular, na ferramenta, é abaixo de 34rem (`largura.ts`). Regra inteira em
  "Telas menores" (`design-system/project/8-telas-menores.md`).
- **Falta uma peça ou uma variação?** Primeiro na proposta (`gen/pecas.mjs` e a ficha), depois aqui,
  e só então na tela. Nunca um componente com nome de faixa.
- **O computador das atividades** (`src/kids/computador/`, `@sistemazero/ui/kids/computador`, 28/12/2026):
  moldura, barra, mesa, janela, comandos, arquivos, gráficos, desenho, slides e notas. O CSS entra
  separado, `@import '@sistemazero/ui/kids/computador.css'`, depois de `pecas.css`, e só nos apps que
  mostram atividades (Kids, Família, Escola e Admin). As medidas de cada faixa são as `--pc-*` do
  começo de `moldura.css`. A janela é um container (`kz-janela`) e se arruma pela largura dela: duas
  lado a lado no tablet ficam como no celular; `kz-pc` é o computador inteiro. Gráfico desenha na
  largura real, para a letra não encolher. Proposta: `docs/propostas/computador-das-atividades-2026-12-28/`.
- **A Digitação** (29/12/2026) é uma peça só nos três lugares: `RodadaDeDigitacao` (`rodada-de-digitacao.tsx`), na aula, na
  biblioteca e no Meu Computador. Ela confere sozinha na última letra certa: não existe Conferir, "Concluir rodada" nem janela no
  fim. A frase fica verde, o balão conta, e quem usa a peça oferece Fazer de novo e o próximo passo. A tecla errada não anda e o
  balão diz onde está a certa. As falas moram em `fala-da-digitacao.ts` (`./kids/computador/fala`) e as teclas de cada faixa em
  `teclas.ts`. Do Construtor em diante aparecem Precisão, Ritmo e "Para treinar mais"; até o Explorador, nunca. O teclado de
  verdade vale para a rodada à vista quando a aula tem duas.
- **A Oficina de Ideias** (29/12/2026) é uma peça só nos três lugares: `RodadaDaOficina` (`oficina/rodada.tsx`), com um quadro por
  faixa (feira, limonada, laboratório, fábrica, copos e proposta). O pedido e a resposta ficam no balão do Zappy, "O combinado"
  está sempre à vista e só recebe os vistos depois do Conferir, e a escolha a rever ganha o contorno laranja. Existe **um Conferir
  só**, de quem usa a peça: na aula e na biblioteca é o da atividade; no Meu Computador, o do pé da janela (`OficinaDoPc`, com
  três rodadas). Nada de "Entregar", "Concluir rodada" ou janela no fim. As frases e as regras vêm do core; aqui só o desenho. As
  medidas de altura saem de `--ofi-fora` e `--ofi-janela`, em `oficina/oficina.css`; `./oficina.css` (`.kz-oficina`) é dos
  laboratórios, não desta peça.
- **Tudo numa tela só:** em tela baixa (notebook de 768 px) a peça encolhe folha, mãos e teclas, nunca abaixo de 44 px, para o
  teclado inteiro ficar à vista junto do pé. As regras estão no fim de `digitacao.css` e valem na aula e na biblioteca.
- **Conferir:** `bun run pecas:amostra` monta a página com tudo nas sete faixas (`.cache/pecas/`);
  `--conferir [Peça]` fotografa e compara altura, letra, canto e cor com as fichas da proposta.
- **A trava:** `community-kids/tests/design-system/trava.test.ts` conta o que ainda está fora do
  design system e reprova quando aumenta. Trocou uma tela? `bun run ds:trava` no community-kids
  grava o número menor.

## `EditorFrameNav`: só a seta e o menu (18/12/2026)

`editor-frame.tsx` exporta `EditorFrameNav({frame, back})`: o cabeçalho azul-marinho
(`.sz-ed-top--nav`) só com a seta (`FrameBack`) e o `ToolSwitcher`, sem título nem ações. O Família
o põe por cima do Pinta, do Molda e do Estúdio originais; o `EditorFrameHeader` completo segue no
Pensa.

## `faixa-faisca.css`: as primitivas da Faísca (18/12/2026)

`./faixa-faisca.css` (`src/styles/faixa-faisca.css`): `fx-bloco`, `fx-peca`, `fx-balao`, `fx-botao`
(`--g`, `--amarelo`, `--branco`), `fx-ouvir`, `fx-carta` e a espera (`fx-espera`, `fx-pontos`), com
os MESMOS nomes e regras que estavam no `faisca.css` do Kids, para a galeria do Estúdio da Faísca
(pacote) usar as peças das páginas. Quem usa importa este arquivo antes do `faisca.css` do Kids e
do `studio.css` (o Kids e o playground do Estúdio). Mudou aqui, muda nas páginas da Faísca também.
⚠️ Estas primitivas estão saindo: tela nova usa as peças do Kids (seção acima).


## A moldura dos editores do Família: `editor-frame` (17/12/2026, Pensa do Família, lote D)

`src/components/ui/editor-frame.tsx` (`@sistemazero/ui/editor-frame`) é a moldura comum do Pensa,
Pinta, Molda e Estúdio na conta adulta do Família (canvas "Pensa do Família · proposta"). Só dados
entram nela: o host não passa ReactNode pelo contrato do chrome.
- **Tipos:** `EditorFrameToolKey` (`pensa|pinta|molda|estudio`), `EditorFrameTool` (`nome`,
  `descricao`, `href`, `colecao`, `acao: {nome, icone: 'plano'|'olho'|'jogar'}`), `EditorFrameInfo`
  (`tool`, `tools`, `onNavigate?`), `EditorFrameSave` (`state`: `saved|saving|pending|failed|local`,
  e o texto em palavras).
- **Peças:** `EditorFrameHeader` (faixa marinho: Voltar, o menu do host, o ladrilho e o nome da
  ferramenta com a seta que abre "Ferramentas do Família" (`role="menu"`, setas, Home/End, Esc, Tab
  fecha, clique fora fecha, "O que está aberto fica guardado."), o título com o lápis "Mudar o
  nome" (Enter ou sair do campo grava, Esc desiste, 120 letras), o selo de salvar, o botão da
  coleção (Meus desenhos, Meus modelos, Meus jogos) e as Preferências); `EditorFrameBar` (barra
  branca `role="group"`, os comandos do editor em `__main` e Desfazer/Refazer em `__end`);
  `EditorFrameFooter` (vistas e zoom à esquerda, a ação principal à direita, `.sz-ed-go`; troca
  de texto e ícone por `actionLabel`/`actionIcon`, e `actionHint` escreve por que a ação está
  desligada, `.sz-ed-hint`, ligado ao botão por `aria-describedby`);
  `EditorFrameSep`, `EditorFrameIcon`, `EditorFrameTile` e `frameTool`.
- **CSS:** o bloco "A MOLDURA DOS EDITORES DO FAMÍLIA" de `tool-chrome.css`, DENTRO da única
  `@layer components`. Os `--sz-ed-*` leem os papéis `--sz-familia-*` com reserva literal; a cor de
  cada ferramenta vem de `[data-sz-ed-tool=pensa|pinta|molda|estudio]` (Pensa #D97A00 com o ladrilho
  #FFBB32, Pinta #6B3FD1, Molda #0E7C86, Estúdio #1B5CF3, Sonora #C8246F, Meu Computador #0B7A54). Foco: contorno branco no marinho e na cor
  da ação no branco; alvos de 44 px. Abaixo de 768 px os nomes são RECORTADOS (nunca
  `display: none`: o botão perderia o nome) e o botão da coleção fica só com o ícone; abaixo de
  480 px a ação principal ocupa a linha.
- **Quem usa:** o Família pelo `HostChrome.frame` do member-shell (CLAUDE.md de lá). Sem `frame`, os
  editores ficam como eram: o Kids e as aulas não mudam.
- Teste: `tests/editor-frame.test.tsx` (marcação e o contrato do CSS: só seletores `sz-ed-` no bloco,
  as cores das ferramentas, nada de `display:none` nos nomes).

## Marca por área: Família, Kids e Escola (03/12/2026)

- **`assets/marca/`** guarda a cópia canônica dos 21 SVGs oficiais: para cada área, horizontal e
  vertical em fundo claro, fundo escuro e monocromática, mais o `icon-<area>.svg`. Eles chegam como
  foram entregues. Não edite os arquivos: troque-os pela entrega nova.
- **`src/lib/system-brand.ts`** é puro, sem React. Tem as áreas, os nomes, as caixas (viewBox), a
  cor de fundo do ícone e os nomes de arquivo. O gerador e os testes leem daqui.
- **`SystemLogo`** (`@sistemazero/ui/system-logo`) recebe `system`, `layout`, `surface`
  (`claro|escuro|mono`), `className`, `label` e `priority`. É um `<img src="/marca/…">` com largura
  e altura reservadas. As cores são as da marca e não seguem tema nem paleta. O tamanho na tela vem
  da `className` (`w-…`).
- **`bun scripts/marca/gerar-icones.ts`** faz duas coisas para cada app de área em `BRAND_APPS`:
  - copia os arquivos da área para `public/marca/` do app;
  - gera os favicons 16 e 32, o apple-touch-icon (180, fundo cheio), os android-chrome 192 e 512 e
    o `src/app/favicon.ico` (16, 32 e 48 em PNG).
- A Escola tem app desde a A1 do Sistema Zero Escola (05/12/2026): `packages/escola` recebe a marca
  com `bun scripts/marca/gerar-icones.ts escola` (o gerador aceita a área como filtro).
- **`tests/system-brand.test.ts`** confere:
  - o conjunto de arquivos;
  - as caixas e a cor do ícone;
  - que nenhum SVG tem script, link, imagem ou texto;
  - que as cópias dos apps são idênticas à canônica e que os favicons existem.
- O `BrandLogo` (abaixo) continua sendo a logo das ferramentas internas, do funil, do Estúdio e do
  player público.

## Sistema por público: `system-familia.css` (03/12/2026)

`src/styles/system-familia.css` (export `@sistemazero/ui/system-familia.css`) declara, sob
`[data-sz-system="familia"]`, os papéis `--sz-familia-*` do app Família (página, cartão, tinta,
ação, escuro do menu, chamada amarela, estado). NÃO tem cor: todo valor é um `var(--sz-community-*)`
que existe, e a paleta escolhida (`data-sz-palette`) continua valendo. Componentes compartilhados
seguem lendo os tokens de sempre; nenhum decide cor por público. O Kids ganha o seu quando a área
dele mudar (etapa 1.7). Contrato: `tests/system-familia.test.ts`.

## Sistema por público: `system-escola.css` (05/12/2026)

`src/styles/system-escola.css` (export `@sistemazero/ui/system-escola.css`) declara, sob
`[data-sz-system="escola"]`, os papéis `--sz-escola-*` do app Escola (`packages/escola`, A1 do
Sistema Zero Escola): página, cartão, tinta, ação, o menu lateral escuro, o contador amarelo e o
verde dos selos. Como a do Família, NÃO tem cor: todo valor é um `var(--sz-community-*)` que existe.
O app fixa a paleta azul (`data-sz-palette="blue"`, sem cookie da cor). Contrato:
`tests/system-escola.test.ts`.

## `Dialog.bodyClassName` (25/11/2026)

Prop opcional que troca o espaçamento do corpo (padrão `p-5`). O mini checkout usa `p-0` para as
duas colunas irem até a borda. Sem a prop, nada muda.

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (React, Tailwind, CVA
> etc.) — não confie só na memória; APIs mudam. Para **pesquisa, exploração e entender padrões**,
> use o **MCP do Octocode** em repositórios GitHub relevantes.

**Componentes de UI compartilhados** entre `@sistemazero/admin` e `@sistemazero/familia`
(Bun workspace, mesmo molde do `@sistemazero/core`). Existe para que os apps NUNCA dupliquem
primitivos — cópias divergem e quebram o tema (foi assim que o quiz do community ficou fora do
tema). O design espelha o projeto de referência `C:\Users\tocha\projects\comunidade-sistema-zero`
(que tem o MESMO padrão: apps + packages/ui).

## Regras (NÃO quebrar)

1. **Novo primitivo reutilizável? Nasce AQUI**, não em `packages/<app>/src/components/`.
   Componentes específicos de domínio (cards de curso, tabelas de admin) ficam nos apps.
2. **O Button espelha o da referência** (`comunidade-sistema-zero/packages/ui/button.tsx`) —
   classes IDÊNTICAS, só o primitivo difere (`<button>` nativo em vez do Base UI). NÃO
   simplifique as variantes: o contraste por tema (destructive suave, outline `dark:bg-input/30`,
   ring a 50%) vem delas. O variant `default` vira CTA gradiente via override
   `button.bg-primary.text-primary-foreground` no globals.css de cada app.
3. **Sem CSS próprio nos COMPONENTES**: os componentes usam tokens dos apps (`--primary`,
   `--success`, `--ring`…). Token novo num componente → defina-o nos DOIS globals.css (admin e
   community) nos DOIS temas (light/dark). **TRÊS exceções, todas OPT-IN por `@import`:**
   (a) **`src/tokens/` + `src/styles/palettes/community.css` (GERADO) + os dois aliases**
   (`src/styles/community-kids-theme.css` e `src/styles/theme-kids.css`; exports
   `@sistemazero/ui/palettes.css`, `.../community-kids-theme.css` e `.../theme-kids.css`).
   ⭐ **Desde 17/09/2026 a fonte canônica das CORES é o registro TS em `src/tokens/`, não um
   arquivo CSS**: `palettes.ts` (uma paleta = uma matiz), `recipe.ts` (a receita ajustada às
   paletas aprovadas), `derive.ts` (pura: id → 36 tokens), `contrast.ts` (a auditoria) e
   `emit.ts`. `bun run tokens:gen` escreve `src/styles/palettes/community.css`, que é
   COMPROMETIDO no repositório — e `tests/palettes-generated.test.ts` o regenera em memória e
   compara byte a byte, o que faz o TESTE ser a conferência de build (o pacote segue sem build).
   ⚠️⚠️ O gerador AUDITA contraste e sai com erro nomeando a dupla que reprovou: paleta ilegível
   não chega ao disco. ⚠️ Cor nova é UMA LINHA em `palettes.ts` (a matiz) mais o id em
   `@sistemazero/core/palette` — que é onde mora o VOCABULÁRIO (ids, rótulos pt-BR,
   `DEFAULT_PALETTE`), porque banco, gateway e BFF precisam dele sem arrastar React.
   A paleta escolhida pela pessoa chega por **`data-sz-palette` no `<html>`** (⚠️ NÃO reutilizar
   `data-sz-theme`, que é das ferramentas embarcadas); o servidor SEMPRE emite o atributo.
   `community-kids-theme.css` virou camada de alias `--sz-community-*` → `--sz-*` com ZERO
   literal, e `theme-kids.css` (os `--sz-kids-*`) segue intocado atrás dele. Funnel e
   community-kids importam `theme-kids.css`, mapeiam seus tokens semânticos para a mesma fonte e
   NUNCA repetem os valores localmente (o contrato varre TODO valor que o gerador produz, então
   cresce sozinho com o catálogo); studio/pensa/pinta/molda referenciam os aliases com fallback
   literal (sem dep).
   (b) **`src/styles/tool-chrome.css`** (export `@sistemazero/ui/tool-chrome.css`, 07/09/2026) —
   o CHROME COMPARTILHADO das ferramentas embarcadas (Pinta, Estúdio, Pensa; Molda no lote 6b):
   tokens SEMÂNTICOS `--sz-tool-*` (claro em `:root` + nos escopos claros de cada ferramenta;
   escuro DEPOIS, sob `.dark`, `[data-sz-theme="dark"]`, `[data-pinta-theme="dark"]`,
   `[data-molda-theme="dark"]`, `.pensa-theme-dark`; derivados re-declarados nos dois; FORA do
   bloco de tema do Tailwind, que poda) e as RECEITAS em `@layer components`. ⭐ **Desde
   11/09/2026 o desenho é o das telas-modelo dela** (as galerias iguais às páginas do kids):
   faixas `.sz-tool-bands` > `.sz-tool-band--creme|ceu|lilas|branco` + `__inner` (64px dos
   lados a partir de 1024px de janela, 32 no tablet, 16 no celular; a última faixa cresce até o
   pé); `.sz-tool-title`/`-subtitle`/`-section-title`/`-section-text`/`-kicker`; o QUADRADO de
   ícone `.sz-tool-icon-btn(--round)`, que é também o `.sz-tool-btn-menu` (o menu do host
   DEIXOU de ser a aba colada na barra lateral: agora é um quadrado dentro do conteúdo, e o
   `--sz-tool-inset` saiu) e a `.sz-tool-back`; pílulas `.sz-tool-pill--primary|quiet|
   outline|creme` (sem gradiente; chapadas nos editores e com o 3D só nas galerias, ver abaixo); `.sz-tool-chips`/`.sz-tool-chip` (o ativo é o
   azul da marca cheio), `.sz-tool-search(-wrap)`, `.sz-tool-select(-wrap)` (desenha a seta),
   `.sz-tool-status(--ok|--warn|--danger)` em pílula; `.sz-tool-grid` (auto-fill de 13,75rem:
   4 colunas a 1440 com o menu aberto), `.sz-tool-card(--new)` + `.sz-tool-card-title` (Baloo 800 de
   15px) + `.sz-tool-new-dot` (o `--new` desligado fica com meia opacidade e sem o fio amarelo do
   hover: o Pinta o deixa NO LUGAR no modo seleção, para a grade não andar uma casa),
   `.sz-tool-cover`, `.sz-tool-tile--new|ok|estudio|pinta|molda|pensa` e `.sz-tool-cta-card`
   (`__body|__title|__text`); e o layout `.sz-tool-header(__lead|__nav|__title|__actions)` /
   `.sz-tool-toolbar(__start|__end)`. Os controles novos medem `--sz-tool-hit`: 40px no mouse (a
   imagem) e 44px com `any-pointer: coarse` (a régua da casa). O fundo dos controles quietos é
   `--sz-tool-quiet`: céu diluído sobre barra branca, branco dentro de uma faixa. As receitas
   ANTIGAS (`.sz-tool-btn`/`--icon`, `.sz-tool-btn-3d`, `.sz-tool-panel`/`.sz-tool-pop`) SAÍRAM na
   limpeza do lote (11/09/2026), junto com os tokens que só elas liam (`--sz-tool-control` e as
   sombras duras `--sz-tool-shadow-*`/`-shade`); o contrato trava a ausência e VARRE o código dos
   pacotes consumidores (classe sem receita não quebra teste nenhum: o botão só sai sem desenho).
   **A missão do Pensa nas oficinas** (25/12/2026): `/pensa-mission-panel` exporta `PensaMissionPanel` e
   `ArteDaMissao`, nas peças de `src/kids`. Quem hospeda põe o painel no FIM da coluna da ferramenta, sem
   layout próprio: aberto, `PainelComResumo` o leva ao lugar da ajuda (`LugaresDoPainel`; um fecha o
   outro); fechado, é a linha do pé com "Ver a missão". A falha e o `recovery` aparecem dos dois jeitos.
   O foco só se move quando a criança abre ou fecha, e ao concluir vai para o recado "Missão pronta" por
   efeito sobre `pronta` (o host aplica a resposta do servidor depois de o clique resolver). "Onde parei"
   começa no Construtor. `PensaMissionSession` (`/pensa-mission-session`) é o contrato usado pelo Estúdio,
   pelo Pinta e pelo host do Molda; `order`, `nextMission` e `handoffTo` são opcionais (ausentes, nenhum
   número é inventado). A preparação usa "Já preparei"; o resultado, "Conferi e está pronto"; a
   reconferência, "Conferi de novo". A declaração da criança não certifica o programa: o servidor confere
   as evidências que consegue observar. ⚠️ `--sz-tool-on-sig-pensa` é a tinta ESCURA do âmbar, nunca o
   `--sz-kids-cta-tinta`. Testes: `tests/pensa-mission-panel.test.tsx`.

   Ficaram `--sz-tool-border`/`--sz-tool-radius-card` (o `.pin-panel` do Pinta lê) e o
   `--sz-tool-cta-gradient` (pinta.css e pensa.css leem).
   ⭐ **Paleta do Pen (11/09/2026):** `--sz-tool-accent`/`--sz-tool-cta` leem `--sz-kids-acao`
   ANTES do azul de identidade (o kids dá a cor de ação do tema: azul no Padrão, rosa no Pink;
   sem host, o azul de sempre), e as faixas seguem o chão do Pen (cabeçalho e grade no
   `--sz-kids-ceu-suave`, fechamento no `--sz-kids-ceu`). **O 3D do Brilliant só nas GALERIAS:**
   dentro de `.sz-tool-bands`, as pílulas, os quadrados (menu, seta, ícone) e o cartão
   `--new` ganham a borda de baixo sólida por sombra (`--sz-tool-cta-degrau` na primária,
   `--sz-tool-degrau` no resto, tokens nos dois temas que o host alimenta; `--sz-3d-*` é o estado
   de cada peça, não token); no hover sobem 1px e no aperto afundam, por `translate`. Os
   EDITORES e os chips (que são abas) ficam planos. O contrato trava: nenhuma regra de pílula
   fora das faixas tem sombra, e existe UMA regra de relevo, sem os chips. ⚠️ Peça com a área
   clicável esticada por `::after` ("o cartão inteiro abre") NÃO pode andar: o `translate` faz
   dela o bloco de referência do `::after`, que encolhe no meio do gesto (hover piscando, clique
   perdido) — e, pior, o ponteiro alterna entre seta e mãozinha na beirada, porque o
   `cursor: pointer` vem do `.sz-tool-pill` e é herdado só pela camada: o que escapa dela cai no
   `auto` do contêiner. Foi o "cursor tremendo" que ela relatou TRÊS vezes no Pensa, e nem casar
   as duas fronteiras (`inset: -1px`) nem declarar o cursor no ancestral o mataram de vez.
   ⚠️⚠️ **Hoje NENHUMA peça do produto usa esse padrão:** o Pensa o tinha no
   `.pensa-project-card__open` e o DESFEZ em 19/09/2026, a pedido dela ("os cards de projeto no
   pensa não é clicavel"), junto com o `cursor` do ancestral e o `z-index` do irmão. As travas de
   17 e 18/09 foram substituídas pela regra de cartões estáveis
   ("o cartão do plano NÃO é clicável"). Quem for ressuscitar o padrão reabre as três coisas de
   uma vez — prefira botões com alvo próprio. ⚠️⚠️ **E o cartão `--new` também NÃO anda
   (14/09/2026):** cartão de grade tem aresta longa, e 1px de movimento faz o ponteiro parado na
   borda de baixo entrar e sair do hover várias vezes por segundo — é o "cursor tremendo/piscando"
   que ela relatou no Pensa (medido no playground: o cartão termina em 502,15 parado e em 501,15
   no hover). A regra que zera o movimento dele vem DEPOIS do `:active` (mesma especificidade,
   0-4-0) e o relevo fica: a sombra cresce e a borda amarela acende. Quem importa: o community-kids (`globals.css`, DEPOIS do
   `theme-kids` e ANTES dos CSS dos pacotes) e os playgrounds do pinta/studio/molda/pensa; admin e
   community adulto NÃO (lá não há galeria nem menu do host; os pacotes caem nos fallbacks). Os
   pacotes apontam seus tokens (`--color-pin-*`, `--color-sz-*`, `--pz-*`) para os `--sz-tool-*`
   em cadeia de dois degraus (`var(--sz-tool-x, var(--sz-kids-y, literal))`). ⚠️ `color-mix`
   SEMPRE `in oklab` (o branco `oklch(1 0 0)` tem matiz explícito; em oklch a mistura gira e dá
   rosa). Contrato em `tests/tool-chrome.test.ts` (lê a folha e os `@import` dos hosts como texto;
   `bun test tests`). Nenhum componente deste pacote referencia `--sz-kids-*`/`--sz-tool-*`.
   (c) **`src/styles/console.css`** (export `@sistemazero/ui/console.css`, 17/09/2026) — o chassi
   das FERRAMENTAS INTERNAS (admin, helpdesk-app, marketing-app). Os três carregavam este mesmo
   bloco COPIADO: o `:root` diferia por uma palavra de comentário e o `.dark` era byte a byte
   igual, ~330 linhas. ⭐ Ele também é **GERADO** — de `src/tokens/console.ts`, que veste os
   tokens do shadcn com a paleta do Pen (`deriveConsole` deriva de `derive(DEFAULT_PALETTE)`; o
   `bun run tokens:gen` escreve os dois arquivos e AUDITA o contraste dos dois chassis antes de
   gravar). ⚠️⚠️ **UM tema só:** sem cor por pessoa (o público é o time interno, não há
   `[data-sz-palette]` aqui) e **sem claro/escuro** — o `.dark` saiu junto com o das comunidades,
   e o `next-themes` foi removido dos três apps. O `@custom-variant dark` FICA nos `globals.css`
   deles: sem ele os `dark:` que este pacote e o `member-shell` ainda trazem passariam a seguir o
   sistema operacional. ⚠️ Token de console novo nasce em `console.ts`, não nos `globals.css` —
   eles não têm mais bloco `:root`/`.dark`. Contrato em `tests/console-theme.test.ts` (importam a
   folha, não redeclaram, o `@import` vem antes de qualquer regra, e todo token que o
   `@theme inline` deles consome existe na folha).
   ⭐⭐ **18/09/2026 — o console ficou FIEL à comunidade (cor, marca E forma).** Sobravam três
   pedaços da identidade antiga, e os três saíram: `--sz-gradient` (o botão primário era promovido
   a CTA com degradê azul), `--brand-lime`/`--brand-cyan` (o verde-lima da wordmark antiga, que
   só as classes mortas `.brand-gradient-text` e `.dark .brand-glow` liam) e a logo em `<img>`.
   No lugar: `--radius` **1.25rem** (a régua do Pen — ⚠️ ela reverbera em todo
   `rounded-sm/md/lg/xl` dos painéis), `--primary-hover` novo (o hover do botão chapado troca a
   COR), os quatro `--logo-zero-*` (o `BrandLogo` abaixo) e, nos `globals.css` dos três, a pílula
   chapada da comunidade + `@theme { --shadow-sm: 0 0 #0000 }`. O contrato cobra os quatro tokens
   da logo, a AUSÊNCIA dos três antigos e o desenho do botão nos três apps.
   **Rolagem dos consoles:** `src/styles/console-scrollbars.css` é a receita compartilhada,
   importada pelos três `globals.css`. Usa os tokens existentes; `console-menu-scrollbar`
   adapta a tinta ao menu escuro do Admin. Não recolocar os blocos locais antigos de
   `.scrollbar-subtle`: misturar propriedades padrão com pseudoelementos desativa o desenho
   no Chromium. Firefox recebe as propriedades padrão via `@supports`; alto contraste
   conserva as cores nativas. O CSS gerado dos tokens continua intocado.
4. **Sem deps de framework**: react/react-dom são peer; cva + clsx + tailwind-merge +
   lucide-react e integrações isoladas (Efí; `qrcode`, carregado sob demanda pelo cartão).
   Nada de Next/`server-only` aqui.

## Cartão de divulgação (05/11/2026)

`ShareCard` recebe somente o link público e textos de apresentação. O gerador Canvas usa
os caminhos oficiais do `BrandLogo`, a paleta canônica e as fontes declaradas pelo host.
Não trocar por wordmark desenhada em fonte comum ou cores duplicadas. O QR mantém exatamente
o endereço recebido, incluindo query; margem branca de quatro módulos. Sem gerador externo.
O download só fica disponível quando a imagem corresponde aos dados atuais; falha permite retry.
Prova real: `node packages/ui/tests/share-card-browser.mjs`, decodifica o PNG e confere foco,
troca de público, erro/recuperação e download. Fontes são servidas localmente na prova.

## Consumo (já configurado nos dois apps)

- `package.json` do app: `"@sistemazero/ui": "workspace:*"`.
- Import: `import { Button } from '@sistemazero/ui/button'` (wildcard `./*` →
  `src/components/ui/*.tsx`; barrel `@sistemazero/ui` e `@sistemazero/ui/cn` também existem).
- `next.config.ts`: `transpilePackages: ['@sistemazero/ui']` (TS cru no workspace).
- `globals.css`: `@source "../../../ui/src";` — **obrigatório** (Tailwind v4 só gera classes
  que o scanner vê; sem isso os componentes renderizam sem estilo).

## Componentes

badge (variant `success` usa tokens `--success/*`) · **brand-logo**
(`@sistemazero/ui/brand-logo` — `<BrandLogo fundo="escuro"|"claro" label className instancia?>`: a logo
oficial em SVG EMBUTIDO. Era do community e virou compartilhada em 18/09/2026, quando os painéis
internos e o /admin do funil trocaram o `<img>` dos SVGs de `public/` — que traziam o verde-lima
`#C4F042` cravado, fora do alcance de qualquer tema. O ZERO e a estrelinha leem
`var(--logo-zero-<fundo>-{de,ate})`: o community declara os quatro no `:root`, os três consoles os
recebem do `console.css` e o funil os declara no `global.css`. ⚠️ Os ids dos degradês são fixos por
fundo: página com DUAS logos do mesmo fundo passa `instancia` numa delas (o menu lateral e a barra do
celular da comunidade adulta, 25/10/2026), senão o `url(#…)` aponta para a outra e o ZERO some quando
ela está escondida. ⚠️ Os caminhos do SVG são GERADOS a
partir dos arquivos de `public/` — não edite à mão) · button (+`buttonVariants` p/ Links) · card ·
**confirm-dialog** (`@sistemazero/ui/confirm-dialog` — `ConfirmDialog` sobre o `Dialog`: rodapé
Cancelar/Confirmar; substitui o `window.confirm()` nativo. Props `open/onClose/title/message/
onConfirm/confirmText/cancelText/confirmVariant('default'|'destructive')/confirmDisabled/children`.
`onConfirm` pode ser async — mostra spinner e trava os botões; o chamador fecha no sucesso (via
`onClose`) e mantém aberto no erro. `children` entra abaixo da `message` — use p/ um campo de
confirmação, ex.: digitar o e-mail antes de excluir, com Confirmar travado por `confirmDisabled`.
No admin há o hook `useConfirm` (`components/admin/use-confirm.tsx`) que embrulha o estado p/ os
confirms simples) ·
dialog (props opcionais `titleAlign: 'left'|'center'` e `onBack` — fluxos multi-passo estilo
Udemy; X/Voltar são absolutos no header; **gestão de foco a11y**: foca o card ao abrir, PRENDE o
Tab, devolve o foco ao gatilho ao fechar — pilha de diálogos + lock de scroll refcontado (via
`scroll-lock`, ver abaixo), só o do
TOPO trata Esc/Tab; **o card é capado à viewport (`max-h-[calc(100dvh-6rem)]` + flex-col): cabeçalho
e rodapé FIXOS, só o corpo rola** — conteúdo alto (ex.: o Estúdio embutido na autoria de bloco) não
transborda nem corta o topo, e o footer Salvar/Cancelar fica sempre visível; **largura via
`className`** — default `max-w-lg`, sobrescreva p/ conteúdo largo, ex. `max-w-7xl` no bloco Estúdio)
· **console-user-menu** (`@sistemazero/ui/console-user-menu` — o menu do avatar dos TRÊS
consoles internos (admin, helpdesk-app, marketing-app), que eram cópias: `ConsoleUserMenu` com
`user`, `fallbackInitial`, `logoutPath`, `dropdownSide` e `apps`; o grupo "Apps" abre os outros
consoles em nova aba, `rel="noopener noreferrer"`. A lista sai de **`@sistemazero/ui/console-apps`**
(puro: `consoleAppLinks(atual, urls)` tira o console atual e as URLs ausentes e fecha SEMPRE com
`INFORMACH_BACKSTAGE`, os Bastidores da Informach, URL fixa `https://admin.informach.com.br/`
porque é a mesma em todo ambiente; nomes e ordem únicos; `tests/console-apps.test.ts`)) · info-tooltip · input · label (`Field` com `tooltip?`; **o erro vira
`role="alert"` ligado por `aria-describedby` + `aria-invalid` no controle** — clona o filho) ·
pagination · password-input (**olho alcançável por teclado**, `aria-pressed`) · progress · select ·
**skeleton** (`@sistemazero/ui/skeleton` —
placeholder animado `animate-pulse`/`bg-muted` no lugar de "Carregando…"; molde por `className`,
componha p/ cards/linhas; use em `loading.tsx` de rota e em estados de fetch client) · spinner ·
star-rating (display + input com MEIA
estrela 1–5: radios nativos sr-only sobre as metades — 1ª estrela é alvo inteiro —, hover preview,
âmbar `fill-amber-400`; sem `onChange` = read-only) · **`scroll-lock`** (`@sistemazero/ui/scroll-lock`
— `useBodyScrollLock(active)` + `lockBodyScroll`/`unlockBodyScroll` REFCONTADOS; o `Dialog` usa, e
overlays de tela cheia também — fechar um modal por cima de um overlay não destrava o body cedo) ·
switch · table · textarea · **`use-modal-a11y`** (`@sistemazero/ui/use-modal-a11y` —
`useModalA11y({open,onClose})` devolve o `ref` do card e faz a gestão de foco de modal: foca ao
abrir, PRENDE o Tab, Esc fecha, devolve o foco ao gatilho; pilha refcontada + lock de scroll. O
`Dialog` consome este hook; overlays "bespoke" que precisam do mesmo comportamento sem o chrome do
Dialog — ex.: as celebrações do community-kids — reusam o hook direto. ⭐ **Acompanhantes
(03/10/2026):** o que fica FORA do card e mesmo assim faz parte do modal (o vídeo flutuante da
aula por cima da atividade ampliada) leva `data-sz-modal-companion`, e entra no ciclo do Tab SÓ
dos modais que pedem (`useModalA11y({ ..., companions: true })`: a cena e o jogo pronto
ampliados). ⚠️ Um diálogo de confirmação aberto por cima NÃO pede: o Tab dele não pode fugir para
o vídeo. Com acompanhante, card e acompanhantes viram uma roda só, mas ⚠️⚠️ **dentro do card quem
anda é o NAVEGADOR**: o hook só desvia as PASSAGENS (a última parada do card → o 1º acompanhante;
o último acompanhante → a 1ª do card; e o inverso no Shift+Tab). A primeira versão montava a
roda inteira à mão com o `FOCUSABLE` e pulava `summary` ("Ver a explicação" da cena), o player e
o texto editável (full review de 03/10/2026). As pontas e a ordem dos acompanhantes saem de
`TABBABLE` (o `FOCUSABLE` + `summary`, `iframe`, `video[controls]`, `audio[controls]`,
`contenteditable`), pulando o que está `inert`, não desenhado (`checkVisibility`), com
`tabindex` NEGATIVO DECLARADO (o atributo: o happy-dom devolve `tabIndex` -1 para `summary`) e a
guarda `data-sz-focus-guard`. Sem acompanhante, nada muda: só as pontas do card, com o
`FOCUSABLE` de sempre. Trava: `community-kids/tests/lesson-video-gate.test.tsx` ("o Tab passa
pelo flutuante")) · `cn`
(clsx + tailwind-merge) · **`phone`** (`@sistemazero/ui/phone`, módulo PURO sem React:
`phoneDigits`/`brLocalDigits`/`formatTelefone` — máscara BR "(11) 99999-9999"; usado pelo
perfil do community e pelo pré-checkout do funil; convenção: o auth guarda SÓ DÍGITOS locais).

## Comandos

`bun run typecheck` · `bun test tests` (o contrato do `tool-chrome.css` + `phone`) · `bun run check`
/ `check:fix` (Biome; overrides a11y p/ `packages/ui` no biome.json da raiz). Não há build — os
apps transpilam o source.

## Tema canônico de aula, 31/10/2026

`src/styles/creator-theme.css` é a mesma apresentação das aulas Kids e adultas. O Kids importa
a fonte diretamente. `scripts/lesson-theme.mjs` compõe os seletores do app adulto e da aula
com gates CSS `:where` mutuamente exclusivos, preservando especificidade, camadas, animações
e movimento reduzido. A saída gerada é conferida antes de dev/build. Não editar a saída nem
criar overrides adultos para partes da aula. `read-stylesheet.mjs` expande imports locais para
os testes de contrato, sem substituir a compilação Tailwind e a conferência no navegador.

## A galeria das cinco ferramentas (25/12/2026; o Sonora, em 29/12)

- `src/kids/galeria/` (`@sistemazero/ui/kids/galeria`): alto, começos, cartões, tabela, opções, janelas e a
  caixa "Tirei daqui". `assunto.ts` guarda o que muda por ferramenta e por faixa.
- Módulos leves, com entrada própria: `/caixa` (`useCaixaDosTirados`, a caixa de 30 dias), `/host` (o que o app
  fornece: voz, links, cursos) e `/nomes` (sugestão, repetido e cópia). O resto da galeria entra por `lazy`.
- Testes: `tests/kids/galeria.test.tsx` aqui; os que pedem DOM, em `community-kids/tests`.

## O que falta e os objetivos (25/12/2026)

- `src/kids/o-que-falta.tsx` (`OQueFalta`): o caminho no pé da aula, um desenho por passo, igual ao do bloco que o pede. A
  porcentagem (`conta`) só entra do Inventor em diante; quem decide é a tela.
- `src/kids/objetivos.tsx` (`ObjetivosDoProjeto`): a barra com uma parte por objetivo. `comFiguras` na Faísca e no
  Explorador; `comSelo` ("Passou", "Ainda não") do Construtor em diante. A barra é só para os olhos: o leitor de tela lê a
  conta e o estado em cada frase.
- `AbasDaTela`: no celular, sem largura, o desenho sobe e nenhuma parte sai da tela.
- Testes: `tests/kids/para-seguir.test.tsx`.

## Ferramentas de curso na Família

ToolCards e ToolArt são compartilhados entre a prévia do Admin e a página do curso na Família. Inclua o desenho da chave art, preserve as cores do tema e confira a grade com uma e quatro ferramentas e a ausência do painel com zero. Os cartões de teste adicionais vivem na prova de navegador da Família.

### O que eu digo agora?

A chave fala usa os dois balões de Dizer nos cartões, no cadeado, no cabeçalho e na comemoração. Preserve o mesmo ToolArt na prévia do Admin e na Família.

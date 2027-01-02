# CLAUDE.md — @sistemazero/familia

## Salas de jogo: "pelo convite de Pedro" (MP-47, 29/12/2026)

`origemDoDireito(sources, inviterFirstName)` (`src/lib/salas-de-jogo.ts`): com o primeiro nome que
o Members guardou com o presente, o convite vira "pelo convite de Pedro" (a forma com "de" não
adivinha gênero pelo nome); sem nome, ou fora da régua do Core (`isInviterFirstName`), continua
"por um convite". Vale no prazo ("Pode abrir salas até 31/03/2027, pelo convite de Pedro.") e
depois do fim ("O direito vinha pelo convite de Pedro."). Testes: `tests/salas-de-jogo.test.tsx`.

## Multiplayer: pedidos de outra família, amigos de jogo e convidados (22/12/2026)

Telas aprovadas no canvas "Multiplayer: convites, outra família e convidados". Tudo só com
`MULTIPLAYER_FAMILY_CONTROLS=on` (`server/multiplayer-controls.ts`, lido no servidor); sem a chave,
nada aparece nem é lido. As rotas são os atalhos de `api/multiplayer/responsavel/**` (5.3b e 5.4).
- **Regras e frases:** `lib/multiplayer-responsavel.ts` (endereços, hora e dia de São Paulo,
  `textoDosConvidados`, `sortearNumero`, `rotuloDaCor`, `fraseDaRecusa`).
- **"Precisa de você":** `PendingDecision` ganhou `kind: 'jogo'` (`jogoDecisions`); o
  `readPendingDecisions` lê `shell.routes.multiplayer.guardianAdmissions` em processo, só com a
  chave. "Responder" leva à aba Permissões.
- **Telas** (`components/familia/multiplayer/`): `PedidosDeJogo` (Permissões; "outras vezes sem
  me perguntar" aprova com `{trust: true}`), `AmigosDeJogo` (Limites, ao lado das chaves da 5.2, com
  "Desfazer") e `ConvidadosParaJogar` (Minha família: lista, "Código de entrada", "Apagar" e a
  janela "Criar convidado" com bicho + cor + número das listas do Core). O 404 da borda (o
  Multiplayer ainda fechado para a conta) esconde a parte.
- Sem o nome do jogo da sala no pedido (o contrato não traz): o cartão diz "abriu uma sala de jogo".
- Testes: `tests/multiplayer-responsavel.test.tsx`.
- A sala a partir do player (MP-45, 24/12/2026): o adulto AUTOR vê "Jogar junto" no `/jogar/<id>`
  e abre a sala em `/jogar/<id>/sala` (`server/multiplayer-publication.ts`: conta adulta na própria
  sessão, Multiplayer aberto e `KIDS_COMMUNITY_URL`, porque o convite leva à página do convite do
  Kids). Rotas novas: `salas/:id/participantes` e `salas/:id/ambiente-python`. Testes:
  `tests/multiplayer-jogo-publicado.test.ts`.
- O adulto na sala de OUTRA pessoa (MP-45/MP-46, 28/12/2026): `/sala#<código>` (convite; fora do
  `(app)`, pública como o `/bilhete`: sem login, "Entrar com a minha conta" leva a
  `/login?next=%2Fsala`, que está na lista de `safeLoginNext`, e o código fica na aba) e
  `/sala/<id>?g=<geração>` (a sala). Só a própria conta adulta (`learningDeliveryActor`); perfil,
  suporte e conta suspensa ouvem o motivo. Telas em `components/familia/multiplayer/sala-de-outra-pessoa.tsx`
  (lógica comum em `member-shell/lib/sala-de-jogo.ts` e `lib/convite-da-sala.ts`). Rotas novas:
  `pedidos/:id/cancelar`, `salas/:id/lugares` e `salas/:id/como-acabou`. O "Jogar junto" do
  `/jogar/<id>` aparece também no jogo de outro autor (`adultMayOpenPublicationRoom` com `autor`). A
  chave da criança virou "Abrir salas de jogo" (os jogos que criou e os do Mural). Testes:
  `tests/multiplayer-sala-de-outra-pessoa.test.tsx`.

## Os modelos do Molda e as ideias do Pensa na aba Criações (19/12/2026)

`JogosDoEstudio` ganhou `ferramenta` `molda` (prévia "Fica assim no Molda: …", `moldaModelName`) e
`pensa` (o nome como escrito, `pensaIdeaName`, até 120, e "Baixar a ideia", que todos que veem a aba
têm). `TEXTOS` traz, por ferramenta, a régua do nome (`regua`), a prévia e as frases com o gênero
certo ("Ideias tiradas", "ela fica guardada"). `lerCriacoes` lê também `moldaGaleria` e
`pensaGaleria` (`MARCAS_DA_FERRAMENTA` em `server/crianca.ts`; `parentMoldaModels` e
`parentPensaIdeas` em `server/guardian-management.ts`, rotas
`api/familia/children/[id]/molda-models|pensa-ideas[/[gameId]/restore|name|download]`). O modelo
tirado sai da lista de baixar do Molda (`semTirados`). Na coluna da direita, "Como o Pensa ajuda a
criança" (saiu da tela da criança). `baixarIdeia` (`lib/criacoes.ts`) confere o quadro pelo
`GuardianPensaIdeaDownloadSchema` e salva o `.pensa.json`. Testes: os casos do Molda e do Pensa em
`tests/crianca-pagina.test.tsx` e no `tests/fixtures/crianca-server.fixture.ts`.

## Os desenhos do Pinta na aba Criações (19/12/2026, galeria do Pinta da Faísca)

`JogosDoEstudio` ganhou `ferramenta` (`studio` padrão, `pinta`): as palavras, o ícone, o teto do
nome (48) e, no Pinta, a prévia "Fica assim no Pinta: …" (`pintaDrawingName` do core; o botão fica
desligado sem letra nem número). `lerCriacoes` lê também `pintaGaleria` pelo `parentPintaDrawings`
(`server/guardian-management.ts`, rotas `api/familia/children/[id]/pinta-drawings[/[gameId]/restore|name]`);
a aba mostra "Desenhos da galeria do Pinta" e "Desenhos tirados", e o desenho tirado sai da lista
de baixar (`semTirados`). `acaoDoJogo(..., ferramenta)`. Testes: o caso do Pinta em
`tests/crianca-pagina.test.tsx` e em `tests/fixtures/crianca-server.fixture.ts`.

## Pinta, Molda e Estúdio: cabeçalho do Família sobre a ferramenta original (18/12/2026)

Decisão dela: no Família só o Pensa muda; o Pinta, o Molda e o Estúdio são os originais.
`(app)/{pinta,molda,estudio}/page.tsx` embrulham o client em `CabecalhoDaFerramenta`
(`components/familia/criar/cabecalho-da-ferramenta.tsx`): a faixa azul-marinho com "Voltar para
Criar" e o menu das ferramentas (`EditorFrameNav` do ui, `molduraDoEditor` de `lib/criar.ts`) e,
embaixo, a ferramenta com a barra dela. Os clients recebem `hostBack={false}` (sem a segunda seta)
e NÃO recebem mais `frame`: a moldura do lote D (barra e rodapé no lugar dos da ferramenta) fica só
no Pensa. Sem apresentação por faixa (regra do core `creatorToolIsOriginalForBand`).
⚠️ A raiz tem `data-band="realizador"` sem o `regua.css` do Kids (`packages/ui/src/kids`): as regras de faixa do
`tool-chrome.css` leem `var(--fx-*, <valor do Realizador>)`; sem a reserva, os botões das galerias
encolhiam até o texto. A prova `ferramenta-original-browser.mjs` reprova controle abaixo de 36 px.

## A moldura dos editores (17/12/2026, Pensa do Família, lote D)

`lib/criar.ts` é a fonte única do nome, da cor, da coleção (`colecao`: Meus planos, Meus desenhos,
Meus modelos, Meus jogos, Minhas músicas, Meus arquivos) e da ação principal (`acao`: "Montar plano de jogo", "Ver desenho", "Ver
modelo", "Testar jogo") de cada ferramenta. Os cartões do Criar e a moldura leem daqui:
`molduraDoEditor(ferramenta)` monta os dados do `EditorFrameInfo` (`@sistemazero/ui/editor-frame`)
com as seis ferramentas e a descrição curta de cada uma. As páginas `(app)/{pensa,pinta,molda,
estudio}/page.tsx` passam `frame={molduraDoEditor('<ferramenta>')}` ao client do member-shell. A cor
da moldura vem dos papéis `--sz-familia-*` (marinho, linha, ação) que o `system-familia.css` já
declara: o `globals.css` não precisou de token novo. Detalhes no CLAUDE.md do ui.

## O Sonora e o Meu Computador em Criar (29/12/2026)

- São seis ferramentas em `FERRAMENTAS`. `COM_CRIACOES` são as cinco com criações na conta (contagem, Recentes e filtro); os arquivos do
  Meu Computador ficam só no aparelho, e o cartão diz isso.
- `DA_ASSINATURA` são Pensa, Pinta, Molda e Estúdio. O Sonora e o Meu Computador abrem para **qualquer** conta adulta, sem cadeado
  (`FerramentaDireta`), e por isso `novaCriacao` cai no Sonora para quem não assina.
- ⚠️ Quem não tem o Estúdio usa o Sonora, mas a conta não guarda as músicas (régua do members, `sonora → studio`). O cartão diz
  "Músicas neste aparelho" (`soNoAparelho`) e o editor, o mesmo. O que a conta já guardou antes continua contado.
- **Por dentro** (`[data-sz-ferramenta]` em `ui/src/styles/ferramentas-no-familia.css`): as galerias mostram só o título, porque o nome da ferramenta
  já está na faixa marinha; o botão principal é azul (o amarelo de seguir é do Kids); o computador ocupa a página. Vale para as seis.
- Tirar pergunta antes e apaga de vez, como no Pinta e no Molda do adulto.
- As fotos de exemplo dos cartões (`public/criar/<hash>.webp`) são do app: saem da prova `tests/ferramenta-original-browser.mjs`. Mudou a
  tela, troque a foto e o nome do arquivo. A página é a `tests/mesa-criar-browser.mjs`.

## Mesa da família, lote 7: estados e faixa da equipe (17/12/2026)

Prancha `Estados`. ⚠️ O que as seções antigas dizem do "Não deu para ler agora" solto de cada parte
(`crianca/partes.tsx` e os blocos do Início, de Recados, da Ajuda, da Conta e do Aprender), do
"Limite salvo" do `child-limits.tsx`, do `StatusScreen` de 19/10 e das telas de 404/erro (o
"Estúdio à noite" e a `PublicTopBar` nas telas de recado) é HISTÓRICO.

- **Onde mora:** frases e regras puras em `lib/estados.ts` (`fraseDaFalha`, `estadoDaLeitura`:
  leitura que falhou NUNCA cai em `vazio`; `limiteDoDia`: falha não é "sem limite"; `numeroLido`:
  falha não é zero; `textoDoPacote` pelo `FAMILY_PACKAGE_BOARD_TEXT`; `fraseDoAcessoPreparado`;
  `frasesDaFaixaDaEquipe`; `ateQuando`; `SALVO_DURACAO_MS` = 8 s). As peças em
  `components/familia/estados/` (exportadas pelo `index.ts`): `Carregando`/`Bloco` (a forma da
  parte pronta, `aria-busy` e o aviso `sr-only`, sem pulso com Menos movimento), `Vazio` (o que vai
  aparecer ali e o próximo passo), `FalhaParcial` (no lugar da parte, com "Tentar de novo"),
  `RecursoFechado` (o pacote com o preço real, "Ver o pacote" e a volta), `SalvoComDesfazer` +
  `useSalvoComDesfazer` (8 s, pausa com foco ou mouse, o Desfazer regrava o valor anterior pela
  mesma rota e devolve o foco ao controle), `SucessoCalmo` (foco no título) e `FaixaDaEquipe`.
- **`FalhaParcial` sem roteador:** sem `onTentar`/`tentarHref`, o "Tentar de novo" faz
  `router.refresh()`; o `useRouter` é lido por `import * as navegacao` com `try/catch`, e sem o
  contexto do App Router (provas, fixtures com `next/navigation` falso sem `useRouter`) cai em
  `window.location.reload()`. Não troque por import nomeado: o `mock.module` do Bun sem
  `useRouter` quebra o import. Nos testes, o contêiner da falha é `[data-sz-falha]`.
- **Onde já se aplica:** as falhas parciais de Início, Minha família, criança, Recados, Ajuda,
  Conta, Compras e Aprender; os vazios das listas (Recados com "Mandar uma dúvida para a equipe",
  Comunidade, Criar, Certificados, Oficinas); os `loading.tsx` de `(app)`, `conta` e do curso; o
  Desfazer nos Limites (`child-limits`, `crianca/limites`), nas chaves (`partes`, `consent-card`),
  no ranking (`sair-do-ranking`), no percurso, nos Adultos da casa e nos aparelhos; o sucesso calmo
  no aparelho autorizado, no convite enviado e no perfil criado; o `RecursoFechado` no
  `ToolNotice`. `not-found.tsx` ("Esta página saiu do mapa.") e `error.tsx` ("Esta página
  tropeçou.") usam o `StatusScreen` novo (chão azul-claro, moldura marinha, estrela).
- **Faixa da equipe:** `FaixaDaEquipe` nos layouts `(app)` e `(checkout)`, sobre o
  `ImpersonationBanner skin="mesa"` do member-shell, com as frases para QUEM OLHA (a equipe):
  "Você está vendo a área de <nome> só para olhar. Nada muda sem <nome>." e "Você pode fazer
  mudanças agora, como <nome> autorizou." "até HH:MM" só com o fim da sessão (`fim`), que o `act`
  ainda não traz. O Kids não usa o `skin` e ficou igual.
- **Pendente:** os vazios do catálogo do Aprender e o carregar da aula seguem com o desenho de
  antes; "Acesso preparado" sem "Abrir o Kids"; encerrar um aparelho oferece "Autorizar de novo"
  (o serviço não tem desfazer).
- **Provas:** `tests/estados.test.ts` (regras), `tests/estados-componentes.test.tsx` (relógio
  falso, pausa com foco, regravação), `member-shell/tests/impersonation-banner-mesa.test.tsx` e
  `tests/mesa-estados-browser.mjs` (fixture `tests/fixtures/mesa-estados-browser.tsx`: os padrões,
  Menos movimento, a faixa nos dois modos, 404 e erro, a 1440 e 390 px; fotos em
  `.cache/familia-mesa/estados/`).

## Mesa da família, lote 7: Entrada (Login, Bloqueado, Boas-vindas, Convite e Bilhete) (17/12/2026)

Pranchas `Login`, `BoasVindas`, `ConviteResponsavel` e `Bilhete`. ⚠️ O que as seções antigas dizem
do Entrar ("Criar a conta" só quando há retorno, "Esqueci minha senha", "Código por e-mail"), das
boas-vindas (a pergunta "Com quem você vai usar o Sistema Zero?", "Pular esta pergunta"), da entrada
do convite no `AuthSplitShell`, do aceite com "Seu vínculo está confirmado" e do bilhete com os três
passos (`TicketSteps`, que saiu) é HISTÓRICO.

- **Telas sem servidor:** cada página confere a sessão e monta uma tela que a prova também monta:
  `(auth)/login/login-tela.tsx` (`LoginTela`), `(auth)/bloqueado/bloqueado-tela.tsx`
  (`BloqueadoTela`), `boas-vindas/boas-vindas-topo.tsx` (`BoasVindasTopo`) e `BilheteTopo`
  (`components/familia/school/bilhete-top.tsx`, a barra marinho com "não sou eu" e "Voltar para a
  Conta"). Página do Next não pode exportar outra coisa: tela nova vai num arquivo ao lado.
- **Entrar:** "Bom ver você de novo", "Com senha | Com código por e-mail", "Esqueci a senha" e as três
  linhas de ajuda (Primeiro acesso, "Veja a ajuda para entrar", "Criar a conta" SEMPRE, com
  `signupHref(next)`), cada uma com alvo de 44 px. Envio, troca de modo, foco e código não mudaram.
  As outras telas de entrada (criar a conta, esqueci, redefinir, ajuda para entrar) só ganharam o
  sobretítulo e os títulos no mesmo tom. ⚠️ "Primeiro acesso" tem `aria-label` "Primeiro acesso com
  código por e-mail": na prova, o modo é `{ name: 'Com código por e-mail', exact: true }`.
- **Área fechada** (`/bloqueado`): o `AuthSplitShell` com a coluna "A área da família fica com os
  adultos." e o sucesso calmo (cadeado, o que aconteceu, "Entrar de novo"). A regra é a de antes.
- **Boas-vindas** (atualização de 29/12/2026). A tela e o servidor usam
  `proximoPasso` de `src/lib/welcome-next.ts`. A pessoa confirma o nome e escolhe o apelido.
  Sem destino de retorno, pode marcar interesses em ordem de preferência e ajustar leitura,
  legendas e movimento. Quem escolhe acompanhar agora vai ao cadastro no Kids. Se escolher
  acompanhar mais tarde, vale o primeiro interesse pessoal, aprender ou criar. Sem interesse
  pessoal, a pessoa segue para o Início. Editar preferências também leva ao Início.
  Com destino de retorno aceito por `safeLoginNext`, esse destino tem prioridade. A tela
  omite a pergunta de interesses e recolhe os ajustes opcionais. Para os cursos de retorno
  reconhecidos, `boasVindasCurso` fornece dados públicos da capa em staging e produção.
  O curso continua responsável pela conferência de acesso.
  `PreferenciasDeUsoCampos` aplica as mudanças localmente. Após gravar o nome e o apelido,
  o formulário envia a `PUT /api/members/preferences` só os campos alterados. Em caso de falha,
  avisa que é possível ajustar depois em Conta e segue. A disponibilidade do apelido é local.
  A validação definitiva cabe ao Auth.
- **Convite:** a entrada pública (`GuardianInvitationEntry`, página inteira com a barra marinho) não
  mostra nome nenhum (a prévia exige a conta). O aceite tem o título "<primeiro nome> convidou você
  para acompanhar Theo e Sofia", as crianças em pílulas (sem a faixa: fica o marinho), "O que você
  vai poder fazer" (Pode, "Pode com Theo" quando vale só para algumas, "Fica com Mariana") e "Vale
  até sexta, 18 de dezembro" (fuso de São Paulo). Regras puras em `lib/convite-aceite.ts`;
  `components/familia/convite/o-que-continua-so-seu.tsx` serve aos dois. Leitura, confirmação e
  aceite não mudaram; aceito, é o `SucessoCalmo` "Seu acesso está confirmado".
- **Bilhete:** o código é UM campo (`#bilhete-codigo`, `maxLength` 8, sem o traço no estado) por
  cima de oito caixas `aria-hidden`; o colar normaliza (o `maxLength` cortaria "T4HX-9RZ2"); o
  pedido vai no formato do papel (`paperCode`). "Passo 1 de 2" com o painel verde (`--ok-suave`) e
  o passo 2 à vista sem nada da criança; no passo 2, cartões "Usar o perfil de casa de <nome>" com
  "Sugerido" (um só com o mesmo nascimento) e "Continuar com o perfil da escola", e o "O que
  acontece" de antes, frase por frase, dentro de "Ver o que muda" (`<details>`). O bloco do
  `ConfirmIdentityForm` e a junção não mudaram.
- **Provas:** `tests/welcome.test.ts`, `tests/guardian-invitation-familia.test.tsx` (uma e duas
  crianças), `tests/school-screens.test.tsx` (o colar e o sugerido), `tests/profile-merge-screens`,
  `tests/bilhete-browser.mjs`, `tests/welcome-browser.mjs`, `e2e/login-layout.spec.ts` e
  `tests/mesa-entrada-browser.mjs` (fixture `tests/fixtures/mesa-entrada-browser.tsx`, lista `CENAS`
  com as cenas `CENAS_CONFIRMAR` do mesmo lote: Entrar nos dois modos, área fechada, boas-vindas com
  e sem "Acompanhar", convite antes e depois de entrar com uma e duas crianças, bilhete nos dois
  passos, a 1440 e 390 px, letra mínima, alvos de 44 px, sem rolagem lateral; `MESA_ENTRADA_SO=`
  passa só um grupo; fotos ao lado das pranchas em `.cache/familia-mesa/entrada/`).

## Mesa da família, lote 7: Confirmar como diálogo (17/12/2026)

Prancha `Confirmar`. ⚠️ O que as seções antigas dizem do confirmar como página para onde a ação
sensível LEVA (`/minha-familia/confirmar?next=`, "Confirmar que sou eu", "Entrar de novo" no
`PARENT_REAUTH_REQUIRED`) é HISTÓRICO: hoje a confirmação abre por cima da tela e a página é só a
reserva.

- **Onde mora:** regras puras em `lib/confirmar.ts` (`ACOES_DE_CONFIRMAR`, a lista FECHADA das
  ações com a frase de cada uma, com e sem o nome da criança; `readAcao` (fora da lista = `null` =
  `PEDIDO_GERAL`); `confirmarHref(next, acao?)`; `safeConfirmNext`, que saiu de
  `confirmar/confirm-next.ts` (ficou só o reexporte); `CONFIRMAR_TEXTOS`; `AGORA_NAO_CLASSE`). A
  peça é `components/familia/confirmar/confirmar-dialogo.tsx`: `ConfirmarDialogo` (sobre o
  `MesaDialogo`), `ConfirmarConteudo` (o miolo comum), `ConfirmarPagina` (a página reserva, também
  montada pela prova), `ConfirmarLink` e o gancho `useConfirmarQueEVoce()` →
  `{pedir({tipo, crianca?}, onConfirmado?), dialogo}`. `FAMILIA_ROUTES.confirmar` é o endereço.
- **Como se usa:** quem recebe `PARENT_REAUTH_REQUIRED` mostra o aviso com `ConfirmarLink` (um
  `<a href>` para a página reserva com `?next=` e `?acao=`; o clique comum faz `preventDefault` e
  abre o diálogo; Ctrl/Cmd-clique abre a página em outra aba) e põe `{confirmar.dialogo}` em
  qualquer lugar da árvore. O `GuardianFeedback` deste app (`responsaveis/guardian-ui.tsx`) faz isso
  com `onConfirmar`; sem ela, cai no aviso compartilhado do member-shell (que não mudou). Os toasts
  (crédito do curso, extras, ligar a fala, salvar o perfil) chamam `pedir` na ação do toast.
- **O nome da criança vai só no diálogo**, nunca no endereço: a página reserva diz a ação sem a
  criança (ou a frase geral). Frase sem artigo ("ao perfil de Theo"): o nome não diz o gênero.
- **Depois de confirmar:** o diálogo fecha, o foco volta ao botão que pediu (se ele saiu da tela,
  ao primeiro alvo do pedaço que ficou), aparece "Pronto, pode continuar." e roda `onConfirmado`.
  Repetem sozinhas, pela MESMA chave: a exclusão do perfil e a desistência (mesmo `operationId`), a
  declaração de idade (mesmo `requestId`) e as releituras (autorizações, recuperação e vagas da
  nova criança, cotação da criança extra). O resto só limpa o aviso e devolve o botão.
- **Armadilhas:** o diálogo vai por portal no `<body>` (quem chama pode estar dentro de um `<form>`
  ou de outro diálogo; formulário dentro de formulário quebra). Constante usada pela página do
  servidor mora em `lib/confirmar.ts`, não no módulo cliente. Nos testes de componente, o
  `sessionFetch` precisa da `<meta name="sz-session">` e do `happyDOM.setURL` numa origem do app,
  senão o pedido nem sai (aparece `NETWORK_ERROR`); senha errada responde 400 (o 401 é sessão).
- **Provas:** `tests/confirmar.test.ts` (regras e endereços), `tests/confirmar-dialogo.test.tsx`
  (abre, "Agora não" não chama nada, senha e código com fetch falso, foco), os testes de quem chama
  (`study-device-manager`, `parent-age-regularization`, `child-consents`, `compras-familia`) e as
  cenas `CENAS_CONFIRMAR` de `tests/fixtures/mesa-confirmar-cena.tsx` (o diálogo aberto sobre
  Adultos da casa, com fetch falso, e a página reserva) para a prova das telas de entrada; fotos a
  1440 e 390 px em `.cache/familia-mesa/entrada/confirmar-*.png`, ao lado de
  `prancha-Confirmar.png`.

## Mesa da família, lote 6: Conta, Compras, Assinar e Pacote (16/12/2026)

Pranchas `Conta`, `Compras`, `Assinar` e `Pacote`. ⚠️ O que as seções antigas dizem de Meu perfil
(`perfil/page.tsx`, a seção do avatar `avatar-section.tsx`, que saiu), da Compras como lista de
assinaturas com "Alterar cartão"/"Cancelar assinatura", do `/conta/assinar` dentro da moldura (com o
`select` das extras) e do `/pacote` "Comprar este curso" é HISTÓRICO.

- **Conta** (`/conta`): `server/conta.ts` (`readConta`, tudo em paralelo, cada parte em melhor
  esforço) → `lib/conta.ts` (`ContaDados`, `PARTES_DA_CONTA` na ordem da prancha, `partesDaConta`,
  `linhaDaPessoa`, `voceNoSistemaZero`) → `components/familia/account/conta-view.tsx`
  (`ContaView`; a página só monta). O cartão marinho com o apelido e "Tenho um código" (`/bilhete`,
  só a conta própria); o menu (`profile-nav.tsx`, `Partes da conta`); "Como prefiro usar" primeiro
  (a prévia de 17/19 px); a cor (`PalettePicker` vestido pelos filhos, sem mexer no componente);
  Dados pessoais; "Você no Sistema Zero" (as respostas das boas-vindas na ordem marcada; a leitura
  que falhou diz "Não deu para ler agora", nunca "sem resposta"); Indicações (`#indicacoes`; o
  `#embaixador` antigo continua como âncora); e "Na comunidade", "Créditos e voz" e "Senha" como
  gavetas (`conta-gaveta.tsx`, `<details>`).
- **Compras** (`/conta/compras`, `components/familia/account/compras/compras-view.tsx`, a página
  inteira, migalha e título incluídos; a página do servidor só lê as crianças, o teto do plano, quem
  paga e a escola). Regras puras em `lib/compras.ts`. A assinatura em destaque
  (`SubscriptionsSection`, `purchases-client.tsx`) lê também `GET /api/payments/my/family-subscriptions`
  (rotas do lote 6 do payments, ver o CLAUDE.md de lá): QUALQUER adulto atual vê, pausa e cancela a
  renovação pela rota da família (`rotaDaAssinatura`); trocar o cartão só quem paga
  (`canManageCard`). Sem família que veja a cobrança (`FAMILY_BILLING_SCOPE_REQUIRED`,
  `OWN_ACCOUNT_REQUIRED`, 404), as assinaturas da própria conta, como antes. `PARENT_REAUTH_REQUIRED`
  vira o aviso com "Confirmar que sou eu" (`CONFIRMAR_PARA_COMPRAS`; HISTÓRICO desde o lote 7:
  "Confirmar que é você" abre o diálogo, seção do alto). "De onde vem a vaga"
  (`origem-das-vagas.tsx`: diretório das famílias + `/vagas?profileId=`, `ORIGEM_DA_VAGA`; "Desde" é
  o `startsAt`, opcional), as crianças extras com "Incluir uma criança extra"
  (`incluir-crianca-extra.tsx`, sobre as rotas `extras/cotacao|pedido` e o `OrderProgress
  kind="extra"`; só com a assinatura da família ativa e paga por esta conta), o crédito de curso, as
  bolsas (`FamilyScholarships embutido`) com as compras pendentes, e o histórico
  (`PurchasesClient familia`: `scope=family`, "Quem pagou", filtros Tudo/Assinatura/Cursos/
  Bibliotecas, um `kind` por pedido porque o Payments filtra um tipo só). A compra do outro adulto
  vem com `isMine: false` na visão mínima (`FamilyPaymentSummaryView`): sem "Ver detalhes"
  (`compraTemDetalhe`, o detalhe é 404) e com o nome do tipo no lugar da descrição
  (`descricaoDaCompra`, `lib/compras.ts`).
- **Assinar** (`/conta/assinar`): mora no grupo **`(checkout)`** (`app/(checkout)/layout.tsx`, a
  mesma guarda do `(app)`, sem a moldura) com `AssinarMoldura` (logo e "Voltar"). A volta
  é `voltaDoAssinar` (`lib/assinar.ts`): `?de=` interno, senão o Referer da mesma origem, senão a
  Compras; nunca `//`, `\`, `/api`, `/login` ou o próprio assinar. Quem manda para cá usa
  `assinarHref(de)` (`familia-routes.ts`). A tela tem duas colunas com os passos numerados e o resumo
  fixo; as extras são "Menos uma"/"Mais uma"; o crédito do curso já vem aplicado, com "Não usar o
  crédito agora".
- **Pacote** (`/pacote`, `package-lock-view.tsx`): a capa do curso (aulas e quem apresenta, quando
  há), o quadro do Core (`FAMILY_PACKAGE_BOARD_TEXT`: os itens vêm de `itensDoPacote`, nunca de
  `inclui`, que é do funil e diz "pais"; a anual por mês), "Criança extra: R$ 49,90 por mês" e, com
  a oferta do curso, "Prefere só este curso?" com o preço e o prazo da oferta
  (`precoDoCursoSozinho`). No cadeado de curso, "para você e para Rafael" pelo nome do outro adulto
  (`otherAdultFirstName` sobre `shell.payments.listFamilySubscriptions`, em melhor esforço: método
  ausente, falha ou sozinho na família → "para o outro adulto da casa"; sem artigo, o gênero do
  nome não é dado). O menu acende Aprender em `/pacote` (`nav.ts`).
- **Armadilhas:** o `pageFile` de `tests/familia-routes.test.ts` procura em `(app)` e em
  `(checkout)`. Os preços do `money()` saem com espaço não separável (nos testes, `R\$\s97`). O
  `Input`/`Select` do `ui` tem 40 px aqui: nos campos do pagamento use `CAMPO` (`checkout.tsx`). O
  `Button` do `ui` (o do `SubscriptionCardUpdate` e do `CommercePurchaseButton`) só fica com a cara
  de contorno com utilitárias `!`. O cabeçalho do histórico é `aria-hidden` (não é tabela): na
  prova, procure o texto.
- **Provas:** `tests/conta-regras.test.ts`, `tests/compras-regras.test.ts`, `tests/assinar.test.ts`
  (regras), `tests/compras-familia.test.tsx` (assinatura da família, histórico e criança extra com
  fetch falso), `tests/package-lock*.test.tsx`, `tests/subscribe-client.test.tsx`,
  `tests/fixtures/subscribe-page-order.fixture.tsx` e `tests/mesa-conta-browser.mjs` (fixture
  `tests/fixtures/mesa-conta-browser.tsx`: Conta com e sem as leituras, Compras de quem paga, do
  outro adulto, com a criança extra e com falha parcial, Assinar e Pacote com e sem "Só este curso",
  a 1440 e 390 px, letra mínima, alvos de 44 px e sem rolagem lateral; `MESA_CONTA_SO=compras`
  passa só um grupo; fotos ao lado das pranchas em `.cache/familia-mesa/conta/`).

## Mesa da família, lote 6: Recados e Ajuda (16/12/2026)

Pranchas `Recados` e `Ajuda`. ⚠️ O que as seções antigas dizem de "Recados por contexto"
(`recados-client`/`recados-screen`, botões "Dúvida na aula"…), de `/minha-familia/recados`
(`ChildrenHelp`) e da Ajuda com a busca em `components/familia/ajuda-busca.tsx` é HISTÓRICO.

- **Endereços:** `/minha-familia/recados` responde 308 para `/recados` (`FAMILIA_REDIRECTS`; a
  página antiga saiu). `RECADOS_DAS_CRIANCAS_HREF` (`parent-routes.ts`), o `next` do login
  (`lib/login-next.ts`) e a entrega do Kids (`community-kids/src/lib/familia-handoff.ts`) apontam
  para `/recados`, mantendo `?child=`. A conversa da criança é
  `/recados/crianca/<childId>/<conversaId>` (`recadoDaCriancaHref`), só para ler; a do adulto segue
  `/recados/<threadId>`.
- **Onde mora (Recados):** `server/recados.ts` (`readRecados`: diretório, conversas do adulto, as
  de cada criança com `communicate` e os pedidos guardados, em paralelo, pelas rotas do
  `guardianHelp` chamadas em processo com `lerRota`; `readConversaDaCrianca`; `recadosMais`, a rota
  `GET /api/familia/recados?cursor=`) → `lib/recados.ts` (tipos, cursor composto, filtros, datas,
  frases) → `components/familia/recados/` (`recados-view.tsx`, `conversa-da-crianca.tsx`,
  `acoes.ts`). A lista mora em `recados/layout.tsx` (persiste entre as conversas; a página de cada
  conversa é o `children`). `router.refresh()` relê o layout; filtros e itens já carregados ficam.
- **Conversa aberta em `/recados`:** no computador, a direita já mostra a conversa do adulto mais
  recente (a primeira dele na lista, pelo filtro de agora; sem nenhuma, o vazio de `page.tsx`), com
  a linha em destaque (`xl:`; em 1024 px, com o menu do lado, a conversa abre inteira). É o `RecadoThreadClient` (`components/familia/recados/`) com `previa`:
  aparecer NÃO marca como lida (o "1 novo" fica); qualquer gesto dentro dela (clique, foco, resposta)
  marca e avisa a lista (`onLida`). Em `/recados/<id>` marca ao abrir, como sempre. No celular,
  `/recados` é só a lista. O botão de voz diz "Falar em vez de escrever" (`label` do
  `VoiceInputButton`).
- **Cursor composto:** `?cursor=` = base64url de `{adulto?: string|null, criancas?: {<uuid>:
  página}, pedidos?: uuid[]}` (zod estrito, até 20 crianças); resposta `{itens, seguinte, falhas}`,
  `private, no-store`, 400 no cursor torto, 401 sem sessão. ⚠️ A lista para na FRONTEIRA
  (`recadosVisiveis`): o mais antigo já lido entre as fontes que ainda têm página; o que está abaixo
  espera o "Carregar mais", senão um recado velho de uma criança passaria à frente de um recente
  do adulto. Cada fonte falha sozinha ("Tentar de novo" relê só ela). "N novos" conta só o adulto.
  Filtros "De quem" e "Assunto" (6 chips) no navegador, espelhados no endereço por
  `history.replaceState`. Os recados da escola NÃO entram.
- **Cancelar:** o pedido guardado vai com `{expectedVersion}`
  (`/api/familia/children/<id>/pedidos-de-ajuda/<pedido>/cancelar`); o já entregue, só com
  `withdrawable`, com `{expected: {lastMessageSequence, workflowStatus}}`
  (`/api/familia/children/<id>/recados/<threadId>/cancelar`). O 409 relê a fonte e avisa que o pedido
  mudou. A conversa do adulto mostra "Curso · aula N", "Abrir a aula N", "Só você e a equipe veem
  esta conversa." e o `VoiceInputButton`.
- **Onde mora (Ajuda):** `server/ajuda.ts` (`readAjuda`: coleções e tutoriais, chamados
  `/helpdesk/portal/tickets`, autorizações e última visita da equipe por criança, em paralelo) →
  `lib/ajuda.ts` (cores das coleções pelas cores das ferramentas de `lib/criar.ts` e das partes,
  estado do suporte `ligado|desligado|sem-permissao|falhou`, `abertoDoEndereco`) →
  `components/familia/ajuda/` (`ajuda-view.tsx`, `ajuda-busca.tsx` com o `searchHelpTutorials`
  e a contagem dentro da caixa; sem JS o formulário vai a `/como-fazer`; `falar-com-a-equipe.tsx`).
- **Falar com a equipe:** três cartões das filas (`initialQueue` do portal), "Pedido sobre os seus
  dados" e a tabela "Seus chamados" (Assunto, Tipo, Situação; no celular o Tipo vai para baixo do
  assunto). O portal abre no lugar com `initialTicketId`/`onClose` (props opcionais novas do
  `CustomerHelpdeskPortal`); sem JS, `/ajuda?fila=<fila>|canal=privacidade|chamado=<uuid>#falar`.
- **Armadilhas:** a lista leva o `next/navigation` pelos ganchos; nos testes de componente o
  registro de módulos do Bun é um só, então os arquivos que montam `RecadosView`/`ConversaDaCrianca`
  também trocam o `next/navigation` (os contextos do Next sozinhos falham na suíte inteira). O
  consentimento da fixture da Ajuda vem de `autorizacoesDoTheo()` (o schema estrito recusa item
  feito à mão e a criança aparece como "falhou").
- **Provas:** `tests/recados.test.ts` e `tests/ajuda.test.ts` (regras),
  `tests/recados-context-filter.test.tsx` (lista e filtros), `tests/support-routing.test.tsx`
  (cancelar e a conversa da criança), `tests/recados-server.test.ts` e `tests/ajuda-server.test.ts`
  (leituras em processo próprio), `tests/help-routing-browser.mjs` (nome mantido, roda no CI),
  `tests/mesa-recados-browser.mjs` e `tests/mesa-ajuda-browser.mjs` (fixtures
  `tests/fixtures/mesa-{recados,ajuda}-browser.tsx`, dados em `fixtures/{recados,ajuda}-exemplo.ts`,
  medidas comuns em `fixtures/mesa-lote6-medidas.mjs`; fotos a 1440 e 390 px ao lado das pranchas
  em `.cache/familia-mesa/{recados,ajuda}/`).

## Criações na página da criança (16/12/2026)

Decisão da dona: baixar, trazer arquivo e o tamanho da folha saem da tela da criança e vêm para a
aba **Criações** (`ChildTab` `criacoes`, rótulo "Criações", depois da Semana; ladrilho "Desenhos e
modelos 3D"). A regra de 15/12 vale só para o Mural.
- **Quem vê:** a aba com `read_progress`; "Trazer arquivo para a criança" e "Tamanho da folha nova"
  com `manage_consents` (quem só acompanha lê a frase de quem decide).
- **Leitura:** `server/crianca.ts` (`lerCriacoes`): a lista de cada ferramenta, os envios e as
  chaves (a folha por `parentPintaPaperSize`; Members antigo = média), cada uma um `Read<T>`.
- **Tela:** `components/familia/crianca/criacoes.tsx` (`CriacoesAba`). Pinta: "Baixar imagem" (o
  `.pinta.json` baixado vira PNG no navegador pelo `convertTeamPintaArt` do member-shell, o mesmo
  `exportLoadedAssetForStudio` do "Trazer da equipe") e "Baixar arquivo". Molda: "Baixar modelo 3D"
  (`convertTeamMoldaArt`, com o armazenamento temporário `responsavel-<perfil>-equipe`) e "Baixar
  arquivo". Envio por ferramenta (campo de arquivo com o `accept` da ferramenta), lista do que
  espera com "Cancelar", e a `Escolha` (`@sistemazero/ui/band-controls`) da folha, gravada pelo
  `PUT /api/familia/children/:id/controls`. Regras em `lib/criacoes.ts`.
- **BFF:** `app/api/familia/children/[id]/creations/[tool]/` (GET), `.../[creationId]/download`,
  `.../drops` (GET, POST) e `.../drops/[dropId]` (DELETE), atalhos de `parentCreations`
  (`server/guardian-management.ts`). ⚠️ `.../drops` fica FORA do matcher do `proxy.ts`: o proxy só
  bufferiza 10 MB e o arquivo vai até 64 MB; a rota confere a sessão e a origem.
- **Jogos do Estúdio (18/12/2026, galeria do Estúdio da Faísca, lote 2):** na mesma aba,
  `crianca/jogos-do-estudio.tsx` (`JogosDoEstudio`): os jogos vivos com "Nome novo esperando: …",
  "Mudar o nome" e "Manter o nome de agora" (o nome vale na próxima vez que a criança abrir o
  Estúdio), e "Jogos tirados" (só com algum) com "Tirado em … Pode voltar até …" e "Trazer de
  volta". Os botões só com `manage_consents`. Leitura em `lerCriacoes` (`estudio`, pelo
  `parentStudioGames` em processo); ações por `acaoDoJogo` (`lib/criacoes.ts`) nas rotas
  `api/familia/children/[id]/studio-games[/[gameId]/restore|name]`. Baixar e trazer um jogo do
  Estúdio ainda não existem (o jogo é guardado em partes, às vezes selado).
- Testes: `tests/criacoes-regras.test.ts`, o bloco "a aba Criações" de
  `tests/crianca-pagina.test.tsx` e o caso Criações de `tests/fixtures/crianca-server.fixture.ts`.

## Mesa da família, lote 5: Comunidade, Conversa e Mural (16/12/2026)

Pranchas `Comunidade`, `Conversa` e `Mural`. ⚠️ O que as seções antigas dizem do fórum adulto como
`SpaceViewClient` com `embedded` (seção "Comunidade = o fórum dos adultos"), da conversa ao lado da
lista, do `CommunityAgreements` embaixo dos canais e do recado do cadeado do Mural da família
(`familyShowcaseLockNote`) é HISTÓRICO.

- **Endereços** (`lib/familia-routes.ts`): `/comunidade` (lista), `/comunidade/conversas/<id>`
  (`conversaHref`, a conversa tem página própria), `/comunidade/mural` (`?aba=familia`,
  `?pessoa=adult:<id>|child:<id>`, `?ordem=plays`, `?desafio=1`), `FAMILIA_ROUTES.temaDoMes`
  (`/comunidade/tema-do-mes`; `/desafios` responde 308) e `.ranking`. O menu acende Comunidade em
  `/comunidade/*`, `/desafios`, `/ranking` e `/criador`.
- **Topo comum:** `components/familia/comunidade-tabs.tsx`: `CabecalhoComunidade({atual, kicker,
  title, lead, actions, icon})` monta o `PageBand tone="comunidade"` com `ComunidadeTabs` DENTRO da
  caixa (Conversas, Mural, Tema do mês e, à direita, "Ranking, se quiser participar").
  `BOTAO_DA_PARTE` é o botão verde da parte; mora aqui (arquivo sem `'use client'`) porque
  constante exportada de módulo cliente vira referência no servidor.
- **Onde mora:** `server/comunidade.ts` (`readConversas`, `readConversa`, `readMuralDaFamilia`:
  chamam os route handlers do member-shell EM PROCESSO, `shell.routes.hub*.GET` com os cabeçalhos
  de `homeRequest`, então a redação e o apelido são os do BFF; tudo em paralelo, cada parte um
  `Read<T>`) → regras puras e tipos em `lib/comunidade.ts` (filtros, novidades, `quandoFoi`,
  reações curadas, respostas) e `lib/family-showcase.ts` (legenda, pessoas do filtro, `capaDoJogo`)
  → telas em `components/familia/community/`: `conversas.tsx`, `conversa.tsx`, `combinados.tsx`,
  `mais-acoes.tsx`, `mural-familia.tsx`, `mural-telas.tsx` e `read-only-note.tsx`.
- **Lista:** canais com o número de novas (`unreadCount`, "99+"; Hub antigo = o ponto), filtros
  Recentes, Sem resposta (`semResposta=1`) e Minhas (`mine=1`) como LINKS (leitura no servidor);
  "Carregar mais conversas", "Nova conversa" (`?nova=1`, POST `{title, body, attachmentIds: []}`)
  e o `POST /seen` ficam no navegador. Três colunas a partir de 1360 px (`min-[85rem]`), duas do
  `lg`. Combinados com o TEXTO OFICIAL (`COMMUNITY_AGREEMENT`; trocar pelas frases da prancha
  mudaria o hash e todo mundo teria de aceitar de novo) e o aceite de sempre (marcar e confirmar).
- **Conversa:** sem `PageBand` (migalha "Comunidade › canal"), a faixa "Para participar, aceite os
  combinados" (`FaixaDosCombinados`), reações curadas (`tambem-passo`, `ajudou`, `obrigado`; nas
  respostas só "Ajudou"), respostas planas com "Em resposta a X" (o Hub não aninha), "Mais antigas"
  (`after`) e "Mais recentes" (`order=desc&before`), sempre com `apagadas=1`: a apagada só aparece
  ("Resposta apagada") quando outra visível responde a ela. Apagar pede confirmação (`MesaDialogo`);
  denunciar segue pelo `window.prompt` de antes. Canal fora da lista ou `isShowcase` = 404.
- **Mural:** `CabecalhoDoMural`, "De adultos" (`MuralDosAdultos`: Novidades, Mais jogados, "Tema:
  …" e a grade do `SpaceViewClient`) e "Da minha família" (`MuralDaCasa`: filtro por pessoa no
  navegador, cartões com "Jogar no Kids"/"Jogar"/"Fazer a minha versão" pelo hook
  `useFazerMinhaVersao` de `showcase-card.tsx`, `AvisoDoMural` com os pedidos esperando e
  `JogosDosAdultos`, 4 do Mural adulto). Página parcial vazia com continuação não diz "Ainda não
  há jogos" (`temMais`). O `SpaceViewClient` perdeu o `embedded`: serve ao Mural e aos outros
  espaços (`/comunidade/[slug]`).
- **Armadilhas:** `sr-only` dentro de faixa com `overflow-x:auto` (canais e abas no celular) só
  fica preso com um ancestral `relative` DENTRO da faixa (sem ele, 731 px de rolagem lateral a
  390 px). O nome acessível de link com texto + `sr-only` sai com espaço ("Jogar no Kids : …"):
  na prova, case por regex. `sz-btn-sm` e `sz-iconbtn size-[2.4rem]` ficam abaixo de 44 px.
- ⚠️ **Pendente no Hub:** busca e "seguir" no canal; "Editar" o próprio jogo do Mural ficou fora.
- **Provas:** `tests/comunidade.test.ts` (regras), `tests/mural-visitor.test.tsx`,
  `tests/family-showcase*.test.ts(x)`, `tests/community-browser.mjs` (um espaço genérico e o Mural
  fechado), `tests/family-showcase-browser.mjs` e `tests/mesa-comunidade-browser.mjs` (fixture
  `tests/fixtures/mesa-comunidade-browser.tsx`: lista, vazia, visitante, fechada e com falha,
  conversa nova, conversa e as interações, Mural de adultos, da família, fechado e com falha, a
  1440 e 390 px, letra mínima, alvos de 44 px, sem rolagem lateral; fotos ao lado das pranchas em
  `.cache/familia-mesa/comunidade/`).

## Mesa da família, lote 5: Criar e Tema do mês (16/12/2026)

Pranchas `Criar` e `TemaDoMes`; divergências em `docs/implantacao/familia-mesa/README.md`. ⚠️ O
que as seções antigas dizem da página `/criar` (as quatro capas, `LOCK_REASON`, "Tudo segue para o
Estúdio") e de `/desafios` é HISTÓRICO.

- **Onde mora:** `server/criar.ts` (`readCriar` e `readTemaDoMes`: tudo em paralelo, cada parte um
  `Read<T>`) → regras puras e tipos em `lib/criar.ts` e `lib/tema-do-mes.ts` → telas
  `components/familia/criar/` (`criar-view.tsx`, `ferramentas.tsx`, `recentes.tsx`,
  `meus-experimentos.tsx`, `mural-da-familia.tsx`) e
  `components/familia/comunidade/tema-do-mes/tema-do-mes-view.tsx`. As páginas só montam.
- **Cartão de ferramenta (17/12/2026, ajuste da dona):** ícone, nome e descrição em cima; no pé
  (`mt-auto`), o cadeado e o "Último: …" acima da etiqueta da contagem, e a etiqueta e "Abrir o …"
  embaixo, alinhados nos quatro cartões.
- **Criar:** a contagem de cada ferramenta vem de `listCreationsReadonly` (Pinta, Molda, Estúdio:
  a primeira página de 24, sem as lápides; `nextCursor` vira "mais de N") e de
  `listPensaProjectsReadonly` (só os planos ativos; abre em `/pensa?plano=<id>`). "N publicados"
  vem de `myShowcaseStatsReadonly` e some sem a leitura. O acesso é o `toolLockReason` de sempre
  (o cadeado com `MOTIVO_DO_CADEADO`); "Nova criação" é a primeira ferramenta aberta. Recentes:
  Nome, Ferramenta, Mudou em e "Abrir" (sem Situação nem menu de ações, decisão da dona), filtros
  no navegador sobre o que o servidor juntou (`juntarRecentes`, até 6 por ferramenta). "Meus
  experimentos" chama a rota de cada criança (`guardianLibraries.demoList` e `catalogue`) AQUI
  MESMO com `lerRota`, a sessão do documento de `homeRequest` e o `x-sz-viewer` da conta: some sem
  criança, falha quando nenhuma criança respondeu. O Mural da família (4 cartões) só na sessão
  regular do adulto (`familyShowcaseReadonly`), com o selo da criança na cor da faixa (`ChildTone`).
- **Tema do mês** (`/comunidade/tema-do-mes`, `FAMILIA_ROUTES.temaDoMes`; `/desafios` responde
  308): o topo é o `CabecalhoComunidade atual="tema"`. `getChallengeReadonly` (sem ele, a página
  inteira diz "Não deu para ler agora"), `checkChallengeAccessReadonly` (fechado só com a leitura
  dizendo que falta `adult-clube-dos-criadores`; sem a leitura, não fecha) e a prateleira pelo
  canal `parede` do Mural adulto com `challenge` (3 jogos, autor pela régua do `hub-redact`, total
  pelo `challengeTotal`). "Ver todos" = `/comunidade/mural?desafio=1` (`MURAL_DO_TEMA_HREF`). O
  ranking é o `SairDoRanking variante="linha"` (compartilhado com Seu percurso).
- **Armadilhas:** o passo 2 tem que ser verdadeiro: a opção do tema só aparece no Compartilhar
  durante o mês, e atualizar um jogo publicado não muda o mês dele (nada de "vale para os que você
  já tem"; `tests/criar-regras.test.ts` reprova). `rounded-lg` aqui é o `--radius` do tema
  (1,25rem): o quadrado do número dos passos usa `rounded-[10px]`. As cores das ferramentas são
  literais em `FERRAMENTAS` (`lib/criar.ts`, vindas da prancha, como antes na página), aplicadas
  por `style`. No Playwright, `getByRole('heading', { name })` casa por trecho: "Prateleira do tema"
  também acha o passo 3 sem `exact: true`.
- **Provas:** `tests/criar-regras.test.ts` (regras), `tests/criar-pagina.test.tsx` (componentes),
  `tests/criar-server.test.ts` (as leituras em processo próprio,
  `fixtures/criar-server.fixture.ts`) e `tests/mesa-criar-browser.mjs` (fixture
  `tests/fixtures/mesa-criar-browser.tsx`: Criar e Tema do mês com as variações vazia, com falha e
  fechada a 1440 e 390 px, letra mínima, alvos de 44 px e sem rolagem lateral; fotos ao lado das
  pranchas em `.cache/familia-mesa/criar/`).

## Mesa da família, lote 4: Bibliotecas, Oficinas, Certificados e Seu percurso (16/12/2026)

Pranchas `Bibliotecas`, `Oficinas`, `Certificados` e `Percurso`; divergências em
`docs/implantacao/familia-mesa/README.md`. ⚠️ O que as seções antigas dizem de `/oficinas`,
`/progresso` (`progress-client.tsx`) e da lista de cartões das bibliotecas é HISTÓRICO.

- **Endereços:** as quatro moram em Aprender (`/aprender/bibliotecas|oficinas|certificados|percurso`,
  `FAMILIA_ROUTES`); `/oficinas` e `/progresso` respondem 308. A sala segue em
  `/oficinas/aulas/:id`, aberta por `<a>` (câmera e microfone). Topo comum:
  `components/familia/aprender/cabecalho-aprender.tsx` (`PageBand tone="aprender"` + `LearnTabs`).
  `PageTabs` (`page-tabs.tsx`) agora usa `sz-abas`/`sz-aba`: o `--menu-ativo` virou o branco da
  pílula do trilho e a aba atual sumia.
- **Onde mora:** `server/percurso.ts` (`readPercurso`, `readCertificados`, `readOficinas`: tudo em
  paralelo, cada parte um `Read<T>`, rotas chamadas em processo como no Início) → regras puras em
  `lib/aprender-{datas,oficinas,percurso,certificados,bibliotecas}.ts` → componentes
  `components/familia/aprender/{oficinas,certificados,percurso}.tsx`. A prévia da equipe do
  percurso continua o `CourseCollectionPreview` (só `listMyCourses`).
- **Bibliotecas** (`learn/libraries/libraries-client.tsx`): chips "Olhando para" na cor da faixa
  (a página lê `getChildBandsReadonly` e passa `bands`, que também dispensa a leitura do resumo),
  ladrilhos com "Incluído na sua assinatura" (`access`), a primeira biblioteca já aberta,
  tabela (nível, idade sugerida e "Para <nome>": as colunas somem sem `suggestedAges` ou
  `learnerProgress`), a ficha ao lado do `lg` (a primeira atividade já aberta; no celular, abaixo da
  tabela) com o guia (`GuidePanel semResumo`), e "Meus experimentos" em linhas.
- **Oficinas:** `SALA_ABRE_MINUTOS_ANTES` (15) é conferido contra o `LIVE_LOBBY_EARLY_MS` do members
  (`tests/workshop-agenda.test.tsx`). "encontro N de M" e "Você esteve" só com o dado do members
  (`null` não diz nada). Sem botão de compra; as oficinas das crianças vão a Fazer junto.
- **Seu percurso:** a semana de `streak.weekDays` (com a pausa), cursos, "Onde parei"
  (`GET /api/members/courses/next-steps`; a ideia para casa por
  `PATCH .../next-step/idea {done}`, 404 `COURSE_IDEA_NOT_FOUND` tira a linha), conquistas de
  `lib/adult-badges.ts` e o ranking (`sair-do-ranking.tsx`, desligado para quem nunca escolheu,
  `leagueVisibility`). `components/community/missions.tsx` (`AdultMissions`) ficou sem uso.
- **Provas:** `tests/workshop-agenda.test.tsx`, `tests/adult-percurso.test.tsx`,
  `tests/certificados-mesa.test.tsx`, `tests/activity-libraries.test.tsx` e
  `tests/mesa-aprender-browser.mjs` (fixture `tests/fixtures/mesa-aprender-browser.tsx`: as quatro
  telas e as variações vazia e com falha a 1440 e 390 px, letra mínima, alvos de 44 px, cinco abas;
  fotos ao lado das pranchas em `.cache/familia-mesa/aprender/`).

## Mesa da família, lote 4: Aprender, Trilha, Curso e Aula (16/12/2026)

Pranchas `Aprender`, `Trilha`, `Curso` e `Aula`. ⚠️ As seções antigas sobre as prateleiras e as
abas `?aba=` do Aprender, a `EditorialTrackPage`, o `ProximoPasso` e a lista de aulas da aula
(`LessonOutlineContent`, `EdgePanelHandle`) são HISTÓRICO.

- **Onde mora:** a leitura no servidor, em três arquivos para o Aprender não carregar o
  `course-reads`: `server/aprender.ts` (`readAprender`, `readTrilha`), `server/aprender-curso.ts`
  (`readCurso`, `readAnotacoesDaAula`) e `server/aprender-leituras.ts` (`ler`, `readNextSteps`).
  Tudo em paralelo, e cada parte é um `Read<T>`. As regras puras e os tipos ficam em
  `lib/aprender-cursos.ts`. As telas: `learn/learn-catalog.tsx` (`LearnCatalog({data})`),
  `learn/band-track-page.tsx` (`BandTrackPage`, `TrilhaQueFalhou`) e
  `components/familia/aprender/cursos/` (`aprender-blocos.tsx`, `curso-view.tsx` e `aula.tsx`).
  A busca do Aprender entra no `PageBand` pela prop nova `below`, dentro da caixa tingida.
- **"Cursos para você" (17/12/2026, pedido da dona):** a capa ocupa o cartão inteiro
  (`CapasDoAprender`): "N aulas" numa pílula no canto, o marcador num círculo claro por cima
  (`SaveCourseButton variant="capa"`, irmão do link: botão dentro de link não vale), o título e
  "com <quem apresenta>" sobre o escuro de baixo (o degradê só com a imagem; sem ela, o `::before`
  do Tailwind sem `absolute` vira item do flex e empurra a pílula). 7:6 no computador, 16:10 no
  celular. "Na sua lista" saiu da linha: o marcador cheio diz. O desenho mora na `CapaCheia`
  (`components/familia/capa-cheia.tsx`), que as capas do Início também usam.
- **Curso:** a dúvida vai por `POST .../course-help` (`{body, requestId}`; o mesmo `requestId` até
  dar certo) e termina em "Ver em Recados". A avaliação usa `CourseRatingFlow trigger="quiet"`.
  "Na minha lista" some quando a lista falhou.
- **Aula:** a barra marinho (`BarraDaAula`), os gomos das partes, a transcrição (`GET
  .../transcripts`, só quando a pessoa abre; `?parents=1` no curso para responsáveis), as duas
  anotações (`AnotacaoDaAula` em `learn/proximo-passo.tsx`: `PUT .../next-step` com `kind: 'ideia'`
  só na ideia; "Salvar e sair" volta ao curso) e o painel `#kids-lesson-outline`, aberto no `lg`.
  O painel fica com esse id porque o tema da aula reserva o espaço dele (`padding-right` do
  `.kids-aula`) e afasta a navegação fixa. ⚠️ A aula usa o tema do Kids (`globals.generated.css`,
  com raiz de 16 px): as peças do Família (`sz-card`, `sz-btn*`, `sz-tag` e as cores da mesa) só
  valem dentro de `.sz-community-chrome`, e cada peça nossa da aula leva essa classe. A medida
  arbitrária em `rem` não cresce com ela, então a letra de 15 px é `text-[0.9375rem]`.
- **Provas:** `tests/aprender-cursos.test.ts` (regras), `tests/learn-browser.mjs` (Minha lista e
  filtros) e `tests/mesa-cursos-browser.mjs`. Esta última tem a fixture
  `tests/fixtures/mesa-cursos-browser.tsx` e os dados em `fixtures/aprender-cursos-exemplo.ts`.
  Passa oito telas a 1440 e a 390 px e fotografa cada uma ao lado das pranchas, em
  `.cache/familia-mesa/cursos/`. A prova monta o CSS de produção: o harness aceita a opção
  `css: 'generated'`, sem a qual a aula fica sem o tema. A `virada-v6-aula-browser.mjs` também
  passou a usar essa opção.
- Atalhos (`api/members/courses/[slug]/lessons/[lessonId]/transcripts` e `.../course-help`):
  formato e regras no CLAUDE.md do member-shell e do members.

## Mesa da família, lote 3: Minha família (16/12/2026)

Pranchas `Familia`, `FamiliaCelular`, `Responsaveis`, `NovaCrianca` e `FazerJunto`; registro e
divergências em `docs/implantacao/familia-mesa/README.md`. A página da criança (`crianca/[id]`) é
de outra frente do mesmo lote. ⚠️ O que as seções antigas dizem de `PARENT_SECTIONS`, das pílulas
da casca, de `/minha-familia/duplas`, `/oficinas` e `/nova-crianca` é HISTÓRICO.

- **Endereços:** a casca (`_components/parent-shell.tsx`) perdeu as pílulas e `PARENT_SECTIONS`
  saiu. `NEW_CHILD_HREF` = `/minha-familia/criancas/nova`, `FAZER_JUNTO_HREF`
  (`FAMILIA_ROUTES.fazerJunto`), `RESPONSAVEIS_HREF`, `RECADOS_DAS_CRIANCAS_HREF` (desde o
  lote 6, `/recados`, num link discreto no pé da visão geral). 308 em `FAMILIA_REDIRECTS`:
  `/minha-familia/nova-crianca` → `criancas/nova`; `duplas` e `oficinas` → `fazer-junto`.
- **Visão geral** (`/minha-familia` e `/minha-familia/criancas`, a mesma tela; `?child=` vai aos
  Limites da criança): `server/minha-familia.ts` (`readFamilyOverview`, tudo em paralelo, cada
  parte um `Read<T>`) → `lib/minha-familia.ts` (tipos e regras puras) → a página só monta
  `components/familia/minha-familia/visao-geral.tsx` (`VisaoGeralFamilia`). Peças: `cabecalho.tsx`
  (o `PageBand` da parte, com as pílulas das crianças no celular), "Precisa de você" (o mesmo
  componente do Início), cartões das crianças (frase da semana, etiquetas, quatro atalhos),
  "Adicionar uma criança" com o preço real (`PRECO_DA_CRIANCA_EXTRA`), Adultos da casa, Fazer junto,
  `tempo-livre.tsx` (Arquipélago, passo de 5 min) e as exclusões marcadas (`PendingRemovals`).
- **Adultos da casa** (`responsaveis`, `adultos-da-casa.tsx`): um cartão por adulto com a grade
  criança × permissão (salvar, encerrar com confirmação no próprio cartão), o convite ao lado e os
  convites esperando. O convite para mais de uma criança está isolado em `lib/convite-de-adulto.ts`
  (`comandoDoConvite`: `profileIds` com mais de uma criança, `replaces` só com uma; `emitirConvite`).
  `?perfil=` abre a página com aquela criança escolhida. Saíram `guardians-client.tsx` e
  `guardian-management-panel.tsx` (o `guardian-ui.tsx` e o aceite em `convite/` ficam).
- **Adicionar uma criança** (`criancas/nova`): três passos no mesmo `FamilyProfileCreationClient`
  (a criança, a vaga, a responsabilidade), com o trilho, o resumo do passo feito ("Mudar") e o
  "Depois disso". A lógica de criação, a repetição pela mesma chave e a recuperação não mudaram.
  `MolduraDaNovaCrianca` e `CartaoDaNovaCrianca` servem também à recuperação.
- **Fazer junto** (`fazer-junto/page.tsx`, `fazer-junto.tsx`): oficinas ao vivo (o `LiveCatalog`
  do member-shell e as turmas do grupo), duplas (`duplas.tsx`, o antigo `duplas/pairs-client.tsx`)
  e sugestões de biblioteca por criança (`sugestoes.tsx`, com "Sugerida por …"). A vitrine de
  oficinas à venda (`WorkshopOffers`) não aparece aqui.
- **Armadilha:** `sz-btn-sm` tem 32 px e letra de 14,4 px; nas telas deste lote use
  `min-h-11 px-4 text-[0.85rem]` (a prova reprova alvo menor que 44 px).
- **Provas:** `tests/minha-familia.test.ts` (regras), `tests/minha-familia-visao.test.tsx`
  (componente), `tests/minha-familia-server.test.ts` (leitura em processo próprio) e
  `tests/mesa-familia-browser.mjs` (fixture `tests/fixtures/mesa-familia-browser.tsx`, CSS e fontes
  reais; as variações a 1440 e 390 px ao lado das pranchas em `.cache/familia-mesa/familia/`).

## Mesa da família, lote 3: a página da criança (16/12/2026)

Pranchas `CriancaSemana`, `CriancaLimites`, `CriancaAparelhos`, `CriancaAutorizacoes`,
`CriancaPerfil`, `EntregarAparelho`, `PedidoMural` e a parte da criança de `FamiliaCelular`;
divergências em `docs/implantacao/familia-mesa/README.md`. ⚠️ O que as seções antigas dizem das abas
Progresso, Escola, Aparelhos, Jogo e Acesso, de `child-client`/`guarded-child-client`, de
`SchoolProgressFilter` e dos cartões `guardian-*-card` é HISTÓRICO.

- **Onde mora:** `server/crianca.ts` (`readChildPage`: a guarda, o cabeçalho e SÓ a aba aberta, em
  paralelo, cada leitura um `Read<T>` pelas rotas BFF de sempre com `lerRota` e a sessão do
  documento de `homeRequest`) → `lib/crianca-data.ts` (tipos, `permissoesDaGuarda`,
  `abasPermitidas`, `juntarTextosEDesenhos`) → `crianca/[id]/page.tsx` (só monta) →
  `components/familia/crianca/` (`CriancaPaginaView` e uma peça por aba; `partes.tsx` com o
  "Não deu para ler agora"). Regras puras em `lib/crianca-tempo.ts`, `lib/crianca-faixa.ts` e
  `lib/crianca-autorizacoes.ts`. O diálogo da mesa é `components/familia/mesa-dialogo.tsx`. O que
  escreve (chaves, aparelhos, autorizações, cadastro, pedidos do Mural) continua no navegador.
- **Permissões (24/12/2026)** reúne autorizações e limites de quem tem
  `manage_consents`. Os links `?aba=limites` e `?aba=autorizacoes` continuam válidos.
  Quem só organiza aparelhos não vê as decisões. Ao concluir o cadastro, o atalho
  opcional `#voz-e-zappy` abre a escolha de ditado, conversa com IA e falas dos
  personagens. Ditado usa o termo do Auth. As duas chaves usam os controles do Members.
  O salvamento conjunto pode ter sucesso parcial. A tela confirma cada resposta e
  não repete um aceite já confirmado. A leitura em voz alta continua independente.
  O Mural mantém o aceite inicial e a moderação em todas as faixas infantis.
  Antes dos 13 anos, o responsável também decide por projeto na Semana.
- **Abas e endereços** (`parent-routes.ts`): `ChildTab` = `semana | limites | autorizacoes |
  perfil`, abas são links (`?aba=`). `childTabOf`/`childHref` traduzem os nomes antigos
  (`progresso` e `escola` → Semana; `aparelhos`, `jogo` e `acesso` → Limites). A escola é o filtro
  da Semana (`?onde=escola`, `childPlaceOf`); `?pedido=<uuid>` abre o pedido do Mural na Semana.
- **Quem vê o quê:** o perfil de antes tem tudo; na guarda nova, `read_progress` dá a Semana,
  `organize_activities` os aparelhos (Limites) e o cadastro, `manage_consents` as chaves, o
  Arquipélago, os pedidos do Mural e Autorizações; os outros adultos só para o principal. Aba fora
  do alcance cai na primeira permitida. Com matrícula, a Semana existe pela escola.
- **Armadilhas:** a tabela de aparelhos vira blocos pela largura do CARTÃO (`@container` e
  `@max-2xl:`), não da janela: na coluna de Limites o cartão é estreito mesmo a 1440 px. Link dentro
  de frase com alvo de 44 px usa `-my-3 inline-block py-3` (o `inline-flex min-h-11` estica a
  linha). O editor do cadastro embutido passa `embedded` até o `ProfileForm` (sem o cartão e sem o
  `<h1>` próprio: a página tem um só). `sz-tag`, `sz-kicker` e o título das colunas da `sz-tabela`
  são da moldura (abaixo de 15 px por desenho); o `sz-filtro` da página leva `text-[0.85rem]`.
- **Provas:** `tests/crianca-regras.test.ts` (regras puras e endereços), `tests/crianca-pagina.test.tsx`
  e `tests/crianca-pedido-mural.test.tsx` (componentes), `tests/crianca-server.test.ts` (a leitura
  em processo próprio, `fixtures/crianca-server.fixture.ts`) e `tests/mesa-crianca-browser.mjs`
  (fixture `tests/fixtures/mesa-crianca-browser.tsx`, dados em `fixtures/crianca-pagina.ts`: as
  quatro abas e os três diálogos a 1440 e 390 px, ao lado das pranchas em
  `.cache/familia-mesa/crianca/`).

## Mesa da família, lote 2: o Início (16/12/2026)

Pranchas `Inicio*` em `docs/propostas/familia-mesa-2026-12-15/telas/`; registro e divergências em
`docs/implantacao/familia-mesa/README.md`.

- **Onde mora:** `server/home.ts` (`readHome`, tudo lido em paralelo) → `lib/home-data.ts` (os
  tipos, `Read<T>`) → `app/(app)/page.tsx` (só escolhe a tela) → `components/familia/home/inicio.tsx`
  (`Inicio`, sem nada de servidor; a página e a prova montam o mesmo componente). As regras puras
  (`cursoEmAndamento`, `paraVoce`, `minhaLista`, `proximosDias`, `atividadesDaEscola`, `salvoEm`)
  ficam em `lib/inicio.ts`; as frases do topo em `lib/home-summary.ts`.
- **Como cada variação é escolhida:** prévia da equipe e falha da lista de cursos primeiro; criança
  só pela escola (tem perfil e nenhum curso) → `SchoolOnlyHome` (`school/school-only-home.tsx` e
  `school-family-home.tsx`); com criança e decisão esperando → "Precisa de você" + curso em coluna;
  com criança e nada esperando → curso largo + "Nos próximos dias" com a linha verde (o bloco
  "Precisa de você" não existe); uma criança só → jogo publicado ao lado da semana; sem curso em
  andamento → "Escolha o seu próximo curso" e "No Mural" no rodapé (o Mural só é lido nesse caso);
  sem perfil de criança → `SemCrianca` (o "Primeiro:" das boas-vindas, o jogo do Estúdio por
  `listCreationsReadonly`, "Por onde seguir", Minha lista, "No Mural" por `server/showcase.ts` e o
  cartão da vaga do plano). Abaixo de 768 px a mesma árvore reordena (`max-md:order-*`/`contents`):
  crianças num carrossel com "1 de 2" (`CriancasCarrossel` em `inicio-ilhas.tsx`) e "Para você" numa
  faixa que rola.
- **Falha de leitura nunca vira zero:** cada parte recebe `Read<T>`; `falhou` mostra "Não deu para
  ler agora" (ou some, quando a parte é só um convite); dado ausente tira a parte, nunca inventa
  (quem apresenta o curso, curso concluído e certificado, capa do jogo, "seu próximo passo").
- **Armadilhas:** link `inline-flex` com um `<span>` dentro come o espaço do começo do span (os dois
  viram itens flex): embrulhe o texto num `<span>`. `sr-only` (absoluto) dentro de um item de faixa
  com `overflow-x:auto` escapa e abre rolagem lateral se nenhum ancestral dentro da faixa for
  `relative`. Itens de grade com faixa que rola precisam de `min-w-0`.
- **Capas de curso (17/12/2026, pedido da dona):** "Para você", "Escolha o seu próximo curso" e
  "Minha lista" usam a `CapaCheia` (`components/familia/capa-cheia.tsx`), a mesma do "Cursos para
  você" do Aprender: a ilustração no cartão inteiro, "N aulas" na pílula, o título embaixo e o
  marcador da lista por cima (`home/marcador-da-capa.tsx`, a ilha cliente com o
  `SaveCourseButton variant="capa"`; por isso `CapaDeCurso` tem `courseSlug`). "Na sua lista" e
  "Salvo na sua lista" escritos saíram: o marcador cheio diz. A faixa que rola no celular continua.
- **Prova de navegador:** `tests/mesa-inicio-browser.mjs` (fixture
  `tests/fixtures/mesa-inicio-browser.tsx`, CSS e fontes reais) passa as nove variações a 1440 e
  390 px e fotografa cada uma ao lado da prancha em `.cache/familia-mesa/inicio/`. A de só escola do
  CI segue em `tests/familia-so-escola-browser.mjs`.

## Mesa da família: a moldura nova (15/12/2026, lote 1)

Proposta aprovada no canvas "Família 18+ · proposta tela a tela", com a cópia durável em
`docs/propostas/familia-mesa-2026-12-15/` (pranchas em `telas/`). O registro dos lotes está em
`docs/implantacao/familia-mesa/README.md`. ⚠️ O que as seções de 12/12/2026 (Realizador) e de
03/12/2026 dizem de cor, menu e abas é HISTÓRICO: vale esta seção.

- **Tema:** chão azul-claro `#EEF3FA` (`--chao`, `--chao-2` `#E3EAF4`), linha `#D9E1EE`, marinho
  `#012C73` (`--topo`, `--escuro`, `--parte-conta`), estrela `#FDB002` (`--estrela`) e um tom por
  parte com o seu suave (`--parte-familia|aprender|criar|comunidade|conta` e `-suave`). Os valores
  nascem em `packages/ui/src/tokens/recipe.ts` (`tokens:gen`); `system-familia.css` só dá os papéis
  e `globals.css` só aponta para eles. A cor escolhida pela pessoa (`data-sz-palette`) continua sendo
  a cor de ação dos botões.
- **Peças** (`globals.css`): `sz-btn*`, `sz-chip`, `sz-tag` (ok, atenção, erro, azul, marinho,
  estrela), `sz-filtro`, `sz-abas`, `sz-switch`, `sz-barra`, `sz-tabela`, `sz-ico` (+ `sz-ico-forte`,
  o ladrilho cheio), `sz-parte-*` (põe `--parte`/`--parte-suave` no subárvore), `sz-av` (a bolinha da
  criança) e `sz-band-tone` (o cabeçalho tingido da parte).
- **Cabeçalho da parte:** `PageBand` (`components/community/page.tsx`) aceita `tone` (`familia`,
  `aprender`, `criar`, `comunidade`, `conta`) e `icon`: a caixa tingida com o ladrilho do ícone, o
  sobretítulo na cor da parte e as ações à direita; as abas vêm logo abaixo. Já usam: Aprender,
  Bibliotecas, Criar, Recados, Comunidade e o Mural. Minha família entra no lote 3.
- **Criança na cor da faixa:** `components/familia/child-tone.tsx` (`useChildTone`, `childInitial`,
  `ChildAvatar`), pela `useBandNames().color(band)`. O `BandNamesProvider` agora envolve a moldura
  inteira no `(app)/layout.tsx`.
- **Trilho** (`community-nav.tsx`, `CommunitySidebar`, 248 px): marinho, item ativo em pílula branca
  com tinta marinho; Início, Minha família (com o número de decisões em amarelo, `StarCount`, "9+"
  no máximo, e o nome inteiro para o leitor de tela), Aprender, Criar e Comunidade; o bloco
  **Crianças** (`<nav aria-label="Crianças">`, uma linha por criança com o `ChildAvatar` e o link
  `childHref`); no pé, Recados (não lidos), Ajuda, Conta e o cartão da pessoa (`UserMenu
  variant="card"`, com o apelido público). Ícones: Criar `Sparkles`, Comunidade `MessageCircle`.
- **As crianças do trilho:** `readFrameChildren(session)` (`server/family-children.ts`) devolve
  `{temCrianca, criancas: FrameChild[]}` (o tipo mora em `lib/frame-child.ts`, para a moldura do
  cliente não importar `server/*`). A faixa vem da rota nova do members
  `GET /members/parents/children-bands` (member-shell `getChildBandsReadonly`), em melhor esforço:
  sem ela, a criança aparece sem cor de faixa. O layout cai em `{temCrianca: true, criancas: []}`
  quando a leitura falha (o menu não esconde Minha família por um erro).
- **Número de decisões:** `server/pending-decisions.ts` (`readPendingDecisions`) junta os aparelhos
  (`aparelhosPendentes`, que saiu do Início), os pedidos do Mural, as autorizações que mudaram e quem
  aceitou acompanhar nos últimos 7 dias. Cada leitura chama a rota da criança AQUI MESMO, com os
  cabeçalhos do pedido original (`lerRota`): a guarda e a sessão do documento são as das rotas de
  sempre, e a leitura que falha some sozinha. As regras puras e o contrato estrito estão em
  `lib/pending-decisions.ts`. Rota `GET /api/familia/pendencias` (`requireParentGateAccountOnly`,
  `no-store`); o cliente lê com `use-pending-decisions.ts` ao abrir, ao navegar e ao voltar para a
  aba, no máximo uma vez a cada 60 s, guardando o último número se a leitura falhar.
- **Celular:** barra do topo marinho com Recados (número) e o avatar, que leva a `/mais` ("Você",
  `aria-label` "Você: conta, ajuda e mais"); a sala ao vivo (`compact`) mantém o `UserMenu`. Abas
  claras: Início, Família, Aprender, Criar e Comunidade (`MOBILE_TABS` = `NAV_ITEMS`; a aba "Mais"
  saiu), a ativa no azul suave com tinta marinho, letra de 12 px como na prancha.
- **`/mais` é a página "Você"** (prancha MaisCelular): o cartão da pessoa com o apelido público,
  Mensagens (Recados com "N novo(s)"), Aprender (percurso, certificados, oficinas), Conta (dados,
  "Como prefiro usar", compras, indicações), Ajuda e **Sair** (`LogoutButton`). Na barra do topo, em
  `/mais`, aparece "Você" e o X que fecha para o Início.
- Provas: `tests/menu-recolhivel.test.tsx` (248 px, pílula, bloco Crianças, abas sem Mais),
  `tests/pending-decisions.test.ts` (regras puras), `tests/pending-decisions-server.test.ts`
  (a soma em processo próprio) e `tests/mesa-moldura-browser.mjs` (CSS e fontes reais: trilho
  `rgb(1, 44, 115)`, chão `rgb(238, 243, 250)`, número de decisões, cores das faixas, "Comunidade"
  sem corte a 390 px). Ela substitui a `realizador-moldura-browser.mjs`.

## A junção do perfil da escola no da família (lote M do Sistema Zero Escola, 08/12/2026)

- **Tela:** `components/familia/school/profile-merge-flow.tsx` (a prévia, o que fica no perfil da
  escola, a escolha de cada item, o "Entendi", a confirmação com o `ConfirmIdentityForm` ali mesmo,
  o andamento lido a cada 2 s e o resultado). Frases em `lib/profile-merge.ts` (puras, só tipos do
  core: o módulo do core usa o crypto do Node).
- **Entradas:** o bilhete (`BilheteFlow`: o resgate que devolve `merge` abre a tela no lugar da
  escolha) e a página do filho (`ProfileMergeCard`, na aba Perfil, só com `organize_activities`, e
  só quando a aba está aberta; sem par ou com a junção desligada, nada aparece).
- **BFF:** `server/profile-merge.ts` (`GET /api/familia/children/:id/juncao`, `POST /api/familia/juncoes`,
  `GET /api/familia/juncoes/:runId`, `POST /api/familia/juncoes/:runId/confirmar`), composto em
  `server/school-routes.ts`; o resgate do bilhete passa a junção validada (`readProfileMerge`).
- **Revisão do lote M:**
  - ⚠️ Com a junção desligada no Auth, o bilhete fica igual ao de antes, frase por frase. A
    conferência traz `profileMergeAvailable: true` só com ela ligada (`readTicketCheck` só passa o
    `true`), e só então o "O que acontece" diz que a prévia vem antes. O cartão na página do filho
    leva o espaço nele mesmo (`className`): sem par, nenhum vão vazio.
  - A tela lê de novo a prévia em preparo (`previewing`: o Auth responde antes dos três serviços) e
    os passos que andam (`mergeIsPolled`). A leitura para com a frase na sessão que acabou (401, com
    "Entrar de novo"), na junção de outra conta (404) e na outra conta em outra aba (409); 429, 5xx
    e a rede caída seguem tentando.
  - Cada passo diz o estado em texto (`mergeStepStateText`). O consentimento recusado porque a
    prévia mudou oferece "Ver de novo"; a prévia que não pôde ser preparada, "Tentar de novo". A
    frase dos itens é verdadeira no rascunho da aula (a versão de casa que perde fica no histórico do
    perfil da família, não no da escola).
  - No bilhete, a junção que não deu (ou não anda mais) oferece "Usar o perfil da escola"
    (`onUseSchoolProfile`); "Voltar" e uma conferência nova tiram a junção da tela, e o "Continuar"
    do bilhete some enquanto ela está aberta. O nascimento diferente e a junção em andamento chegam
    com a frase do Auth (`ticketErrorText(code, message)`, só para `PROFILE_MERGE_*`).
  - O cartão trata `failed` como viva (espera a equipe). A junção viva começada por outro adulto
    vem sem `runId` do Auth: o cartão só avisa, sem o botão que dava num 404.
- Provas: `profile-merge-bff`, `profile-merge-ticket` e `profile-merge-screens`.

## O padrão do ranking pela idade (07/12/2026)

- Aba Limites: o `rankingDefault` que o members devolve com as chaves é pela faixa da IDADE (a turma
  da escola não liga o ranking); o texto diz "desligada até os 6 anos e ligada a partir dos 7".
  O recado do Zappy (`zappyArrives`) usa o `zappyInTools` que vem com as chaves (o Zappy está hoje
  nas ferramentas, pela régua da idade; `null` = a tela não afirma nada), e nunca a faixa da tela,
  que pode ser a da turma. O `ChildLimits` não recebe mais a faixa.


## O curso sem a Jornada (07/12/2026, trilhas por faixa, lote FC1)

- O próximo curso do Início segue as trilhas do adulto: `nextTrackCourse(view, courses)` em
  `lib/learn-shelves.ts` (trilhas Realizador e livres, na ordem; o primeiro curso não feito que a
  pessoa tem; sem isso, o primeiro em andamento, senão o primeiro a começar). A página lê
  `shell.members.bandTracksReadonly()` em melhor esforço.
- A publicação pendente na comemoração da aula usa a régua única (concluído, sem publicação e com
  `showcaseLessonId`); no adulto o detalhe não traz marcos, então não aparece.

## As Maestrias saíram do BFF (07/12/2026, trilhas por faixa, lote FK)

Saíram as rotas `app/api/members/journey/masteries/**`; os redirecionamentos de `/maestrias`
(`lib/familia-routes.ts`) continuam.

## Trilhas por faixa nas telas (07/12/2026, lote U2)

As seções mais abaixo sobre a Jornada do Criador e o menu "Criar jogos" são histórico. Hoje:

- **Menu:** "Criar" no lugar de "Criar jogos": `/criar` é a página das ferramentas e das criações;
  o Mural foi para a Comunidade (`/comunidade/mural`). Endereços em `lib/familia-routes.ts`.
- **Aprender:** as trilhas Realizador do adulto, os guias das faixas dos filhos
  (`components/familia/learn/children-band-cards.tsx`) e a página da trilha
  (`learn/band-track-page.tsx`, endereço em `lib/familia-routes.ts`, `trilhaHref`). Sugerir
  atividade filtra pela faixa no servidor (`learn/libraries/libraries-client.tsx`, `band` e
  `bandMode` na consulta; as livres entram em "Da faixa").
- **Minha família:** a faixa e as trilhas do filho vêm do resumo dos pais na versão 2
  (`tracks: read | unavailable`, em melhor esforço; `guarded-child-progress.tsx`). A faixa
  desconhecida (`stale`) não diz que falta a data de nascimento. A aba Limites traz o ranking pelo
  padrão da faixa, as falas gravadas e o recado do Zappy (`child-limits.tsx`). A aba Perfil explica
  a faixa (`child-band-explainer.tsx`).
- **Nomes das faixas:** do catálogo da autoria, pelo `components/familia/band-names-provider.tsx`
  (`bandNamesFrom` de `@sistemazero/core/band-authoring`), com os padrões do core sem o catálogo.
- **Seu progresso:** o do adulto com as trilhas. A Jornada adulta (etapas, Maestrias, linha de
  etapas) saiu; os endereços dela (`/cursos/etapa/:level`, `/maestrias`) vão para Aprender pelo
  `FAMILIA_REDIRECTS` (308).
- Divergências registradas no README da frente (`docs/implantacao/trilhas-faixas/README.md`, U2).


## As ferramentas pela faixa Realizador (07/12/2026, trilhas por faixa, lote T8b)

- `server/creative-tools.ts` lê o `tools` do `/gamification/me` (`learnerTools`) e monta o nível do
  Estúdio com `studioTierFromTools`; o estado devolve `tools` no lugar da `journey`.
- `lib/tool-lock.ts`: os motivos do cadeado são `plan` (sem a licença; `earned` quando a ferramenta
  já faz parte da faixa), `band` (a faixa Realizador não a libera: só com a política editada pela
  equipe) e `no-blocks` (o Estúdio sem bloco conquistado nos cursos). Saíram as etapas da jornada no
  cadeado (`toolStageTitle`, `currentStageHref`).
- Molda, Molda Cenários, Pinta (com `pintaAllowToolsFromTools`), Pensa, Estúdio, conta e Arquipélago
  leem `state.tools`. As telas da Jornada adulta saíram no U2 (seção acima).

## Virada, lote V6: a porta dos clientes (07/12/2026)

`getCreativeToolsState` traz `creationSource` (de `/members/access`) para o Estúdio, o Estúdio Pro,
o Pinta e o Molda. O player da aula passa a fonte da leitura da aula para
`createAdultLessonDraftScope({ source })`. Em `legacy`, a nuvem V1 de sempre. Prova de navegador:
`tests/virada-v6-aula-browser.mjs`. Detalhes: `docs/implantacao/escola/README.md`, "Virada, lote V6".

## Exclusão definitiva do perfil da criança (06/12/2026)

- **Cartão:** `_components/learner-removal.tsx` tem o `LearnerRemovalCard`, na aba Perfil da criança
  com guarda (só para o principal com `manage_consents`), e o `PendingRemovals`, na página da
  família.
- **Rotas:**
  - `api/familia/children/[id]/exclusao` (GET e POST);
  - `.../exclusao/[operationId]/cancelar`;
  - `api/familia/exclusoes`.

  Todas pela rota do member-shell `parent-learner-removal`.
- **Regras:** quem decide é o Auth. Só o principal, com login recente (`PARENT_REAUTH_REQUIRED`
  leva ao "Entrar de novo"; HISTÓRICO desde o lote 7: abre o diálogo e repete o pedido). Há 7
  dias para desistir, e depois tudo some. A chave `LEARNER_REMOVAL_ENABLED` do Auth liga.
## Família com escola (Sistema Zero Escola, lote F, 05/12/2026)

Telas F1 a F7 do canvas. Documento: `docs/implantacao/escola/README.md`, seção F.
- **Revisão final:** ligar o perfil da família recusa com `SCHOOL_PROVISIONAL_HAS_WORK` quando o perfil
  da escola já tem atividades (o código passa no BFF, `server/school-ticket.ts`). O `BilheteFlow`
  explica e oferece "Usar o perfil da escola" (`take_provisional`); os perfis da família ficam
  desligados. Nenhuma frase promete que o trabalho fica guardado com a escola. Prova: `school-screens`.
- **Bilhete (F1 a F3; a tela é HISTÓRICA desde o lote 7 da Mesa, seção do alto):** `/bilhete` (`app/bilhete/page.tsx`, fora do `(app)` e dos prefixos do
  proxy). O QR traz o código depois de `#` (`/bilhete#codigo=…`), lido no navegador e tirado do
  endereço na hora (`lib/school-ticket.ts`). Sem sessão, a página pede para entrar e guarda o código
  só nesta aba (`sessionStorage`); o login volta ao bilhete (`/login?next=%2Fbilhete`,
  `lib/login-next.ts`: a ÚNICA volta aceita pelo login, lista fechada; o resto vai ao Início). Fluxo
  em `components/familia/school/bilhete-flow.tsx`: código e nascimento, o perfil que segue (os com o
  mesmo nascimento primeiro; nada se junta sozinho), o "entre de novo" (`PARENT_REAUTH_REQUIRED`) com
  o `ConfirmIdentityForm` ali mesmo (`onConfirmed`) e o pronto. "Tenho um código" na Conta (`/conta`).
  Revisão: os filhos que não deu para ler chegam como `profiles: null` (tentar de novo, sem o perfil
  da escola), nunca `[]`; a recusa depois de confirmar sai da confirmação e aparece junto da escolha;
  a sessão que acaba guarda o código na aba (`keepTicketCode`) e vai ao login com a volta.
- **BFF:** `server/school-ticket.ts` (`POST /api/familia/bilhete/conferir` e `/resgatar` →
  `/auth/school/tickets/check|redeem`; a própria conta do responsável com `x-sz-session`; da resposta
  do Auth só passam status, código e frase, com o código lido antes do status: 401 com código
  conhecido passa, sem ele é `UNAUTHENTICATED`; ligar o perfil chama
  `POST /institutions/family/children/:id/school-sync`, e a falha vira `schoolSynced: false`; a
  conferência que devolve `redeemed` com `link_existing` refaz a correção e diz o resultado) e
  `server/child-school.ts` (`GET /api/familia/children/:id/escola` e `/escola/recados`, atrás do
  `requireParentGateAccountOnly`; leituras de Server Component em `server/school-routes.ts`).
- **Minha família:** a aba `escola` (`ChildTab`) só com matrícula ativa; o selo nos cartões e na
  página do filho; o filtro Em casa e Na escola (`SchoolProgressFilter`, sem número para a escola);
  os tablets da escola em Aparelhos; a regra do Zappy da escola em Limites (o campo `school` das
  chaves dos pais, `parseParentChildSchool` do core). O motivo `indisponivel` (a regra ou a vaga que
  não deu para conferir, `seatUnavailable`) mostra "Desligada até conferir", nunca "Desligada pela
  escola" nem "A escola não desliga" (`schoolZappyUnconfirmed`). A escola do filho para quem
  acompanha sem ser o dono: o serviço das escolas pede `read_progress` na guarda de agora.
- **Início só com a escola (F7):** filho com matrícula ativa, nenhum curso e `readFamilyPlan()` =
  `none` → `SchoolOnlyHome`. O cartão `FamiliaOfferCard` é o mesmo para qualquer adulto sem
  assinatura e não recebe dado do filho nem da escola (sem preço escrito à mão).
- **A fonte Escola em Conta › Compras (F6, lote D1, 06/12/2026):** veio da Conta dos pais do Kids,
  que saiu com a área dos pais. "De onde vem o acesso de cada filho" (`ChildrenSchoolAccess`) e "Se
  algo mudar" com a escola (`SchoolIfSomethingChanges`), em
  `components/familia/school/children-school-access.tsx`. A vaga é POR PERFIL: o servidor da página
  lê, para cada filho, `GET /members/parents/children/:id/controls` (a fábrica pura
  `lib/children-school-access-reader.ts`, composta com o shell em `school-routes.ts` como
  `readChildrenSchoolAccessReadonly`; só a sessão própria do responsável). Os filhos são os de Minha
  família, pelo diretório dos pais: os da conta e os acompanhados, com o rótulo
  (`schoolAccessChildren`). A vaga do acompanhado só é pedida com `manage_consents` (a régua do
  Members nas chaves dos pais); o link "Ver as vagas da família de <nome>"
  (`/minha-familia/crianca/:id/acessos`) só com `organize_activities`. O navegador não pede nem manda
  a vaga. `schoolSeatFromControls` (`lib/child-school-seat.ts`, puro): a leitura que falha, o campo
  torto e `seatUnavailable` ficam `undefined` (a linha some), nunca "sem escola". Sem filho com a vaga
  lida, as duas seções não aparecem e a página fica como antes. A página NÃO espera a leitura: as
  duas seções (`ChildrenSchoolAccessAfterRead` e `SchoolIfSomethingChangesAfterRead`) esperam a mesma
  promessa dentro de `<Suspense fallback={null}>`. As frases da assinatura só com o plano pago pela
  família (`selfPaidFamilyPlan`: a Comunidade; o plano pelo código e a cortesia nunca) e com o nome
  de quem tem a vaga ("Theo continua"). "As duas fontes somam" saiu (a vaga da família é de cada filho
  e a página não a lê).
- Testes: `school-ticket`, `child-school`, `school-screens`, `login-next`, `child-limits`,
  `child-school-seat`, `children-school-access`, `compras-escola` (processo próprio, com o shell
  falso: a composição do servidor e a página com o Suspense) e as provas `bilhete`,
  `minha-familia-escola`, `escola-do-filho`, `familia-so-escola` e `conta-escola` (`*-browser.mjs`,
  passo "Família com escola" do CI).

## Oficinas: o ingresso avulso (proposta Família, Etapa 4, 05/12/2026)

- **Vitrine** (`components/familia/parents/workshop-offers.tsx`): em `/minha-familia/oficinas`, só
  na sessão regular própria (`isOwnCheckoutSession`), "Turmas abertas" lê `offers` do catálogo dos
  pais (`/api/familia/live/enrollments`): encontros no fuso da turma, modalidade, preço por
  encontro e total, e "Comprar o ingresso" (`ingressoDeOficinaHref` → `/conta/oficina?turma=`).
  Turma cheia fica sem o botão. Sem turma à venda, nada aparece.
- **Compra** (`app/(app)/conta/oficina/page.tsx` + `WorkshopPurchaseClient`): mesma régua do
  `/conta/assinar` (`readOwnCheckout`, `FamilySubscribeSetup`, `?pedido=` retoma). A família
  escolhe a criança (diretório da família do member-shell) e "Reservar a vaga" faz a cotação: a
  vaga fica guardada para aquela criança (o resumo diz até quando). Cada criança tem a própria
  operação; voltar a ela devolve a MESMA reserva. O texto do ingresso aparece inteiro, com
  "Li e aceito o ingresso."; reserva vencida no envio é refeita com operação nova e a tela pede
  para conferir. Pix ou cartão (`tokenize` sem `reuse`). O acompanhamento é o `OrderProgress`
  com `kind="workshop"` ("Vaga confirmada", "Ver as oficinas").
- **Envio:** `useCheckoutOrder` aceita `orderPath` (o ingresso pede em
  `/api/familia/conta/oficinas/pedido`); o estado continua `/api/familia/conta/assinatura/estado`.
- **BFF:** `POST /api/familia/conta/oficinas/{cotacao,pedido}` (`workshopQuote`/`workshopOrder` de
  `createFamilySubscribeRoutes`) → `/funnel/internal/family-account/workshop-quote|workshop-order`,
  com as recusas da assinatura e os corpos estritos do Core (preço, encontros e e-mail nunca vêm do
  navegador).
- Testes: `tests/workshop-purchase.test.tsx` e o bloco do ingresso em `tests/family-subscribe.test.ts`.

## Oficinas: a turma exclusiva (proposta Família, Etapa 4, decisão preservada 9, 05/12/2026)

- **Desistir (06/12/2026, CDC art. 49):** em "Turmas do seu grupo", enquanto `withdrawUntil` existe
  (7 dias do pagamento, antes do primeiro encontro), "Desistir da turma" pede confirmação e chama
  `POST /api/familia/conta/oficinas/turma/desistir` (`{cohortId}`, cabeçalho `x-sz-viewer`; o BFF é
  o `workshopGroupWithdraw` de `family-subscribe.ts`). Pede login recente (`PARENT_REAUTH_REQUIRED`
  → botão "Confirmar"). Depois, a turma aparece como desistida, sem lugares nem ações.

- **Comprar:** na vitrine, turma com preço de grupo e nenhum lugar tomado mostra "Turma inteira
  para até N crianças" (`turmaInteiraHref` → `/conta/oficina?turma=&inteira=1`).
  `WorkshopGroupPurchaseClient`: "Reservar a turma inteira" (cotação, sem criança), resumo com a
  lotação e o preço do grupo, o texto inteiro, "Li e aceito a compra da turma.", Pix ou cartão.
  `OrderProgress kind="workshop-group"` ("Turma confirmada", convidar em Minha família ›
  Oficinas). BFF `POST /api/familia/conta/oficinas/turma/{cotacao,pedido}` →
  `workshop-group-quote|workshop-group-order`.
- **Os lugares** (`components/familia/parents/workshop-groups.tsx`, em `/minha-familia/oficinas`,
  sessão regular própria): `GET /api/familia/live/groups`; cada lugar com "Lugar livre", "Convite
  enviado, vale até…" ou "Criança confirmada" (sem nome). "Gerar convite" mostra o link UMA vez
  (`conviteDeOficinaHref`: o convite vai no FRAGMENTO, nunca ao servidor); "Liberar o lugar" pede
  confirmação e avisa que não há devolução. Depois do início, sem ações.
- **O convite** (`/convite/oficina`, `GroupInvitationClient`): lê o fragmento e o tira da barra,
  `invitations/preview` (a oficina e os encontros, sem quem comprou), a família escolhe a própria
  criança (diretório da família; turma adulta = a própria conta) e `invitations/accept`. Convite
  usado, vencido ou trocado: "Este convite não vale mais…".
- A política do member-shell (`live-route-policy.ts`, escopo `parent`) libera `GET groups`,
  `POST groups/:id/slots/:slot/(invite|release)` e `POST invitations/(preview|accept)`.
- Testes: `tests/workshop-group.test.tsx` (o URL do happy-dom é fixado só no teste do convite e
  devolvido depois) e o bloco da turma exclusiva em `tests/family-subscribe.test.ts`.

## Oficinas: autorização da gravação (proposta Família, Etapa 4, 05/12/2026)

`/minha-familia/oficinas` monta o catálogo de oficinas do responsável (member-shell) com
`skin="adult"` e o cartão `LiveRecordingConsents`: a família autoriza ou retira a gravação assento
por assento, pelo BFF `/api/familia/live/[...path]` (já existente). Corrige também dois restos
da mudança do 1.6: o catálogo pedia `/api/parents/live/enrollments` (rota que só existia no Kids)
e era montado com a pele do Kids.

## Estúdio com o OpenRouter na Conta (proposta Família #32, 05/12/2026)

O cartão da conexão do Estúdio com a conta OpenRouter da família veio da Conta dos pais do Kids
(`components/familia/account/studio-openrouter-card.tsx`, em `/conta`, só a conta adulta própria).
Rotas `api/familia/openrouter/{,connect,callback}` sobre `createStudioOpenRouterRoutes`; o shell do
Família passa `studioOpenRouterPaths` (o OAuth volta em `/api/familia/openrouter/callback` e leva a
`/conta?openrouter=connected|failed`). Testes: `tests/studio-openrouter-card.test.tsx` e o caso do
Família em `member-shell/tests/studio-openrouter.test.ts`.

## Bolsas e recados vindos do Kids (proposta Família #32, 05/12/2026)

- **Bolsas da família** em Conta › Compras (`components/familia/account/family-scholarships.tsx`,
  só a sessão regular própria): percorre as famílias gerenciáveis (`/api/familia/familias/criacao`)
  e lê `/api/familia/familias/<id>/bolsas` (`createFamilyScholarshipsRoute`); os nomes vêm do
  diretório da família. Sem bolsa, nada aparece; nunca mostra o motivo; o fim da bolsa não apaga
  projetos nem outras compras. Teste: `tests/family-scholarships-familia.test.tsx`.
- ⚠️ HISTÓRICO (lote 6, 16/12/2026: ver a seção do alto). **Recados por contexto** (`/recados`): com mais de um tipo de conversa carregado, os botões
  "Todas", "Dúvida na aula", "Oficina ao vivo"… filtram a lista. As dúvidas dos cursos para pais são
  conversas da própria conta e abrem em `/recados/<id>` (o Kids manda `/pais/ajuda/duvidas/<id>`
  para cá). Teste: `tests/recados-context-filter.test.tsx`.
- **Planos antigos do Kids:** não foram portados. A proposta tem um pacote só (`/conta/assinar`);
  quem tem um plano antigo vê e cancela a assinatura em Conta › Compras.

## Convite de outro responsável no Família (proposta Família #32, 05/12/2026)

⚠️ As telas da entrada e do aceite são HISTÓRICAS (lote 7 da Mesa, seção do alto); o caminho do
segredo, o retorno do login e o BFF continuam valendo.

- **O link** (`guardianInvitationLink` do member-shell) agora aponta para a origem DESTE app: o
  painel de responsáveis (`guardian-management-panel.tsx`) usa `window.location.origin`, não mais a
  origem do Kids.
- **Entrada pública** `/convite/responsavel` (grupo `(auth)`, `GuardianInvitationEntry`): guarda o
  segredo do fragmento só na aba (`captureGuardianInvitation`, até 1 h), tira o fragmento da barra
  e oferece "Continuar com a minha conta" (`/login?next=`) e "Criar a minha conta"
  (`/criar-conta?next=`, o cadastro de adulto do Família). Nenhum dos dois aceita nada.
- **Aceite** `/minha-familia/responsaveis/convite` (`GuardianInvitationAcceptCard`, portado do
  Kids): prévia (quem convidou, a criança, as permissões, o prazo), a confirmação explícita e o
  aceite; no fim, o convite é esquecido e "Ver meu acesso" leva aos responsáveis. O retorno do
  login aceita esse caminho (`GUARDIAN_INVITATION_ACCEPT` em `lib/login-next.ts` e
  `loginReturnPaths` do proxy), sem parâmetros.
- **BFF:** `POST /api/familia/guardian-invitations/{preview,accept}` (`guardianManagement`).
- Testes: `tests/guardian-invitation-familia.test.tsx` e o retorno em `tests/account-signup.test.ts`.

## Cursos para pais no Família (proposta Família #32, 05/12/2026)

Os cursos para pais (catálogo Kids, `learner: parents`) abrem aqui, com a sessão adulta própria.
- **Aprender:** a página lê também `listParentCatalog()` e `listParentCourses()` (os dois com
  `audience=kids&learner=parents`). `learnCoursesOf(..., {forParents: true})` junta progresso e
  "continuar"; `withParentCourses` os põe depois da vitrine adulta sem repetir. A origem seleciona o serviço de leitura. Em Aprender, a retomada e Meus cursos vêm antes das trilhas. A prateleira mostra somente cursos com acesso. A busca e "Todos os cursos" incluem os dois. Fontes adulta e parental têm disponibilidade separada. Falha é explícita com repetição;
  a fonte disponível continua visível. Vazio só quando ambas foram conferidas. Progresso e
  retomada usam o ID imutável, não o slug.
- **Curso e aula:** `courseReads` (`server/course-reads.ts`, sobre `createCourseReads` de
  `course-reads-factory.ts`) lê a vitrine adulta primeiro. Só no 404, e só se o slug estiver no
  catálogo dos pais (200), relê com `{parents: true}` (sem `?audience=adult`). Catálogo fora =
  indisponibilidade; nunca transformar desconhecimento em 404 ou oferta de compra. A checagem pelo catálogo impede a prévia da equipe de abrir pelo Família um curso
  Kids das crianças. Quem decide acesso continua sendo o Members. Com `parents`, a volta é
  "Aprender" e o rótulo é `PARENTS_COURSE_KICKER` ("Curso para pais", em `courseKicker`).
- **Cadeado:** `/pacote?curso=` acha o curso também no catálogo dos pais.
- **Venda do curso para pais aqui (05/12/2026):** o cadeado (`/pacote?curso=`) de um curso do
  catálogo dos pais com `salesOfferRef` lê a oferta (`getSaleOfferReadonly(ref, 'kids')`: o produto
  é do Kids) e mostra "Só este curso" com o `CommercePurchaseButton` (origem `offer`, lugar
  `curso-fechado`, depois "Começar o curso" em `/cursos/<slug>`). O shell do Família liga
  `parentCourseSales`: a rota `/api/commerce` aceita ESSA oferta no público `kids` com a conta
  adulta própria (conferida no catálogo dos pais a cada pedido). Sem oferta à venda, só o pacote.
  ⚠️ A compra pendente desse curso não aparece em `/api/commerce/pending` do Família (a lista é do
  público adulto). Testes: `tests/package-lock-parent-course.test.tsx` e o bloco "curso para pais
  vendido no Família" de `member-shell/tests/commerce-routes.test.ts`.
- **Ficam no Kids até o corte:** os links dos e-mails de lembrete e `/pais/certificados`. O mapa
  de redirecionamentos vem com o corte do ramo dos pais.
- Testes: `tests/course-reads.test.ts` e o bloco "os cursos para pais no Aprender" de
  `tests/learn-shelves.test.tsx`.

## Bibliotecas: desafios interativos no guia e na demonstração (08/12/2026)

- `GuideContent` mostra `homeGuidance` inline e, nas variantes `modality: 'interactive'`,
  "O que a criança pratica". `tool` pode ser `null`: apresentar "Desafio interativo", sem
  pressupor Estúdio nem documento externo. Variantes antigas continuam com o guia de projeto.
- `DemoClient` usa `ActivityInteractionFields` do member-shell e a projeção pública do Core;
  nunca importa avaliador, piloto editorial nem solução. Prompt e dicas estão na própria tela.
  As escolhas ficam no estado React, entre etapas; abrir de novo, mudar conta/criança ou perder
  a sessão descarta esse estado. Não há endpoint de resposta de demonstração, avaliação,
  salvamento, conclusão ou evidência da criança. A tela explica esse limite.
- Instruções baixáveis só aparecem com `learnerDocument` presente. As mesmas capacidades e
  prazos do servidor continuam valendo: interagir exige `canEdit && canExecute`, consulta exige
  `canRead`; a troca de sessão fecha a tela. A continuidade da interativa não promete exportar
  escolhas locais. Projeto/Estúdio conserva o salvamento e a exportação já existentes.
- Testes: `tests/activity-libraries.test.tsx` e `tests/demo-client.test.tsx` cobrem guia inline,
  exploração sem requisição de resposta, documento nulo, consulta bloqueada e troca de conta.

## Bibliotecas: a promessa do treino organizado (Jogo de Treino, 05/12/2026)

`LIBRARY_PROMISE` (`components/familia/learn/libraries/library-promise.ts`) entra no `lead` da aba
Bibliotecas: "Um treino organizado: a criança treina os conceitos da BNCC criando o jogo e jogando
o que criou." ⚠️ Nada de "aprende mais/melhor" nas bibliotecas antes da comparação justa (estudo de
04/12/2026, seções 6 e 9): `tests/library-promise.test.ts` varre a copy das bibliotecas no
Família, no Kids e no player do member-shell com `UNSUPPORTED_LEARNING_CLAIM`.

## Estúdio da variante no "Experimentar como adulto" (Jogo de Treino, 05/12/2026)

O `DemoClient` passa `studio={demo.content.studio}` ao `ActivityStudioEditor`: o adulto experimenta
com a mesma paleta, as mesmas extensões e o mesmo montador que a criança recebe. Regras e
armadilhas: `member-shell/CLAUDE.md` e `core/CLAUDE.md` (`allowExtensions` restringe).

## Oferta familiar única (24/12/2026)

A aba Bibliotecas informa a inclusão na assinatura. O antigo checkout separado foi retirado. O catálogo de cursos com venda individual fica em `core/course/family-standalone-courses`. Ver [regra e roteiro de promoção](../../docs/cursos-avulsos.md).

## Bibliotecas: a ficha da atividade (Etapa 3, 05/12/2026)

- **Catálogo** (`LibrariesClient`): com ficha, a atividade mostra "Nível 2 · referência BNCC: 2º
  ano" (`activityLevelsLabel`/`activityLevelsReference` do Core).
- **Guia** (`GuideContent`): o bloco "Ficha da atividade" (nível com a referência BNCC, "Idade
  sugerida: 5 a 7 anos" com "Idade é sugestão: o nível não trava nada, a criança pode avançar ou
  voltar." e as áreas com a disciplina e a principal marcada) e as referências separadas em
  "Praticado ao jogar", "Exercitado ao construir" e "Referências" (sem `practice`). Sem ficha, nada
  disso aparece.
- Testes: `tests/activity-libraries.test.tsx`.


## Aprender › Bibliotecas de atividades (proposta Família, Etapa 3, 05/12/2026)

"Em cada biblioteca incluída ou comprada: escolher o filho com direito, consultar o catálogo e
sugerir uma atividade sem entrar na conta da criança." `/aprender/bibliotecas`
(`FAMILIA_ROUTES.bibliotecas`), segunda aba de Aprender (`LearnTabs`: "Cursos e trilhas" |
"Bibliotecas de atividades"; as abas de página agora são o `PageTabs` genérico, que o
`CriarTabs` também usa).
- **Página** (`app/(app)/aprender/bibliotecas/page.tsx`, servidor): só `canViewParentArea`; as
  crianças vêm do diretório da guarda (`readParentLearnerDirectory`, o mesmo mapeamento da página
  de duplas); `?crianca=` é só navegação (`chosenLibraryChild`: perfil fora da lista = a
  primeira). Diretório fora = alerta com "Tentar novamente"; sem criança = "Cadastrar uma criança".
- **Tela** (`components/familia/learn/libraries/`): `LibrariesClient` (escolha da criança por
  links com `aria-current`, bibliotecas e atividades pelo `useCataloguePage` do member-shell com o
  `GuardianCataloguePageSchema`, "Guia de mediação" inline e "Sugerir para <nome>", lista
  "Sugestões para <nome>" com andamento, autoria e "Retirar sugestão"); `GuidePanel`/`GuideContent`
  (lido só quando aberto: objetivo, versões para casa com formato, ferramenta, minutos e aparelhos,
  como acompanhar, o que mostra que foi feito, referências); `libraryFetch` (resposta conferida
  pelo contrato do Core; recusa vira a frase de `libraryErrorMessage`). Sem biblioteca liberada:
  explica pacote e avulso e leva a `/pacote`.
- **Sugerir manda `variantId` ausente (= `null`)**: a criança escolhe a versão no Kids. A
  sugestão não concede licença, não começa tentativa e não é tarefa obrigatória (a tela diz).
- **Regras puras** em `lib/activity-libraries.ts`; rótulos de ferramenta, aparelho e formato
  vêm do Core (`ACTIVITY_*_LABELS`).
- **BFF**: atalhos em `app/api/familia/children/[id]/bibliotecas/**` sobre
  `guardianLibraries` (`server/activity-player.ts`, `createGuardianLibraryRoutes` do member-shell):
  `GET …/bibliotecas` (`?libraryId=` para as atividades), `GET
  …/bibliotecas/<biblioteca>/atividades/<atividade>/guia`, `GET|POST …/bibliotecas/sugestoes` e
  `POST …/bibliotecas/sugestoes/<sugestão>/retirar`.
- **"Experimentar como adulto"** (`FAMILIA_ROUTES.experimentar`,
  `/aprender/bibliotecas/experimentar?crianca=&revisao=[&variante=]`, link `demoHref` em cada
  atividade): a página (servidor) só aceita criança do diretório da guarda e UUIDs (`uuidParam`);
  `DemoClient` (`components/familia/learn/libraries/demo-client.tsx`, `viewerId` da sessão que
  abriu a página, como nas bibliotecas) abre a demonstração do ADULTO pelo BFF e mostra as etapas
  (as instruções de cada etapa são BAIXADAS por fetch com a conta, `materialFileName`): construir no Estúdio real (`ActivityStudioEditor` do
  member-shell, salvando na conta do adulto), jogar a última revisão salva e a reflexão só como
  explicação. Sem conferir, jogada registrada, concluir nem progresso: a tela diz que nada conta
  como trabalho da criança. Atalhos `api/familia/children/[id]/bibliotecas/demonstracoes/**`
  (`demoOpen`, `demo`, `demoProject`, `demoMaterial`); `guardianLibraries` recebe o
  `privateActivityStorage` (o MESMO `R2_PRIVATE_BUCKET` do Kids).
- A oferta avulsa está na própria aba (seção abaixo).
- Testes: `tests/activity-libraries.test.tsx` (regras, guia e a tela com fetch falso) e
  `tests/demo-client.test.tsx` (a demonstração, com o Estúdio em dublê).


## O cadeado que mostra valor: `/pacote` e "Mural do meu curso" (proposta Família, 04/12/2026)

"Cadeado só aparece para recurso realmente não adquirido"; "Para o comprador avulso, o cadeado
apresenta o pacote e o crédito elegível"; "Um botão para a assinatura e outro para voltar ao
curso. Cancelamento pela conta, dito ali mesmo."
- **Todo cadeado leva a `/pacote`** (mesma aba; `lib/package-lock.ts`): curso fechado
  (`lockedCourseLink(course)` → `?curso=<slug>`, nos cartões de Aprender, trilha e etapa da
  Jornada), ferramenta fechada pelo plano (`ToolNotice` → `?ferramenta=<chave>`), Mural de
  visitante (`ReadOnlyNote` → `?de=mural`), Comunidade fechada (`?de=comunidade`) e Compras com a
  antiga Comunidade adulta encerrada (`/pacote`). Saiu do Família toda a oferta antiga da
  Comunidade dos Criadores (`comunidadeAdultoContinuarUrl`; o Kids ainda usa até o corte do ramo
  dos pais). A origem é lida com lista fechada (`readPackageLockOrigin`); o resto vira o geral.
- **Página** (`app/(app)/pacote/page.tsx`): curso que a conta já tem → `/cursos/<slug>`;
  ferramenta que já abre → Ferramentas; Mural aberto → Mural (o acesso é do Members e do hub,
  nunca da URL). Mostra o MESMO quadro das portas do funil (`FAMILY_PACKAGE_BOARD_TEXT`, que subiu
  do funil para o Core), "Assinar o pacote" (`/conta/assinar`), a volta (`courseBackLink`: o curso
  avulso, a lista ou Aprender), o cancelamento pela conta, a oferta só do curso quando ele tem
  página de venda (externa) e, se for o caso, o atalho "Mural do meu curso".
- **Crédito:** a linha aparece quando a conta tem curso avulso com acesso valendo
  (`readOwnCourseCredits` → `course-credits` do funil, leitura de Server Component). Diz "pode
  virar desconto" e nunca um valor: o valor e a elegibilidade são da cotação em `/conta/assinar`.
- **"Mural do meu curso":** criação livre fechada pelo plano + curso `direct-purchase` + Mural com
  `canInteract` no hub (`muralOpen`). Aparece no `/pacote` e no atalho de Criar jogos ›
  Ferramentas, sem liberar o resto de Criar e sem mandar à assinatura.
- **Compra redundante:** assinante tem o catálogo inteiro (os cursos não chegam fechados) e o
  Catalog recusa cotar o que já está incluído (`FAMILY_INCLUDED_IN_SUBSCRIPTION`).
- Testes: `tests/package-lock.test.tsx`, `continuity`, `tool-lock`, `mural-visitor`.

## Das portas à conta: login com retorno e "Criar a conta" (proposta Família, 04/12/2026)

As portas do funil levam a `/conta/assinar?plano=&porta=`. Família: "e-mail e senha, ou e-mail e
código de uso único".
- **Retorno:** o `proxy.ts` declara `loginReturnPaths: ['/conta/assinar']` (opção nova do
  `createMemberProxy`): sem sessão, vai a `/login?next=<caminho e consulta>`. Quem lê o `next` é
  `safeLoginNext` (`lib/login-next.ts`): só `/conta/assinar`, remontado com `plano`
  (mensal|anual) e `porta` (pais|kids) conhecidos; outra origem, `//`, `\`, outro caminho ou
  texto longo = `null` (sem redirecionamento aberto). O resto do login continua indo ao Início.
- **Depois de entrar** (senha, código ou conta nova): `afterLoginHref(next)` =
  `/boas-vindas?next=…`. As boas-vindas mandam direto ao retorno quem já tem apelido (ou com o
  Auth fora, como o layout); quem não tem escolhe e o `returnTo` vence o destino da resposta.
- **Criar a conta** (`(auth)/criar-conta`, pública, `noindex`; o login mostra "Ainda não tem
  conta? Criar a conta" só quando há retorno; ⚠️ HISTÓRICO: desde o lote 7 da Mesa, sempre): nome, sobrenome, e-mail e senha (a régua dos 10
  caracteres do Entrar). `POST /api/auth/criar-conta` (`server/account-signup.ts`, fábrica
  testável; composta em `account-signup-routes.ts`): suporte 403, sessão já aberta 409, corpo
  estrito (≤ 4 KiB) → `POST /auth/register` (o cadastro público do Auth, `source: 'familia'`) →
  encerra a sessão do cadastro (ela não é a do Família: o cadastro não recebe `app`) → entra pelo
  login do Família (`loginRequest`, com `app: 'familia'`, a sessão regular) → grava os cookies
  (`replaceSessionLogin`, agora exportado em `@sistemazero/member-shell/routes/session-login`).
  E-mail em uso 409 (manda entrar, inclusive pelo código), senha fora da política 400 (a frase do
  Auth só quando é a régua conhecida), 429, Auth fora 503; conta criada sem conseguir entrar = 503
  `ACCOUNT_CREATED` com o botão Entrar. Criar a conta não assina, não aceita convite e não vincula
  criança.
- Testes: `tests/account-signup.test.ts` (retorno e cadastro) e, no member-shell,
  `tests/proxy-login-return.test.ts`.
- ⚠️ A atribuição da porta (`porta=`) ainda não é gravada no pedido.

## Assinar o pacote pela conta: `/conta/assinar` (proposta Família, 04/12/2026)

"Um único pacote, vendido por duas portas": as portas do funil (`/familia` e `/kids/familia`)
levam a `/conta/assinar?plano=mensal|anual&porta=pais|kids`. A porta não muda a tela nem o preço
(o preço é sempre o da cotação do Catalog); `?pedido=<id>` retoma o acompanhamento.
- **Página** (`app/(app)/conta/assinar/page.tsx`): só a sessão regular própria (suporte, perfil e
  Kids veem o recado "A assinatura é feita na conta do próprio adulto"); o nome e o telefone da
  conta (`getMeReadonly`) preenchem quem paga.
- **Tela** (`components/familia/account/subscribe/`): `SubscribeClient` (condição, crianças
  extras até o máximo do `FAMILY_PACKAGE_BOARD`, resumo da cotação com a garantia da cotação,
  crédito do curso avulso, quem paga, Pix ou cartão, aceite dos termos) e `OrderStatus` (fase do
  pedido, Pix com QR Code e copia e cola, valores com o crédito, cada parte com o período). Cotação
  nova a cada mudança de condição ou de extras; cotação vencida é refeita antes do envio e a tela
  pede para conferir de novo. O cartão é tokenizado na Efí no navegador (`tokenizeEfiCard`, `reuse`
  quando há parte recorrente; configuração em `/api/payments/my/card-config`) e os campos são
  limpos logo depois; número e CVV nunca vão ao BFF. O pedido feito vai para a URL
  (`history.replaceState`) e a tela consulta o estado a cada 5 s enquanto a fase anda sozinha
  (Pix, em andamento, liberando).
- **Sem resposta do pedido** (rede, 5xx, 429): o corpo fica SÓ na memória da página e "Conferir o
  pedido" reenvia o MESMO corpo com a MESMA chave (o funil retoma o pedido, nunca cobra duas
  vezes). "Mudar o pedido" descarta esse corpo; um pedido já feito recusa o novo pelo pedido aberto.
  Recarregar a página perde o corpo (o token do cartão nunca é guardado).
- **Regras puras** em `lib/family-subscribe.ts`: `readSubscribePlan`, `readOrderId`,
  `payerIssues`/`toPayer` (CPF, telefone com DDD, nascimento no passado, CEP de 8 números, UF),
  `firstChargeCents` (crédito só sem recusa), `acceptancesOf` (aceite por componente com versão e
  hash), `termsDocuments`, `orderPhase` (conferência > fim > recusa > Pix > andamento),
  `keepsPolling`, `subscribeErrorMessage`, `isUncertainFailure`.
- **BFF** (`server/family-subscribe.ts`, composto em `family-subscribe-routes.ts`):
  `POST /api/familia/conta/assinatura/{cotacao,pedido,estado}` → Gateway
  `/funnel/internal/family-account/subscribe-quote|subscribe-order|subscribe-status` (o pedido com
  prazo de 50 s; o Gateway espera 45 s). Recusas: 401 sem sessão, 403 suporte/perfil/Kids/sem SID,
  409 `SESSION_CHANGED` sem `x-sz-viewer` da sessão (também na cotação e no estado), corpo estrito
  pelos contratos do Core (e-mail do pagador e número do cartão não passam), resposta conferida
  pelo Core (divergente = 503). As recusas do funil chegam com a frase dele quando é curta e sem cara
  de erro técnico; o 503 do pedido diz para conferir de novo.
- ⚠️ **Pendente (tarefa própria):** quem chega das portas sem sessão vai a `/login` e volta ao
  Início (o login do Família não tem retorno), e o Família não tem cadastro de conta nova. A
  atribuição da porta (`porta=`) ainda não é gravada.
- Testes: `tests/family-subscribe.test.ts` (BFF e regras) e `tests/subscribe-client.test.tsx`
  (Pix com crédito, dados faltando, repetição com a mesma chave, recusa, mensal só no cartão,
  pedido na URL). A tokenização da Efí não roda no happy-dom.

## Crianças extras na mensalidade, em Conta › Compras (proposta Família, 04/12/2026)

"Remover um extra interrompe a renovação daquele componente e mantém o período pago."
`FamilyExtrasSection` (`components/familia/account/family-extras-section.tsx`), antes das compras
pendentes, só para a sessão regular própria (sem suporte, perfil ou Kids; `extrasViewer` na
página). Some enquanto carrega, para quem não cuida da cobrança (`managesBilling: false`) e sem
extra visível (`visibleExtras`: a encerrada some quando o período pago acabou). Cada linha
("Criança extra N", `familyExtraLine` em `lib/family-extras.ts`) diz o estado e, entrando ou na
mensalidade, oferece "Retirar da mensalidade" com diálogo de confirmação.
- **BFF** (`server/family-extras.ts`, fábrica testável; composta em `family-extras-routes.ts`):
  `GET /api/familia/conta/extras` e `POST /api/familia/conta/extras/retirar` → Gateway
  `/funnel/internal/family-account/recurring-riders|recurring-rider-leave`. Recusa sem sessão
  (401), suporte (403 `IMPERSONATION_FORBIDDEN`), perfil/Kids/sem SID (403 `OWN_ACCOUNT_REQUIRED`);
  retirar exige `x-sz-viewer` da sessão atual (409 `SESSION_CHANGED`) e corpo estrito; a resposta
  do funil é conferida pelos contratos do Core (divergente = 503).
- **Login recente:** o funil responde `PARENT_REAUTH_REQUIRED` depois de 15 min; o aviso leva a
  `/minha-familia/confirmar?next=/conta/compras` (HISTÓRICO: desde o lote 7 abre o diálogo) (`safeConfirmNext` agora aceita `/minha-familia`
  e `/conta`).
- Testes: `tests/family-extras.test.ts` e `tests/family-extras-section.test.tsx`.
- **Incluir uma criança extra depois de assinar (16/12/2026, Mesa da família, lote 6, sem tela):**
  `POST /api/familia/conta/extras/cotacao` (`{extras: 1..3}`) e `.../extras/pedido` (corpo da
  `FamilyAccountExtraOrderRequestSchema`) → `/funnel/internal/family-account/extra-quote|
  extra-order` (`createFamilyExtraOrderRoutes`, composta como `familyExtraOrder`); o andamento é o
  `/api/familia/conta/assinatura/estado`. Mesmas guardas da assinatura (sessão regular própria,
  `x-sz-viewer` e `x-sz-session` do documento, corpo estrito, resposta conferida pelo Core). As
  recusas `FAMILY_EXTRA_*` passam com o código e a frase do funil; `PARENT_REAUTH_REQUIRED` vira
  "Por segurança, confirme que é você para incluir uma criança extra."; o 503 do pedido consulta
  uma vez pela chave e pela cotação. Teste: `tests/family-extra-order.test.ts`.

## Crédito do curso para o outro adulto, em Conta › Compras (proposta Família, 04/12/2026)

Passo 7: "Se quem contrata for o outro adulto, o titular autoriza o uso do benefício."
`CourseCreditsSection` (`components/familia/account/course-credits-section.tsx`), logo depois das
extras e com a mesma régua de quem vê (`extrasViewer`). Some enquanto carrega e sem curso avulso.
Cada curso ("Só você usa o crédito" | "Autorizado para o outro adulto", `courseCreditLine` em
`lib/family-course-credits.ts`) oferece "Autorizar" (com diálogo) ou "Deixar de autorizar"; sem o
outro adulto confirmado (`otherAdult: false`) não há botão e a seção diz quando poderá.
- **BFF** (`server/family-course-credits.ts`, composta em `family-course-credits-routes.ts`):
  `GET /api/familia/conta/creditos-de-curso`, `POST .../autorizar` e `.../deixar-de-autorizar` →
  Gateway `/funnel/internal/family-account/course-credits|course-credit-authorize|
  course-credit-authorization-revoke`. Mesmas recusas das extras (401, 403 suporte/perfil/Kids,
  409 `SESSION_CHANGED`, corpo estrito `{sourcePaymentId}`); as respostas são conferidas por
  `FamilyAccountCourseCreditsViewSchema`. As recusas da regra (422/409 do funil) chegam com a
  frase do funil, que já é para a família, se for curta e sem cara de erro técnico.
- Login recente: `PARENT_REAUTH_REQUIRED` leva a `/minha-familia/confirmar?next=/conta/compras`
  (HISTÓRICO: desde o lote 7 abre o diálogo, seção do alto).
- Testes: `tests/family-course-credits.test.ts` e `tests/course-credits-section.test.tsx`.

## Pausa mensal em Conta › Compras (proposta Família, 04/12/2026)

`SubscriptionsSection` (`conta/compras/purchases-client.tsx`): com `pause.available`, o botão
"Pausar" abre o diálogo com o lembrete em 30 ou 60 dias (contados do fim do período já pago) e
manda `POST /api/payments/my/subscriptions/:id/pause` (atalho
`api/payments/my/subscriptions/[id]/pause/route.ts`). Com `pause.reminder`, a linha diz
"Assinatura pausada. Lembrete por e-mail em dd/mm/aaaa". 409 pendente avisa que o lembrete ficou
guardado. Testes no fim de `tests/fixtures/subscription-status.tsx`.

## Alcance estático dos módulos críticos (04/12/2026)

`bun run test:reachability` usa o verificador único `scripts/ci/report-test-reachability.ts` da
raiz, no escopo Família. Os críticos parentais que vieram do Kids continuam exigidos nos caminhos
atuais. O CI confere os dois apps; atualizar o registro ao mover módulos e preservar seus testes.
O grafo não é cobertura de linhas nem prova de integração com Auth.

## Mural "Da minha família" (proposta Família 1.8, 04/12/2026)

Tela: `telas/mural.jpg`. `/criar/mural?aba=familia` (`readMuralAudience`): a página troca os filtros
e o `SpaceViewClient` pela leitura `shell.hub.familyShowcaseReadonly()` (Hub → roster do Auth a cada
leitura; ver os CLAUDE.md de hub e auth). O `MuralAudienceSwitch` ("De adultos | Da minha família",
links com `aria-current`, pílula `--menu-ativo`) aparece nas duas abas.
- **Regras puras** em `lib/family-showcase.ts`: `readFamilyShowcase` (200 no contrato = lista; 403 =
  "Esta aba é só dos adultos da família."; o resto = "Não consegui carregar agora."), legenda
  ("Mariana · seu projeto" ou "Theo · publicado em 3 de dez.", dia civil de São Paulo, ano só fora do
  corrente), destino (adulto → `/jogar/<id>` do Família; criança → `/jogar/<id>` do Kids em outra
  aba; sem `KIDS_COMMUNITY_URL` o cartão da criança fica sem link) e o recado do cadeado com os
  apelidos das crianças listadas ("Criador(a)" fica de fora).
- **Componente** `components/familia/criar/family-showcase.tsx` (sem hooks): cartões com capa ou
  degradê estável por jogo, selo Adulto/Criança e o recado amarelo (`--aviso-tint`).
- A aba não amplia nada: os jogos já estão publicados nos Murais; ela só os reúne para os adultos.
- Testes: `tests/family-showcase.test.ts` e `tests/family-showcase-browser.mjs` (fixture
  `tests/fixtures/family-showcase-browser.tsx`; estados, links, 1280 e 390 px).

## O pacote mudou de nome (03/12/2026)

Este é o antigo `packages/community` (`@sistemazero/community`), agora o app do **Sistema Zero
Família** (proposta `docs/propostas/sistema-zero-familia-2026-12-03/index.html`). Scripts da raiz:
`dev:familia`, `build:familia`, `test:familia`, `typecheck:familia`. Ficaram com o nome antigo, por
compatibilidade: a chave de serviço `community` no Railway/CI (`.railway/services/community.json`),
`COMMUNITY_URL`, `KIDS_COMMUNITY_URL`, `ADULT_BFF_BASE_URL`, os cookies `sz_member_*` e as pastas
internas `src/components/community/`. As seções abaixo com data anterior falam "community" no
sentido de hoje: este app.

## Aprender em prateleiras e "Minha lista" (proposta Família 1.8, 04/12/2026)

Tela de referência: `docs/propostas/sistema-zero-familia-2026-12-03/telas/aprender.jpg`. A página
(`app/(app)/aprender/page.tsx`) lê Meus cursos, o catálogo e a lista (`listSavedCoursesReadonly`,
`GET /members/courses/saved`) e entrega tudo ao `LearnCatalog` (`components/familia/learn/`).
- O catálogo de adultos usa `useFiltrosDosCursos`. Busca por título ou subtítulo sem distinguir
  acentos, acesso e ordem são locais e ficam na URL. `?aba=minha-lista` continua abrindo a lista.
  O nível infantil e o filtro legado de bloqueados não restringem a opção Todos.
- **Aba de todas**: "Continue assistindo" (`continueWatching`: começado, não concluído, com acesso e
  sem a trava da Jornada), "Minha lista" (`savedShelf`, na ordem da lista, casada por `courseId`;
  salvo que o catálogo não mostra mais fica de fora), uma prateleira por trilha ("Ver trilha" →
  `/aprender/trilhas/<eixo>`) e "Todos os cursos" com os cartões deitados de sempre. Aba de trilha:
  uma prateleira por nível. ⚠️ Nada de duração ou professor: o catálogo ainda não tem. Não inventar.
- **Trilhas editoriais (Etapa 3, 05/12/2026; histórico: a vitrine saiu no lote FE de 07/12, as
  trilhas vêm de `bandTracksReadonly`)**: a página lia também `listPublishedTracksReadonly()`
  (member-shell, `GET /members/tracks?audience=adult`, corpo conferido com
  `publishedTrackListSchema` de `@sistemazero/core/editorial`; falha = `null` = as prateleiras
  editoriais somem e o resto segue). `editorialShelves` (`lib/learn-shelves.ts`) casa cada curso da
  trilha com o catálogo por `courseId` NA ORDEM DA TRILHA, descarta o que o catálogo não mostra e
  a trilha que fica vazia, e põe as em destaque (`featured`) primeiro, sem mudar a ordem entre elas.
  Na aba de todas, elas entram depois de "Minha lista" e antes das trilhas 2D/3D, com "Ver trilha"
  → `/aprender/trilhas/<uuid>`. As trilhas 2D/3D (campo `track` do curso, a escada de níveis da
  criação de jogos) continuam como estavam; não confundir as duas coisas.
- **Página da trilha editorial**: `app/(app)/aprender/trilhas/[track]/page.tsx` aceita `2d`/`3d`
  (como antes) ou um UUID (`EditorialTrackPage`, `components/familia/learn/editorial-track-page.tsx`);
  qualquer outra coisa é 404, e trilha que não está publicada para o adulto também. Mostra nome,
  objetivo, "Cursos concluídos X de Y" e a "Sequência sugerida" (lista numerada, sem calendário: a
  ordem é sugestão). Em prévia de conteúdo vira `CourseCollectionPreview` com os cursos da trilha.
  Leitura indisponível = aviso "Trilha indisponível agora", nunca 404.
- **`ShelfCourseCard`**: capa com o título por cima e o estado embaixo (`shelfCourseState`). O botão
  `SaveCourseButton` fica SOBRE a capa mas é irmão do link (botão dentro de link não vale). Curso
  fora do acesso leva à página do pacote na mesma aba (`lockedCourseLink` → `/pacote?curso=`), com o aviso; travado pela Jornada
  leva ao que falta (`creatorCourseLockPresentation`).
- **`SaveCourseButton`**: `PUT`/`DELETE /api/members/courses/:slug/saved` (atalhos para
  `shell.routes.savedCourse`; a lista é `shell.routes.savedCourses`). Muda na hora e volta atrás na
  recusa, com a frase no `role="status"`. Guardar é PRIVADO: não matricula nem libera nada.
- A lista que não pôde ser lida vira `saved: null`: só a lista some (aviso na aba), o resto segue.
- Saíram `CourseCatalogClient` e `TrackCard` (sem uso depois das prateleiras).
- Testes: `tests/learn-shelves.test.tsx` (réguas, trilhas editoriais e o botão) e
  `tests/learn-browser.mjs` (fixture `tests/fixtures/learn-browser.tsx` com roteador de prova; abas,
  guardar, busca, prateleira editorial, 1280 e 390 px).

## Início com "A semana de <filho>" (proposta Família 1.8, 04/12/2026)

Telas: `telas/inicio-*.jpg`. `app/(app)/page.tsx` lê, além do de sempre, a lista (`listSavedCoursesReadonly`),
as crianças da família (`readFamilyChildren`: só com `canViewParentArea`; diretório do responsável +
fotos) e a identidade pública própria (a resposta "para quem é").
- **`ChildWeekSection`** (`components/familia/home/child-week.tsx`): um cartão por criança com a
  linha da semana (`childWeekLine`: aulas concluídas e tempo em dias ativos), o botão "Abrir o Kids
  de X" e três blocos: "Praticou esta semana" (cada habilidade é um `<details>` que mostra o que
  CONTA COMO REGISTRO dela, de `SKILLS[id].records`, e leva ao progresso; nota "Mostra o que X fez, e
  não mede o quanto sabe."), "Em andamento" e "Tempo hoje" (uso de hoje contra o limite diário).
  Leituras: `/api/familia/children-stats`, `/children/:id/usage` e `/controls`. Uma leitura que falha
  some sozinha ("Sem leitura agora."). Sem "sessões" nem "último acesso": não há esse dado.
- **`ChildLaterNotice`**: quem respondeu "por enquanto só eu" e não tem criança vê um aviso que se
  fecha (`localStorage` `sz:familia:aviso-crianca-depois`) com "Cadastrar uma criança".
- **`SavedShelf`**: a "Minha lista" no Início; tirar da lista tira o cartão; "Ver tudo" →
  `/aprender?aba=minha-lista`. A busca do Início é um `GET /aprender?q=`.
- Testes: `tests/child-week.test.ts` e `tests/home-family-browser.mjs`.

## Criar jogos: "Minha Jornada | Acompanhar X" (proposta Família 1.8, 04/12/2026)

Tela: `telas/criar-jornada.jpg`. Com criança na família (`readFamilyChildren`, agora em
`server/family-children.ts`, o mesmo do Início), a faixa de `/criar/jornada` ganha o
`JourneySwitch` (`components/familia/criar/journey-switch.tsx`: links, `?acompanhar=<perfil>`,
`aria-current`). Com um perfil da família, o corpo vira o `ChildJourney` (mesmo acompanhamento da
área dos pais, `/api/familia/children-stats`, guarda conferida no servidor): o mapa da criança
(`ChildCreatorStepper`: os mesmos postos, SEM nenhum link, "Theo está aqui"), o que falta para a
próxima conquista (`CurriculumProgress`) e "Ver o progresso de X". Perfil fora da família cai na
Jornada do próprio adulto. Na prévia de conteúdo (equipe) as crianças nem são lidas.
- `JourneyStepper`: `href` virou opcional (sem ele o posto só mostra) e os rótulos `here` e
  `reachedLabel` mudam o "Você está aqui"/"Você chegou".
- O rótulo é "Acompanhar Theo", sem artigo (o nome não diz o gênero).
- Teste: `tests/child-journey-browser.mjs` (a projeção do currículo roda no Bun: no navegador o
  core usa o hash do Node).

## Comunidade = o fórum dos adultos (proposta Família 1.8, 04/12/2026)

Tela: `telas/comunidade.jpg`. `/comunidade` É o fórum `clube-dos-criadores-adulto` do Hub
(`CREATOR_CLUB_SLUGS.adult`, core `creations`), pelo `SpaceViewClient` com `embedded` (título
"Comunidade" e a frase da proposta, sem "voltar"). `/comunidade/clube-dos-criadores-adulto` redireciona
para lá (mantém `?canal=`); outros espaços seguem em `/comunidade/[slug]`.
- **Canais**: os quatro do seed do Hub (`packages/hub/scripts/community-seed-plan.ts`): Recados da
  equipe (só a equipe publica), Dia a dia em casa, Telas e aparelhos e Criando jogos. A cara de cada um
  (ícone e cor) e a linha de baixo (tópico; nos Recados, "Só a equipe publica") estão em
  `components/familia/community/channel-look.tsx`; canal novo sem cara usa `#`/cadeado.
- **Combinados** (`CommunityAgreements`) embaixo dos canais (no celular, depois dos tópicos) e
  "Problema com acesso ou pagamento? Fale com a gente em Ajuda." no pé.
- Duas colunas (canais + tópicos; a conversa ocupa o lugar da lista) até `2xl`, três a partir dele.
- **Fechado** (`space.locked`): os canais nem são pedidos; a tela diz que a Comunidade faz parte da
  assinatura e que o curso avulso não a inclui (regra da proposta), com "Ver a minha conta".
- O `SpaceViewClient` saiu de `app/(app)/comunidade/[slug]/` para `components/familia/community/`
  (serve à Comunidade, aos outros espaços e ao Mural). Saiu o `CommunityHomeClient` e o cartão
  "Como você aparece" (o nome público agora é o apelido do Auth, em Minha família). Desafio do mês e
  Ranking seguem pelos atalhos de Criar jogos e de Seu progresso.
- ⚠️ **Pendente no Hub:** a proposta pede "busca e seguir" no canal; o Hub ainda não tem busca de
  tópicos nem seguir. Não simular no navegador.
- Testes: `tests/community-browser.mjs` (fixture `tests/fixtures/community-browser.tsx`; canais,
  combinados, conversa aberta, 390 px e fechado). O harness `familia-component-browser.mjs` agora
  empacota em pasta e serve o CSS próprio dos componentes (o editor de texto).

## Boas-vindas do adulto (proposta Família 1.8a, 04/12/2026)

⚠️ A tela é HISTÓRICA (desde o lote 7 da Mesa são três passos; ver a seção do alto). A gravação,
`server/welcome.ts` e quem chega lá continuam valendo.

"Cada adulto usa sua conta, completa o nome do certificado e escolhe seu apelido público. A
pergunta de boas-vindas organiza o Início sem obrigar a cadastrar criança."
- **Tela:** `app/boas-vindas/` (fora do grupo `(app)`, protegida no `proxy.ts`): nome e sobrenome
  (privados, certificado), apelido público (a régua `adultNicknameIssue` do core, a mesma do Auth,
  confere antes do envio) e "Por onde você quer começar?" quando não há destino de retorno.
  A escolha é opcional. Consulte a seção de boas-vindas do lote 7 para os destinos.
- **Quem chega lá:** o `(app)/layout.tsx` lê `GET /auth/me/public-identity`
  (`server/public-identity.ts`, somente leitura, 2,5 s) na conta adulta própria e manda para
  `/boas-vindas` quem está sem apelido (inclusive o moderado). Auth fora: segue sem mandar.
- **Gravação:** `POST /api/familia/boas-vindas` (`server/welcome.ts`, fábrica testável): sessão
  própria (suporte, perfil e Kids 403) → conta da página em `x-sz-viewer` (ausente/diferente: 409
  `SESSION_CHANGED`, antes de qualquer gravação) → corpo estrito → `PATCH /auth/me` só se o nome mudou (antes:
  o Auth confere o apelido contra o nome ATUAL) → `PUT /auth/me/public-identity` → `next`
  (destino definido em `src/lib/welcome-next.ts`). Erro do upstream volta só
  com código e frase.
- **Mudar depois:** cartão "Você no Sistema Zero" no Resumo de Minha família
  (`components/familia/parents/public-identity-card.tsx`).
- Provas: `tests/welcome.test.ts` e `tests/welcome-browser.mjs` (1280 e 390 px).
  `WelcomeClient.viewerId` vem da sessão que abriu o formulário. Trocar o cookie em outra aba
  não autoriza salvar nome ou apelido do formulário anterior na nova conta.

## Entregar o aparelho à criança (proposta Família 1.7, 04/12/2026)

"Abrir o Kids do Theo" bloqueia a área adulta no aparelho compartilhado, também nas abas abertas;
voltar exige o adulto entrar de novo; nada de segredo na URL.
- **Botão:** `components/familia/parents/kids-handoff-button.tsx` (`KidsHandoffButton`, na casca
  `parent-shell.tsx`: "Abrir o Kids de <nome>" na página da criança, "Ir para a área da criança"
  no resto). Confirma num diálogo antes de qualquer pedido.
- **Servidor:** `POST /api/familia/entregar-aparelho` (`server/device-handoff.ts`, fábrica testável
  sem `server-only`; a rota compõe com o shell). Ordem: sessão → suporte 403 → sessão regular do
  responsável → documento (`x-sz-session`) 409 → corpo estrito → endereço do Kids (sem ele 503
  `KIDS_UNAVAILABLE` e a sessão adulta NÃO fecha) → guarda da criança no diretório do Auth (fora
  da guarda 404) → revoga a sessão no Auth e apaga os cookies (sem confirmação 503
  `SESSION_REVOKE_FAILED`, sem endereço) → `{kidsUrl}` = `/login/aluno?perfil=<uuid>&next=<aula>`
  do Kids (o `next` passa por `requestedStudyDestination`). O perfil não é credencial: no Kids vale
  a autorização do aparelho ou o código de Aparelhos.
- **Abas abertas:** `lib/family-lock.ts` avisa por `BroadcastChannel` (com o id da aba: o canal
  entrega também ao ouvinte da própria aba, que iria para `/bloqueado` em vez do Kids) e por uma
  marca no `localStorage` (evento `storage`). `FamilyLockListener`, montado no `(app)/layout.tsx`,
  leva cada aba a `/bloqueado` (`(auth)/bloqueado`, pública; com sessão de novo, vai ao Início). O
  aviso não é a trava: a sessão já foi revogada e toda chamada daquelas abas volta 401.
- **Escopo adiado (regra da proposta "os caminhos substituídos saem depois do aceite"):** a sessão
  parental do Kids (`kids.parent`), o `isParentArea` do proxy, o `parentOnly`/`parentLearning` do
  `kids-bff-policy`, a emissão no Auth e o ramo parent do `kids-access-policy` do gateway só saem
  depois que Conta/Planos (Etapa 2) e cursos para pais, certificados e dúvidas (Aprender, 1.8 e
  Etapa 3) estiverem no Família.
- Provas: `tests/device-handoff.test.ts` (matriz da rota), `tests/kids-handoff-button.test.tsx`
  (diálogo, pedido, aviso, recusa) e `tests/device-handoff-browser.mjs` (Chromium, duas abas: a
  que entrega abre o Kids só com `perfil` e `next`; a outra cai em `/bloqueado`).

## Minha família: a área dos pais (proposta Família 1.6, 04/12/2026)

A gestão dos filhos saiu do Kids (`community-kids/src/app/pais/**`, por `git mv`) e mora aqui, na
sessão REGULAR do Família (o `sid` da conta adulta, sem o `kids.parent` de 12 h). A régua de quem
porta o responsável é a do member-shell (`readParentSession`, seção de lá).
- **Páginas** (`app/(app)/minha-familia/`): Resumo (`page.tsx` + `parents-client.tsx`), `criancas`
  (os cartões), `criancas/nova` e `nova-crianca` (cadastro), `crianca/[id]` (abas Progresso,
  Aparelhos, Limites, Jogo e Perfil; `childTabOf` aceita o antigo `acesso`), `responsaveis`,
  `duplas`, `recados` (HISTÓRICO: desde o lote 6 é 308 para `/recados`; as conversas de cada
  filho com a equipe e os pedidos de ajuda, o `ChildrenHelp` que era da Ajuda dos pais do Kids), `oficinas`, `acompanhamento` (só redireciona
  links de e-mails antigos para o Progresso) e `confirmar`. Endereços em `parent-routes.ts`
  (`PARENT_SECTIONS`, `childHref`, `NEW_CHILD_HREF`...). A casca é `_components/parent-shell.tsx`:
  navegação interna (Resumo, Crianças, Responsáveis, Recados, Oficinas) e a entrega do aparelho
  (`KidsHandoffButton`, seção 1.7); o menu do app continua o da moldura.
- **BFF:** `app/api/familia/**` (o antigo `api/parents/**`, atalhos de 1 a 3 linhas sobre
  `shell.routes.*`, embrulhados com `requireParentGateAccountOnly` de `server/parent-gate.ts`) e
  `app/api/study/grants/**`. A guarda de cada criança é conferida no Auth; perfil de criança e sessão
  de suporte não passam no portão. As rotas de entrada da criança
  (`api/study/{device,enter,redeem,prepare,profile,session,leave}`) ficaram no Kids.
- **Confirmar a identidade (step-up):** ⚠️ HISTÓRICO no que diz de "leva a" (desde o lote 7 é o
  diálogo `useConfirmarQueEVoce`, seção do alto; a página ficou como reserva). Ação sensível que recebe `PARENT_REAUTH_REQUIRED` leva a
  `/minha-familia/confirmar?next=` (senha ou código por e-mail; `safeConfirmNext` só aceita caminho de
  `/minha-familia` ou `/conta`, nunca o próprio confirmar). Rotas `api/familia/confirmar` e `/codigo` (`server/session-step-up.ts`, factory
  `createSessionStepUpRoutes` do member-shell → `POST /auth/session/step-up[/request]`), que
  regravam os tokens da MESMA sessão.
- **Sessão do documento:** o layout de `minha-familia` emite `<meta name="sz-session">` e monta
  `FamilySessionBoundary` (a aba aberta com outra conta para de gravar) e `KidsOriginProvider`.
- **Ponte para o Kids: saiu (#32, 05/12/2026).** Os cursos para pais, a assinatura e o aceite do
  convite moram aqui; `PARENT_COURSES_HREF` = `/aprender`, `parentCourseHref` = `/cursos/<slug>`,
  `FAMILY_PLANS_HREF` = `/conta/assinar`. A página `app/(app)/kids/[...destino]` só leva links
  antigos `/kids/pais/...` ao lugar novo (`lib/kids-bridge-redirect.ts`, teste
  `tests/kids-bridge-redirect.test.ts`). O endereço do Kids (`server/kids-url.ts`,
  `KIDS_COMMUNITY_URL`) continua para a entrada da criança e o jogo publicado.
  `useKidsOrigin`/`kidsPlayUrl` dão o jogo publicado da criança no Kids.
- **Cartão do jogo:** o `GameCardDialog` (member-shell, `brand` = a logo do Família, link absoluto do jogo no Kids)
  imprime só o cartão
  (`@media print` com `body[data-print="game-card"]` no `globals.css`).
- ⚠️ **Pendências registradas:** a variável `KIDS_COMMUNITY_URL` precisa ser criada no serviço
  `community` do Railway (e o `COMMUNITY_URL` no `community-kids`) antes de entrar em
  `.railway/variables.ts`; sem visão de suporte na área dos pais do Família (a sessão de suporte é
  recusada); o aparelho da criança por código (Aparelhos) ou pela entrega do aparelho (1.7); o convite de responsável ainda é aceito no Kids; planos seguem no Kids, e os
  cursos para pais já abrem no Família (seção do alto), com a venda ainda no Kids.
- Testes: `tests/` do pacote (os da área dos pais vieram do Kids; `test-setup.ts` é o preload do
  happy-dom, ligado no `bunfig.toml`).

## Cinco destinos e endereços novos (proposta Família, 03/12/2026)

"Cinco destinos no sistema Família, no computador e no celular. Conta e Ajuda ficam sempre à mão."
- **Endereços:** fonte única em `src/lib/familia-routes.ts` (`FAMILIA_ROUTES`, `trilhaHref`,
  `etapaHref`, `maestriaHref`). Mudaram de lugar (`git mv`): `/cursos` → `/aprender`, a trilha →
  `/aprender/trilhas/<trilha>`, `/certificados` → `/aprender/certificados`, a etapa da Jornada →
  `/criar/jornada/etapa/<posto>`, as Maestrias → `/criar/jornada/maestrias[/<área>]`, o quadro das
  ferramentas (o antigo `/criar`) → `/criar/ferramentas`, o Mural adulto → `/criar/mural`,
  `/perfil` → `/conta`, `/compras` → `/conta/compras`. O curso e as aulas (`/cursos/<curso>`) NÃO
  mudaram. Os antigos respondem 308 (`FAMILIA_REDIRECTS` → `redirects()` do `next.config.ts`, que
  mantém método e consulta, como o `?thread=` do Mural). `/criar` é uma página que redireciona para
  a Jornada (não entra na tabela de 308, para não ficar guardado no navegador).
- **Menu** (`components/community/nav.ts`): `NAV_ITEMS` = Início, Aprender (acende também em
  `/cursos` e `/oficinas`), Comunidade, Criar jogos (acende em `/criar/*`, nas ferramentas e no
  `/progresso`) e Minha família; `FOOTER_ITEMS` = Conta e Ajuda, no pé do menu lateral;
  `PROFILE_LINKS` = Recados (com os não lidos), Oficinas ao vivo, Arquipélago (só liberado),
  certificados, avatar, espaço 3D e compras, no menu do perfil. No celular: cinco abas
  (`shortLabel` "Criar" e "Minha", com o nome inteiro no `aria-label`), sem "Mais"; Conta e Ajuda
  entram no menu do perfil da barra do topo. O ponto amarelo na foto avisa recado novo
  (`recados-badge.tsx`).
- **Criar jogos:** três abas de página (`components/familia/criar-tabs.tsx`): Jornada
  (`criar/jornada/page.tsx`, o mapa, o próximo passo, "Antes de começar" e as Maestrias abertas, que
  saíram do Aprender), Ferramentas e Mural. A alternância "Acompanhar o filho" entra com a área da
  família (etapa 1.6).
- **Minha família** (`/minha-familia`): a área dos pais, que veio do Kids no 1.6 (seção própria
  abaixo).
- **member-shell:** `creatorPostHref`/`creatorMasteryHref` dão os endereços novos na pele adulta; o
  "gerenciar" do mini checkout adulto vai a `/conta/compras`. O que o member-shell ainda manda para
  `/perfil` (retorno do avatar) e o Mural adulto pelo slug passam pelo 308.
- Testes: `tests/familia-routes.test.ts` (tabela, toda página de destino existe e a antiga não) e o
  bloco "o menu do Família" de `tests/menu-recolhivel.test.tsx`.

## Tema do Família: página clara, menu marinho (proposta Família, 03/12/2026)

O visual segue as telas da proposta (`docs/propostas/sistema-zero-familia-2026-12-03/telas/`) e
substitui o "Estúdio à noite" (as seções de 25/10/2026 abaixo são HISTÓRICAS no que dizem de
cor, faixa e fonte).
- **Camadas:** paleta (`--sz-*`, gerada no `ui`) → aliases `--sz-community-*` → papéis do público
  `--sz-familia-*` (`@sistemazero/ui/system-familia.css`, sob `data-sz-system="familia"` no
  `<html>` do `layout.tsx`) → tokens do app no `globals.css`. Não existe mais `--noite`,
  `--noite-2`, `--palco` nem `--font-pixel`; o escuro chama `--escuro` e segue a paleta escolhida.
- **Fontes:** Nunito (texto, `--font-sans`) e Baloo 2 (títulos, `--font-display`), as mesmas do
  Kids (`lib/lesson-fonts.ts`, carregadas para o app inteiro). `--font-rotulo` (rótulos curtos,
  números) é a Baloo. Saíram Atkinson, Bricolage e Silkscreen.
- **`sz-band`** é o cabeçalho CLARO da página (título escuro, sem grade de pontos). **`sz-palco`**
  continua o destaque escuro: redefine os tokens semânticos do subárvore e troca os acentos
  (`--menta`, `--dourado`, `--laranja`, `--rosa`) pelos vivos; fora dele os acentos são os tons
  fundos com 4,5:1 sobre o fundo e o cartão. O sobretítulo no palco é amarelo (`--cta`).
- **Moldura:** menu lateral marinho com o item ativo na pílula azul (`--menu-ativo`,
  `--menu-ativo-tinta`); barra do topo do celular e barra pública (`PublicTopBar`) CLARAS, com a
  logo `surface="claro"`; abas de baixo escuras com o ativo amarelo e largura pelo nome. As abas
  de Criar jogos têm o sublinhado azul. As telas de recado (404/erro) usam a página clara.
- **Títulos:** o template é `%s | Sistema Zero Família`; página não repete o sufixo.
- Depois de mexer no `globals.css`: `bun run lesson-theme:gen` na raiz (e rode o Biome ANTES, ou o
  arquivo gerado deixa de bater). Contratos: `ui/tests/system-familia.test.ts`,
  `ui/tests/community-kids-theme.test.ts`, `ui/tests/lesson-theme.test.ts`.

## Sem telas de instituição (proposta Família, 03/12/2026)

Decisão da dona (fonte: `docs/propostas/sistema-zero-familia-2026-12-03/index.html`): não existe mais
o produto de instituições. A futura "Escola" será um sistema próprio, feito depois.
- **Saiu daqui:** a área das instituições (`/instituicao/**`, `components/institution/`,
  `lib/institution-area.ts`, `server/institution-area.ts` e os 14 atalhos de `api/instituicao/**`),
  o convite para trabalhar numa instituição (`/convite/instituicao`, `api/convite/**`,
  `lib/institution-invitation.ts`, `server/institution-invitation*.ts`, com o único cadastro aberto
  da comunidade), o item do menu (`institutionNavItem`, a leitura das áreas no `(app)/layout.tsx`),
  `'/instituicao'` no `proxy.ts` e o `?voltar=` do login (`safeReturnPath` e os dois avisos): o
  login volta a levar sempre ao Início. Os testes dessas telas saíram junto.
- **Fica parado, sem tela:** o serviço `packages/institutions`, os contratos de
  `@sistemazero/core/institutions`, as rotas de instituição da borda, os vínculos de instituição do
  Auth (a claim `inst`, que o member-shell ainda lê em `SessionUser.institutions`) e o código dos
  murais de instituição no Hub (que responde "indisponível" a todo espaço de instituição).
- Teste: `tests/menu-recolhivel.test.tsx` (o menu sem a área, o proxy sem o prefixo e o login sem o
  `voltar`).

## Sem compra de protetor de sequência (28/11/2026)

A compra com moedas saiu do servidor para os dois públicos (Famílias e Escolas, lote 3; o members
responde 410). Em Seu progresso, "Comprar protetor com moedas" e a rota
`api/members/gamification/streak-freeze/buy` foram apagados; os protetores já guardados e a pausa
continuam.

## Molda Cenários: a oficina de cenários 3D (16/11/2026)

`/molda/cenarios` monta o mesmo `CenariosClient` do member-shell que o Kids (mundos, cenários e
bibliotecas de modelos guardados na conta). Quem decide se abre é o members (`CENARIOS_MODO`; hoje
só a equipe): sem acesso, 404. É rota de tela cheia como o `/molda` (sem a moldura da
comunidade), e a seta do topo volta ao Molda. API em `app/api/cenarios/[...caminho]/route.ts`
(`shell.routes.cenarios`); `globals.css` importa `oficina-regras.css` depois do `molda.css`;
`transpilePackages` com `@sistemazero/molda-cenarios`, `-core` e `-motor`. Sem item no menu
enquanto for só da equipe. Detalhes no CLAUDE.md do member-shell.

## Aula idêntica ao Kids, 31/10/2026

A apresentação da aula vem de `member-shell/components/lesson-ui`: blocos, quiz, mascote,
lista de aulas, avaliação, celebração e botão de voltar. O Zappy usa o mesmo player ediSVG
ligado ao estado real do botão Ouvir. Economia de dados e movimento reduzido preservam a
reserva estática. Não criar uma segunda apresentação adulta desses elementos.

O tema canônico mora em `ui/src/styles/creator-theme.css`. O gerador `lesson-theme.mjs`
compõe `globals.generated.css` com seletores mutuamente exclusivos: a aula recebe o tema
Kids e a navegação de volta restaura o tema adulto, sem efeito React que troque o documento.
Dev/build conferem que a saída está atualizada. Após editar qualquer fonte, executar
`bun run lesson-theme:gen` na raiz. Nunito e Baloo usam carregamento sob demanda.
Identidade, acesso, rascunhos e divulgação continuam usando a conta e o público adultos.
Recursos de aula e ediSVG são sincronizados localmente antes de dev/build, sem buscar
arquivos de outra aplicação.


> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Next.js, React, Tailwind,
> jose, Zod, etc.) — não confie só na memória; APIs mudam (ex.: `middleware`→`proxy` no Next 16). Para
> **pesquisa, exploração e entender padrões**, use o **MCP do Octocode** em repositórios GitHub
> relevantes. Faça certo e atualizado — não "de cabeça".

Guia operacional da **área do aluno / comunidade** (full-stack). Leia antes de editar.

## O que é

App que o **aluno** acessa: login/recuperação de senha, **meus cursos** (consumo dos cursos
via members — módulos, aulas em blocos, progresso), **todos os cursos** (`/cursos` — catálogo
com cadeado), **perfil** (nome/telefone/**foto** + trocar senha) e **minhas compras**. Front-end
**Next.js 16 (App Router) + React 19 + Tailwind v4**; o back-end é um **BFF** que **chama o API
Gateway** (NUNCA os serviços direto). Visual na paleta do Pen, com os temas **Padrão** e **Pink**
(ver §Tema; o claro/escuro herdado do `comunidade-sistema-zero` saiu em 11/09/2026). Porta **3007**.

> Estado: **MVP da área do aluno** (login/logout, esqueci/definir senha — mesma página serve o 1º
> acesso pós-compra —, home na RAIZ `/` com grid de cursos, `/cursos` "Todos os cursos" com lock →
> página de vendas, curso com módulos/aulas, player de aula com blocos polimórficos + anexos
> (download autenticado com **marca d'água do e-mail do aluno** em PDF/imagem — bucket R2 privado) +
> concluir + navegação, perfil (a foto é a do avatar 3D; o upload saiu da tela em 18/10/2026), compras, **classificação do curso** —
> fluxo Udemy de 5 modais, ver Contratos — e **bloco e-book = LIVRO 3D interativo**
> (react-three-fiber + pdf.js; PDF privado com marca d'água, ver §E-book)). A COMUNIDADE
> (feed/fórum/etc.) é fatia futura.
>
> **Moldura (o "Estúdio à noite", 25/10/2026, ver §Estúdio à noite):** do `lg` para cima, o **menu
> lateral escuro** (`community-nav.tsx`, `CommunitySidebar`): logo, os seis destinos com ícone E texto
> (Início, Cursos, Criar, Oficinas, Comunidade, Ajuda — `nav.ts`), **Recados** com o selo de não lidos e,
> no pé, o cartão da pessoa (foto com o anel da etapa, nome, etapa) que abre o menu do perfil. Abaixo
> do `lg`, a **barra do topo** (logo, Recados, foto) e as **abas fixas embaixo**: Início, Cursos, Criar,
> Comunidade e **Mais** (Oficinas, Recados, Seu progresso, Ajuda, perfil, avatar, espaço, compras). Seu progresso, Meu avatar 3D, Meu espaço 3D, Meu perfil,
> Compras e Sair vivem no **menu do perfil** (`user-menu.tsx`; regras de exibição em
> `lib/user-display.ts` — nome → handle do e-mail → "Membro"/"M"). NÃO existe rota `/home` (a home É
> a raiz). A imagem da pessoa é a **foto do avatar 3D** (`PersonAvatar`, como no Kids): o layout do
> grupo `(app)` a busca com `getAvatarReadonly()` (claims não carregam foto); sem avatar, iniciais.

> ⚠️ **EXTRAÇÃO 06/2026 — `@sistemazero/member-shell`:** todo o BFF (sessão/gateway/refresh/
> mídia/marca d'água/clients), as libs puras, os componentes de DOMÍNIO (player, blocos, quiz,
> ebook 3D, anexos) e a LÓGICA dos route handlers vivem agora no
> **[`packages/member-shell`](../member-shell/CLAUDE.md)** — compartilhados com o
> `community-kids`. Aqui ficam: `src/server/shell.ts` (`createShell({ cookieBase: 'sz_member',
> audience: 'adult' })`), SHIMS nos paths antigos (`src/server/*`, `src/lib/*` re-exportam do
> shell — páginas seguem importando `@/...`), `route.ts` de 1-3 linhas sobre `shell.routes.*`,
> `proxy.ts` (config + matcher literal), componentes de IDENTIDADE e o globals.css. As regras de
> segurança descritas abaixo CONTINUAM valendo — a implementação só mudou de endereço; fix de BFF
> agora pousa no member-shell (e roda nos dois apps). Os testes das libs/BFF moveram p/ lá
> (`packages/member-shell/tests`); aqui ficou `tests/cookies.test.ts` (trava os nomes
> `sz_member_*`). Dockerfile copia o `boot-check.mjs` DO member-shell; railway.json e ci.yml
> incluem `/packages/member-shell/**` como gatilho de deploy deste app.

## Oficinas ao vivo na comunidade adulta (cursos ao vivo, 14/10/2026)

Os cursos ao vivo (`docs/plans/2026-10-14-cursos-ao-vivo-design.md`) valem nas duas plataformas,
pelo `audience` do curso. A sala e as regras moram no member-shell (§"Cursos ao vivo" de lá); aqui
estão as portas:

- **Páginas**: `/oficinas` (`LiveCatalog skin="adult"`: as turmas em que a pessoa tem vaga; nada de
  divulgação em outra tela; ⚠️ desde 18/10/2026 o `SKINS.adult` do member-shell usa a classe
  `sz-card-sm` e o token `--topo` DESTE app: renomear um deles derruba o cartão) e `/oficinas/aulas/[id]` (`live-room-client.tsx`: o `LiveClassroom` com
  a aula do encontro no slot, `LessonBlocks` de sempre, dentro de `sz-aula-adulto`). Atualizar a
  aula é RELER o JSON (`useLiveLesson`), nunca `router.refresh()`. O bloco Estúdio é o projeto ao
  vivo, SEM o Mural (`publishToMural` fica desligado). Item **Oficinas** no menu lateral (`nav.ts`; no celular, em Mais).
- A página lê a sala e a aula no servidor (`loadLiveRoomInitial`, só leitura: o primeiro quadro já
  é a sala com a aula) e a aula ainda fechada para a vaga (`LIVE_LESSON_CLOSED`) vira a espera
  gentil `LiveLessonClosed`, nunca erro.
- **BFF**: `api/live/[...path]` (`shell.routes.live`, a mesma lista do Kids),
  `api/live/sessions/[id]/preview` (o jogo do Estúdio da sala num documento temporário do R2
  privado) e `api/live/camera-assets/[asset]` (os fundos da câmera). `/oficinas` nos
  `protectedPrefixes` do `proxy.ts`.
- ⚠️⚠️ **`next.config.ts`**: SÓ a rota `/oficinas/aulas/:id` libera `camera`, `microphone` e
  `display-capture` para `(self)` e acrescenta `https://*.r2.cloudflarestorage.com` ao `frame-src`;
  a regra vem DEPOIS da geral, e a chave repetida vence (doc do Next). O resto do app segue com a
  câmera e o microfone fechados. Por isso a sala se abre e se deixa por navegação COMPLETA (`<a>`):
  os cartões da agenda e o "Voltar às oficinas" já são `<a>`.
- **`globals.css`**: `--sz-lesson-stage-top` (3.9rem: abaixo da barra compacta do topo, que a sala
  tem em toda largura, sem menu lateral nem abas), a reserva da barra da chamada no `<main>`
  (`--sz-live-bar-height`) e o fundo alternativo em volta da transmissão fixa.
- Teste: `tests/live-room.test.ts` (os cabeçalhos da sala e do resto, as rotas e a pele adulta).

## Tema: a paleta do Pen, e a COR escolhida pela pessoa (17/09/2026)

O visual segue as telas-modelo do Pen (`esboço plataforma.pen`, quadro "Paleta"): **um fundo só por
página** e uma âncora escura. ⚠️ Desde o "Estúdio à noite" (25/10/2026) a âncora é o **menu
lateral** (computador) ou a barra do topo com as abas (celular), e o escuro é FIXO (`--noite-*`, não
segue a cor escolhida): ver §Estúdio à noite. Não existe claro/escuro.

⭐ **Desde 17/09/2026 a cor principal é escolhida por CADA PESSOA, em Meu perfil**, entre seis
swatches curados (`@sistemazero/core/palette`: `blue teal green orange pink purple`), e a cor da
casa é o **azul**, igual em todo o ecossistema — o verde `#0B7A54` deixou de ser o padrão do
adulto e virou um dos swatches. O antigo par Padrão⇄Pink não existe mais.

- **Tokens** (`globals.css`): os primitivos `--pen-*` e `--topo-*` continuam com os MESMOS nomes
  (são contrato do `ui` e do member-shell), mas deixaram de ter valor próprio: hoje cada um é um
  alias de `var(--sz-community-*)`, que vem do `@sistemazero/ui`. ⚠️ **Não existe mais um
  hexadecimal de paleta neste arquivo** — os 29 que havia saíram, e um contrato varre todo valor
  que o gerador produz (`packages/ui/tests/community-kids-theme.test.ts`). Valor novo nasce no
  registro de `packages/ui/src/tokens`. ⚠️ **`--pen-sucesso`/`--pen-alerta` NÃO seguem a cor** (são
  ESTADO) e por isso seguem literais aqui: sob a paleta rosa, o ✓ de aula concluída e a resposta
  certa do quiz continuariam verdes.
- **Sem `next-themes`.** A biblioteca saiu em 17/09/2026, junto com o `data-tema`: o valor dela era
  do APARELHO (localStorage) enquanto a preferência é do PERFIL, e o script de "no-flash" dela lê um
  armazenamento que o servidor não enxerga. Hoje a cor chega por **`data-sz-palette` no `<html>`**,
  emitido pelo layout raiz a partir de um espelho em cookie que o proxy do member-shell hidrata
  antes do render (ver o CLAUDE.md de lá). O seletor é o `PalettePicker`, em Meu perfil.
- ⚠️ **`@custom-variant dark (&:is(.dark *))` FICA:** sem ela o Tailwind v4 volta ao
  `prefers-color-scheme` e os `dark:` do `@sistemazero/ui` e do member-shell passariam a seguir o
  modo escuro do sistema operacional. Como não existe `.dark` em lugar nenhum, eles ficam inertes.
- **Botões:** o override `button/a.bg-primary.text-primary-foreground` (FORA de camada, para vencer
  as utilitárias do `Button`) é a pílula chapada do Pen. `.sz-btn-gradient` virou a mesma pílula e
  mora em `@layer components`: o `h-*`/`px-*` de quem usa voltou a valer (a armadilha que o kids
  já tinha corrigido). `--radius: 1.25rem` e `--shadow-sm` zerado deixam o cartão plano.
- **Aula:** `.sz-app:has(.sz-aula-adulto)` troca o chão da página para o alternativo. Sob
  `.sz-aula-adulto`, os ganchos `sz-lesson-*` do member-shell viram cartões brancos, com regras
  FORA de camada (mesmo motivo do kids). Só o bloco de TEXTO vira cartão (`> div > .lesson-prose`),
  porque quiz, materiais e recado já trazem o deles; o cabeçalho da seção abre o cartão do texto.
  ⚠️ Desde 18/09/2026 esse cabeçalho é o da PÁGINA ("nome da aula · nome da seção", com o índice ao
  lado): o player parou de renderizar o `<h1>` e o índice saiu da `sz-lesson-toolbar`, que ficou só
  com "O que falta para concluir".
- **Materiais da aula:** o `MaterialsBlockView` do member-shell é compartilhado com o Kids;
  `globals.css` mantém a linha sóbria e veste a ação explícita “Baixar” à direita sem criar
  outro botão dentro da linha clicável.
- **Avatar da barra:** sem foto, o `UserAvatar` do member-shell é tinta escura sobre verde a 15%, e
  as iniciais sumiam na barra escura. O botão do menu aplica `[&>span]:bg-primary
  [&>span]:text-primary-foreground`: o seletor de filho vence as classes do componente
  compartilhado, que o menu suspenso (fundo branco) continua usando como estão.
- **Estúdio e Pinta dentro da aula:** o `:root` declara os `--sz-tool-*` (fundo e ação dos dois
  temas); no escuro próprio do Estúdio (`[data-sz-theme="dark"]`) eles voltam a `initial`.
- **Logo (desde 03/12/2026):** `SystemLogo system="familia"` do `@sistemazero/ui/system-logo`, a
  assinatura oficial do Sistema Zero Família servida de `public/marca/` (cores fixas da marca, não
  seguem o tema). Os arquivos de `public/marca/`, os favicons PNG e o `src/app/favicon.ico` são
  gerados por `bun scripts/marca/gerar-icones.ts` a partir de `packages/ui/assets/marca/`; não edite
  as cópias (o teste `ui/tests/system-brand.test.ts` compara byte a byte). Usam: `auth-split-shell`,
  `community-nav` (menu e barra do celular), `public-top-bar`, `status-screen` e `/validar/[id]`.
  O texto abaixo é HISTÓRICO (a logo antiga deste app).
- **Logo (histórico):** `@sistemazero/ui/brand-logo` (`<BrandLogo fundo="escuro" | "claro">`) é a logo oficial
  em SVG EMBUTIDO, gerada a partir de `public/logo_dark.svg`/`logo_white.svg` (que continuam lá,
  e são a fonte dos caminhos). ⚠️ Ela MUDOU DE ENDEREÇO em 18/09/2026 (era
  `components/community/brand-logo.tsx`): virou componente compartilhado quando os painéis
  internos e o /admin do funil trocaram a wordmark antiga pela oficial. Por
  `<img>` o CSS não alcança o degradê do ZERO, e no Pink ele fica rosa (decisão dela, 11/09). As
  cores são os tokens `--logo-zero-{escuro,claro}-{de,ate}`; as letras de "SISTEMA" não seguem o
  tema. Não edite os caminhos à mão: regenere a partir dos SVGs se a marca mudar.
- **Conferência visual** (o app exige banco e login): `tmp/`, fora do git, tem `compila-css.ts`
  (pipeline real; rodar DE DENTRO do pacote), `renderiza.tsx` (as páginas reais dentro do layout
  real, com stubs; um HTML por página, `?tema=pink`), `servidor.ts` (:4802) e
  `auditoria-contraste.js`. Medido em 11/09: todo texto habilitado passa (4,5:1; 3:1 no grande)
  nas oito páginas, nos dois temas.
- ⚠️ O admin (`globals.css` próprio), o `@sistemazero/ui` e o member-shell NÃO mudaram.

## A Jornada do Criador no Estúdio à noite (26/10/2026)

As telas do currículo voltaram ao visual da casa (o desenho aprovado da etapa, agora com o palco
escuro). Peças em `components/community/journey/`: `creator.tsx` (as telas), `stepper.tsx`
(`JourneyStepper` e `StageMedal`, que saíram do `progress-client`) e `unlock.tsx` (`UNLOCK_TILES`,
que saiu da página da etapa). Nomes: **Cursos da trilha**, Missão, Poderes, Extras.

- **`/cursos/etapa/[id]`** = `AdultCreatorTrail`: faixa `sz-band` com a borda da cor da etapa,
  "Etapa N de 8 · gênero", o cartão "Para concluir a etapa" (cursos da trilha, missão e
  `minimumPowers` Poderes, nunca "3"), "Nesta etapa você ganha" com as capacidades REAIS da etapa
  (`normalizeJourney(journey).stages[].capabilities`, chave = `level`; capacidade sem cartão é
  ignorada) e a próxima etapa ou a Lenda; a fita; os cursos da trilha em linhas; a missão (chips
  2D, 3D, "Sem nota"); os Poderes em grade (6 e "Ver todos"); os extras; "Publicar no Mural é
  opcional". `god`/`lenda` vão para `/maestrias`; posto desconhecido é 404.
- **`/cursos`**: no palco, `AdultCreatorStepper` (a régua com a Lenda levando às Maestrias) e
  `AdultCreatorNextStep`. **`/progresso`**: o mesmo no bloco `sz-palco`. **Início e Criar**:
  `AdultCreatorNextStep` (as páginas leem o catálogo também, para o curso que ainda não está em
  Meus cursos).
- **`/maestrias`**: `AdultMasteryHub` (um `sz-card` por área, `sz-num` por nível, o botão do que
  fazer ou o cadeado com a trilha que abre a área). **`/maestrias/[areaId]`**:
  `AdultMasteryHowItWorks` + `AdultMasteryArea` (níveis em `<details>`, o atual aberto).
- **Aula 423**: os dois recados (trava sequencial e Jornada) são `sz-card` com o `sz-btn`, sem as
  classes do Kids. Os objetivos do projeto (`sz-lesson-objectives*`) ganharam regras sob
  `.sz-aula-adulto` no `globals.css`.
- ⚠️ Frase em `sz-chip` (o motivo do cadeado) leva `h-auto whitespace-normal`: o chip não quebra
  linha e "Abre depois dos cursos da trilha Explorador(a) de Mundos" passava da tela a 390 px. A
  régua das etapas tem `relative` e `contain: inline-size` (rola por dentro sem empurrar a página).
- ⚠️ **A trava das etapas (pedido dela, 26/10/2026, a mesma do mapa do Kids):** na régua
  (`AdultCreatorStepper`, `JourneyStepper` com o estado `bloqueada`), a etapa que a pessoa ainda
  não alcançou fica cinza, com o cadeado e "Ainda bloqueada" para o leitor, e NÃO é link; a Lenda
  só leva às Maestrias quando alcançada. `/cursos/etapa/<nível>` passa por `AdultCreatorPost`: a
  etapa trancada mostra "Esta etapa ainda está bloqueada", com "O caminho até lá" (o próximo passo
  da etapa atual) embaixo. A régua é `creatorStageOpen` do member-shell (a etapa atual, as
  concluídas ou conquistadas e a etapa em que o servidor já abriu um curso: compra avulsa,
  presente, acesso preservado; nessa, a frase diz que a etapa inteira abre depois). A EQUIPE
  (`isPrivilegedRole(session.role)`, nas páginas `/cursos`, `/progresso` e da etapa) abre tudo;
  numa sessão de suporte o papel é o da pessoa, então a trava vale. Com a Lenda trancada,
  `AdultMasteriesOpen` ("Você já pode começar uma Maestria") é o caminho até `/maestrias` quando
  uma área já abriu. A jornada histórica (sem currículo) não usa o estado novo.
- **Poder com 2D e 3D**: cada versão ganha o seu botão ("2D: Abrir de novo", "3D: Começar"; o
  cadeado diz o motivo por versão). As versões contam uma vez para a etapa, mas a pessoa pode
  fazer as duas. "Abrir de novo" só na versão que ela concluiu.
- **Etapa conquistada sem concluir tudo** (posto herdado, `earned` sem a lista completa): o
  cartão vira "O que você fez aqui", sem a barra, e a frase de cima é a do resumo
  (`creatorStageSummary`), nunca "Faça os cursos…" para quem já passou da etapa.
- Testes: `tests/creator-journey-screens.test.tsx`; o e2e roda com a prévia (ver abaixo).

## Jornada do Criador com currículo (25/10/2026)

Quando `AdultJourneyView.curriculum` existe, ele é a única autoridade dos postos e das
Maestrias. As descrições anteriores de etapas, trilhas por dificuldade e publicação obrigatória
aplicam-se apenas a políticas históricas sem `curriculum`. Não reconstruir progressão no cliente.

- `/cursos` mostra mapa, próximo passo e catálogo; `/cursos/etapa/[id]` recebe o `level` estável
  do posto e apresenta bases 2D→3D, missão, poderes e extras. O par abre as escolhas; promoção
  pede missão completa e 1 poder na Faísca, 2 nos demais. Publicação e extras são opcionais.
- `/maestrias` e `/maestrias/[areaId]` leem os seis caminhos do Members. Cada nível tem núcleo
  ou crédito validado, 2 oficinas distintas e projeto aprovado. Níveis em acordeões; o atual
  abre por padrão. Projetos são enviados por `evidenceId` de uma versão imutável já salva.
- As telas são deste app (seção de 26/10/2026 acima); do member-shell vem só a régua
  (`lib/creator-journey-presentation`). O adulto mantém PageBand/PageBody, palco escuro, bancada
  clara, fontes e mínimos de leitura do Estúdio à noite.
- Catálogo, curso e aula usam `careerLock` do servidor. `curriculum` no curso informa vínculo;
  `accessReason` explica compra direta, presente e acesso preservado. Acesso avulso não muda posto.
  Recados de bloqueio das Maestrias apontam ao nível e à área definidos no DTO, inclusive no
  acesso direto a uma aula. O Molda recebe faixas de ferramentas derivadas das três capacidades
  canônicas; políticas adultas históricas sem currículo mantêm Molda integral.
- Integração do Canvas de 26/10: manter o visual remoto de catálogo, criação e progresso e
  o ramo de currículo antes da projeção histórica. `toolStageTitle` informa o próprio posto
  que ensina a ferramenta quando há currículo; `ToolNotice` explica a liberação durante seus
  cursos, sem prometer a etapa seguinte. Pensa usa o par/cursos configurados, e a condição de
  curso avançado continua somente na política histórica. Os cartões de liberação contemplam
  também as duas faixas avançadas do Molda.
- `playwright.creator-journey.config.ts` valida componentes reais nas duas peles em 390/768/1440.
  A prévia isolada é `bun ../member-shell/qa/creator-journey-serve.ts` (127.0.0.1:4394), sem banco
  nem gateway. `qa/cache-creator-preview-fonts.ts` baixa somente fontes públicas para cache local
  opcional; os testes de produção usam as fontes do layout Next.

## Direção de arte adulta (18/10/2026)

O público são **adultos iniciantes** que querem criar jogos e projetos digitais (a definição do
Júlio). A proposta comercial de 18/10/2026 testa duas células com o mesmo curso: 50 a 70 anos e 30
a 55 anos (curiosos por jogos e tecnologia, pais, quem jogava videogame na infância). O desenho usa
o leitor mais exigente, o de 50 a 70 anos, como **régua de leitura** (letra, alvos, contraste,
rótulos com texto), sem nada que fale de idade ou exclua a outra célula. O desenho de referência é
o Canvas "Comunidade adulta · direção de arte" (todas as telas, desktop e celular); ele usa só o que
a plataforma já faz.

- ⭐ **Letra base de 18 px** (era 20 px até 26/10/2026; decisão dela: a página ficava inflada, com
  pouco conteúdo por tela no notebook). `html { font-size: 112.5% }` no `globals.css`: tudo que é
  `rem` (as páginas, o `@sistemazero/ui`, o player e os blocos do member-shell) cresce junto, sem
  bifurcar componente compartilhado. Menor letra permitida: **15 px** (`--text-xs` sobe para `0.85rem`; não
  use `text-[0.8rem]` ou menos; o `size="sm"` do `Button`, que usa `text-[0.8rem]`, é corrigido no
  `globals.css`). ⚠️ As telas cheias de ferramenta (`data-embedded`: Estúdio, Pinta, Molda, Pensa e
  o avatar; e o jogo público `/jogar`, por `data-sz-public-player`) voltam a 100% e ao `--text-xs`
  do Tailwind: são editores densos com medidas próprias. O Estúdio DENTRO da aula e da sala ao vivo
  segue a raiz de 18 px, como o resto da aula; a letra dos blocos é do editor (zoom + e −).
  ⚠️ Media query em `rem` continua medindo 16 px (`xl` = 1280 px), é regra do CSS, não da raiz.
  ⚠️ Medida em px no JS de componente compartilhado não cresce com a raiz: o vídeo flutuante da aula
  (`FLOAT_BAR_HEIGHT`/`FLOAT_FRAME` do member-shell) tem a barra e a moldura presas em px aqui.
- **Fontes**: Atkinson Hyperlegible Next (texto, `--font-sans`), Bricolage Grotesque (títulos,
  `--font-display`, `.sz-display`) e, desde 25/10/2026, Silkscreen (`--font-pixel`, só rótulos curtos de
  15 px ou mais: `sz-kicker`, `sz-num`, os números do palco), por `next/font/google` no layout raiz.
  Linha de 1.6.
- **Vocabulário de classes** (bloco "A PELE DA COMUNIDADE ADULTA" do `globals.css`): `sz-page`
  (largura e respiro), `sz-band` (a faixa do topo de cada página), `sz-kicker`, `sz-h1`…`sz-h4`,
  `sz-lead`, `sz-card`/`sz-card-sm`/`sz-soft`, `sz-btn` (+ `-outline`, `-quiet`, `-white`, `-sm`),
  `sz-iconbtn`, `sz-link`, `sz-chip` (+ `-ok`, `-acao`, `-aviso`, `-novo`, `-escuro`), `sz-num`,
  `sz-tile`, `sz-label` (⚠️ nunca `sz-bar`: é a barra de ferramentas do Estúdio, no mesmo CSS) e, do
  "Estúdio à noite", `sz-palco`, `sz-hud` e `sz-mira` (ver §Estúdio à noite).
  Botão é retângulo de cantos de 14 px e 50 px de altura (2,8rem); desde 25/10/2026 o `sz-btn` é o AMARELO com
  degrau (ver §Estúdio à noite); o `[data-slot="button"]` do
  `@sistemazero/ui` segue a mesma forma (45 px, 2,5rem: alvo nunca abaixo de 44 px), só nas páginas da comunidade (o escopo é a raiz
  sem `data-embedded`, num `:where()` sem peso). Chip sempre com ícone ou palavra, nunca só cor.
  Tons: `--acao-tint` e `--sucesso-tint` por `color-mix`, `--aviso-tint` = o amarelo de superfície do
  `ui`, `--aviso-texto` um literal de tinta: ⚠️ nada de hexadecimal da PALETA aqui (o contrato do
  `ui` continua valendo). Foco: contorno de 3 px na cor de ação (`--ring`) na bancada; no palco
  (`sz-band`/`sz-palco`) o `--ring` é o amarelo (`--cta`), que passa de 3:1 sobre a noite.
- **Primitivos de página** (`components/community/page.tsx`): `PageBand` (kicker, título, lead,
  voltar, ações), `PageBody`, `BackLink`, `SectionHeader`. Cada página desenha a própria faixa de
  ponta a ponta e cuida da largura (`sz-page`): o `CommunityFrame` só dá a moldura antiga
  (`max-w-6xl`) à **aula** e à **sala ao vivo**, que são componentes do Kids e mantêm o layout.
- **Aula**: mesmo layout do player compartilhado; muda só a pele (rodapé com botões de 50 px,
  chips das atividades com fundo, a letra maior pela raiz). Nada de regra nova no member-shell.
- **Créditos do Zappy e do Pensa**: o cálculo mora no `core` (`resolveAiCredits(view, { audience:
  'adult' })`) e chega ao Pensa e ao Zappy do Estúdio pelo `audience`. O cartão fica em **Meu
  perfil** (seção "Créditos e voz", âncora `#creditos`), como o cartão da área dos pais no Kids; a
  página Criar só aponta para lá ("Quanto resta de créditos"). ⚠️ O painel (`ai-credits-panel.tsx`)
  conta em "créditos" e escreve o aviso de esgotado ele mesmo; o `meter` do core também fala em
  "créditos" e "o Zappy e o Pensa" (ver §Vocabulário).

## Estúdio à noite (25/10/2026)

Pedido dela: a comunidade adulta estava "sem vida, sem sal". A proposta é o Canvas "Comunidade adulta,
nova direção de arte" (todas as telas, computador e celular); a implementação ficou SÓ com o que a
plataforma já faz (as sugestões de recurso novo do Canvas ficaram de fora, decisão dela).

- **O conceito:** o **palco** escuro (descobrir e comemorar: a faixa do topo de toda página, a Jornada,
  o Mural, as ferramentas) e a **bancada** clara (ler e fazer: listas, aulas, formulários). Um
  **amarelo por tela** para a ação; progresso sempre à vista (barra em gomos, anel da etapa).
- **Tokens** (`globals.css`, bloco "ESTÚDIO À NOITE"): `--noite`, `--noite-2`, `--palco`, `--carta`,
  `--carta-2`, `--linha-escura`, `--texto-claro(-2)`, `--legenda-clara`, `--menta`, `--dourado`,
  `--laranja`, `--cta-degrau` são literais (os MESMOS do `theme-arcade.css` do funil adulto, `--cda-*`;
  nenhum é valor gerado pelo `ui`, e o contrato de lá continua verde). `--cta` (amarelo) e `--rosa` vêm dos
  tokens do `ui`; `--degrau-claro` é o `--sz-community-card-step`. O escuro NÃO
  segue a cor escolhida: ela vira o acento pessoal (`--primary`: links, selos, barra de progresso na
  bancada, filtro ativo do Mural; o filtro do catálogo é o chip escuro da noite). No palco o
  `--primary` vira a versão CLARA da cor (`--sz-community-action-light`, texto em cima na noite): a
  escura dava 2,9:1 sobre a carta. `--topo-*` aponta para a noite (é contrato do member-shell e do
  `cosmetics-adult.css`). `themeColor` do layout é o `--noite-2`.
- **`.sz-band` / `.sz-palco`:** em vez de pintar peça por peça, REDEFINEM os tokens semânticos
  (`--foreground`, `--card`, `--border`, `--muted(-foreground)`, `--link`, `--ring`, os tons
  `--acao/--sucesso/--aviso-*`, `--degrau-claro: transparent`) para o subárvore. Todo cartão, chip,
  link, campo e texto apagado lá dentro vira a versão escura sozinho. A grade de pontos fica no próprio
  `background-image` (⚠️ sem `::before`: não cria contexto de empilhamento, e os menus que abrem da
  faixa continuam por cima do conteúdo). Bloco escuro dentro da bancada = `sz-palco` + `rounded-*`.
- **Botões:** `sz-btn` = amarelo com degrau de 4 px (desce no `:active`, com `prefers-reduced-motion`
  respeitado); `sz-btn-outline` = branco com contorno e degrau na bancada, só contorno claro no palco;
  `sz-btn-white` = o claro com degrau para cima do escuro. O `Button` do `ui` (`[data-slot="button"]`,
  variante `default`) também vira amarelo, MAS só nas páginas da comunidade: a regra exclui a raiz com
  `.sz-aula-adulto`, `data-embedded` e `[data-sz-public-player]` (aula, sala ao vivo, ferramentas e
  jogo público são peças do Kids e seguem com a cor de ação). ⚠️ A regra mira o `data-slot`, nunca
  `bg-primary` solto: filtro ativo, bolha de conversa e selo usam `bg-primary` como acento. O degrau
  (box-shadow) apaga o `ring` do foco, então a mesma regra devolve o foco como `outline`; botão de
  escolha com `aria-pressed` (respostas da avaliação do curso) fica fora dela (seleção, não ação).
- **Peças novas:** `sz-hud` (o trilho do `ProgressBar` e do `Meter` em dez gomos por `mask-image`; o
  valor segue contínuo para o leitor de tela; menta no palco, acento na bancada, verde no `data-feito`),
  `sz-mira` (os cantos amarelos da capa em destaque, por dentro da moldura). `sz-num-acao` e
  `sz-chip-novo` são o amarelo ("você está aqui" = a cor do botão que leva lá).
  `.sz-progress` NÃO mudou: o member-shell usa no player da aula.
- **Moldura:** `CommunityFrame` monta `CommunitySidebar` + `CommunityTopBar` + `CommunityTabs`
  (`community-nav.tsx`); o `<main>` reserva a altura das abas abaixo do `lg`.
  ⭐ **Menu recolhível (27/10/2026, como o Kids):** nas telas de foco (`isFocusOnlyPath` do
  member-shell, hoje só `/quarto`) o menu nasce recolhido a cada entrada e o `CommunityFrame`
  monta a alça `EdgePanelHandle` (escura, `hidden lg:flex`, `openOffset` =
  `COMMUNITY_SIDEBAR_WIDTH`). A escolha vale só para a rota. A coluna encolhe até zero enquanto o
  conteúdo desliza para fora (`inert` fechado); ⚠️ sem `overflow-hidden` na coluna, porque o menu
  do perfil abre mais largo que ela. Nas outras páginas o menu fica aberto e sem alça.
  Teste: `tests/menu-recolhivel.test.tsx`. A aula continua sem
  moldura e a sala ao vivo usa `CommunityTopBar compact` em toda largura. ⚠️ Duas logos escuras na
  mesma página: a do menu lateral passa `instancia="menu"` ao `BrandLogo` (ids dos degradês; sem isso
  o ZERO some quando a da barra está escondida). Os `sticky` de página usam `lg:top-6` (não há mais
  barra no alto do computador). ⚠️⚠️ O `<main>` é filho DIRETO do `.sz-app` fora das páginas da
  comunidade (aula, sala ao vivo, ferramentas de tela cheia): as regras `.sz-app:has(.sz-aula-adulto) >
  main` (reserva do rodapé fixo, largura total) dependem disso; o invólucro com o menu lateral só existe
  nas páginas da comunidade. Os não lidos de Recados são UMA leitura no `CommunityFrame`
  (`useTeacherUnread(pathname, app || live)`, passada como `unread` às três peças, que ficam montadas
  e só escondidas por CSS); a aula e as ferramentas não buscam. As abas do celular: no DOM, as abas
  antes do painel "Mais" (`flex-col-reverse` só desenha o painel por cima), Tab para fora fecha, e com
  o painel aberto o destaque vai para "Mais" sem tirar o `aria-current` da página atual.
- **Páginas:** Início (saudação, cartão Continuar com a mira e Seu ritmo no palco; módulo e Recados na
  bancada; Mural num palco no pé), Cursos (as trilhas lado a lado no palco, o caminho no alto do
  cartão e o amarelo na trilha em que a pessoa está), Trilha (o nível atual em amarelo), Etapa ("Ao
  concluir, libera" em cartões no palco, o curso em andamento com a moldura amarela), Curso (capa
  grande com mira, módulo atual com moldura amarela), Seu progresso (números com rótulo em pixel
  colorido; a Jornada como uma linha de etapas com "Você está aqui" e o cartão da etapa atual), Criar
  (as ferramentas no palco, cada uma com a arte na cor dela; a tela de ferramenta fechada,
  `ToolNotice`, é um palco com a arte e o cadeado, e o `data-sz-tool-notice` devolve a letra de 18 px
  dentro da rota de tela cheia), Comunidade (Mural, Desafio do mês e Ranking em cartões com arte no
  palco; o Clube na bancada), Desafio do mês (palco com a faixa amarela e os passos), Ranking (a liga
  da semana no palco, com as linhas de quem sobe e de quem volta), Recados (ícone por tipo e a
  conversa aberta marcada em amarelo), Ajuda (a busca é a folha clara no palco), Meu perfil (o nome
  no título, a parte à vista marcada em amarelo, o Embaixador num bloco de palco), Compras (a
  assinatura no palco).
- **Entrada e páginas públicas** (Canvas "Entrar e páginas públicas"): o `AuthSplitShell` põe o PALCO
  à esquerda (logo escura, sobretítulo em pixel, título grande e os itens com números coloridos) e o
  formulário numa folha branca à direita; no celular, a logo clara e a folha. Entrar: "Use o e-mail da
  sua compra", "Esqueci minha senha" na linha do rótulo da senha, o código em pixel. `PublicTopBar`
  (`public-top-bar.tsx`) é a barra escura de toda página pública (Ajuda para entrar, Validar,
  404/erro). Validar: o certificado como um cartão da noite com a moldura dourada (`.sz-certificado`).
  404 "Esta página saiu do mapa." e erro "Esta página tropeçou." com o monitor em pixel. `/jogar`
  segue o `PublicPlayer` do member-shell (cabeçalho na noite pelos tokens `--topo-*`).
- **Prévia** (fora do git): `tmp/estudio-noite/` renderiza as páginas REAIS no navegador com o shell
  falso (`server-stub.ts`: `shell.grupo.metodo` → `fixtures.ts`; sem fixture, 503 e a página degrada como
  em produção) e os Server Components assíncronos resolvidos antes do render. `bun tmp/estudio-noite/serve.ts`
  (:4393, `?s=inicio|cursos|…`, `/__rebuild` recompila).

## Vocabulário: o recurso tem nome, sem "IA" solta (20/10/2026)

Pedido dela: a comunidade falava muito "IA". A tela nomeia o RECURSO, com o mesmo vocabulário do
Kids:

- **o Zappy**: o tutor do Estúdio (o painel do Estúdio já se chama assim nos dois apps). Na primeira
  menção de uma tela, "o Zappy, o tutor do Estúdio"; numa lista, "o tutor Zappy no Estúdio".
- **o Pensa**: planeja o jogo com a pessoa e divide o trabalho em missões.
- **créditos**: o que o Zappy e o Pensa gastam. `CREDIT_USES` do painel diz tudo o que gasta:
  "Cada pergunta ao Zappy ou pedido ao Pensa usa um crédito. A descrição automática ao publicar no
  Mural também usa, assim como construir com o Zappy no modo Pro." (a descrição, `server/openrouter.ts`,
  e o "Construir" do Pro, `server/studio-builder.ts`, reservam do mesmo total no member-shell).
  "Créditos do Zappy e do Pensa", "Quanto resta de créditos", "Não gasta créditos" (Pinta e Molda).
- **assistente virtual** (decisão dela, 20/10/2026), nunca "assistente automático".
- Painel esgotado: a frase "as ferramentas continuam abertas, só sem o Zappy e o Pensa até renovar"
  aparece UMA vez (no aviso; o parágrafo fixo a omite nesse estado).
- Subtítulo de "Créditos e voz": "O Zappy, o tutor do Estúdio, e o Pensa já estão liberados na sua
  jornada. Aqui você vê quantos créditos restam." só com a capacidade `pensa` também liberada
  (`ai.pensaUnlocked`, lido em `perfil/page.tsx`); sem ela, a frase cita só o Zappy. A seção em si
  aparece com a capacidade `ai`. Testes: `tests/credits-copy.test.tsx`.
- A capacidade `ai` da jornada aparece como **"Zappy"** (Seu progresso) e "o tutor Zappy no
  Estúdio" (o que a etapa libera); o selo do Criar diz "Zappy liberado na sua jornada".
- **"IA" fica só em dois lugares**: o aviso de transparência `AI_DISCLOSURE` do painel de créditos
  ("O Zappy e o Pensa são assistentes virtuais, feitos com inteligência artificial. Quem responde
  não é uma pessoa da equipe.") e o nome do curso **No Comando da IA** (produto). No atendimento
  compartilhado (member-shell), o autor da resposta automática segue "Assistente de IA".
- Guarda: **`tests/copy-sem-ia.test.ts`** lê o texto de tela deste `src/` e do member-shell pelo
  parser (a máquina `copy-scan` do Kids, importada só leitura) e reprova "IA"/"inteligência
  artificial" fora da lista `PERMITIDOS` (trecho exato, uma vez por arquivo, com motivo).
- O `core` (`resolveAiCredits`: "créditos", "Zappy e Pensa: …" no `ariaLabel`) e o `studio`
  (`ProBuilderPanel`: "passos do Zappy"; `ZappyCredits`: "Vale para o Zappy e o Pensa"; `ShareDialog`:
  "Gerar resumo com o Zappy") seguem o mesmo vocabulário desde 20/10/2026.

## Linguagem das aulas: a mesma do Kids (21/10/2026; módulo em 23/10/2026)

Desde a unificação de 21/10/2026 as duas comunidades usam os mesmos nomes: **curso → módulo → aula →
parte** ("módulo" para o grupo de aulas foi decidido em 23/10/2026 e vale também no Admin). Rótulos:
**Próxima parte**, **Partes da aula**, **Verificar projeto**, **Objetivos do projeto**, **Enviar meu
projeto**, **Enviar de novo**, **Concluir aula** e **Baixar meu certificado**; o material é **Passo a passo
do projeto** e quem recebe e responde é **a equipe**. A comunidade adulta deixou de dizer "Próxima seção"
e "professor" nas telas de aula. O contrato é o `COMMON_LESSON_COPY` do member-shell (o
`ADULT_LESSON_COPY` é o mesmo objeto); a regra está nas Diretrizes Pedagógicas, seção 6, e o guarda dos
rótulos antigos (`community-kids/tests/copy-vocabulario.test.ts`) também varre o `src/` daqui.

## Entrada, páginas públicas, perfil público e Ajuda (19/10/2026)

O resto do Canvas "Comunidade adulta · direção de arte" (as pranchas de entrada, páginas sem login,
avatar, espaço 3D, perfil público e Como fazer), na mesma régua da seção anterior.

- ⚠️ **Imagem de gente nunca é de idoso** (pedido dela, 19/10/2026): a régua de leitura é a de 50 a
  70 anos, mas quem tem mais de 40 não gosta de se ver como velho. Ilustração de exemplo (avatar,
  pessoa) é de jovem adulto; nada de "senhor/senhora" nem de vovó/vovô no texto.
- **Entrada** (`(auth)/`): o layout do grupo só passa os filhos; cada página monta o
  `AuthSplitShell` (`components/community/auth-split-shell.tsx`) com o painel marinho DELA
  (`AuthAside`, só a partir de 1024 px). As peças dos formulários moram em
  `components/community/auth/auth-fields.tsx`: campo de 64 px com rótulo em cima, erro escrito
  embaixo (com ícone), "Mostrar"/"Esconder" com texto na senha, a regra dos 10 caracteres que
  responde ao digitar, e avisos que ficam na tela (`AuthAlert`) no lugar dos toasts. Entrar tem
  "Com senha" | "Com código por e-mail"; Esqueci minha senha tem os dois passos à vista e termina
  num cartão "Senha nova salva"; Criar a senha (`/redefinir-senha?token=`) termina em "Senha
  criada", e o link sem código, usado (`INVALID_RESET_TOKEN`) ou vencido (`RESET_TOKEN_EXPIRED`)
  vira a página `InvalidLink` com o próximo passo. `/login?erro=impersonacao` mostra o aviso do
  link de suporte vencido.
- **`/ajuda/entrar`** (`(auth)/ajuda/entrar`): a ajuda PÚBLICA de quem não consegue entrar
  (`noindex`). ⚠️ Mora debaixo do `/ajuda` logado, então o `proxy.ts` a declara em `publicPaths`
  (opção nova do `createMemberProxy`). O contato é `contato@sistemazero.com.br`: o Help Desk lê essa
  caixa e cada e-mail vira um chamado. Logado, o contato é sempre "Abrir chamado" na Ajuda.
- **Páginas públicas**: `/jogar` usa `PublicPlayer skin="adult"` (member-shell: cabeçalho marinho
  com logo, nome do jogo e "feito por …", "Controles na tela"/"Tela cheia" com texto, a linha de
  como jogar, sem mascote; o Kids segue igual); `/validar` ganhou a logo e o cartão com a faixa
  verde; `not-found.tsx` e o novo `error.tsx` usam `StatusScreen`
  (`components/community/status-screen.tsx`, a barra escura só com a logo). ⚠️ O `error.tsx`
  recebe `retry` (Next 16.2+), não `reset`: o `reset` só limpa o erro e re-renderiza sem buscar de
  novo, então o "Tentar de novo" de um erro de servidor ficava preso no mesmo erro.
- **Meu avatar 3D e Meu espaço 3D** usam a pele adulta do member-shell: `/meu-avatar` passa
  `skin="adult"` e `/quarto` usa a entrada `AdultRoomBuilder` (`room-builder-adult`) com as dicas
  de `src/lib/adult-trophy-hints.ts`.
  ⭐ **27/10/2026, pedido dela (o mesmo do Kids):** o Meu espaço 3D saiu da `PageBand`. O voltar e o
  título vão no `header` do construtor, na linha das moedas e do Salvar (`.sz-cos-room-head`), e a
  página é só `.sz-cos-room-page` (respiro curto, sem a largura de leitura). O editor mede o
  próprio contêiner (`container: sz-cos-room`): painel ao lado a partir de 45rem de contêiner e,
  do `lg` para cima, a altura da janela, com o espaço enchendo a esquerda e só a lista de itens
  (`.sz-cos-room-tray`) rolando. A moldura 3D troca o 3:2 por uma regra FORA de camada
  (`.sz-cos-room-canvas`), porque o `aspect-[3/2]` do Tailwind vence a camada `components`.
  ⚠️ A lista tem `position: relative`: sem isso os `sr-only` dos cartões escapavam da rolagem
  interna e a página voltava a rolar (medido no staging). Menu recolhível: ver §Estúdio à noite. O desenho mora em `src/app/cosmetics-adult.css` (importado
  pelo `globals.css`) e lê os tokens daqui: renomear um token quebra o teste
  `tests/adult-cosmetics.test.ts`, não a cor calada.
- **Formulários de entrada (review de 19/10/2026)**: o e-mail é conferido pela mesma régua do BFF
  (`z.string().email()`), o recado de "código reenviado" e de troca de passo vai por uma região viva
  sempre montada (`LiveMessage`) e o foco vai para o título ou o campo do passo novo.
- **Perfil público** (`/criador/[id]`): faixa marinha com foto grande e quatro números, jogos antes
  das conquistas, conquistas com a explicação (`adultBadgeInfo` de `src/lib/adult-badges.ts`: o
  texto adulto, sem o "quarto" do Kids nem os nomes que o Kids usou de 06/10 a 21/10/2026 ("fase", "aventura"), com o ícone do `BADGE_INFO` do member-shell; mora
  AQUI porque o guarda `copy-vocabulario` do Kids varre o member-shell), espaço 3D "Só para ver" e o
  aviso quando o perfil é seu. O voltar segue `?de=mural|ranking|perfil`.
- **Mural, não Mostra**: a vitrine adulta se chama Mural dos Criadores em toda tela, como no Kids.
- **Ajuda**: a busca leva ao Como fazer ("Buscar no Como fazer"); com tutorial publicado, a faixa
  escura do Como fazer, as coleções com a contagem e os passo a passo em destaque
  (`FEATURED_SLUGS`, do lote `docs/como-fazer-adulto`); sem tutorial, só a busca. O tutorial aberto
  de uma aula (`?voltar=`, régua `resolveHelpReturn` do member-shell) mostra "Você veio da aula …"
  com "Voltar para a aula", e os "Veja também" levam a volta junto.
- **Como fazer adulto**: o conteúdo (8 coleções, 67 tutoriais) está em `docs/como-fazer-adulto/`
  (`como-fazer.json` + `validar.ts` + README). Publicar é manual: Admin → Como fazer → plataforma
  Adulto → importar → revisar e publicar. Os ícones `users` e `user` entraram na allowlist do core.

## A cor da etapa da jornada (19/10/2026)

Pedido dela: no perfil público, a etapa da jornada; e, como no Kids, um anel na cor da etapa em
volta da foto. Prancha "Perfil público e a cor da etapa" e "Jornada adulta" no Canvas.

- **A cor vem da POSIÇÃO** (`lib/journey-stage.ts`): `--etapa-1` … `--etapa-7` e `--etapa-lenda`
  no `globals.css`, os MESMOS valores dos `--level-*` do Kids (as duas cores da marca por token).
  A última posição é sempre a Lenda (dourado). O nome da etapa vem sempre escrito junto: a cor
  nunca é a única pista. `stageBadgeOf(journey)` dá a etapa de quem tem a jornada inteira.
- **Peças** (`components/community/journey/stage.tsx`, desenho `.sz-etapa-*` no `globals.css`):
  `StageRing` (o anel, `dark` sobre o marinho), `StageChip`, `StageLine`, `StageDot`, `StageFace`
  (foto ou iniciais com o anel) e `JourneyRibbon` (a fita, uma imagem com a frase inteira).
- **Onde:** a foto do menu do perfil e do próprio menu (com a linha da etapa); o perfil público
  (anel grande, chip e fita); Seu progresso (cartões coloridos, "Ao concluir, libera", cada um
  levando à página da etapa); ranking e liga; Mural, Clube e as novidades do Mural na Início.
- **`/cursos/etapa/[id]`**: a página da etapa (o que libera, os cursos que ela pede com o estado e
  o próximo passo). A jornada vem do mesmo pedido do layout; os cursos, do catálogo (que traz o
  `courseId`) e de Meus cursos. Etapa que não existe é 404.
- A jornada é cadastrada no Admin; o script `journey:seed-adult` do members faz o cadastro inicial.
- Testes: `tests/journey-stage.test.ts`.

## Embaixador em Meu perfil (20/10/2026)

O presente agora tem dois públicos (Kids e adulto) e o adulto também pode ser embaixador. Canvas
"Presente Kids e adulto", prancha "Cadastro de embaixador".

- ⚠️ **Regra da dona:** dentro da comunidade vale a identidade DESTE app. A seção
  (`components/community/profile/ambassador-section.tsx`) usa `sz-card`, `sz-h3`,
  `sz-btn`/`sz-btn-outline`, `sz-link` e texto apagado; a cara arcade da oferta adulta fica só no
  funil. Atalho "Embaixador" no `ProfileNav`, antes de "Senha" (`showAmbassador`).
- **Estados** (a lógica do cartão da área dos pais do Kids, na voz de "você"): sem cadastro (texto
  dos dois presentes, valor do bônus vindo de `bonus.amountCents`, nunca cravado, termos e "Quero ser
  embaixador(a)"); cadastrado (resgates, aviso de chave Pix, "Copiar link para um adulto",
  "Copiar link para uma família" com o `shareUrl` antigo de reserva, "Abrir minha página");
  pausado e `emailPending` (recado com o Atendimento, `/ajuda#atendimento`, sem links). Falha ao
  copiar mostra o link para copiar à mão.
- **Dados:** `perfil/page.tsx` lê no servidor com `shell.members.getAmbassadorEnrollmentReadonly()`,
  SÓ quando `isOwnAdultAccountSession(session)`; sem resposta 200, a seção e o atalho somem (best
  effort). O cadastro vai por **`api/embaixador`** (`shell.routes.ambassadorMe`), GET e POST
  embrulhados com **`requireOwnAdultAccount`** (`server/own-account.ts`): sem sessão 401; claim
  `kids` ou `activeProfile` 403 `OWN_ACCOUNT_REQUIRED`; QUALQUER sessão de suporte (`act`, em
  qualquer modo, também na leitura) 403 `IMPERSONATION_FORBIDDEN`. ⚠️⚠️ A leitura também fecha
  (review de 20/10/2026): a resposta traz o `pageUrl`, a capability-URL da página do embaixador,
  que troca a chave Pix (`/ambassadors/by-token/:token/pix` no referrals). Aberta ao suporte, ela
  deixava a equipe desviar o bônus. É a mesma régua do Kids, onde o `requireParentGateAccountOnly`
  já recusa toda sessão de suporte. Numa sessão de suporte a seção e o atalho não aparecem.
- Teste: `tests/ambassador-section.test.tsx` (estados, a rota de verdade com o shell falso e a régua
  da página).
- **Visitante do Mural adulto:** o presente adulto deixa a chave permanente
  `adult-mural-dos-criadores-visitante`; depois dos 7 dias o hub devolve `canInteract: false` no
  `mural-dos-criadores-adulto` (e recusa escrita com 403). Como no Kids, o `space-view-client.tsx`
  esconde reagir (a `ReactionBar` vira só contagem), comentar, "Novo tópico" e remix, e mostra o
  `ReadOnlyNote` ("Você pode ver e jogar o Mural. Para publicar, comentar e reagir, a Comunidade dos
  Criadores abre tudo de novo." + "Ver como continuar", `comunidadeAdultoContinuarUrl('mural-visitante')`)
  na grade e na conversa. O cabeçalho da página (`mural-dos-criadores-adulto/page.tsx`) lê o espaço
  no servidor (`shell.hub.getSpaceReadonly`) e, quando o hub diz `canInteract: false`
  (`lib/mural-visitor.ts`), tira "Publicar um jogo meu" e o "comente" da frase de abertura; com o
  hub fora, a página segue como sempre (o hub decide no clique). Teste: `tests/mural-visitor.test.tsx`.

## Entradas para a oferta de continuidade (20/10/2026)

A página pública `…/pro/comunidade-dos-criadores/oferta/continuar` agora tem links vindos do app.
A URL é a constante `COMUNIDADE_ADULTO_CONTINUAR_URL` de **`member-shell/lib/adult-links`**, e
`comunidadeAdultoContinuarUrl(origem)` acrescenta `utm_source=plataforma&utm_medium=app&utm_content=<origem>`.
⚠️ Não use o `FUNNEL_URL` aqui: ele aponta para outro funil.

- **Ferramenta fechada com motivo** (`lib/tool-lock.ts`): `toolLockReason` é a régua ÚNICA do
  `/criar` e das páginas `/estudio`, `/pinta`, `/molda`, `/pensa` e `/estudio/pro/[id]` (`plan` |
  `journey` | `advanced`). `toolLock` entrega ao `ToolNotice` o motivo, o nome da etapa em que a
  ferramenta abre (`toolStageTitle`: a posição a que se chega ao concluir a etapa que a libera,
  como o "abre no nível" do Kids; sem etapa por concluir que a libere, `null` e nenhuma promessa),
  a página da etapa atual (`currentStageHref`) e, em `plan`, se a jornada já entregou a ferramenta
  (`earned`, `toolEarned`: as capacidades sobrevivem ao fim do acesso). O `ToolNotice` recebe
  `tool` (chave, que também é o `utm_content` `ferramenta-<chave>`) e `lock`. As frases:
  - `plan` já conquistada: "O {nome} faz parte da Comunidade dos Criadores. Com a assinatura, ele
    volta a abrir na sua conta, com o que você já fez."; sem a capacidade: "… Na Comunidade, ele abre
    quando você chega à etapa {etapa} da jornada." (sem etapa conhecida: "… ele abre conforme você
    avança nas etapas da jornada."). Botão "Ver como continuar". ⚠️ As ferramentas adultas abrem
    por ETAPA, nunca só com a assinatura.
  - `journey`: "O {nome} abre quando você chega à etapa {etapa}. O caminho começa pelos cursos da
    etapa atual." (vale para etapa a mais de uma de distância); sem etapa, "O {nome} abre conforme
    você avança nas etapas da jornada.", e a segunda frase só quando há etapa atual. Etapa abaixo
    do piso da jornada (aparece concluída sem ter entregado a capacidade) cai na frase sem etapa:
    nada de "mais adiante".
  - `advanced` (Pensa sem a capacidade `ai`): "O Pensa abre depois que você conclui um curso avançado da
    jornada." `journey` e `advanced` levam à etapa atual ("Ver os cursos da etapa") ou a
    `/progresso` ("Ver a sua jornada"). O "Por quê" do `/criar` para `journey` também não diz
    "mais adiante" ("abre conforme você avança nas etapas da jornada.").
- **Cursos:** o cartão exclusivo do No Comando da IA e sua consulta de acesso foram removidos
  em 23/10/2026, junto com o produto retirado pela dona. As entradas genéricas abaixo permanecem.
- **Curso bloqueado** (catálogo, trilha e etapa): `lockedCourseLink(salesPageUrl)` sempre devolve
  destino, rótulo e aviso: com página própria, "Conhecer o curso" e "Abre a página do curso em outra
  aba."; sem ela, a oferta de continuidade (`curso-bloqueado`) com "Conhecer a Comunidade" e "Abre a
  página da Comunidade em outra aba.". O `shareUrl` do Compartilhar segue com o `FUNNEL_URL`.
- **Compras**: "Voltar para a Comunidade" só na assinatura da Comunidade ADULTA `EXPIRED`
  (Encerrada) mais recente (`comebackSubscriptionId`, régua do member-shell
  `lib/subscription-comeback`). A Cancelada ainda dá acesso até o fim do período pago mais a
  carência e não ganha botão (pagaria duas vezes); uma adulta Ativa esconde o botão; a Pendente não
  conta. ⚠️ A view pública do payments não tem SKU, slug nem produto, só o nome: Compras EXIGE
  "adult" no nome ("Comunidade dos Criadores (adultos)"). A oferta principal adulta passa a gravar
  esse nome no funil; até lá, a assinatura adulta com o nome antigo ("Comunidade dos Criadores", o
  mesmo da principal Kids) fica sem botão, para uma assinatura Kids da mesma conta nunca levar à
  oferta adulta.
- Testes: `tests/tool-lock.test.tsx`, `tests/continuity.test.tsx`.

## Arquitetura (o padrão central — preserve-o; espelha o @sistemazero/admin)

```
Browser → /api/* (Route Handlers, mesma origem, cookie HttpOnly)
        → gatewayFetch (Bearer do cookie, refresh-on-401)
        → API Gateway (:3000) verifica JWT → injeta X-Auth-User-* / x-internal-token → serviço
```

- **Login:** `POST /api/auth/login` → gateway `/auth/login`; **qualquer conta ATIVA entra**
  (inclusive `customer` — ≠ admin, que filtra papel); grava `sz_member_access` (JWT) +
  `sz_member_refresh` (opaco) em cookies **HttpOnly**. ⚠️ **Transição de sessão (login/logout/
  troca de senha) navega com `window.location.replace(...)` — NUNCA `router.replace +
  router.refresh`**: o refresh não espera a navegação commitar (corrida vercel/next.js#54766) e
  re-renderizava `/login` já com sessão → `redirect('/')` no meio do refresh → aluno preso no
  login até um F5; o full load também descarta o router cache com dados RSC da sessão anterior.
- **Sessão (`src/server/session.ts`):** `getSession()` verifica o access JWT — a chave é escolhida
  pelo `alg` do token (espelha a jwt.strategy do gateway): **HS256** com `JWT_HS256_SECRET`
  (dev/local, MESMO segredo do auth/gateway) e/ou **RS256 via `JWT_JWKS_URL`** (PRODUÇÃO — o auth
  emite RS256; aponte p/ o gateway `<GATEWAY_URL>/auth/.well-known/jwks.json`). Pelo menos UM dos
  dois é obrigatório (refine no env). **Em PRODUÇÃO o boot EXIGE `JWT_JWKS_URL` e RECUSA
  `JWT_HS256_SECRET`** (full review 2, espelha o admin): um segredo HS256 fraco copiado de dev
  forjaria a sessão que autoriza LOCALMENTE as rotas de mídia/downloads (não passam pelo gateway).
  Os **nomes dos cookies** vivem em `src/lib/cookies.ts` (fonte ÚNICA — `session.ts` escreve,
  `proxy.ts` lê/regrava): `sz_member_*` (≠ `sz_admin_*` do painel), em prod com prefixo
  **`__Host-`** (browser exige Secure+Path=/+sem Domain — blinda contra fixation por subdomínio
  irmão); em dev (http) o prefixo é omitido. ⚠️ A **remoção** também obedece o prefixo: expirar
  usa `expireCookieOptions` (`set('', maxAge:0)` com `Secure`) — `cookies().delete()` pelado é
  REJEITADO pelo browser p/ `__Host-*` e o cookie SOBREVIVE (logout não deslogava em prod; e2e
  staging 07/06/2026).
- **Refresh — DOIS caminhos, UMA rotação (`src/server/refresh.ts`):** `refreshTokens()` faz a
  chamada `/auth/refresh` com **single-flight + cache 60s por refresh token** — obrigatório:
  requisições concorrentes (prefetch + navegação, proxy + handler, beacon + página) apresentando o
  MESMO refresh duas vezes disparariam a reuse-detection do auth e revogariam a família (logout).
  ⚠️ O estado vive em **`globalThis`** (Symbol.for), NÃO em escopo de módulo: o Turbopack separa
  proxy, páginas RSC e route handlers em TRÊS bundles com cópias próprias do módulo (verificado
  nos chunks do build) — um Map de módulo daria uma rotação concorrente por contexto. Os três
  rodam no mesmo processo, então o `globalThis` é o ponto de encontro (single-réplica pré-MVP;
  com N réplicas este cache precisa ir p/ um store compartilhado). Unit-testado em
  `tests/refresh.test.ts`. Quem rotaciona:
  1. **`src/proxy.ts`** (caminho de PÁGINA): access com `exp` vencido (decodeJwt, folga 30s) →
     rotaciona ANTES do render, reescreve o cookie da request (`NextResponse.next({request})`)
     e grava na response. Páginas/layouts são Server Components e **NÃO podem escrever cookies**
     (`cookies().set()` LANÇA) — o proxy é o único lugar do caminho de página que pode.
     Refresh `invalid` → limpa cookies + `/login`; gateway fora (`unavailable`) → segue degradado.
  2. **`gatewayFetch`** (Route Handlers/Server Actions): em 401 rotaciona e re-tenta UMA vez;
     a escrita de cookie é try/catch (em RSC engole — o single-flight garante que a próxima
     request, ainda com o cookie antigo, receba os MESMOS tokens).
  Para dados em Server Component use **`gatewayFetchReadonly`/`getMeReadonly`** quando um 401
  puder ser degradado (ex.: avatar do header) — nunca tenta refresh nem toca cookies.
- **Prova de origem ao gateway:** TODA chamada de saída (dados, login, OTP, refresh — inclusive
  a do proxy) propaga **`x-forwarded-for`/`x-request-id`** do request de entrada
  (`clientForwardHeaders` no gateway.ts; o proxy extrai do `NextRequest`). Sem isso o rate limit
  POR IP das rotas públicas (login 20/min, **OTP 5/min**) e o log de login falho do auth veriam só
  o IP do host do community — um balde único p/ a base inteira de alunos. E toda saída tem
  **timeout** (`AbortSignal.timeout`: dados 60s, auth 15s) — espelha o admin.
- **Gate de UI + anti-CSRF:** `src/proxy.ts` (a) **barra mutação `/api/*` que não seja
  same-origin** (`requiresOriginCheck` + `isSameOriginRequest` de `lib/csrf.ts`, via
  `Sec-Fetch-Site` com fallback `Origin`×host) — defesa em profundidade além do `SameSite=Lax`,
  que NÃO barra um subdomínio IRMÃO (same-site) no domínio definitivo; `/api/me/avatar` fica FORA
  do matcher (o proxy buffeia o corpo) e tem a MESMA checagem dentro do `requireUploadSession`;
  e (b) bloqueia `/` (exato) e `/cursos|/perfil|/compras` sem cookie de refresh (redirect
  `/login`); o layout do grupo `(app)` faz a checagem real. ⚠️ Os **security headers NÃO ficam no
  proxy** — vivem em `next.config.ts` (`headers()`, cobre TODAS as respostas, incl. avatar/
  estáticos): CSP (frame-src allowlist youtube-nocookie+vimeo, worker-src blob p/ pdf.js,
  `https:` em script/style/font/connect/img/media porque o **iframe `srcDoc` do embed HERDA a CSP
  do pai** — a fronteira real do embed é o sandbox), XFO DENY, nosniff, Referrer-Policy,
  Permissions-Policy, **COOP `same-origin` + CORP `same-site`** (full review 19/06 — COEP fica OFF,
  quebraria os iframes cross-origin de vídeo), `X-Robots-Tag: noindex` e **HSTS em prod**.
- **Impersonação (06/2026 — suporte "entra como" o aluno):** o painel admin abre
  **`GET /impersonar?token=...`** (route handler; fora dos prefixos protegidos do proxy) →
  `exchangeImpersonation` (gateway `POST /auth/impersonate/exchange`, token no CORPO, sem Bearer)
  → `setSessionCookies` (SUBSTITUI a sessão do browser) → redirect `/`; token inválido/expirado →
  `/login?erro=impersonacao`. A sessão vem com a claim **`act`** (RFC 8693 — `act.sub/email/name`
  = ADMIN; parse em `lib/act.ts`, puro/testado; `SessionUser.act?` em types) e refresh de TTL
  CURTO (2h, o auth preserva na rotação). UI: **`ImpersonationBanner`** (faixa âmbar persistente
  no alto do `CommunityFrame`, acima da barra e do menu lateral) com "Encerrar" = logout normal (revoga a família) +
  `window.location.replace('/login')` somente após confirmação 2xx; falha mantém cookies/banner e
  permite tentar novamente. A sessão nasce **SOMENTE-LEITURA**, mas o banner permite ao
  admin ativar explicitamente o modo `write`: a mudança é idempotente, reemite só o access token,
  mantém o refresh e exibe uma faixa VERMELHA enquanto estiver ativa. Mutações continuam passando
  pelas permissões e validações normais; em `readonly` respondem **403 `IMPERSONATION_READONLY`**.
  Credenciais nunca são alteráveis durante impersonação, nem em `write`
  (`IMPERSONATION_CREDENTIALS_FORBIDDEN`). GETs de download seguem
  (a marca d'água sai com o e-mail do ALUNO, dono do acesso). Além disso, contas
  superadmin/admin/staff logadas NORMALMENTE na community enxergam TODOS os cursos publicados
  (chave-mestra virtual do members — sem cadeado no catálogo; rascunho continua invisível).
- **Senha/OTP:** `/esqueci-senha` = recuperação por CÓDIGO (OTP por e-mail, 2 passos:
  `POST /auth/otp/request {purpose:'password_reset'}` — sempre 200, anti-enumeração — e
  `POST /auth/password/reset-otp` com código + senha nova). O login também tem modo **OTP
  passwordless** (`login-form.tsx`: `otp/request {purpose:'sign_in'}` → `otp/verify` → tokens).
  `/redefinir-senha?token=` → `POST /auth/reset-password` — reset por LINK, serve o **1º acesso
  pós-compra** (o funil envia o e-mail `welcome` com esse link). Trocar/redefinir senha revoga
  TODAS as sessões → o handler limpa os cookies e a UI manda re-logar.

## Invariantes (NÃO quebrar)

1. **O community nunca chama os serviços direto** — tudo via gateway (`src/server/gateway.ts`).
   Exceção CONSCIENTE (igual ao admin): `/api/me/avatar` (⚠️ desde 18/10/2026 nenhuma tela a chama:
   a foto da pessoa é a do avatar 3D, como no Kids, que também manteve a rota; as regras abaixo
   valem enquanto ela existir) fala com o **R2** (provedor externo) e por isso tem guard de sessão
   próprio (`requireUploadSession(req)` em `src/server/media.ts` — qualquer conta ATIVA, sem
   exigência de role; guard **ESTRITO**: token expirado NÃO autoriza — `verifyAccessToken` + UMA
   tentativa de `tryRefresh` e re-verificação, como o admin; `getSession` tolera exp SÓ p/ exibição;
   em MUTAÇÃO o guard também aplica a checagem **anti-CSRF same-origin** — a rota fica fora do
   matcher do proxy). Upload tem **pre-check de Content-Length** (`rejectOversizedRequest`)
   ANTES do `formData()` (o parse materializa o corpo em memória) — **Content-Length é OBRIGATÓRIO** (411 se ausente; sem isso um corpo chunked
   passaria sem teto), excedente → 413 — e `mediaErrorResponse` **não vaza** a mensagem interna em
   prod (o erro vai pro **Sentry** via `captureServerException`; o `r2.ts` preserva a `cause`). Pipeline: multipart ≤5MB
   png/jpg/webp → sharp→WebP 512×512 (`image-optimizer.ts`, preset `avatar`) → R2
   `community/avatars/<userId>/<uuid>.webp` (`r2.ts`) → `PATCH /auth/me { avatarUrl }` via gateway
   → **limpeza dos avatares ANTERIORES** do prefixo do usuário (`removeStaleAvatars`,
   best-effort — sem isso cada troca acumularia órfão no R2). Envs R2_* ausentes → 503
   `MEDIA_NOT_CONFIGURED` amigável. `next.config.ts` tem `serverExternalPackages: ['sharp']`.
   Mesma exceção: **`GET /api/cursos/:slug/aulas/:lessonId/anexos/:attachmentId`** (download de
   material) LÊ do bucket R2 **PRIVADO** (`R2_PRIVATE_BUCKET`, `r2GetObjectPrivate` — devolve
   STREAM + contentType/contentLength) — mas a AUTORIZAÇÃO real (matrícula + aula publicada) vem
   do members via gateway (rota `/resolve`), que devolve a `storageRef` (`r2priv:<key>` ou URL
   externa→302). O MIME e a decisão de marca vêm de **`resolveDownloadMedia`**
   (`src/lib/download-mime.ts`, puro/testado): sinais REAIS (Content-Type do R2 + extensão da
   key) decidem — o `fileType` do anexo é TEXTO LIVRE do admin e vale só como último recurso
   (um "PDF" digitado à mão não desliga a marca em silêncio). PDF/imagem ganham **marca d'água
   com o e-mail do aluno** (`server/watermark.ts`: pdf-lib rodapé em todas as páginas · sharp
   selo SVG no canto, GIF animado via tile por frame; falha → serve o original + warn); demais
   formatos vão em **STREAM direto** (sem materializar 200MB em memória) e arquivos marcáveis
   acima de `WATERMARK_MAX_BYTES` (200MB, casado com o teto de upload do admin) também caem p/ o
   original em stream + warn. **Marcar passa pelo GATE de concorrência**
   (`server/watermark-queue.ts`, **máx. 1 simultânea** — baixado de 2 quando o teto subiu de 50MB
   p/ 200MB p/ o pico não dobrar, ~600MB no pior caso; FIFO em `globalThis` — full review 2;
   ⚠️ RAM ≥2GB no community → dá p/ voltar a 2): bufferizar+marcar sem teto, uma turma baixando o
   mesmo PDF grande derrubaria o host por OOM; quem espera segura só um closure, não o buffer. Resposta:
   `Content-Disposition: attachment` (label + extensão da key) e `Cache-Control: private,
   no-store` (conteúdo é POR aluno). A `storageRef` NUNCA vai ao browser.
2. **Segredos só no servidor.** `src/lib/env.ts` é `server-only`; `src/server/*` idem. **Nunca**
   importe `env`/`server/*` de um Client Component. Client fala só com `/api/*` (`src/lib/api.ts`).
3. **Tokens em cookie HttpOnly** (`sz_member_*`; em prod prefixados **`__Host-`** — ver
   `lib/cookies.ts`, fonte única), `SameSite=Lax`, `Secure` em prod, `Path=/`, sem `Domain`.
4. **Dinheiro em centavos**; o payments serializa como **string** (bigint) → `formatCentsStr`.
5. **Blocos de aula = conteúdo de terceiros.** NUNCA interpole `src` cru em iframe — extraia o ID e
   monte a URL canônica (`youtube-nocookie.com/embed/<id>`, `player.vimeo.com/video/<id>`); HTML de
   embed roda SÓ em `iframe sandbox` SEM `allow-same-origin` (`lesson-blocks.tsx`). **Embed v3:**
   sempre `srcDoc` em largura total + `aspect-video` (16:9) — `embedType`/`src`/`height` são
   legado ignorado (bloco antigo só-src → "não suportado"); o `content.sandbox` (allowlist do
   members) também é **ignorado de propósito** — o renderer fixa `allow-scripts`, o default mais
   restrito que ainda roda o interativo (honrar tokens por bloco abriria a porta p/
   allow-same-origin). `rich_text` **e o bloco `quiz`** (enunciado/opções/explicação) renderizam
   `markdown` com conversor próprio controlado (sem HTML cru) — **`member-shell/src/lib/markdown.tsx`**,
   puro e unit-testado (`member-shell/tests/markdown.test.tsx`) — tokens suportados: headings 1-3,
   listas `-`/`*` e numeradas `1.`, citação `> `, código inline/fenced, negrito, itálico
   (`*x*`/`_x_`), links e **imagens `![alt](url)`** (links e imagens SÓ com esquema http(s) —
   `javascript:`/`data:` caem como texto literal; a CSP já libera `img-src https:`). É o ALVO do
   editor TipTap do admin (saída markdown) — token novo na toolbar de lá exige suporte aqui (e teste).
   ⚠️ **Full review 19/06 (UGC do fórum):** corpo de tópico/comentário do ALUNO renderiza por
   **`renderUgcMarkdown`** (modo restrito — SEM `<img>` externo, que seria pixel-rastreador vazando o
   IP de quem lê, e link só como TEXTO) + strip de imagem no write do hub; `renderMarkdown` cru (com
   imagem/`<a>`) fica SÓ p/ conteúdo do ADMIN (rich_text/quiz).
6. **Capas/imagens de curso usam `<img>`** (URLs externas arbitrárias da autoria — evita configurar
   `images.remotePatterns` por domínio). `noImgElement` está off no biome p/ este package.

## Estrutura

```
src/
  app/
    layout.tsx              Root (Atkinson Hyperlegible Next + Bricolage Grotesque + Geist Mono +
                            Silkscreen, a letra em pixel dos sobretítulos e números,
                            data-sz-palette no <html>, Providers: Toaster)
    (auth)/                 Grupo público (AuthSplitShell: form + imagem da comunidade)
      login/ · esqueci-senha/ · redefinir-senha/   (page + *-form.tsx client)
    (app)/                  Grupo logado (layout gate + avatar fresco + CommunityFrame → community-nav)
      page.tsx              / (HOME) — grid "Meus cursos" (CourseCard + .sz-progress)
      cursos/               /cursos "Todos os cursos" (catálogo c/ lock → página de vendas)
      cursos/trilha/[track]/ Trilha (2d|3d): os cursos da trilha por nível (`lib/course-levels.ts`)
      cursos/[slug]/        Módulos/aulas + "continuar de onde parei"
      cursos/[slug]/aulas/[lessonId]/  Player (blocos + anexos + concluir + prev/next + outline
                                       + classificação do curso na sidebar — ver Contratos)
      perfil/               Avatar 3D (foto do editor, sem upload) + nome/telefone + cor + identidade
                            na comunidade + Créditos e voz (`#creditos`) + trocar senha (e-mail IMUTÁVEL)
      compras/              Tabela paginada + dialog de detalhe
    api/
      healthz/route.ts      liveness puro p/ o healthcheck do Railway (sem auth/upstream)
      auth/{login,logout,forgot-password,reset-password,me,me/password}/route.ts
      auth/{otp/request,otp/verify,password/reset-otp}/route.ts   (login/reset por código)
      me/avatar/route.ts    POST multipart → sharp→WebP → R2 → PATCH /auth/me
      cursos/[slug]/aulas/[lessonId]/anexos/[attachmentId]/route.ts
                            GET download de material c/ MARCA D'ÁGUA do aluno (R2 privado).
                            UI: o BLOCO de materiais do member-shell (o card "Materiais
                            da aula" no pé saiu em 19/09/2026) baixa via fetch NA MESMA página
                            (spinner por item + lista desabilitada; a marca d'água demora
                            segundos — target=_blank deixava uma guia em branco "morta");
                            blob → âncora programática c/ filename do Content-Disposition;
                            anexo EXTERNO (302 cross-origin) → fetch falha no CORS →
                            fallback window.open
      cursos/[slug]/aulas/[lessonId]/blocos/[blockId]/ebook/route.ts
                            GET PDF do bloco e-book c/ MARCA D'ÁGUA, INLINE (livro 3D consome)
      members/courses/[slug]/rating/route.ts   PUT classificação do curso (Zod espelha o TypeBox)
      members/lessons/[lessonId]/{complete,position}/route.ts
      members/lessons/[lessonId]/blocks/[blockId]/quiz-attempts/route.ts
      payments/my/route.ts
      payments/my/subscriptions/route.ts          Minhas assinaturas (GET lista)
      payments/my/subscriptions/[id]/route.ts     Cancelar assinatura (DELETE)
  server/   session.ts (getSession exibição · verifyAccessToken ESTRITO p/ autorizar local)
            gateway.ts (forward de x-forwarded-for/x-request-id + timeouts) · auth.ts ·
            members.ts · payments.ts · r2.ts (privado em STREAM + list/delete de avatares +
            timeouts S3 connection 5s/request 120s) · image-optimizer.ts ·
            media.ts (guard estrito + anti-CSRF em mutação + 411/413 pre-check + limpeza de
            avatares + espelho Sentry) · watermark.ts (PDF pdf-lib + imagem sharp/SVG — puro,
            testado) · watermark-queue.ts (gate de concorrência da marca, FIFO em globalThis) ·
            sentry.ts (ingestão via fetch, SEM SDK — sem `server-only` p/ o onRequestError)
  instrumentation.ts      fail-fast de env em DEV (⚠️ prod NÃO roda register() — ver scripts/)
                          + onRequestError → Sentry (exceções de Route Handler/RSC)
  scripts/boot-check.mjs  fail-fast REAL de prod (CMD do Dockerfile; sincronia c/ instrumentation)
  lib/      env.ts (server-only) · types.ts (views do ALUNO) · user-display.ts · format.ts · cn.ts · api.ts
            markdown.tsx (conversor controlado do rich_text — puro, testado)
            download-mime.ts (MIME/marca dos downloads por sinais reais — puro, testado)
            csrf.ts (same-origin via Sec-Fetch-Site — puro, testado) · cookies.ts (nomes dos
            cookies, __Host- em prod — puro, testado)
  components/ community/* (community-nav/user-menu/user-avatar/cards/blocos/course-rating-flow)
            community/ebook/* — LIVRO 3D do bloco e-book: ebook-block.tsx (resolve URL via
            LessonPlayerContext + dynamic ssr:false) → ebook-book.impl.tsx (Canvas r3f +
            OrbitControls restrito + botões/label + slider de brilho — preferência via
            ebook-prefs.ts, localStorage) + book-3d.tsx (folhas = BoxGeometry
            segmentado + SkinnedMesh/bones, dobra com damp por frame; técnica própria) +
            use-pdf-pages.ts (pdf.js → CanvasTexture, janela folha±2 c/ dispose; worker via
            new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url), singleton)
            ⚠️ Primitivos de UI (button/input/card/dialog/password-input/…) vivem no
            **`@sistemazero/ui`** (packages/ui, compartilhado com o admin) — importe
            `@sistemazero/ui/<componente>`; NÃO recrie botões/controles ad-hoc (foi a causa do
            quiz fora do tema). Requisitos: `transpilePackages: ['@sistemazero/ui']` no
            next.config + `@source "../../../ui/src"` no globals.css.
  proxy.ts                (ex-middleware; convenção Next 16, runtime nodejs)
```

## Comandos (de dentro de `packages/familia`)

| Comando | O quê |
|---------|-------|
| `bun run dev` | Next dev server :3007 (Turbopack) |
| `bun run build` / `start` | build (**`next build`** — Turbopack) + produção |
| `bun run typecheck` | `tsc --noEmit` |
| `bun test` | testes (watermark · markdown · download-mime · refresh · csrf · cookies · sentry · watermark-queue · ebook-prefs · tool-lock · continuity · copy-sem-ia — rode com **sandbox off**, gotcha do monorepo) |
| `bun run check` / `check:fix` | Biome |

Da raiz: `bun run dev:community`, `build:community`, `typecheck:community`.

> ⚠️ **Build = `next build` (Turbopack) + React `^19.2.4` + Next `^16.1.6`** — alinhado ao projeto de
> referência `comunidade-sistema-zero` (builda limpo nesse combo). Havia o bug do Next 16
> (`useContext null` no prerender estático de `/_global-error`//_not-found): a causa REAL **não** era
> versão/builder — era rodar o build via **`bun run --filter` a partir da RAIZ** do monorepo. O `next`
> hasteado na raiz e seus **workers de static-export** resolviam o React de forma inconsistente
> (dispatcher nulo). **Fix:** os scripts da raiz (`build:community`/`build:admin`) rodam **package-local**
> (`cd packages/<app> && bun run build`), NÃO `--filter`. Builda limpo de forma determinística (12/12).
> NÃO há `global-error.tsx` custom (usa o default do Next, como a referência); `app/not-found.tsx` é
> página normal. (Issues: vercel/next.js #84994/#85668/#86178.)

## Env (`.env.example`)

- `GATEWAY_URL` (default `http://localhost:3000`; **em prod é OBRIGATÓRIO explícito** — fail-fast).
- Verificação do access token — **pelo menos UM**: `JWT_HS256_SECRET` (dev/local, MESMO do
  auth/gateway) e/ou `JWT_JWKS_URL` (**produção** — o auth emite RS256; usar o JWKS via gateway:
  `http://api-gateway.railway.internal:3000/auth/.well-known/jwks.json`). ⚠️ **Em produção o boot
  EXIGE `JWT_JWKS_URL` e RECUSA `JWT_HS256_SECRET`** (full review 2 — HS256 fraco forjaria a
  sessão local de mídia/downloads).
- `JWT_ISSUER`/`JWT_AUDIENCE`: **OBRIGATÓRIOS em produção** (fail-fast no boot — mesma regra do
  gateway/admin; prod = `sistemazero-auth`/`sistemazero`); em dev, casar com o auth ativa a checagem.
- `SENTRY_DSN` (opcional): espelho de erros LOCAIS (pipeline de mídia/watermark + exceções de
  Route Handler/RSC via `onRequestError`). Ausente = no-op. ⚠️ **Sem SDK** — `src/server/sentry.ts`
  fala o protocolo de ingestão via `fetch` (o tracing do standalone/Turbopack não copia pacotes
  externos de forma confiável; mesma decisão do admin).

**Fail-fast de boot:** as regras acima vivem em DOIS lugares que precisam ficar em sincronia —
`src/instrumentation.ts` (cobre `next dev`; ⚠️ em PRODUÇÃO o Next 16 não roda `register()` no
boot) e **`scripts/boot-check.mjs`** (o fail-fast REAL de prod — launcher do CMD do Dockerfile:
valida e só então importa o `server.js` standalone).
- `FUNNEL_URL` opcional — fallback da página de vendas (curso sem `metadata.salesPageUrl`):
  em `/cursos` (sem ela e sem metadata, o card bloqueado fica não-clicável) e na modal
  Compartilhar da classificação do curso (sem URL, o botão Compartilhar é ocultado).
  Dev = `http://localhost:4321` (funil local); prod = domínio real do funil.
- `APP_PUBLIC_URL` opcional — origem pública absoluta deste app (ex.:
  `https://comunidade.sistemazero.com.br`), usada no QR do **certificado** (aponta p/
  `/validar/:id`). Ausente → o QR codifica só o caminho (degradado; **setar em prod** p/ o QR
  resolver ao ser escaneado). Implementação no member-shell (`server/certificate-pdf.ts`).
- `R2_ACCOUNT_ID`/`R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY`/`R2_BUCKET`/`R2_PUBLIC_URL`
  opcionais — upload de avatar (ausentes → 503 amigável; mesmo bucket do admin: dev = `testes`
  com `R2_PUBLIC_URL` r2.dev · prod = `comunidade-sistema-zero` com `cdn.sistemazero.com.br`).
- `R2_PRIVATE_BUCKET` opcional — leitura dos materiais didáticos p/ o download com marca d'água
  (mesmas credenciais; SEM acesso público: dev = `testes-privado` · prod =
  `comunidade-sistema-zero-privado`; ausente → download responde 503).

## Deploy (Railway)

- Serviço próprio via **`packages/familia/railway.json`** (builder DOCKERFILE, build context =
  RAIZ do monorepo, `healthcheckPath: /api/healthz`, watchPatterns community+**core**+
  member-shell+**studio**+ui+lock). ⚠️ O community empacota o **studio** TRANSITIVAMENTE (pelo
  member-shell, que renderiza o bloco de Estúdio da aula) e o **core** — sem elas nos patterns o
  app servia um bundle velho desses pacotes. Cobrir TODA dependência `workspace:*`.
- **Dockerfile** (espelha o admin): build em `node:22-bookworm-slim` com o binário do **bun**
  copiado de `oven/bun:1` só p/ `bun install` (workspace); `next build` roda **package-local com
  runtime Node** (`npm run build`). Runner copia `.next/standalone` (árvore espelha o monorepo —
  `outputFileTracingRoot` = raiz) + static + public e roda `node packages/familia/boot-check.mjs`
  (fail-fast de env → `server.js`). `PORT` injetado pelo Railway (fallback 3007), `HOSTNAME=::`.
  `output: 'standalone'` + `poweredByHeader: false` no `next.config.ts`.
- `/api/healthz` é liveness puro (sem auth, sem tocar upstream). **Security headers + CSP vivem
  no `next.config.ts`** (`headers()`, cobrem TODAS as rotas incl. `/api/me/avatar` e estáticos):
  XFO DENY, nosniff, Referrer-Policy, Permissions-Policy, **COOP/CORP**, `X-Robots-Tag: noindex`,
  **HSTS em prod** e CSP (frame-src allowlist + worker-src blob + base-uri/form-action/frame-ancestors;
  `https:` em script/style/font/connect/img/media — o srcDoc do embed herda a CSP do pai).
- ⚠️ **RÉPLICA ÚNICA (não escalar horizontalmente sem refatorar):** o single-flight do refresh
  (`refresh.ts`) e o gate da marca d'água (`watermark-queue.ts`) vivem em `globalThis` — POR
  PROCESSO. Com 2+ réplicas, duas rotações do mesmo refresh colidem no claim atômico do auth
  (logout aleatório) e o teto de memória da marca vira teto POR réplica. Mesma régua do admin.
- ⚠️ **Tracing de externos no standalone (verificar no 1º deploy):** o `next build` (Turbopack)
  não copia `serverExternalPackages` (ex.: `sharp`) p/ o `.next/standalone/node_modules` de forma
  confiável (descoberta do admin) — aqui o sharp atende avatar E marca d'água de imagem. Confirme
  que `sharp` chega ao container; se não, o Dockerfile deve copiá-lo explicitamente.
- Envs de prod: `GATEWAY_URL` + `JWT_JWKS_URL` (+ `JWT_ISSUER`/`JWT_AUDIENCE` obrigatórios; SEM
  `JWT_HS256_SECRET` — o boot recusa) + `FUNNEL_URL` + R2_* (incl.
  `R2_PRIVATE_BUCKET=comunidade-sistema-zero-privado`) + `SENTRY_DSN` (opcional).

## Setup local (e2e)

1. Postgres :5433 + migrations (`db:auth:migrate`, `db:members:migrate`, `db:payments` via package).
2. Suba auth :3002, catalog :3003, members :3004, payments :3001, messaging :3006, gateway :3000
   (MESMO `JWT_HS256_SECRET`; `MEMBERS_INTERNAL_TOKEN` casando gateway↔members).
3. Crie o aluno de teste no Auth e conceda acesso ao curso escolhido pelo Admin. O seed antigo
   do No Comando da IA foi removido; não recrie o produto retirado para montar fixtures.
4. `bun run dev:community` → `http://localhost:3007` → login → home → curso → aula.
5. Materiais c/ marca d'água: exige `R2_*` + `R2_PRIVATE_BUCKET=testes-privado` no `.env`
   (bucket já criado na Cloudflare, 04/06/2026; o MESMO de `R2_PRIVATE_BUCKET` do admin —
   admin escreve, community lê; `packages/admin/scripts/verify-private-bucket.ts` valida o acesso).

## Contratos consumidos (via gateway)

- Auth: `POST /auth/login|refresh|logout`, `GET /auth/me`, `POST /auth/forgot-password` (5/min/IP),
  `POST /auth/reset-password`, `POST /auth/otp/request` `{email, purpose}` (5/min/IP, sempre 200),
  `POST /auth/otp/verify` `{email, code}` (→ tokens), `POST /auth/password/reset-otp`
  `{email, code, newPassword}`, `PATCH /auth/me` `{firstName?,lastName?,phone?,avatarUrl?}` (SEM
  e-mail; `avatarUrl` setado pelo handler do upload; ⚠️ a borda do community —
  `/api/auth/me` — exige `phone` SÓ-DÍGITOS 10–11 e NÃO aceita `null`: telefone é
  OBRIGATÓRIO no perfil — todo comprador o cadastra na compra e o ensure-buyer do auth
  faz backfill p/ conta pré-existente sem telefone; o form usa a máscara BR de
  `@sistemazero/ui/phone`), `POST /auth/me/password`
  `{currentPassword,newPassword}` (revoga todas as sessões).
- Helpdesk: `GET|POST /helpdesk/portal/tickets`, `GET /helpdesk/portal/tickets/:id` e
  `POST /helpdesk/portal/tickets/:id/messages` chegam pelo gateway e são expostos pelo BFF em
  `/api/helpdesk/portal/*`. A rota adulta `/ajuda` usa o `CustomerHelpdeskPortal` compartilhado:
  tickets são sempre do titular autenticado, notas internas não chegam ao browser e uma mensagem
  do cliente reabre o chamado quando ele aguardava resposta. O item **Ajuda** pertence à
  navegação principal adulta (menu lateral e "Mais") e `/ajuda` fica nos `protectedPrefixes`.
- Members (JWT + x-internal-token injetados pelo gateway): `GET /members/courses` →
  `{courses: MyCourseView[]}` (+`continueLessonId`); `GET /members/catalog` →
  `{courses: CatalogCourseView[]}` ("Todos os cursos": published + `hasAccess` + `salesPageUrl` —
  a página `/cursos` resolve `salesPageUrl ?? FUNNEL_URL` no server, o card bloqueado abre a
  página de vendas em **NOVA aba** (`target="_blank" rel="noopener noreferrer"`) e filtra/busca
  client-side com estado na URL `?q=&acesso=&ordem=`); `GET /members/courses/:slug` → `CourseDetailView`
  (módulos+outline + `continueLessonId`: última aula acessada > 1ª não concluída > 1ª);
  `GET /members/courses/:slug/lessons/:lessonId` → `LessonDetailView` (**busca por ID**, blocos
  `kind: rich_text|video|image|audio|quiz|embed|ebook|studio` + anexos + `positionSeconds`; bloco quiz vem
  **SEM gabarito** e com `quizState`; **bloco `studio`** vem com a config inteira (`initialProject`/level/
  allowlist — não é segredo) + `studioState{submitted}` — o editor embarcado roda no client (ssr:false),
  WIP no IndexedDB local, e "Enviar meu projeto" faz `POST /api/members/lessons/:lessonId/blocks/:blockId/studio-submission`;
  **anexo vem SEM `url`** — o download é pela rota BFF
  `/api/cursos/:slug/aulas/:lessonId/anexos/:id`, que resolve a localização real via
  `GET …/attachments/:attachmentId/resolve` → `AttachmentDownloadView{storageRef}` e aplica a
  marca d'água — ver invariante 1; **bloco `ebook` também vem SEM `url`** — o livro 3D busca o PDF
  pela rota BFF `/api/cursos/:slug/aulas/:lessonId/blocos/:blockId/ebook`, que resolve via
  `GET …/blocks/:blockId/ebook/resolve` → `EbookDownloadView{title,storageRef}`, aplica a MESMA
  marca d'água de PDF e serve INLINE com `private, no-store`); `POST /members/lessons/:lessonId/complete` (→ **409
  `QUIZ_GATE_NOT_PASSED`** se houver quiz com `passingScore` não aprovado, **ou 409
  `STUDIO_GATE_NOT_SUBMITTED`** se houver bloco `studio` sem projeto enviado — a UI desabilita o
  botão (`blockedByQuiz`/`blockedByStudio`) e silencia o auto-complete); `PUT /members/courses/:slug/lessons/:lessonId/position`
  `{positionSeconds}` (BFF expõe como `POST /api/members/lessons/:id/position` com
  `{courseSlug, positionSeconds}` — POST porque `sendBeacon` não faz PUT; parse tolerante a
  text/plain); `POST /members/lessons/:lessonId/blocks/:blockId/quiz-attempts` `{answers}` →
  `{score, passed, passingScore, retryAvailableAt, questions[correções+explicações]}` (gabarito
  SÓ aqui; 429 `QUIZ_COOLDOWN` por 5min após reprovar — a UI mostra countdown MM:SS).
  Navegação prev/next é DERIVADA do outline (a API não fornece). Views em `src/lib/types.ts`
  (espelham `members/src/application/mappers/views.ts` — NÃO os tipos admin).
- **Alça do índice da aula (19/09/2026):** o player adulto monta `EdgePanelHandle` do pacote UI
  como irmão da gaveta, não no cabeçalho do conteúdo. A alça branca usa `--lesson-outline-width`
  (18rem no desktop; `min(20rem,90vw)` no celular), a mesma largura da gaveta, para seguir sua
  borda na transição e ficar visível na borda da tela quando fechada. O botão antigo no topo saiu.
- **Trava sequencial das aulas (estilo Duolingo, 06/2026):** `LessonOutlineView.locked` (do
  members) marca aulas ainda bloqueadas (curso com `sequential_lock` ON e aulas anteriores não
  concluídas). A lista do curso (`cursos/[slug]/page.tsx`) renderiza a aula travada com cadeado
  NÃO clicável; a página da aula (`aulas/[lessonId]/page.tsx`) anula o `nextHref` quando a próxima
  está travada e, no **423 `LESSON_LOCKED`** do `getLesson`, mostra um recado gentil (`LessonLockedNotice`)
  em vez de erro. Equipe interna ignora a trava (vem tudo `locked:false`). O gate confiável é o members.
- **Classificação do curso (estilo Udemy)**: o detalhe do curso traz `myRating`
  (`CourseRatingView {rating 1..5 passo 0.5, comment, feedbackAnswers, …} | null`) e
  `salesPageUrl`. Na página da aula, link **"Deixe uma classificação"** na sidebar (abaixo do
  progresso); na página do curso, o botão contornado **"Avaliar o curso"** (`trigger="button"`) —
  renderizados SÓ com `myRating === null`; assim que a nota é salva o link some
  (sem edição posterior nesta fatia). Fluxo de 5 modais (`course-rating-flow.tsx`, Dialog do
  ui com `titleAlign='center'` + `onBack`): (1) estrelas com MEIA estrela (`StarRating` do
  `@sistemazero/ui` — clicar já persiste) → (2) frase pela nota + textarea → (3) 6 perguntas
  Sim/Não/Não sei opcionais (Pular) → (4) agradecimento (UserAvatar + **só o nome, NUNCA o e-mail** — info sensível: `getUserDisplayName(first,last,null)` + nota + comentário)
  → (5) compartilhar: input readonly com `shareUrl` (`salesPageUrl ?? FUNNEL_URL`, resolvido
  NO SERVIDOR pela page) + Copiar (clipboard + fallback execCommand + toast). CADA passo faz
  `PUT /api/members/courses/:slug/rating` com o estado ACUMULADO (fechar no meio não perde
  nada; gateway → `PUT /members/courses/:slug/rating`). "Salvar e sair"/fechar →
  `router.refresh()`. A page passa `viewer` (nome da session + avatar de `getMeReadonly`).
- **Certificado de conclusão** (bloco `kind:'certificate'` na última aula — renderer do
  member-shell `CertificateBlockView`): estado via `GET /api/members/lessons/:id/blocks/:id/certificate`
  (elegível só com TODAS as outras aulas concluídas), **POST** na mesma rota emite (idempotente) e
  baixa o **PDF** (stream, mesma origem). A página PÚBLICA **`/validar/:id`** (sem login, FORA dos
  protectedPrefixes, `noindex`) + o shim **`/api/certificates/:id/validate`** (FORA do matcher do
  proxy) mostram a validação por QR. O members é o portão (ver §members CLAUDE.md); o PDF/QR/R2 e a
  página vivem no member-shell. Env `APP_PUBLIC_URL` (QR).
- **E-book / livro 3D** (`components/community/ebook/*`): bloco `ebook` renderiza o PDF como
  livro 3D interativo — folhas com dobra real (SkinnedMesh + cadeia de bones por folha, damp por
  frame; frente da folha i = página 2i+1, verso = 2i+2), virar por clique na página ou botões
  HTML (acessíveis), inclinação leve por drag (OrbitControls restrito), flutuação idle.
  **Orientação DE FRENTE** (ajustes 04/06/2026): folha não virada = rotação 0 (livro fechado
  mostra a CAPA pro leitor), virada = −π; verso da última folha sem página = **contracapa
  escura** (`BACK_COVER_COLOR`). **Empilhamento (gotcha)**: a fórmula `(page − number)·d` da
  técnica de referência INVERTE a pilha esquerda (a capa cobria a página atual a partir de ~3
  folhas viradas) — cada pilha desce na ordem certa (recém-virada por cima), o topo esquerdo
  fica 2 gaps acima do direito (folha em virada nunca colide com o novo topo direito; pilhas
  não se sobrepõem em x) e `SHEET_GAP = 1.4×espessura` (faces coplanares = z-fighting). **Legibilidade**: `Canvas flat` (SEM tone mapping — ACES lavava
  o contraste do texto), texturas 1536px + `anisotropy 16` e **luzes calibradas p/ a página de
  frente renderizar a ~1.0** (modo físico do three r155+ divide a difusa por π — ambiente 2.75 +
  direcional 0.5; intensidades baixas deixam o papel CINZA, percebido como "overlay escuro") +
  **slider de brilho da página** (Sun + range 0.5–1.0 ao lado do fullscreen, multiplica as duas
  luzes; preferência em localStorage `sz:ebook:brightness` via `ebook-prefs.ts`, puro/testado). **Tela
  cheia** no container (Fullscreen API, mesmo padrão do `vimeo-player`; em fullscreen o
  `aspect-video` vira `h-full` e o **zoom por scroll LIGA** — fora dela ficaria sequestrando o
  scroll da página). Fundo = gradiente radial calmo (azul-escuro). Texturas via pdf.js (worker
  do próprio bundle — CSP tem `worker-src 'self' blob:`), janela lazy folha±2 com
  `texture.dispose()` (keep ±3; PDF grande não estoura GPU). O PDF chega da rota BFF já com a
  **marca d'água do aluno** (mesma pipeline dos anexos) → a marca aparece nas próprias páginas
  do livro. Deps: `three` (+`transpilePackages`), `@react-three/fiber@9` (React 19),
  `@react-three/drei@10`, `pdfjs-dist@6` — TUDO atrás de `dynamic ssr:false` (só entra no
  bundle quando a aula tem bloco e-book).
- **Player Vimeo** (`vimeo-player.tsx` + `@vimeo/player`, bundle local — postMessage com o
  iframe; a CSP `frame-src player.vimeo.com` já cobre, sem mudança no proxy): watermark com o
  e-mail do aluno, fullscreen custom no CONTAINER (mantém o watermark em tela cheia), retoma
  `positionSeconds` salvo (`setCurrentTime` no ready, ignora RangeError) e auto-conclui a ~90%
  assistido (uma vez). A posição persiste com throttle de ~12s + flush em pause/ended +
  `sendBeacon` em visibilitychange/pagehide/unmount (`lesson-player-client.tsx`). Os blocos
  recebem tudo via `LessonPlayerContext` (sem prop-drilling); YouTube/file seguem com embed
  simples. `player.destroy()` no cleanup (remove o iframe; o React só desmonta o container).
- Payments: `GET /payments/my` (`?limit&offset`) → `Paginated<PaymentView>` (PÚBLICA, sem dados do
  cliente; o backend filtra pelo e-mail das claims); `GET /payments/my/:id`. Valores em **string**
  (centavos) → `formatCentsStr`. **Minhas assinaturas (07/2026):** `GET /payments/my/subscriptions`
  + `DELETE …/:id` (shims sobre `shell.routes.paymentsMySubscription*`); a `/compras` ganhou a
  seção `SubscriptionsSection` (status, R$X/mês|ano, próxima cobrança DERIVADA via
  `nextChargeDate`, cancelar com Dialog deixando claro "acesso até o fim do período já pago").
  Some quando não há assinaturas.

## Checklist antes de finalizar

- [ ] `bun run typecheck` limpo · `bun test` verde (sandbox off) · `bun run check` (Biome) limpo · `bun run build` passa.
- [ ] Nenhum `server/*`/`env` importado por Client Component. Sem `any` novo.
- [ ] Bloco de aula novo? Renderer seguro (sem `src` cru em iframe; sandbox sem allow-same-origin).
- [ ] Novo endpoint do gateway? Atualizou `src/server/*` + tipos + este `CLAUDE.md`.
- [ ] Mexeu nas regras de env? `src/instrumentation.ts` e `scripts/boot-check.mjs` em SINCRONIA.
- [ ] Chamada de saída nova? Propaga `x-forwarded-for`/`x-request-id` + `AbortSignal.timeout`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Arquipélago na comunidade adulta (fase3-13, 29/10/2026)

`/arquipelago` monta `ArquipelagoHostAdulto` (a entrada adulta do member-shell: a porta no palco,
sem mascote) e o jogo veste a pele adulta pelos tokens deste `globals.css` (`--carta`, `--cta`,
`--cta-degrau`, `--font-sans`, `--font-display`), que a raiz do jogo herda. Desde o tema do Família
(03/12/2026) não existem mais `--noite`/`--palco` aqui (o jogo cai nos literais dele) e o
`globals.css` devolve à `.arq-adulto` os acentos vivos (`--menta`, `--dourado`).
Sem família: os shims `api/arquipelago/irmaos/*` saíram e o host recusa `/irmaos` fora do Kids.
O item do menu continua pela liberação do serviço (`ARQUIPELAGO_PUBLICOS`). Lista de lançamento:
`docs/plans/2026-10-29-arquipelago-lancamento-adulto.md`.

## Minijogos aprovados do Arquipélago (29/10/2026)

As rotas GET /api/arquipelago/minijogos e /:id usam o mesmo repasse do member-shell que o Kids. A conta adulta abre somente suas cópias aprovadas. Player e autorização continuam compartilhados.


## P1-02 E6/E7 — curso nativo, prévia e certificados próprios (02/12/2026)

- `getMyCourse[Readonly]` retorna `NativeCourseDetailView`: `study` conserva os fatos reais;
  `content_preview` tem metadados e progresso nulo. Páginas de curso/aula distinguem os modos
  antes de consultar avatar/perfil/gamificação. Retomada usa `studyCourseOf`, sem progresso fictício.
- `LessonContentPreview` remove explicitamente o contexto de estudo. `LessonContentLocation`
  fornece só curso/aula para materiais e e-books: o BFF autoriza cada leitura com fonte atual;
  nenhuma evidência de aluno é enviada. Autoria isolada continua sem URL protegida.
- `CertificateStateView` também distingue estudo/prévia. Já emitido baixa por ID com GET;
  uma emissão nova usa POST idempotente e relê o estado real depois do PDF. A lista própria
  `/certificados` (e `/pais/certificados` no Kids) independe da licença atual do curso.
- Cursor da lista preserva UTC6; pendência de classificação não vira ausência. Corpo público
  não recebe `readReceipt`. Downloads/ACKs tardios são ignorados após troca de alvo/sessão.
- Conferência dirigida: `native-course-pages`, `native-course-presentation`,
  `native-course-client`, `native-certificates-ui` e regressões de certificados/materiais.
  São provas de UI/transporte; a autoridade real fica nos produtores e no backend nativo.
  Não representam aceite/deploy de P1-02 nem substituem os checks remotos.


## Bibliotecas parentais — revisão de composição (05/12/2026)

`/aprender/bibliotecas` tem layout próprio com `sz-session` e `FamilySessionBoundary`, além do
isolamento por adulto+filho no cliente. Usar `libraryFetch`/`sessionFetch`, com `x-sz-viewer`.
O BFF compara viewer e SID com a sessão parental atual, e o Members continua decidindo guarda,
permissão e cobertura. Sugestões são paginadas pelo contrato Core, com botão para continuar e
preservação da lista se uma página falhar. Não voltar ao prefixo fixo de200 nem usar cookie novo
para intenção de uma página antiga. Prova visual `tests/library-browser.mjs` usa CSS/fontes reais
com API controlada; não prova o serviço Auth nem o pagamento.


## Histórico das duplas (FAM89,05/12/2026)

O histórico tem filtro explícito por filho e paginação20; o vazio é dessa criança. A criação
continua escolhendo duas. Viewer/roster/filtro definem vidas distintas: trocar A→B→A cancela a
operação visual antiga e não permite um ACK recarregar o filtro anterior. O cleanup ocorre no
commit(useLayoutEffect), sem esperar efeito passivo. Preservar sessionFetch/prova do documento.

## Continuação do Mural da família (FAM-90, 05/12/2026)

`/criar/mural?aba=familia` usa `FamilyShowcaseFeed` e a BFF `/api/hub/showcase/family`.
SSR sem sessão regular local não consulta nem fornece seed familiar. O documento fornece
viewer/SID originais e boundary próprio. O cliente valida cada página, acumula jogos e
preserva retry; 409 de mudança do roster limpa tudo e busca de novo sem o seed antigo.
Viewer, SID ou nova referência de seed SSR iniciam outra vida, mesmo com conteúdo idêntico.
Cleanup de layout, abort e guard pós-JSON impedem ACKs da vida anterior. Não recolocar mocks
parciais globais de Next nos testes para simplificar essa borda.


## Demos próprias e sessão da loja (05/12/2026)

Meus experimentos aparece fora do catálogo de novos inícios, com páginas privadas
e requalificação na abertura. Demo fecha callbacks de sessão antiga; prazos já
vencidos exigem refresh antes de renderizar edição/jogo. Exportação usa o projeto
salvo no formato nativo. As ações de assinatura no BFF exigem
viewer e SID do documento, inclusive quando a conta é a mesma e só o cookie mudou.


## Rascunhos adultos com sessão atual (revisão Família115,05/12/2026)

Cursos e oficinas usam LearningDocument nos layouts: SID regular verificado e
DocumentSessionBoundary. O player normal captura viewer+SID+lesson por montagem,
sem reutilizar a cloud de outra vida; fechamento é terminal, flush conserva a origem,
ACK/erro/sucesso tardios não alteram a próxima tela. Concluir envia viewer e o BFF
confere também o SID documental. Preview/suporte seguem política própria.
O BFF adulto lesson-* passa pela fachada privada atual; não usa fallback JWT.
Histórico não classificado fica em hold. V1 não implementa30/90 de novos cursos
adultos: esse encadeamento permanece gate comercial, não usar perfil infantil falso.

## Celular, tablet e computador (regra de 01/01/2027)

Funcionar bem nos três é requisito de toda página, ferramenta e atividade, e não acabamento. Quem tem
filho usa quase sempre o celular. Antes de entregar uma tela, abra em 320, 360, 390, 768, 1024 e 1440:

- nada passa da largura, e nenhuma palavra parte no meio. `[overflow-wrap:anywhere]` em título esconde
  coluna estreita demais: a grade encolhe e a palavra quebra. Use `break-words` e dê espaço à coluna;
- na aula, em celular, o vídeo aparece ao abrir, sem rolar: a barra marinho tem duas linhas (voltar e
  título; "Texto maior", "Ouvir" e "Aulas") e "Parte 2 de 4" divide a linha com "Ler a transcrição".
  `mesa-cursos-browser.mjs` reprova quando menos de 70% do vídeo aparece em 360 × 640.
- de 1024 a 1279 px o menu do lado já aparece, e o meio tem só uns 660 px, menos que no tablet em pé.
  Coluna fixa de 20rem ao lado do conteúdo começa em `xl:`, e não em `lg:`;
- tabela ou linha com colunas fixas dentro de um cartão mede o cartão, e não a tela (`@container` com
  `@min-[600px]:`), porque no notebook ele divide o espaço com a lateral;
- alvo de toque com 44 px, campo com letra de 16 px e nada que dependa de passar o mouse;
- em 360 × 640, o principal da tela aparece sem rolar.

O fluxo `familia-larguras` abre no GitHub cada tela que uma prova de navegador fotografa inteira e mede
tudo isso em seis larguras (`tests/fixtures/larguras.mjs`). Prova nova entra na lista dele. Para uma só:
`FAMILIA_LARGURAS=1 node packages/familia/tests/<prova>-browser.mjs`.

O alto das ferramentas de curso é uma peça só: `ToolPath` e `ToolHeader`, em
`components/familia/course-tools/tool-header.tsx`. Ferramenta nova usa as duas.

## Ferramentas de curso na Família

A área abaixo do cabeçalho usa CourseTools somente quando há chaves habilitadas. Acrescente a tela em cursos/[slug]/ferramentas com a chave do registro de core e o mesmo controle de acesso da página criar-um-jogo. Reutilize useProfiles, ChildSelector e ChildForm. Mudar preserva a ficha e acrescentar gera outra. O mapa antigo pertence à primeira. Para revisar as histórias, na raiz execute bun --no-env-file packages/familia/scripts/revisao-jogos.ts revisao.html. A prévia é local e não habilita o curso.

## Arte compartilhada do Jogo de Treino

A página da Família usa o motor gerado pelo Estúdio no documento isolado da ferramenta. Mantenha as regras dos jogos da Família em `familyRuntime.ts` e `familyBoards.ts` da extensão. A camada de cenário é independente da fala, do personagem e dos controles. O bico fica atrás do texto e os espaços de preços mudam apenas na tela.

Para acrescentar cenário, desenho ou nome, parta de `packages/studio/src/official-extensions/training-game`. Use as funções de `visual/illustrations.mjs` para o cenário, a mesma chave em `drawings.json` e `lexicon.json` para a figura, e `visual/names.ts` para sinônimos. Veja o passo a passo no CLAUDE.md do Estúdio. Regere a arte e a cópia de Família com `gen:training-visual` e `gen:family-training` no pacote studio. Confira `check:family-training` e jogue também uma partida salva. As cópias em `src/components/familia/course-tools` são geradas.

A arte anterior é substituída ao abrir uma partida existente. Preserve a ficha, a versão, as escolhas e o sorteio. O cenário e a pessoa ficam em elementos persistentes. Só o tabuleiro e os controles mudam a cada ação. Até 12 anos, o elenco de `familyPeople.mjs` acompanha a pergunta. A partir de 13, use apenas o cartão. O arquivo gerado do motor é carregado quando a ferramenta abre. Os oito personagens grandes e a tabela dos 85 assuntos não pertencem à carga normal do Estúdio.

Para alterar um assunto, edite `themes.json` da ferramenta. Confira lugar, personagem, destino e obstáculo com a tabela editorial de `docs/propostas/vilao-em-aliado-2026-12-30/gen`. Cada caminho usa um obstáculo de cenário ou um desenho do dicionário, com a frase correspondente em `NO_CAMINHO`. Mantenha destino e bagagem distintos. O gerador escreve as miniaturas em `public/treino`. Confira os testes de material, as rotas nos oito níveis e as imagens de caminho e lista dos 85 assuntos no artefato criar-um-jogo-chromium. As prévias dos cartões são inertes. Para conferir a interação no teste, use a partida jogável.

A busca de assunto fica em `course-tools/theme-search.ts`. Ela prioriza o nome do assunto, as palavras da criança (como Lego, princesa e slime), o grupo e, por último, o que aparece no jogo. O adereço de um assunto só entra quando nada mais serve, para "avião" não trazer Dinossauros. Cadastre novas palavras em `theme-search-aliases.json`, no assunto cujo jogo combina com elas, e confira a busca em `material.test.ts`. O seletor monta a lista ao abrir e prepara o índice na primeira busca preenchida.


## Plano Telas Aliadas

A entrada é `/cursos/[slug]/ferramentas/plano-telas-aliadas`. O curso fornece a liberação por ferramenta, as aulas e a ficha comum a Criar um jogo. A primeira visita pede os dias. Com uma semana guardada, entra em Hoje e mostra o resumo da semana passada quando houver. A prévia da equipe fica sem gravação.

As telas e as regras de largura ficam em `src/components/familia/course-tools/plan/`. A prova do GitHub usa a moldura da Família, fichas fictícias, duas aulas com jogos guardados e o gerador do Members. Confira as fotos de Chromium e WebKit em `familia-larguras.yml`. A frase precisa caber antes da rolagem em 360 × 640. A voz depende do aparelho. Os dois PDFs carregam o gerador ao tocar. O cancelamento por e-mail usa `/lembrete-do-plano` e só envia a assinatura ao confirmar.

### O que eu digo agora?

A rota o-que-eu-digo-agora lê os textos no servidor depois de conferir o acesso. A página aconteceu-algo-estranho exige o curso com Dizer habilitado, desde o primeiro dia. Preserve a situação e o tempo apenas na memória. Não os envie em endereços, chamadas de rede, telemetria ou síntese de voz remota. Para gerar o material rode bun packages/familia/scripts/dizer.mjs na raiz e confira com --check. A prova dizer-browser.mjs cobre Chromium e WebKit, incluindo os desenhos sem rede.

## Atividades prontas da Família

Frustrações e crises reúne quatro atividades em `lesson-activities/crises`. A chegada a Na sua casa libera a parte obrigatória. A anotação ou o combinado continua opcional. Confira a espera em 360 × 640 antes de medir controles, pois a medição rola a tela. A prova `tests/crises-browser.mjs` abre o player nas seis larguras. As 88 cenas incluem a escolha em que o adulto segura o potinho sem o Beto tentar.

A rota da aula injeta FamilyActivities apenas na Família. Em lesson-activities, cada tela usa o identificador do registro de course-tools. A ficha é comum às ferramentas e o catálogo se limita aos assuntos da pessoa. A reflexão de abertura é opcional. O comparativo aparece só depois da resposta final. A prova dez-atividades-browser.mjs usa dados fictícios e captura 360, 768 e 1440 px em Chromium e WebKit. Confira também 320, 390 e 1024 px.

# Mesa da família: implantação

O redesenho da área dos adultos (`packages/familia`), pela proposta aprovada no canvas
"Família 18+ · proposta tela a tela" (15/12/2026). Cópia durável do desenho:
`docs/propostas/familia-mesa-2026-12-15/`. Sete lotes, um commit por lote na `staging`.

| Lote | Escopo | Estado |
| --- | --- | --- |
| 1 | Moldura, tema e peças (todas as telas) | feito |
| 2 | Início e as variações | feito |
| 3 | Minha família e a página da criança | feito |
| 4 | Aprender | a fazer |
| 5 | Criar e Comunidade | a fazer |
| 6 | Recados, Conta e Ajuda | a fazer |
| 7 | Entrada e estados | a fazer |

## Lote 1: moldura, tema e peças

- **Tokens** (`packages/ui/src/tokens/recipe.ts` → `palettes/community.css`, papéis em
  `system-familia.css`): chão `#EEF3FA`/`#E3EAF4`, linha `#D9E1EE`/`#C3CEDF`, marinho `#012C73`,
  estrela `#FDB002`, um tom por parte (Minha família `#A64B00`, Aprender `#0062D6`, Criar `#B4235F`,
  Comunidade `#00727A`, Conta `#012C73`) com o suave de cada um e os estados ok, atenção e erro.
- **Peças** no `globals.css` do Família: botões, chips, etiquetas, filtros, abas sublinhadas,
  interruptor, barra, tabela, ladrilhos de ícone, a bolinha da criança e o cabeçalho tingido.
- **Cabeçalho da parte:** `PageBand` com `tone` e `icon` (Aprender, Bibliotecas, Criar, Recados,
  Comunidade e Mural).
- **Menu:** trilho marinho de 248 px, item ativo em pílula branca, o número de decisões em amarelo
  em Minha família, o bloco Crianças na cor da faixa, Recados, Ajuda, Conta e o cartão da pessoa.
- **Celular:** barra marinho com Recados e o avatar (que abre "Você"), cinco abas (Comunidade no
  lugar de Mais) e `/mais` como a página "Você", com Sair.
- **Dado novo:**
  - `GET /members/parents/children-bands` (members, borda `members-children-bands`, contrato
    `ParentChildBandsSchema` no core, `getChildBandsReadonly` no member-shell): a faixa de cada
    criança, com a mesma régua de guarda do resumo dos pais.
  - `GET /api/familia/pendencias` (BFF do Família): o número de decisões, somando aparelhos, pedidos
    do Mural, autorizações que mudaram e o responsável que aceitou, pelas rotas de cada criança.
- **Divergências do desenho:**
  - a prancha pede a faixa no diretório dos responsáveis; ela veio numa rota própria do members
    (o diretório é do Auth e não conhece a faixa, que o members compõe);
  - o bloco "Precisa de você" do Início segue com os aparelhos e o Mural da forma de antes e passa
    a ler a mesma soma no lote 2.
- **Provas:** `tests/mesa-moldura-browser.mjs` (fotos em `.cache/fase1-familias/mesa-moldura/`),
  `tests/menu-recolhivel.test.tsx`, `tests/pending-decisions*.test.ts`, os contratos de
  `packages/ui/tests` e `members/tests/integration/guardian-child-bands.test.ts`.

## Lote 2: o Início e as variações

- **Telas:** com decisões (`Inicio`), em dia (`InicioEmDia`), uma criança (`InicioUmaCrianca`), sem
  curso (`InicioSemCurso`), leitura que falhou (`InicioIncompleto`), sem criança
  (`InicioSemCrianca`), só pela escola (`InicioEscola`) e celular (`InicioCelular`,
  `InicioCelularEmDia`). Tudo em `packages/familia` (ver o topo do `CLAUDE.md` do pacote).
- **Sem criança:** a linha "Primeiro: … · Mudar o que aparece primeiro" (resposta das boas-vindas),
  o curso e "Seu jogo em andamento" (a última criação do Estúdio), "Por onde seguir" nos tons das
  partes, Minha lista, Para você, Recados, "No Mural" (jogos de adultos dos últimos 7 dias), o cartão
  "Seu plano tem vaga para crianças" (só com vaga) e a linha do ritmo.
- **Só pela escola:** "Que bom te ver", a criança com "Em casa | Na escola", as atividades da escola
  da semana (ou as abertas), o recado mais novo da professora, "O que a escola vê / não vê" e o
  pacote da família com o preço real (`FAMILY_PACKAGE_BOARD_TEXT`).
- **Celular:** a mesma ordem das pranchas; "Precisa de você" em linhas curtas, o curso compacto, as
  crianças num carrossel com "1 de 2", "Nos próximos dias" depois delas e "Para você" numa faixa que
  rola. Nada rola de lado na página.
- **Dado novo:** cursos em andamento no resumo dos pais (`ParentDashboard.courses`), os dias da
  semana do adulto (`streak.weekDays`) e o próximo envio do resumo (`nextSendAt`), no members e no
  core.
- **Divergências do desenho:**
  - o resumo da semana sai na sexta às 17h (padrão de `PARENT_REPORT_DOW`/`HOUR`), e a tela diz o
    dia certo; a prancha diz "Toda segunda de manhã";
  - as frases não usam gênero ("Ver a semana de Theo", "Jogo publicado"), onde a prancha diz "do
    Theo", "da Sofia", "ele", "ela";
  - ficou de fora o que não tem dado: quem apresenta o curso (a bolinha "Helena" e "com Júlio"), o
    curso concluído e o certificado no "Escolha o seu próximo curso", a capa do jogo publicado, "Seu
    próximo passo" do jogo do Estúdio, "Um usa o tema do mês" no Mural, "Feita" e "3 de 4 feitas"
    nas atividades da escola (a tela diz Aberta ou Encerrada);
  - "Publicou N jogos" só aparece com uma criança (o jogo publicado ao lado da semana);
  - a resposta das boas-vindas guardada é resumida (quem escolheu "só eu" vira "Aprender para mim"),
    então o "Primeiro:" pode mostrar menos do que a pessoa marcou;
  - dispensar o cartão da vaga do plano vale para o aparelho (fica no navegador);
  - a letra mínima de 15 px faz algumas linhas quebrarem onde a prancha cabe numa só (o rodapé da
    criança na escola, o rótulo do progresso).
- **Provas:** `tests/mesa-inicio-browser.mjs` (fotos e pranchas em `.cache/familia-mesa/inicio/`),
  `tests/familia-so-escola-browser.mjs` (no CI), `tests/home-server.test.ts`,
  `tests/inicio-componentes.test.tsx` e `tests/school-screens.test.tsx`.

## Lote 3: o serviço

Quatro dados novos, cada um no seu commit: o recado do adulto também ao aprovar o pedido do
Mural (members 0334, o Kids mostra); todas as autorizações da criança e o "antes e agora" da
revisão (Auth, `consents/overview`); as permissões do Arquipélago por criança (arquipelago-api
0032); o convite de responsável para até 10 crianças num link só, a data de aceite e quem sugeriu
cada atividade (Auth 0063, members). "Jogar antes de decidir" ficou fora por decisão da pessoa:
o jogo só existe para tocar depois de publicado e nenhum adulto lê as criações da criança antes
disso. ⚠️ Ordem de deploy: os campos novos são opcionais no core, mas o member-shell antigo
valida estrito; o Família e o Kids sobem junto ou antes do Auth e do Members.

## Lote 3: Minha família (visão geral, Adultos da casa, Adicionar uma criança, Fazer junto)

A página da criança é de outra frente do mesmo lote. Detalhes do código no topo do `CLAUDE.md` do
pacote.

- **Telas:** visão geral (`Familia`, `FamiliaCelular`), `/minha-familia/responsaveis`
  (`Responsaveis`), `/minha-familia/criancas/nova` em três passos (`NovaCrianca`) e
  `/minha-familia/fazer-junto` (`FazerJunto`, endereço novo).
- **Endereços:** 308 de `/minha-familia/nova-crianca` para `criancas/nova` e de
  `/minha-familia/duplas` e `/minha-familia/oficinas` para `fazer-junto`. As pílulas da casca de
  Minha família saíram; Recados das crianças fica no mesmo endereço, com um link no pé da visão geral.
- **Dado novo:** nenhum contrato novo neste trecho. Usa os campos opcionais do core já existentes
  (`profileIds` no convite de adulto, `acceptedAt` do adulto, `suggestedByName` da sugestão).
- **Divergências do desenho:**
  - o título junta os nomes ("Theo, Sofia e os adultos da casa"), mas as frases não usam gênero
    ("Abrir o Kids de Theo", "a vaga de Lia");
  - ao lado do nome da criança aparece a faixa com as idades dela ("Construtor · 9 e 10 anos"): o
    diretório não traz a idade da criança;
  - "Precisa de você" é o mesmo componente do Início, com o cabeçalho tingido da parte (a prancha o
    desenha branco);
  - no celular, a visão geral mostra todas as crianças em cartões; as pílulas do topo levam à página
    de cada uma (a prancha `FamiliaCelular` mostra a Semana da criança escolhida, que é a página da
    criança);
  - "Arquipélago: tempo livre" muda de 5 em 5 minutos (a régua do members) e não diz quanto foi
    usado hoje (o limite é lido, o uso não);
  - os atalhos de Fazer junto na visão geral trazem frases gerais ("Os encontros e a gravação"), sem
    contar encontros nem sugestões;
  - Adultos da casa: a grade tem quatro colunas (a permissão "Conversar sobre as atividades" existe
    no Auth), o convite pede o email da pessoa (o Auth exige) e a frase "Ele recebe um aviso do que
    mudou" ficou de fora (não há esse aviso); "O que fica só com cada adulto" diz só o que o sistema
    garante;
  - Adicionar uma criança: a criança extra no pacote e "Pela escola" são linhas que levam a
    `/conta/assinar` e a `/bilhete` (a compra e o código não acontecem dentro do passo); a vaga
    aparece na lista depois de "Atualizar acessos disponíveis";
  - Fazer junto: as oficinas usam o catálogo ao vivo do member-shell (a agenda, "Antes do primeiro
    encontro" e as turmas do grupo), não a lista compacta com datas da prancha; a vitrine de
    oficinas à venda não aparece; as sugestões não têm a lista "Da faixa X" (o link leva às
    Bibliotecas, onde se sugere).
- **Provas:** `tests/mesa-familia-browser.mjs` (fotos e pranchas em `.cache/familia-mesa/familia/`),
  `tests/minha-familia.test.ts`, `tests/minha-familia-visao.test.tsx`,
  `tests/minha-familia-server.test.ts`, e as provas de sempre atualizadas (`pairs`,
  `guardian-management`, `family-profile-creation`, `guarded-parent`).

## Lote 3: a página da criança (Semana, Limites e aparelhos, Autorizações, Perfil)

Detalhes do código no `CLAUDE.md` do pacote ("Mesa da família, lote 3: a página da criança").

- **Telas:** `/minha-familia/crianca/<id>` com quatro abas (`?aba=semana|limites|autorizacoes|perfil`),
  o filtro da escola na Semana (`?onde=escola`) e o pedido do Mural aberto pelo endereço
  (`?pedido=<uuid>`, o link do "Precisa de você"). Os nomes antigos das abas continuam abrindo no
  lugar novo (`progresso`/`escola` → Semana, `aparelhos`/`jogo`/`acesso` → Limites).
- **Leitura:** `server/crianca.ts` lê no servidor só a aba aberta; cada parte que falha mostra "Não
  deu para ler agora" com "Tentar de novo", sem derrubar as outras.
- **Dado novo:** nenhum contrato novo deste lado. Usa os opcionais do core e do Arquipélago já
  existentes: `apelidoPublico` e `projetoId` da lista de pedidos do Mural, `recado` opcional no
  aprovar (vai sem o campo quando vazio), as permissões do Arquipélago por criança (`porCrianca` e
  `perfilId` no `PUT`) e o `acceptedAt` dos adultos.
- **Divergências do desenho:**
  - Pedido do Mural: sem "Jogar antes de decidir" (decisão: não há como jogar antes de publicar);
    sem o apelido público, a linha do apelido sai ("O jogo vai para o Mural."); o que a criança vê
    no "Agora não" é o recado padrão do Kids (ou o recado escrito), não a frase da prancha; a linha
    "Pedido de Theo · hoje, 12h30" fica no corpo, não no cabeçalho tingido;
  - Semana: o jogo publicado aparece sem capa (a lista não traz capa) e só a primeira página de
    jogos (sem "Ver mais jogos"); as habilidades usam os nomes do core ("Pensar em passos"); o
    resumo por e-mail diz o próximo envio lido do Members, não "Toda segunda"; a semana no jogo e
    os minijogos do Arquipélago saíram da página;
  - Limites e aparelhos: o botão continua "Autorizar aparelho" (a prova do Kids procura esse nome) e
    o diálogo mostra também o endereço do Kids e o prazo do código; a tabela de aparelhos vira
    blocos quando o cartão é estreito (na coluna da página, mesmo a 1440 px); o PIN do perfil
    continua no fim da coluna; o código do convite do Arquipélago não aparece;
  - Autorizações: a decisão acontece no diálogo "Ler e decidir" (o texto inteiro, a escolha e a
    confirmação), não nos botões soltos "Autorizar | Não autorizar" do cartão;
  - Perfil: o cadastro abre já editável (sem o botão "Editar"); sem o link do guia da faixa; o
    cartão da vaga não tem a etiqueta de estado ("Em uso"); o aviso dos 18 anos não tem "Arquivar
    perfil" próprio (o arquivar é o do cadastro);
  - Celular: o cabeçalho empilha o nome e o botão "Abrir o Kids de Theo" em largura cheia (a
    prancha põe tudo numa linha); as abas rolam por dentro se não couberem;
  - as frases não usam gênero ("Abrir o Kids de Theo", "Theo vê", nunca "o Theo"/"ele").
- **Provas:** `tests/mesa-crianca-browser.mjs` (as quatro abas e os diálogos de entregar o aparelho,
  do pedido do Mural e de autorizar um aparelho a 1440 e 390 px; fotos e pranchas em
  `.cache/familia-mesa/crianca/`), `tests/crianca-regras.test.ts`, `tests/crianca-pagina.test.tsx`,
  `tests/crianca-pedido-mural.test.tsx`, `tests/crianca-server.test.ts`, e as provas de sempre
  atualizadas (`parent-consent`, `parent-profile-details`, `learner-removal`, `guarded-parent`,
  `device-handoff`, `escola-do-filho`, `minha-familia-escola`).

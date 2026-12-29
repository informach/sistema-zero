# Lote 19: contrato da área das instituições (telas D6, E2, E3, E4, E5, B10 e a E6 que os lotes 16 e 17 deixaram)

Este contrato vale para o core, o serviço `institutions`, o `members`, o `auth`, a borda, o
`member-shell`, a comunidade adulta (`community`), o Kids (`community-kids`), o funil e uma linha do
Admin. Tudo passa pelo gateway. As datas seguem a ISO-8601 e os erros vêm no envelope
`{ error: { code, message } }`.

As linhas citadas foram conferidas na árvore de 29/11/2026: a `staging` local em `708840c7f`, com o
mesmo conteúdo do Lote 18 que a `origin/staging` tem em `1c9abfc38`. Confira cada linha no arquivo
antes de editar (seção 0.2).

Quem implementa são agentes em duas rodadas (seção 14). Nenhum deles faz commit. A sessão principal
revisa, roda o `code-review`, atualiza o `CONTROLE.md` e as regras adotadas em `REGRAS-DE-NEGOCIO.md`
(seção 16 deste contrato) e faz o commit do lote.

O lote segue nove regras:
- **O espaço vem do vínculo, nunca do navegador** (regra 14.1). O id da instituição na URL só
  escolhe; quem autoriza é o cabeçalho `x-auth-institutions` e, nas rotas novas, também o convite
  aceito no banco da instituição (regra adotada 94).
- **A profissional vê só as crianças dela** e, de cada uma, só o que está no plano (post-it da E4,
  `Tela-Profissional.txt:89`). É o "pronto quando" do lote.
- **O aluno adulto sem vínculo não vê nada novo** (`Plataforma.txt:176`). Nem o menu muda, nem o app
  consulta o serviço novo (regra adotada 91).
- **A coordenação nunca vê pagamento de família, nem o plano e os fatos de cada criança**
  (`Modelo.txt:214`, regra adotada 79 do Lote 18).
- **A plataforma não guarda anotação clínica** (`Clinica.txt:118-126`). Nenhum campo livre novo; o
  resumo da semana é montado na hora e não é guardado.
- **A tela mostra só o que já funciona.** Nada de "em breve", "em preparação" nem botão que não faz
  nada. O que é de outro lote não aparece (seção 1).
- **Os cursos gravados (Cadê, Chave, Ilha do Farol) não mudam.** Nenhum campo de manifesto, nenhuma
  tabela de conteúdo alterada.
- **A criança nunca vê oferta nem preço.** Os pais veem oferta só na área dos pais.
- **Desktop primeiro; tablet basta.**

---

## 0. Antes de começar

1. **CI e staging do Lote 18.** O controle pede conferir o run do push do Lote 18 (que leva também os
   Lotes 14 a 17, ainda sem um typecheck completo), aplicar o seed do catálogo na staging e conferir a
   marca do Mural dos Criadores depois da `0027` do hub. Vermelho se conserta antes.
2. **A árvore e a remota.** Os arquivos que este lote toca são iguais na árvore e na `origin/staging`,
   menos estes, que outras sessões mudaram na remota: `packages/community/src/app/layout.tsx` (o
   layout RAIZ; o `(app)/layout.tsx` é igual), `packages/institutions/src/infrastructure/persistence/drizzle/pg-errors.ts`
   e três testes do `institutions` (`tests/application/institution-people.service.test.ts`,
   `tests/integration/courtesy-routes.test.ts`, `tests/integration/enrollment-routes.test.ts`). Traga a
   remota para a árvore pelo procedimento do `LEIA-PRIMEIRO.md` antes de editar qualquer um deles.
3. **Variáveis novas no painel: nenhuma.**
   - "Copiar o link das famílias" usa o `FUNNEL_URL` que a comunidade adulta já tem
     (`.railway/variables.ts:288`; opcional em `packages/member-shell/src/lib/env.ts:21`).
   - A D6 usa o `COMMUNITY_URL` e o `KIDS_COMMUNITY_URL` que o funil já tem
     (`packages/funnel/src/lib/env.ts:40-43`).
   - O link do Admin usa o `COMMUNITY_URL` que o Admin já tem (`packages/admin/src/lib/env.ts:61`).
   - O cache de 60 s do cartão da criança e a janela de 2 horas da visita da equipe são constantes no
     código (`CHILD_PLAN_CACHE_MS`, `STAFF_VISIT_WINDOW_MINUTES`).
   - `.railway/variables.ts` não muda.
4. **Migrations: nenhuma**, em nenhum pacote. Tudo cabe no que existe:
   - escolher quem atende muda `enrollments.professional_user_id` e `professional_name`
     (`institutions/src/infrastructure/persistence/drizzle/schema.ts:262-263`), e o espaço já tem
     `UPDATE` em `enrollments`;
   - tirar do espaço grava `ended_by = 'instituicao'`, que o CHECK já aceita
     (`core/src/institutions/index.ts:618`, `schema.ts:298-301`);
   - convidar pelo espaço grava em `invitations`, onde o espaço já grava (`institutions/CLAUDE.md`,
     seção do isolamento: "só grava convites");
   - a visita da equipe lê `staff_entries` pelo papel da equipe;
   - o `members` e o `auth` só leem.
   ⚠️ Nenhum `_journal.json` muda. Se um agente achar que precisa de migration, ele para e avisa a
   sessão principal.
5. **Produção.** O serviço `institutions` não existe lá. Quando a Helena promover a staging, chegam à
   produção, todos inofensivos sem o serviço:
   - a página `/entrar` do site e o link "Entrar" no rodapé (o cartão da instituição leva ao login da
     comunidade e, depois, à página que explica a área; ninguém tem vínculo na produção);
   - o item novo do menu da comunidade (só aparece com vínculo) e a moldura `/instituicao` (sem
     vínculo, a página explicativa);
   - as rotas internas novas do `members` (`/members/internal/journey-levels`) e do `auth`
     (`/auth/internal/profiles/ages`) e os campos opcionais da rota das evidências: na borda elas moram
     no módulo opcional das instituições, então ninguém chega a elas;
   - as mudanças do Kids (só aparecem com uma inscrição de clínica ou de projeto) e o link do Admin
     (só numa clínica ou num projeto).
6. **Ordem de deploy:**
   1. core;
   2. `members` e `auth` (rotas novas e campos opcionais; funcionam sozinhos);
   3. borda;
   4. `institutions`;
   5. comunidade adulta (com o `member-shell`), Kids, funil e Admin.

   Cada metade nova com a outra antiga falha fechada:
   - `institutions` novo com o `members` antigo: o `LessonEvidenceBody` antigo apaga os campos novos
     (o Elysia remove campo não declarado), a resposta vem sem a linha do tempo e sem as habilidades, e a
     ficha diz "Não foi possível ler os fatos da semana agora."; `journey-levels` dá 404 e o posto some.
   - `institutions` novo com o `auth` antigo: `profiles/ages` dá 404 e a idade some.
   - comunidade ou Kids novos com o `institutions` antigo: as rotas novas dão 404; as páginas dizem
     "Não foi possível abrir agora." e o Kids esconde os blocos novos.

---

## 1. Escopo

As telas estão em `especificacao/`. ⚠️ Cada arquivo traz no fim post-its de OUTRAS telas: use só o
post-it de cada tela, indicado abaixo.
- D6 "Escolher a área": `Tela-EscolherArea.txt:3-20`, post-it `:28`.
- E2 "Coordenação, Início": `Tela-Coordenacao.txt:3-95`, post-it `:105`.
- E3 "Combinar o plano": `Tela-Plano.txt:3-79`, post-it `:89`.
- E4 "Crianças que você atende": `Tela-Profissional.txt:3-79`, post-it `:89`.
- E5 "No aparelho da clínica": `Tela-ClinicaAluno.txt:3-44`, post-it `:54`; e o C5 "Início em casa"
  (`Tela-Casa.txt:20-43`, post-it `:49`).
- B10 "O que a clínica vê": `Tela-ClinicaVe.txt:3-70`, post-it `:74`.
- E6 "Vagas e famílias" (os lotes 16 e 17 deixaram a tela para cá): `Tela-VagasInst.txt:3-61`,
  post-it `:71`.
- Área dos pais: o bloco do plano na página do filho (`Tela-Filho.txt:75-79`) e o cartão "Quem
  acompanha" no Início (`Tela-Pais.txt:67-76`).
- Regras: `Clinica.txt:88-126` e `:152-168`, `Modelo.txt:61-63`, `:99-149`, `:159-160`, `:179-214`,
  `Plataforma.txt:173-176`, `Protecao.txt:29`, `:46`, `:102`.

### 1.1 Os menus, item por item

| Tela | Item do menu | No Lote 19 | Depois |
|---|---|---|---|
| E2, coordenação | Início | Sim: a E2 sem a formação, a página da clínica e o programa próprio (seção 3.4) | "2 de 3 profissionais com a formação feita" e o lembrete da formação (22); "Completar a página" (23); "Contratar vagas pagas pela clínica" (29 e 30) |
| | Crianças | Sim: a lista inteira, "Escolher quem atende" e "Tirar do espaço" | |
| | Profissionais | Sim: a lista, convidar, reenviar, cancelar o convite e tirar da equipe | A coluna "Formação de mediador" e "Atende quando concluir" (22) |
| | Vagas | Sim: a E6 com "Quem entrou pelo código", "Plano de cortesia" e "Mural da clínica" | "Programa próprio" (29 e 30); "Página da clínica" (23) |
| | Aparelhos | Não aparece | 21 |
| | Formação | Não aparece | 22 |
| E4, profissional | Início | Sim: o que pede ação (a proposta não desenhou; regra adotada 105) | |
| | Crianças | Sim: a E4 com a ficha da criança e a E3 (combinar e rever o plano) | "Escrever para a família" e "Conversa com a família" (20); "Ver o projeto" (22) |
| | Planos combinados | Sim: os planos em andamento e os encerrados | |
| | Famílias | Não aparece | 20 |
| | Minha formação | Não aparece | 22 |

### 1.2 As peças

| Peça | Entra agora | Vira ressalva (lote) |
|---|---|---|
| D6, escolher a área | Página `/entrar` no site, com a área dos pais (login do responsável no Kids) e a área da instituição (login da comunidade, que volta para `/instituicao`), "Preciso de ajuda para entrar" e o link "Entrar" no rodapé | O texto da proposta com escola, turmas, tarefas, recados e formação (24, 25, 27; regra adotada 110). A entrada única (melhoria para depois, post-it da D6) |
| Menu por vínculo | Item com o nome da instituição no menu do aluno adulto, só com vínculo de clínica ou projeto | O vínculo de escola (24, 25, 27) |
| Escolher a instituição | `/instituicao`: com uma, entra direto; com mais, escolhe; "Trocar de instituição" no menu | |
| E2 | Os números, os profissionais, as crianças, "Precisa de você", o código das famílias e o bloco "Vagas" | Ver 1.1 |
| Crianças (coordenação) | Lista, quem atende, situação, plano em andamento ou não, "Escolher quem atende", "Tirar do espaço" | |
| Profissionais | Lista, convidar (só o papel de profissional), reenviar, cancelar, tirar da equipe | Convidar outra coordenação continua no Admin |
| E6 | "Quem entrou pelo código", "Plano de cortesia" (API do Lote 16) e "Mural da clínica" (API do Lote 17) | Ver 1.1 |
| E4 e a ficha | A lista com o plano e o ritmo da semana; a ficha com idade, posto, autorização, plano, "Fatos desta semana", "Habilidades em foco neste mês" e "Exportar o resumo da semana" | Recados (20), visualizador do projeto (22) |
| E3 | Combinar, salvar para depois, continuar o rascunho, rever e encerrar o plano, sobre o motor do Lote 18 | |
| Planos combinados | A lista do profissional (Lote 18, `state=abertas|encerradas`) | |
| E5 e C5 | O cartão do plano combinado no Início da criança em casa, com a origem escrita (regra adotada 106) | O aparelho da clínica: a saudação "Hoje você está na…", o crachá e o menu da clínica (21). "O que você praticou… pediu uma pista" (a plataforma não registra o pedido de pista). A tarefa da escola no Início (25) |
| B10 | Na página da inscrição confirmada de clínica e projeto: o que vê, o que não vê, quem tem acesso, o mural e encerrar | "Os recados que você trocar com…" (20); "com os projetos delas" (22) |
| Área dos pais | O plano combinado na aba Progresso do filho e o cartão "Quem acompanha" no Início | O cartão "Escola" e "O que a escola vê" (27); a tarefa da escola (25); "Com quem eles conversam" (20) |
| Visita da equipe | Depois de registrar a entrada no Admin, a área na comunidade, só para olhar, por 2 horas (regra adotada 109) | |
| Fim do acompanhamento quando o plano da família acaba | Não entra | 29 (regra adotada 113; decisão para a Helena) |
| Moderação do mural pela instituição (tela) | Não entra (a API do Lote 17 continua) | 27, com "Ver os jogos do mural" da A6 |

### 1.3 Quem tem vínculo só de escola (regra adotada 90)

Nada novo neste lote. Toda tela de escola é de outro lote: a sala do professor (D2, 24), as tarefas
(D3, D4, 25), a gestão (A2, A6, 27) e as pessoas e a cortesia da gestão (A8, 27). Mostrar um "Início"
vazio seria a tela que a dona proibiu. Por isso:
- o menu do aluno não ganha item para vínculo de escola;
- `/instituicao` trata o vínculo de escola como "sem área" (seção 3.2);
- o aceite do convite de escola diz só que a pessoa entrou na equipe (seção 3.7);
- a D6 do Lote 19 fala das instituições parceiras (seção 2.1).

A API do espaço da escola (tarefas do Lote 18, cortesia do Lote 16, moderação do mural do Lote 17)
continua como está, sem tela.

---

## 2. A entrada: D6 no site e o login de cada área

### 2.1 A página `/entrar` (funil, Astro)

Hoje o site não tem página de entrada: a home é a página da bio (`packages/funnel/src/pages/index.astro:1-35`)
e o rodapé tem só os links legais (`packages/funnel/src/components/Footer.astro:24-37`).

- **Página nova** `packages/funnel/src/pages/entrar.astro`, no molde de `pages/codigo/index.astro:1-19`:
  `prerender = false`, `cache-control: no-store`, `x-robots-tag: noindex`, tema Kids
  (`htmlClass="theme-kids"`), o cabeçalho com a logo e o `Footer` de sempre.
- **Textos e links** em `packages/funnel/src/content/entrar.ts` (novo): `ENTRAR_TEXTOS` (seção 12.1) e
  a função pura `entrarLinks({ kidsUrl, communityUrl })`:
  - área dos pais: `${KIDS_COMMUNITY_URL}/login/responsavel` (o login do responsável que já existe,
    `community-kids/src/app/(auth)/login/responsavel/page.tsx`);
  - área da instituição: `${COMMUNITY_URL}/login?voltar=%2Finstituicao`;
  - ajuda: `${KIDS_COMMUNITY_URL}/ajuda/entrar` e `${COMMUNITY_URL}/ajuda/entrar` (as duas páginas
    públicas que já existem; `community/src/proxy.ts:40`).
  - As URLs saem sem a barra final (como `CadeKidsBody.astro:32`).
- **"Preciso de ajuda para entrar"** é um link no alto que leva à seção `#ajuda` da mesma página, com
  as duas ajudas (uma para cada área).
- **Rodapé:** o `Footer.astro` ganha "Entrar" (`/entrar`) na lista "Recursos", antes da Política de
  Privacidade. É o único lugar do site que leva à D6 neste lote.
- **Rate limit:** a página não chama a borda; não entra em `lib/rate-limit-paths.ts`.
- ⚠️ O texto do cartão do trabalho no Lote 19 é o da 12.1, só com as instituições parceiras. O texto
  da proposta ("Para professores, gestores e profissionais. As turmas, as tarefas, os recados e a
  formação.") volta quando a escola tiver área. Fica como tarefa dos Lotes 24, 25 e 27 no controle.

### 2.2 O login da comunidade volta para a área

- `packages/community/src/lib/institution-invitation.ts:70-86`: `RETURN_PREFIXES` aceita também
  `/instituicao` exato, `/instituicao/…` e `/instituicao?…`. Nunca `/instituicaoX`.
- `packages/community/src/app/(auth)/login/page.tsx:17-60`: com `returnTo` começando por
  `/instituicao`, o aviso "Entre com o e-mail da sua conta no Sistema Zero. Depois de entrar, você vai
  para a área da instituição." (12.2). Sessão já aberta: redireciona para o `returnTo`, como hoje.
- O Kids não muda: o botão da área dos pais leva ao login do responsável de sempre.

---

## 3. A área na comunidade adulta

### 3.1 O menu por vínculo (regra adotada 91)

Hoje o menu do aluno é fixo: `NAV_ITEMS` (`packages/community/src/components/community/nav.ts:19-33`),
filtrado só pelo Arquipélago (`:44-49`), desenhado no menu lateral
(`community-nav.tsx:115-131`) e no "Mais" do celular (`MORE_LINKS`, `community-nav.tsx:286`). O layout
do grupo logado lê a sessão (`(app)/layout.tsx:16-33`) e a passa ao `CommunityFrame`
(`community-frame.tsx:31-41`).

- **A sessão já traz os vínculos:** `SessionUser.institutions` (`member-shell/src/lib/types.ts:83`),
  preenchido por `claimsToUser` (`member-shell/src/server/session.ts:117`).
- **Quem tem área:** `institutionAreaLinks(session.institutions)` do core (14.4): vínculo de
  `coordenacao` ou `profissional` numa `clinica` ou `parceira`. Um por instituição; com os dois papéis
  na mesma instituição, vale a coordenação (regra adotada 93).
- **Sem vínculo de área** (o aluno adulto de hoje, e quem tem só vínculo de escola): o layout NÃO chama
  o serviço novo e o menu é exatamente o de hoje. Função pura `shouldReadInstitutionSpaces(session)`
  em `community/src/lib/institution-area.ts`, com teste.
- **Com vínculo de área:** o `(app)/layout.tsx` lê `shell.institutionSpace.listSpaces()` (melhor
  esforço, prazo de 1,5 s, como a entrada do Arquipélago em `:26-28`) e passa `institutionSpaces` ao
  `CommunityFrame`. O menu lateral ganha, logo abaixo do separador e antes de Recados, um item
  `institutionNavItem(spaces)` (`nav.ts`): com uma instituição, o nome dela e `/instituicao/<id>`; com
  mais, "Área da instituição" e `/instituicao`; leitura falha, "Área da instituição" e `/instituicao`.
  Ícone `Building2`. No celular, o mesmo item entra no "Mais".
- **Nada mais muda na área do aluno.** Os cursos, as ferramentas, o progresso, os Recados e a
  Comunidade continuam com tudo o que a pessoa tem (`Plataforma.txt:176`).

### 3.2 A moldura `/instituicao` e a escolha da instituição (regra adotada 92)

- **Rotas novas, fora do grupo `(app)`** (a área tem moldura própria, como na E2: a marca da
  instituição no alto do menu e só os itens dela):
  - `src/app/instituicao/layout.tsx`: a sessão (`getSession` e `learnerIdentity(session, 'adult')`,
    como em `(app)/layout.tsx:17-18`); sem ela, `redirect('/login?voltar=/instituicao')`.
  - `src/app/instituicao/page.tsx` (a escolha):
    - com UMA área, `redirect('/instituicao/<id>')`;
    - com mais de uma, "Em qual instituição você quer entrar?" (12.2), um cartão por instituição
      (nome, tipo e papel) e "Ir para a Comunidade Sistema Zero";
    - sem área e com papel de equipe (`TEAM_ROLES`): a frase da visita (12.2);
    - sem área: "Esta área é de quem trabalha numa instituição parceira" (12.2), com "Voltar para a
      Comunidade". É também o que vê quem aceitou o convite e cuja sessão ainda não trouxe o vínculo.
  - `src/app/instituicao/[institutionId]/layout.tsx`: id que não é uuid = `notFound()`; lê
    `shell.institutionSpace.readSpace(id)`; `forbidden` mostra a frase do servidor dentro da moldura
    mínima, com "Voltar"; `unavailable` mostra "Não foi possível abrir agora." com "Tentar de novo".
    Com a resposta, monta `InstitutionFrame`.
- **`InstitutionFrame`** (`src/components/institution/institution-frame.tsx`, novo), no visual do
  "Estúdio à noite" (o mesmo menu escuro, as mesmas classes `sz-community-chrome` e
  `sz-community-menu` de `community-nav.tsx:79-100`):
  - no alto, as iniciais e o nome da instituição; com mais de uma área, "Trocar de instituição"
    (`/instituicao`);
  - os itens de `areaMenuFor(role)` (14.4), com o ativo marcado como no menu do aluno;
  - no pé, o cartão da pessoa (nome e papel: "Coordenação", "Profissional" ou, na visita, "Equipe do
    Sistema Zero") e o link "Comunidade Sistema Zero" (`/`);
  - abaixo do `lg`, a barra do topo com o nome da instituição e um botão "Menu" que abre os mesmos
    itens (desktop primeiro; tablet basta);
  - as faixas: a da visita da equipe (12.2) e a da situação da instituição (`preparando`, `pausada`,
    `encerrada`; 12.2).
- **Prefixo protegido:** `'/instituicao'` entra em `protectedPrefixes` de
  `packages/community/src/proxy.ts:16-37`. `/convite/instituicao` continua público (começa por
  `/convite`).

### 3.3 As páginas

Todas leem no servidor pelo `shell.institutionSpace` (leitura `readonly`: o proxy já renovou o token
antes do render) e escrevem pelo navegador nas rotas BFF da 3.6. `<id>` é o `institutionId`.

| Rota | Coordenação (e visita) | Profissional |
|---|---|---|
| `/instituicao/<id>` | E2 (3.4) | Início do profissional (3.5.1) |
| `/instituicao/<id>/criancas` | Crianças (3.4.2) | E4: a lista e a ficha da primeira criança com plano (3.5.2) |
| `/instituicao/<id>/criancas/<profileId>` | `notFound()` | E4 com a ficha desta criança |
| `/instituicao/<id>/criancas/<profileId>/plano` | `notFound()` | E3: combinar, continuar o rascunho ou rever (3.5.3) |
| `/instituicao/<id>/planos` | `notFound()` | Planos combinados (3.5.4) |
| `/instituicao/<id>/profissionais` | Profissionais (3.4.3) | `notFound()` |
| `/instituicao/<id>/vagas` | E6 (3.4.4) | `notFound()` |

O menu nunca leva a uma página do outro papel; o `notFound()` cobre o endereço digitado.

### 3.4 Coordenação

#### 3.4.1 Início (E2)

Lê `readOverview(id)` (`InstitutionOverviewView`, 14.4) e, para o preço do bloco "Vagas", a oferta
mensal do plano pelo código pelo `shell.institutionEnrollments.readCodePlanOffers()` que já existe
(`member-shell/src/server/institution-enrollments.ts:192-204`; sem ela, a frase sai sem o preço).

- Saudação `areaGreeting` ("Bom dia, Sílvia") e a linha "<Clínica Girassol> · instituição parceira
  desde <março de 2029>" (o mês de criação do espaço).
- Botões do alto: "Convidar profissional" (leva a `profissionais#convidar`; some na visita e quando a
  instituição não recebe pessoas, `institutionReceivesPeople`) e "Copiar o link das famílias" (12.2;
  regra adotada 112).
- Os números: crianças acompanhadas, com o plano combinado em andamento, esperando o plano combinado,
  e profissionais na equipe (o quarto número da tela, "com a formação feita", é do Lote 22 e vira
  "profissionais na equipe").
- "Profissionais" (até 3, `Ver todos`): nome, crianças, planos combinados em andamento.
- "Crianças" (até 3, as mais recentes, `Ver as <n>`): criança com idade, quem atende, situação.
- O rodapé da tabela (12.2).
- "Precisa de você": os avisos de `attention` (12.2), cada um com a ação; sem nenhum, a seção some.
- "Código das famílias": o código ativo mais antigo, a frase e "Copiar o link das famílias".
- "Vagas": a frase de como as famílias entram, a da cortesia com o número do dia e "Ver vagas e
  famílias".

#### 3.4.2 Crianças

Lê `readChildren(id)` (forma da coordenação). Colunas: "Criança" (nome curto e idade),
"Profissional", "Situação", "Plano combinado".
- "Escolher quem atende" (fora da visita): uma escolha com os profissionais ativos
  (`professionals` da vista) e "Ainda não sei", e "Salvar" → BFF da 3.6 → rota do serviço da 5.3.
- "Tirar do espaço" (fora da visita): janela de confirmação (12.2) → BFF → serviço.
- Depois de cada ação, a lista é lida de novo.

#### 3.4.3 Profissionais

Lê `readProfessionals(id)`.
- O formulário "Convidar profissional" (`#convidar`), só com `canInvite`: o e-mail e "Mandar o
  convite". A resposta traz `emailSent`; `false` mostra a frase de e-mail que não saiu (12.2).
- A lista: ativos (nome curto, "Na equipe desde…", crianças, planos em andamento) e convites
  pendentes ou vencidos (o e-mail convidado e a situação). Os cancelados e os retirados não aparecem.
- Ações: no pendente ou vencido, "Reenviar o convite" e "Cancelar o convite"; no ativo, "Tirar da
  equipe" (janela, 12.2). Nada disso aparece na visita.

#### 3.4.4 Vagas e famílias (E6)

- "Quem entrou pelo código": as 3 crianças mais recentes da `readChildren(id)` (criança, profissional,
  "Entrou em…") com "Tirar do espaço", "Ver as <n>" (leva a `criancas`) e a nota (12.2).
- "Plano de cortesia" (`#cortesia`): a API do Lote 16 (`GET /institutions/space/:id/courtesy`, indicar,
  cancelar e parar), com as frases do core do Lote 16 (`courtesyCountSentence`,
  `courtesyItemSentence`) e a continuação "Quando chegar a 20, você indica aqui a família da criança
  que vai receber." que o contrato do Lote 16 (seção 10.1) reservou para esta tela.
- "Mural <da clínica>" (`#mural`): a API do Lote 17 (`GET|POST /institutions/space/:id/mural`), com os
  textos do Lote 17 (seção 13.5). No projeto, só a frase do mural ligado.
- Na visita: no lugar da cortesia e do mural, a frase que leva ao Admin (12.2). As rotas dos Lotes 16
  e 17 continuam exigindo o vínculo de coordenação.

### 3.5 Profissional

#### 3.5.1 Início do profissional (regra adotada 105)

Lê `readChildren(id)` (forma do profissional). Saudação, a linha "<Inst> · <n> crianças que você
atende" e "Precisa de você":
- criança sem plano aberto → "Combinar o plano";
- plano em rascunho → "Continuar o plano";
- plano em andamento com `reviewDue` → "Rever o plano".
Sem nenhum: "Nada esperando você agora." E o link "Ver as crianças que você atende".

#### 3.5.2 Crianças (E4) e a ficha

- **A lista** (`readChildren`): um cartão por criança com o nome curto e a idade e as duas linhas de
  `attendedPlanLine` (12.2): "Plano: <objetivo>" e "2 de 2 aulas nesta semana" / "Combinado hoje" /
  "Plano em rascunho" / "Ainda sem plano combinado". O cartão leva à ficha. Ao lado, o quadro "O que
  você não vê".
- **A ficha** (`readChildFile(id, profileId)`, `InstitutionChildFileView`):
  - o cabeçalho: nome curto, idade, posto (`CREATOR_POST_LABELS` de
    `member-shell/src/lib/creator-journey-presentation.ts:16-25`) e a frase da autorização;
  - "Plano combinado": objetivo, ritmo, aulas (o nome do conjunto), "rever em" e o andamento
    (`assignmentProgressSentence` do Lote 18), com "Rever o plano"; no rascunho, "Continuar o plano";
    sem plano, "Combinar o plano";
  - "Fatos desta semana": as frases de `planWeekFacts` (regra adotada 100), o rodapé, o vazio, o
    "mais recentes" e o "não foi possível";
  - "Habilidades em foco neste mês": `planFocusSkills` (regra adotada 101);
  - "Resumo da semana": "Exportar o resumo da semana" (link para o BFF de exportação, 3.6) e a frase do
    prontuário (regra adotada 102).
  - Os blocos de fatos, habilidades e resumo só existem com o plano EM ANDAMENTO.

#### 3.5.3 Combinar e rever o plano (E3)

Lê `readChildFile(id, profileId)` (o cabeçalho) e `readPlanOptions(id)` (`GET …/assignments/options`
do Lote 18: os conjuntos usáveis). A criança tem de estar entre as que o profissional atende; senão,
`notFound()`.

- **Combinar** (sem plano aberto): os quatro passos da tela, o resumo ao vivo e os dois botões:
  - "Combinar o plano" → `POST …/assignments` com `pass: true`, `profileIds: [profileId]`,
    `lessonSetId`, `objective`, `weeklyLessons`, `reviewOn`, `focusSkills` e um `requestId` gerado na
    abertura da página (o duplo clique devolve o mesmo plano);
  - "Salvar para depois" → o mesmo com `pass: false`.
- **Continuar o rascunho** (plano `rascunho`): os campos vêm do detalhe do plano
  (`GET …/assignments/:assignmentId`). "Combinar o plano" = `PATCH` e depois `POST …/pass`; "Salvar
  para depois" = `PATCH`; "Descartar o rascunho" = `POST …/end` (vira `descartada`).
- **Rever** (plano `ativa`): objetivo, ritmo, "rever em" e habilidades mudam (`PATCH`); o conjunto
  fica fixo, com a frase da 12.2. "Encerrar o plano" = `POST …/end`, com janela.
- Os erros do Lote 18 passam com a frase do serviço (`ASSIGNMENT_INVALID`, `PLAN_ALREADY_OPEN`,
  `LESSON_SET_UNAVAILABLE`, `INSTITUTION_UNAVAILABLE`, `ASSIGNMENT_STATE`).
- Depois de combinar, salvar ou encerrar, volta à ficha com o recado da 12.2.

#### 3.5.4 Planos combinados

`readPlans(id, 'abertas' | 'encerradas')` (`GET …/assignments?state=` do Lote 18, a forma do
profissional, que já vem só com as crianças que ele atende). Duas abas, "Em andamento" e
"Encerrados". Cada linha: a criança, o objetivo, o conjunto, a fase e a data; leva à ficha.

### 3.6 O BFF (molde do member-shell, `route.ts` de 1 a 3 linhas)

As leituras das páginas moram em `member-shell/src/server/institution-space.ts` (novo,
`createInstitutionSpaceReads`, exposto como `shell.institutionSpace`). As escritas moram em
`member-shell/src/routes/institution-space.ts` (novo, `createInstitutionSpaceRoutes`), espalhadas no
`routes` do `createShell` (`member-shell/src/index.ts:96-144`). Só o app adulto: no Kids, as leituras
devolvem `null`/`unavailable` sem ir à borda e as rotas respondem 404.

A régua das escritas (molde de `family()`, `member-shell/src/routes/institution-enrollment.ts:170-182`,
para o adulto): sessão da conta adulta, sem perfil, sem Kids, mesma origem; a sessão de suporte recebe
403 `IMPERSONATION_FORBIDDEN`; id que não é uuid recebe 404 sem ir à borda; corpo remontado só com os
campos do contrato; erros conhecidos passam com o código e a frase do serviço; o resto vira
`SERVICE_UNAVAILABLE` com "Não foi possível concluir agora. Tente de novo em instantes."

| Rota do app (comunidade adulta) | Vai para |
|---|---|
| `POST /api/instituicao/[institutionId]/convites` | `POST /institutions/space/:id/invitations` |
| `POST /api/instituicao/[institutionId]/convites/[invitationId]/reenviar` | `POST …/invitations/:invitationId/resend` |
| `POST /api/instituicao/[institutionId]/convites/[invitationId]/cancelar` | `POST …/invitations/:invitationId/revoke` |
| `POST /api/instituicao/[institutionId]/inscricoes/[enrollmentId]/profissional` | `POST …/enrollments/:enrollmentId/professional` |
| `POST /api/instituicao/[institutionId]/inscricoes/[enrollmentId]/encerrar` | `POST …/enrollments/:enrollmentId/end` |
| `POST /api/instituicao/[institutionId]/planos` | `POST …/assignments` (Lote 18) |
| `PATCH /api/instituicao/[institutionId]/planos/[assignmentId]` | `PATCH …/assignments/:assignmentId` |
| `POST /api/instituicao/[institutionId]/planos/[assignmentId]/combinar` | `POST …/assignments/:assignmentId/pass` |
| `POST /api/instituicao/[institutionId]/planos/[assignmentId]/encerrar` | `POST …/assignments/:assignmentId/end` |
| `POST /api/instituicao/[institutionId]/cortesias` | `POST …/courtesies` (Lote 16) |
| `POST /api/instituicao/[institutionId]/cortesias/[courtesyId]/cancelar` | `POST …/courtesies/:courtesyId/cancel` |
| `POST /api/instituicao/[institutionId]/cortesias/[courtesyId]/parar` | `POST …/courtesies/:courtesyId/stop` |
| `POST /api/instituicao/[institutionId]/mural` | `POST …/mural` (Lote 17) |
| `GET /api/instituicao/[institutionId]/criancas/[profileId]/resumo` | `GET …/children/:profileId`, e monta o arquivo (abaixo) |

- **A exportação** (regra adotada 102): lê a ficha com o token da pessoa (a mesma autorização da
  tela), monta o texto com `planWeekSummaryText` do core e responde `200` com
  `content-type: text/plain; charset=utf-8`,
  `content-disposition: attachment; filename="<planWeekSummaryFilename>"` e
  `cache-control: private, no-store`. Sem plano em andamento → 409 com "Esta criança não tem plano em
  andamento." Nada é gravado. O posto vai pelo `CREATOR_POST_LABELS`.
- O anti-CSRF de mesma origem das mutações `/api/*` continua no proxy (`community/src/proxy.ts:12`).

### 3.7 O aceite do convite (lote 11) e a renovação na hora (regra adotada 111)

- `packages/community/src/server/institution-invitation-bff.ts:112-130` (`acceptInvitation`): depois do
  200 do serviço, força a renovação da sessão (`refreshTokens` do member-shell,
  `member-shell/src/server/refresh.ts:168`, com o refresh do cookie) e grava os cookies novos, para a
  claim `inst` já vir com o vínculo novo (o auth lê os vínculos na renovação, lote 10). Falha na
  renovação não desfaz nada: o aceite responde 200 e a área aparece na renovação seguinte.
- `packages/community/src/app/convite/instituicao/invitation-acceptance.tsx:516-531`: sai a frase "O
  espaço da instituição está sendo preparado…". Clínica e projeto: "Abrir a área da instituição"
  (`/instituicao/<institutionId>`, link de documento) e "Ir para a Comunidade". Escola: só "Ir para o
  Início". Textos na 12.2. A resposta do aceite (`InvitationAcceptedView`) já traz `institutionId`.

### 3.8 O que a comunidade NÃO muda

- `NAV_ITEMS`, as abas do celular (`TAB_HREFS`, `community-nav.tsx:274`), o Início, os cursos, as
  ferramentas e Recados.
- O "entrar como" do suporte continua sem vínculos (lote 10): ele não mostra a área de ninguém. A
  equipe entra pela visita (seção 11).

---

## 4. Quem vê o quê

| Informação | Coordenação (clínica e projeto) | Profissional | Visita da equipe | Família (B10 e aba Progresso) | Criança |
|---|---|---|---|---|---|
| Lista das crianças (nome curto e idade) | Todas as confirmadas | Só as que atende | Como a coordenação | A própria | |
| Quem atende cada criança | Sim | | Sim | O profissional e a coordenação, pelo nome curto | O nome curto do profissional, no cartão |
| Se há plano em andamento | Sim, sem objetivo nem conjunto | Sim, completo | Como a coordenação | Sim, completo | Sim, no Início |
| Objetivo, conjunto, ritmo, habilidades em foco | Não | Sim | Não | Sim | Objetivo, conjunto e ritmo |
| Posto na Jornada | Não | Sim | Não | (a família já vê o posto em toda a área dos pais) | (a criança já vê) |
| Fatos desta semana e habilidades do mês, só nas aulas do plano | Não | Sim | Não | O andamento ("2 de 2 aulas feitas nesta semana") | O estado de cada aula do plano |
| Exportar o resumo da semana | Não | Sim | Não | | |
| Profissionais, convites e e-mail de quem foi convidado | Sim | Não | Sim, só leitura | | |
| Quantas famílias pagam pelo código | Sim, só o número (Lote 16) | Não | Não (vê no Admin) | | |
| Pagamento de cada família, plano da família, tempo de uso, aparelhos, escola, conversas, aulas fora do plano | Nunca | Nunca | Nunca | | |

- A coordenação pedindo a ficha: 403 com a frase de `Modelo.txt:214` ("O plano e os fatos de cada
  criança ficam com o profissional e com a família.").
- O profissional pedindo a ficha de uma criança que não atende (ou que saiu): 404 `CHILD_NOT_FOUND`.
  Nada se revela.

---

## 5. Serviço `institutions`

### 5.1 Identidade (`src/interfaces/http/auth.ts`)

Hoje existem `staffLinkFor` (`auth.ts:146-179`), `institutionManager` (`:186-198`),
`institutionMuralManager` (`:207-219`), `assignmentActor` (`:236-254`) e `familyAccount` (`:110-135`).
Entram:

- **`areaActor(headers, institutionId, { write })`**, sobre o `staffLinkFor`: o vínculo da instituição
  com papel de `INSTITUTION_AREA_ROLES` e tipo de `INSTITUTION_AREA_KINDS`; com os dois papéis,
  `coordenacao`. Devolve `{ userId, name, role }`. Recusa sessão de perfil, Kids e computador e, com
  `write`, o suporte (frases da 5.6).
- **`teamVisitor(headers)`**: `x-auth-user-role` em `TEAM_ROLES`, conta ativa, sem
  `x-auth-account-id`, `x-auth-kids-context`, `x-auth-desktop-device-id` e `x-auth-impersonator-id`.
  Devolve `{ userId, name } | null`. Quem decide se a visita vale é o serviço (5.2).
- **`childProfileActor(headers)`**: a sessão de PERFIL da criança: `x-auth-account-id` presente,
  `x-auth-kids-context: student`, `x-auth-user-id` = o perfil (uuid), conta ativa. Devolve
  `{ profileId, accountId, links }`, com os vínculos `aluno` do cabeçalho.

### 5.2 As duas conferências no banco (regras adotadas 94 e 109)

- **Membro ativo:** toda rota nova da área com `areaActor` confere, NA MESMA transação do espaço
  (`withInstitution`), que existe convite `accepted` desta instituição com `accepted_user_id` = a
  pessoa e `role` = o papel. Sem ele → 403 "Você não faz mais parte da equipe desta instituição."
  Tirar alguém da equipe vale na hora, sem esperar os 15 minutos do token.
- **Visita da equipe:** com `teamVisitor` e sem vínculo, o serviço lê pelo papel da equipe
  (`withStaff`) a entrada mais recente de `staff_entries` desta instituição com `actor_id` = a pessoa e
  `created_at > now() - STAFF_VISIT_WINDOW_MINUTES`. ⚠️ O filtro por `institution_id` e `actor_id` é
  de AUTORIZAÇÃO. Sem entrada → 403 "Para abrir este espaço, registre a entrada no Admin, com o
  motivo. A entrada vale por 2 horas." A visita só lê (escrita → 403 "A equipe do Sistema Zero só olha
  este espaço.") e só alcança `GET /space/:id`, `/overview`, `/children` e `/professionals`.
- **As escritas** continuam conferindo o vínculo NA HORA no auth (`checkStaffLink`,
  `gateway.client.ts`; `active: false` → 403; auth fora → 502), como nos Lotes 16 a 18.

### 5.3 Rotas novas

Arquivo novo `src/interfaces/http/area.routes.ts`, prefixo `/institutions`. Todas exigem o token
interno (`assertInternalCaller`, `auth.ts:271-279`) e respondem `private, no-store`. Montadas no
`server.ts` (`:241-295`) só com o serviço (`HttpDeps.area`).

| Rota | Quem | Corpo | Resposta |
|---|---|---|---|
| `GET /institutions/space` | conta com vínculo de área | | 200 `{ spaces: InstitutionSpaceSummaryView[] }`: as áreas do cabeçalho com convite aceito, na ordem do cabeçalho (até 10). Sem nenhuma, lista vazia |
| `GET /institutions/space/:institutionId` | `areaActor` ou visita | | 200 `InstitutionSpaceSummaryView` |
| `GET /institutions/space/:institutionId/overview` | coordenação ou visita | | 200 `InstitutionOverviewView` |
| `GET /institutions/space/:institutionId/children` | coordenação, visita ou profissional | | 200 `InstitutionChildrenView` (a forma do papel) |
| `GET /institutions/space/:institutionId/children/:profileId` | o profissional da criança | | 200 `InstitutionChildFileView` |
| `GET /institutions/space/:institutionId/professionals` | coordenação ou visita | | 200 `InstitutionProfessionalsView` |
| `POST /institutions/space/:institutionId/invitations` | coordenação | `SpaceInviteInput` | 201 `{ person: InstitutionPersonView, emailSent }` |
| `POST /institutions/space/:institutionId/invitations/:invitationId/resend` | coordenação | `{}` | 200 `{ person, emailSent }` |
| `POST /institutions/space/:institutionId/invitations/:invitationId/revoke` | coordenação | `{}` | 200 `{ person }` |
| `POST /institutions/space/:institutionId/enrollments/:enrollmentId/professional` | coordenação | `AssignProfessionalInput` | 200 `{ child: InstitutionChildRowView }` |
| `POST /institutions/space/:institutionId/enrollments/:enrollmentId/end` | coordenação | `{}` | 200 `{ enrollmentId, endedAt }` |
| `GET /institutions/me/plans` | a criança (sessão de perfil) | | 200 `{ plans: ChildPlanCardView[] }` |

E em `src/interfaces/http/enrollment.routes.ts` (família, ao lado do `GET /enrollments/:id`, `:93-95`):

| Rota | Quem | Resposta |
|---|---|---|
| `GET /institutions/enrollments/:id/follow-up` | a família (`familyAccount`, leitura; o suporte lê) | 200 `EnrollmentFollowUpView`; de outra conta → 404 `ENROLLMENT_NOT_FOUND`; não confirmada, ou de escola → 409 `ENROLLMENT_UNAVAILABLE` ("Esta inscrição não tem acompanhamento de profissional.") |

- `:institutionId`, `:profileId`, `:enrollmentId` e `:invitationId` são conferidos como uuid
  (`t.String({ format: 'uuid' })`, como `assignment.routes.ts:5-7`).
- ⚠️ Em QUERY opcional, união de literais (achado do Lote 17). As rotas novas não têm query.

### 5.4 O serviço `InstitutionAreaService` (`src/application/institution-area.service.ts`, novo)

Nenhuma chamada HTTP dentro de transação. Nenhum id de perfil nem e-mail no log.

- **`spaces(claims, userId)`**: para cada vínculo de área (até 10), `withInstitution(id)`: a
  instituição e o convite aceito (5.2). Sem convite aceito, a área fica de fora.
- **`space(institutionId, viewer)`**: a mesma leitura, para um id; a visita traz `visit`.
- **`overview(institutionId, viewer)`**, numa transação do espaço:
  - os números: crianças = inscrições `confirmada` com perfil; planos em andamento = planos `ativa`
    dessas crianças; esperando = crianças sem plano `ativa`; profissionais = convites `accepted` com
    papel `profissional`;
  - os profissionais (até 3) e as crianças (até 3, as confirmadas mais recentes);
  - `attention`: `mural-desligado` (clínica com `mural_on = false`), `sem-profissional`,
    `profissional-saiu` (o `professional_user_id` não tem mais convite aceito), `convite-vencido`
    (convite `pending` com `expires_at` no passado) e `cortesia-livre` (a contagem do dia permite mais
    cortesias que as abertas, pela régua do Lote 16; não aparece na visita);
  - `code`: o código ativo mais antigo;
  - `payingFamilies`: a contagem do dia (`courtesy_counts`, que o espaço lê), só com o modo `codigo`;
  - depois do commit, as idades das crianças mostradas (5.5).
- **`children(institutionId, viewer)`**:
  - coordenação e visita: as `confirmada` com perfil, mais recentes primeiro, até
    `AREA_CHILDREN_MAX` (200; `truncated`), com quem atende (o nome curto do convite aceito, e
    `active: false` se a pessoa saiu), a fase do plano aberto e os profissionais ativos para a escolha
    (`professionals`, só fora da visita);
  - profissional: só as `confirmada` com `professional_user_id` = a pessoa (filtro de AUTORIZAÇÃO, na
    consulta do espaço), com o plano aberto. O andamento dos planos `ativa` vem do `members` em grupos
    de aulas iguais (5.5); acima de `AREA_PROGRESS_MAX_GROUPS` grupos, os restantes vêm sem andamento e
    `progressUnavailable: true`.
- **`childFile(institutionId, profileId, actor)`**: a inscrição confirmada da criança com o
  profissional = a pessoa (senão 404 `CHILD_NOT_FOUND`; a coordenação recebe 403); o plano aberto
  (rascunho ou ativa) pelo repositório do Lote 18; depois do commit, em paralelo: a idade, o posto e,
  com o plano `ativa`, as evidências das aulas do retrato com `until` = agora,
  `timelineSince = assignmentWeekStart(agora)` e `skillsSince` = 00:00 de São Paulo do dia 1º do mês.
  Os fatos saem de `assignmentRecipientFacts` (Lote 18), as aulas objetivo por objetivo como no
  detalhe do Lote 18. Sem as evidências: `progressUnavailable: true`, `week` e `skills` nulos.
- **Convites pelo espaço** (regra adotada 95): `invite`, `resend` e `revoke` conferem o vínculo na
  hora (`checkStaffLink`, papel `coordenacao`) e delegam ao `InstitutionPeopleService` de sempre
  (`institution-people.service.ts:206-248`, `:250`, `:285`), com o ator `{ id, name }` da coordenação e
  o papel FIXO `profissional`. `resend` e `revoke` de convite com outro papel → 404
  `INVITATION_NOT_FOUND`. Os erros do Lote 11 passam iguais (`INVITATION_EXISTS`,
  `PERSON_ALREADY_ACTIVE`, `INVITATION_UNAVAILABLE`, `INSTITUTION_UNAVAILABLE`, `INSTITUTION_INVALID`,
  `UPSTREAM_ERROR`).
- **`assignProfessional(institutionId, enrollmentId, ref, actor)`** (regra adotada 96): o vínculo na
  hora; `ref` nulo ou o id de um convite `accepted` com papel `profissional` desta instituição (senão
  400 `PROFESSIONAL_INVALID`); a inscrição `confirmada` desta instituição (outra → 404
  `ENROLLMENT_NOT_FOUND`; encerrada → 409 `ENROLLMENT_UNAVAILABLE`); grava `professional_user_id` e
  `professional_name = shortPersonName(accepted_name)` pelo espaço, com `updated_at`. O plano aberto
  não muda. Log `institutions.enrollment.professional_set` com `actorId`.
- **`endEnrollment(institutionId, enrollmentId, actor)`** (regra adotada 97): o vínculo na hora e
  delega a `InstitutionEnrollmentService.endByInstitution` (novo), no molde do `end` da família
  (`institution-enrollment.service.ts:584-616`):
  1. lê a inscrição pelo espaço; só a `confirmada` (encerrada → devolve igual, idempotente; outra
     situação → 409 `ENROLLMENT_UNAVAILABLE`);
  2. encerra o vínculo `aluno` no auth ANTES (`endLink`; 404 segue; 5xx → 502 e nada muda);
  3. `DrizzleEnrollmentTenantRepository.endByInstitution` (novo, molde de
     `enrollment.repository.ts:526-557` sem o filtro da conta, que o espaço não tem): `status =
     'encerrada'`, `ended_at`, `ended_by = 'instituicao'`, `mural_consent_at = null` e o pedido de
     sincronização do mural se havia autorização;
  4. depois do commit, na clínica, `syncMural`.
  A cortesia daquela inscrição deixa de renovar pela régua do Lote 16 (`courtesyRenewalDecision` já
  lê a situação da inscrição). Nada no plano da família. Log `institutions.enrollment.ended_by_institution`
  com `actorId`.
- **`childPlans(child)`** (regra adotada 106): para cada vínculo `aluno` do cabeçalho numa clínica ou
  projeto (até 10), `withInstitution`: a inscrição `confirmada` do perfil e o plano `ativa` com
  `plan_profile_id` = o perfil; o nome da instituição e o nome curto do profissional da inscrição.
  Depois, as evidências de cada plano (o perfil, as aulas do retrato, `until` = agora), com cache em
  memória de `CHILD_PLAN_CACHE_MS` por perfil e plano. Monta `ChildPlanCardView` com
  `childPlanLessonStates` (14.4). Sem as evidências: `progressUnavailable: true` e as aulas sem
  estado de feito.
- **`followUp(enrollmentId, family)`** (regra adotada 107): pelo papel da equipe, a inscrição com
  `account_id` = a conta da sessão (filtro de AUTORIZAÇÃO); só `confirmada` de clínica ou projeto; os
  nomes curtos da coordenação (convites `accepted` com papel `coordenacao` daquela instituição, até 5)
  e do profissional; o plano `ativa` da criança naquela instituição e o andamento (uma chamada às
  evidências).

### 5.5 O que o serviço pede a outros serviços (pela borda, HMAC `institutions`)

| Chamada | Quando | Falha |
|---|---|---|
| `POST /auth/internal/profiles/ages` `{ profileIds }` (até 60 por chamada) | listas e ficha | `age: null` em todas, sem erro |
| `POST /members/internal/journey-levels` `{ profileIds }` (até 60) | ficha | `level: null`, sem erro |
| `POST /members/internal/lesson-evidence` (Lote 18, com os campos novos da seção 6) | ficha, lista do profissional, cartão da criança, `follow-up` | `progressUnavailable: true`, sem erro |

- Cliente da borda (`src/infrastructure/gateways/gateway.client.ts:31`, a interface em
  `src/domain/invitation.ts:100`): `profileAges(profileIds)` e `journeyLevels(profileIds)`, com a
  mesma assinatura HMAC; `lessonEvidence(input)` passa os campos novos quando vierem. O cliente nulo
  (`gateway.client.ts:234-252`) responde `unavailable` nos dois novos.
- As respostas passam pelas guardas do core (`parseProfileAgesResponse`,
  `parseJourneyLevelsResponse`, `parseLessonEvidenceResponse` com as opções da seção 6).
- **Grupos da lista do profissional:** os planos `ativa` se agrupam pelo `lesson_ids` igual (o mesmo
  retrato); cada grupo é UMA chamada com os perfis daquele grupo (até 60 por chamada). Na clínica, os
  conjuntos são poucos, então são poucas chamadas.

### 5.6 Erros (`server.ts`, no molde do `assignmentEnvelope`, `:148-160`)

| Código | HTTP | Frase |
|---|---|---|
| `CHILD_NOT_FOUND` | 404 | "Não encontramos esta criança entre as que você acompanha aqui." |
| `PROFESSIONAL_INVALID` | 400 | "Escolha um dos profissionais ativos da instituição." |
| `FORBIDDEN` (reaproveitado) | 403 | "Esta parte é da coordenação da instituição." / "Esta parte é de quem atende a criança." / "O plano e os fatos de cada criança ficam com o profissional e com a família." / "Você não faz mais parte da equipe desta instituição." / "Para abrir este espaço, registre a entrada no Admin, com o motivo. A entrada vale por 2 horas." / "A equipe do Sistema Zero só olha este espaço." / "A sessão de suporte só olha a área da instituição." / "Esta parte é da criança, na sessão dela." |
| `ENROLLMENT_NOT_FOUND`, `ENROLLMENT_UNAVAILABLE`, `INVITATION_NOT_FOUND`, `INSTITUTION_UNAVAILABLE` (reaproveitados) | 404 / 409 | as frases de hoje; `ENROLLMENT_UNAVAILABLE` ganha "Esta inscrição já foi encerrada." e a do `follow-up` (5.3) |

Reaproveitados: 401 `UNAUTHORIZED`, 502 `UPSTREAM_ERROR`, 400 `VALIDATION_ERROR`.

### 5.7 Repositório

Arquivo novo `src/infrastructure/persistence/drizzle/area.repository.ts`, com as duas portas de
sempre:
- `DrizzleAreaTenantRepository` (`withInstitution`): NÃO filtra por `institution_id` (quem filtra é a
  política). Os filtros por `professional_user_id`, por papel e por `accepted_user_id` são de
  AUTORIZAÇÃO e ficam na consulta. Leituras: `institution`, `activeMember(userId, role)`, `counts`,
  `children(scope)`, `child(profileId, professionalUserId)`, `professionals` (com as contagens),
  `openPlansFor(profileIds)`, `oldestActiveCode`, `latestCount`, `acceptedProfessional(ref)`; escrita:
  `setProfessional(enrollmentId, userId, name)`.
- `DrizzleAreaSystemRepository` (`withStaff`): `recentStaffEntry(institutionId, actorId, since)`,
  `followUpFor(enrollmentId, accountId)` (sempre pela conta), `coordinationNames(institutionId)`.
- ⚠️ No `sql` cru, colunas com o nome da tabela escrito (lição do Lote 17) e `Date` sempre pela coluna
  do drizzle (lição do Lote 18).
- O `DrizzleEnrollmentTenantRepository` (`enrollment.repository.ts:356`) ganha `endByInstitution`.

### 5.8 Ligação

`composition-root.ts`: o `InstitutionAreaService` nasce depois do `people` (`:96`) e do
`enrollments` (`:107`), recebendo os dois, as fábricas dos repositórios, o cliente da borda, o relógio
e o logger. O `HttpDeps` ganha `area`. Nenhum ciclo novo.

---

## 6. `members`: o posto e os campos novos das evidências

### 6.1 `POST /members/internal/journey-levels`

- No `lesson-sets.routes.ts`, com a mesma guarda das leituras do `institutions`
  (`x-consumer-id === 'institutions'`, token interno; `:140-150`), `private, no-store`.
- Corpo `JourneyLevelsBody` (`dtos.ts`, `t.Object({ profileIds: t.Optional(t.Unknown()) })`); régua
  `parseJourneyLevelsRequest` do core (1 a 60 uuids sem repetir; senão 400 `LESSON_EVIDENCE_INVALID`
  com "Peça de 1 a 60 perfis.").
- Leitura SÓ `select`: `select user_id, level from members.kids_journey_earned where user_id = any($1)`
  (a tabela em `schema.ts:3454-3486`, a PK é o perfil). Perfil sem linha → `level: null`. Nada é
  calculado nem gravado (o `KidsJourneyProfilesService` não entra: ele pode gravar o posto ganho).
- Resposta `{ levels: [{ profileId, level }] }` na ordem pedida. Log `members.journey_levels.read`
  com `{ profiles: n }`.

### 6.2 Os campos novos e opcionais de `POST /members/internal/lesson-evidence`

Hoje: rota `lesson-sets.routes.ts:154-168`, corpo `LessonEvidenceBody` (`dtos.ts:1956-1961`), serviço
`lesson-evidence.service.ts:36-61`, leitor `lesson-evidence.repository.ts` e montagem pura
`domain/lesson-sets/lesson-evidence.ts`.

- ⚠️ **`LessonEvidenceBody` ganha `timelineSince` e `skillsSince`** (`t.Optional(t.Unknown())`). Sem
  declarar, o Elysia apaga o campo em silêncio (lição do Lote 5).
- **Régua** (`parseLessonEvidenceRequest` do core, 14.4): os dois são instantes ISO com fuso,
  opcionais e independentes; só valem com UM perfil; não podem ser depois do `until` nem mais de
  `LESSON_EVIDENCE_WINDOW_MAX_DAYS` (40) dias antes dele. Fora disso → 400 `LESSON_EVIDENCE_INVALID`.
  Sem os dois, o pedido e a resposta são os do Lote 18, byte a byte.
- **`timelineSince`** → `profiles[0].timeline` e `timelineTruncated`. Três leituras novas no leitor,
  só nas aulas no ar do pedido, de `timelineSince` até `until`, pelos índices que já existem:
  - verificações (`lesson_evidence`, `kind = 'section_project'`, índice `lesson_evidence_owner_idx`):
    `created_at` e `passed` = todos os resultados da verificação passaram (`bool_and` sobre
    `jsonb_array_elements` com o `case jsonb_typeof(payload -> 'results') when 'array'` do
    `skillFacts`; sem resultado, `false`). Só `payload -> 'results'` sai do banco;
  - conclusões (`lesson_completions.completed_at`);
  - quiz (`quiz_attempts.created_at` e `passed`, só dos blocos ativos das aulas pedidas; índice
    `quiz_attempts_user_block_idx`).
  Junta, ordena por tempo e guarda os `LESSON_EVIDENCE_TIMELINE_MAX` (200) mais novos
  (`timelineTruncated: true` quando cortou). Nunca sai o projeto, as respostas, as regras ou a dica.
- **`skillsSince`** → `profiles[0].skills`: o mesmo `skillFacts` do Lote 6
  (`learning.repository.ts:597-729`) numa variante nova `skillFactsInLessons({ profileId, lessonIds,
  since, until })`, filtrada pelas aulas do pedido (no ar) e sem o filtro de conta e de audiência
  (quem decidiu o perfil e as aulas foi o `institutions`). As vezes do mês saem da conta pura de
  sempre (`childSkillsView`, `domain/learning/skill-practice.ts:22`), com `monthFrom = skillsSince`.
  Só as habilidades com pelo menos uma vez.
- O log `members.lesson_evidence.read` ganha `timeline: boolean` e `skills: boolean`; nunca ids.
- Nada escreve, nada mexe em XP, posto, conquistas, sequência, missões ou acesso (regra 87).

---

## 7. `auth`: a idade em anos

- **`POST /auth/internal/profiles/ages`** em `interfaces/http/routes/internal.routes.ts`, ao lado do
  `/profiles/ownership` (`:113-133`), com `requireInternalToken` e `private, no-store`.
- Corpo `{ profileIds: string[] }` (1 a 60 uuids; `parseProfileAgesRequest` do core; senão 400
  `VALIDATION_ERROR`).
- Lê com o `deps.profiles.listActiveByIds` que já existe (a mesma do `ownership`); a idade sai de
  `ageOnDay(birthDate, saoPauloDayKey(agora))` do core. Perfil arquivado, inexistente ou sem
  nascimento → `age: null`.
- Resposta `{ ages: [{ profileId, age }] }` na ordem pedida. ⚠️ Nunca a data, o nome, a conta ou o
  apelido. Sem migration e sem índice novo (a leitura é pela PK).

---

## 8. Banco e a bateria de isolamento

- **Nenhuma migration** (0.4). Nenhuma tabela nova: a lista `TABLES` da bateria
  (`institutions/tests/db/isolation.test.ts:91-110`) não muda.
- **A bateria ganha os casos novos** (15.4): as leituras da área no papel de B nunca trazem nada de A;
  `setProfessional` e `endByInstitution` no papel de B não alcançam a inscrição de A; o convite aceito
  de A não serve como `professionalRef` numa inscrição de B; a leitura de `staff_entries` no papel do
  espaço continua 42501 ou vazia, conforme a permissão de hoje (a visita lê pelo papel da equipe).

---

## 9. Borda

Tudo no módulo opcional `packages/api-gateway/src/infrastructure/config/institutions-routes.ts` (sem
`INSTITUTIONS_URL`, nada disso existe). O `gateway.config.ts` não muda.

| id | Método e caminho | Molde | Outros |
|---|---|---|---|
| `institutions-space-list` | GET `/institutions/space` | `espaco` (`:160-166`) | |
| `institutions-space-get` | GET `/institutions/space/:institutionId` | `espaco` | |
| `institutions-space-overview` | GET `${espacoBase}/overview` | `espaco` | `timeoutMs: 15_000` (auth) |
| `institutions-space-children` | GET `${espacoBase}/children` | `espaco` | `timeoutMs: 15_000` (auth e members) |
| `institutions-space-child-get` | GET `${espacoBase}/children/:profileId` | `espaco` | `timeoutMs: 15_000` |
| `institutions-space-professionals` | GET `${espacoBase}/professionals` | `espaco` | |
| `institutions-space-invitations-create` | POST `${espacoBase}/invitations` | `escritaDoEspaco` (`:167-173`) | 10/min |
| `institutions-space-invitations-resend` | POST `${espacoBase}/invitations/:invitationId/resend` | `escritaDoEspaco` | 10/min |
| `institutions-space-invitations-revoke` | POST `${espacoBase}/invitations/:invitationId/revoke` | `escritaDoEspaco` | |
| `institutions-space-enrollment-professional` | POST `${espacoBase}/enrollments/:enrollmentId/professional` | `escritaDoEspaco` | |
| `institutions-space-enrollment-end` | POST `${espacoBase}/enrollments/:enrollmentId/end` | `escritaDoEspaco` | 10/min |
| `institutions-child-plans` | GET `/institutions/me/plans` | `familia` (`:136-142`) | `timeoutMs: 10_000` (members) |
| `institutions-enrollment-follow-up` | GET `/institutions/enrollments/:id/follow-up` | `familia` | `timeoutMs: 10_000` |
| `auth-internal-profiles-ages` | POST `/auth/internal/profiles/ages` | `vinculoNoAuth` (`:122-135`) | 300/min por principal |
| `members-internal-journey-levels` | POST `/members/internal/journey-levels` | `leituraDoMembers` (`:188-201`) | 4 KB |

- **`INSTITUTIONS_CONSUMER_ROUTE_IDS`** (`:29-43`) ganha `auth-internal-profiles-ages` e
  `members-internal-journey-levels`.
- A rota `members-internal-lesson-evidence` não muda (o corpo novo cabe nos 16 KB; o limite de 600/min
  do agregado continua).
- **`kids-access-policy.ts`** (`packages/api-gateway/src/application/auth/kids-access-policy.ts`):
  - aluno: dentro do bloco `if (claim.kind === 'student')` (`:22-42`), `GET /institutions/me/plans`
    exato passa;
  - responsável: o GET de `:89-90` passa a
    `/^\/institutions\/enrollments(?:\/options|\/[0-9a-f-]{36}(?:\/follow-up)?)?$/i`;
  - `/institutions/space*` continua fechado para os dois; o aluno não alcança `follow-up`; o
    responsável não alcança `me/plans`.
- **Colisões a cobrir no `route-registry.test.ts`:**
  - GET `/institutions/space` (exato) com GET `/institutions/space/:institutionId` e com os irmãos de
    3 e 4 segmentos (`/courtesy`, `/mural`, `/assignments`, `/overview`, `/children`,
    `/professionals`);
  - `${espacoBase}/children` com `${espacoBase}/children/:profileId`;
  - `${espacoBase}/invitations*` com `/institutions/invitations/lookup|accept` (outro segundo
    segmento);
  - `${espacoBase}/enrollments/:enrollmentId/end` com `/institutions/enrollments/:id/end` (família);
  - GET `/institutions/enrollments/:id/follow-up` com GET `/institutions/enrollments/:id` e
    `/options`;
  - `/auth/internal/profiles/ages` com `/auth/internal/profiles` (POST exato) e `/ownership`;
  - `/members/internal/journey-levels` com as outras internas do members.

---

## 10. Área dos pais e o Início da criança (Kids)

### 10.1 A B10 na página da inscrição (regras adotadas 107, 108 e 114)

Hoje `packages/community-kids/src/app/pais/inscricao/[id]/page.tsx:39-75` lê a inscrição e
`inscricao-status-client.tsx:264-350` mostra, na confirmada, o "pronto" (B4), outro filho, "O que
<inst> vê", o mural da clínica (Lote 17, `:352-450`) e "Encerrar o acompanhamento" (`:490-524`).

- **Inscrição confirmada de clínica ou projeto:** a página lê também
  `shell.institutionEnrollments.readEnrollmentFollowUp(id)` (melhor esforço) e mostra a B10:
  - o selo, o título "O que <a Clínica Girassol> vê" e a linha de quem atende e da autorização;
  - "<A clínica> vê" e "<A clínica> não vê" (12.3);
  - "Quem são as pessoas com acesso": o profissional (ou a frase de quem ainda não tem profissional) e
    cada pessoa da coordenação;
  - o link "Ver o plano combinado na página de <nome>" (`childHref(profileId, 'progresso')`), só com
    plano;
  - o bloco do mural que já existe;
  - "Encerrar o acompanhamento" (`id="encerrar"`), com a frase nova e a janela que já existe (a frase
    da regra 31 do Lote 15 continua quando vale).
  - Sem o `follow-up` (serviço fora ou antigo): a B10 sai sem "Quem são as pessoas" e sem o link do
    plano; o resto é texto fixo.
- **O "pronto" (B4)** aparece só com `?pronto=1`. `enrollmentHref(id, { pronto: true })`
  (`community-kids/src/lib/codigo-inscricao.ts`) passa a ser usado onde a família termina a inscrição:
  depois do pagamento no mini checkout (`pais/_components/enrollment-checkout.tsx`, o "Ver os próximos
  passos") e nos dois sucessos de `pais/codigo/[codigo]/inscricao-client.tsx:241` e `:265` (inscrever
  sem pagar e aceitar a cortesia). Com `pronto`, os três passos vêm antes da B10.
- **Escola (contraturno):** nada muda (a B7, "O que a escola vê", é do Lote 27).
- **Encerrada pela instituição:** com `endedBy === 'instituicao'` (campo novo e opcional da vista,
  14.4), "<A Clínica Girassol> encerrou o acompanhamento em <data>." no lugar da frase de hoje.

### 10.2 O cartão "Quem acompanha" no Início dos pais

`pais/page.tsx:66` já lê `listEnrollments()`; `parents-client.tsx:440-446` recebe só os avisos. Entra
a prop `followUps` (as inscrições `confirmada` de clínica e projeto, montadas pela função pura
`followUpCards(enrollments)` em `lib/codigo-inscricao.ts`) e a seção "Quem acompanha" depois da
habilidade da semana, como na tela (`Tela-Pais.txt:67-76`): um cartão por inscrição (12.3), com "O que
<Camila L.> vê" (`enrollmentHref(id)`) e "Encerrar o acompanhamento" (`enrollmentHref(id)#encerrar`).
Nenhuma chamada nova.

### 10.3 O plano combinado na aba Progresso (`Tela-Filho.txt:75-79`)

- `pais/crianca/[id]/page.tsx` lê as inscrições (`listEnrollments`), filtra as `confirmada` de clínica
  ou projeto daquela criança e lê o `follow-up` de cada uma (melhor esforço; costuma ser uma).
- `child-client.tsx:285` passa `institutionPlans` ao `ChildProgress`
  (`_components/child-progress.tsx:304-363`), que mostra o bloco novo
  (`_components/child-plan-block.tsx`) entre `SkillsMonthCard` e `JourneyCard` (`:341-343`): a
  instituição, "Plano combinado com <Camila L.>", o objetivo, o andamento e "O que <a clínica> vê".
  Sem plano: a frase de quem ainda vai combinar (12.3). Leitura falha: o bloco some.

### 10.4 O cartão do plano no Início da criança em casa (regra adotada 106)

- `community-kids/src/app/(app)/page.tsx:59-80` ganha, no `Promise.all` e só na sessão de perfil, a
  leitura `shell.institutionEnrollments.readChildPlans()` (melhor esforço; falha = nada).
- Componente novo `src/components/kids/child-plan-card.tsx`, logo depois do `ContinueHero`, na mesma
  faixa (`:165-176`), um por plano (no máximo 2): a origem, o objetivo, o ritmo, as aulas com o estado
  e "Continuar a aula N".
- O link da aula: `/cursos/<slug>/aulas/<lessonId>`, com o `slug` achado nos cursos da criança que a
  página já lê (`listMyCourses`, pelo `course.id` do cartão). Curso fora da lista: sem botão, só o
  texto.
- A saudação ganha a frase "Você tem um plano combinado com <Camila L.>." quando há plano (C5,
  `Tela-Casa.txt:22`).
- Nada de oferta, preço ou compra. Nada do aparelho da clínica (Lote 21).

### 10.5 O member-shell do lado do Kids

No arquivo que já existe e já está ligado (`member-shell/src/server/institution-enrollments.ts:85-221`,
exposto como `shell.institutionEnrollments`):
- `readEnrollmentFollowUp(id): Promise<ServiceRead<EnrollmentFollowUpView>>` (id fora do uuid = sem ir
  à borda; 404 → `not-found`; 409 → `unavailable`);
- `readChildPlans(): Promise<ChildPlanCardView[] | null>` (só com a sessão de perfil; `null` na falha).
As guardas novas (`isEnrollmentFollowUpView`, `isChildPlanCardView`) em
`member-shell/src/lib/institution-enrollment.ts`, e a guarda de hoje
(`isInstitutionEnrollmentView`, `:82`) aceita `endedBy` ausente, nulo ou do vocabulário.
`lib/kids-bff-policy.ts` não muda (as leituras são do servidor).

---

## 11. Admin: a entrada da equipe abre o espaço (regra adotada 109)

- `packages/admin/src/app/admin/instituicoes/[id]/page.tsx:10-15` passa `communityUrl =
  env.COMMUNITY_URL ?? null` ao `InstitutionDetailClient`, que passa ao `InstitutionEntries`
  (`institution-detail-client.tsx:205-209`) junto com o tipo da instituição.
- `institution-entries.tsx:24-60`: depois de registrar a entrada, numa clínica ou num projeto e com
  `communityUrl`, o recado vira "Entrada registrada." com o link "Abrir o espaço na comunidade"
  (`${communityUrl}/instituicao/<id>`, nova aba) e a nota da 12.4. Escola, ou sem `communityUrl`: só
  "Entrada registrada.", como hoje. O comentário do topo (`:18-23`) muda.
- Nenhuma rota nova no Admin. A conferência da visita é do serviço (5.2).

---

## 12. Textos

Regras de todos:
- nenhuma frase usa artigo ou pronome para a criança ou para o profissional ("com Camila L.", "de
  Theo", "<nome> vê"); a instituição vai por `institutionPhrase` (`core/src/institutions/index.ts:546`)
  e pela forma de meio de frase nova (`institutionPhraseLower`, 14.4);
- sem travessão, sem a palavra "IA", sem "em breve" nem "em preparação"; conversa, não telegrama;
- singular e plural certos ("1 criança", "2 crianças");
- os nomes da tela (Camila, Sílvia, Clínica Girassol, Theo) vêm do dado;
- nome curto da equipe e da criança na área da instituição: `shortPersonName`
  (`core/src/institutions/index.ts:707`): "Camila L.", "Theo M.";
- as frases dinâmicas moram no core (14.4), com testes de cópia; as fixas, em `AREA_TEXTS`,
  `FOLLOW_UP_TEXTS` e `CHILD_PLAN_TEXTS`.

### 12.1 D6, o site (`funnel/src/content/entrar.ts`)

- Link do alto: "Preciso de ajuda para entrar".
- Título: "Onde você quer entrar?"
- Texto: "Quem trabalha numa instituição parceira e também tem filhos no Sistema Zero usa a mesma conta
  nas duas áreas. Uma não mostra o que é da outra."
- Cartão 1: "Sua família" · "Área dos pais" · "O que os seus filhos praticam, o tempo de uso, os cursos
  para pais e a sua conta." · botão "Entrar na área dos pais".
- Cartão 2 (Lote 19): "Seu trabalho" · "Área da instituição" · "Para a coordenação e os profissionais
  das instituições parceiras: as crianças acompanhadas, os planos combinados e a equipe." · botão
  "Entrar na área da instituição".
- Rodapé: "É a mesma conta, com o mesmo e-mail e a mesma senha. Cada área pede a senha quando você
  entra nela. Quem trabalha em duas instituições escolhe a instituição depois de entrar."
- Ajuda (`#ajuda`): "Ajuda para entrar" · "Esqueceu a senha ou o código não chegou? Cada área tem a sua
  ajuda." · "Ajuda da área dos pais" · "Ajuda da área da instituição".
- Rodapé do site: "Entrar".
- Texto da proposta, para quando a escola tiver área (24, 25, 27): título do cartão "Área da escola ou
  da instituição", "Para professores, gestores e profissionais. As turmas, as tarefas, os recados e a
  formação.", botão "Entrar na área da escola", e o texto do alto com "Quem é professor e também tem
  filhos…".

### 12.2 Comunidade adulta, a área

**Login e aceite**
- Aviso do login: "Entre com o e-mail da sua conta no Sistema Zero. Depois de entrar, você vai para a
  área da instituição."
- Aceite (clínica e projeto): "Convite aceito" · "Você agora faz parte da equipe de <inst> no Sistema
  Zero, com o papel <Profissional>." · botão "Abrir a área da instituição" · link "Ir para a
  Comunidade".
- Aceite (escola): o título e a primeira frase iguais · botão "Ir para o Início".

**Menu e moldura**
- Item do menu do aluno: o nome da instituição, ou "Área da instituição".
- Menu da coordenação: "Início", "Crianças", "Profissionais", "Vagas". Do profissional: "Início",
  "Crianças", "Planos combinados".
- "Trocar de instituição" · "Comunidade Sistema Zero" · papéis "Coordenação", "Profissional", "Equipe do
  Sistema Zero" · "Menu" (abaixo do `lg`).
- Faixa da visita: "Você está vendo o espaço <da Clínica Girassol> como equipe do Sistema Zero, só para
  olhar. A entrada foi registrada às <14h05> e vale até <16h05>."
- Faixas da situação: `preparando` "As famílias ainda não entram pelo código: a equipe do Sistema Zero
  libera a entrada combinando com vocês."; `pausada` "O espaço está pausado: dá para ver tudo, mas não
  combinar planos nem convidar pessoas."; `encerrada` "O espaço foi encerrado: dá para ver, mas nada
  muda mais."

**Escolher a instituição e as recusas**
- "Em qual instituição você quer entrar?" · "Você trabalha em mais de uma. Escolha agora; dá para trocar
  depois, pelo menu." · cartão "<nome>" e "<Clínica> · <Coordenação>" · "Ir para a Comunidade Sistema
  Zero".
- Sem área: "Esta área é de quem trabalha numa instituição parceira" · "Se você recebeu um convite,
  abra o link do e-mail para aceitar. Se aceitou agora há pouco, saia e entre de novo." · "Voltar para a
  Comunidade".
- Equipe sem visita: "Para abrir o espaço de uma instituição, registre a entrada no Admin, com o
  motivo. A entrada vale por 2 horas."
- Leitura falha: "Não foi possível abrir agora." · "Tentar de novo".

**E2, Início da coordenação**
- `areaGreeting`: "Bom dia, <Sílvia>" (5h às 11h59 de São Paulo), "Boa tarde, <Sílvia>" (12h às
  17h59), "Boa noite, <Sílvia>" (o resto); sem nome, só "Bom dia".
- "<Clínica Girassol> · instituição parceira desde <março de 2029>".
- Botões: "Convidar profissional" · "Copiar o link das famílias" (depois: "Link copiado.").
- Números: "<n> criança acompanhada <pela clínica>" / "<n> crianças acompanhadas <pela clínica>"
  (projeto: "pelo projeto") · "com o plano combinado em andamento" · "esperando o plano combinado" ·
  "<n> profissional na equipe" / "<n> profissionais na equipe".
- "Profissionais" · "Ver todos" · colunas "Profissional", "Crianças", "Planos combinados" · célula "<n>
  em andamento" / "Nenhum em andamento" · convite: "<e-mail>" e "Convite enviado em <3 de outubro>" /
  "Convite vencido".
- "Crianças" · "Ver as <n>" · colunas "Criança", "Profissional", "Situação".
- Rodapé: "Você vê os profissionais, as crianças e a situação de cada criança. Os pagamentos de cada
  família ficam só com ela e com o Sistema Zero."
- "Precisa de você":
  - `mural-desligado`: "O mural <da Clínica Girassol> está desligado. Se você ligar, cada família decide
    se a criança participa." · "Ver como funciona";
  - `sem-profissional`: "1 criança ainda não tem quem atenda." / "<n> crianças ainda não têm quem
    atenda." · "Escolher quem atende";
  - `profissional-saiu`: "1 criança era atendida por alguém que saiu da equipe." / "<n> crianças eram
    atendidas por alguém que saiu da equipe." · "Escolher quem atende";
  - `convite-vencido`: "1 convite de profissional venceu sem resposta." / "<n> convites de profissional
    venceram sem resposta." · "Reenviar o convite";
  - `cortesia-livre`: "<A Clínica Girassol> tem um plano de cortesia para indicar." · "Indicar o
    bolsista".
- "Código das famílias": "<GIRASSOL-CRIAR>" · "As famílias usam este código para cadastrar a criança e
  autorizar o acompanhamento. <A clínica> não recebe valor pelas inscrições." · sem código: "Sem código
  ativo agora. Fale com a equipe do Sistema Zero para criar um." · sem `FUNNEL_URL`: o código, sem o
  botão.
- "Vagas": "**Como as famílias entram:** pelo código, com o plano da família a <R$ 69,90> por mês, para
  até 2 filhos." (sem o preço: "pelo código, com o plano da família, para até 2 filhos.") · "A cada 20
  famílias pagantes, <a clínica> recebe 1 plano de cortesia para um bolsista. Hoje são <7>." (sem
  contagem: "A primeira contagem sai amanhã de manhã.") · "Ver vagas e famílias".

**Crianças (coordenação)**
- "Crianças" · "As crianças que entraram pelo código <da Clínica Girassol>, com quem atende cada uma."
- Colunas "Criança", "Profissional", "Situação", "Plano combinado".
- Criança: "<Davi P.>, <13 anos>" (sem idade: "<Davi P.>").
- Profissional: "<Camila L.>" · "Ainda sem profissional" · "<Camila L.>, que saiu da equipe".
- Situação (`childSituationText`): "Ativa, entrou hoje" / "Ativa, entrou ontem" / "Ativa, entrou na
  segunda" (até 6 dias) / "Ativa".
- Plano combinado: "Em andamento" · "Rascunho" · "Ainda não".
- "Escolher quem atende" · rótulo "Quem atende <Davi P.>" · opção "Ainda não sei" · "Salvar" · depois:
  "Pronto. <Camila L.> passa a atender <Davi P.>." / "<Davi P.> fica sem profissional por enquanto."
- "Tirar do espaço" · janela: "Tirar <Davi P.> do espaço <da Clínica Girassol>?" · "O acompanhamento
  termina em até 15 minutos, e quem atende deixa de ver <Davi P.>. O plano combinado sai da área. O
  plano da família não muda: quem decide sobre ele é a família." · "Tirar do espaço" · "Voltar" ·
  depois: "<Davi P.> saiu do espaço."
- Rodapé: "Você vê os profissionais, as crianças e a situação de cada criança. O plano e os fatos de
  cada criança ficam com o profissional e com a família. Os pagamentos de cada família ficam só com ela
  e com o Sistema Zero."
- Vazio: "Nenhuma criança entrou pelo código ainda."

**Profissionais**
- "Profissionais" · "Quem atende as crianças <da Clínica Girassol>. Cada profissional vê só as crianças
  que atende."
- "Convidar profissional" · "E-mail do profissional" · "Mandar o convite" · "O convite vale por 14 dias.
  A pessoa entra com a conta que já tem no Sistema Zero ou cria uma." · depois: "Convite enviado para
  <e-mail>." / "Convite criado, mas o e-mail não saiu. Use Reenviar o convite em instantes."
- Situação: "Na equipe desde <3 de outubro>" · "Convite enviado em <3 de outubro>, vale até <17 de
  outubro>" · "Convite vencido em <17 de outubro>".
- "<n> crianças" · "<n> planos em andamento".
- Ações: "Reenviar o convite" · "Cancelar o convite" · "Tirar da equipe".
- Janela de tirar: "Tirar <Camila L.> da equipe <da Clínica Girassol>?" · "<Camila L.> deixa de ver as
  crianças na hora. As crianças que <Camila L.> atende ficam sem profissional até você escolher outra
  pessoa." · "Tirar da equipe" · "Voltar".
- Vazio: "Nenhum profissional na equipe ainda. Convide o primeiro."
- Instituição que não recebe pessoas: "Esta instituição não está recebendo pessoas agora." (a frase do
  Lote 11).

**Vagas e famílias (E6)**
- "Vagas e famílias" · "Quem entrou pelo código <da clínica>, o plano de cortesia e o mural."
- "Quem entrou pelo código" · colunas "Criança", "Profissional", "Entrou em" · "Ver as <n>" · nota:
  "Tirar do espaço encerra o acompanhamento em até 15 minutos. O plano da família não muda."
- "Plano de cortesia": as frases do Lote 16 e "Quando chegar a 20, você indica aqui a família da criança
  que vai receber." · formulário "E-mail do responsável", "Como a criança é chamada", "Indicar e mandar o
  e-mail" · "A família recebe um e-mail com o link do código <da clínica>. Ela entra com este e-mail e faz
  a inscrição sem pagar. A indicação vale por 30 dias."
- "Mural <da clínica>": os textos do Lote 17 (13.5 de lá) · projeto: "O mural do projeto está ligado
  para as crianças com vínculo."
- Visita: "A equipe do Sistema Zero vê o plano de cortesia e o mural na página da instituição, no
  Admin."

**Início do profissional**
- Saudação · "<Clínica Girassol> · <n> crianças que você atende" ("1 criança que você atende").
- "Precisa de você": "<Bia L.> espera o plano combinado." · "Combinar o plano" | "O plano de <Davi P.>
  está salvo como rascunho." · "Continuar o plano" | "Chegou o dia de rever o plano de <Theo M.>,
  marcado para <8 de outubro>." · "Rever o plano".
- Vazio: "Nada esperando você agora." · link "Ver as crianças que você atende".

**E4 e a ficha**
- "Crianças que você atende".
- Cartão (`attendedPlanLine`): "<Theo M.>, <11 anos>" · "Plano: <Terminar o que começa>" ·
  "<2> de <2> aulas nesta semana" | "Combinado hoje" | "<2> de <6> aulas feitas" (sem ritmo) | "Plano em
  rascunho" | "Ainda sem plano combinado" | "Não foi possível ler o andamento agora."
- "O que você não vê" · "O que a criança faz fora do plano, a escola, o tempo de uso e os pagamentos da
  família."
- Vazio: "Nenhuma criança com você ainda. A coordenação escolhe quem atende cada criança."
- Ficha: "<Theo M.>, <11 anos>" · "Posto <Construtor(a)>. A família autorizou o acompanhamento em <20 de
  agosto>, pelo código <da Clínica Girassol>." (sem posto, a primeira frase sai).
- "Plano combinado" · "Rever o plano" · rótulos "Objetivo, nas palavras da família", "Ritmo" ("<2> aulas
  por semana" / "1 aula por semana" / "Sem ritmo combinado"), "Aulas" (o nome do conjunto), "Rever o
  plano em" · o andamento do Lote 18.
- Rascunho: "Plano em rascunho, salvo em <3 de outubro>." · "Continuar o plano". Sem plano: "<Theo M.>
  ainda não tem plano combinado." · "Combinar o plano".
- "Fatos desta semana" (`planWeekFacts`, regra adotada 100):
  - o rótulo do dia: "Segunda", "Terça", … "Domingo"; o segundo fato do mesmo dia, "<Segunda>, mais
    tarde";
  - concluiu numa vez só: "Concluiu a aula <1>, <A nave se move>, na <primeira> verificação." (ordinais
    por extenso até "décima"; depois, "depois de <12> verificações"); sem verificação: "Concluiu a aula
    <3>, <título>.";
  - começou e parou: "Começou a aula <2>, <A nave atira>, e parou depois de <2> tentativas." (1:
    "depois de 1 tentativa");
  - voltou: "Voltou no mesmo dia e concluiu na <quarta> tentativa." / "Voltou na <quarta> e concluiu na
    <quarta> tentativa." / "Voltou no mesmo dia e verificou mais <3> vezes." / "Voltou na <quarta> e
    parou depois de mais <2> tentativas.";
  - só verificou: "Começou a aula <3>, <Os asteroides>, e verificou o projeto <2> vezes.";
  - aula já concluída antes da semana: "Voltou à aula <1>, <título>, e verificou o projeto <2> vezes.";
  - quiz: "Passou no quiz da aula <3> na <segunda> tentativa." / "Tentou o quiz da aula <3> <2> vezes.";
  - rodapé: "São registros do que <Theo> fez na plataforma. A leitura é sua.";
  - vazio: "Nenhum registro nas aulas do plano nesta semana."; cortado: "Mostramos os registros mais
    recentes da semana."; sem as evidências: "Não foi possível ler os fatos da semana agora."
- "Habilidades em foco neste mês" · "Vezes em que <Theo> concluiu uma parte de aula ou cumpriu um
  objetivo ligado a cada habilidade, nas aulas do plano." · "<Pensar em passos>: <6> vezes" / "1 vez" /
  "Ainda nenhuma vez neste mês." · sem as evidências: o bloco some.
- "Resumo da semana" · "Baixe os fatos da semana para levar ao atendimento ou guardar no prontuário <da
  clínica>." · "Exportar o resumo da semana" · "As suas anotações ficam no prontuário <da clínica>. A
  plataforma não guarda anotação clínica."

**E3**
- Trilha: "Crianças". Título: "Combinar o plano de <Davi P.>" (rever: "Rever o plano de <Theo M.>").
- Linha: "<13 anos> · posto <Faísca> · entrou <na segunda>, pelo código <da Clínica Girassol>. A família
  autorizou o acompanhamento no cadastro." (sem idade ou posto, o pedaço sai).
- "1. O objetivo, nas palavras da família" · rótulo "O que vocês combinaram" · "Escreva como a família
  fala, em poucas palavras. A família e <Davi> leem este texto. Este campo não é para diagnóstico nem
  para anotação clínica." · contador "<n> de 120".
- "2. O que <Davi> vai fazer" · "São os mesmos conjuntos de aulas que as escolas usam, preparados pela
  equipe do Sistema Zero." · cada opção: o nome e `lessonSetSummary(set, 'familia')` do Lote 18 · vazio:
  "Nenhum conjunto de aulas disponível agora. A equipe do Sistema Zero monta os conjuntos no Admin."
- "3. O ritmo" · "Quantas aulas por semana" (opções "1 aula por semana" … "7 aulas por semana", "Sem
  ritmo combinado"; a tela abre em 2) · "Rever o plano em (opcional)" · "O plano não tem prazo de entrega
  nem nota. Ele mostra o ritmo combinado e o que foi feito."
- "4. Habilidades em foco" · "Escolha até três. Você vê os registros delas com mais destaque." · os
  rótulos das seis habilidades do core · na quarta: "Escolha até três."
- "Resumo" · "Objetivo", "O quê", "Ritmo", "Em foco" · vazio "Ainda não escolhido".
- Botões: "Combinar o plano" · "Salvar para depois" · (rascunho) "Descartar o rascunho" · (rever)
  "Salvar as mudanças" e "Encerrar o plano".
- Conjunto fixo (rever): "O conjunto de aulas não muda depois de combinado. Para trocar, encerre este
  plano e combine outro."
- "Quem fica sabendo" · "A família vê o plano na área dos pais. <Davi> vê o plano no Início, com o ritmo
  da semana."
- "O que o plano não é" · "Não é avaliação nem tratamento. Ele não aparece para a escola de <Davi>, e a
  plataforma não guarda anotação clínica."
- Janelas: "Encerrar o plano combinado de <Theo M.>?" · "O que <Theo> fez continua guardado. Depois, você
  pode combinar outro plano." · "Encerrar o plano" · "Voltar" | "Descartar o rascunho?" · "O rascunho
  some. Nada muda para a família." · "Descartar" · "Voltar".
- Recados: "Plano combinado. A família e <Davi> já veem o plano." · "Plano salvo como rascunho. Só você
  vê." · "Mudanças salvas." · "Plano encerrado." · "Rascunho descartado."

**Planos combinados**
- "Planos combinados" · "Os planos das crianças que você atende." · abas "Em andamento" e "Encerrados".
- Linha: "<Theo M.> · <Terminar o que começa>" e "<Nave Contra Asteroides, aulas 1 a 6> · <Em andamento>
  · Combinado em <3 de outubro>" (encerrado: "Encerrado em <…>").
- Vazios: "Nenhum plano em andamento." · "Nenhum plano encerrado."

**O resumo da semana (arquivo, `planWeekSummaryText`)**
```
Resumo da semana · <Theo M.>
<Clínica Girassol> · semana de <23> a <29 de novembro de 2026>
Posto na Jornada do Criador: <Construtor(a)>

Plano combinado
Objetivo, nas palavras da família: <Terminar o que começa>
Aulas: <Nave Contra Asteroides, aulas 1 a 6>
Ritmo: <2 aulas por semana>
Nesta semana: <2 de 2 aulas feitas nesta semana.>

Fatos desta semana
<Segunda>: <Concluiu a aula 1, A nave se move, na primeira verificação.>

Habilidades em foco neste mês
<Pensar em passos>: <6 vezes>

São registros do que <Theo> fez na plataforma. A plataforma não guarda anotação clínica.
Gerado em <29 de novembro de 2026>, às <14h05>, pelo Sistema Zero.
```
Nome do arquivo (`planWeekSummaryFilename`): `resumo-da-semana-<theo>-<2026-11-29>.txt` (o primeiro
nome sem acento, em minúsculas, só letras e números).

**Erros das telas** (as frases do serviço passam; estas são do app): "Não foi possível concluir agora.
Tente de novo em instantes." · "Esta ação exige a sua própria conta, sem sessão de suporte."

### 12.3 Kids, área dos pais e Início da criança

**B10**
- "← Início" · título "O que <a Clínica Girassol> vê" · linha "<Theo>, com <Camila L.>. Você autorizou em
  <20 de agosto>." (sem profissional: "<Theo>, com a equipe <da Clínica Girassol>. Você autorizou em <20
  de agosto>.").
- "<A clínica> vê" (projeto: "<O projeto> vê"): "O posto de <Theo> na Jornada do Criador." · "O plano que
  vocês combinaram." · "As aulas desse plano e o que <Theo> fez nelas." · "As habilidades praticadas
  nessas aulas."
- "<A clínica> não vê": "O que <Theo> faz fora do plano." · "A escola de <Theo> e as tarefas da escola." ·
  "O tempo de uso e os aparelhos de casa." · "Os seus pagamentos." · "Nenhuma conversa com <Theo>. Quem
  atende não troca mensagens com a criança."
- "Quem são as pessoas com acesso": "<Camila L.> · Profissional. Vê o plano combinado e os fatos da semana
  de <Theo>." · "<Sílvia R.> · Coordenação. Vê só que <Theo> tem acompanhamento ali e com quem." · sem
  profissional: "Ainda sem profissional escolhido. A coordenação escolhe quem atende, e o nome aparece
  aqui."
- "Ver o plano combinado na página de <Theo>".
- O mural: os textos do Lote 17 (13.4 de lá).
- "Encerrar o acompanhamento" · "<Camila L.> deixa de ver <Theo> em até 15 minutos. O plano da família não
  muda." (sem profissional: "A equipe <da Clínica Girassol> deixa de ver…") · a janela de hoje.
- Encerrada pela instituição: "<A Clínica Girassol> encerrou o acompanhamento em <3 de outubro>."

**"Quem acompanha" (Início dos pais)**
- Título "Quem acompanha" · cartão "<Clínica Girassol>" · "<Theo>, com <Camila L.>" · "Você autorizou em
  <agosto>, pelo código <da Clínica Girassol>. <Camila L.> vê o posto de <Theo>, o plano que vocês
  combinaram e as aulas desse plano." · "O que <Camila L.> vê" · "Encerrar o acompanhamento".
- Sem profissional: "<Theo>, com a equipe <da clínica>" · "A equipe vê…" · "O que <a clínica> vê".

**Bloco do plano (aba Progresso)**
- "<Clínica Girassol>" · "Plano combinado com <Camila L.>" (sem profissional: "Plano combinado") ·
  "<Terminar o que começa>" · "**<2 de 2 aulas feitas nesta semana.>**" · "Aulas: <conjunto>." · "O que
  <a clínica> vê".
- Sem plano: "Ainda sem plano combinado. Quando <Camila L.> combinar o plano com a família, ele aparece
  aqui." (sem profissional: "Quando o plano for combinado com a família, ele aparece aqui.").
- Sem andamento: "Não foi possível ler o andamento agora."

**Cartão do plano (Início da criança)**
- Saudação: "Você tem um plano combinado com <Camila L.>." (sem profissional: "Você tem um plano
  combinado.").
- Origem: "<Clínica Girassol> · plano combinado com <Camila L.>".
- Título: o objetivo. Texto: "<A Chave do Farol, aulas 4 a 6>. O combinado são <2> aulas por semana."
  mais "Você já fez as <2> desta semana!" / "Você fez <1> das <2> desta semana." (sem ritmo: só o
  conjunto).
- Aulas: "Aula <4> · Feita nesta semana!" · "Aula <3> · Feita" · "Aula <5> · É a sua vez." · "Aula <6> ·
  Vem depois." · "Aula <2> · Saiu do ar".
- Botão: "Continuar a aula <5>". Tudo feito: "Você fez todas as aulas do plano!"
- Sem andamento: as aulas sem o estado de feito e sem a frase da semana.

### 12.4 Admin

- Depois de registrar a entrada (clínica ou projeto, com `COMMUNITY_URL`): "Entrada registrada." · link
  "Abrir o espaço na comunidade" · "Abre na comunidade com a sua conta da equipe, só para olhar, por 2
  horas."
- Comentário do bloco: a entrada abre o espaço na comunidade (regra adotada 109).

---

## 13. Riscos e como cada um fecha

1. **A profissional ver a criança de outra profissional.**
   - A lista, a ficha e o E3 filtram por `professional_user_id` = a pessoa na consulta do espaço, e o
     Lote 18 já restringe os planos às crianças atendidas.
   - A ficha de criança de outra dá 404 sem revelar nada.
   - O teste do "pronto quando" (15.3) prova com duas profissionais na mesma clínica.
2. **Uma instituição ver a outra.** Toda leitura é pelo espaço (`withInstitution`, FORCE RLS); as
   leituras pelo papel da equipe (`follow-up`, visita) filtram por conta ou por pessoa e instituição. A
   bateria prova caminho por caminho (15.4).
3. **A coordenação ou a visita ver plano, fatos ou pagamento.** A ficha recusa a coordenação (403); a
   forma da coordenação não tem objetivo, conjunto nem posto; nenhuma vista tem conta, plano da família
   ou pagamento. Os testes listam as chaves de cada vista.
4. **Quem saiu da equipe continuar vendo por 15 minutos.** O convite aceito é conferido no banco a cada
   leitura (regra adotada 94).
5. **O aluno adulto ver algo novo.** Sem vínculo de área, nenhuma chamada nova e o menu igual; o teste
   compara o menu e prova que a leitura não acontece (15.6).
6. **A família ver outra família.** O `follow-up` filtra pela conta; a criança só lê os planos do
   próprio perfil, pelo vínculo do token.
7. **A visita da equipe mudar algo.** Só GET; escrita → 403; sem entrada recente → 403. As rotas dos
   Lotes 16 e 17 continuam exigindo vínculo.
8. **A sessão sem o vínculo logo depois do aceite.** Renovação forçada; se falhar, a página sem área
   explica e manda sair e entrar.
9. **Muitas chamadas ao members e ao auth.** A lista agrupa por retrato; a ficha faz três chamadas em
   paralelo; o cartão da criança tem cache de 60 s; tudo com prazo de 5 s (`S2S_TIMEOUT_MS`) e falha que
   vira dado ausente. O limite da evidência continua o do agregado (600/min).
10. **A linha do tempo vazar o projeto ou as respostas.** Só sai `payload -> 'results'` reduzido a um
    booleano; o teste confere as chaves da resposta.
11. **Os cursos gravados.** Nenhuma tabela de conteúdo nem campo de manifesto muda; as leituras são
    `select` com os índices que já existem; os testes de importação de Cadê, Chave e Ilha do Farol não
    mudam.
12. **A rota das evidências mudar para quem não pede os campos novos.** Sem `timelineSince` e
    `skillsSince`, a resposta é byte a byte a do Lote 18 (teste).
13. **Tirar do espaço deixar o vínculo aberto.** O vínculo é encerrado no auth ANTES de gravar; 5xx →
    502 e nada muda (molde do `end` da família).
14. **A D6 na produção** (0.5): o cartão leva ao login e à página que explica; risco aceito para não
    criar variável.
15. **Ordem de deploy** (0.6): cada metade nova com a outra antiga falha fechada.

---

## 14. Divisão para implementar

Duas rodadas, sem arquivos em comum entre os agentes da mesma rodada:
1. **Core sozinho** (14.4), com os testes.
2. Em paralelo:
   - **Agente A:** `institutions`, `members`, `auth` e `api-gateway`;
   - **Agente B:** comunidade adulta e o lado adulto do `member-shell` (inclusive o
     `member-shell/src/index.ts` e o `CLAUDE.md` do `member-shell`);
   - **Agente C:** funil, Kids, o lado Kids do `member-shell` (só nos três arquivos da 10.5) e o
     Admin.

A não mexe em app; B e C não mexem em serviço. Eles falam pelas rotas das seções 5.3, 6, 7 e 9 e pelos
tipos da 14.4.

### 14.1 Agente A

- **institutions:**
  - `src/domain/area.ts` (novo: portas `AreaTenantRepository`, `AreaSystemRepository`, erros
    `ChildNotFoundError`, `ProfessionalInvalidError`, as frases da 5.6), `src/domain/invitation.ts` (a
    interface do cliente com `profileAges` e `journeyLevels`), `src/domain/enrollment.ts` (o
    `endByInstitution` da porta do espaço);
  - `src/application/institution-area.service.ts` (novo), `src/application/institution-enrollment.service.ts`
    (`endByInstitution`; a vista da inscrição com `endedBy`);
  - `src/infrastructure/persistence/drizzle/area.repository.ts` (novo),
    `enrollment.repository.ts` (`endByInstitution`), `src/infrastructure/gateways/gateway.client.ts`;
  - `src/interfaces/http/{area.routes.ts (novo),enrollment.routes.ts,auth.ts,server.ts}`,
    `src/composition-root.ts`;
  - os falsos (`tests/fakes/in-memory-area.ts`, novo, sobre as lojas de `in-memory.ts` e
    `in-memory-assignments.ts`), os testes da 15.3 e 15.4 e o `CLAUDE.md`.
- **members:** `src/interfaces/http/{dtos.ts,routes/lesson-sets.routes.ts}`,
  `src/domain/lesson-sets/lesson-evidence.ts`, `src/domain/ports/lesson-evidence-reader.port.ts`,
  `src/application/lesson-sets/lesson-evidence.service.ts`, `src/application/lesson-sets/journey-levels.service.ts`
  (novo), `src/infrastructure/persistence/drizzle/{lesson-evidence.repository.ts,learning.repository.ts}`
  (a variante `skillFactsInLessons`), `src/composition-root.ts`, os falsos
  (`tests/fakes/lesson-sets-in-memory.ts`), os testes da 15.2 e o `CLAUDE.md`.
- **auth:** `src/interfaces/http/routes/internal.routes.ts`, o teste da 15.2 e o `CLAUDE.md`.
- **api-gateway:** `src/infrastructure/config/institutions-routes.ts`,
  `src/application/auth/kids-access-policy.ts`, os testes da 15.5 e o `CLAUDE.md`.

### 14.2 Agente B

- **member-shell (lado adulto):** `src/server/institution-space.ts` (novo), `src/routes/institution-space.ts`
  (novo), `src/lib/institution-space.ts` (novo: as guardas das vistas), `src/index.ts` (a leitura
  `institutionSpace` e o espalhar das rotas), os testes `tests/institution-space-reads.test.ts` e
  `tests/institution-space-routes.test.ts`, e o `CLAUDE.md` (também com uma linha que aponta as duas
  leituras do agente C).
- **community:**
  - `src/proxy.ts`; `src/components/community/{nav.ts,community-nav.tsx,community-frame.tsx}`;
    `src/app/(app)/layout.tsx`;
  - `src/app/instituicao/**` (as páginas da 3.2 e 3.3) e `src/components/institution/**` (novos);
  - `src/app/api/instituicao/**/route.ts` (os atalhos da 3.6);
  - `src/lib/institution-area.ts` (novo: `shouldReadInstitutionSpaces`, o item do menu, o link das
    famílias), `src/lib/institution-invitation.ts` (`RETURN_PREFIXES`);
  - `src/app/(auth)/login/page.tsx`; `src/app/convite/instituicao/invitation-acceptance.tsx`;
    `src/server/institution-invitation-bff.ts` (a renovação);
  - os testes da 15.6 e o `CLAUDE.md`.

### 14.3 Agente C

- **member-shell (lado Kids):** `src/server/institution-enrollments.ts`,
  `src/lib/institution-enrollment.ts` e o teste `tests/institution-follow-up-reads.test.ts`. Não mexe
  no `index.ts` (as duas leituras novas entram na fábrica que já está ligada) nem no `CLAUDE.md` do
  `member-shell` (as notas vão no `CLAUDE.md` do Kids; o agente B põe a linha de ponteiro).
- **community-kids:**
  - `src/app/pais/inscricao/[id]/{page.tsx,inscricao-status-client.tsx}`;
  - `src/app/pais/{page.tsx,parents-client.tsx}`, `src/app/pais/_components/{institution-follow-up-card.tsx (novo),child-plan-block.tsx (novo),child-progress.tsx,enrollment-checkout.tsx}`;
  - `src/app/pais/crianca/[id]/{page.tsx,child-client.tsx}`;
  - `src/app/pais/codigo/[codigo]/inscricao-client.tsx` (o `pronto`);
  - `src/app/(app)/page.tsx`, `src/components/kids/child-plan-card.tsx` (novo);
  - `src/lib/codigo-inscricao.ts` (`enrollmentHref` com `pronto`, `followUpCards`);
  - os testes da 15.7 e o `CLAUDE.md`.
- **funnel:** `src/pages/entrar.astro` (novo), `src/content/entrar.ts` (novo),
  `src/components/Footer.astro`, o teste da 15.8 e o `CLAUDE.md`.
- **admin:** `src/app/admin/instituicoes/[id]/{page.tsx,institution-detail-client.tsx,institution-entries.tsx}`,
  o teste da 15.8 e o `CLAUDE.md`.

### 14.4 A interface exata

**`@sistemazero/core/institutions`** (arquivo novo `src/institutions/area.ts`, reexportado no FIM do
`index.ts`, depois de `./assignments` e `./walls`, `core/src/institutions/index.ts:1374-1377`).
- ⚠️ O mesmo ciclo do `walls.ts` e do `assignments.ts`: do `./index` só TIPOS (e valores só dentro das
  funções); as constantes daqui são literais.
- Importa só tipos de `../journey` (`JourneyLevelSlug`), `../lesson-sets`, `../skills` e
  `./assignments`, e valores de `../time` e `../skills`. Sem zod (o Kids e a comunidade importam
  valores no navegador). A lista dos postos é literal aqui (`AREA_JOURNEY_LEVELS`), com teste de
  igualdade com a da Jornada, para não puxar o módulo da Jornada para o navegador.

```ts
// ── Quem tem a área (regras adotadas 90 a 93) ─────────────────────────────────────────────
export const INSTITUTION_AREA_KINDS = ['clinica', 'parceira'] as const
export type InstitutionAreaKind = (typeof INSTITUTION_AREA_KINDS)[number]
export const INSTITUTION_AREA_ROLES = ['coordenacao', 'profissional'] as const
export type InstitutionAreaRole = (typeof INSTITUTION_AREA_ROLES)[number]
export function isInstitutionAreaKind(value: unknown): value is InstitutionAreaKind
export interface InstitutionAreaLink {
  institutionId: string
  kind: InstitutionAreaKind
  role: InstitutionAreaRole
}
/** Um por instituição, na ordem dos vínculos; com os dois papéis, `coordenacao`. Escola fica de fora. */
export function institutionAreaLinks(
  claims: readonly InstitutionLinkClaim[] | undefined,
): InstitutionAreaLink[]

export type AreaMenuItemId = 'inicio' | 'criancas' | 'profissionais' | 'vagas' | 'planos'
export interface AreaMenuItem {
  id: AreaMenuItemId
  label: string
  /** Somado a `/instituicao/<id>`. */
  path: '' | '/criancas' | '/profissionais' | '/vagas' | '/planos'
}
export const AREA_MENU: Readonly<Record<InstitutionAreaRole, readonly AreaMenuItem[]>>
/** `null` (a visita da equipe) = o da coordenação. */
export function areaMenuFor(role: InstitutionAreaRole | null): readonly AreaMenuItem[]

export const STAFF_VISIT_WINDOW_MINUTES = 120
export const AREA_CHILDREN_MAX = 200
export const AREA_PREVIEW_ROWS = 3
export const AREA_PROGRESS_MAX_GROUPS = 10
/** "Parou": tantos minutos sem verificar depois de uma verificação que não cumpriu tudo. */
export const AREA_STOP_GAP_MINUTES = 30
export const CHILD_PLAN_CACHE_MS = 60_000
export const AREA_JOURNEY_LEVELS = [
  'noob', 'coder', 'hacker', 'explorer', 'elite', 'architect', 'champion', 'god',
] as const

// ── Vistas da área ────────────────────────────────────────────────────────────────────────
export interface InstitutionSpaceSummaryView {
  id: string
  name: string
  kind: InstitutionAreaKind
  status: InstitutionStatus
  /** `null` = visita da equipe. */
  role: InstitutionAreaRole | null
  visit: { at: string; until: string } | null
  /** O nome de quem vê (o `x-auth-user-name`), para a saudação. */
  viewerName: string | null
}

export type AreaProfessionalStatus = 'pending' | 'expired' | 'active'
export interface InstitutionProfessionalRowView {
  invitationId: string
  status: AreaProfessionalStatus
  /** Nome curto do aceite; `null` no convite. */
  name: string | null
  /** Só no convite pendente ou vencido. */
  email: string | null
  invitedAt: string
  expiresAt: string
  acceptedAt: string | null
  children: number
  plansActive: number
}
/** `ref` = id do convite aceito (o mesmo do Lote 14). */
export interface InstitutionProfessionalOption {
  ref: string
  shortName: string
}
export interface InstitutionProfessionalsView {
  professionals: InstitutionProfessionalRowView[]
  /** Coordenação numa instituição que recebe pessoas (`institutionReceivesPeople`); `false` na visita. */
  canInvite: boolean
}

export interface InstitutionChildRowView {
  enrollmentId: string
  profileId: string
  name: string
  age: number | null
  confirmedAt: string
  professional: { ref: string | null; shortName: string; active: boolean } | null
  /** A fase do plano aberto (rascunho ou ativa); `null` sem plano aberto. */
  planPhase: AssignmentPhase | null
}
export interface InstitutionAttendedChildView {
  profileId: string
  name: string
  age: number | null
  confirmedAt: string
  plan: null | {
    id: string
    status: 'rascunho' | 'ativa'
    objective: string | null
    weeklyLessons: number | null
    createdAt: string
    passedAt: string | null
    reviewOn: string | null
    reviewDue: boolean
    lessonsTotal: number | null
    lessonsDone: number | null
    lessonsThisWeek: number | null
  }
}
export type InstitutionChildrenView =
  | {
      role: 'coordenacao'
      visit: boolean
      children: InstitutionChildRowView[]
      /** Vazio na visita. */
      professionals: InstitutionProfessionalOption[]
      truncated: boolean
    }
  | {
      role: 'profissional'
      children: InstitutionAttendedChildView[]
      truncated: boolean
      progressUnavailable: boolean
    }

export const AREA_ATTENTION_KINDS = [
  'mural-desligado', 'sem-profissional', 'profissional-saiu', 'convite-vencido', 'cortesia-livre',
] as const
export type AreaAttentionKind = (typeof AREA_ATTENTION_KINDS)[number]
export interface InstitutionOverviewView {
  institution: {
    id: string
    name: string
    kind: InstitutionAreaKind
    status: InstitutionStatus
    /** AAAA-MM do `created_at`. */
    since: string
  }
  counts: { children: number; plansActive: number; waitingPlan: number; professionals: number }
  professionals: InstitutionProfessionalRowView[]
  children: InstitutionChildRowView[]
  attention: { kind: AreaAttentionKind; count: number }[]
  code: string | null
  payingFamilies: { count: number; countedOn: string | null } | null
}

export interface InstitutionChildFileView {
  institution: { id: string; name: string; kind: InstitutionAreaKind }
  child: {
    profileId: string
    enrollmentId: string
    name: string
    age: number | null
    level: (typeof AREA_JOURNEY_LEVELS)[number] | null
    authorizedAt: string
    confirmedAt: string
  }
  plan: null | {
    assignment: AssignmentView
    facts: AssignmentRecipientFacts | null
    lessons: AssignmentLessonProgress[]
  }
  week: null | { since: string; events: LessonEvidenceTimelineEvent[]; truncated: boolean }
  skills: null | { month: string; counts: { skill: SkillId; times: number }[] }
  progressUnavailable: boolean
}

export interface SpaceInviteInput { email: string }
export interface AssignProfessionalInput { professionalRef: string | null }
export function parseSpaceInviteInput(input: unknown): SpaceInviteInput | null
export function parseAssignProfessionalInput(input: unknown): AssignProfessionalInput | null

// ── A criança e a família (regras adotadas 106 e 107) ─────────────────────────────────────
export const CHILD_PLAN_LESSON_STATES = [
  'feita_na_semana', 'feita', 'sua_vez', 'depois', 'fora_do_ar',
] as const
export type ChildPlanLessonState = (typeof CHILD_PLAN_LESSON_STATES)[number]
export interface ChildPlanCardView {
  planId: string
  institution: { name: string; kind: InstitutionAreaKind }
  professionalShortName: string | null
  objective: string
  lessonSetTitle: string
  course: { id: string; title: string }
  weeklyLessons: number | null
  lessons: {
    id: string
    number: number | null
    title: string
    /** `null` sem as evidências. */
    state: ChildPlanLessonState | null
  }[]
  nextLessonId: string | null
  lessonsThisWeek: number | null
  progressUnavailable: boolean
}
/** As aulas do retrato com o estado (a primeira por fazer é `sua_vez`; fora do ar não conta). */
export function childPlanLessonStates(input: {
  lessons: readonly AssignmentLessonRef[]
  facts: AssignmentRecipientFacts | null
  evidence: LessonEvidenceResponse | null
  profileId: string
  weekStart: Date
}): ChildPlanCardView['lessons']

export interface FamilyPlanView {
  id: string
  objective: string
  lessonSetTitle: string
  weeklyLessons: number | null
  passedAt: string
  reviewOn: string | null
  lessonsTotal: number | null
  lessonsDone: number | null
  lessonsThisWeek: number | null
  progressUnavailable: boolean
}
export interface EnrollmentFollowUpView {
  enrollmentId: string
  institution: { name: string; kind: InstitutionAreaKind }
  child: { profileId: string; name: string }
  professional: { shortName: string } | null
  coordination: { shortName: string }[]
  authorizedAt: string
  plan: FamilyPlanView | null
}
// `InstitutionEnrollmentView` (index.ts:760-786) ganha, OPCIONAL: endedBy?: InstitutionEnrollmentEndedBy | null

// ── As leituras do institutions no auth e no members ──────────────────────────────────────
export const PROFILE_AGES_MAX = 60
export interface ProfileAgesRequest { profileIds: string[] }
export interface ProfileAgesResponse { ages: { profileId: string; age: number | null }[] }
export function parseProfileAgesRequest(input: unknown): ProfileAgesRequest | null
/** Perfil não pedido, repetido ou faltando = `null`; volta na ordem pedida. */
export function parseProfileAgesResponse(
  input: unknown,
  profileIds: readonly string[],
): ProfileAgesResponse | null
/** Anos completos no dia de São Paulo `dayKey` (AAAA-MM-DD); data torta ou futura = `null`. */
export function ageOnDay(birthDate: string, dayKey: string): number | null

export const JOURNEY_LEVELS_MAX = 60
export interface JourneyLevelsRequest { profileIds: string[] }
export interface JourneyLevelsResponse {
  levels: { profileId: string; level: (typeof AREA_JOURNEY_LEVELS)[number] | null }[]
}
export function parseJourneyLevelsRequest(input: unknown): JourneyLevelsRequest | null
export function parseJourneyLevelsResponse(
  input: unknown,
  profileIds: readonly string[],
): JourneyLevelsResponse | null

// ── Frases (seção 12) ─────────────────────────────────────────────────────────────────────
/** "A clínica" | "a clínica" | "da clínica" | "pela clínica"; projeto: "O projeto" | … */
export function areaKindNoun(kind: InstitutionAreaKind, form: 'A' | 'a' | 'da' | 'pela'): string
/** `institutionPhrase` no meio da frase: "a Clínica Girassol", "o Projeto Sol", "Laopa". */
export function institutionPhraseLower(name: string): string
export function areaGreeting(firstName: string | null, now: Date): string
export function areaSinceText(since: string): string
export function childAgeText(age: number | null): string | null
export function childRowLabel(row: { name: string; age: number | null }): string
export function childFirstName(name: string): string
/** "hoje" | "ontem" | "na segunda" (até 6 dias) | "em 3 de outubro". */
export function relativeDayText(at: string, now: Date): string
export function childSituationText(confirmedAt: string, now: Date): string
export function attendedPlanLine(
  child: InstitutionAttendedChildView,
  now: Date,
): { title: string; detail: string }
export function professionalRowStatusText(row: InstitutionProfessionalRowView, now: Date): string
export function attentionText(
  item: { kind: AreaAttentionKind; count: number },
  ctx: { institutionName: string; kind: InstitutionAreaKind },
): { text: string; action: string; path: '/criancas' | '/profissionais' | '/vagas#mural' | '/vagas#cortesia' }
export interface PlanWeekFact { dayLabel: string; text: string }
export function planWeekFacts(input: {
  events: readonly LessonEvidenceTimelineEvent[]
  lessons: readonly AssignmentLessonRef[]
  /** Aulas já concluídas ANTES da semana (o "Voltou à aula"). */
  completedBefore: ReadonlySet<string>
  now: Date
}): PlanWeekFact[]
export function planFocusSkills(
  focus: readonly SkillId[],
  counts: readonly { skill: SkillId; times: number }[],
): { skill: SkillId; label: string; times: number; text: string }[]
export function planWeekSummaryText(input: {
  view: InstitutionChildFileView
  levelLabel: string | null
  now: Date
}): string
export function planWeekSummaryFilename(childName: string, now: Date): string
export function childPlanCardTexts(card: ChildPlanCardView): {
  greeting: string
  origin: string
  rhythm: string
  lessons: { id: string; label: string }[]
  action: { lessonId: string; label: string } | null
  done: string | null
}
export function followUpTexts(view: EnrollmentFollowUpView): {
  title: string
  subtitle: string
  sees: string[]
  doesNotSee: string[]
  people: { name: string; role: string; text: string }[]
  endText: string
}
export const AREA_TEXTS: Readonly<Record<string, string>> // as frases fixas da 12.2
export const FOLLOW_UP_TEXTS: Readonly<Record<string, string>> // as fixas da 12.3 (B10, cartão, bloco)
export const CHILD_PLAN_TEXTS: Readonly<Record<string, string>> // as fixas do cartão da criança
```

**`@sistemazero/core/lesson-sets`** (`src/lesson-sets/index.ts:460-560` e `:649`).
```ts
export const LESSON_EVIDENCE_TIMELINE_MAX = 200
export const LESSON_EVIDENCE_WINDOW_MAX_DAYS = 40
export interface LessonEvidenceRequest {
  institutionId: string
  lessonIds: string[]
  profileIds: string[]
  until?: string
  /** Lote 19: a linha do tempo desde este instante. Só com UM perfil. */
  timelineSince?: string
  /** Lote 19: as vezes de cada habilidade desde este instante, só nas aulas pedidas. Só com UM perfil. */
  skillsSince?: string
}
export interface ParsedLessonEvidenceRequest {
  institutionId: string
  lessonIds: string[]
  profileIds: string[]
  until: string
  timelineSince: string | null
  skillsSince: string | null
}
/**
 * O de hoje, mais os dois campos (regras da 6.2). O retorno passa a ser o tipo acima (era
 * `Required<LessonEvidenceRequest>`): o `buildLessonEvidence` e o leitor do members passam a recebê-lo,
 * e quem só lê `until`, `lessonIds` e `profileIds` não muda.
 */
export function parseLessonEvidenceRequest(input: unknown, now: Date): ParsedLessonEvidenceRequest | null

export type LessonEvidenceTimelineKind = 'verificou' | 'concluiu' | 'quiz'
export interface LessonEvidenceTimelineEvent {
  at: string
  lessonId: string
  kind: LessonEvidenceTimelineKind
  /** verificou: todos os resultados passaram; quiz: aprovado; concluiu: sempre `true`. */
  passed: boolean
}
export interface ProfileEvidence {
  profileId: string
  lessons: ProfileLessonEvidence[]
  /** Lote 19, só quando pedido: em ordem de tempo, os 200 mais novos. */
  timeline?: LessonEvidenceTimelineEvent[]
  timelineTruncated?: boolean
  /** Lote 19, só quando pedido: só as habilidades com pelo menos uma vez. */
  skills?: { skill: SkillId; times: number }[]
}
/**
 * A guarda de hoje, mais `opts`: com `timeline`/`skills`, lê os campos novos quando vierem (ausentes =
 * o members antigo: a vista sai sem eles, não `null`); sem `opts`, os campos novos nunca passam.
 */
export function parseLessonEvidenceResponse(
  input: unknown,
  request: Pick<LessonEvidenceRequest, 'lessonIds' | 'profileIds'>,
  opts?: { timeline?: boolean; skills?: boolean },
): LessonEvidenceResponse | null
```

**Members (formatos)**
```ts
// POST /members/internal/journey-levels  JourneyLevelsRequest  → JourneyLevelsResponse
// POST /members/internal/lesson-evidence LessonEvidenceRequest → LessonEvidenceResponse (campos novos só quando pedidos)
```

**Auth (formato)**
```ts
// POST /auth/internal/profiles/ages  ProfileAgesRequest → ProfileAgesResponse
```

**Instituições (formatos)**
```ts
// GET  /institutions/space                                             → { spaces: InstitutionSpaceSummaryView[] }
// GET  /institutions/space/:institutionId                              → InstitutionSpaceSummaryView
// GET  /institutions/space/:institutionId/overview                     → InstitutionOverviewView
// GET  /institutions/space/:institutionId/children                     → InstitutionChildrenView
// GET  /institutions/space/:institutionId/children/:profileId          → InstitutionChildFileView
// GET  /institutions/space/:institutionId/professionals                → InstitutionProfessionalsView
// POST /institutions/space/:institutionId/invitations  SpaceInviteInput → 201 { person: InstitutionPersonView; emailSent: boolean }
// POST /institutions/space/:institutionId/invitations/:invitationId/resend {} → { person; emailSent }
// POST /institutions/space/:institutionId/invitations/:invitationId/revoke {} → { person }
// POST /institutions/space/:institutionId/enrollments/:enrollmentId/professional AssignProfessionalInput → { child: InstitutionChildRowView }
// POST /institutions/space/:institutionId/enrollments/:enrollmentId/end {} → { enrollmentId: string; endedAt: string }
// GET  /institutions/me/plans                                          → { plans: ChildPlanCardView[] }
// GET  /institutions/enrollments/:id/follow-up                         → EnrollmentFollowUpView
```

**Member-shell (agente B, `src/server/institution-space.ts`)**
```ts
export type SpaceRead<T> =
  | { kind: 'ok'; value: T }
  | { kind: 'forbidden'; message: string }
  | { kind: 'not-found' }
  | { kind: 'unavailable' }
export function createInstitutionSpaceReads(deps: {
  gateway: Pick<GatewayModule, 'gatewayFetchReadonly'>
  audience: MembersAudience
}): {
  /** `null` no Kids, na falha ou em 1,5 s. */
  listSpaces(): Promise<InstitutionSpaceSummaryView[] | null>
  readSpace(id: string): Promise<SpaceRead<InstitutionSpaceSummaryView>>
  readOverview(id: string): Promise<SpaceRead<InstitutionOverviewView>>
  readChildren(id: string): Promise<SpaceRead<InstitutionChildrenView>>
  readChildFile(id: string, profileId: string): Promise<SpaceRead<InstitutionChildFileView>>
  readProfessionals(id: string): Promise<SpaceRead<InstitutionProfessionalsView>>
  readPlanOptions(id: string): Promise<SpaceRead<AssignmentOptionsView>>
  readPlans(id: string, state: 'abertas' | 'encerradas'): Promise<SpaceRead<{ items: AssignmentSummaryView[] }>>
  readPlan(id: string, assignmentId: string): Promise<SpaceRead<AssignmentDetailView>>
  readCourtesy(id: string): Promise<SpaceRead<InstitutionCourtesyView>>
  readMural(id: string): Promise<SpaceRead<InstitutionMuralView>>
}
// shell.institutionSpace = createInstitutionSpaceReads({ gateway, audience })
// shell.routes: institutionSpaceInvite, institutionSpaceInviteResend, institutionSpaceInviteRevoke,
//   institutionSpaceEnrollmentProfessional, institutionSpaceEnrollmentEnd, institutionSpacePlans,
//   institutionSpacePlan, institutionSpacePlanPass, institutionSpacePlanEnd, institutionSpaceCourtesies,
//   institutionSpaceCourtesyCancel, institutionSpaceCourtesyStop, institutionSpaceMural,
//   institutionSpaceChildSummary  (as rotas do app da 3.6, nessa ordem)
```

**Member-shell (agente C, `src/server/institution-enrollments.ts`)**
```ts
// na fábrica createInstitutionEnrollmentReads (já ligada como shell.institutionEnrollments):
readEnrollmentFollowUp(id: string): Promise<ServiceRead<EnrollmentFollowUpView>>
readChildPlans(): Promise<ChildPlanCardView[] | null>
```

---

## 15. Testes

Todos sem `.env`, um arquivo por vez. Os de banco só rodam com a variável `*_TEST_DATABASE_URL` do
pacote, num Postgres descartável; pulado não prova o SQL.

### 15.1 Core

`tests/institution-area.test.ts`:
- `institutionAreaLinks`: escola fora, aluno fora, coordenação vence, um por instituição, lista vazia
  sem claim;
- `areaMenuFor` (os itens da 1.1, a visita com o da coordenação);
- `ageOnDay` (aniversário hoje, ontem, amanhã, 29 de fevereiro, data futura e torta);
- as guardas de idades e postos (repetido, faltando, fora de ordem, acima de 60, posto fora da lista);
  `AREA_JOURNEY_LEVELS` igual à lista da Jornada;
- `areaGreeting` nas três faixas, pela hora de São Paulo;
- `relativeDayText` e `childSituationText` (hoje, ontem, dia da semana, data);
- `planWeekFacts`: concluiu na primeira; parou e voltou no mesmo dia; voltou em outro dia; só
  verificou; sem verificação; aula já concluída antes; quiz; "mais tarde"; aula fora do retrato
  ignorada;
- `planFocusSkills` (com foco e zero; sem foco, as três maiores; empate pela ordem do Mapa);
- `planWeekSummaryText` e o nome do arquivo;
- `childPlanLessonStates` (feita na semana, feita antes, a da vez, depois, fora do ar, sem evidência);
- `followUpTexts` e `childPlanCardTexts` (com e sem profissional, clínica e projeto);
- ⚠️ cópia: nenhuma frase com travessão, "IA", "em breve", "em preparação", nem " ele ", " ela ", "
  dele ", " dela ", "o <Nome>", "a <Nome>" antes de um nome de criança ou profissional (o teste monta
  as frases com nomes de exemplo e procura os padrões).

`tests/lesson-sets.test.ts` (acréscimos): o pedido com `timelineSince` e `skillsSince` (um perfil
passa; dois perfis, depois do `until`, mais de 40 dias e instante sem fuso recusam); o pedido sem eles
igual ao de hoje; a resposta com a linha do tempo (ordem, teto, campo a mais apagado) e sem ela quando
não pedida.

### 15.2 Members e auth

- members, `tests/integration/journey-levels.test.ts`: consumidor diferente de `institutions` 403;
  sem token 401; 0 ou 61 perfis 400; perfil sem linha `null`; a ordem pedida; nada gravado.
- members, `tests/integration/lesson-evidence.test.ts` (acréscimos): a linha do tempo e as habilidades
  com um perfil; dois perfis com `timelineSince` 400; ⚠️ as chaves da resposta conferidas uma a uma,
  sem `project`, `answers`, `checks`, `rule`, `hint`; sem os campos novos, a resposta igual à de antes
  (comparada com a do Lote 18).
- members, `tests/unit/lesson-evidence-build.test.ts`: a montagem pura com os campos novos e o teto.
- members, `tests/db/lesson-evidence.test.ts` (`TEST_DATABASE_URL`): o SQL das três leituras da
  linha do tempo (o `bool_and` com `results` torto), o `skillFactsInLessons` e o `journey-levels`; o
  ledger, as conquistas e as matrículas com a mesma contagem antes e depois.
- auth, bloco "idades dos perfis" em `tests/integration/http-server.test.ts`: token interno; 1 a 60;
  perfil arquivado ou de outra pessoa sem nascimento `null`; a resposta só com `profileId` e `age`.

### 15.3 Instituições (prova do "pronto quando")

`tests/application/institution-area.service.test.ts`, com os falsos `tests/fakes/in-memory-area.ts`
(lojas com os CHECKs, convites, inscrições e planos; a borda falsa com idades, postos, evidências e
`checkStaffLink` programáveis; relógio falso):
- ⭐ **A profissional vê só as crianças dela:** clínica em uso com Camila e Tânia, três crianças
  (duas de Camila, uma de Tânia).
  1. `children` de Camila traz só as duas, com o plano e o andamento.
  2. `childFile` da criança de Tânia pedida por Camila → 404 `CHILD_NOT_FOUND`.
  3. A coordenação vê as três, sem objetivo nem conjunto; `childFile` pela coordenação → 403.
  4. Camila sai da equipe (convite `ended`): a leitura seguinte → 403 na hora, com o token ainda
     trazendo o vínculo.
- A visita: sem entrada → 403; com entrada de 1 h → leitura da coordenação, `role: null`; com entrada
  de 3 h → 403; escrita → 403; `childFile` → 403.
- `spaces`: só área de clínica e projeto, só com convite aceito, na ordem do cabeçalho.
- Convites pelo espaço: o papel sempre `profissional`; `resend`/`revoke` de convite de coordenação →
  404; o vínculo na hora (`active: false` → 403; auth fora → 502); instituição pausada → 409.
- `assignProfessional`: o convite aceito; o convite de outra instituição → 400; inscrição encerrada →
  409; o plano aberto continua.
- `endEnrollment`: o vínculo do auth encerrado ANTES; 5xx → 502 e nada muda; `ended_by =
  'instituicao'`; a autorização do mural zerada e a sincronização na clínica; repetir devolve igual; a
  cortesia daquela inscrição não renova (pela régua do Lote 16).
- `childPlans`: só a sessão de perfil; só os vínculos de clínica e projeto; só o plano `ativa` do próprio
  perfil; o cache de 60 s (a segunda leitura não chama o members); members fora → `progressUnavailable`.
- `followUp`: de outra conta → 404; escola → 409; os nomes da coordenação; o plano e o andamento.
- Falhas de idade, posto e evidências viram dado ausente, nunca erro.
- `tests/integration/area-routes.test.ts` (Elysia por `app.handle`): o token interno; sessão de perfil,
  Kids, computador e suporte na escrita → 403; o envelope de cada erro; `private, no-store`; ⚠️ as
  chaves de cada vista listadas (nenhuma tem `accountId`, `planSource`, `leadId`, `authorizationText`,
  e-mail da família ou o objetivo na forma da coordenação).
- `tests/unit/gateway-client.test.ts`, bloco do Lote 19: o fio de `profileAges`, `journeyLevels` e dos
  campos novos das evidências, com a assinatura.

### 15.4 Bateria de isolamento (`tests/db/isolation.test.ts`, `INSTITUTIONS_TEST_DATABASE_URL`)

- As leituras da área (`children`, `child`, `professionals`, `counts`, `oldestActiveCode`) no papel de B
  não trazem nada de A.
- `setProfessional` e `endByInstitution` no papel de B, com o id da inscrição de A, não alcançam nada (0
  linhas).
- O convite aceito de A como `professionalRef` numa inscrição de B: recusado pelo serviço e,
  diretamente no papel de B, o convite de A nem aparece.
- `recentStaffEntry` só pelo papel da equipe; no papel do espaço, a leitura de `staff_entries` segue a
  permissão de hoje.
- O fluxo inteiro com o SQL de verdade: convidar pelo espaço, aceitar, escolher quem atende, ler a ficha
  (a parte do banco), tirar do espaço e conferir `ended_by`, a autorização do mural zerada e o pedido de
  sincronização.
- Prova por mutação: dar à consulta de `children` do profissional um `or true` no filtro (numa cópia,
  nunca na árvore) derruba o caso da 15.3; abrir a política das inscrições derruba os casos novos.

### 15.5 Borda

- `tests/unit/route-registry.test.ts`: as rotas novas do módulo e as colisões da seção 9.
- `tests/unit/institutions-config.test.ts`: as rotas, os moldes, os limites, os corpos e os prazos;
  `INSTITUTIONS_CONSUMER_ROUTE_IDS` com as duas novas; sem `INSTITUTIONS_URL`, nada novo.
- `tests/unit/kids-access-policy.test.ts`: o responsável alcança `GET /institutions/enrollments/<id>/follow-up`
  e não alcança `/institutions/space*` nem `/institutions/me/plans`; o aluno alcança `GET
  /institutions/me/plans` e não alcança `follow-up`, `/institutions/space*` nem o POST em `me/plans`.
- `tests/unit/role-lists.test.ts` passa.

### 15.6 Member-shell (B) e comunidade adulta

- `member-shell/tests/institution-space-reads.test.ts`: no Kids, nada vai à borda; 403 vira `forbidden`
  com a frase; 404 e 5xx; resposta torta vira `unavailable`; o `listSpaces` com o prazo.
- `member-shell/tests/institution-space-routes.test.ts`: cada rota da 3.6 (sessão de suporte 403, outra
  origem 403, id torto 404 sem ir à borda, corpo remontado, erros conhecidos com a frase, o resto
  `SERVICE_UNAVAILABLE`); a exportação com os cabeçalhos e o 409 sem plano.
- `community/tests/institution-area-nav.test.ts`: ⭐ **o aluno adulto não vê nada novo**: sem vínculo
  (e com vínculo só de escola), `shouldReadInstitutionSpaces` é falso e o menu é igual ao `NAV_ITEMS` de
  hoje; com vínculo de clínica, o item com o nome; com duas, "Área da instituição"; `safeReturnPath`
  aceita `/instituicao` e recusa `/instituicaoX`.
- `community/tests/institution-area-pages.test.tsx`: a E2 (números, tabelas, avisos, código, vagas, sem
  preço), Crianças (escolher quem atende, tirar do espaço), Profissionais (convidar, `emailSent: false`,
  reenviar, cancelar, tirar), Vagas (com e sem visita), o Início do profissional, a E4 com a ficha (os
  fatos, as habilidades, os vazios), a E3 (combinar, rascunho, rever, encerrar, os erros do serviço), a
  escolha da instituição, as faixas. ⚠️ Nos `waitFor`, comparar com `null` e afirmar o booleano
  (armadilha do happy-dom).
- `community/tests/institution-invitation.test.tsx` (acréscimos): o aceite de clínica com "Abrir a área
  da instituição" e a renovação chamada; o de escola sem o botão; a frase "sendo preparado" nunca mais.
- `community/tests/copy-sem-ia.test.ts` passa com as telas novas.

### 15.7 Kids e o member-shell (C)

- `member-shell/tests/institution-follow-up-reads.test.ts`: `readEnrollmentFollowUp` (id torto sem ir à
  borda, 404, 409, guarda) e `readChildPlans` (só sessão de perfil, guarda, falha `null`); a guarda da
  inscrição com `endedBy`.
- `community-kids/tests/b10-follow-up.test.tsx`: a B10 de clínica e de projeto, com e sem profissional,
  com e sem o `follow-up`; o mural de sempre; encerrar; encerrada pela instituição; o `pronto` só com
  `?pronto=1`; a escola sem a B10.
- `community-kids/tests/parents-follow-up-card.test.tsx`: o cartão "Quem acompanha" e o bloco da aba
  Progresso (com plano, sem plano, sem andamento, falha).
- `community-kids/tests/child-plan-card.test.tsx`: o cartão no Início (estados, botão com o slug, sem o
  curso na lista sem botão, sessão da conta sem cartão, nenhuma palavra de preço ou compra).
- `community-kids/tests/inscricao-pronto.test.tsx` (ajuste): o "pronto" com `?pronto=1`.

### 15.8 Funil e Admin

- `funnel/tests/unit/entrar-page.test.ts`: os textos da 12.1, os links pelas URLs do ambiente (sem barra
  dupla), a ajuda, o "Entrar" do rodapé; as guardas de cópia do funil (`copy-vocabulario`) passam.
- `admin/tests/institution-entries.test.tsx`: o link depois de registrar, só em clínica e projeto e com
  `COMMUNITY_URL`; a escola sem link. ⚠️ Os doubles do `forwardUpstream` seguem o real (lote 12).

### 15.9 Na staging (fechamento do lote)

- Na clínica de teste em uso: a coordenadora entra pelo `/entrar` → área da instituição, vê a E2, convida
  uma profissional, que aceita e vê a área sem sair e entrar.
- A coordenação escolhe quem atende duas crianças, uma para cada profissional; cada profissional vê só a
  sua. Uma profissional combina o plano de A Chave do Farol; a criança faz a aula 1 no Kids e o cartão
  aparece no Início dela; a ficha mostra o fato e a exportação baixa o arquivo.
- Os pais veem a B10, o cartão "Quem acompanha" e o plano na aba Progresso.
- "Tirar do espaço": a profissional deixa de ver na hora; a família vê a frase da instituição.
- Uma conta adulta sem vínculo: o menu igual ao de antes.
- A visita da equipe pelo Admin, e a recusa depois de 2 horas.
- Uma segunda instituição não alcança nada da primeira.

O que não der vira ressalva.

---

## 16. Regras adotadas (entram em `REGRAS-DE-NEGOCIO.md`, seção 17, e no controle)

90. **No Lote 19, a área das instituições é das clínicas e dos projetos parceiros** (coordenação e
    profissional). Quem tem vínculo só de escola não vê nada novo: as telas da escola são dos Lotes 24,
    25 e 27, e mostrar um Início vazio seria a tela que só promete. A D6 e o aceite do convite falam só
    do que existe.
91. **O aluno adulto sem vínculo de clínica ou projeto não vê nada novo**: o menu, o Início e as rotas
    ficam iguais, e o app nem consulta o serviço. Com vínculo, o menu do aluno ganha um item com o nome
    da instituição (`Plataforma.txt:176`).
92. **A área tem moldura própria em `/instituicao`**, separada da área do aluno. A URL escolhe a
    instituição e o vínculo autoriza. Com mais de uma, a pessoa escolhe depois de entrar e troca pelo
    menu; com uma, entra direto (`Modelo.txt:204`).
93. **O menu da área mostra só o que funciona no lote** (a tabela 1.1). Com coordenação e profissional na
    mesma instituição (só possível com dois e-mails, regra 79), vale a coordenação.
94. **As rotas novas da área conferem também o convite aceito no banco da instituição**: tirar alguém da
    equipe vale na hora, sem esperar a renovação do token. As escritas continuam conferindo o vínculo no
    auth.
95. **A coordenação convida, reenvia, cancela e tira profissionais pelo espaço**, só no papel de
    profissional (`Clinica.txt:90`, "A coordenação convida os profissionais"). Outra coordenação continua
    pela equipe, no Admin.
96. **A coordenação escolhe ou troca quem atende cada criança**, entre os profissionais ativos. O "Ainda
    não sei" do Lote 14 passa a ter quem resolva. A família vê o nome na B10, e o plano aberto continua,
    agora com quem atende. **Decisão para a Helena** (a alternativa é só escolher quando está em branco).
97. **Tirar do espaço é a alta pela instituição**: só a coordenação, só a inscrição confirmada. O vínculo
    do aluno é encerrado no auth antes; a inscrição fica `encerrada` com `ended_by = 'instituicao'`; a
    criança sai do mural da clínica; a cortesia deixa de renovar (regra 51); nada muda no plano da
    família (a regra 31 continua, e continua a decisão pendente dela). Nenhum e-mail novo: a família vê
    na página da inscrição.
98. **As listas da área mostram só crianças com inscrição confirmada.** Quem sai some da área (regra
    80), sem histórico para a coordenação.
99. **A idade vem do auth na hora, só em anos (nunca a data); o posto vem do members, do posto ganho
    guardado.** Sem resposta, a tela fica sem o dado, sem erro.
100. **Fatos desta semana**: de segunda 00:00 de São Paulo até agora, só nas aulas do plano em
     andamento, uma frase por aula com o dia em que a criança começou. "Parou" = 30 minutos sem verificar
     depois de uma verificação que não cumpriu tudo; "voltou" = a verificação seguinte. Só fatos, sem
     leitura, adjetivo ou comparação (`Clinica.txt:110`, "se voltou depois de errar").
101. **Habilidades em foco neste mês**: mês civil de São Paulo, só nas aulas do plano; com habilidades em
     foco, só elas (mesmo com zero); sem, as três mais praticadas nessas aulas.
102. **O resumo da semana é um arquivo de texto** montado na hora com a mesma vista do profissional e a
     mesma autorização; não é guardado em lugar nenhum (`Clinica.txt:114`, "Baixa o resumo da semana").
103. **A coordenação vê a criança (nome curto e idade), quem atende, desde quando e se há plano em
     andamento.** Nunca o objetivo, o conjunto, os fatos, o posto nem pagamento. A idade aparece porque a
     E2 a mostra; a B10 diz à família que a coordenação "vê só que <nome> tem acompanhamento ali e com
     quem".
104. **O profissional vê só as crianças que atende e, de cada uma, a idade, o posto, a data da
     autorização, o plano e os fatos das aulas do plano.** Nunca a escola, o tempo de uso, as outras
     aulas, os pagamentos nem conversas (post-it da E4).
105. **O Início do profissional, que a proposta não desenhou, junta o que pede ação**: criança esperando
     o plano, plano em rascunho e revisão marcada que chegou. O menu da E4 tem Início, e a página não
     repete a lista.
106. **O cartão do plano combinado entra no Início da criança em casa no Lote 19** (o C5 e o miolo da E5),
     com a origem escrita ("Clínica Girassol · plano combinado com Camila L."). A saudação "Hoje você
     está na…", o crachá e o menu do aparelho da clínica ficam para o Lote 21. Muda a parte da regra 86
     (e a decisão (d) do Lote 18) que deixava o plano no Início para o Lote 25: a proposta põe a E5 neste
     lote, e a primeira clínica começa antes do Lote 25.
107. **Os pais veem o plano combinado na aba Progresso da página do filho e a B10 na página da
     inscrição**, e o Início dos pais ganha o cartão "Quem acompanha". Quem tem acesso: o profissional da
     criança e a coordenação, pelo nome curto.
108. **A B10 mora na página da inscrição confirmada de clínica e projeto**; os três passos do "pronto"
     (B4) aparecem só quando a família chega da inscrição (`?pronto=1`).
109. **A entrada da equipe com motivo mostra o espaço de verdade**: depois de registrar a entrada no
     Admin, a pessoa da equipe abre a área na comunidade com a própria conta, por 2 horas, como a
     coordenação, só para olhar e com faixa. A ficha e os fatos ficam de fora (a coordenação também não
     vê); a cortesia e o mural a equipe já vê no Admin. O "entrar como" continua sem vínculos (lote 10).
     **Decisão para a Helena.**
110. **A D6 mora no site, em `/entrar`, com o link "Entrar" no rodapé.** No Lote 19 o cartão do trabalho
     fala só das instituições parceiras; o texto da proposta, com escola, turmas, tarefas, recados e
     formação, volta quando a escola tiver área (24, 25 e 27).
111. **Depois de aceitar o convite, a sessão é renovada na hora**, para a área aparecer sem esperar a
     renovação de 15 minutos.
112. **"Copiar o link das famílias" copia a página pública do código no site** (`FUNNEL_URL/codigo/<CÓDIGO>`),
     do código ativo mais antigo. Sem a variável, a tela mostra só o código.
113. **O fim do acompanhamento quando o plano da família acaba fica para o Lote 29**, junto da cobertura
     do plano por criança: saber se a família ainda tem plano pede, no members, um espelho SQL do
     `activeFamilyPlan` (oferta, SKU, presente, vaga da escola) que o Lote 29 já vai construir. Até lá, a
     alta é "Tirar do espaço" ou "Encerrar o acompanhamento". **Decisão para a Helena** (a regra 15 pede
     que o profissional deixe de ver quando o plano termina; trazer para o 19 custa uma rota do members e
     uma etapa no ciclo diário).
114. **A B10 promete só o que existe**: sem "os recados que você trocar com…" (Lote 20), e "com os projetos
     delas" vira "o que <nome> fez nelas" até o visualizador de projetos (Lote 22).

---

## 17. Ressalvas e decisões para o controle

**Decisões para a Helena:**
- (a) Regra 113: o profissional continua vendo a criança cuja família deixou de pagar até o Lote 29
  (Fase 4). A alternativa é trazer a checagem diária para este lote.
- (b) Regra 96: a coordenação também TROCA quem atende (não só escolhe quando está em branco).
- (c) Regra 106: o cartão do plano no Início da criança em casa entra agora (muda a decisão (d) do Lote
  18).
- (d) Regra 109: a visita da equipe por 2 horas, com a própria conta, vendo o que a coordenação vê.
- (e) Regra 110: a D6 do Lote 19 fala só das instituições parceiras.
- (f) Regra 97: tirar do espaço não mexe no plano da família, e a mensal pelo código continua renovando
  pela regra 31, ainda pendente dela desde o Lote 15.
- (g) Regra 103: a coordenação vê a idade da criança, como a E2 desenha.
- (h) Risco 14: a página `/entrar` vai à produção na próxima promoção, com o cartão da instituição levando
  à página que explica a área.

**Ressalvas:**
- Telas e itens de outros lotes: Aparelhos e o crachá (21); Formação, Minha formação, a coluna da
  formação, "Atende quando concluir" e "Ver o projeto" (22); "Completar a página" e a página da clínica no
  site (23); a área da escola, o menu curto e a D6 com escola (24, 25, 27); Famílias, "Escrever para a
  família", "Conversa com a família", "Com quem eles conversam" e os recados na B10 (20); "Programa
  próprio" e "Contratar vagas" (29, 30); o cartão "Escola" e "O que a escola vê" (27); a tarefa da escola
  no Início e na página do filho (25); a moderação do mural pela instituição na tela (27).
- "O que você praticou… antes de pedir uma pista" da E5 fica de fora: a plataforma não registra o pedido
  de pista.
- O posto é o posto ganho guardado (`kids_journey_earned`); se a Jornada canônica estiver à frente dele
  por um instante, a ficha mostra o guardado.
- A linha do tempo guarda os 200 registros mais novos da semana.
- A lista da área vai até 200 crianças; a lista do profissional lê o andamento de até 10 conjuntos
  diferentes.
- O resumo é texto simples (`.txt`), não PDF.
- Nenhum e-mail novo (tirar do espaço, escolher quem atende).
- O fim do acompanhamento quando o plano acaba (29, regra 113).
- O texto da D6 com escola e o aceite do convite de escola com botão para a área (24, 25, 27).
- A bateria e os testes de banco do members num Postgres descartável; sem banco, fica a ressalva.
- O typecheck de core, institutions, members, auth, api-gateway, member-shell, community,
  community-kids, funnel e Admin fica com o CI.
- Telas não conferidas no navegador sem login e banco, se for o caso.

**Tarefas do Lote 19 no controle** (substituem as quatro de hoje):
- [ ] Core: a área (`institutions/area.ts`: quem tem área, menus, vistas, idades, postos, frases, fatos da
  semana, habilidades em foco, resumo, cartão da criança, B10) e os campos novos das evidências
  (`lesson-sets`)
- [ ] Members: `journey-levels` e a linha do tempo e as habilidades na rota das evidências, só leitura
- [ ] Auth: idades dos perfis por rota interna
- [ ] Instituições: identidade da área e da visita, convite aceito conferido no banco, as rotas do espaço
  (início, crianças, ficha, profissionais, convites, quem atende, tirar do espaço), o cartão da criança e
  o acompanhamento da família; sem migration
- [ ] Borda: as rotas novas no módulo, os dois consumidores novos e a política Kids
- [ ] Comunidade e member-shell: menu por vínculo, `/instituicao` com a escolha e a moldura, E2,
  Crianças, Profissionais, Vagas, Início do profissional, E4 com a ficha e a exportação, E3, Planos
  combinados, login com volta e o aceite com a renovação
- [ ] Kids: a B10, "Quem acompanha", o plano na aba Progresso e o cartão do plano no Início da criança
- [ ] Funil: `/entrar` (D6) e o link no rodapé
- [ ] Admin: a entrada da equipe abre o espaço
- [ ] Bateria de isolamento com os casos da área, em banco de verdade; o aluno adulto sem nada novo
  provado
- [ ] Para os Lotes 24, 25 e 27: voltar o texto da D6 com escola e o botão da área no aceite de escola

---

## Arquivos mais importantes para a implementação

- `packages/institutions/src/interfaces/http/auth.ts` (`staffLinkFor`, `institutionManager`,
  `assignmentActor`, `familyAccount`).
- `packages/institutions/src/infrastructure/persistence/drizzle/schema.ts` (`invitations`,
  `staff_entries`, `enrollments`) e `enrollment.repository.ts` (o `end` da família).
- `packages/institutions/src/application/institution-assignment.service.ts` e
  `institution-people.service.ts`.
- `packages/members/src/application/lesson-sets/lesson-evidence.service.ts`,
  `infrastructure/persistence/drizzle/lesson-evidence.repository.ts` e `learning.repository.ts`
  (`skillFacts`).
- `packages/core/src/institutions/assignments.ts` e `src/lesson-sets/index.ts`.
- `packages/api-gateway/src/infrastructure/config/institutions-routes.ts` e
  `src/application/auth/kids-access-policy.ts`.
- `packages/member-shell/src/index.ts`, `src/routes/institution-enrollment.ts` e
  `src/server/institution-enrollments.ts`.
- `packages/community/src/components/community/{nav.ts,community-nav.tsx}`, `src/app/(app)/layout.tsx`
  e `src/proxy.ts`.
- `packages/community-kids/src/app/pais/inscricao/[id]/inscricao-status-client.tsx` e
  `src/app/(app)/page.tsx`.

### Critical Files for Implementation

- C:\Users\tocha\projects\sistema-zero\packages\institutions\src\interfaces\http\auth.ts
- C:\Users\tocha\projects\sistema-zero\packages\institutions\src\infrastructure\persistence\drizzle\enrollment.repository.ts
- C:\Users\tocha\projects\sistema-zero\packages\members\src\infrastructure\persistence\drizzle\lesson-evidence.repository.ts
- C:\Users\tocha\projects\sistema-zero\packages\community\src\components\community\nav.ts
- C:\Users\tocha\projects\sistema-zero\packages\community-kids\src\app\pais\inscricao\[id]\inscricao-status-client.tsx

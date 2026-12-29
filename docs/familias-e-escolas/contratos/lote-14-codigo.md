# Lote 14: contrato da página do código e da inscrição (telas E1, B3 e B4; B1 fica para depois)

Contrato combinado entre o serviço `institutions`, o `auth`, a borda, o core, o funil, o member-shell e o app Kids. Tudo passa pelo gateway. Datas em ISO-8601. Erros no envelope `{ error: { code, message } }`. As linhas citadas são de 29/11/2026: confira no arquivo antes de editar.

Quem implementa: dois agentes em paralelo (seção 9). Nenhum dos dois faz commit: a sessão principal revisa, roda o `code-review`, atualiza o `CONTROLE.md` e as regras adotadas em `REGRAS-DE-NEGOCIO.md` (seção 11 deste contrato) e faz o commit do lote.

---

## 0. Antes de começar

1. **O seed do catálogo do Lote 13 precisa estar aplicado na staging** (tarefa aberta no controle). Sem as ofertas `plano-familia-codigo-mensal` e `plano-familia-codigo-6-meses`, nada deste lote funciona na staging. Os testes automatizados não dependem disso (fakes).
2. **Variáveis novas: nenhuma.** O funil já tem `KIDS_COMMUNITY_URL`, `FUNNEL_PUBLIC_URL` e o consumidor HMAC `funnel`. O `institutions` já tem `GATEWAY_URL` e `INSTITUTIONS_HMAC_SECRET`. O Kids chama a borda pelo `GATEWAY_URL` de sempre. Se alguma aparecer na implementação, ela entra em `.railway/variables.ts` e no painel antes do push.
3. **Migrations:** só no `institutions` (uma gerada e uma `--custom`). Nenhuma no `auth`, no funil, no members ou no catálogo.
4. **Produção:** o módulo das instituições não existe no gateway de produção. Lá, a página `/codigo` responde "não conseguimos conferir o código agora" e o plano pelo código não é vendido por caminho nenhum (falha fechada). A promoção para produção leva o serviço junto, quando a Helena decidir.

---

## 1. Escopo

O mesmo fluxo serve a três casos: clínica e projeto educativo (E1, `contractMode` `codigo`) e escola no contraturno (B3, escola com `codigo`). A B4 vira a tela de "pronto" desse fluxo. A B1 (o bilhete da grade) é do Lote 28.

| Tela | Entra agora | Vira ressalva (lote) |
|---|---|---|
| E1 | Cabeçalho da instituição; código conferido; quem atende a criança (lista de profissionais ativos, com "Ainda não sei"); a conta (entrar ou criar); a criança (escolher ou cadastrar, com nome e nascimento); autorização com texto e versão gravados; pagamento pelo mini checkout (mensal no cartão ou 6 meses no Pix, CPF); cartão do plano; "Já tem o plano da família?"; "Para onde vai o pagamento" | "trocar para o plano pelo código, em Conta" (15). O acompanhamento de verdade e o plano combinado (18 e 19). A instituição "pode tirar quem não é de lá" (19) |
| B3 | Mesmo fluxo sem a lista de profissionais; ano escolar pedido; o que a escola vê; pagamento; "Já paga os R$ 97?" | A turma "do 4º e do 5º ano, às terças, das 14h às 15h" e a "professora Lúcia" (24). A frase do Theo, que já tem as aulas pela turma do 6º ano (28 e 29). "A conversa com o Zappy fica desligada para ela" (26). "trocar em Conta, na tela Planos" (15) |
| B4 | Título de pronto; "Libere o acesso em casa" com "Autorizar um aparelho" (leva à aba Aparelhos da página do filho, que já existe); "Conheça a área dos pais"; "Comece o seu curso" (curso para pais incluído no plano); outro filho; o que a instituição vê; encerrar o acompanhamento | A frase do crachá (21). "Ver a lista completa" do que a instituição vê (19, B10; 27, B7). As tarefas da escola e os recados da instituição na frase da área dos pais (20 e 25) |
| B1 | Fora. Só não fechar o caminho: `/codigo` tem um campo só, o envio é por POST e a consulta do código devolve um tipo com `kind` (seção 2.5) | Lote 28 inteiro |

---

## 2. Fluxo ponta a ponta

### 2.1 Onde cada passo mora

| Passo | Onde | Por quê |
|---|---|---|
| Campo do código | Funil, `/codigo` (POST para `/api/codigo`, 303 para `/codigo/<CÓDIGO>`) | Endereço da especificação (`sistemazero.com.br/codigo`) |
| Página pública do código | Funil, `/codigo/[codigo]` | Página para os pais, sem sessão, com limite por IP. É o link que a clínica ou a escola espalha |
| Entrar ou criar a conta | **Kids**, `/codigo/[codigo]` (público, fora de `/pais`) | Os apps não compartilham sessão. O pagamento (mini checkout do member-shell) e a criação da criança exigem a sessão de responsável **do Kids** (`session.kids.kind === 'parent'`, `routes/commerce.ts:78-101`). O funil não grava cookie no domínio do Kids. Quem já tem conta usa o login de responsável de hoje com `next`; quem não tem cria ali (molde do Lote 11, `community/src/server/institution-invitation-bff.ts:143-196`) |
| Criança, profissional, autorização, pagamento | **Kids**, `/pais/codigo/[codigo]` (sessão de responsável) | Área dos pais: a criança nunca chega lá (regra 9) |
| Pronto (B4) e situação da inscrição | **Kids**, `/pais/inscricao/[id]` | Mesma sessão; serve também para voltar depois do Pix |

### 2.2 Caso (a): família nova

1. A família abre `https://<funil>/codigo/GIRASSOL-CRIAR`. O SSR consulta o código (`POST /institutions/internal/codes/lookup`, HMAC `funnel`) e as duas ofertas do plano no catálogo (preços). Código `disponivel`: mostra a E1 ou a B3 e o botão "Continuar a inscrição", que leva a `${KIDS_COMMUNITY_URL}/codigo/GIRASSOL-CRIAR`.
2. No Kids, `/codigo/[codigo]` sem sessão: consulta o código (`POST /institutions/codes/lookup`, público, pelo `publicAuthPost`, que repassa o `x-forwarded-for`: `member-shell/src/server/gateway.ts:128-151`) e mostra "Sua conta": "Já tenho conta no Sistema Zero" (vai a `/login/responsavel?next=/pais/codigo/GIRASSOL-CRIAR`; o `parentLoginDestination` já respeita `next` em `/pais`) e o formulário "Criar minha conta" (nome completo, e-mail, celular, senha).
3. Criar: `POST /api/codigo/conta` (BFF do member-shell) confere o código (`disponivel`), chama `POST /auth/register` com `source: 'codigo-instituicao'` (`auth/src/interfaces/http/dtos.ts:22-30` aceita `source` livre até 40), depois `POST /auth/login` com `platform: 'kids'` (`gateway.loginRequest`, `gateway.ts:399-408`) e grava os cookies pelo mesmo `replaceLogin` do `authLogin` (`member-shell/src/routes/index.ts:377-403`; extrair para função compartilhada). Responde 201 `{ next: '/pais/codigo/GIRASSOL-CRIAR' }`. O registro sozinho não serve: o token dele não tem o contexto Kids de responsável.
4. Em `/pais/codigo/[codigo]`: a conta nova não tem perfil, então só aparece "Cadastrar outra criança" (nome e nascimento). Clínica: escolhe quem atende (ou "Ainda não sei"). Marca "Sou responsável por <nome>." e lê a autorização.
5. Botão "Inscrever <nome> e pagar": `POST /api/codigo/inscricoes` grava a inscrição em `aguardando_pagamento`, com o texto e a versão da autorização, e devolve o id. Em seguida abre o mini checkout com a origem `{ kind: 'institution-enrollment', enrollmentId }`.
6. Mini checkout: o BFF confere a inscrição, o funil confere de novo (seção 3), prepara a compra da oferta mensal (com a irmã de 6 meses no alternador), pede CPF e o que faltar, e cobra no Pix ou no cartão.
7. Pagamento confirmado (Pix pelo webhook ou pela consulta da tela; cartão na hora): o funil concede o acesso no members e, **antes** de marcar `membersGrantedAt`, confirma a inscrição no `institutions` (seção 5). O `institutions` cria o perfil da criança no auth (rota interna nova, dentro do teto, que agora é 2), grava o vínculo `aluno` e marca `confirmada`.
8. O mini checkout chega a `accessGranted: true` e o "Pronto" dele mostra "Ver os próximos passos", que leva a `/pais/inscricao/<id>` (B4).

**Por que a criança nova só é criada depois do pagamento:** a conta sem matrícula tem teto 0 de perfis (`members/.../get-profile-allowance.service.ts`, `baseAllowance`: `if (active.length === 0) return liveProfiles`), e o `POST /auth/profiles` recusa com 409. O nome e o nascimento ficam na inscrição e o serviço cria o perfil na confirmação. Isso também cobre o Pix pago com a aba fechada.

### 2.3 Caso (b): família com conta e sem plano

Igual ao (a) a partir do passo 2, pelo "Já tenho conta". No passo 4 aparecem os perfis ativos da conta (de um plano antigo, por exemplo) para escolher, e "Cadastrar outra criança" enquanto o teto previsto deixar (seção 8.5). Escolher um perfil grava `profileId` na hora; o dono é conferido no auth.

### 2.4 Caso (c): família com o plano da família ativo

Plano ativo = matrícula ativa, que não é presente, de uma oferta do grupo `FAMILY_PLAN_PRODUCT_SKUS` (`core/src/family-tier/index.ts:71-83`): a Comunidade de R$ 97 ou o plano pelo código, inclusive o comprado pelo código de outra instituição.

1. Em `/pais/codigo/[codigo]`, o servidor do Kids calcula o plano da conta (`activeFamilyPlan` do core, com `/members/commerce/access` e o SKU da oferta de cada matrícula) e troca o passo do pagamento pelo recado "Sua família já tem o plano da família…" e o botão "Inscrever <nome>".
2. O botão grava a inscrição (`POST /api/codigo/inscricoes`) e chama `POST /api/codigo/inscricoes/[id]/plano-existente`. O BFF repassa ao funil (`/funnel/internal/commerce/enroll-existing-plan`). O funil confere no servidor que o plano está ativo e confirma no `institutions` com `planSource: 'plano-existente'`.
3. Nada é cobrado. Quem paga R$ 97 continua nos R$ 97 (regras 1 e 4.1). O vínculo é gravado na hora e a tela vai à B4.

### 2.5 O caminho da B1 (Lote 28) fica aberto

- `/codigo` tem **um campo só** ("Código que você recebeu") e envia por **POST** a `/api/codigo`. O Lote 28 acrescenta o ramo do bilhete antes do ramo da instituição, e o código do bilhete (segredo de uso único) nunca vai à URL. `/codigo/[codigo]` é só para o código de instituição (link que se compartilha).
- A consulta devolve um tipo com discriminante `kind` (`InstitutionCodePublicView.kind = 'instituicao'`). O Lote 28 acrescenta `'bilhete'` sem quebrar ninguém; a página trata `kind` desconhecido como "não encontramos".

---

## 3. O plano pelo código só é vendido com código válido de instituição em uso

"Vendável" = inscrição `aguardando_pagamento` da conta + instituição `em_uso` + `contractModes` com `codigo` + código `active` (`institutionSellsCodePlan` no core, molde de `institutionReceivesPeople`, `core/src/institutions/index.ts:344-346`).

**Plano pelo código** = `offer.product.sku === CODE_PLAN_PRODUCT_SKU` ou `isCodePlanOfferSlug(offer.slug)` (`core/src/family-tier/index.ts:32-35,124-127`). Função nova `isCodePlanOffer(offer)` no core.

### 3.1 Member-shell (decide a elegibilidade)

`routes/commerce.ts`:
- `originConfig` (`:114-188`) ganha o caso `institution-enrollment`. Só no público `kids` (no adulto devolve `null` → 404). Lê `GET /institutions/enrollments/:id` com o JWT do responsável. 404, ou `payable: false`, devolve `null` (404 "Esta oferta não está disponível neste local."). Senão devolve `{ config: { kind: 'purchase', offerRef: CODE_PLAN_DEFAULT_OFFER_SLUG }, expectedOfferId: null, enrollment }`. O `offerRef` do corpo continua trocando só para a irmã do alternador (`siblingOffers`, `:57-63`).
- `placeFor` (`:72-77`): origem `institution-enrollment` → `'pais-codigo'` (entra em `COMMERCE_PLACES.kids`, `:51-54`, como `codigo: 'pais-codigo'`).
- Elegibilidade (`:458-471`): com a origem `institution-enrollment`, a decisão `manage` (o outro plano do grupo, ou a assinatura em andamento do mesmo produto) e o 409 `FAMILY_PLAN_ACTIVE` do funil viram `{ mode: 'manage', message: FAMILY_PLAN_ACTIVE_MESSAGE, manageUrl: '/pais/codigo/<código>', manageLabel: 'Inscrever sem pagar' }`. O `CommercePanel` passa a usar `view.manageLabel ?? 'Ver meus acessos e compras'` (`commerce-panel.tsx:369-376`).
- ⚠️ O último ramo do `originConfig` assume `origin.offerRef` (promoção): com a origem nova, o TS reprova se o caso não for tratado. O typecheck fica com o CI, então confira à mão.

### 3.2 Funil (cobra e é quem recusa de verdade)

`server/member-commerce.ts`, logo depois de ler a oferta (`:175-181`) e antes do `quote`, dos termos e do `prepare`, nas ações `inspect`, `pay` (sem `resume`), `restart` e `quote`:

1. Plano pelo código com origem que não é `institution-enrollment` → 403 `CODE_PLAN_REQUIRES_INSTITUTION`. Fecha as origens `community`, `promotion` (alguém pôr `memberPromotion` na oferta), `offer` (alguém marcar `pageSellable`) e `lesson` (bloco de compra numa aula).
2. Origem `institution-enrollment` com oferta que não é do plano pelo código → 403 `ORIGIN_OFFER_MISMATCH`.
3. Origem `institution-enrollment`: `POST /institutions/internal/enrollments/check` `{ enrollmentId, accountId }`. 404 → 404 `NOT_FOUND`. `payable: false` → 409 `INSTITUTION_CODE_UNAVAILABLE`. Falha de rede, 5xx ou rota ausente → 503 `INSTITUTIONS_UNAVAILABLE` (nada é cobrado).
4. Origem `institution-enrollment`: o plano da conta pelo `activeFamilyPlan` (reaproveitando `resolveAccessOfferSkus`, `member-commerce-plan-group.ts:63-97`, que passa a devolver também os itens; prazo total de 3 s). `active` → 409 `FAMILY_PLAN_ACTIVE`; `unknown` → 503 `CATALOG_UNAVAILABLE`.

Tudo isso roda **antes** da trava (`chargeMemberCheckout` abre advisory lock e transação: `member-commerce-charge.ts:34-45`). Nenhuma chamada HTTP dentro da trava. O `pay` com `resume` (cobrança já despachada) e o `status` não passam pelos passos 1 a 4: o dinheiro já está em curso.

`server/member-commerce-origin.ts:3-9`: ⚠️ o `commerceOriginKey` cai em `'community'` para tipo desconhecido. Acrescente `institution-enrollment` → `institution-enrollment:<enrollmentId>` antes do fallback. Sem isso, a compra do código recuperaria a da Comunidade. O `store.recover` (`member-commerce-store.ts:257-279`) já casa pela chave e pelo JSON da origem; não precisa de ramo novo.

**Defesa em profundidade no checkout público:** `server/page-offer.ts` (`isPageOffer`, `:140-150`, e `resolvePageOffer`) recusa slug do plano pelo código. Hoje o produto não tem página no registry, então nada chega lá; a guarda impede que uma marcação no Admin abra a venda.

**Termos:** as ofertas do Lote 13 não têm `checkoutTerms` (`catalog/scripts/catalog-seed-definitions.ts:771-822`) e nenhum funil do registry tem o SKU `plano-familia-codigo`, então o `termsForOffer` de hoje (`pages/api/internal/commerce/[action].ts:28-37`) devolveria `TERMS_UNAVAILABLE`. Acrescente: SKU `plano-familia-codigo` → `{ url: ${FUNNEL_PUBLIC_URL}/termos/plano-pelo-codigo, version: CODE_PLAN_TERMS_VERSION }` (constante do funil, `'plano-codigo-2026-12-01'`). Página nova `src/pages/termos/plano-pelo-codigo.astro` com `src/content/termos-plano-codigo.ts`: o molde é o termo da Comunidade Kids, adaptado (7 dias, cancelamento a qualquer momento no cartão, 6 meses no Pix sem devolução depois dos 7 dias, preço do código enquanto durar o vínculo, até 2 crianças). Texto para a Helena conferir. O termo não fica em `/codigo/termos` porque `TERMOS` seria um código de instituição válido.

---

## 4. Instituições

### 4.1 Tabelas novas (schema `institutions`)

`db:generate` para as tabelas (migration `0003_*`) e, em seguida, `db:generate --custom` para o RLS (`0004_enrollments_rls.sql`). Confira no `_journal.json` que os dois `when` são maiores que `1795915984057` (o da `0002`). Vocabulário em texto com CHECK, gerado das listas do core.

**`enrollments`** (a inscrição; a instituição lê esta tabela):

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid pk | `defaultRandom` |
| `institution_id` | uuid not null | FK `institutions` em cascata |
| `code_id` | uuid not null | FK `institution_codes` em cascata (o código que a família usou) |
| `account_id` | uuid not null | a conta do responsável |
| `profile_id` | uuid null | o perfil da criança (na hora, se escolhido; na confirmação, se cadastrado agora) |
| `child_name` | varchar(80) not null | retrato: o nome do perfil escolhido ou o digitado |
| `child_birth_date` | date null | só da criança nova ainda sem perfil; apagado na confirmação |
| `child_ref` | varchar(80) not null | `profile:<uuid>` ou `novo:<sha256 hex de lower(NFC(nome))+'|'+nascimento>`; vira `profile:<uuid>` na confirmação |
| `grade` | text null | CHECK em `INSTITUTION_GRADES`; obrigatório só na escola (regra no serviço) |
| `professional_user_id` | uuid null | a conta da pessoa escolhida (clínica e parceira) |
| `professional_name` | varchar(80) null | retrato do nome curto mostrado na autorização |
| `status` | text not null default `'aguardando_pagamento'` | CHECK em `INSTITUTION_ENROLLMENT_STATUSES` |
| `authorization_version` | varchar(64) not null | |
| `authorization_text` | text not null | CHECK `char_length <= 2000`; o texto que a pessoa leu, montado no servidor |
| `authorized_at` | timestamptz not null | |
| `auth_link_id` | uuid null | o vínculo no auth (`institution_links.id`) |
| `confirmed_at` | timestamptz null | |
| `ended_at` | timestamptz null | |
| `ended_by` | text null | CHECK em `('familia','instituicao','equipe')`; neste lote só `familia` |
| `created_at`, `updated_at` | timestamptz not null default now() | |

CHECKs de regra:
- `enrollments_confirmed_check`: `status <> 'confirmada' or (profile_id is not null and auth_link_id is not null and confirmed_at is not null)`.
- `enrollments_waiting_child_check`: `status <> 'aguardando_crianca' or confirmed_at is not null`.
- `enrollments_ended_check`: `(status in ('cancelada','encerrada')) = (ended_at is not null)`.
- `enrollments_birth_check`: `child_birth_date is null or (status = 'aguardando_pagamento' and profile_id is null)`.

Índices: `enrollments_institution_idx (institution_id, created_at)`, `enrollments_account_idx (account_id, created_at)` e o único parcial `enrollments_open_child_uq (institution_id, account_id, child_ref) where status in ('aguardando_pagamento','aguardando_crianca','confirmada')`.

**`enrollment_plans`** (de onde veio o plano; **a instituição não lê esta tabela**):

| Coluna | Tipo | Regra |
|---|---|---|
| `enrollment_id` | uuid pk | FK `enrollments` em cascata |
| `institution_id` | uuid not null | FK `institutions` em cascata |
| `account_id` | uuid not null | |
| `plan_source` | text not null | CHECK em `('pagamento','plano-existente')` |
| `plan_sku` | text not null | CHECK em `FAMILY_PLAN_PRODUCT_SKUS` |
| `offer_slug` | varchar(140) null | |
| `lead_id` | uuid null | a compra no funil; CHECK `plan_source <> 'pagamento' or lead_id is not null` |
| `confirmed_at` | timestamptz not null default now() | |

Índices: `enrollment_plans_institution_idx (institution_id, plan_source)` e o único parcial `enrollment_plans_lead_payment_uq (lead_id) where plan_source = 'pagamento'` (um pagamento conta para uma instituição só).

**RLS (migration `--custom`, molde da `0001_tenant_isolation.sql:59-109`):** `ENABLE` e `FORCE ROW LEVEL SECURITY` nas duas, as duas políticas em cada uma (`*_tenant_isolation` com `institution_id = nullif(current_setting('app.institution_id', true), '')::uuid` em USING e WITH CHECK, e `*_staff_all`). Permissões do espaço: `GRANT SELECT, INSERT, UPDATE ON enrollments TO institutions_tenant`. **Nenhum GRANT do espaço em `enrollment_plans`** (a política existe por defesa em profundidade, mas sem permissão o espaço recebe "permission denied"). A equipe já ganha as duas pelo `ALTER DEFAULT PRIVILEGES` (`0001:41-42`).

### 4.2 As portas do banco

| Porta | Uso | Ajudante |
|---|---|---|
| Espaço da instituição | gravar a inscrição criada pela família (a política garante que ela cai na instituição do código); ler a lista de profissionais | `withInstitution` (`tenant.ts:29-40`) |
| Família | ler as inscrições da PRÓPRIA conta (por id, ou a lista) | `withStaff`, sempre com `account_id = <conta>` na consulta. É filtro de autorização, não de isolamento. ⚠️ Registrar no CLAUDE.md do serviço: sem o filtro, vaza |
| Sistema (S2S do funil) | conferir e confirmar (grava `enrollments` e `enrollment_plans` na mesma transação) | `withStaff`, por id; molde da busca do convite pelo token (`institution.repository.ts:400-424`) |

Nenhuma chamada HTTP dentro de transação. Repositório novo `infrastructure/persistence/drizzle/enrollment.repository.ts`.

### 4.3 Estados e transições

```
aguardando_pagamento ──confirm(pagamento | plano-existente)──► confirmada
aguardando_pagamento ──confirm, sem como criar a criança──────► aguardando_crianca
aguardando_crianca ───a família escolhe um perfil (child)─────► confirmada
aguardando_pagamento ──a família cancela (end)────────────────► cancelada
confirmada | aguardando_crianca ──a família encerra (end)─────► encerrada (vínculo encerrado antes)
```

- `aguardando_pagamento`: a família autorizou e ainda não tem plano. Não vence sozinha e nunca aparece para a instituição.
- `aguardando_crianca`: o plano foi confirmado, mas o perfil não pôde ser criado (teto do plano, dado recusado pelo auth, perfil arquivado). A família escolhe uma criança da conta.
- `confirmada`: perfil, vínculo e plano gravados.
- `cancelada` e `encerrada`: finais.

**O que a instituição vê (lotes 16 e 19):** só `confirmada` e `encerrada`, e a contagem. `aguardando_pagamento` e `cancelada` contariam quem ainda não pagou: ficam fora das rotas do espaço. Registrar no CLAUDE.md.

### 4.4 Rotas do serviço

Todas exigem o `x-internal-token` (`assertInternalCaller`, `interfaces/http/auth.ts:93-101`) e respondem `private, no-store`. Arquivo novo `interfaces/http/enrollment.routes.ts`, no molde de `invitation.routes.ts:15-34`.

**Públicas (a consulta do código):**
- `POST /institutions/codes/lookup` `{ code }` → 200 `{ code: InstitutionCodePublicView }`. Código desconhecido, desativado ou de formato impossível (nem consulta o banco) → 404 `INSTITUTION_CODE_NOT_FOUND`. Nunca devolve ids nem pessoas.
- `POST /institutions/internal/codes/lookup` `{ code }`: o mesmo serviço, para o SSR do funil (HMAC `funnel`; o serviço confere `x-consumer-id === 'funnel'`, como o members faz em `/internal/commerce/access`).

**Da família** (JWT de conta ativa; ajudante novo `familyAccount(headers, { write })` no molde de `inviteeAccount`, `auth.ts:57-87`: exige `x-auth-user-id` e `-status`; recusa sessão de perfil (`x-auth-account-id`), aluno do Kids (`x-auth-kids-context: student`) e computador do Marketing; com `write`, recusa também a sessão de suporte (`x-auth-impersonator-id`). O responsável do Kids (`parent`) e a conta adulta passam):

| Rota | Corpo ou query | Resposta |
|---|---|---|
| `GET /institutions/enrollments/options?code=` | | 200 `InstitutionEnrollmentOptionsView` (com o código em qualquer estado; profissionais só quando `disponivel`); 404 `INSTITUTION_CODE_NOT_FOUND` |
| `POST /institutions/enrollments` | `CreateInstitutionEnrollmentInput` | 201 criada, ou 200 pendente atualizada: `{ enrollment }` |
| `GET /institutions/enrollments` | | 200 `{ enrollments: InstitutionEnrollmentView[] }` da conta, mais novas primeiro, até 50 |
| `GET /institutions/enrollments/:id` | | 200 `{ enrollment }`; de outra conta → 404 `ENROLLMENT_NOT_FOUND` |
| `POST /institutions/enrollments/:id/child` | `{ profileId }` | 200 `{ enrollment }` (só em `aguardando_crianca`) |
| `POST /institutions/enrollments/:id/end` | `{}` | 200 `{ enrollment }` (pendente → `cancelada`; confirmada ou esperando a criança → `encerrada`). Repetir é idempotente |

**Criar a inscrição (`POST /institutions/enrollments`), na ordem:**
1. Normaliza o código (`normalizeInstitutionCode`, `core/src/institutions/index.ts:99-108`) e lê o código e a instituição (`withStaff`). Inexistente ou desativado → 404 `INSTITUTION_CODE_NOT_FOUND`. Estado diferente de `disponivel` → 409 `INSTITUTION_CODE_UNAVAILABLE`, com a frase do estado.
2. `authorizationVersion !== ENROLLMENT_AUTHORIZATION_VERSION` → 409 `AUTHORIZATION_CHANGED`. `responsible !== true` → 400 `ENROLLMENT_INVALID`.
3. Escola: `grade` obrigatório e válido. Outros tipos: `grade` ausente. Senão 400.
4. `professionalRef`, só na clínica e na parceira: id de convite `accepted` com papel `profissional` desta instituição (lido no espaço dela). Grava `professional_user_id = accepted_user_id` e `professional_name = shortPersonName(accepted_name)`. `null` = "Ainda não sei". Na escola o campo é recusado.
5. Criança existente: `POST /auth/internal/profiles/ownership` `{ accountId, profileId }` (rota que já existe no auth, `internal.routes.ts:76-94`, e entra na borda neste lote). `valid: false` → 400 `ENROLLMENT_INVALID` "Escolha uma das crianças da sua conta."; o nome vem da resposta, nunca do navegador; 5xx → 502 `UPSTREAM_ERROR`. Criança nova: `normalizeChildName` e `childBirthDateIssue` (core) → 400 com a frase.
6. Já existe inscrição aberta com a mesma `child_ref` nesta instituição: `confirmada` ou `aguardando_crianca` → 409 `CHILD_ALREADY_ENROLLED`; `aguardando_pagamento` → atualiza profissional, ano escolar e autorização (texto, versão e data novos) e responde 200.
7. Senão grava pelo espaço da instituição. Violação do único parcial (duas abas) → relê e segue o passo 6.
8. O texto da autorização é montado **no servidor** por `enrollmentAuthorization` do core, com os nomes que o servidor conhece (instituição do banco, profissional do convite, criança do auth ou do corpo normalizado).

**Do funil** (HMAC `funnel`; o serviço confere `x-consumer-id === 'funnel'`):

- `POST /institutions/internal/enrollments/check` `{ enrollmentId, accountId }` → 200 `InstitutionEnrollmentCheckView`. Inexistente ou de outra conta → 404 `ENROLLMENT_NOT_FOUND`.
- `POST /institutions/internal/enrollments/confirm` `ConfirmInstitutionEnrollmentInput` → 200 `InstitutionEnrollmentConfirmView`; 409 `INSTITUTION_CODE_UNAVAILABLE` (só com `plano-existente`); 502 `UPSTREAM_ERROR` (auth fora: o funil repete); 400 `VALIDATION_ERROR`.

**Confirmar (idempotente; nenhuma chamada HTTP dentro de transação), na ordem:**
1. Lê a inscrição (`withStaff`). Inexistente, de outra conta, `cancelada` ou `encerrada` → `outcome: 'ignorada'` (log `institutions.enrollment.confirm_ignored`, sem PII). `confirmada` → `ja_confirmada` (garante a linha do plano: insert com `on conflict do nothing`). `aguardando_crianca` → devolve como está.
2. `plano-existente`: exige `payable` (sem dinheiro envolvido, a instituição precisa estar vendendo). Com `pagamento`, a confirmação não olha a situação da instituição: o dinheiro já entrou.
3. Sem `profile_id`: `POST /auth/internal/profiles` `{ requestId: enrollment.id, accountId, name: child_name, birthDate: child_birth_date }`. 201 → id. 409 `PROFILE_LIMIT_REACHED`, 400, 403 ou 404 → passo 5b. 5xx ou tempo esgotado → 502.
4. `POST /auth/internal/institution-links` `{ subjectId: profileId, subjectKind: 'profile', institutionId, institutionKind, role: 'aluno', status: 'active', grade? }` (só a escola manda `grade`). Sucesso → `savedLinkFrom` (`domain/invitation.ts:123-130`). 404 `PROFILE_NOT_FOUND` ou 400 → 5b. 5xx → 502.
5a. Transação: `update enrollments set status='confirmada', profile_id, auth_link_id, confirmed_at=now(), child_birth_date=null, child_ref='profile:<id>' where id=? and status in ('aguardando_pagamento','aguardando_crianca')`, mais o insert em `enrollment_plans`. Com `pagamento`: se o lead já tem uma linha `pagamento` (o único parcial), grava `plano-existente`; e uma linha `plano-existente` desta inscrição vira `pagamento` (`on conflict (enrollment_id) do update ... where plan_source = 'plano-existente'`). Update com 0 linhas: relê. Ficou `confirmada` → `ja_confirmada`. Foi cancelada no meio → encerra o vínculo SÓ se este pedido o criou (`created: true`, como o aceite do Lote 11), com `orphan_link` no log se o encerrar falhar, e `ignorada`.
5b. Transação: `status='aguardando_crianca'`, `confirmed_at=now()`, `child_birth_date=null`, mais a linha do plano.

**Escolher a criança (`child`):** só em `aguardando_crianca`, senão 409 `ENROLLMENT_UNAVAILABLE`. Confere o dono (`ownership`) e grava o vínculo (passo 4). Transação: `confirmada`. Outra inscrição aberta da mesma criança nesta instituição → 409 `CHILD_ALREADY_ENROLLED`.

**Encerrar ou cancelar (`end`):** pendente → `cancelada`, `ended_by='familia'`. Confirmada ou esperando a criança: encerra o vínculo no auth ANTES (404 do auth = já não existe, segue; 5xx → 502 e nada muda), depois `encerrada`. **O plano não muda** (regra 4.1). ⚠️ No Lote 28 o vínculo `aluno` pode ser dividido com a grade (mesmo sujeito, instituição e papel): lá, encerrar só encerra o vínculo quando nada mais o usa, no molde de `otherAcceptedWithLink` do Lote 11.

**Cliente da borda** (`gateway.client.ts`; a interface no domínio, molde de `InstitutionsGateway`, `domain/invitation.ts:98-110`): acrescentar `profileOwnership`, `createChildProfile`, `saveStudentLink` (molde de `saveStaffLink`, `:81-90`, com sujeito `profile`, papel `aluno` e `grade` opcional) e reaproveitar `endLink`. Rede e tempo viram 502/504, nunca exceção. `S2S_TIMEOUT_MS` continua 5 s.

**Erros novos** (`server.ts`, no molde de `invitationEnvelope`, `:44-59`): 404 `INSTITUTION_CODE_NOT_FOUND`, 409 `INSTITUTION_CODE_UNAVAILABLE`, 400 `ENROLLMENT_INVALID`, 409 `AUTHORIZATION_CHANGED`, 404 `ENROLLMENT_NOT_FOUND`, 409 `CHILD_ALREADY_ENROLLED`, 409 `ENROLLMENT_UNAVAILABLE`. Reaproveitados: 502 `UPSTREAM_ERROR`, 403 `FORBIDDEN`, 401 `UNAUTHORIZED`, 400 `VALIDATION_ERROR`.

### 4.5 Profissionais: o que aparece e para quem

- **A página pública (funil e Kids sem login) não mostra pessoas.** Só nome e tipo da instituição.
- `GET /institutions/enrollments/options` (responsável logado, com o código `disponivel`) devolve `professionals: { ref, shortName }[]`: convites `accepted` com papel `profissional`, sem repetir a mesma conta, em ordem de nome. `ref` = id do convite aceito. `shortName` = primeiro nome e a inicial do último (`Camila Souza Lima` → `Camila L.`; uma palavra só fica inteira). Convite sem `accepted_name` fica de fora. Lista vazia esconde o campo, e a autorização fala da equipe.

### 4.6 Como o Lote 16 conta as famílias pagantes sem a instituição ver quem paga o quê

- Família pagante pelo código de X = conta distinta com linha em `enrollment_plans`, `plan_source = 'pagamento'`, `institution_id = X`, e o plano ainda ativo (o Lote 16 confere pelo `lead_id` ou pela conta, no funil ou no members).
- A contagem roda no papel da equipe e sai para a instituição **só como número**. O espaço da instituição não tem permissão na tabela (o banco recusa), e `InstitutionEnrollmentView` não traz nada do plano.
- O único parcial por `lead_id` garante que um pagamento conta para uma instituição só ("a família conta para a instituição por cujo código entrou"): a inscrição confirmada primeiro por aquele lead fica com `pagamento`, as outras do mesmo checkout ficam com `plano-existente`.

---

## 5. O vínculo da criança

- **Quando:** na confirmação. Depois do pagamento (`planSource: 'pagamento'`) ou na hora, no caso (c) (`'plano-existente'`). Nunca antes: inscrição sem plano não vincula.
- **Quem chama quem:**
  - Pagamento: funil (pós-pagamento) → gateway (HMAC `funnel`) → `institutions` `confirm` → gateway (HMAC `institutions`) → auth (`POST /auth/internal/profiles`, se precisar, e `POST /auth/internal/institution-links`).
  - Caso (c): member-shell → gateway (HMAC `member-shell`) → funil `enroll-existing-plan` → o mesmo caminho.
- **Gancho no funil:** `server/members-grant.ts` ganha `GrantMembersDeps.afterGrant?: (lead) => Promise<void>`, chamado depois do 200/201 do grant e **antes** de `setMembersGranted` (`:99-104`). Erro dentro dele vira `GrantRetryError(502)`: `membersGrantedAt` não é gravado e a repetição acontece pela reentrega do webhook (`webhook.ts` responde 502 no `GrantRetryError`) e por qualquer consulta da tela (`pixStatus` → `runPostPayment`, `checkout.ts:872-897`; `stateOf` no `recover` e no `status`). O grant do members é idempotente (`deliveryId grant:<paymentId>`), então repetir não concede nem cobra de novo.
- **`afterGrant` = `makeConfirmInstitutionEnrollments`** (arquivo novo `server/institution-enrollment.ts`):
  1. Acha o checkout da conta pelo `lead_id` (`member_checkouts.lead_id`; função nova no store, `institutionEnrollmentIdsForLead`) e tira das `origin_keys` as chaves `institution-enrollment:<uuid>`. Nenhuma → nada a fazer (as outras compras seguem iguais: uma consulta a mais por concessão).
  2. Só segue se a oferta comprada (`parsePurchasedOfferSnapshot` ou `lead.offerRef`) for do plano pelo código.
  3. Confirma cada uma com `{ planSource: 'pagamento', planSku: CODE_PLAN_PRODUCT_SKU, offerSlug, leadId: lead.id, accountId: lead.buyerUserId }`. `confirmada`, `ja_confirmada`, `aguardando_crianca` e `ignorada` são sucesso. Qualquer outra resposta faz lançar.
  - Ligado no `pages/api/internal/commerce/[action].ts` (`:41-46`) e no `pages/api/webhooks/payments.ts` (`:14-21`), os dois caminhos por onde passa a compra da conta. As rotas do checkout público não mudam.
  - As origens vêm das `origin_keys`, não só do `leads.member_context.origin`, porque o `prepare` (`member-commerce-store.ts:176-247`) junta as origens no MESMO checkout (uma por conta e oferta): duas inscrições esperando o mesmo Pix são confirmadas pelo mesmo pagamento ("um plano só cobre os dois lugares"). Uma chave de inscrição já confirmada, que ficou de um checkout renovado, volta `ja_confirmada`.
- **O pagamento confirmou e a gravação falhou:** o acesso do plano já está no members (a família usa), `accessGranted` fica `false` e o mini checkout segue em "processando". Cada consulta e cada reentrega repetem o grant e a confirmação, sem cobrança nova. Abrir `/pais/inscricao/<id>` em `aguardando_pagamento` reabre o mini checkout, cujo `recover` dispara a consulta. Pedido de confirmação parado no meio deixa no máximo um perfil criado (`requestId` = id da inscrição, então a próxima tentativa reaproveita o mesmo) e um vínculo idempotente.
- **Pix que expira:** a inscrição não muda (`aguardando_pagamento`). O mini checkout mostra "EXPIRED" e oferece gerar outro (`restart`, que passa de novo pelas checagens da seção 3). Sem pagamento, a inscrição fica parada: não vence nem aparece para a instituição.
- **A criança vê o vínculo:** entra no token dela na renovação seguinte (até 15 min), como `{ i, k, r: 'aluno', g? }`. Sem e-mail e sem nome (Lote 10).
- **Fim do plano:** o vínculo não termina sozinho quando o plano acaba (ressalva para os lotes 15 e 16).

---

## 6. Borda

Tudo no módulo opcional `api-gateway/src/infrastructure/config/institutions-routes.ts`: sem `INSTITUTIONS_URL`, nenhuma rota nem consumidor novo (o `institutions-config.test.ts` confere). O `gateway.config.ts` não muda. A ação nova do funil passa pela rota `member-commerce` de sempre (`/funnel/internal/commerce/:action`, `gateway.config.ts:839-859`).

| id | Método e caminho | Auth | Consumidores | Limite | Corpo | Outros |
|---|---|---|---|---|---|---|
| `institutions-code-lookup` | POST `/institutions/codes/lookup` | `public` | | 20/min por IP | 4 KB | token interno (molde de `institutions-invitation-lookup`, `:150-159`) |
| `institutions-internal-code-lookup` | POST `/institutions/internal/codes/lookup` | hmac | `funnel` | 3000/min por principal (disjuntor do agregado; o limite por visitante é o do funil) | 4 KB | token interno |
| `institutions-enrollment-options` | GET `/institutions/enrollments/options` | jwt, `statuses: ['active']` | | 120/min por principal | | token interno |
| `institutions-enrollment-list` | GET `/institutions/enrollments` | jwt, ativa | | 120/min | | token interno |
| `institutions-enrollment-create` | POST `/institutions/enrollments` | jwt, ativa | | 20/min | 8 KB | `audit: {}`, `timeoutMs: 15_000` |
| `institutions-enrollment-get` | GET `/institutions/enrollments/:id` | jwt, ativa | | 120/min | | token interno |
| `institutions-enrollment-child` | POST `/institutions/enrollments/:id/child` | jwt, ativa | | 20/min | 4 KB | `audit: {}`, `timeoutMs: 15_000` |
| `institutions-enrollment-end` | POST `/institutions/enrollments/:id/end` | jwt, ativa | | 10/min | 4 KB | `audit: {}`, `timeoutMs: 15_000` |
| `institutions-internal-enrollment-check` | POST `/institutions/internal/enrollments/check` | hmac | `funnel` | 1200/min | 4 KB | token interno |
| `institutions-internal-enrollment-confirm` | POST `/institutions/internal/enrollments/confirm` | hmac | `funnel` | 600/min | 4 KB | `timeoutMs: 20_000` |
| `auth-internal-profiles-create` | POST `/auth/internal/profiles` | hmac | `institutions` | 120/min | 4 KB | `authTransforms` (molde de `vinculoNoAuth`, `:73-84`) |
| `auth-internal-profiles-ownership` | POST `/auth/internal/profiles/ownership` | hmac | `institutions` | 300/min | 4 KB | `authTransforms` |

- `INSTITUTIONS_CONSUMER_ROUTE_IDS` (`:23-28`) ganha `auth-internal-profiles-create` e `auth-internal-profiles-ownership`.
- Colisões a cobrir no `route-registry.test.ts`: o literal `options` (GET) vence `/:id` (GET); POST `/institutions/enrollments` e POST `/:id/child|end`; `/auth/internal/profiles` (POST exato) não colide com `/auth/internal/profiles/:id/public` (GET, `gateway.config.ts:1507-1512`) nem com `/ownership`.
- **`kids-access-policy.ts`** (lista do responsável, `:47-83`): acrescentar só isto.
  ```ts
  (method === 'GET' &&
    /^\/institutions\/enrollments(?:\/options|\/[0-9a-f-]{36})?$/i.test(pathname)) ||
  (method === 'POST' &&
    /^\/institutions\/enrollments(?:\/[0-9a-f-]{36}\/(?:child|end))?$/i.test(pathname))
  ```
  O aluno não alcança nada de `/institutions/*` (a lista dele não tem o prefixo). O segmento `internal` continua negado para os dois (`:41`). A consulta pública do código é chamada sem JWT, então não passa pela política.
- **Funil, `lib/rate-limit-paths.ts`** (`:11-21`): `isRateLimitedGetPath` passa a cobrir `^/codigo(?:/|$)` (cada SSR de `/codigo/<código>` faz uma chamada assinada à borda e duas ao catálogo). O POST `/api/codigo` não chama a borda (normaliza e redireciona).
- **Rotas do app Kids** (BFF, não são borda): `POST /api/codigo/conta` (pública, com o anti-CSRF de mesma origem do proxy) e as de `/api/codigo/inscricoes*`, atrás de `requireParentGateAccountOnly` (sessão de perfil recusada). `/codigo` fica fora dos `protectedPrefixes` (`community-kids/src/proxy.ts:17-48`); `/pais/codigo` e `/pais/inscricao` já caem em `/pais`.

---

## 7. Textos

Regras que valem para todos:
- O sistema não sabe o gênero da criança nem do profissional. **Nenhuma frase usa artigo ou pronome para eles:** repete o nome e usa "de <nome>".
- O nome da instituição ganha artigo por `institutionPhrase(nome, forma)` do core (forma `sujeito`, `de` ou `em`). A primeira palavra, sem acento e minúscula, decide: feminino (clinica, escola, associacao, fundacao, casa, ong, creche, comunidade, rede, oficina, academia, sociedade, cooperativa, organizacao, instituicao, biblioteca, brinquedoteca) → "A …", "da …", "na …"; masculino (colegio, instituto, projeto, centro, espaco, nucleo, grupo, programa, consultorio, atelie, clube, lar, coletivo, laboratorio, polo, estudio) → "O …", "do …", "no …"; fora da tabela → o nome sem artigo, "de …", "em …".
- Preços, garantia e prazos vêm das ofertas do catálogo. Nada de valor escrito à mão. O "R$ 97" vem da oferta principal da Comunidade Kids (o funil já lê, `primaryOfferSlug`); sem ela, a frase diz "o plano completo".
- Abaixo, `<inst>` é o nome, `<De inst>` e `<Em inst>` são as formas com preposição, `<Inst>` é a forma de sujeito, `<nome>` é a criança, `<prof>` é o nome curto do profissional, `<resp>` é o primeiro nome do responsável.

### 7.1 Funil, `/codigo`

- Título: "Digite o código que você recebeu"
- Texto: "A escola, a clínica ou o projeto educativo passa um código para as famílias. Com ele, vocês entram no plano da família pelo preço do código."
- Campo: "Código que você recebeu" (exemplo `GIRASSOL-CRIAR`). Botão: "Continuar".
- Formato inválido: "Confira o código: ele tem letras, números e hífen, como GIRASSOL-CRIAR."

### 7.2 Funil, `/codigo/[codigo]` (estado `disponivel`)

Selo: "com" + iniciais (as duas primeiras palavras) + **<inst>**.

Clínica e parceira (E1):
- H1: "<Inst> convidou a sua família para o Sistema Zero"
- Texto (clínica): "Aqui a criança aprende a pensar criando os próprios jogos. Quem atende a criança <Em inst> combina um plano com vocês e acompanha o que a criança pratica. A participação é opcional." (Parceira: "Quem acompanha a criança <Em inst> combina…")
- "1. O código da clínica" (parceira: "1. O código do projeto"): "Código que a clínica passou: GIRASSOL-CRIAR" e "Tudo certo: <inst>."
- Botão: "Continuar a inscrição". Embaixo: "Você entra com a sua conta do Sistema Zero ou cria uma. Depois cadastra a criança, autoriza o acompanhamento e escolhe como pagar."
- Cartão do plano: "O plano da família, com o código da clínica" (parceira: "do projeto"); "R$ 69,90 por mês" e "ou 6 meses por R$ 399 no Pix"; itens: "Todos os cursos da Jornada do Criador", "Estúdio, Pinta, Pensa e Molda livres, para criar à vontade", "O acompanhamento <De inst>, com o que vocês combinarem", "Os cursos para pais e a área dos pais para você", "O mesmo valor cobre até 2 filhos".
- **Já tem o plano da família?** "Entre com a sua conta. Quem já tem o plano pelo código de uma escola ou instituição não paga de novo. Quem paga R$ 97 continua nos R$ 97 e não paga nada a mais. Se preferir, pode trocar para o plano pelo código, em Conta." Link: "Entrar com a minha conta" (Kids, `/login/responsavel?next=/pais/codigo/<CÓDIGO>`). A troca é do Lote 15 (ressalva).
- **Para onde vai o pagamento:** "O pagamento é feito ao Sistema Zero. <Inst> não recebe nenhum valor pela sua inscrição."
- Letra miúda: "Você pode cancelar quando quiser, na área dos pais, e a criança usa até o fim do mês pago. Nos primeiros 7 dias, devolvemos o valor inteiro. No Pix, o acesso vale pelos 6 meses pagos."

Escola (B3):
- H1: "Criação de Jogos no contraturno <De inst>"
- Texto: "As crianças aprendem a pensar criando os próprios jogos. A participação é opcional."
- Cartão: "O plano da família, com o código da escola"; itens: "Todos os cursos da Jornada do Criador", "Estúdio, Pinta, Pensa e Molda livres, para criar à vontade", "O encontro semanal na escola e o uso em casa", "Os cursos para pais e a área dos pais para você", "O mesmo valor cobre até 2 filhos".
- **Já paga os R$ 97?** "Você continua nos R$ 97, com o Mural e o Clube dos Criadores, e inscreve o filho sem pagar nada a mais. Se preferir, pode trocar para o plano pelo código, em Conta, na tela Planos."
- Mesmos botão, "Para onde vai o pagamento" e letra miúda.

### 7.3 Outros estados (funil e Kids; frases em `institutionCodeStateMessage` do core)

- Não encontrado: título "Não encontramos este código"; texto "Confira o código com quem passou para você. Ele tem letras, números e hífen, como GIRASSOL-CRIAR." e o campo para tentar de novo.
- `preparando`: "As inscrições pelo código <De inst> ainda não começaram. <Inst> avisa quando começarem."
- `pausada`: "As inscrições pelo código <De inst> estão pausadas. Fale com <inst> para saber quando voltam." ("Fale com" sem artigo, de propósito.)
- `encerrada`: "Este código não vale mais."
- `sem-plano`: "Este código não dá acesso ao plano da família. Fale com quem passou o código para você."
- Limite (429): "Muitas tentativas seguidas. Espere um minuto e tente de novo."
- Fora do ar (5xx, rota ausente): "Não conseguimos conferir o código agora. Tente de novo em instantes."
- Catálogo sem as ofertas: o mesmo "Não conseguimos…" (a página nunca abre sem preço).

### 7.4 Kids, `/codigo/[codigo]` (a conta)

- Mesmo cabeçalho e H1 da 7.2.
- "2. Sua conta": "Entre com a sua conta do Sistema Zero ou crie uma agora. É a mesma conta da área dos pais."
- Botão de contorno: "Já tenho conta no Sistema Zero".
- Formulário "Criar minha conta": "Seu nome completo", "Seu e-mail", "Seu celular", "Crie uma senha" (dica "Pelo menos 10 caracteres", o mínimo do convite do Lote 11). Botão: "Criar minha conta e continuar".
- Erros: `EMAIL_ALREADY_IN_USE` "Já existe uma conta com este e-mail. Entre com ela para continuar." (com o botão de entrar); `VALIDATION_ERROR` a frase do auth; `TOO_MANY_ATTEMPTS` "Muitas tentativas. Aguarde um minuto e tente de novo."; `ALREADY_SIGNED_IN` (redireciona a `/pais/codigo/<CÓDIGO>`); `SERVICE_UNAVAILABLE` "Não foi possível criar a conta agora. Tente de novo em instantes."; código fora de `disponivel`: as frases da 7.3.
- Sessão de aluno neste navegador: só "Esta página é para os responsáveis. Peça a um adulto da sua família para abrir este link." e o link "Sou o responsável" (login de responsável com `next`). Nenhum preço, nenhuma oferta, nenhum nome de instituição.

### 7.5 Kids, `/pais/codigo/[codigo]` (a inscrição)

- Cabeçalho, H1 e texto da 7.2; "Você entrou como **<resp>**".
- Clínica e parceira: "1. O código da clínica" ("do projeto"): "Código: GIRASSOL-CRIAR · Tudo certo: <inst>." e o campo "Quem atende a criança na clínica" (parceira: "Quem acompanha a criança no projeto"), com os nomes curtos e "Ainda não sei".
- "2. Sua conta": "Você entrou como <resp> (<e-mail>)." e "Não é você? Sair".
- "3. A criança" (escola: "1. Quem vai participar"): cartões "<nome>, <idade> anos" ("1 ano" no singular), "Cadastrar outra criança" com "Como a criança é chamada" e "Data de nascimento". Escola: "Em que ano <nome> está?" com os rótulos de `INSTITUTION_GRADE_LABELS`.
  - Criança já inscrita nesta instituição: cartão desligado com "Inscrição feita" e o link "Ver a inscrição".
  - Teto previsto atingido: "Cadastrar outra criança" desligado com "O plano cobre até 2 crianças, e a sua família já tem 2 perfis. Escolha uma delas. Para uma terceira criança, fale com o Atendimento." (o perfil extra na área dos pais é do Lote 15).
- "4. Autorização" (escola: dentro do passo 1, com o título "O que a escola vê"): caixa "Sou responsável por <nome>." e o texto de `enrollmentAuthorization`:
  - Com profissional: "Autorizo <prof>, <De inst>, a ver o posto de <nome>, o plano combinado com a nossa família, as aulas desse plano, com os projetos delas, e as habilidades praticadas nessas aulas. <prof> não vê pagamentos, tempo de uso nem os recados de <nome> com a escola, e não conversa com <nome> pela plataforma. Posso encerrar quando quiser, na área dos pais."
  - Sem profissional: "Autorizo a equipe <De inst> a ver o posto de <nome>, o plano combinado com a nossa família, as aulas desse plano, com os projetos delas, e as habilidades praticadas nessas aulas. A equipe não vê pagamentos, tempo de uso nem os recados de <nome> com a escola, e não conversa com <nome> pela plataforma. Posso encerrar quando quiser, na área dos pais."
  - Escola: "<Inst> vê o posto de <nome> e o que <nome> fizer nas aulas do contraturno, mesmo quando fizer em casa. O resto do que <nome> criar continua sendo só da família. Posso encerrar quando quiser, na área dos pais."
- "5. Pagamento" (escola: "2. Pagamento"):
  - Sem plano: "No cartão, R$ 69,90 por mês, sem fidelidade", "No Pix, 6 meses por R$ 399" e "O CPF, para a nota fiscal, você informa ao pagar." Botão "Inscrever <nome> e pagar": grava a inscrição e abre o mini checkout. Letra miúda da 7.2 com o nome.
  - Comunidade ativa: "Sua família já tem o plano da família. Você continua nele, com o Mural e o Clube dos Criadores, e inscreve <nome> sem pagar nada a mais. Se preferir o plano pelo código, a troca fica em Conta, na tela Planos." Botão "Inscrever <nome>".
  - Plano pelo código ativo: "Sua família já tem o plano da família pelo código. Um plano só cobre os dois lugares: a inscrição não cobra nada a mais." Botão "Inscrever <nome>".
  - Inscrição desta criança esperando pagamento: "A inscrição de <nome> espera o pagamento." Botão "Ver o pagamento" (abre o mini checkout, que recupera a compra).
- Coluna da direita: o cartão do plano (com "O acompanhamento de <prof>, com o que vocês combinarem" quando há profissional escolhido), "Já tem o plano da família?" e "Para onde vai o pagamento".
- Erros: `INSTITUTION_CODE_UNAVAILABLE` (frase do estado); `AUTHORIZATION_CHANGED` "O texto da autorização mudou. Leia de novo e confirme." (recarrega); `CHILD_ALREADY_ENROLLED` "A inscrição de <nome> <Em inst> já está feita." (com o link); `ENROLLMENT_INVALID` (frase do serviço: "Escolha o ano escolar.", "Escolha quem atende a criança na lista.", "Escolha uma das crianças da sua conta.", "Confirme que você é responsável pela criança.", e as de nome e nascimento do core); `UPSTREAM_ERROR` e 5xx "Não foi possível concluir agora. Tente de novo em instantes."; 429 "Muitas tentativas. Aguarde um minuto e tente de novo.".
- Mini checkout com plano ativo: o recado `FAMILY_PLAN_ACTIVE_MESSAGE` "Sua família já tem o plano da família. A inscrição não cobra nada a mais." com o botão "Inscrever sem pagar" (volta à página, que mostra o passo do caso c). Erros do funil: `INSTITUTION_CODE_UNAVAILABLE` "As inscrições por este código não estão abertas agora."; `INSTITUTIONS_UNAVAILABLE` "Não conseguimos conferir a inscrição agora. Tente de novo em instantes."; `PAYMENT_IN_PROGRESS` (a frase do Lote 13). `CODE_PLAN_REQUIRES_INSTITUTION` ("Este plano é vendido só com o código de uma escola ou instituição.") e `ORIGIN_OFFER_MISMATCH` ("Esta inscrição só aceita o plano da família pelo código.") não aparecem num caminho normal.

### 7.6 Kids, `/pais/inscricao/[id]`

`confirmada` (B4):
- Selo da instituição. H1: "Pronto, <resp>. A inscrição de <nome> <Em inst> está feita."
- Texto: "O que vem agora é com você, e leva poucos minutos."
- 1, "Libere o acesso em casa": "Autorize o computador ou o tablet que <nome> vai usar. Você escolhe por quantos dias o aparelho fica liberado." Botão "Autorizar um aparelho" → `childHref(profileId, 'aparelhos')`.
- 2, "Conheça a área dos pais": "É ali que você vê o que <nome> praticou na semana e o tempo de uso." Botão "Abrir a área dos pais" → `/pais`.
- 3, "Comece o seu curso": "O curso para pais "<título>" já está liberado para você. São <n> aulas curtas, no seu tempo." (o número vem do catálogo dos cursos para pais; sem ele, a segunda frase sai). Botão "Ver a primeira aula" (link da primeira aula quando o catálogo dá o id; senão "Ver o curso", na página do curso). O curso sai de `PARENT_ENTRY_COURSE` do core.
- **Tem outro filho para inscrever?** "Use o mesmo código, <CÓDIGO>. Com o plano ativo, a inscrição não cobra nada a mais, e o plano cobre até 2 crianças." Link "Inscrever outra criança" → `/pais/codigo/<CÓDIGO>`.
- **O que <inst> vê** (clínica e parceira): "<prof, ou A equipe> <De inst> vê o posto de <nome>, o plano combinado com a sua família, as aulas desse plano, com os projetos delas, e as habilidades praticadas nessas aulas. Não vê pagamentos, tempo de uso nem recados, e não conversa com <nome> pela plataforma." (Escola: "<Inst> vê o posto de <nome> e o que <nome> fizer nas aulas do contraturno. O resto do que <nome> criar em casa é só da família.")
- Botão de contorno "Encerrar o acompanhamento". Janela: título "Encerrar o acompanhamento <De inst>?"; texto "<prof, ou A equipe> deixa de ver o que <nome> faz. O plano da família continua como está: para cancelar o plano, use Minhas compras, em Conta."; botões "Encerrar" e "Voltar".

Outros estados:
- `aguardando_pagamento`: H1 "A inscrição de <nome> espera o pagamento"; texto "Assim que o pagamento for confirmado, a inscrição fica pronta. No Pix, a confirmação chega em instantes depois de pagar."; botões "Ver o pagamento" e "Cancelar a inscrição". Janela: "Cancelar a inscrição de <nome> <Em inst>? Se um Pix desta inscrição já foi pago, o plano da família continua valendo."
- `aguardando_crianca`: H1 "Falta escolher quem vai participar"; texto "O plano da família já está ativo, mas não conseguimos cadastrar <nome>: a sua família já está no limite de perfis do plano. Escolha uma das crianças da conta para a inscrição."; cartões das crianças e o botão "Inscrever". Sem perfil nenhum: "Fale com o Atendimento." (`PARENT_SUPPORT_HREF`).
- `cancelada`: "Esta inscrição foi cancelada." Link "Fazer outra inscrição".
- `encerrada`: "O acompanhamento <De inst> foi encerrado em <data>."
- Aviso no Início dos pais (lista "Precisa da sua atenção") para cada inscrição `aguardando_crianca`: "A inscrição de <nome> <Em inst> espera você." → `/pais/inscricao/<id>`.

---

## 8. Riscos e cuidados de dinheiro

1. **Cobrança em dobro do mesmo plano.** Duas abas na mesma inscrição usam o mesmo checkout (um por conta e oferta, `member-commerce-store.ts:176-247`) e a mesma trava do grupo. Mensal numa aba e 6 meses na outra: ofertas diferentes, a reivindicação do grupo deixa uma cobrança só (409 `PAYMENT_IN_PROGRESS`). Plano já ativo, inclusive o plano pelo código de 6 meses (que o "já é dono" por produto não enxerga nos combos, ressalva antiga do Lote 13): o funil recusa com 409 `FAMILY_PLAN_ACTIVE` antes da trava, também para a Comunidade comprada na página pública (que não deixa reivindicação no mini checkout).
2. **Pix pendente de outro plano:** a trava por grupo do Lote 13 recusa (409 `PAYMENT_IN_PROGRESS`). A inscrição espera.
3. **Duas inscrições esperando o mesmo Pix** (clínica e contraturno): o `prepare` junta as duas origens no checkout, um pagamento confirma as duas, e só uma conta como `pagamento` para a instituição (o único parcial por lead).
4. **Corrida entre duas abas:** criar a mesma inscrição duas vezes cai no único parcial e devolve a existente. Duas confirmações ao mesmo tempo (webhook e consulta): o perfil sai com o mesmo `requestId`, o vínculo é idempotente no auth (201, depois 200), uma marca e a outra relê `ja_confirmada`. Pagamento e "inscrever sem pagar" ao mesmo tempo: a linha `plano-existente` vira `pagamento`.
5. **Perfil extra e teto:** o plano cobre 2. O Kids prevê o teto depois do plano como `max(teto de hoje, 2)` e desliga a criança nova acima dele. A trava de verdade é do auth (`PROFILE_LIMIT_REACHED`), e a confirmação põe a inscrição em `aguardando_crianca`, nunca em repetição sem fim. O perfil extra é neutro na régua (Lote 13) e a compra dele na área dos pais é do Lote 15.
6. **O pagamento confirmou e a gravação falhou:** seção 5. Nada é cobrado de novo, o grant se repete idempotente e o acesso do plano já vale.
7. **Instituição pausada entre o pagamento e a confirmação:** confirma assim mesmo (o dinheiro entrou). Antes do pagamento, a checagem do funil recusa.
8. **A família cancela a inscrição e paga um Pix antigo depois:** a confirmação ignora a inscrição cancelada, o plano vale, e a família pode se inscrever de novo pelo caso (c).
9. **Arrependimento em 7 dias, estorno, assinatura cancelada:** a inscrição e o vínculo não mudam neste lote (ressalva 15/16). Nada é cancelado sem a família pedir; encerrar o acompanhamento não mexe no plano.
10. **Produção sem o serviço:** a checagem do funil dá 503 `INSTITUTIONS_UNAVAILABLE` e nada é cobrado.

---

## 9. Divisão para implementar em paralelo

### 9.1 Agente A: institutions, auth, api-gateway e core

Ordem: **primeiro o core** (os tipos são a interface do agente B), depois o serviço, o auth e a borda.

**core**
- `packages/core/src/institutions/index.ts` (só acréscimos no fim): os tipos e as funções da seção 9.3.
- `packages/core/src/family-tier/index.ts`: `CODE_PLAN_DEFAULT_OFFER_SLUG`, `FamilyPlanProductSku`, `isCodePlanOffer`, `activeFamilyPlan`.
- `packages/core/src/commerce/index.ts`: a origem `institution-enrollment` (`:67-80`).
- `packages/core/src/skills/index.ts`: exportar `PARENT_ENTRY_COURSE` (o curso que hoje é a constante interna `VILAO`, `{ courseSlug, courseTitle }`).
- Testes: `packages/core/tests/institutions-enrollments.test.ts` (novo), bloco do lote 14 em `packages/core/tests/family-tier.test.ts`, caso novo em `packages/core/src/commerce/commerce.test.ts`.
- `packages/core/CLAUDE.md`.

**institutions**
- `src/infrastructure/persistence/drizzle/schema.ts` (as duas tabelas).
- `src/infrastructure/persistence/drizzle/migrations/0003_*.sql` (gerada), `0004_enrollments_rls.sql` (`--custom`), `meta/0003_snapshot.json`, `meta/0004_snapshot.json`, `meta/_journal.json`.
- `src/domain/enrollment.ts` (novo: registros, erros e portas do repositório e da borda).
- `src/application/institution-enrollment.service.ts` (novo: `lookupCode`, `options`, `create`, `list`, `get`, `chooseChild`, `end`, `check`, `confirm`).
- `src/infrastructure/persistence/drizzle/enrollment.repository.ts` (novo).
- `src/infrastructure/gateways/gateway.client.ts` (os três métodos novos e o nulo correspondente).
- `src/interfaces/http/enrollment.routes.ts` (novo), `src/interfaces/http/auth.ts` (`familyAccount` e a conferência do consumidor `funnel`), `src/interfaces/http/server.ts` (erros e `.use`), `src/composition-root.ts`.
- Testes: `tests/application/institution-enrollment.service.test.ts`, `tests/integration/enrollment-routes.test.ts`, `tests/unit/gateway-client.test.ts` (bloco), `tests/fakes/in-memory.ts` (loja de inscrições com as regras do banco; borda falsa com perfil e vínculo idempotentes e `beforeSave` para corridas), `tests/db/isolation.test.ts`, `tests/unit/migrations-journal.test.ts` (se listar as migrations).
- `packages/institutions/CLAUDE.md`.

**auth**
- `src/interfaces/http/routes/internal.routes.ts`: `POST /auth/internal/profiles` (`requireInternalToken`, `private, no-store`) chamando o `CreateProfileService` de sempre (`application/profiles/create-profile.service.ts`) com `{ requestId, accountUserId: accountId, name, birthDate, privileged: false, impersonatorId: null }`. Dentro do teto do members; mesma admissão e mesmo consentimento do `POST /auth/profiles` (`profiles.routes.ts:134-159`). 201 `{ profile: { id, name } }`, também na repetição com o mesmo `requestId`. Erros: 409 `PROFILE_LIMIT_REACHED`, 409 do `requestId` com dados diferentes, 404 `USER_NOT_FOUND`, 403 conta inativa, 400 validação.
- `src/interfaces/http/dtos.ts` (o corpo).
- `src/composition-root.ts` (se a rota precisar do serviço injetado).
- Teste: `tests/unit/internal-profile-create.test.ts` (ou bloco em `tests/integration/http-server.test.ts`): repetição idempotente, teto, conta inativa, sem token.
- `packages/auth/CLAUDE.md`. Sem migration.

**api-gateway**
- `src/infrastructure/config/institutions-routes.ts` (as rotas e a lista do consumidor da seção 6).
- `src/application/auth/kids-access-policy.ts`.
- Testes: `tests/unit/institutions-config.test.ts`, `tests/unit/route-registry.test.ts`, `tests/unit/kids-access-policy.test.ts`.
- `packages/api-gateway/CLAUDE.md`.

### 9.2 Agente B: funnel, member-shell e community-kids

Pode começar pelas páginas do funil, pelos termos e pelas telas do Kids com os tipos deste contrato; liga ao core quando o agente A avisar.

**funnel**
- `src/server/member-commerce-origin.ts`, `src/server/member-commerce.ts` (as guardas da seção 3.2 e a ação `enroll-existing-plan` na lista `:60-72`, tratada logo depois de `default-offer`), `src/server/institution-enrollment.ts` (novo: `institutionOriginGuard`, `readFamilyPlan`, `makeConfirmInstitutionEnrollments`, `enrollExistingPlan`), `src/server/member-commerce-store.ts` (`institutionEnrollmentIdsForLead`), `src/server/member-commerce-plan-group.ts` (`resolveAccessOfferSkus` devolvendo os itens também), `src/server/members-grant.ts` (`afterGrant`), `src/server/page-offer.ts` (guarda).
- `src/lib/gateway-client.ts`: `lookupInstitutionCode(code)`, `checkInstitutionEnrollment({ enrollmentId, accountId })` e `confirmInstitutionEnrollment(input)` (prazo de 20 s), todos HMAC `funnel` (`buildHeaders`, `:223-249`).
- `src/pages/api/internal/commerce/[action].ts` (`afterGrant`; `termsForOffer` do plano pelo código), `src/pages/api/webhooks/payments.ts` (`afterGrant`).
- `src/pages/codigo/index.astro`, `src/pages/codigo/[codigo].astro` (molde dos cabeçalhos e da validação de `pages/cupom/[codigo].ts:8-14`: `no-store`, `x-robots-tag: noindex`; código fora da forma canônica → 301 para a canônica), `src/pages/api/codigo.ts` (POST → 303), `src/server/codigo-page.ts` (novo: a página como função pura da consulta e das ofertas, testável), `src/pages/termos/plano-pelo-codigo.astro`, `src/content/termos-plano-codigo.ts`.
- `src/lib/rate-limit-paths.ts`.
- Testes: `tests/integration/member-commerce-institution.test.ts` (novo), `tests/unit/member-commerce-origin.test.ts`, `tests/unit/codigo-page.test.ts`, `tests/unit/rate-limit-paths.test.ts` (ou onde o limite já é testado), caso novo em `tests/unit/page-offer*`. Rodar os guardas de copy do funil.
- `packages/funnel/CLAUDE.md`.

**member-shell**
- `src/routes/commerce.ts` (seção 3.1), `src/components/commerce/commerce-panel.tsx` (`manageLabel`; o "Pronto" mostra o `next` também fora de curso).
- `src/routes/institution-enrollment.ts` (novo): `institutionCodeSignup` (POST, seção 2.2), `institutionEnrollments` (GET lista, POST criar), `institutionEnrollment` (GET), `institutionEnrollmentChild`, `institutionEnrollmentEnd`, `institutionEnrollmentExistingPlan` (repassa ao funil `enroll-existing-plan`). Ligado em `src/index.ts` como o comércio (`:86`). O `replaceLogin` do `authLogin` (`routes/index.ts:377-403`) vira função compartilhada.
- `src/server/institution-enrollments.ts` (novo, leituras do servidor para as páginas): `readInstitutionCode(code)` (público, `publicAuthPost`), `readEnrollmentOptions(code)`, `readEnrollment(id)`, `listEnrollments()`, `readFamilyPlan()` (`/members/commerce/access` + SKU da oferta de cada matrícula + `activeFamilyPlan`).
- Testes: bloco do lote 14 em `tests/commerce-routes.test.ts`, `tests/institution-enrollment-routes.test.ts` (novo), caso do `manageLabel` na fixture do comércio.
- `packages/member-shell/CLAUDE.md`.

**community-kids**
- `src/app/(auth)/codigo/[codigo]/page.tsx` e `codigo-conta.tsx` (cliente).
- `src/app/pais/codigo/[codigo]/page.tsx` e `inscricao-client.tsx` (o mini checkout numa janela com `Dialog` + `CommercePanel`, abertos depois de gravar a inscrição; `next = { href: '/pais/inscricao/<id>', label: 'Ver os próximos passos' }`).
- `src/app/pais/inscricao/[id]/page.tsx` e `inscricao-status-client.tsx`.
- Shims: `src/app/api/codigo/conta/route.ts`, `src/app/api/codigo/inscricoes/route.ts`, `src/app/api/codigo/inscricoes/[id]/route.ts`, `.../[id]/crianca/route.ts`, `.../[id]/encerrar/route.ts`, `.../[id]/plano-existente/route.ts` (todos de 1 a 3 linhas, as de inscrição atrás de `requireParentGateAccountOnly`).
- O aviso no Início dos pais (`src/app/pais/_components/attention-list.tsx` ou onde a lista "Precisa da sua atenção" é montada).
- Chamadas do navegador por `sessionFetch`.
- Testes: `tests/codigo-inscricao.test.tsx`, `tests/inscricao-pronto.test.tsx`. Rodar o guarda de vocabulário do Kids.
- `packages/community-kids/CLAUDE.md`.

**Uma linha fora do pacote (pode ficar com o B, sem conflito com o A):** `admin/src/lib/referral-origin.ts`, rótulo `'pais-codigo': 'Área dos pais · código da instituição'` na Origem das vendas. Se ficar de fora, vira ressalva.

### 9.3 A interface exata

**`@sistemazero/core/commerce`**
```ts
// acréscimo à união do CommerceOriginSchema
z.strictObject({ kind: z.literal('institution-enrollment'), enrollmentId: z.uuid() })
// chave no funil: `institution-enrollment:<enrollmentId>`
```

**`@sistemazero/core/family-tier`**
```ts
export const CODE_PLAN_DEFAULT_OFFER_SLUG = 'plano-familia-codigo-mensal'
export type FamilyPlanProductSku = (typeof FAMILY_PLAN_PRODUCT_SKUS)[number]
export function isCodePlanOffer(offer: { slug: string; product: { sku: string } }): boolean
export type ActiveFamilyPlan =
  | { state: 'none' }
  | { state: 'active'; sku: FamilyPlanProductSku }
  | { state: 'unknown' }
/**
 * Itens = as matrículas ATIVAS do `/members/commerce/access`; `offerSkus` = SKU do produto da
 * oferta de cada `offerId` (null = o catálogo não tem). Presente (`kind: 'gift'`) não conta.
 * Comunidade vence o plano pelo código ("vale o maior"); sem plano achado e com oferta não lida
 * (ou `offerSkus` null), `unknown`.
 */
export function activeFamilyPlan(
  items: readonly { offerId?: string | null; kind: string }[],
  offerSkus: ReadonlyMap<string, string | null> | null,
): ActiveFamilyPlan
```

**`@sistemazero/core/institutions`**
```ts
export function institutionSellsCodePlan(i: {
  status: InstitutionStatus
  contractModes: readonly InstitutionContractMode[]
}): boolean // em_uso && 'codigo'

export const INSTITUTION_CODE_PUBLIC_STATES = [
  'disponivel', 'preparando', 'pausada', 'encerrada', 'sem-plano',
] as const
export type InstitutionCodePublicState = (typeof INSTITUTION_CODE_PUBLIC_STATES)[number]
/** preparando, pausada e encerrada pela situação; em_uso sem `codigo` = sem-plano; senão disponivel. */
export function institutionCodePublicState(i: {
  status: InstitutionStatus
  contractModes: readonly InstitutionContractMode[]
}): InstitutionCodePublicState
export function institutionCodeStateMessage(
  state: Exclude<InstitutionCodePublicState, 'disponivel'>,
  institutionName: string,
): string

export interface InstitutionCodePublicView {
  kind: 'instituicao' // o Lote 28 acrescenta 'bilhete'
  code: string // normalizado
  institutionName: string
  institutionKind: InstitutionKind
  state: InstitutionCodePublicState
}

export const INSTITUTION_ENROLLMENT_STATUSES = [
  'aguardando_pagamento', 'aguardando_crianca', 'confirmada', 'cancelada', 'encerrada',
] as const
export type InstitutionEnrollmentStatus = (typeof INSTITUTION_ENROLLMENT_STATUSES)[number]
export const INSTITUTION_ENROLLMENT_OPEN_STATUSES = [
  'aguardando_pagamento', 'aguardando_crianca', 'confirmada',
] as const
export const INSTITUTION_ENROLLMENT_ENDED_BY = ['familia', 'instituicao', 'equipe'] as const
export const ENROLLMENT_PLAN_SOURCES = ['pagamento', 'plano-existente'] as const
export type EnrollmentPlanSource = (typeof ENROLLMENT_PLAN_SOURCES)[number]
export const ENROLLMENT_CONFIRM_OUTCOMES = [
  'confirmada', 'aguardando_crianca', 'ja_confirmada', 'ignorada',
] as const
export type EnrollmentConfirmOutcome = (typeof ENROLLMENT_CONFIRM_OUTCOMES)[number]

export const ENROLLMENT_AUTHORIZATION_VERSION = 'inscricao-2026-12-v1'
export function institutionPhrase(name: string, form: 'sujeito' | 'de' | 'em'): string
export function enrollmentAuthorization(input: {
  institutionKind: InstitutionKind
  institutionName: string
  childName: string
  professionalName: string | null
}): { responsibility: string; text: string } // seção 7.5

export function shortPersonName(name: string | null): string | null
export const CHILD_NAME_MIN = 3
export const CHILD_NAME_MAX = 80
export function normalizeChildName(raw: string): string | null // aparado, espaços juntados, 3 a 80
/** AAAA-MM-DD: data real, não futura e menos de 18 anos pelo dia civil de São Paulo (a régua do auth). `null` = ok. */
export function childBirthDateIssue(value: string, now: Date): string | null

export interface InstitutionEnrollmentView {
  id: string
  code: string
  institutionName: string
  institutionKind: InstitutionKind
  status: InstitutionEnrollmentStatus
  /** aguardando_pagamento + instituição vendendo o plano pelo código + código ativo. */
  payable: boolean
  child: { profileId: string | null; name: string }
  grade: InstitutionGrade | null
  professionalName: string | null
  authorization: { version: string; text: string; at: string }
  confirmedAt: string | null
  endedAt: string | null
  createdAt: string
}

export interface InstitutionEnrollmentOptionsView {
  code: InstitutionCodePublicView
  professionals: { ref: string; shortName: string }[] // vazio fora de clínica e parceira ou fora de `disponivel`
  asksGrade: boolean // escola
  authorizationVersion: string
  enrollments: InstitutionEnrollmentView[] // desta conta nesta instituição, abertas
}

export interface CreateInstitutionEnrollmentInput {
  code: string
  child: { profileId: string } | { name: string; birthDate: string }
  grade?: InstitutionGrade
  professionalRef?: string | null
  authorizationVersion: string
  responsible: true
}

export interface InstitutionEnrollmentCheckView {
  enrollment: {
    id: string
    status: InstitutionEnrollmentStatus
    institutionKind: InstitutionKind
  }
  payable: boolean
  reason:
    | null
    | 'nao-aguarda-pagamento'
    | 'instituicao-indisponivel'
    | 'codigo-desativado'
    | 'sem-plano-pelo-codigo'
}

export interface ConfirmInstitutionEnrollmentInput {
  enrollmentId: string
  accountId: string
  planSource: EnrollmentPlanSource
  planSku: FamilyPlanProductSku // texto: 'plano-familia-codigo' | 'comunidade-dos-criadores'
  offerSlug: string | null // pagamento
  leadId: string | null // pagamento
}

export interface InstitutionEnrollmentConfirmView {
  outcome: EnrollmentConfirmOutcome
  enrollment: InstitutionEnrollmentView | null
}
```
(Para não criar dependência entre subpaths, `ConfirmInstitutionEnrollmentInput.planSku` pode ser `string` validado pela lista do `family-tier` no serviço.)

**Ação nova do funil:** `POST /funnel/internal/commerce/enroll-existing-plan` (S2S do member-shell, rota `member-commerce`), corpo `{ account, origin: { kind: 'institution-enrollment', enrollmentId } }`. Respostas: 200 `InstitutionEnrollmentConfirmView`; 409 `FAMILY_PLAN_REQUIRED` ("Não encontramos um plano da família ativo nesta conta."); 409 `INSTITUTION_CODE_UNAVAILABLE`; 404 `NOT_FOUND`; 503 `CATALOG_UNAVAILABLE`; 503 `INSTITUTIONS_UNAVAILABLE`. O funil lê o plano (`readFamilyPlan`): `none` → 409; `unknown` → 503; `active` → `confirm` com `planSource: 'plano-existente'` e `planSku: <sku achado>`.

**Códigos novos do funil no mini checkout:** 403 `CODE_PLAN_REQUIRES_INSTITUTION`, 403 `ORIGIN_OFFER_MISMATCH`, 409 `INSTITUTION_CODE_UNAVAILABLE`, 409 `FAMILY_PLAN_ACTIVE`, 503 `INSTITUTIONS_UNAVAILABLE`.

**BFF do Kids (rotas do app):**

| Rota | Vai para |
|---|---|
| `POST /api/codigo/conta` `{ code, firstName, lastName, email, phone?, password }` | consulta pública, `/auth/register`, `/auth/login` (`platform: 'kids'`), cookies; 201 `{ next }` |
| `GET /api/codigo/inscricoes` | `GET /institutions/enrollments` |
| `POST /api/codigo/inscricoes` | `POST /institutions/enrollments` |
| `GET /api/codigo/inscricoes/[id]` | `GET /institutions/enrollments/:id` |
| `POST /api/codigo/inscricoes/[id]/crianca` `{ profileId }` | `POST /institutions/enrollments/:id/child` |
| `POST /api/codigo/inscricoes/[id]/encerrar` | `POST /institutions/enrollments/:id/end` |
| `POST /api/codigo/inscricoes/[id]/plano-existente` | funil `enroll-existing-plan` |
| `POST /api/commerce` (já existe) | origem `institution-enrollment` |

Os erros dos serviços passam com o código e a frase do servidor; o que não for conhecido vira `SERVICE_UNAVAILABLE`.

---

## 10. Testes

**"Pronto quando": uma família nova entra pelo código, paga no Pix ou no cartão e chega à B4.**
- Funil, `tests/integration/member-commerce-institution.test.ts` (fakes de borda, catálogo, members e institutions):
  - Pix: `inspect` com a origem nova (a checagem é chamada; o checkout é preparado com a oferta mensal e a irmã de 6 meses); `pay` de 6 meses no Pix; o pagamento confirma por `status`; a ordem é grant → `confirm` (`pagamento`, lead, oferta) → `membersGrantedAt`; `accessGranted: true`.
  - Cartão (assinatura mensal): o mesmo pelo `executeCheckoutPlan`.
  - `confirm` com 502: `accessGranted` fica `false`; o `status` seguinte repete grant e confirmação e chega a `true`; o pagamento é criado uma vez só.
  - Webhook: o mesmo pelo `handlePaymentWebhook` (502 na falha, o que provoca a reentrega).
  - Guardas: plano pelo código pela origem `community`, `promotion`, `offer` e `lesson` → 403; origem nova com outra oferta → 403; inscrição de outra conta → 404; `payable: false` → 409; plano ativo (Comunidade; plano pelo código de 6 meses) → 409 `FAMILY_PLAN_ACTIVE`; leitura atrasada → 503; `institutions` fora → 503, sem cobrança.
  - Duas inscrições no mesmo checkout: um pagamento confirma as duas.
  - `enroll-existing-plan`: ativo → `confirm` com `plano-existente` e o SKU certo; `none` → 409; `unknown` → 503.
  - Não regressão: uma compra sem chave de inscrição não chama o `institutions`.
- Funil, unidades: `commerceOriginKey` da origem nova; `/codigo` e `/codigo/X` no limite; `codigo-page` nos estados da 7.2 e 7.3, sem preço quando o catálogo falha; `isPageOffer` recusa o plano pelo código; `termsForOffer` do plano.
- Member-shell: `originConfig` (Kids com inscrição pagável → oferta mensal; não pagável → 404; adulto → 404); `manage` com `manageLabel` quando há plano; `place` `pais-codigo` no corpo ao funil; BFF de cadastro (registro, login Kids, cookies; e-mail em uso; sessão já aberta → 409); criar, escolher a criança, encerrar e plano existente; sessão de perfil e de suporte recusadas.
- Kids, `tests/codigo-inscricao.test.tsx`: do código à B4 com o gateway falso (família nova: só "Cadastrar outra criança"; passos que se abrem; janela do mini checkout com a origem certa; o "Pronto" leva a `/pais/inscricao/<id>`); família com perfis; teto atingido; plano ativo troca o passo do pagamento; retomada de inscrição esperando pagamento; sessão de aluno na página pública não vê preço nem instituição.
- Kids, `tests/inscricao-pronto.test.tsx`: a B4 com os três passos e os links (aba Aparelhos da criança, área dos pais, curso para pais); clínica com e sem profissional; escola; `aguardando_pagamento`, `aguardando_crianca`, `cancelada`, `encerrada`; encerrar pede confirmação e diz que o plano continua.

**Instituições:** serviço com fakes (criar idempotente; atualizar a pendente; `CHILD_ALREADY_ENROLLED`; versão da autorização; ano escolar só na escola; profissional só da lista; dono do perfil conferido no auth; texto montado no servidor; confirmar nos caminhos 5a e 5b; corrida de duas confirmações; cancelada no meio encerra o vínculo criado pelo pedido; `plano-existente` exige `payable`; um `pagamento` por lead; `pagamento` vence `plano-existente`); rotas (token interno, consumidor `funnel` nas internas, recusas por sessão, envelope); cliente da borda.

**Bateria de isolamento** (`tests/db/isolation.test.ts`, banco de verdade):
- `TABLES` (`:46`) ganha `enrollments` e `enrollment_plans`; o `truncate` do `beforeEach` (`:89`) também.
- O primeiro teste (FORCE e as duas políticas, `:130-159`) passa a cobrir as duas.
- O laço "no papel de B, nenhuma linha de A" (`:183-200`) separa `STAFF_ONLY_TABLES = ['enrollment_plans']`: no papel do espaço, ler `enrollment_plans` dá `42501` (permission denied), também na própria instituição.
- Casos novos:
  - B não lê, não grava (WITH CHECK) e não atualiza a inscrição de A; o repositório do espaço de B não acha a inscrição de A pelo id.
  - O espaço de A não lê nem grava `enrollment_plans`.
  - A equipe vê as duas tabelas.
  - Os CHECKs (confirmada sem perfil, vínculo ou data; nascimento fora da pendente; data de fim só nos finais) e o único parcial (a mesma criança duas vezes; um `pagamento` por lead).
  - O fluxo inteiro no banco: criar no espaço de A, confirmar pelo serviço com a borda falsa, o espaço de A lê a inscrição `confirmada` e não lê o plano.
  - Instituição pausada: `plano-existente` recusado; `pagamento` confirmado.

**Auth:** a rota interna de criar o perfil (seção 9.1).

**Borda:** as rotas novas só com `INSTITUTIONS_URL`; os consumidores certos em cada uma; a lista do consumidor `institutions`; as colisões; a política Kids (o responsável alcança só as rotas da seção 6; o aluno nenhuma; `/institutions/internal/*`, `/institutions/admin/*` e o aceite do convite continuam negados ao responsável).

**Core:** estados e listas; `institutionCodePublicState`; `institutionPhrase` (tabela e o caso sem artigo); a autorização sem pronome nem artigo para a criança e o profissional (varredura de " ele ", " ela ", " dele ", " dela ", " o <nome>", " a <nome>"); `shortPersonName`; `normalizeChildName`; `childBirthDateIssue` (perto da meia-noite de São Paulo); `activeFamilyPlan` (presente não conta; Comunidade vence; desconhecido); a origem nova no schema.

**Na staging (fechamento do lote, com o seed aplicado):** criar uma clínica `em_uso` com código e uma profissional ativa, uma escola com `codigo`; família nova pelo código até a B4 no Pix e no cartão (o que der com os meios de teste da staging); família com a Comunidade inscrevendo sem pagar; conferir no banco o vínculo `aluno` e a linha do plano. O que não der vira ressalva.

---

## 11. Regras adotadas (entram em `REGRAS-DE-NEGOCIO.md`, seção 17, e no controle)

10. **A conta é criada ou aberta no app Kids, e não no funil.** Os apps não compartilham sessão; o pagamento e a criança só existem com a sessão de responsável do Kids.
11. **Criar a conta pede uma senha** (a E1 não tem o campo). É o cadastro que já existe (o convite do Lote 11); depois, o código do e-mail também entra.
12. **A criança nova é cadastrada pelo serviço depois do pagamento,** com o nome e o nascimento guardados na inscrição. A conta sem plano não pode criar perfil (teto 0).
13. **Uma inscrição aberta por criança em cada instituição.** Várias podem esperar o pagamento; um pagamento confirma todas as do mesmo checkout, e só uma conta como pagante para a instituição (a primeira confirmada por aquele pagamento).
14. **Profissional:** a página pública não mostra pessoas; o responsável logado, com o código válido, vê o nome curto (primeiro nome e a inicial). "Ainda não sei" vale, e a autorização fala da equipe.
15. **Escola no contraturno:** sem caixa de autorização de acompanhamento. O responsável confirma que é responsável e lê o que a escola vê (o texto da B1). O ano escolar é pedido e vai ao vínculo.
16. **Artigo do nome da instituição** pela primeira palavra, numa tabela curta; fora dela, sem artigo. Nenhuma frase usa artigo ou pronome para a criança ou para o profissional.
17. **Encerrar o acompanhamento** (área dos pais, na página da inscrição) encerra o vínculo e não mexe no plano.
18. **Inscrição esperando o pagamento não vence nem aparece para a instituição.** A instituição só verá inscrições confirmadas ou encerradas, e a contagem.
19. **Família com o plano da família ativo inscreve sem pagar:** a Comunidade ou o plano pelo código, também o de outra instituição e o de 6 meses ainda valendo. Presente não conta.
20. **Pago e sem como cadastrar a criança** (teto do plano): a inscrição fica "falta escolher quem vai participar", e o responsável escolhe uma criança da conta.
21. **O plano pelo código vem com termo próprio** em `/termos/plano-pelo-codigo` (texto para a Helena conferir).

---

## 12. Ressalvas para o controle

- Turma, horário e professor do contraturno (Lote 24); IA por ano escolar na B3 (26); crachá na B4 (21); irmão na grade e bilhete (28 e 29); "Ver a lista completa" do que a instituição vê (19, B10; 27, B7); tarefas da escola e recados da instituição na frase da área dos pais (20 e 25).
- Troca para o plano pelo código em Conta e tela Planos, e o perfil extra na área dos pais (15). Até lá, a terceira criança vai ao Atendimento.
- O acompanhamento de verdade e o plano combinado (18 e 19). A instituição só entra em `em_uso` depois deles.
- **O vínculo e o preço do código não terminam sozinhos com o plano:** cancelamento, estorno ou fim do período, e a renovação mensal sem vínculo ativo (15 e 16).
- A instituição tirar uma família que não é dela (`ended_by: 'instituicao'`, 19).
- Encerrar a inscrição, quando a grade chegar, precisa respeitar o vínculo `aluno` compartilhado (28).
- Nenhum e-mail novo neste lote (confirmação da inscrição).
- Inscrições abandonadas (esperando o pagamento) não são limpas.
- Perfil recém-criado com a admissão `pending` no members: a aba Aparelhos pode esperar alguns instantes até ele ficar pronto.
- O rótulo `pais-codigo` na Origem das vendas do Admin, se não entrar com o agente B.
- Teste ponta a ponta com pagamento real na staging, se os meios de teste não permitirem.
- Typecheck de core, institutions, auth, api-gateway, funnel, member-shell e community-kids com o CI. Bateria de isolamento: precisa rodar num Postgres descartável, senão fica a ressalva.

**Tarefas do Lote 14 no controle (substituem as cinco de hoje):**
- [ ] Core: inscrição, autorização, consulta do código, plano ativo e a origem nova
- [ ] Instituições: tabelas com RLS, consulta do código, inscrição, conferir e confirmar
- [ ] Auth: criar o perfil por rota interna (dentro do teto); dono do perfil na borda
- [ ] Borda: rotas novas e política Kids do responsável
- [ ] Funil: páginas `/codigo`, termo, guardas do mini checkout, confirmação depois do pagamento, inscrição com plano existente
- [ ] Member-shell: origem nova, cadastro com o código, BFF da inscrição
- [ ] Kids: conta pelo código, inscrição, B4 e situação da inscrição
- [ ] Bateria de isolamento com as duas tabelas, em banco de verdade

---

## Arquivos mais importantes para a implementação

- `packages/core/src/institutions/index.ts`
- `packages/institutions/src/application/institution-enrollment.service.ts` (novo)
- `packages/funnel/src/server/member-commerce.ts`
- `packages/funnel/src/server/members-grant.ts`
- `packages/member-shell/src/routes/commerce.ts`
- `packages/api-gateway/src/infrastructure/config/institutions-routes.ts`
- `packages/institutions/tests/db/isolation.test.ts`
---

## Acertos da revisão (sessão principal, 29/11/2026)

1. **Erro definitivo na confirmação não trava a compra** (seção 5). No `makeConfirmInstitutionEnrollments`, só falha passageira faz lançar (`GrantRetryError`): 5xx, rede, tempo esgotado e 429. Resposta 4xx do `confirm` (400, 404, 409) é definitiva: registra `funnel.institution_enrollment.confirm_rejected` (com o id da inscrição, o código do erro e o lead, sem PII) e segue, para o `membersGrantedAt` ser gravado. Sem isso, um erro permanente deixaria a família que pagou presa em "processando" para sempre, com o webhook e a tela repetindo sem fim. A inscrição continua `aguardando_pagamento` e a família vê "Ver o pagamento" (que recupera a compra já paga) ou usa o caso (c). Teste: `confirm` com 400 → `accessGranted: true`, o log, e nenhuma nova tentativa.
2. **O termo do plano pelo código só diz o que existe** (seção 3.2, "Termos"). Entram: preço e meios das ofertas, garantia de 7 dias com devolução integral, cancelamento a qualquer momento no cartão com uso até o fim do mês pago, 6 meses no Pix sem devolução depois dos 7 dias, até 2 crianças, o pagamento é feito ao Sistema Zero e a instituição não recebe valor pela inscrição, e o acompanhamento autorizado pode ser encerrado na área dos pais. NÃO entra "preço do código enquanto durar o vínculo" nem nenhuma regra de fim do vínculo ou de troca de plano (lotes 15 e 16): o texto vai para a Helena conferir antes da produção.

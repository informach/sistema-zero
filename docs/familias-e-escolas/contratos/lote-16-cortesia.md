# Lote 16: contrato da cortesia e da contagem (tela E6)

Este contrato vale para o serviço `institutions`, o `members`, a borda, o core, o funil, o messaging, o Admin, o member-shell e o app Kids. Tudo passa pelo gateway. As datas seguem a ISO-8601. "Dia" e "mês" são de São Paulo (`@sistemazero/core/time`). Os erros vêm no envelope `{ error: { code, message } }`.

As linhas citadas são da árvore de 29/11/2026, que já tem o Lote 15 revisado e ainda sem commit (`git status`: payments, funil, members, institutions, core, borda e apps mexidos). Confira cada linha no arquivo antes de editar.

Quem implementa são dois agentes (seção 12). Nenhum dos dois faz commit. A sessão principal revisa, roda o `code-review`, atualiza o `CONTROLE.md` e as regras adotadas em `REGRAS-DE-NEGOCIO.md` (seção 14 deste contrato) e faz o commit do lote.

O lote segue cinco regras:
- a instituição vê o NÚMERO de famílias que pagam pelo código dela, e nunca quem paga o quê (regra 3);
- nenhuma cortesia é dada duas vezes, nem uma família é contada duas vezes;
- nada é cortado no meio do mês: a cortesia que não renova vale até o fim do mês liberado;
- nada é cobrado nem cancelado sem a família pedir (regra 4.1);
- a criança nunca vê oferta, preço nem cortesia: tudo mora na área dos pais.

---

## 0. Antes de começar

1. **Seed do catálogo do Lote 13 na staging.** A tarefa segue aberta no controle. A cortesia é a oferta `plano-familia-codigo-mensal`: sem ela no catálogo da staging, o `grant-manual` responde 502 `OFFER_UNRESOLVED` e a cortesia fica esperando. Os testes automatizados usam fakes e não dependem disso.
2. **Variável nova: uma só.** `KIDS_COMMUNITY_URL` no serviço `institutions`, usada nos links dos dois e-mails novos. Ela entra em `.railway/variables.ts` (`common.institutions`, linha 503) e precisa ser criada no painel da staging ANTES do push. O boot de produção passa a exigi-la (seção 6.9). `COURTESY_CYCLE_INTERVAL_MS` tem padrão no código e não vai ao painel. A borda não ganha variável nova.
3. **Migrations:** só no `institutions`, nesta ordem:
   - `0005_courtesies`, gerada pelo `db:generate`;
   - `0006_courtesies_rls`, pelo `db:generate --custom`.

   Confira no `_journal.json` que os dois `when` ficam acima de `1795935867556`, o da `0004`. Nenhuma migration no `members`, no `auth`, no funil, no catálogo ou no core.
4. **Produção:** o serviço `institutions` não existe lá, nem as rotas do módulo opcional. A única mudança que chega ao gateway de produção é o `institutions` na lista `allowedConsumers` do `members-webhook-grant-manual`. Sem o consumidor cadastrado, ela não faz nada.
5. **Ordem de deploy:**
   1. core;
   2. members (o campo `origin` e a rota dos pagantes);
   3. messaging, com o seed dos dois templates;
   4. institutions;
   5. borda;
   6. funil;
   7. Admin, member-shell e Kids.

   O `institutions` novo com o `members` antigo recebe 404 na contagem. O ciclo registra o erro e tenta de novo, e a contagem anterior continua valendo.

---

## 1. Escopo

A E6 está em `especificacao/Tela-VagasInst.txt` (seção "Plano de cortesia", linha 50). A cortesia aparece também na A8 (`Tela-Pessoas.txt:72-77`, a gestão da escola), na A7 (`Tela-Cobranca.txt:65-67`, o Admin da equipe), na A2/A6 (`Tela-Gestao.txt:63`) e na coordenação (`Tela-Coordenacao.txt:92`, com o post-it: "a clínica indica um bolsista, que entra pelo código sem passar pelo pagamento").

| Peça | Entra agora | Vira ressalva (lote) |
|---|---|---|
| E6, "Plano de cortesia" | A contagem do dia; as vagas; indicar o bolsista; cancelar a indicação; parar a renovação; a situação de cada cortesia. A **API do lado da instituição** fica pronta (rotas do espaço, autorizadas pelo vínculo). A **tela** mora no Admin até o Lote 19 (regra adotada 42) | A E6 desenhada na área das instituições, com o casco, o menu e o login (19). "Quem entrou pelo código" e "Tirar do espaço" (19). "Programa próprio" (29 e 30). "Mural da clínica" (17). "Página da clínica" (23) |
| A8, "Plano de cortesia" da gestão | As mesmas rotas do espaço aceitam a gestão (escola) e a coordenação (clínica e parceira) | A tela Pessoas da gestão (27). "Escolher o aluno" da grade (28 e 29) |
| A7, "Planos de cortesia" no Admin | O bloco "Plano de cortesia" na página da instituição (Lote 11) | O resumo de todas as instituições na tela "Vagas e cobrança" (30) |
| Família indicada | O e-mail da indicação; o passo "Plano de cortesia" no lugar do pagamento em `/pais/codigo/[codigo]` (criança nova ou já inscrita); o e-mail de fim; a Conta e a tela Planos mostram o plano de cortesia | O aviso na B4 de que o plano vem da cortesia (19) |

---

## 2. A contagem das famílias pagantes

### 2.1 Quem é "família pagante pelo código" (regra adotada 43)

É a **conta** com uma matrícula ATIVA (`status = 'active'` e `expires_at` nulo ou no futuro) que:
- é paga: `source_kind in ('payment','subscription')`, o que inclui a mensal cancelada até o fim do mês pago, a mensal em atraso dentro da carência e os 6 meses no Pix até o fim;
- é do plano pelo código: `snapshot->>'offerSlug'` do plano pelo código (`isCodePlanOfferSlug`, `core/src/family-tier/index.ts:131-134`), e só quando o valor é texto (a régua do lote 12);
- não vem de instituição: `source_id` não começa por `institution:`.

Não contam:
- a Comunidade de R$ 97;
- a família que se inscreveu com um plano existente que não é o plano pelo código pago;
- a cortesia;
- o presente (`scholarship:`);
- o plano liberado à mão pela equipe.

A família que se inscreveu com o plano pelo código pago em OUTRA instituição conta, mas para a instituição onde pagou (2.3). A régua pura é `isPaidCodePlanEntitlement` no core (seção 12.3), com o espelho SQL no members (seção 7.2).

Por quê: regra 3 e `Contas.txt:227`, "A cada 20 famílias pagantes **pelo código**".

### 2.2 A fonte da verdade e quem calcula

- O `institutions` sabe quem está inscrito em cada instituição: `enrollments` com `status in ('confirmada','aguardando_crianca')`, a mesma lista da elegibilidade do Lote 15 (`CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES`, `core/src/institutions/index.ts:827`). Sabe também de onde veio o plano de cada inscrição (`enrollment_plans`).
- O `members` sabe quem paga agora: as matrículas ativas. Ele responde só "destas contas, quais pagam o plano pelo código" pela rota interna nova `POST /members/internal/families/code-plan-payers` (seção 7.2).
- Quem soma é o `institutions`, no papel da EQUIPE (`withStaff`, `tenant.ts:47-52`). O resultado vira **um número por instituição** na tabela `courtesy_counts` (seção 5). A resposta do members (os ids das contas que pagam) vive só na memória do ciclo e nunca é gravada nem registrada no log.
- Por que o members e não o funil: o members tem a matrícula ativa, e uma consulta resolve 500 contas. O funil precisaria ler o payments e o catálogo conta a conta (`readFamilyPlanFacts` do Lote 15).

### 2.3 Uma família conta para uma instituição só (regra adotada 44)

Função pura `attributeCodePlanPayers` no core. A conta pagante conta:
1. para a instituição da inscrição elegível mais antiga (`confirmed_at`, depois o id) que tem a linha `enrollment_plans.plan_source = 'pagamento'`, ou seja, o código por onde ela pagou (regra 13 do Lote 14 e seção 4.6 do contrato do Lote 14);
2. senão, para a instituição da inscrição elegível mais antiga (troca de R$ 97 para o código, renovação ou pagamento de antes da inscrição; ressalva do Lote 15, seção 7).

Com isso:
- a inscrição encerrada tira a família da contagem daquela instituição;
- dois filhos da mesma conta contam uma vez;
- a família que paga e não tem inscrição elegível não conta em lugar nenhum.

A atribuição precisa ver TODAS as inscrições elegíveis da conta, de todas as instituições, por isso a contagem é global (6.7).

### 2.4 Quando conta e o que a instituição vê (regra adotada 45)

- O ciclo conta **uma vez por dia**: na primeira volta depois da meia-noite de São Paulo, quando o `counted_on` mais recente é anterior a hoje. A equipe pode pedir "Contar de novo agora" no Admin.
- A instituição vê só `payingFamilies` e `countedOn` ("Contagem de 3 de dezembro"). Não vê histórico nem variação, nem nada por inscrição.
- Contar uma vez por dia e não mostrar histórico diminui a leitura do número contra a lista de inscritos (risco 11.1).

---

## 3. A cortesia

### 3.1 Vagas e ordem

- **Vagas** = `courtesySlots(pagantes) = min(floor(pagantes / 20), 50)`.
- Indicar exige ao menos uma vaga livre: o número de cortesias ABERTAS (`indicada` ou `ativa`) menor que as vagas.
- Cada cortesia ocupa um número de vaga (`slot`, de 1 a 50). A nova pega o menor número livre. O índice único parcial `(institution_id, slot)` das abertas segura duas indicações ao mesmo tempo: a segunda relê e é recusada (`COURTESY_NO_SLOT`).
- **Renovação** (regra adotada 49): entre as cortesias `ativa` da instituição, em ordem de `slot`, a k-ésima renova enquanto houver `20·k` pagantes.

### 3.2 O ciclo de vida

```
indicada ──a família aceita (aceite completo)───────────────► ativa
indicada ──a instituição ou a equipe cancela────────────────► cancelada (motivo cancelada)
indicada ──30 dias sem aceite──────────────────────────────► cancelada (motivo prazo)
indicada ──a inscrição do aceite foi cancelada no meio───────► cancelada (motivo inscricao)
ativa ──no fim do mês liberado, sem renovar─────────────────► encerrada (contagem | parada | inscricao | instituicao)
ativa ──renova────────────────────────────────────────────► ativa (mês liberado seguinte)
```

- `indicada`: a instituição (ou a equipe a pedido dela) indicou a família pelo e-mail do responsável e pelo nome da criança. Antes do aceite, conta e inscrição podem estar vazias. Durante o aceite elas ficam presas à cortesia, e o primeiro mês pode já estar liberado (6.6).
- `ativa`: aceita, com o mês liberado (`granted_month`) e a validade (`access_until`).
- `encerrada` e `cancelada`: finais. A vaga volta a ficar livre.

### 3.3 Indicar (regra adotada 46)

- **Quem indica:** a gestão (escola) ou a coordenação (clínica e parceira), pelo vínculo (regra adotada 55). A equipe indica no Admin a pedido da instituição, com motivo registrado.
- **O que vai na indicação:** `{ email, childName }`. O e-mail passa pelo `normalizeInvitationEmail` (`core/src/institutions/index.ts:433`); o nome, pelo `normalizeChildName` (`:715`). Sem nascimento: a família cadastra ou escolhe a criança no aceite.
- **Exige:**
  - a instituição vendendo pelo código, `institutionSellsCodePlan` (`:459`): em uso e com `codigo`;
  - um código ativo da instituição, que dá o link do e-mail; com mais de um, o mais antigo (regra adotada 56);
  - uma vaga livre;
  - nenhuma cortesia aberta para o mesmo e-mail nesta instituição (índice único parcial).
- **Efeito:** grava a `indicada` pelo espaço da instituição (`withInstitution`, `tenant.ts:29-40`) e manda o e-mail `institutions-courtesy-invite` (seção 10.4) com o link `${KIDS_COMMUNITY_URL}/codigo/<CÓDIGO>`. A chave de idempotência é `institutions-courtesy-invite:<cortesia>`. Se o e-mail falhar, a indicação fica de pé e a resposta traz `emailSent: false`, como no convite do Lote 11.
- **Família ligada a outra instituição:** a cortesia é indicada mesmo assim. Cada instituição gasta a vaga dela (regra adotada 52). Recusar contaria à instituição que a família tem vínculo com outra, e o vínculo com uma clínica é dado sensível (regra 12).

### 3.4 O aceite da família (`/pais/codigo/[codigo]`)

O caminho é o da inscrição do Lote 14 (seção 2 do contrato dele), com o passo do pagamento trocado.

1. A família abre o link, entra ou cria a conta no Kids e chega a `/pais/codigo/<CÓDIGO>`.
2. As opções (`GET /institutions/enrollments/options`) devolvem `courtesy: { id, childName }` quando há uma `indicada` nesta instituição para o e-mail da conta. O e-mail vem do `x-auth-user-email`, que a borda injeta no responsável do Kids (o token do aluno não leva e-mail: `auth/.../jose-token-issuer.ts:44-52`).
3. Criança nova, ou inscrição esperando o pagamento: o passo "Pagamento" vira "Plano de cortesia", com o botão "Inscrever <nome> com a cortesia". O botão grava a inscrição pelo `POST /institutions/enrollments` de sempre e depois chama `POST /institutions/enrollments/:id/courtesy`.
4. Criança já inscrita aqui (`confirmada` ou `aguardando_crianca`): o bloco "Plano de cortesia <De inst>" mostra "Usar a cortesia na inscrição de <nome>", que chama a mesma rota.
5. O serviço faz o aceite (6.6): prende a cortesia à conta e à inscrição, libera o mês corrente no members, confirma a inscrição nova pelo caminho do Lote 14 (cria o perfil, que agora cabe no teto 2, e o vínculo `aluno`) e marca `ativa`. A tela vai à B4 (`/pais/inscricao/<id>`).

**A família que já paga também aceita** (regra adotada 53). Nada é cancelado. A tela avisa que ela pode cancelar o plano pago em Conta, na tela Planos. Recusar contaria à instituição que a família paga.

### 3.5 O que a família recebe (regra adotada 47)

- **O plano pelo código mensal da CONTA:** a oferta `plano-familia-codigo-mensal` (`CODE_PLAN_DEFAULT_OFFER_SLUG`, `core/src/family-tier/index.ts:199`), concedida pelo `grant-manual` no modo oferta, com a mesma lista de matrículas de uma compra:
  - os cursos Kids com os cursos para pais;
  - Estúdio, Pensa, Pinta e Molda;
  - `maxProfiles: 2`.
- **Até 2 crianças,** como o plano pago. O acesso é da conta até o Lote 29 (decisão para a Helena, seção 15).
- **Validade:** do mês liberado, até `courtesyAccessUntil(mês)` = 00:00 de São Paulo do dia 1º do mês seguinte, mais 2 dias de folga (`COURTESY_GRACE_DAYS`) para a rotina. A tela e os e-mails mostram o último dia do mês (`courtesyLastDay`).

### 3.6 A liberação pelo `grant-manual`

- **Rota que já existe:** `POST /members/webhooks/grant-manual` (`members/src/interfaces/http/routes/webhooks.routes.ts:171-264`), corpo `GrantManualWebhookBody` modo `offer` (`members/src/interfaces/http/dtos.ts:419-429`). O serviço é o `GrantManualEntitlementService.grantByOffer` (`members/src/application/grant-manual-entitlement/grant-manual-entitlement.service.ts:196-296`), que congela o retrato da oferta igual a uma compra, com `sourceKind: 'manual'`.
- **Corpo do `institutions`:**
  ```json
  { "mode": "offer", "userId": "<conta>", "offerRef": "plano-familia-codigo-mensal",
    "expiresAt": "<courtesyAccessUntil(mês)>", "sourceId": "institution:<instituição>:cortesia:<cortesia>:<AAAA-MM>" }
  ```
  com `x-delivery-id: institution-courtesy:<cortesia>:<AAAA-MM>`, assinado na mensagem canônica (como o referrals faz, `referrals/src/infrastructure/gateways/gateway.client.ts:66-91`).
- **`sourceId` com a cortesia e o mês, e não o perfil** (regra adotada 48). A criança nova só ganha perfil DEPOIS do plano (a conta sem plano tem teto 0, regra adotada 12). E o mês faz cada renovação ser uma concessão nova e idempotente: a chave do members é `manual:<conta>:<produto>:<sourceId>` (`:567-570`). Com um `sourceId` fixo, a segunda concessão devolveria a matrícula do mês anterior sem estender (`grantMany`, `:536-541`), e a vencida daria 409. Por isso o members não muda.
- **Tamanho:** o `sourceId` tem 102 caracteres, abaixo do teto de 120 (`dtos.ts:416`). O prefixo `institution:` continua valendo para a régua do degrau.
- **Respostas:**
  - 200 `{ok, granted}` ou `{ok, deduped}`: liberada;
  - 409 `ENTITLEMENT_CONFLICT` (alguém revogou a matrícula daquele mês no Admin do members): recusa definitiva daquele mês, com `logger.error`;
  - 502, 503, outro 5xx e rede: tentar de novo no próximo ciclo.

### 3.7 Renovação e fim (regras adotadas 49, 50 e 51)

O ciclo diário renova a `ativa` nos **últimos 5 dias do mês liberado** (`COURTESY_RENEWAL_WINDOW_DAYS`), com a contagem de HOJE, quando tudo isto vale:
- a renovação não foi parada (`renewal_stopped_at` nulo);
- a instituição está `em_uso` ou `pausada` e tem o modo `codigo` (pausada continua renovando, encerrada não);
- a inscrição da cortesia continua `confirmada` ou `aguardando_crianca`;
- a posição dela entre as ativas, em ordem de `slot`, é ≤ vagas.

A régua pura é `courtesyRenewalDecision` (12.3):
- **Tudo certo:** libera o mês seguinte. Com o ciclo parado por dias, libera o mês corrente e pula os perdidos.
- **Sem renovar no último dia do mês liberado:** manda uma vez o e-mail `institutions-courtesy-ending` (10.4) e grava `ending_notified_at`.
- **`access_until` passou sem renovação:** marca `encerrada` com o motivo, na ordem `parada`, `instituicao`, `inscricao`, `contagem`. Nada é revogado: as matrículas vencem sozinhas pela validade (`expireLapsed` do members). **Nada é cortado no meio do mês.**
- **Parar a renovação:** a instituição ou a equipe grava `renewal_stopped_at`. A cortesia vale até o fim do mês e a vaga só volta depois. Cancelar existe só para a `indicada`.
- **A contagem volta a 20 depois do fim:** a vaga reaparece e a instituição indica de novo (a mesma família, se quiser).

### 3.8 O degrau da família, o Arquipélago, o ranking e o Mural

- A cortesia tem `sourceId` `institution:` e oferta do plano pelo código. A régua do lote 12 a classifica como `instituicao` (`familyTierOrigin`, `core/src/family-tier/index.ts:136-155`, confere o prefixo primeiro). O espelho SQL faz o mesmo (`members/.../gamification.repository.ts:158-180`, `notLike(sourceId, 'institution:%')`).
- Efeito, igual ao do plano pelo código (regra 1):
  - Arquipélago fechado (motivo `publico-desligado`);
  - ranking e liga gerais com 403 `RANKING_NOT_IN_PLAN`;
  - publicação no Mural dos Criadores fechada (`fullPlan: false`).
  Qualquer outra matrícula `outra` da conta mantém tudo, porque a trava é negativa.
- ⚠️ **Lote 29:** "a liberação da escola contribui com zero perfis" e "manual sem oferta com a chave-mestra = Comunidade" precisam distinguir a cortesia (`institution:<id>:cortesia:`) da vaga paga pela escola (`institution:<id>:<perfil>`). O core ganha `institutionEntitlementOrigin` para isso (12.3).
- **Os e-mails do members não alcançam a cortesia** (conferido): o lembrete de renovação só lê `source_kind = 'payment'` (`renewal-reminder.repository.ts:73`), o `code-plan-ended` exige assinatura ou a oferta de 6 meses (`:537` e `:549-556`), os lembretes de curso só leem `course` pago ou presente, e os avisos de fim só leem presente e Comunidade.

### 3.9 "Já tem o plano"? O `activeFamilyPlan` e a tela Planos (regra adotada 54)

- **`activeFamilyPlan`** (`core/src/family-tier/index.ts:230-254`, lote 14): a cortesia tem oferta com SKU `plano-familia-codigo`, então conta como **plano pelo código ativo**. A família inscreve outros filhos sem pagar (regra 19, caso c do Lote 14). O mini checkout recusa outro plano do grupo com `FAMILY_PLAN_ACTIVE` e a trava do grupo. Nada muda nessa função para a cortesia.
- **`resolveFamilyPlanCurrent`** (`core/src/family-plan/index.ts:599-713`, Lote 15): sem mudança, a cortesia cairia em `byOneTimeOffer` (`:643-647`) e a tela Planos a trataria como "plano pago adiantado". Ofereceria pedido guardado e falaria "Você paga". O lote corrige assim:
  1. o members expõe a origem de cada matrícula em `/members/commerce/access` (`origin`, seção 7.1);
  2. o funil guarda `origin` (seção 9.2);
  3. o core trata o item `origin: 'institution-courtesy'` como **plano liberado**: sem plano pago e sem a Comunidade da equipe, o estado é `{ state: 'manual', sku: 'plano-familia-codigo', courtesy: { accessUntil } }`. O plano pago vence, como já vence o manual.
- **Efeito na tela Planos:** a régua devolve `not-allowed`/`manual-plan` para todo alvo (`planTargetQuote`, `:454`). A troca é pelo Atendimento, como na regra adotada 35. A Conta diz "Plano de cortesia da instituição".

---

## 4. Decisão de onde a E6 mora (regra adotada 42)

- **API pronta agora:** as rotas do espaço da instituição (seção 6.8) são o primeiro caminho de quem trabalha na instituição. Elas autorizam pelo vínculo do cabeçalho `x-auth-institutions`, porque o espaço vem do vínculo e nunca do navegador (regra 14.1), e conferem o vínculo na hora nas escritas.
- **Tela no Admin agora:** o bloco "Plano de cortesia" fica na página da instituição (`admin/src/app/admin/instituicoes/[id]/`). A equipe indica a pedido da instituição, com motivo, e cada indicação vira uma entrada da equipe (`recordStaffEntry`, `institution.repository.ts:177`).
- **Por quê:** a área das instituições (o casco da E6, o login e o menu por vínculo) é do Lote 19. A primeira clínica (10 a 20 crianças a partir de março) não chega a 20 pagantes antes dele. E a A7 já põe a contagem das cortesias no Admin. O Lote 19 só desenha a E6 sobre estas rotas.

---

## 5. Banco (schema `institutions`)

Primeiro `db:generate` (`0005_courtesies`), depois `db:generate --custom` (`0006_courtesies_rls`). O vocabulário vai em texto com CHECK gerado das listas do core (`sqlList`, `schema.ts:31-33`).

### 5.1 Mudanças em tabelas que já existem

- **`enrollments`:** índice único `enrollments_id_institution_uq (id, institution_id)`. É o alvo da FK composta da cortesia: a cortesia de A nunca aponta para a inscrição de B, nem pelo papel da equipe. A FK ignora RLS, e por isso a FK é composta.
- **`enrollment_plans`:** `ENROLLMENT_PLAN_SOURCES` ganha `'cortesia'` (`core/src/institutions/index.ts:621`). O `db:generate` troca o CHECK `enrollment_plans_source_check` por um mais largo (as linhas antigas passam). Confira que o SQL só faz o drop e o add do CHECK. O `enrollment_plans_lead_check` não muda: a cortesia não tem lead.

### 5.2 Tabelas novas

**`courtesy_counts`** (a contagem do dia; o espaço só LÊ):

| Coluna | Tipo | Regra |
|---|---|---|
| `institution_id` | uuid pk | FK `institutions` em cascata |
| `paying_families` | integer not null default 0 | CHECK `>= 0` |
| `counted_on` | date not null | o dia de São Paulo |
| `counted_at` | timestamptz not null default now() | |

**`courtesies`** (cada cortesia):

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid pk | `defaultRandom` |
| `institution_id` | uuid not null | FK `institutions` em cascata |
| `slot` | smallint not null | CHECK 1 a `COURTESY_MAX_SLOTS` (50) |
| `status` | text not null default `'indicada'` | CHECK em `COURTESY_STATUSES` |
| `email` | varchar(254) not null | CHECK `email = lower(email) and position('@' in email) > 1` |
| `child_name` | varchar(80) not null | o nome que a instituição escreveu; CHECK `char_length(btrim(child_name)) >= 3` |
| `indicated_via` | text not null | CHECK em `COURTESY_INDICATED_VIA` (`instituicao`, `equipe`) |
| `indicated_by` | uuid not null | a conta de quem indicou |
| `indicated_by_name` | varchar(160) null | retrato do nome |
| `indicated_at` | timestamptz not null default now() | |
| `invite_expires_at` | timestamptz not null | `indicated_at` + 30 dias |
| `account_id` | uuid null | presa no aceite |
| `enrollment_id` | uuid null | FK composta `(enrollment_id, institution_id)` → `enrollments (id, institution_id)` em cascata |
| `accepted_at` | timestamptz null | |
| `granted_month` | varchar(7) null | CHECK `~ '^\d{4}-(0[1-9]\|1[0-2])$'` |
| `access_until` | timestamptz null | a validade do último mês liberado |
| `renewal_stopped_at` | timestamptz null | |
| `renewal_stopped_by` | uuid null | |
| `ending_notified_at` | timestamptz null | |
| `ended_at` | timestamptz null | |
| `ended_reason` | text null | CHECK em `COURTESY_END_REASONS` |
| `created_at`, `updated_at` | timestamptz not null default now() | |

CHECKs de regra:
- `courtesies_active_check`: `status <> 'ativa' or (account_id, enrollment_id, accepted_at, granted_month, access_until is not null)`;
- `courtesies_ended_check`: `(status in ('encerrada','cancelada')) = (ended_at is not null and ended_reason is not null)`;
- `courtesies_granted_check`: `(granted_month is null) = (access_until is null)`.

Índices:
- os únicos parciais das ABERTAS (`status in ('indicada','ativa')`): `courtesies_open_slot_uq (institution_id, slot)`, `courtesies_open_email_uq (institution_id, email)`, `courtesies_open_account_uq (institution_id, account_id) where account_id is not null` e `courtesies_open_enrollment_uq (enrollment_id) where enrollment_id is not null`;
- `courtesies_institution_idx (institution_id, indicated_at)`;
- `courtesies_cycle_idx (status, access_until)`.

**`courtesy_grants`** (cada mês liberado; **só a equipe**, o espaço não tem permissão):

| Coluna | Tipo | Regra |
|---|---|---|
| `courtesy_id` | uuid not null | FK `courtesies` em cascata |
| `institution_id` | uuid not null | FK `institutions` em cascata |
| `month` | varchar(7) not null | CHECK do formato |
| `source_id` | varchar(120) not null | o `sourceId` mandado ao members |
| `delivery_id` | varchar(120) not null | |
| `expires_at` | timestamptz not null | |
| `status` | text not null default `'pendente'` | CHECK em `COURTESY_GRANT_STATUSES` (`pendente`, `liberada`, `recusada`) |
| `attempts` | integer not null default 0 | |
| `last_status` | integer null | o último HTTP |
| `granted_at` | timestamptz null | CHECK `(status = 'liberada') = (granted_at is not null)` |
| `created_at`, `updated_at` | timestamptz not null default now() | |

PK `(courtesy_id, month)`: um mês é liberado uma vez só, também entre réplicas.

### 5.3 RLS (`0006_courtesies_rls.sql`, molde da `0004_enrollments_rls.sql:1-36`)

Nas três tabelas: `ENABLE` e `FORCE ROW LEVEL SECURITY`, a política `*_tenant_isolation` com `institution_id = nullif(current_setting('app.institution_id', true), '')::uuid` em USING e WITH CHECK, e a `*_staff_all` com `USING (true) WITH CHECK (true)`.

Permissões do espaço:
- `GRANT SELECT ON courtesy_counts TO institutions_tenant`;
- `GRANT SELECT, INSERT, UPDATE ON courtesies TO institutions_tenant`;
- **nenhum GRANT em `courtesy_grants`** (como `enrollment_plans`).

A equipe já ganha as três pelo `ALTER DEFAULT PRIVILEGES` da `0001`. O primeiro teste da bateria (`tests/db/isolation.test.ts:192-220`) reprova tabela sem FORCE ou sem as duas políticas.

---

## 6. Serviço `institutions`

### 6.1 Domínio e portas (`src/domain/courtesy.ts`, novo)

- Os registros `CourtesyRecord`, `CourtesyGrantRecord` e `CourtesyCountRecord`.
- Os erros da seção 6.10.
- As portas:
  - `CourtesyRepository` (papel da equipe: contagem, ciclo, Admin e família filtrada por e-mail ou conta);
  - `CourtesyTenantRepository` (espaço de UMA instituição: ler a contagem e as cortesias, indicar, cancelar e parar).
- ⚠️ Registrar no `CLAUDE.md`: o repositório do espaço não filtra por `institution_id`, porque quem filtra é a política (`institution.repository.ts`, molde do Lote 9). As leituras da família pelo papel da equipe filtram SEMPRE por `institution_id` e pelo e-mail ou conta da sessão: é filtro de autorização.

### 6.2 Repositório (`src/infrastructure/persistence/drizzle/courtesy.repository.ts`, novo)

Usa só `withInstitution` ou `withStaff` (`tenant.ts:29-52`), cada passo numa transação curta, nenhuma chamada HTTP dentro.

- **Espaço:** `countView()`, `list()` (as abertas e as 10 últimas fechadas), `insertIndicated(...)` (o menor `slot` livre ≤ vagas, numa transação; um conflito no único parcial vira `CourtesyConflictError`), `cancel(id)` (`where status = 'indicada'`) e `stopRenewal(id, actor)` (`where status = 'ativa' and renewal_stopped_at is null`).
- **Equipe e sistema:**
  - `listPayerCandidates(afterAccountId, accountLimit)`: as inscrições elegíveis de até 500 contas, com `paid_here = exists(enrollment_plans pagamento)`, por cursor de conta;
  - `writeCounts(map, countedOn)`: upsert de cada instituição com `codigo`, zero quando não tem pagante;
  - `latestCountedOn()`;
  - `findIndicatedFor(institutionId, email)`;
  - `bind(courtesyId, accountId, enrollmentId)`: `where status = 'indicada'` e conta e inscrição ainda vazias ou as mesmas;
  - `ensureGrantRow(courtesy, month, expiresAt)`: insert com `on conflict do nothing`;
  - `markGrant(...)`;
  - `activate(courtesyId)`;
  - `listCycleWork(now)`: cortesias abertas com a inscrição, a instituição, a contagem e a posição (`dense_rank() over (partition by institution_id order by slot)` entre as `ativa`);
  - `markEndingNotified`, `end(id, reason)`, `expireInvites(now)`, `adminView(institutionId)`.
- **Inscrição** (`enrollment.repository.ts`):
  - `writePlan` (`:104-165`) ganha o ramo `cortesia`: insert com `on conflict do nothing`, igual ao `plano-existente`;
  - o `pagamento` passa a vencer também a `cortesia`: a troca de `:155-160` vale para `plan_source in ('plano-existente','cortesia')`. Assim a família que paga depois volta a contar pela instituição onde pagou.

### 6.3 Identidade (`src/interfaces/http/auth.ts`)

- **`familyAccount`** (`:95-116`) passa a devolver também `email: string | null`, com o `x-auth-user-email` decodificado (`decodeIdentityHeader`, `:34-41`) e normalizado (`normalizeInvitationEmail`).
- **`institutionManager(headers, institutionId, { write })`**, novo:
  - exige `x-auth-user-id` e `x-auth-user-status = active`;
  - recusa a sessão de perfil (`x-auth-account-id`), o Kids (`x-auth-kids-context`), o computador do Marketing e, com `write`, o suporte (`x-auth-impersonator-id`). A sessão de suporte nem leva vínculo (auth, lote 10);
  - lê o `x-auth-institutions` com `parseInstitutionLinksHeader` (`core/src/institutions/index.ts:326`) e exige uma entrada com `i = institutionId` e papel em `COURTESY_STAFF_ROLES` (`gestao`, `coordenacao`); senão 403 "Esta parte é da gestão ou da coordenação da instituição.";
  - nas escritas, o serviço confere o vínculo na hora pelo `GET /auth/internal/institution-links/check?subjectId=&institutionId=&role=&subjectKind=account` (rota que já existe, `auth-internal-institution-links-check`, já no `allowedRouteIds`). `active: false` dá 403; auth fora dá 502. Tirar o acesso vale na hora para escrever e em até 15 minutos para ler.
- **`requireInstitutionsConsumer`:** não precisa. As rotas novas do espaço e da equipe usam JWT; as S2S são chamadas FEITAS pelo serviço.

### 6.4 Cliente da borda (`src/infrastructure/gateways/gateway.client.ts` e a interface em `domain/invitation.ts:99-136`)

- **`post`** (`:33-78`) aceita `deliveryId?`: entra no `canonicalHmacMessage` e vai no `x-delivery-id`.
- **`get(path, query)`**, novo: assina o pathname sem a query e o corpo vazio.
- **Métodos novos:**
  - `grantCourtesy({ accountId, sourceId, expiresAt, deliveryId })`: `POST /members/webhooks/grant-manual` com o corpo da 3.6;
  - `codePlanPayers(accountIds)`: `POST /members/internal/families/code-plan-payers`;
  - `checkStaffLink({ userId, institutionId, role })`: GET da checagem.
- **O cliente nulo** (`:142-154`) ganha os três, que dão 502.
- Rede e tempo esgotado continuam virando 502 e 504, nunca exceção. `S2S_TIMEOUT_MS` continua em 5 s.

### 6.5 Serviço (`src/application/institution-courtesy.service.ts`, novo)

- `spaceView(institutionId)` e `adminView(institutionId)`: as views da seção 12.3.
- `indicate(institutionId, input, actor)`: 3.3, com o e-mail mandado depois da transação.
- `staffIndicate(institutionId, input & { reason }, staffActor)`: registra a entrada da equipe com o motivo (`recordStaffEntry`) e indica com `indicated_via: 'equipe'`.
- `cancel(institutionId, courtesyId, actor)` e `stop(institutionId, courtesyId, actor)`.
- `familyOffer(institutionId, account)`: o `courtesy` das opções.
- `accept(enrollmentId, account)`: 6.6.
- `recount()` e `runCycle(now)`: 6.7.

**Inscrição** (`institution-enrollment.service.ts`):
- o miolo de `confirm` (`:643-759`) vira `confirmWithPlan(enrollmentId, accountId, plan)`, chamado pelo `confirm` do funil e pelo aceite da cortesia;
- `plan()` (`:618-635`) recusa `cortesia` vindo do funil, com `FUNNEL_ENROLLMENT_PLAN_SOURCES`, porque o funil nunca cria cortesia;
- `options` (`:284-320`) recebe a conta com e-mail e devolve `courtesy`.

### 6.6 O aceite (idempotente; nenhuma chamada HTTP dentro de transação)

1. Lê a inscrição da conta (`findForAccount`). Se não existe, 404 `ENROLLMENT_NOT_FOUND`. Se está `cancelada` ou `encerrada`, 409 `ENROLLMENT_UNAVAILABLE`.
2. Procura a cortesia da instituição da inscrição para o e-mail da sessão. Sem e-mail, ou sem `indicada`, dá 404 `COURTESY_NOT_FOUND`. Se a cortesia já está `ativa` nesta inscrição, responde a view da inscrição (repetição).
3. A instituição precisa estar em uso e com `codigo`; senão 409 `COURTESY_UNAVAILABLE`.
4. Prende a cortesia (`bind`) à conta e à inscrição. Se ela já está presa a outra inscrição da conta, 409 `COURTESY_TAKEN`.
5. Libera o mês corrente (`courtesyMonthOf(now)`): linha `pendente`, `grantCourtesy`, marca `liberada` e grava `granted_month` e `access_until` na cortesia. Um 5xx ou rede dá 502 `UPSTREAM_ERROR`: a cortesia fica `indicada` e presa, e o ciclo termina sozinho.
6. A inscrição em `aguardando_pagamento` passa pelo `confirmWithPlan` com `{ source: 'cortesia', sku: 'plano-familia-codigo', offerSlug: 'plano-familia-codigo-mensal', leadId: null }`. `confirmada` ou `aguardando_crianca` são sucesso; 502 sobe. A inscrição já confirmada não chama nada.
7. `activate`: `status = 'ativa'` e `accepted_at`.

Log `institutions.courtesy.accepted`, sem PII. Se a inscrição presa for cancelada no meio, o ciclo passa a cortesia para `cancelada` (`inscricao`), e o mês já liberado vale até o fim.

### 6.7 O ciclo (`src/application/courtesy-cycle.ts`, novo)

- **Ligado no `composition-root.ts`** (`:29-97`): primeira volta 30 s depois do boot e depois a cada `COURTESY_CYCLE_INTERVAL_MS` (15 min). `0` desliga, e com `NODE_ENV=test` ele não sobe. O timer é `unref()` e o `stop()` limpa antes de fechar a conexão.
- **Várias réplicas:** lock de SESSÃO numa conexão reservada, com cópia do `withSessionAdvisoryLock` do members (`members/src/infrastructure/persistence/drizzle/session-advisory-lock.ts:1-35`) para `institutions/src/infrastructure/persistence/drizzle/session-advisory-lock.ts`. A chave é `'1616000000000016'`; confira com `git grep` que nenhuma outra a usa. Lock de transação não serve, porque o ciclo faz HTTP. Cada passo também é idempotente sozinho: escrita condicional, a PK do mês e a idempotência do members.
- **Passos, em ordem** (cada um no próprio `try`):
  1. **Contagem do dia,** quando `latestCountedOn() < hoje` ou nunca houve: candidatos em páginas de 500 contas, o members para cada página (uma falha aborta a contagem e fica a de ontem, com `logger.error`), `attributeCodePlanPayers` e `writeCounts`. O log `institutions.courtesy.counted` leva `{ institutions, payingFamilies }` e nenhum id de conta.
  2. **Indicações vencidas** (`invite_expires_at < now`, sem conta presa): `cancelada`, motivo `prazo`.
  3. **Aceites pendentes** (`indicada` com inscrição presa): repete 6.6 a partir do passo 5. Se a inscrição presa foi cancelada: `cancelada`, motivo `inscricao`.
  4. **Liberações pendentes** (`courtesy_grants.pendente`): tenta de novo. Da 3ª tentativa em diante, `logger.error` (o Sentry pega).
  5. **Renovação, aviso e fim** das `ativa`: `courtesyRenewalDecision` (3.7).
- **"Contar de novo agora" (Admin):** `recount()` tenta o mesmo lock. Ocupado dá 409 `COURTESY_COUNT_BUSY`; senão roda o passo 1 na hora e devolve a view.

### 6.8 Rotas (todas exigem o `x-internal-token`, `assertInternalCaller` em `auth.ts:133-141`, e respondem `private, no-store`)

**Equipe** (`src/interfaces/http/courtesy.routes.ts`, prefixo `/institutions/admin/institutions`, a mesma defesa do `admin.routes.ts:42-46`: leitura da equipe, escrita só admin):

| Rota | Corpo | Resposta |
|---|---|---|
| `GET /:id/courtesy` | | 200 `InstitutionCourtesyAdminView` |
| `POST /:id/courtesies` | `StaffIndicateCourtesyInput` | 201 `IndicateCourtesyResult` |
| `POST /:id/courtesies/:courtesyId/cancel` | `{}` | 200 `{ courtesy }` |
| `POST /:id/courtesies/:courtesyId/stop` | `{}` | 200 `{ courtesy }` |
| `POST /:id/courtesy/recount` | `{}` | 200 `InstitutionCourtesyAdminView` |

**Espaço da instituição** (mesmo arquivo, prefixo `/institutions/space/:institutionId`, autorização pelo `institutionManager`):

| Rota | Corpo | Resposta |
|---|---|---|
| `GET /courtesy` | | 200 `InstitutionCourtesyView` |
| `POST /courtesies` | `IndicateCourtesyInput` | 201 `IndicateCourtesyResult` |
| `POST /courtesies/:courtesyId/cancel` | `{}` | 200 `{ courtesy }` |
| `POST /courtesies/:courtesyId/stop` | `{}` | 200 `{ courtesy }` |

**Família** (`enrollment.routes.ts`, com `familyAccount(headers, { write: true })`):
- `POST /institutions/enrollments/:id/courtesy` `{}` → 200 `{ enrollment: InstitutionEnrollmentView }`;
- `GET /institutions/enrollments/options` (`:48-50`) passa a devolver `courtesy`.

### 6.9 Env (`src/infrastructure/config/env.ts:32-96`)

- `KIDS_COMMUNITY_URL` (url, opcional fora de produção). Em produção e na staging é obrigatória e sem loopback, no molde da `COMMUNITY_URL` (`:77-96`). Sem ela fora de produção, a indicação responde `emailSent: false` e o ciclo não manda o e-mail de fim (fica para a próxima volta).
- `COURTESY_CYCLE_INTERVAL_MS` (inteiro ≥ 0, padrão 900000).

### 6.10 Erros novos (`server.ts`, no molde do `invitationEnvelope`)

| Código | HTTP | Frase |
|---|---|---|
| `COURTESY_INVALID` | 400 | a frase da régua ("Confira o e-mail do responsável.", `CHILD_NAME_ISSUE`, "Escreva o motivo, de 10 a 500 caracteres.") |
| `COURTESY_NO_SLOT` | 409 | "Ainda não há plano de cortesia livre. Um plano chega a cada 20 famílias pagantes pelo código." |
| `COURTESY_EXISTS` | 409 | "Já existe uma indicação aberta para este e-mail." |
| `COURTESY_UNAVAILABLE` | 409 | "<Inst> não está oferecendo o plano pelo código agora." (sem código ativo: "<Inst> ainda não tem um código ativo para as famílias.") |
| `COURTESY_NOT_FOUND` | 404 | Família: "Não encontramos um plano de cortesia para o seu e-mail <Em inst>. Confira se você entrou com o e-mail que <inst> usou na indicação." Equipe e espaço: "Não encontramos esta cortesia." |
| `COURTESY_TAKEN` | 409 | "Esta cortesia já está na inscrição de outra criança da sua família." |
| `COURTESY_STATE` | 409 | "Esta indicação já foi aceita ou encerrada." (cancelar) e "Este plano de cortesia não está em uso." (parar) |
| `COURTESY_COUNT_BUSY` | 409 | "A contagem está rodando agora. Tente de novo em instantes." |

Reaproveitados: 403 `FORBIDDEN`, 401 `UNAUTHORIZED`, 404 `ENROLLMENT_NOT_FOUND`, 409 `ENROLLMENT_UNAVAILABLE`, 502 `UPSTREAM_ERROR`, 400 `VALIDATION_ERROR`.

---

## 7. Members

### 7.1 A origem da matrícula no `/members/commerce/access`

`AccessCheckService.commerceAccess` (`members/src/application/access-check/access-check.service.ts:38-59`): cada item ganha `origin: 'institution-courtesy' | 'institution' | null`, que é `institutionEntitlementOrigin(e.sourceId)` do core. Só acréscimo: o `kind` NÃO ganha valor novo. O zod do funil é `z.enum(['gift','manual','paid'])` (`funnel/src/server/member-commerce-plan-group.ts:64`), e um valor novo derrubaria toda leitura com "não conseguimos conferir". A mesma função serve à rota do responsável e à interna do funil (`members.routes.ts:358-371`).

### 7.2 Rota interna nova: `POST /members/internal/families/code-plan-payers`

- **Onde:** `members.routes.ts`, ao lado do `/internal/commerce/access` (`:358-368`), com a mesma guarda: o `internalToken` configurado e `x-consumer-id === 'institutions'` (403 senão).
- **Corpo:** `t.Object({ accountIds: t.Array(t.String({ format: 'uuid' }), { minItems: 1, maxItems: 500 }) })`.
- **Resposta:** 200 `{ payers: string[] }`, o subconjunto das contas pedidas com plano pelo código pago e ativo (2.1).
- **Serviço:** `CodePlanPayersService`, que chama `EntitlementRepository.listCodePlanPayerAccounts(accountIds, now)`, novo na porta, no Drizzle e no falso em memória.
- **SQL:**
  ```sql
  select distinct e.user_id from members.entitlements e
   where e.user_id = any($1::uuid[]) and e.status = 'active'
     and (e.expires_at is null or e.expires_at > $2)
     and e.source_kind in ('payment','subscription')
     and e.source_id not like 'institution:%'
     and jsonb_typeof(e.snapshot -> 'offerSlug') = 'string'
     and (e.snapshot ->> 'offerSlug' = 'plano-familia-codigo'
          or left(e.snapshot ->> 'offerSlug', length('plano-familia-codigo-')) = 'plano-familia-codigo-')
  ```
  As constantes vêm do core; prefixo por `left()`, nunca LIKE com curinga. Sem índice novo (`entitlements_user_idx`). O falso aplica `isPaidCodePlanEntitlement` do core.

### 7.3 O que NÃO muda no members

- O `grant-manual`, o `GrantManualEntitlementService`, o teto de perfis, os lembretes e as travas.
- Um teste prova que a concessão da oferta do plano pelo código pelo `grant-manual`:
  - dá teto 2 (`GetProfileAllowanceService`);
  - deixa o degrau em `instituicao` pelo `sourceId`;
  - não dispara o `code-plan-ended`.

---

## 8. Borda

Tudo do `institutions` fica no módulo opcional `api-gateway/src/infrastructure/config/institutions-routes.ts`. Sem `INSTITUTIONS_URL`, nada novo aparece.

| id | Método e caminho | Auth | Consumidores | Limite | Outros |
|---|---|---|---|---|---|
| `institutions-admin-courtesy-get` | GET `/institutions/admin/institutions/:id/courtesy` | jwt, `TEAM_ROLES` | | 120/min | token interno (`leituraDaEquipe`, `:60-66`) |
| `institutions-admin-courtesy-indicate` | POST `…/:id/courtesies` | jwt, `TEAM_ADMIN_ROLES` | | 60/min | `escritaDaEquipe` (16 KB, `audit: {}`), `timeoutMs: 15_000` |
| `institutions-admin-courtesy-cancel` | POST `…/:id/courtesies/:courtesyId/cancel` | jwt, admin | | 60/min | `audit: {}` |
| `institutions-admin-courtesy-stop` | POST `…/:id/courtesies/:courtesyId/stop` | jwt, admin | | 60/min | `audit: {}` |
| `institutions-admin-courtesy-recount` | POST `…/:id/courtesy/recount` | jwt, admin | | 10/min | `timeoutMs: 30_000` |
| `institutions-space-courtesy-get` | GET `/institutions/space/:institutionId/courtesy` | jwt, `statuses: ['active']` | | 120/min | token interno; papel conferido no serviço |
| `institutions-space-courtesy-indicate` | POST `/institutions/space/:institutionId/courtesies` | jwt, ativa | | 10/min | 4 KB, `audit: {}`, `timeoutMs: 15_000` |
| `institutions-space-courtesy-cancel` | POST `…/courtesies/:courtesyId/cancel` | jwt, ativa | | 20/min | 4 KB, `audit: {}`, `timeoutMs: 15_000` |
| `institutions-space-courtesy-stop` | POST `…/courtesies/:courtesyId/stop` | jwt, ativa | | 20/min | 4 KB, `audit: {}`, `timeoutMs: 15_000` |
| `institutions-enrollment-courtesy` | POST `/institutions/enrollments/:id/courtesy` | jwt, ativa | | 10/min | `escritaDaFamilia` (`:102-109`) com `timeoutMs: 25_000` (members, auth duas vezes) |
| `members-internal-code-plan-payers` | POST `/members/internal/families/code-plan-payers` | hmac | `institutions` | 300/min por principal | `service: 'members'`, `membersInternalTransforms`, 32 KB |

- **`members-internal-code-plan-payers` mora no módulo**, porque só existe com o serviço. `institutionsGatewayFromEnv` (`:374-417`) ganha `extra.membersTransforms`, e o `gateway.config.ts:5616-5618` passa `membersInternalTransforms` (definido em `:56`).
- **`members-webhook-grant-manual`** (`gateway.config.ts:3588-3604`): `allowedConsumers: ['referrals', 'institutions']`, com o comentário atualizado. A borda não confere se o consumidor existe, então em produção, sem o consumidor, nada muda.
- **`INSTITUTIONS_CONSUMER_ROUTE_IDS`** (`:24-31`) ganha `members-webhook-grant-manual` e `members-internal-code-plan-payers`.
- **`kids-access-policy.ts`** (`:85-88`): o POST do responsável passa a aceitar `(?:child|end|courtesy)`. O aluno continua sem nada de `/institutions/*`. `/institutions/space/*` fica fechado para os dois: a regra do responsável só casa `/institutions/enrollments…`.
- **Colisões a cobrir no `route-registry.test.ts`:** `/:id/courtesy` (GET) com `/:id/courtesies` (POST) e `/:id/courtesy/recount`; `/institutions/space/…` com `/institutions/enrollments/:id/…` (o literal do segundo segmento é outro); `/members/internal/families/code-plan-payers` com as outras internas do members.

---

## 9. Core, funil, messaging e Railway

### 9.1 Core

- `family-tier`, `family-plan`, `institutions` e `time`: a seção 12.3.
- `ENROLLMENT_PLAN_SOURCES` ganha `'cortesia'` (o CHECK muda no banco do serviço).

### 9.2 Funil (só leitura)

- `funnel/src/server/member-commerce-plan-group.ts`: o `accessSchema` (`:60-77`) e o `AccessItem` (`:80-88`) ganham `origin: z.string().nullable().optional()`. O `activeFamilyPlan` recebe o campo.
- `funnel/src/server/family-plan.ts`: o `accessSchema` (`:168-180`) e o mapeamento para `FamilyPlanAccessItem` (`:302-310`) levam `origin`.
- Nenhuma guarda muda. O `FAMILY_PLAN_ACTIVE`, a trava do grupo e o `enroll-existing-plan` já tratam a cortesia como plano pelo código ativo.

### 9.3 Messaging

- Seed `packages/messaging/scripts/seed-templates.ts`: `institutions-courtesy-invite` e `institutions-courtesy-ending` (textos na 10.4).
- O teste de cópia no molde do `tests/access-ended-copy.test.ts`.
- O contrato do serviço em `institutions/tests/unit/message-templates-contract.test.ts`.

### 9.4 Railway

`.railway/variables.ts`: `KIDS_COMMUNITY_URL` em `common.institutions` (`:503-515`), em ordem alfabética, com comentário do Lote 16. Criar no painel da staging antes do push (o Kids da staging), com `--skip-deploys`.

---

## 10. Telas e textos

Regras de sempre:
- nenhuma frase usa artigo ou pronome para a criança;
- a instituição vai por `institutionPhrase` (`<Inst>`, `<De inst>`, `<Em inst>`, `core/src/institutions/index.ts:545`);
- sem travessão, e o vocabulário da regra 16;
- singular e plural certos ("1 família pagante", "Falta 1").

As frases da contagem e da situação saem do core (`courtesyCountSentence`, `courtesyItemSentence`). O Admin e a E6 do Lote 19 escrevem igual.

### 10.1 Contagem (core, `courtesyCountSentence`)

- **Abaixo de 20:** "<n> famílias pagantes. Faltam <20 − n> para o primeiro plano de cortesia." Na E6 do Lote 19 continua com "Quando chegar a 20, você indica aqui a família da criança que vai receber." (adaptado de "você escolhe aqui a criança": a família entra pelo código, então a indicação é pelo responsável).
- **Com vagas:** "<n> famílias pagantes pelo código. <Inst> tem <k> plano de cortesia." (ou "<k> planos de cortesia"). Depois, se `k < 50`: "Faltam <m> para o próximo."
- **Data:** "Contagem de <3 de dezembro>." Sem contagem ainda: "A primeira contagem sai amanhã de manhã."
- **Rodapé:** "A instituição vê só quantas famílias pagam pelo código, nunca quem paga."

### 10.2 Admin, bloco "Plano de cortesia" (página da instituição)

- **Título:** "Plano de cortesia". A frase da contagem e o botão de contorno "Contar de novo agora".
- **Vaga livre:** "Bolsista ainda não indicado." (A7) e o botão "Indicar o bolsista", que abre um formulário com:
  - "E-mail do responsável";
  - "Como a criança é chamada";
  - "Por que a equipe está indicando" (dica: "Fica registrado. De 10 a 500 caracteres.");
  - botão "Indicar e mandar o e-mail".
  Abaixo do formulário: "A família recebe um e-mail com o link do código <De inst>. Ela entra com este e-mail e faz a inscrição sem pagar. A indicação vale por 30 dias."
- **Depois de indicar:** "Indicação feita. Mandamos o e-mail para <email>." Com `emailSent: false`: "Indicação feita, mas o e-mail não saiu. Avise a família para entrar pelo código <CÓDIGO> com o e-mail <email>."
- **Cada cortesia** (`courtesyItemSentence`):
  - `indicada`: "<nome> · esperando a família (<email>), indicada em <data>." e o botão "Cancelar a indicação";
  - `ativa`: "<nome curto da criança inscrita> · em uso desde <data>, vale até <último dia>." Renovando: "Renova no fim do mês enquanto houver <20·k> famílias pagantes." Sem renovar: "Não será renovado: termina em <último dia>." Botão "Parar a renovação", com a janela "Parar a renovação do plano de cortesia de <nome>?" / "O plano vale até <último dia> e não é renovado. Depois disso, a vaga volta e dá para indicar outra família." e os botões "Parar a renovação" e "Voltar";
  - `encerrada`: "<nome> · encerrado em <data>." com o motivo: "a contagem ficou abaixo de <20·k>", "a renovação foi parada", "a inscrição foi encerrada" ou "a instituição deixou de oferecer o plano pelo código";
  - `cancelada`: "<nome> · indicação cancelada em <data>." ("a família não aceitou em 30 dias" quando foi o prazo).
- **Só no Admin:** quem indicou (instituição ou equipe, com o nome), os meses liberados e a última falha ("O members não respondeu na última tentativa.").

### 10.3 Kids, `/pais/codigo/[codigo]` (com `options.courtesy`)

- **O passo "5. Pagamento"** (escola: "2. Pagamento") vira "5. Plano de cortesia" ("2. Plano de cortesia"):
  - "<Inst> indicou a sua família para um plano de cortesia. Com ele, <nome> entra no plano da família pelo código, sem pagar."
  - "O plano de cortesia vale por mês e é renovado enquanto <inst> tiver 20 famílias pagantes pelo código. Se não for renovado, avisamos por e-mail antes de terminar. Nada é cobrado."
  - Com o plano da família PAGO ativo: "Sua família já paga o plano da família. A cortesia vale junto. Se quiser parar de pagar, cancele em Conta, na tela Planos. Nada é cancelado sem você pedir."
  - Botão: "Inscrever <nome> com a cortesia".
- **Crianças já inscritas aqui:** bloco "Plano de cortesia <De inst>" com "<Inst> indicou a sua família para um plano de cortesia." e um botão por inscrição, "Usar a cortesia na inscrição de <nome>".
- **Coluna da direita:** "O plano da família, com a cortesia <De inst>"; os itens do cartão da 7.2 do Lote 14 sem o preço e com a linha "Sem custo para a família enquanto a cortesia valer". Saem "Já tem o plano da família?", "Para onde vai o pagamento" e a letra miúda do preço.
- **Erros:** as frases da 6.10. `UPSTREAM_ERROR`: "Não foi possível liberar a cortesia agora. Tente de novo em instantes."
- **Sessão de aluno:** nada disso existe (a página é de `/pais`).

### 10.4 E-mails (seed do Messaging)

- **`institutions-courtesy-invite`** (`instituicao` = forma de sujeito, `crianca`, `email`, `link`):
  - Assunto: "<instituicao> indicou a sua família para um plano de cortesia".
  - Corpo: "Olá! <instituicao> indicou a sua família para um plano de cortesia do Sistema Zero, para <crianca>. A criança aprende a pensar criando os próprios jogos, com o plano da família pelo código, sem pagar. Para usar, abra o link, entre com a sua conta ou crie uma com este e-mail: <email>. Na inscrição, no lugar do pagamento, aparece a cortesia. A indicação vale por 30 dias." Botão: "Fazer a inscrição".
- **`institutions-courtesy-ending`** (`de_instituicao`, `crianca`, `data`, `link` = `${KIDS_COMMUNITY_URL}/login/responsavel?next=%2Fpais%2Fconta%2Fplanos`):
  - Assunto: "O plano de cortesia <de_instituicao> termina em <data>".
  - Corpo: "Olá! O plano de cortesia <de_instituicao> vale até <data> e não será renovado. Nada é cobrado. Tudo o que <crianca> criou continua guardado. Para continuar com Estúdio, Pinta, Pensa e Molda livres, você pode assinar o plano pelo código em Conta, na tela Planos." Botão: "Ver os planos".
- **Destinatário:** o `email` da cortesia (igual ao da conta no aceite; o e-mail da conta não muda pelo self-service). O nome é "Olá!", sem nome: o serviço não lê PII no auth. Idempotência: `institutions-courtesy-ending:<cortesia>:<mês>`.

### 10.5 Kids, Conta e Planos (`current.state === 'manual'` com `courtesy`)

- **`community-kids/src/lib/planos.ts`:**
  - título da Conta (`:188-189`): "Plano de cortesia da instituição. Sem cobrança. O acesso vale até <dia de accessUntil> e é renovado todo mês enquanto a instituição tiver 20 famílias pagantes pelo código.";
  - linha de cada filho (`:260`): "Entra pelo plano de cortesia.";
  - recado dos alvos (`:320-327`), constante nova `COURTESY_PLAN_MESSAGE`: "O seu plano é uma cortesia da instituição. Para trocar de plano, fale com o Atendimento."
- **`planos-client.tsx`:** o `isCurrent` (`:171-173`) usa `current.sku` também no `manual` (a cortesia marca o cartão "Plano pelo código"), e o ramo do `manual` (`:227-228`) mostra o recado da cortesia quando há `courtesy`.

---

## 11. Riscos e como cada um fecha

1. **A instituição ver quem paga.**
   - O espaço não tem permissão em `enrollment_plans` nem em `courtesy_grants` (o banco recusa com 42501).
   - `courtesy_counts` só guarda o número.
   - As views do espaço não trazem conta, plano nem pagamento.
   - A resposta do members nunca é gravada nem vai ao log.
   - A contagem é do dia e não tem histórico.
   - Resta a dedução pelo número com poucas inscritas (decisão para a Helena, seção 15) ou pela variação ao longo dos dias.
2. **Contar duas vezes.**
   - A atribuição é global e pura (`attributeCodePlanPayers`): cada conta pagante vai para UMA instituição.
   - O members devolve contas distintas.
   - Dois filhos da mesma conta contam uma vez.
   - A contagem do dia é um upsert, então duas réplicas gravam o mesmo número.
3. **Cortesia dada duas vezes.**
   - Os únicos parciais (vaga, e-mail, conta e inscrição por instituição) seguram indicação e aceite.
   - A PK `(cortesia, mês)` segura a liberação.
   - O members deduplica pelo `x-delivery-id` e pela chave `manual:…:<sourceId>`.
   - O lock de sessão segura o ciclo entre réplicas.
4. **Indicar alguém de outra instituição.**
   - O espaço só grava na instituição dele (WITH CHECK).
   - O aceite exige a inscrição da MESMA instituição da cortesia.
   - A FK composta recusa no banco, também pelo papel da equipe.
   - O vínculo do cabeçalho com outro id dá 403, conferido na hora nas escritas.
5. **A cortesia sumir sem aviso.**
   - Nada é revogado: a matrícula vale até o fim do mês mais a folga.
   - O e-mail de fim sai no último dia.
   - A Conta mostra até quando vale.
   - A instituição vê "Não será renovado".
   - Uma liberação que falha repete a cada ciclo, com alerta da 3ª tentativa em diante.
6. **Cobrar sem pedir.**
   - A cortesia nunca abre pagamento.
   - A família que paga continua pagando até cancelar (regra 4.1).
   - Um Pix antigo pago depois do aceite confirma com `pagamento` e vence a `cortesia` na linha do plano.
7. **A família com cortesia usar a tela Planos como se pagasse:** fechado pelo estado `manual` com `courtesy` (3.9).
8. **E-mail errado na indicação:** a família não acha a cortesia e a indicação vence em 30 dias. A instituição cancela e indica de novo.
9. **Members ou auth fora:** a indicação grava e o e-mail espera. O aceite responde 502 com a cortesia presa, e o ciclo termina. A contagem falha e fica a do dia anterior.
10. **O ciclo parado na virada do mês:** os 2 dias de folga cobrem a falta. Passado isso, a primeira volta libera o mês corrente.

---

## 12. Divisão para implementar

São dois agentes, sem arquivos em comum. O A faz o core primeiro: os tipos da 12.3 são a interface do B, que pode começar pelas telas com este contrato e ligar ao core quando o A avisar. Se o A ficar grande demais, members e funil podem ir para um terceiro agente: não dividem arquivo com o resto do A.

### 12.1 Agente A: core, institutions, members, api-gateway, funil, messaging e Railway

- **core:**
  - `src/family-tier/index.ts` (acréscimos no fim e o `origin` no item do `activeFamilyPlan`);
  - `src/family-plan/index.ts` (`FamilyPlanAccessItem.origin`, o `courtesy` no `manual`, o ramo da cortesia no `resolveFamilyPlanCurrent`);
  - `src/institutions/index.ts` (acréscimos no fim e a lista `ENROLLMENT_PLAN_SOURCES`);
  - `src/time/sao-paulo.ts` (`saoPauloMidnight`);
  - testes: `tests/institutions-courtesy.test.ts` (novo), os blocos do lote 16 em `tests/family-tier.test.ts` e `tests/family-plan.test.ts`, e o caso novo em `src/time/sao-paulo.test.ts`;
  - `CLAUDE.md`.
- **institutions:**
  - `schema.ts`, as migrations `0005` e `0006` com os snapshots e o journal;
  - `domain/courtesy.ts` (novo) e `domain/invitation.ts` (a interface do cliente);
  - `application/institution-courtesy.service.ts` e `application/courtesy-cycle.ts` (novos), `application/institution-enrollment.service.ts`;
  - `infrastructure/persistence/drizzle/{courtesy.repository.ts, session-advisory-lock.ts}` (novos) e `enrollment.repository.ts`;
  - `infrastructure/gateways/gateway.client.ts`, `infrastructure/config/env.ts`;
  - `interfaces/http/{courtesy.routes.ts (novo), enrollment.routes.ts, auth.ts, server.ts}`, `composition-root.ts`;
  - os testes da 13.2 e o `CLAUDE.md`.
- **members:**
  - `application/access-check/access-check.service.ts`;
  - `application/code-plan-payers/code-plan-payers.service.ts` (novo);
  - `domain/ports/entitlement-repository.port.ts`, `infrastructure/persistence/drizzle/entitlement.repository.ts`;
  - `interfaces/http/routes/members.routes.ts`, `interfaces/http/dtos.ts`, `composition-root.ts`;
  - `tests/fakes/in-memory.ts` e os testes da 13.3;
  - `CLAUDE.md`.
- **api-gateway:** `src/infrastructure/config/institutions-routes.ts`, `gateway.config.ts` (o `allowedConsumers` do `grant-manual` e o `membersTransforms` no módulo), `src/application/auth/kids-access-policy.ts`, os testes da 13.4 e o `CLAUDE.md`.
- **funil:** `src/server/member-commerce-plan-group.ts`, `src/server/family-plan.ts`, os testes e o `CLAUDE.md`.
- **messaging:** `scripts/seed-templates.ts` e o teste de cópia.
- **Railway:** `.railway/variables.ts`.

### 12.2 Agente B: Admin, member-shell e Kids

- **Admin:**
  - `src/app/admin/instituicoes/[id]/institution-courtesy.tsx` (novo) e `institution-detail-client.tsx` (põe o bloco);
  - BFF `src/app/api/admin/institutions/[id]/courtesy/route.ts` (GET), `…/courtesy/recount/route.ts`, `…/courtesies/route.ts`, `…/courtesies/[courtesyId]/cancel/route.ts` e `…/courtesies/[courtesyId]/stop/route.ts`, no molde dos `route.ts` do Lote 11;
  - `src/server/institutions.ts`, `src/lib/institutions.ts` (as frases dos erros novos);
  - teste `tests/institutions-courtesy.test.tsx` e o bloco no `tests/institutions-bff.test.ts`;
  - `CLAUDE.md`.
- **member-shell:**
  - `src/routes/institution-enrollment.ts`: `institutionEnrollmentCourtesy` (POST, repassa a `/institutions/enrollments/:id/courtesy`; a sessão de perfil e a de suporte são recusadas como nas outras escritas);
  - `src/lib/institution-enrollment.ts`: o guarda `isInstitutionEnrollmentOptionsView` (`:80-97`) aceita `courtesy` ausente, `null` ou `{ id, childName }`;
  - teste em `tests/institution-enrollment-routes.test.ts`;
  - `CLAUDE.md`.
- **Kids:**
  - `src/app/pais/codigo/[codigo]/page.tsx` e `inscricao-client.tsx` (o passo da cortesia; o "Inscrever" chama criar e depois cortesia);
  - `src/lib/codigo-inscricao.ts` (frases da 10.3);
  - atalho `src/app/api/codigo/inscricoes/[id]/cortesia/route.ts` (1 a 3 linhas, `requireParentGateAccountOnly`);
  - `src/lib/planos.ts` e `src/app/pais/conta/planos/planos-client.tsx` (10.5);
  - testes `tests/codigo-cortesia.test.tsx` (novo) e o bloco em `tests/conta-planos.test.tsx`;
  - rodar os guardas `copy-vocabulario`, `copy-sem-travessao` e `copy-sem-ia`;
  - `CLAUDE.md`.

O B não mexe em nenhum serviço e o A não mexe em nenhum app. O A fala com o B só pelas rotas da 6.8, pela borda da seção 8 e pelos tipos abaixo.

### 12.3 A interface exata

**`@sistemazero/core/time`**
```ts
/** 00:00 de São Paulo do dia `AAAA-MM-DD` (pela base de fusos, molde de `referrals/campaign-schedule.ts:35-47`). */
export function saoPauloMidnight(dayKey: string): Date
```

**`@sistemazero/core/family-tier`** (acréscimos no fim)
```ts
export const INSTITUTION_COURTESY_SOURCE_PATTERN: RegExp
// /^institution:([0-9a-f-]{36}):cortesia:([0-9a-f-]{36}):(\d{4}-(?:0[1-9]|1[0-2]))$/
export function institutionCourtesySourceId(i: { institutionId: string; courtesyId: string; month: string }): string
export function parseInstitutionCourtesySourceId(
  sourceId: string,
): { institutionId: string; courtesyId: string; month: string } | null
export const INSTITUTION_ENTITLEMENT_ORIGINS = ['institution-courtesy', 'institution'] as const
export type InstitutionEntitlementOrigin = (typeof INSTITUTION_ENTITLEMENT_ORIGINS)[number]
/** `institution-courtesy` = cortesia (lote 16); `institution` = outra origem `institution:` (as vagas do lote 29). */
export function institutionEntitlementOrigin(sourceId: string): InstitutionEntitlementOrigin | null
/** A matrícula conta como pagamento do plano pelo código (2.1)? Espelho SQL no members. */
export function isPaidCodePlanEntitlement(e: {
  sourceKind: string
  sourceId: string
  offerSlug: string | null
}): boolean
// activeFamilyPlan: o item aceita `origin?: string | null`; com `origin === 'institution'`, o ramo sem
// oferta não conta como plano (a vaga da escola do lote 29). A cortesia segue contando pelo SKU da oferta.
```

**`@sistemazero/core/family-plan`**
```ts
export interface FamilyPlanAccessItem { /* … */ origin?: string | null }
export type FamilyPlanCurrent =
  | /* … os de hoje … */
  | { state: 'manual'; sku: FamilyPlanProductSku; courtesy?: { accessUntil: string } }
// resolveFamilyPlanCurrent: item com origin 'institution-courtesy' fica FORA dos planos pagos; sem
// plano pago e sem o manual da equipe (a Comunidade), devolve
// { state: 'manual', sku: 'plano-familia-codigo', courtesy: { accessUntil: <maior expiresAt das
// matrículas da cortesia> } }. Plano pago vence; a Comunidade manual vence a cortesia. Item com
// origin 'institution' é ignorado. Cortesia sem validade = 'unknown'.
```

**`@sistemazero/core/institutions`** (acréscimos no fim; `ENROLLMENT_PLAN_SOURCES` muda)
```ts
export const ENROLLMENT_PLAN_SOURCES = ['pagamento', 'plano-existente', 'cortesia'] as const
/** O que o funil pode mandar na confirmação (a cortesia nunca vem dele). */
export const FUNNEL_ENROLLMENT_PLAN_SOURCES = ['pagamento', 'plano-existente'] as const

export const COURTESY_PAYERS_PER_SLOT = 20
export const COURTESY_MAX_SLOTS = 50
export const COURTESY_RENEWAL_WINDOW_DAYS = 5
export const COURTESY_GRACE_DAYS = 2
export const COURTESY_INVITE_TTL_DAYS = 30
export const COURTESY_STATUSES = ['indicada', 'ativa', 'encerrada', 'cancelada'] as const
export type CourtesyStatus = (typeof COURTESY_STATUSES)[number]
export const COURTESY_OPEN_STATUSES = ['indicada', 'ativa'] as const
export const COURTESY_END_REASONS = [
  'contagem', 'parada', 'inscricao', 'instituicao', 'prazo', 'cancelada',
] as const
export type CourtesyEndReason = (typeof COURTESY_END_REASONS)[number]
export const COURTESY_INDICATED_VIA = ['instituicao', 'equipe'] as const
export type CourtesyIndicatedVia = (typeof COURTESY_INDICATED_VIA)[number]
export const COURTESY_GRANT_STATUSES = ['pendente', 'liberada', 'recusada'] as const
export type CourtesyGrantStatus = (typeof COURTESY_GRANT_STATUSES)[number]
export const COURTESY_STAFF_ROLES = ['gestao', 'coordenacao'] as const

export function courtesySlots(payingFamilies: number): number // min(floor(n/20), 50)
export function courtesyMissingForNext(payingFamilies: number): number | null // null no teto
export function courtesyMonthOf(now: Date): string // AAAA-MM de São Paulo
export function nextCourtesyMonth(month: string): string
export function courtesyLastDay(month: string): string // AAAA-MM-DD
export function courtesyAccessUntil(month: string): Date // 00:00 SP do dia 1º seguinte + COURTESY_GRACE_DAYS
export function courtesyRenewalWindowOpen(month: string, now: Date): boolean // últimos 5 dias, ou depois

export interface CodePlanPayerCandidate {
  accountId: string
  institutionId: string
  enrollmentId: string
  confirmedAt: string
  paidHere: boolean // enrollment_plans.plan_source = 'pagamento'
}
/** Cada conta pagante conta para UMA instituição (2.3). Devolve instituição → número. */
export function attributeCodePlanPayers(
  candidates: readonly CodePlanPayerCandidate[],
  payers: ReadonlySet<string>,
): Map<string, number>

export type CourtesyRenewalDecision =
  | { action: 'renovar'; month: string }
  | { action: 'manter' }
  | { action: 'avisar-fim'; reason: Exclude<CourtesyEndReason, 'prazo' | 'cancelada'> }
  | { action: 'encerrar'; reason: Exclude<CourtesyEndReason, 'prazo' | 'cancelada'> }
export function courtesyRenewalDecision(input: {
  now: Date
  grantedMonth: string
  accessUntil: string
  renewalStopped: boolean
  rank: number // posição entre as ativas da instituição, pela vaga (1 = a primeira)
  payingFamilies: number
  institution: { status: InstitutionStatus; contractModes: readonly InstitutionContractMode[] }
  enrollmentStatus: InstitutionEnrollmentStatus
}): CourtesyRenewalDecision

export interface InstitutionCourtesyItemView {
  id: string
  status: CourtesyStatus
  childName: string // ativa: nome curto da criança inscrita; senão, o que foi indicado
  email: string
  indicatedVia: CourtesyIndicatedVia
  indicatedAt: string
  acceptedAt: string | null
  lastDay: string | null // AAAA-MM-DD do mês liberado
  renews: boolean
  renewalStopped: boolean
  endedAt: string | null
  endedReason: CourtesyEndReason | null
}
export interface InstitutionCourtesyView {
  institution: { id: string; name: string; kind: InstitutionKind }
  payingFamilies: number
  countedOn: string | null
  slots: number
  open: number
  canIndicate: boolean
  indicateBlocked: null | 'sem-vaga' | 'instituicao-indisponivel' | 'sem-codigo'
  courtesies: InstitutionCourtesyItemView[] // abertas + as 10 últimas fechadas
}
export interface InstitutionCourtesyAdminView extends Omit<InstitutionCourtesyView, 'courtesies'> {
  courtesies: (InstitutionCourtesyItemView & {
    indicatedByName: string | null
    grants: { month: string; status: CourtesyGrantStatus; grantedAt: string | null; attempts: number }[]
  })[]
}
export interface IndicateCourtesyInput { email: string; childName: string }
export interface StaffIndicateCourtesyInput extends IndicateCourtesyInput { reason: string }
export interface IndicateCourtesyResult { courtesy: InstitutionCourtesyItemView; emailSent: boolean }
export interface CourtesyOfferView { id: string; childName: string }
// InstitutionEnrollmentOptionsView (:767) ganha: courtesy?: CourtesyOfferView | null

export function courtesyCountSentence(input: {
  payingFamilies: number
  countedOn: string | null
  institutionName: string
}): string
export function courtesyItemSentence(item: InstitutionCourtesyItemView, payersPerRank: number): string
```

**Rotas que o B chama** (pela borda, com o JWT da pessoa): as da equipe na 6.8 (Admin) e o `POST /institutions/enrollments/:id/courtesy` (member-shell). As do espaço ficam para o Lote 19.

**BFF do Kids:**

| Rota do app | Vai para |
|---|---|
| `POST /api/codigo/inscricoes/[id]/cortesia` | `POST /institutions/enrollments/:id/courtesy` |
| `POST /api/codigo/inscricoes` (já existe) | criar ou atualizar a inscrição, antes da cortesia |

**BFF do Admin:**

| Rota do app | Vai para |
|---|---|
| `GET /api/admin/institutions/[id]/courtesy` | `GET /institutions/admin/institutions/:id/courtesy` |
| `POST /api/admin/institutions/[id]/courtesy/recount` | `POST …/:id/courtesy/recount` |
| `POST /api/admin/institutions/[id]/courtesies` | `POST …/:id/courtesies` |
| `POST /api/admin/institutions/[id]/courtesies/[courtesyId]/cancel` | `POST …/cancel` |
| `POST /api/admin/institutions/[id]/courtesies/[courtesyId]/stop` | `POST …/stop` |

Os erros passam com o código e a frase do servidor; o que não for conhecido vira a frase genérica do app.

---

## 13. Testes

**"Pronto quando": a instituição vê quantas famílias pagam (nunca quem paga o quê) e indica o bolsista.**

### 13.1 Core

- `courtesySlots` e `courtesyMissingForNext` (0, 19, 20, 39, 40, o teto 50).
- `attributeCodePlanPayers`:
  - a família que pagou em X e tem inscrição em Y conta só em X;
  - sem `paidHere`, conta na inscrição mais antiga;
  - inscrição encerrada fora;
  - dois filhos da mesma conta contam uma vez;
  - conta que não paga fica fora;
  - nenhuma conta aparece em duas instituições (propriedade sobre entradas aleatórias).
- O mês de São Paulo: 23h30 do último dia ainda é o mês velho, 00h05 do dia 1º é o novo, e dezembro vira janeiro. `courtesyAccessUntil` e `courtesyLastDay`.
- `courtesyRenewalDecision` em tabela, uma linha por caso: janela fechada, janela aberta, cada motivo na ordem, a posição acima das vagas, pausada renova, encerrada não, o ciclo atrasado libera o mês corrente, depois da validade encerra.
- `institutionCourtesySourceId` e o parse fazem ida e volta. `institutionEntitlementOrigin` e `isPaidCodePlanEntitlement`: mensal, 6 meses, cortesia, presente, Comunidade, slug que não é texto.
- `resolveFamilyPlanCurrent`: a cortesia sozinha dá `manual` código com `accessUntil`; a assinatura paga renovando vence; a Comunidade manual vence; `origin: 'institution'` é ignorado. `activeFamilyPlan`: a cortesia conta como plano pelo código.
- As frases: sem artigo ou pronome para a criança (a varredura do Lote 14), singular e plural, sem travessão.

### 13.2 Instituições

**Serviço com fakes** (`tests/application/institution-courtesy.service.test.ts`; o falso do banco aplica os únicos parciais e os CHECKs; a borda falsa tem `grantCourtesy`, `codePlanPayers` e `checkStaffLink`):
- indicar pelo espaço com o vínculo `coordenacao` (e `gestao` na escola); professor ou profissional dá 403; vínculo de outra instituição dá 403; vínculo encerrado na checagem dá 403; auth fora dá 502;
- vagas: com 19 pagantes, `COURTESY_NO_SLOT`; com 20, uma; duas indicações ao mesmo tempo resultam em uma e um `COURTESY_NO_SLOT`; o mesmo e-mail duas vezes dá `COURTESY_EXISTS`; instituição pausada ou sem código ativo dá `COURTESY_UNAVAILABLE`;
- o e-mail sai com o link do código mais antigo ativo e a idempotência certa; a falha do e-mail mantém a indicação com `emailSent: false`;
- a equipe indica com motivo, a entrada da equipe é gravada, e `indicated_via` fica `equipe`;
- aceite com criança nova: a ordem é concessão → perfil → vínculo → `ativa`, e a linha do plano fica `cortesia`;
- aceite com criança já inscrita: não confirma de novo;
- repetir é idempotente; e-mail diferente dá `COURTESY_NOT_FOUND`; inscrição de outra instituição dá `COURTESY_NOT_FOUND`; a concessão com 502 deixa a cortesia presa, e o ciclo a termina; cortesia presa a outra inscrição dá `COURTESY_TAKEN`;
- o `confirm` do funil com `planSource: 'cortesia'` dá 400; o `pagamento` vence a `cortesia` na linha do plano;
- o ciclo com relógio falso:
  - a contagem conta uma vez por dia, grava só números e não registra ids de conta no log;
  - a renovação nos últimos 5 dias libera o mês seguinte uma vez só (duas voltas iguais, uma chamada);
  - abaixo das vagas: o e-mail de fim sai uma vez, e depois da validade fica `encerrada` (`contagem`), sem nenhuma chamada de revogar;
  - parar a renovação, a inscrição encerrada e a instituição encerrada;
  - indicação vencida vira `cancelada` (`prazo`);
  - liberação pendente repete, com alerta na 3ª;
  - o lock ocupado faz a volta não rodar.

**Rotas** (`tests/integration/courtesy-routes.test.ts`):
- token interno exigido;
- equipe: leitura da equipe, escrita só admin;
- espaço: o vínculo do cabeçalho decide e o id da URL sozinho nunca autoriza; sessão de perfil, Kids e computador dão 403; suporte nas escritas dá 403;
- **a resposta do espaço só tem as chaves da `InstitutionCourtesyView`** (o teste lista as chaves e reprova `accountId`, `payers`, `plan`, `lead`);
- família: as opções trazem `courtesy` só para o e-mail certo;
- o envelope dos erros novos.

**Cliente** (`tests/unit/gateway-client.test.ts`, bloco do lote 16): o fio do `grantCourtesy` (`mode: 'offer'`, `offerRef`, `sourceId`, `expiresAt`, o `x-delivery-id` e a assinatura com ele), `codePlanPayers` e o GET assinado do `checkStaffLink` (a query fora do caminho assinado).

**Env** (`tests/unit/env.test.ts`): `KIDS_COMMUNITY_URL` obrigatória e sem loopback em produção.

**Bateria de isolamento** (`tests/db/isolation.test.ts`, banco de verdade, `INSTITUTIONS_TEST_DATABASE_URL`):
- `TABLES` (`:57-64`) ganha `courtesy_counts`, `courtesies` e `courtesy_grants`; o `truncate` do `beforeEach` também (`:128`); `STAFF_ONLY_TABLES` (`:69`) ganha `courtesy_grants`;
- o primeiro teste cobre FORCE e as duas políticas nas três;
- no papel de B: nada de A em `courtesy_counts` nem em `courtesies`; gravar cortesia com `institution_id` de A é recusado (WITH CHECK); atualizar ou cancelar a cortesia de A não muda nada;
- no papel do espaço: ler `courtesy_grants` e `enrollment_plans` dá 42501, também na própria instituição;
- **a FK composta recusa a cortesia de A apontando para a inscrição de B, inclusive no papel da equipe**;
- os únicos parciais (vaga, e-mail, conta, inscrição) e os CHECKs (`ativa` sem os campos, data de fim só nos finais, formato do mês, vaga fora de 1 a 50);
- a PK `(cortesia, mês)` recusa liberar o mesmo mês duas vezes;
- o fluxo inteiro: contagem gravada pela equipe, o espaço de A lê o número; indicar no espaço de A; aceitar com a borda falsa; o espaço de A vê a `ativa` e o de B não vê nada;
- o novo CHECK de `enrollment_plans` aceita `cortesia`.

### 13.3 Members

- `tests/integration/code-plan-payers.test.ts`: consumidor diferente de `institutions` dá 403; sem o token interno dá 403; mais de 500 contas dá 400; o subconjunto certo no falso.
- `tests/db/code-plan-payers.test.ts` (`TEST_DATABASE_URL`): conta a mensal ativa, a mensal cancelada ainda valendo e os 6 meses válidos. Não contam:
  - a cortesia (`manual`, `institution:`);
  - o presente;
  - a vencida;
  - a revogada;
  - a Comunidade;
  - o `offerSlug` que não é texto;
  - `distinct` por conta.
- O `origin` no `/commerce/access` e na interna (cortesia, `institution:` qualquer, sem origem).
- O `grant-manual` da oferta do plano pelo código dá teto 2, degrau `instituicao` e nenhum `code-plan-ended` (`tests/integration/grant-courtesy.test.ts`).

### 13.4 Borda

- `tests/unit/institutions-config.test.ts`: as rotas novas só com `INSTITUTIONS_URL`; os papéis e os consumidores de cada uma; `INSTITUTIONS_CONSUMER_ROUTE_IDS` com as duas novas; a rota dos pagantes com o transform do members.
- `tests/unit/route-registry.test.ts`: as colisões da seção 8; o `members-webhook-grant-manual` com `['referrals', 'institutions']`.
- `tests/unit/kids-access-policy.test.ts`: o responsável alcança `POST /institutions/enrollments/<id>/courtesy` e não alcança `/institutions/space/*`; o aluno não alcança nenhuma das duas.

### 13.5 Funil

O `plan-options` com uma cortesia no `/commerce/access` devolve `current.state: 'manual'` com `courtesy` e todos os alvos `not-allowed`/`manual-plan`. A inscrição do código com a cortesia ativa recebe `FAMILY_PLAN_ACTIVE`. Uma compra sem `origin` fica igual à de hoje.

### 13.6 Messaging

A cópia dos dois templates (variáveis, sem travessão).

### 13.7 Admin

- O bloco com 7 pagantes ("Faltam 13…"), com uma vaga livre ("Bolsista ainda não indicado."), o formulário com o motivo, a `indicada` com cancelar, a `ativa` com parar (janela de confirmação), a `encerrada` e o "Contar de novo agora".
- O BFF repassa e as frases dos erros aparecem.

### 13.8 Member-shell

O repasse da cortesia, a recusa da sessão de perfil e da de suporte, e o guarda das opções com `courtesy` ausente, nulo e válido.

### 13.9 Kids

- `tests/codigo-cortesia.test.tsx`:
  - com `courtesy`, o passo vira "Plano de cortesia", sem preço;
  - o botão chama criar e depois cortesia, e vai a `/pais/inscricao/<id>`;
  - a criança já inscrita usa a cortesia;
  - com plano pago ativo aparece o aviso;
  - as frases dos erros;
  - a sessão de aluno não vê nada.
- `tests/conta-planos.test.tsx`: a Conta e a tela Planos com `manual`, `courtesy`, cartão do código marcado e o recado do Atendimento.

### 13.10 Na staging (fechamento do lote, com o seed aplicado)

1. Uma clínica `em_uso` com código e 20 famílias de teste pagantes. Pode ser simulado com linhas de `enrollments`/`enrollment_plans` e matrículas pagas no banco da staging, ou 1 pagante com `COURTESY_PAYERS_PER_SLOT` reduzido num teste local.
2. "Contar de novo agora".
3. Indicar pelo Admin.
4. A família entra pelo e-mail e aceita.
5. Conferir no banco a matrícula `institution:…:cortesia:…:<mês>`, a linha `liberada` e a cortesia `ativa`.
6. Forçar a janela de renovação mudando o `granted_month` no banco e conferir a renovação de um mês só.

O que não der vira ressalva.

---

## 14. Regras adotadas (entram em `REGRAS-DE-NEGOCIO.md`, seção 17, e no controle)

42. **A E6 até o Lote 19:** a API do lado da instituição fica pronta (pelo vínculo de gestão ou coordenação) e a tela mora no Admin; a equipe indica a pedido da instituição, com motivo registrado. A área das instituições é do Lote 19, a primeira clínica não chega a 20 pagantes antes dele, e a A7 já põe a contagem no Admin.
43. **Família pagante pelo código** é a conta com o plano pelo código pago e ativo (a mensal até o fim do mês pago, mesmo cancelada; os 6 meses até o fim). A Comunidade, o plano existente sem pagamento pelo código, a cortesia, o presente e o plano liberado pela equipe não contam. É o "pelo código" da regra 3.
44. **A família conta para uma instituição só:** a da inscrição ativa em que pagou pelo código; sem ela, a da inscrição ativa mais antiga. Encerrar a inscrição tira a família da contagem dali. É a regra do Lote 14, valendo também para quem trocou ou renovou sem passar pela inscrição.
45. **A contagem é do dia,** feita de madrugada. A instituição vê só o número e o dia, e a equipe pode contar de novo na hora. Um número por dia, sem histórico, diminui o que dá para deduzir dele.
46. **A instituição indica o bolsista pelo e-mail do responsável e pelo nome da criança.** A família aceita entrando com esse e-mail pelo código, no lugar do pagamento, com uma criança nova ou já inscrita. A indicação sem aceite vence em 30 dias. O bolsista "entra pelo código sem passar pelo pagamento" (prancha da coordenação), e a família ainda não inscrita só é conhecida pelo e-mail.
47. **A cortesia é o plano pelo código mensal da conta** (as mesmas ferramentas e até 2 crianças), liberado mês a mês. Vale até o fim do mês de São Paulo, com 2 dias de folga para a rotina. Até o Lote 29 o acesso é da conta.
48. **O `sourceId` da cortesia leva a cortesia e o mês** (`institution:<instituição>:cortesia:<cortesia>:<AAAA-MM>`), e não o perfil. A criança nova só ganha perfil depois do plano, e o mês faz cada renovação ser uma concessão nova e idempotente, sem mudar o members.
49. **Vagas = 1 a cada 20 pagantes, até 50.** A renovação acontece nos últimos 5 dias do mês; a k-ésima cortesia ativa (pela ordem da vaga) renova enquanto houver 20·k pagantes. Abaixo disso, vale até o fim do mês, a família recebe um e-mail e nada é cortado no meio. É a regra 6 com um dia certo para decidir.
50. **Parar a renovação** (instituição ou equipe) deixa a cortesia valer até o fim do mês, e a vaga só volta depois. Cancelar vale só para a indicação ainda não aceita. Validade mensal, sem corte no meio.
51. **A cortesia não renova** quando a inscrição da criança é encerrada ou quando a instituição é encerrada ou deixa de ter o modo código. A instituição pausada continua renovando. A cortesia é da parceria em vigor.
52. **Uma família pode ter cortesia de duas instituições** (cada uma gasta a sua vaga). Recusar contaria a uma instituição o vínculo com a outra (regra 12).
53. **A família que já paga também aceita a cortesia;** nada é cancelado, e a tela avisa que ela pode cancelar o pago em Conta. Recusar contaria à instituição quem paga, e a regra 4.1 proíbe cancelar sozinho.
54. **Com a cortesia, a família "já tem o plano":** inscreve outros filhos sem pagar, não compra outro plano do grupo, e trocar de plano é pelo Atendimento, como no plano liberado pela equipe. Um plano só por família (regra 1), e a tela Planos não oferece pedido guardado sobre algo que ninguém pagou.
55. **Quem vê a contagem e indica é a gestão (escola) e a coordenação (clínica e parceira), pelo vínculo;** professor e profissional não. É quem a E6 e a A8 mostram.
56. **Indicar exige a instituição em uso, vendendo pelo código e com um código ativo;** o link do e-mail é o do código ativo mais antigo. Sem isso a família não teria por onde entrar.

---

## 15. Ressalvas e decisões para o controle

**Decisões para a Helena:**
- (a) Com poucas famílias inscritas, o número revela quem paga (3 inscritas e 3 pagantes). A regra 3 aprovou o número exato. A alternativa é mostrar "menos de 5" abaixo de 5.
- (b) A cortesia cobre a conta (até 2 crianças) e não só a criança indicada, até o Lote 29.

**Ressalvas:**
- A E6 na área das instituições, "Quem entrou pelo código" e "Tirar do espaço" (19); a A8 (27); o "Escolher o aluno" da grade (28 e 29); o resumo da A7 (30).
- O aviso na B4 de que o plano vem da cortesia (19).
- Lote 29: o teto de perfis e a regra do "manual = Comunidade" precisam distinguir `institution:<id>:cortesia:` de `institution:<id>:<perfil>` (com `institutionEntitlementOrigin`).
- O e-mail da indicação não tem "reenviar" (cancelar e indicar de novo).
- O Admin do members pode revogar a matrícula de um mês da cortesia; o caminho certo é "Parar a renovação" no Admin das instituições (registrar no CLAUDE.md do members).
- O seed do catálogo na staging continua bloqueando o teste de verdade.
- `KIDS_COMMUNITY_URL` precisa estar no painel antes do push.
- A bateria de isolamento e os testes de banco do members precisam rodar num Postgres descartável; sem banco, fica a ressalva.
- O typecheck de core, institutions, members, api-gateway, funnel, messaging, admin, member-shell e community-kids fica com o CI.
- Telas não conferidas no navegador sem login e banco, se for o caso.

**Tarefas do Lote 16 no controle** (substituem as três de hoje):
- [ ] Core: contagem, vagas, mês e renovação da cortesia; origem da matrícula; cortesia no estado do plano
- [ ] Instituições: tabelas com RLS (`0005` gerada, `0006` `--custom`), serviço, rotas da equipe, do espaço e da família, ciclo diário
- [ ] Members: `origin` no `/commerce/access` e a rota dos pagantes pelo código
- [ ] Borda: rotas novas, `institutions` no `grant-manual`, política Kids do responsável
- [ ] Funil: `origin` na leitura do plano
- [ ] Messaging: `institutions-courtesy-invite` e `institutions-courtesy-ending`
- [ ] Admin: bloco "Plano de cortesia" na página da instituição
- [ ] Member-shell e Kids: aceite da cortesia na inscrição pelo código; Conta e Planos com a cortesia
- [ ] Bateria de isolamento com as três tabelas, em banco de verdade

---

## Arquivos mais importantes para a implementação

- `packages/institutions/src/application/institution-courtesy.service.ts` (novo) e `courtesy-cycle.ts` (novo)
- `packages/institutions/src/infrastructure/persistence/drizzle/schema.ts` e as migrations `0005` e `0006`
- `packages/institutions/src/application/institution-enrollment.service.ts`
- `packages/core/src/institutions/index.ts`, `src/family-tier/index.ts` e `src/family-plan/index.ts`
- `packages/members/src/application/access-check/access-check.service.ts` e `src/interfaces/http/routes/members.routes.ts`
- `packages/api-gateway/src/infrastructure/config/institutions-routes.ts` e `gateway.config.ts`
- `packages/institutions/tests/db/isolation.test.ts`

### Critical Files for Implementation

- C:\Users\tocha\projects\sistema-zero\packages\institutions\src\application\institution-enrollment.service.ts
- C:\Users\tocha\projects\sistema-zero\packages\institutions\src\infrastructure\persistence\drizzle\schema.ts
- C:\Users\tocha\projects\sistema-zero\packages\core\src\family-plan\index.ts
- C:\Users\tocha\projects\sistema-zero\packages\api-gateway\src\infrastructure\config\institutions-routes.ts
- C:\Users\tocha\projects\sistema-zero\packages\members\src\application\access-check\access-check.service.ts
---

## Acertos da revisão (sessão principal, 29/11/2026)

1. **Divisão em três rodadas:** primeiro o **core** sozinho (os tipos e as réguas da 12.3); depois, em paralelo e sem arquivos em comum, (A) institutions, members, api-gateway, funil, messaging e `.railway/variables.ts`; (B) Admin, member-shell e Kids.
2. **`KIDS_COMMUNITY_URL` no `institutions` da staging** é criada pela sessão principal no painel (com `--skip-deploys`) antes do push; o agente A só a põe em `.railway/variables.ts` e no `env.ts`.
3. **Decisão (a) da seção 15** fica como o contrato diz (o número exato, regra 3) e vai para a Helena no controle.

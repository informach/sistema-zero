# Lote 15: contrato de Conta e Planos (telas B8 e B9)

Este contrato é combinado entre o funil (dono das compras e das assinaturas da conta), o payments, o members, o serviço `institutions`, o core, a borda, o messaging, o member-shell e o app Kids. Tudo passa pelo gateway. Datas seguem a ISO-8601; "dia" quer dizer dia civil de São Paulo (`@sistemazero/core/time`). Os erros vêm no envelope `{ error: { code, message } }`. As linhas citadas são de 29/11/2026: confira no arquivo antes de editar.

É um lote de **dinheiro**. Ele segue três regras:
- nenhuma cobrança dobrada;
- nada é cancelado nem cobrado sem a família pedir (regra 6);
- nada do que é vendido hoje muda: preços, ofertas e termos atuais ficam como estão.

Quem implementa são dois agentes em paralelo (seção 11). Nenhum dos dois faz commit: a sessão principal revisa, roda o `code-review`, atualiza o `CONTROLE.md` e as regras adotadas em `REGRAS-DE-NEGOCIO.md` (seção 13 deste contrato) e faz o commit do lote.

---

## 0. Antes de começar

1. **O seed do catálogo do Lote 13 continua sem aplicar na staging** (tarefa aberta no controle). Sem as ofertas `plano-familia-codigo-mensal`, `plano-familia-codigo-6-meses` e `perfil-extra-mensal`, nada deste lote funciona na staging. Os testes automatizados não dependem disso, porque usam fakes.
2. **Variáveis novas: nenhuma.** O funil já fala com payments, members, institutions, catálogo e messaging pela borda (HMAC `funnel`), e o members já tem `KIDS_COMMUNITY_URL`. Se alguma variável aparecer na implementação, ela entra em `.railway/variables.ts` e no painel antes do push.
3. **Migrations:** só duas, as duas por `db:generate`:
   - no **funil**, a tabela `plan_changes`. O `when` precisa ficar acima de `1795639626430`, o da `0024`;
   - no **payments**, o CHECK de origem do cancelamento fica mais largo. O `when` precisa ficar acima de `1793877999977`, o da `0028`.

   Nenhuma no members, no institutions, no catálogo, no auth ou no core (seção 8.12).
4. **Produção:** o módulo das instituições não existe no gateway de produção. Lá, a elegibilidade ao código é "desconhecida": a tela Planos esconde a compra e a troca para o plano pelo código, e o funil recusa com 503 qualquer cobrança que dependa dela. As trocas dentro da Comunidade e o perfil extra só aparecem se as ofertas existirem no catálogo do ambiente.
5. **Ordem de deploy:** core e members primeiro (o campo novo do grant), depois payments, institutions, borda e messaging (seed), e por último funil e apps. O funil novo chama as rotas novas; um app novo com o funil antigo recebe 404 nas ações novas, e a tela mostra "Não conseguimos conferir os planos da sua conta agora".

---

## 1. Escopo

| Tela | Entra agora | Vira ressalva (lote) |
|---|---|---|
| B8, Conta (`/pais/conta`) | "Você paga hoje" (plano, preço, meio, cartão, próxima cobrança ou "vale até", perfis extras, troca guardada); "Ver os planos", "Trocar o cartão" e "Cancelar o plano"; botão **"Tenho um código"** (campo único que leva a `/pais/codigo/<CÓDIGO>`); "De onde vem o acesso de cada filho" (inscrições confirmadas e plano da família de cada criança, com o recado de cobertura); "Minhas compras" sem mudança (pendentes, assinaturas e histórico); "Se algo mudar"; "Seus dados" com "Alterar" (nome e celular) | O bilhete no botão e o texto "Tenho um bilhete ou um código" (28). "A escola paga as aulas e as tarefas dele" (vaga paga pela escola: 29). "Tirar a Lia do contraturno" vira "Ver a inscrição" (o encerramento já mora em `/pais/inscricao/[id]`). A coluna de nota fiscal do histórico fica como hoje. "A Lia sai do contraturno no fim do mês pago" (19) |
| B9, Planos (`/pais/conta/planos`) | Os cartões "Plano pelo código" e "Plano de R$ 97" com preços do catálogo; "O seu plano" e "O mais completo"; assinar, passar para o outro plano, trocar de periodicidade, voltar a assinar e renovar os 6 meses; o bloco do valor da troca ("Hoje você paga…"); pedido guardado (mudar a escolha, desistir, "Sua troca está pronta"); "Cancelar o plano", com a opção de cancelar também os perfis extras; perfil extra ("Incluir mais uma criança", lista e cancelar um) | O primeiro cartão "Só com a escola" e o chip "Pago pelo Colégio…" (29; até lá o cartão não aparece). O "acompanhamento da clínica termina" no texto do cancelar (19) |
| Funil `/codigo/[codigo]` (E1 e B3) e Kids `/pais/codigo/[codigo]` (7.5) | As frases de troca que o Lote 14 deixou de fora (regra adotada 22 aposentada), com o "acontece no fim do período pago" | |

---

## 2. O que o código faz hoje e o que este lote corrige

1. **Renovar o plano pelo código não tem caminho.** O mini checkout responde 409 `FAMILY_PLAN_ACTIVE` com o plano ativo (`packages/funnel/src/server/institution-enrollment.ts:171-176`), e a inscrição confirmada não está mais `payable` (`:165-170`). Este lote cria a origem `family-plan` (seção 5).
2. **O lembrete de renovação dos 6 meses leva para a home.** `packages/members/src/application/renewal-reminder/send-renewal-reminders.service.ts:121-126` monta `${FUNNEL_URL}/renovar?oferta=plano-familia-codigo-6-meses`. O `pageForOffer` recusa o plano pelo código (`packages/funnel/src/server/page-offer.ts:184-188`), e `packages/funnel/src/pages/renovar.astro` cai em `Astro.redirect('/')`. Este lote corrige (seção 8.4).
3. **O segundo perfil extra é recusado.** Há três causas:
   - o checkout é único por conta e oferta (`packages/funnel/src/db/schema.ts:342`), então o `inspect` devolve a compra já paga (`packages/funnel/src/server/member-commerce.ts:268-280`);
   - a reivindicação do produto nunca é liberada com o produto ativo (`packages/funnel/src/server/member-commerce-claim.ts:52-53`);
   - o member-shell responde `manage` (`packages/member-shell/src/lib/commerce-eligibility.ts:59-60`).

   Este lote cria a origem `extra-profile` com vaga numerada (seção 6).
4. **Comprar a mensal do mesmo plano com o de 6 meses valendo é cobrado.** Isso fica fechado por construção: com o plano da família ativo, a origem nova só aceita a renovação antecipada dos 6 meses ou o pedido guardado (seção 3.4).
5. **Não existe início agendado.** O port de pagamento não tem campo de data de início (`packages/payments/src/domain/ports/payment-gateway.port.ts:189-202`): `createCardSubscription`, `prepareCardSubscription` e `activateCardSubscription` cobram na hora. A primeira cobrança diferente da recorrente já existe (`firstChargeAmountInCents`, `packages/payments/src/application/create-subscription/create-subscription.service.ts:131-139`: no mínimo R$ 3 e menor que o preço; preço cheio a partir do 2º ciclo, conferido pelo `FirstChargeSetupService`, `first-charge-setup.service.ts:94-180`, que cancela a recorrência depois de 24 h sem confirmação). ⚠️ A sessão de implementação confere de novo na documentação oficial da Efí (`dev.efipay.com.br`) que a assinatura no cartão não aceita data de início: esta leitura não teve acesso à web.
6. **Cancelar corta a cobrança e o acesso segue.** O `CancelSubscriptionService` (`packages/payments/src/application/cancel-subscription/cancel-subscription.service.ts:147-294`) confirma na Efí; o members expira pela validade com carência (`expireLapsed`). A rota `POST /members/webhooks/subscription` com `canceled` **revoga na hora**, e ninguém a chama: este lote continua sem chamá-la.
7. **O que o PLANO diz e precisa de acerto:**
   - "Abre a assinatura nova com `firstChargeAmountInCents` e só então encerra a antiga" está certo **só** para subir de plano (ou de mensal para anual) numa assinatura no cartão, com pelo menos 2 dias até a próxima cobrança da antiga. No dia da renovação, a ordem "nova e depois cancela" corre contra a cobrança automática da antiga. Descer de plano com crédito daria o plano de R$ 97 de graça nos dias creditados (o acesso antigo segue até o fim do ciclo). Os demais casos viram pedido guardado (seção 3.4).
   - O "R$ 27,10, a diferença deste mês" da B9 só é a diferença inteira no dia em que o mês pago começou. O crédito é proporcional aos dias que faltam, e "a partir de <data>" é hoje mais o intervalo da assinatura nova (a Efí não agenda), não a data da renovação antiga.
   - "Origem nova de cancelamento em `cancellation-record.ts`" está certo, mas pede migration: o CHECK `subscription_cancellation_audit_origin_check` (`packages/payments/src/infrastructure/persistence/drizzle/schema.ts:740-743`) lista as origens.
   - O lote não é "member-shell, community-kids, payments": o trabalho pesado é do funil, e mexe também em members, institutions, core, borda e messaging.
   - A regra adotada 1 ("quem fica de fora tem só o acesso da escola") não tem como valer antes do Lote 29: o acesso é da conta, não da criança. Aqui o perfil extra que acaba só bloqueia criar perfil acima do teto (seção 6.5).

---

## 3. Os planos, o estado da conta e a régua da troca

### 3.1 As ofertas do grupo (catálogo, `packages/catalog/scripts/catalog-seed-definitions.ts:777-841`)

| Sigla | Oferta | Produto | Modo | Meio | Ordem do plano |
|---|---|---|---|---|---|
| C-M | `plano-familia-codigo-mensal` | `plano-familia-codigo` | assinatura, 1 mês | cartão | 1 |
| C-6 | `plano-familia-codigo-6-meses` | `plano-familia-codigo` | avulsa, `fixed` 6 meses | Pix | 1 |
| K-M | principal da Comunidade Kids (`comunidade-dos-criadores-mensal`) | `comunidade-dos-criadores` | assinatura, 1 mês | cartão | 2 |
| K-A | irmã anual (`comunidade-dos-criadores-anual`) | `comunidade-dos-criadores` | assinatura, 12 meses | cartão (recorrente) **ou** Pix (à vista, 12 meses fixos) | 2 |
| PE | `perfil-extra-mensal` | `perfil-extra` | assinatura, 1 mês | cartão | fora do grupo |

Os preços sempre vêm do catálogo (`priceCents`). Nenhum valor fica escrito à mão. K-A no Pix vira compra única de 12 meses no funil (`annualUpfront`, `packages/funnel/src/server/checkout.ts:484-491`).

### 3.2 O estado atual da conta (`FamilyPlanCurrent`, lido pelo funil)

O funil lê, antes de qualquer trava (prazo total de 3 s, molde de `resolveAccessOfferSkus`, `packages/funnel/src/server/member-commerce-plan-group.ts:76-110`):

1. `GET /members/internal/commerce/access`. Os itens ganham `grantedAt`, um campo novo (seção 8.4). O zod do funil passa a guardar também `subscriptionId`, `expiresAt` e `productId`.
2. O SKU do produto da oferta de cada item (catálogo).
3. Para cada assinatura do grupo e cada PE: `GET /subscriptions/:id` (payments; a view ganha `billing` e `pendingOperation`, seção 8.2).
4. `POST /institutions/internal/families/code-plan-eligibility` (rota nova, seção 8.5).

E decide (função pura `resolveFamilyPlanCurrent` no core, seção 8.1):
- presente (`kind: 'gift'`) não conta;
- matrícula sem oferta com `all_kids_courses` (concedida à mão pela equipe) = `manual`;
- dos planos com acesso ativo, vence o que tem assinatura **renovando** (ACTIVE e sem pedido de cancelamento); sem assinatura renovando, vence o que termina mais tarde;
- `paidUntil`: numa assinatura, o `billing.paidPeriod.endsAt` (sem a carência); numa avulsa, o maior `expiresAt` dos itens daquela oferta;
- `overdue` = assinatura ACTIVE com `paidPeriod.endsAt` no passado (cobrança em aberto);
- `busy` = assinatura com `pendingOperation` (troca de cartão ou nova tentativa de cobrança em andamento) ou com pedido de cancelamento ainda não confirmado (`cancelRequestedAt` com status ACTIVE).
- Leitura incompleta (members, catálogo ou payments sem resposta) = `unknown`. Quem decide nunca libera no escuro.

### 3.3 O crédito (só na troca na hora)

```
diaDoInício = dia de paidPeriod.startsAt   diaDoFim = dia de paidPeriod.endsAt   hoje = dia de agora
diasDoPeríodo = diaDoFim − diaDoInício (≥ 1)
diasQueFaltam = max(0, diaDoFim − hoje)
crédito = min(valorPago, ⌈valorPago × diasQueFaltam ÷ diasDoPeríodo⌉)   (centavos, arredondado para CIMA)
primeiraCobrança = preçoDoAlvo − crédito
```

- **`valorPago` é o valor da cobrança paga do ciclo em curso** (`billing.paidCycle.amountInCents`), nunca o preço de tabela: um ciclo com cupom ou com crédito de outra troca vale o que foi pago.
- O exemplo da B9 confere: ciclo de 3/9 a 3/10 (30 dias), troca em 3/9, crédito de R$ 69,90, R$ 97 − R$ 69,90 = **R$ 27,10**. A 2ª cobrança vem em 3/10 (hoje mais 1 mês).
- `primeiraCobrança` menor que `PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS` (300) não vai à Efí: vira pedido guardado (`credit-exceeds`).
- Crédito 0 (o período acaba hoje): a assinatura nova sai pelo preço cheio, sem `firstChargeAmountInCents` (o payments exige o valor estritamente menor).
- Período pago desconhecido (`paidPeriod` ou `paidCycle` nulo, ciclo `REVIEW_REQUIRED`): a troca é recusada com `period-unknown`. Não se inventa crédito.

### 3.4 A régua (`planTargetQuote`, pura, no core)

Para cada oferta-alvo do grupo, nesta ordem (a primeira que casa decide):

| # | Situação | Modo | Motivo (`reason`) |
|---|---|---|---|
| 1 | estado `unknown` | `not-allowed` | `unknown` |
| 2 | alvo é plano pelo código e a elegibilidade não é `yes` | `not-allowed` | `not-eligible` / `eligibility-unknown` |
| 3 | sem plano (`none`) | `purchase` | null |
| 4 | plano `manual` | `not-allowed` | `manual-plan` |
| 5 | `busy` | `not-allowed` | `busy` |
| 6a | mesma oferta, assinatura renovando | `not-allowed` | `same-plan` |
| 6b | mesma oferta, assinatura cancelada e ainda valendo | `now` com crédito (ou `scheduled`, se a 1ª cobrança ficaria abaixo de R$ 3) | `reactivate` / `credit-exceeds` |
| 6c | mesma oferta C-6 valendo | `renew-early` se hoje ≥ diaDoFim − 30; senão `not-allowed` | null / `not-yet` |
| 6d | mesma oferta K-A paga no Pix | `not-allowed` | `renew-elsewhere` (o lembrete de renovação de sempre) |
| 7 | plano atual avulso (C-6 ou K-A no Pix) | `scheduled`, `availableOn` = diaDoFim | `prepaid` |
| 8 | assinatura `overdue` | `scheduled`, `availableOn` = hoje (a antiga é encerrada primeiro) | `overdue` |
| 9 | alvo **desce**: ordem do plano menor, ou mesma ordem com intervalo menor (anual → mensal) | `scheduled`, `availableOn` = diaDoFim | `downgrade` |
| 10 | alvo avulso no Pix (C-6, K-A no Pix) | `scheduled`, `availableOn` = diaDoFim | `pix-target` |
| 11 | alvo **sobe** em assinatura no cartão (ordem maior, ou mesma ordem com intervalo maior) | período desconhecido → `not-allowed` (`period-unknown`); assinatura atual renovando com `diasQueFaltam` < 2 → `scheduled` (`renewal-close`); 1ª cobrança < R$ 3 → `scheduled` (`credit-exceeds`); senão `now` com crédito | `upgrade` |

- `recurringFrom` (só em `now`) = hoje mais o intervalo do alvo (a régua do calendário do members).
- `availableOn` sempre é um dia de São Paulo (`AAAA-MM-DD`).
- `startsOn` (só em `renew-early`) = diaDoFim do período atual.

---

## 4. As trocas ponta a ponta

### 4.1 Troca na hora (`mode: 'now'`): a nova primeiro, a antiga depois

1. A família abre Planos. O Server Component pede `plan-options` ao funil (seção 11.3) e desenha a cotação de cada alvo.
2. "Passar para este plano" abre a janela do valor (textos 9.2). "Continuar para o pagamento" abre o mini checkout com a origem `{ kind: 'family-plan', offerRef: <alvo> }`, sem `changeId`.
3. **`inspect`**: o BFF não aplica a elegibilidade local para essa origem (quem decide é o funil). O funil roda a guarda `familyPlanOriginGuard` **antes da trava** (lê o estado, a elegibilidade e a cotação). Com `now`, devolve o estado do checkout com `planChange: { changeId: null, creditCents, firstChargeCents, listPriceCents, recurringFrom, fromOfferSlug }`. O formulário mostra "Hoje: R$ X" e manda `expectedPriceCents = firstChargeCents`.
4. **`pay`**: o funil roda a guarda de novo, antes da trava. Se o `paidCycle.paymentId` mudou ou a 1ª cobrança calculada difere do `expectedPriceCents`, responde 409 `PLAN_CHANGE_STALE` (a antiga renovou no meio, ou virou o dia). Dentro da trava do grupo (`withProductLock(conta, FAMILY_PLAN_CLAIM_KEY)`), sem chamada HTTP:
   - a reivindicação do grupo é liberada se for do lead do plano que está sendo trocado (`replacing`, seção 8.3);
   - grava a linha `plan_changes` com `status: 'paying'`, `mode: 'now'`, o retrato do plano atual, o crédito, a 1ª cobrança, `new_lead_id` = lead do checkout e `old_cancel: 'pending'` (ou `not-needed`, se a antiga já estava cancelada);
   - grava o plano de despacho (`savePlan`) com `prepareSubscription` recebendo `firstChargeCents` (seção 8.3).
5. Fora da trava, o despacho chama `POST /subscriptions` com `amountInCents = preço cheio` e `firstChargeAmountInCents = primeiraCobrança` (só com crédito > 0).
   - Cartão recusado → `rejectPlan`, e a linha vira `canceled`. A antiga nem foi tocada.
   - Resposta incerta → a linha fica `paying` (a consulta de sempre resolve).
6. Cobrança paga (na hora ou pela notificação) → `runPostPayment` → grant no members → `afterGrant` = `confirmInstitutionEnrollments` e depois **`completePlanChanges`**. Este acha a linha `paying` pelo `new_lead_id` e cancela a assinatura antiga pela rota nova do payments (`POST /subscriptions/:id/cancel`, origem `PLAN_CHANGE`):
   - `CANCELED`/`EXPIRED` → `old_cancel: 'confirmed'`;
   - 409 `SUBSCRIPTION_CANCELLATION_PENDING` → `requested` (o worker de cancelamento do payments termina);
   - rede ou 5xx → fica `pending` e o ciclo do funil repete (seção 4.2, passo 5);
   - 404 → `failed`, com log de erro.
   A linha vira `completed`. ⚠️ Falha ao cancelar **não** lança: a família não fica presa em "processando", e quem garante é o ciclo.
7. O acesso do plano antigo segue até o fim do ciclo pago, com a carência. Como só se sobe de plano na hora, o que sobra do antigo cabe no novo (vale o maior) e não dá nada de graça.

### 4.2 Pedido guardado (`mode: 'scheduled'`, regra adotada 5 estendida)

**Onde mora:** na tabela nova `funil.plan_changes` (seção 8.3), uma linha por pedido; no máximo um pedido aberto por conta (índice único parcial).

**Quem dispara o link:** o ciclo novo do funil, `server/plan-change-cycle.ts`, ligado em `getDeps()` como a retenção (`packages/funnel/src/server/deps.ts:53`, molde em `packages/funnel/src/db/retention.ts:44-57`). Roda a cada 10 min, reivindica linhas com `FOR UPDATE SKIP LOCKED` e `lease_until` (transação curta) e faz as chamadas HTTP fora dela. É seguro com várias réplicas.

1. "Guardar o pedido" chama `POST /api/parents/planos/troca` `{op: 'schedule', toOfferSlug}`, que o BFF repassa ao funil (`plan-change`). O funil:
   - lê o estado e a cotação **antes** da trava; recusa se o modo não for `scheduled`;
   - na trava do grupo, grava a linha `scheduling` com o retrato, o `available_on` e o contato (nome e e-mail da conta, para o e-mail). Um pedido aberto existente → 409 `PLAN_CHANGE_OPEN`;
   - se o plano atual é assinatura **renovando** (ou `overdue`), chama `POST /subscriptions/:id/cancel` (`PLAN_CHANGE`) **na hora**, para a Efí não cobrar a renovação que a família pediu para trocar. O resultado vai para `old_cancel`, e a linha vira `scheduled`. Plano avulso: `old_cancel: 'not-needed'`.
   - Linha `scheduling` com mais de 2 min: o ciclo repete o cancelamento.
2. Até o `available_on`, tudo continua como está: o plano atual vale até o fim do período pago, sem cobrança nova.
3. Na manhã do `available_on` (ciclo com a hora de São Paulo ≥ 8), o ciclo manda o e-mail `plan-change-ready` (messaging, idempotência `plan-change-ready:<id>:1`) e grava `notified_at`. Dois dias depois, se ainda `scheduled`, manda de novo (`:2`, `reminded_at`). O link é `${KIDS_COMMUNITY_URL}/login/responsavel?next=/pais/conta/planos`. A tela Planos e a Conta mostram "Sua troca está pronta" a partir desse dia.
4. "Assinar agora" abre o mini checkout com a origem `{ kind: 'family-plan', offerRef: <alvo>, changeId }`.
   - A guarda confere a linha (`scheduled`, da conta, `available_on` ≤ hoje, alvo igual ao `offerRef`), confere a elegibilidade de novo quando o alvo é o plano pelo código, e libera a reivindicação do lead antigo (`replacing`).
   - A compra é pelo preço cheio, sem crédito; na trava, a linha vira `paying` com o `new_lead_id`.
   - Pago → `completePlanChanges` → `completed`. Cartão recusado ou Pix vencido: a linha volta a `scheduled`.
5. O ciclo também:
   - repete o cancelamento com `old_cancel` `pending` ou `requested` (até 48 h, com espera crescente; depois `failed` e log de erro `funnel.plan_change.old_cancel_failed`);
   - devolve a `scheduled` (ou fecha como `canceled`, se era `now`) a linha `paying` cujo pagamento falhou ou ficou mais de 26 h sem confirmar;
   - marca `expired` o pedido `scheduled` sem compra 30 dias depois do `available_on`.
6. "Mudar a escolha" (`retarget`) e "Desistir da troca" (`cancel`) valem só em `scheduled`. ⚠️ Desistir **não desfaz** o cancelamento da assinatura antiga: a Efí não reativa. A família assina de novo quando quiser (texto na janela de confirmação).

### 4.3 (a) Plano pelo código → plano de R$ 97 (mensal ou anual)

| Plano atual | O que acontece com a assinatura antiga | O acesso já pago | Quando começa a cobrança nova |
|---|---|---|---|
| C-M renovando, ≥ 2 dias até a próxima cobrança, alvo K-M ou K-A no cartão | cancelada (`PLAN_CHANGE`) **depois** de a 1ª cobrança nova ser paga | segue até o fim do ciclo pago, com a carência (é parte do novo) | hoje, com crédito: K-M = preço − crédito (R$ 27,10 no 1º dia do ciclo), K-A = preço anual − crédito; a recorrente cheia vem em `recurringFrom` |
| C-M renovando, < 2 dias da próxima cobrança | cancelada **na hora** do pedido | segue até o fim | no dia do fim, pelo link (pedido guardado, preço cheio) |
| C-M renovando, alvo K-A no Pix | cancelada na hora | segue até o fim | no dia do fim, pelo link (Pix à vista) |
| C-M cancelada e ainda valendo | nada a cancelar | segue até o fim | hoje, com crédito (alvo no cartão) ou no dia do fim (alvo no Pix) |
| C-M com cobrança em aberto | encerrada primeiro | não há período pago à frente | o link aparece na hora, pelo preço cheio |
| C-6 (Pix adiantado) | não há | segue até o fim, sem devolução depois dos 7 dias (regra 7) | no dia do fim, pelo link |

### 4.4 (b) Plano de R$ 97 → plano pelo código

Só com elegibilidade (seção 7): inscrição `confirmada` ou `aguardando_crianca` numa instituição `em_uso` que vende pelo código. É sempre **descida**, logo sempre pedido guardado, sem crédito (regra adotada 24).

| Plano atual | Assinatura antiga | Acesso já pago | Cobrança nova |
|---|---|---|---|
| K-M renovando | cancelada na hora do pedido (`PLAN_CHANGE`) | o plano de R$ 97 vale até o fim do mês pago | no dia do fim, pelo link: C-M no cartão ou C-6 no Pix, pelo preço cheio |
| K-A no cartão (anual adiantado) | cancelada na hora (não renova no aniversário) | vale até o fim do ano pago, sem devolução depois dos 7 dias | no dia do fim, pelo link |
| K-A no Pix (anual adiantado) | não há | vale até o fim do ano pago | no dia do fim, pelo link ("na renovação pode pedir o código", Contas.txt) |
| K cancelada e ainda valendo | nada a cancelar | vale até o fim | no dia do fim, pelo link |

Quem paga R$ 97 e ganha um código continua nos R$ 97 se não pedir nada (regra 4.1). A inscrição pelo código continua sendo feita sem pagar (caso c do Lote 14).

### 4.5 (c) Cancelar o plano

| Plano atual | O que acontece |
|---|---|
| Assinatura no cartão renovando (C-M, K-M, K-A no cartão) | `POST /api/parents/planos/cancelar` → BFF: desiste do pedido guardado aberto (funil `plan-change` `cancel`), chama `DELETE /payments/my/subscriptions/:id` (rota de sempre, origem `CUSTOMER`, `packages/payments/src/interfaces/http/routes/my.routes.ts:177-186`) e, **só se a família marcou**, faz o mesmo para cada perfil extra. A cobrança para na hora; o acesso segue até o fim do ciclo, com a carência (o members expira sozinho). "Minhas compras" continua cancelando como hoje |
| C-6 ou K-A no Pix | Não há o que cancelar: a tela diz até quando vale e que não renova sozinho. Nos primeiros 7 dias (pelo `grantedAt`), "devolvemos o valor inteiro: fale com o Atendimento". O estorno é do Admin, como hoje |
| Pedido guardado aberto | "Desistir da troca" na faixa do pedido |
| Perfis extras | Continuam sendo cobrados se a família não marcar (regra 6); a Conta avisa quando há perfil extra sem o plano (texto 9.1) |

---

## 5. Renovar o plano pelo código

- **Os 6 meses que vencem (C-6):**
  - O lembrete de 7 dias do members passa a levar à tela Planos do Kids (seção 8.4).
  - Nos últimos 30 dias, "Renovar por mais 6 meses" (`renew-early`) abre o mini checkout com a origem `family-plan` e `offerRef` = C-6. A guarda confere elegibilidade e janela.
  - O `inspect` troca o checkout pago antigo por um novo (`replace` quando a guarda diz `renew-early`, seção 8.3).
  - O retrato da compra leva `stackOnActiveSameOffer: true`, e o members ancora o fim do período novo no fim do atual: nenhum dia pago se perde (regra 7, seção 8.4).
  - Fora da janela: "A renovação abre em <data>".
  - Depois de vencido: compra comum (`purchase`), com elegibilidade.
  - O lembrete do período antigo não sai para quem já renovou (seção 8.4).
- **A mensal cancelada (C-M ainda valendo):** "Voltar a assinar" é a troca para a mesma oferta (`reactivate`, crédito dos dias pagos). Se a 1ª cobrança ficaria abaixo de R$ 3, vira pedido guardado para o dia do fim. Depois de vencida: compra comum.
- **A mensal que renova:** nada muda; a Efí cobra todo mês.
- **Aviso de fim do acesso:** e-mail `code-plan-ended` quando a mensal pelo código encerra (`code_plan_subscription_ended`) ou quando os 6 meses vencem sem renovação (`code_plan_ended`), nas 72 h seguintes. Não sai se a conta tem outro plano da família ativo (chave-mestra Kids ativa fora do plano que acabou). Seção 8.4.
- **Por que a origem nova:** a origem `institution-enrollment` serve só à inscrição esperando o pagamento, e o funil recusa o plano pelo código por qualquer outra origem (`institution-enrollment.ts:143-148`). A origem `family-plan` passa a vender o plano pelo código à conta elegível, e só pela tela Planos.

---

## 6. Perfil extra

1. **Comprar:** "Incluir mais uma criança" abre o mini checkout com a origem `{ kind: 'extra-profile', slot: n }` e `offerRef = 'perfil-extra-mensal'` (só cartão). `n` vem do `plan-options` (`extraProfiles.nextSlot` = perfis extras ativos + 1). Lugar `pais-planos`.
2. **Guarda do funil** (antes da trava), na ordem:
   - oferta de perfil extra por outra origem → 403 `EXTRA_PROFILE_REQUIRES_PLANOS`;
   - origem `extra-profile` com outra oferta → 403 `ORIGIN_OFFER_MISMATCH`;
   - sem plano da família ativo → 409 `FAMILY_PLAN_REQUIRED`;
   - perfis extras ativos ≥ `MAX_EXTRA_PROFILES_PER_ACCOUNT` (3) → 409 `EXTRA_PROFILE_LIMIT`;
   - `slot` ≠ ativos + 1 → 409 `EXTRA_PROFILE_SLOT_TAKEN` (aba velha: aquela vaga já foi comprada).

   O perfil extra cancelado e ainda valendo conta como ativo até vencer.
3. **Mais de um, sem cobrança dobrada:**
   - a reivindicação passa a ser **por vaga** (`commerceClaimKey(produto, origem)`: o uuid fixo `00000000-0000-4000-8000-0000000e00<slot>` em hexadecimal). Duas abas na mesma vaga dividem a reivindicação e o checkout, e há uma cobrança só;
   - a vaga seguinte troca o checkout pago da anterior (`prepare` com `replaceCheckoutId`; as chaves de origem recomeçam só com `extra-profile:<n>`);
   - o lead antigo continua ligado à assinatura dele (renovações pelo `findLeadBySubscription`).
4. **Cancelar um:** "Cancelar este perfil extra" chama `DELETE /api/payments/my/subscriptions/:id` (rota de sempre). Vale até o fim do mês pago.
5. **Quando o perfil extra acaba:** o members soma `extraProfiles` só das matrículas ativas (`packages/members/src/application/profile-allowance/get-profile-allowance.service.ts:52-66`), então o teto cai sozinho. Nenhum perfil é apagado e o acesso das crianças não muda (é da conta, até o Lote 29); só fica bloqueado criar perfil acima do teto (`PROFILE_LIMIT_REACHED` do auth). A Conta mostra o recado de cobertura (9.1). O degrau não muda: o perfil extra é neutro (`FAMILY_TIER_NEUTRAL_PRODUCT_SKUS`).
6. **Termo:** página nova `/termos/perfil-extra` no funil (`content/termos-perfil-extra.ts`, `EXTRA_PROFILE_TERMS_VERSION = 'perfil-extra-2026-12-15'`), ligada no `termsForOffer` (`packages/funnel/src/pages/api/internal/commerce/[action].ts:33-44`). Sem ela o `inspect` dá `TERMS_UNAVAILABLE`. O texto vai para a Helena conferir.

---

## 7. O vínculo e o preço do código

**Muda agora:**
1. **Comprar, renovar ou trocar para o plano pelo código exige elegibilidade:** ao menos uma inscrição `confirmada` ou `aguardando_crianca` da conta numa instituição em que `institutionSellsCodePlan` (`em_uso` e `codigo`). O código desativado depois não tira o preço de quem já entrou (regra adotada 30). Conferido pelo funil na hora de cobrar (rota nova do `institutions`).
2. **A tela fala do vínculo:** de onde vem o acesso de cada filho, que instituição dá o preço do código, e "Se a família deixar de ter vínculo…, você não consegue assinar de novo nem renovar pelo preço do código. Nada é cancelado sem você pedir."
3. **Encerrar a última inscrição** (B4) com o plano pelo código: a janela ganha a frase da regra adotada 31. O plano **não** é cancelado (a regra 17 continua).

**Não muda agora (ressalvas):**
- A mensal pelo código continua renovando sem vínculo até a família cancelar (regra 6 contra regra 4.6: **decisão para a Helena**). Fica com o Lote 19, que trata a instituição tirando a família e a alta.
- O plano acabar não encerra a inscrição nem o vínculo `aluno`. Nada lê esse vínculo para mostrar a criança a alguém antes dos lotes 17 e 19, que precisam filtrar pelo plano ativo ou encerrar o vínculo, e decidir a frase "a Lia sai do contraturno".
- **Lote 16:** a troca para o código e a renovação não gravam `enrollment_plans`. A contagem de pagantes passa a ser pela conta (plano pelo código ativo + inscrição elegível naquela instituição), como o contrato do Lote 14 já previa ("ou pela conta", seção 4.6 de lá).

---

## 8. Mudanças por pacote

### 8.1 core

- **`packages/core/src/commerce/index.ts`** (união `CommerceOriginSchema`, `:67-85`), acréscimos:
  ```ts
  export const MAX_EXTRA_PROFILES_PER_ACCOUNT = 3
  z.strictObject({ kind: z.literal('family-plan'), offerRef, changeId: z.uuid().optional() }),
  z.strictObject({
    kind: z.literal('extra-profile'),
    slot: z.number().int().min(1).max(MAX_EXTRA_PROFILES_PER_ACCOUNT),
  }),
  ```
  Chaves no funil: `family-plan:<offerRef>`, `family-plan:<offerRef>:<changeId>`, `extra-profile:<slot>`. ⚠️ Os `switch` na origem precisam dos casos novos (funil `commerceOriginKey`, member-shell `originConfig` e `placeFor`).
- **Subpath novo `@sistemazero/core/family-plan`** (`src/family-plan/index.ts`, registrado no `exports` do `package.json`, **sem zod**: o navegador importa valores dele). Conteúdo exato na seção 11.3: constantes, `isExtraProfileOffer`, `familyPlanRank`, `planChangeCredit`, `planTargetQuote`, `resolveFamilyPlanCurrent`, os tipos e as listas de estados e motivos. Importa de `family-tier` e de `time`; nunca de pacote de serviço.
- Testes: `packages/core/tests/family-plan.test.ts` (novo) e o caso das origens novas em `src/commerce/commerce.test.ts`. `CLAUDE.md` do core.

### 8.2 payments

1. **Origem `PLAN_CHANGE`** (`packages/payments/src/domain/subscription/cancellation-record.ts:3-12,28-35`): `CancellationOrigin` += `'PLAN_CHANGE'`; `CancellationContext` += `{ origin: 'PLAN_CHANGE'; actorId: string }`, com o id da conta (uuid). O `restore` trata como pedido (`requestedAt` obrigatório, `actorId` válido). No `schema.ts:740-743`, o CHECK `subscription_cancellation_audit_origin_check` ganha `'PLAN_CHANGE'`; `db:generate` faz o drop e add do CHECK, mais largo (as linhas antigas passam). Confira no `_journal.json` o `when` acima de `1793877999977` e que o SQL só troca esse CHECK. Mapeador do `cancellation-record` e o espelho do Sentry (`MIRROR_SKIP`), se citarem origens.
2. **`CancelSubscriptionService.executeForPlanChange(consumerId, id, accountId, planChangeId)`** (`cancel-subscription.service.ts`, molde do `execute`, `:56-62`): escopado pelo consumidor (404 de outro), contexto `{origin: 'PLAN_CHANGE', actorId: accountId}`, log `subscription.cancellation.plan_change` com o `planChangeId`. Idempotente: já cancelada devolve a view.
3. **Rota consumidora `POST /subscriptions/:id/cancel`** (`packages/payments/src/interfaces/http/routes/subscriptions.routes.ts`, ao lado do `.delete('/:id')`, `:67-71`). Corpo `z.strictObject({ origin: z.literal('PLAN_CHANGE'), accountId: z.uuid(), planChangeId: z.uuid() })`. Resposta 200 `SubscriptionView`; 404 `SUBSCRIPTION_NOT_FOUND`; 409 `SUBSCRIPTION_CANCELLATION_PENDING`.
4. **A leitura da assinatura para o funil** (`GET /subscriptions/:id`, `subscriptions.routes.ts:64-66`): `GetSubscriptionService.execute` passa a anexar
   - `billing: SubscriptionBillingView` (do `SubscriptionBillingRepository.readForSubscriptions`, `packages/payments/src/infrastructure/persistence/drizzle/subscription-billing.repository.ts:39-110`), que ganha `paidCycle: { paymentId: string; amountInCents: number; paidAt: string | null } | null`: o mesmo `selectDistinctOn` (`:72-94`) seleciona também `payments.id`, `payments.amount` e `payments.paidAt` da cobrança PAID com período verificado;
   - `pendingOperation: PendingSubscriptionOperationView | null` (o `pendingOperationView`, `packages/payments/src/application/mappers/subscription-view.ts:15-28`).

   Campos opcionais em `SubscriptionView` (`:30-55`): a criação não os traz. `MySubscriptionView.billing` passa a trazer o `paidCycle` também (dado da própria pessoa).
5. Testes: `tests/application/cancel-plan-change.test.ts` (origem, escopo, idempotência, pendente), o bloco da rota em `tests/integration/http-server.test.ts` e o SQL do CHECK e do `paidCycle` em `tests/db/` (opt-in, banco local). `CLAUDE.md` do payments.

### 8.3 funil

**Tabela nova `funil.plan_changes`** (`src/db/schema.ts`, depois de `memberProductClaims`, `:346-358`), por `db:generate`, com vocabulário em texto e CHECK:

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid pk | `defaultRandom` |
| `account_id` | uuid not null | |
| `status` | text not null | CHECK em `PLAN_CHANGE_STATUSES` (`scheduling`, `scheduled`, `paying`, `completed`, `canceled`, `expired`) |
| `mode` | text not null | CHECK em `now`, `scheduled` |
| `reason` | text not null | CHECK em `PLAN_TARGET_REASONS` |
| `from_sku`, `to_sku` | text not null | CHECK nos SKUs do grupo |
| `from_offer_slug`, `to_offer_slug` | varchar(140) not null | |
| `to_offer_id` | uuid not null | |
| `from_kind` | text not null | CHECK em `subscription`, `one-time` |
| `from_subscription_id` | uuid null | |
| `from_lead_id` | uuid null | o lead da compra do plano atual (`findLeadBySubscription`) |
| `from_paid_payment_id` | uuid null | a cobrança usada no crédito |
| `from_paid_until` | timestamptz not null | |
| `to_price_cents` | integer not null | |
| `credit_cents` | integer not null default 0 | ≥ 0 |
| `first_charge_cents` | integer null | CHECK: `(mode = 'now') = (first_charge_cents is not null)`; com crédito > 0, `first_charge_cents >= 300 and first_charge_cents < to_price_cents` |
| `available_on` | date null | CHECK: `(mode = 'scheduled') = (available_on is not null)` |
| `old_cancel` | text not null default `'not-needed'` | CHECK em `not-needed`, `pending`, `requested`, `confirmed`, `failed` |
| `cancel_attempts` | integer not null default 0 | |
| `new_lead_id` | uuid null | |
| `contact_name` | varchar(200) not null | |
| `contact_email` | varchar(254) not null | |
| `notified_at`, `reminded_at`, `lease_until`, `completed_at` | timestamptz null | |
| `created_at`, `updated_at` | timestamptz not null default now() | |

Índices: único parcial `plan_changes_open_uq (account_id) where status in ('scheduling','scheduled','paying')`; `plan_changes_cycle_idx (status, available_on)`; `plan_changes_new_lead_idx (new_lead_id)`.

**Arquivos:**
- `src/server/member-commerce-origin.ts:6-15`: chaves das origens novas, **antes** do fallback `'community'`.
- `src/server/member-commerce-plan-group.ts`:
  - `commerceClaimKey(product, origin?)` (`:24-26`): grupo, vaga do perfil extra ou id do produto;
  - o `accessSchema` (`:34-45`) guarda `subscriptionId`, `expiresAt`, `productId` e `grantedAt`;
  - `otherFamilyPlanInAccess` (`:119-136`) aceita `ignoreSku`.
- `src/server/member-commerce-claim.ts:23-61`: `canReleaseProductClaim(…, { replacingLeadIds?, replacingSku? })`. Com o `claim.leadId` em `replacingLeadIds` e o lead pago e concedido, libera sem olhar o status da assinatura nem o outro plano daquele SKU. Sem isso, a troca bate no 409 `PAYMENT_IN_PROGRESS`, porque a reivindicação do grupo é da compra antiga.
- `src/server/family-plan.ts` (novo):
  - `readFamilyPlanFacts(gateway, repo, accountId)` (seção 3.2);
  - `planOptions(…)` → `FamilyPlanOptionsView`;
  - `familyPlanOriginGuard` e `extraProfileOriginGuard`, que rodam **antes da trava** e devolvem `{ refused: Response } | { quote, current, replacing, firstChargeCents, stack }`;
  - `schedulePlanChange`, `retargetPlanChange` e `cancelPlanChange`;
  - `makeCompletePlanChanges({ gateway, repo, log })`, o `afterGrant`.
- `src/server/plan-change-cycle.ts` (novo): `startPlanChangeCycle(db, deps, log)` (seção 4.2), ligado em `src/server/deps.ts:53`.
- `src/server/member-commerce.ts`:
  - ações novas `plan-options` e `plan-change` na lista (`:61-75`), tratadas **antes** do `inputSchema` genérico com o esquema próprio da seção 11.3, como o `default-offer` e o `enroll-existing-plan` (`:90-111`);
  - as guardas novas rodam ao lado do `institutionOriginGuard` (`:200-207`), nas mesmas ações;
  - o `institutionOriginGuard` passa a aceitar o plano pelo código pela origem `family-plan` (a guarda nova confere a elegibilidade);
  - `replace` (`:237-297`): também quando a guarda diz `renew-early`, `now`/`reactivate` sobre checkout pago da mesma oferta, ou a vaga seguinte do perfil extra (`prepare` zera as chaves de origem nesse caso);
  - o estado do checkout (`memberCheckoutState`) devolve `planChange` na troca na hora.
- `src/server/member-commerce-charge.ts`:
  - recebe da guarda `replacing`, `firstChargeCents` e `planChangeRow`;
  - usa `commerceClaimKey(product, current.origin)` (`:43-46`);
  - grava a linha `plan_changes` dentro da trava, antes do `savePlan` (`:201-210`);
  - no `rejectPlan` (`:221-228`), fecha a linha;
  - passa `firstChargeCents` e `stackOnActiveSameOffer` ao `prepare*` (`:178-197`).
- `src/server/member-commerce-store.ts`:
  - `prepare` (`:188-259`) com o reset de chaves;
  - `recover` (`:269-291`) casa também o `offerRef` na origem `family-plan`;
  - `savePlan` e `finish` (`:328-333`, `:145-175`) com a chave por origem;
  - métodos novos `planChanges.*` (insert, por lead, reivindicar para o ciclo, transições condicionais `where status = …`).
- `src/server/checkout.ts`: `CheckoutDeps.firstChargeCents?` e `stackOnActiveSameOffer?`.
  - Em `prepareSubscription` (`:761-844`), com `firstChargeCents`: recusa cupom, compara `expectedPriceCents` com a 1ª cobrança (`:794-795`), manda `firstChargeAmountInCents` só se < preço (`:810-811`) e põe `metadata.planChangeId`.
  - Em `preparePix`, o `stackOnActiveSameOffer` vai ao retrato.
- `src/server/purchased-offer-snapshot.ts`: campos opcionais `planChangeCreditCents` e `stackOnActiveSameOffer`.
- `src/server/members-grant.ts:66-83`: com `snapshot.stackOnActiveSameOffer`, manda `stackOnActiveSameOffer: true` ao members. O `afterGrant` (`:27`, `:112-114`) aceita a composição.
- `src/lib/gateway-client.ts`: `cancelSubscriptionForPlanChange(id, { accountId, planChangeId })` (prazo de 35 s, resposta tipada; rede e tempo viram `GatewayResult` 502/504) e `getCodePlanEligibility(accountId)` (HMAC `funnel`, 5 s); o fake ganha os dois.
- `src/pages/api/internal/commerce/[action].ts:47-55` e `src/pages/api/webhooks/payments.ts:21-32`: `afterGrant = composeAfterGrant(confirmInstitutionEnrollments, completePlanChanges)`, e `termsForOffer` com `extraProfileTermsFor`.
- `src/content/termos-plano-codigo.ts`: acrescenta a troca a pedido, o crédito proporcional, o pedido guardado e a renovação antecipada; sobe `CODE_PLAN_TERMS_VERSION` para `'plano-codigo-2026-12-15'`. O termo da Comunidade **não** muda.
- `src/content/termos-perfil-extra.ts` e `src/pages/termos/perfil-extra.astro` (novos).
- `src/server/codigo-page.ts`: as frases da seção 9.4.
- `packages/funnel/CLAUDE.md`.

### 8.4 members

1. **Link do lembrete** (`send-renewal-reminders.service.ts:121-126`): oferta do plano pelo código (`isCodePlanOfferSlug`) → `${kidsUrl}/login/responsavel?next=${encodeURIComponent('/pais/conta/planos')}`. O template `renewal-reminder` não muda.
2. **Nada de lembrete para quem já renovou** (`renewal-reminder.repository.ts:35-83`, CTE `eligible`): `not exists` de matrícula ativa do mesmo usuário e mesma `snapshot->>'offerSlug'` com `expires_at` maior. Vale para todo prazo fixo, inclusive a Comunidade anual no Pix (regra adotada 41).
3. **Período que começa no fim do atual** (`application/grant-entitlement/grant-entitlement.service.ts`): `GrantEntitlementCommand.stackOnActiveSameOffer?: boolean` (`:28-45`).
   - Com política `fixed`, o `execute` calcula **uma vez** `âncora = max(grantedAt, maior expiresAt ativo de matrícula sourceKind 'payment', mesma oferta, política fixed)` (método novo `EntitlementRepository.latestActiveFixedExpiry(userId, offerSlug, now)`, Drizzle e fake).
   - O `grantOneTime` (`:141-169`) calcula a validade a partir da âncora e grava `snapshot.accessStartsAt`.
   - Corpo da rota de grant: `stackOnActiveSameOffer: t.Optional(t.Boolean())` em `interfaces/http/dtos.ts` (perto de `:391`) e repasse em `routes/webhooks.routes.ts:128`. Sem declarar, o Elysia descarta o campo.
4. **`commerceAccess`** (`application/access-check/access-check.service.ts:38-54`): cada item ganha `grantedAt` (ISO). Só acréscimo.
5. **Fim do plano pelo código** (`application/renewal-reminder/send-access-ended-messages.service.ts` e o repositório, `:271` e `:454-499`): kinds novos `code_plan_subscription_ended` (assinatura `plano-familia-codigo-mensal` expirada nas últimas 72 h) e `code_plan_ended` (matrícula `fixed` de `plano-familia-codigo-6-meses` vencida nas últimas 72 h, sem outra da mesma oferta mais longa).
   - Os dois pulam a conta com `all_kids_courses` ativa fora daquela origem (outro plano).
   - Template `code-plan-ended` (`nome`, `link` = Kids Planos).
   - Deduplicação em `entitlement_lifecycle_messages_sent` (coluna text, sem migration).
6. Testes: o bloco do stack em `tests/integration/grant-*.test.ts`, o link em `tests/unit/renewal-reminder*.test.ts`, o SQL do `not exists` e dos kinds novos em `tests/db/access-ended-messages.repository.test.ts` (opt-in). `tests/unit/profile-allowance.test.ts` continua igual. `CLAUDE.md`.

### 8.5 institutions

1. **`InstitutionEnrollmentView.institutionSellsCodePlan: boolean`** (core `src/institutions/index.ts`, acréscimo; preenchido no `list` e no `get` do serviço pelo `institutionSellsCodePlan`).
2. **Rota interna nova `POST /institutions/internal/families/code-plan-eligibility`** `{ accountId }` (HMAC; confere `x-consumer-id === 'funnel'`, como as internas do Lote 14), `withStaff` **sempre** com `account_id = <conta>` (filtro de autorização, registrar no `CLAUDE.md`). Responde 200 `CodePlanEligibilityView`:
   ```ts
   {
     eligible: boolean
     institutions: { id: string; name: string; kind: InstitutionKind }[] // em ordem de confirmação
     enrollments: {
       id: string; institutionId: string
       status: 'confirmada' | 'aguardando_crianca'
       profileId: string | null
     }[]
   }
   ```
3. Testes: `tests/application/code-plan-eligibility.test.ts`, a rota em `tests/integration/enrollment-routes.test.ts` e, na bateria `tests/db/isolation.test.ts`, um caso: a consulta de A não traz inscrição de B.

### 8.6 catálogo

Nenhuma mudança de código nem de seed. As ofertas já existem (ressalva: aplicar o seed na staging). O Admin seguir sem campo para `paymentMethods`/`extraProfiles` não bloqueia este lote (o PATCH preserva os dois campos).

### 8.7 messaging (seed `packages/messaging/scripts/seed-templates.ts`)

- `plan-change-ready` (e-mail; `nome`, `plano`, `data`, `link`).
- `code-plan-ended` (e-mail; `nome`, `link`).

Textos na seção 9.5. Teste de cópia no molde de `tests/access-ended-copy.test.ts`. O e-mail só sai depois do deploy do messaging com o seed.

### 8.8 Borda e política Kids

| id | Onde | Método e caminho | Auth | Consumidores | Outros |
|---|---|---|---|---|---|
| `member-checkout-subscription-cancel` | `gateway.config.ts`, ao lado de `member-checkout-subscription-state` (`:540-548`) | POST `/subscriptions/:id/cancel` | hmac | `funnel` | `upstreamAuth: 'resign'`, `timeoutMs: 35_000`, 120/min por principal, corpo pequeno, `audit: {}` não (é S2S; a trilha fica no payments) |
| `institutions-internal-code-plan-eligibility` | módulo `api-gateway/src/infrastructure/config/institutions-routes.ts` | POST `/institutions/internal/families/code-plan-eligibility` | hmac | `funnel` | 1200/min, 4 KB, token interno |

- As ações novas do funil passam pela rota `member-commerce` de sempre (`gateway.config.ts:839-862`, 45 s): sem rota nova.
- **`kids-access-policy.ts` não muda.** As chamadas novas são HMAC entre serviços. As leituras do responsável (`/members/commerce/access`, `/members/profile-allowance`, `/payments/my*`, `/institutions/enrollments*`, `/auth/*`) já estão na lista dele (`api-gateway/src/application/auth/kids-access-policy.ts:47-83`). A criança não alcança nenhuma; o teste confere.
- Testes: `tests/unit/route-registry.test.ts` (`/subscriptions/:id/cancel` não colide com GET `/subscriptions/:id`), `tests/unit/institutions-config.test.ts` (rota só com `INSTITUTIONS_URL`, consumidor certo) e `tests/unit/kids-access-policy.test.ts` (o responsável e a criança não alcançam as duas rotas novas).

### 8.9 member-shell

- **`src/routes/commerce.ts`:**
  - `originConfig` (`:161-247`) ganha `family-plan` e `extra-profile`, antes do último ramo (que assume `origin.offerRef` de promoção). Só no público `kids` (adulto → `null` → 404).
  - `family-plan`: a oferta precisa ser do grupo (`familyPlanGroupOf`), sem a escolha de plano (sem alternador).
  - `extra-profile`: a oferta `perfil-extra-mensal`.
  - Nas duas, a elegibilidade local (`:272-299`) **não roda**: quem decide é o funil.
  - `COMMERCE_PLACES.kids.planos = 'pais-planos'` (`:53-62`) e `placeFor` (`:135-147`).
  - Erros novos do funil passam com o código e a frase.
- **`src/components/commerce/purchase-form.tsx` e `commerce-panel.tsx`:** com `view.planChange`, o resumo mostra "Hoje: R$ X" (com "desconto de R$ Y do seu plano atual") e "Depois: R$ Z por mês, a partir de <data>", e o pagamento manda `expectedPriceCents = firstChargeCents`. O "Pronto" da troca usa o `next` da página.
- **`src/routes/family-plans.ts` (novo)**, ligado em `src/index.ts`:
  - `familyPlanOptions` (GET);
  - `familyPlanChange` (POST `{op, toOfferSlug?, changeId?}`);
  - `familyPlanCancel` (POST `{extraProfiles: boolean}`, a orquestração da seção 4.5, que relê `plan-options` para achar os ids e nunca aceita id do navegador);
  - `parentCodeSubmit` (POST `{code}` → `normalizeInstitutionCode` → `{next: '/pais/codigo/<CÓDIGO>'}`, ou 400 `INVALID_CODE`).

  Sessão de responsável sem perfil e sem suporte (`createCommerceAccount`, `:106-133`). A leitura aceita suporte só de leitura; a escrita recusa (`SUPPORT_SESSION`).
- **`src/server/family-plans.ts` (novo, `shell.familyPlans`):** `readFamilyPlanOptions()` (Server Component; `ServiceRead<FamilyPlanOptionsView>`).
- **`src/lib/subscription-card.ts:2-25`:** `billing.paidCycle?` em `MySubscriptionView`.
- Testes: `tests/family-plans-routes.test.ts` (novo), o bloco do lote 15 em `tests/commerce-routes.test.ts`, os casos `planChange` e perfil extra na fixture `tests/fixtures/commerce-card.fixture.tsx`. `CLAUDE.md`.

### 8.10 Kids

- `src/app/pais/conta/page.tsx` e `account-client.tsx` (`:17-49`): a B8 (seção 9.1), com componentes em `src/app/pais/conta/_components/`:
  - `paying-today.tsx`;
  - `children-access.tsx`;
  - `code-dialog.tsx`;
  - `if-something-changes.tsx`;
  - `account-data.tsx` (o `PATCH /api/auth/me` que já existe: nome, sobrenome e celular).

  "Minhas compras" (`ParentSubscriptions`, `PurchaseHistory`, `PendingPurchases`, `purchase-history.tsx:145-299`) fica com o mesmo título.
- `src/app/pais/conta/planos/page.tsx` e `planos-client.tsx` (novos): a B9 (seção 9.2), com as janelas do mini checkout (`Dialog` + `CommercePanel`, molde de `_components/enrollment-checkout.tsx`), o valor da troca, o pedido guardado, cancelar e o perfil extra.
- Atalhos: `src/app/api/parents/planos/route.ts` (GET), `.../planos/troca/route.ts`, `.../planos/cancelar/route.ts` e `src/app/api/parents/codigo/route.ts`. Todos de 1 a 3 linhas, atrás de `requireParentGateAccountOnly`.
- `src/lib/codigo-inscricao.ts`:
  - frase da troca na 7.5 (`:189` e `existingPlanText`);
  - `profileLimitMessage` (`:285-291`) passa a apontar o perfil extra ("inclua um perfil extra em Conta, na tela Planos");
  - janela de encerrar (`:361-375`) com a frase da regra adotada 31 quando é a última inscrição elegível e o plano é pelo código.
- `src/app/pais/profile-allowance-note.tsx`: no teto com plano ativo, "Incluir um perfil extra" (link a Planos, preço da oferta).
- Testes: `tests/conta-planos.test.tsx` (novo) e `tests/planos-troca.test.tsx` (novo). Rodar os guardas `copy-vocabulario`, `copy-sem-travessao` e `copy-sem-ia`. `CLAUDE.md`.

### 8.11 Admin (uma linha)

`packages/admin/src/lib/referral-origin.ts`: `'pais-planos': 'Área dos pais · Planos'` na Origem das vendas. Fica com o agente B.

### 8.12 Migrations

| Pacote | Migration | Como | Conferir |
|---|---|---|---|
| funil | `plan_changes` | `bun run --filter @sistemazero/funnel db:generate` | `when` > `1795639626430`; só `CREATE TABLE` e índices |
| payments | CHECK de origem com `PLAN_CHANGE` | `bun run --filter @sistemazero/payments db:generate` | `when` > `1793877999977`; só o drop e add de `subscription_cancellation_audit_origin_check`; os outros CHECKs do audit continuam aceitando `PLAN_CHANGE` como origem "pedida" |

---

## 9. Textos

Regras de sempre: sem artigo nem pronome para a criança; `institutionPhrase` para a instituição; sem travessão; o vocabulário da regra 15. Todo valor entre colchetes vem do catálogo, da cotação ou da leitura (nada escrito à mão). Onde aparece "R$ 97", leia "o preço da mensal da Comunidade no catálogo"; sem ele, "o plano completo". Datas por extenso ("3 de outubro").

### 9.1 B8, Conta

- Título "Conta"; texto "De onde vem o acesso dos seus filhos, o que você paga e os seus dados."
- **Você paga hoje** (um bloco, conforme o estado):
  - C-M renovando: "[R$ 69,90] por mês" / "É o plano pelo código <da Clínica Girassol>, para até 2 filhos. O plano de [R$ 97] acrescenta o Arquipélago, o ranking geral e o Mural e o Clube dos Criadores." / "No cartão final [4321]. Próxima cobrança em [3 de outubro]."
  - Assinatura cancelada e ainda valendo: "Seu plano vale até [3 de outubro]. Não há próxima cobrança."
  - C-6: "[R$ 399] por 6 meses, pago no Pix" / "Vale até [3 de março]. Não renova sozinho."
  - K-M: "[R$ 97] por mês" / "É o plano de [R$ 97], para até 2 filhos." Se elegível: "Com o código <da Clínica Girassol>, o plano pelo código custa [R$ 69,90] por mês."
  - K-A no cartão: "[R$ 970] por ano" / "No cartão final [4321]. Próxima cobrança em [3 de setembro de 2027]."
  - K-A no Pix: "[R$ 970] por ano, pago no Pix" / "Vale até [data]. Perto do fim, mandamos o lembrete para renovar."
  - Manual: "O plano da família foi liberado pela nossa equipe."
  - Sem plano: "Você não paga nenhum plano agora." Se elegível: "Com o código <da Clínica Girassol>, o plano da família custa [R$ 69,90] por mês."
  - Perfis extras, uma linha cada: "Mais [1] perfil extra, [R$ 39,90] por mês."
  - Troca guardada: "**Troca guardada.** Em [3 de outubro], mandamos o link para assinar o [plano de R$ 97]."
  - Leitura falhou: "Não conseguimos conferir os planos da sua conta agora. Tente de novo em instantes."
- Botões: "Ver os planos"; "Trocar o cartão" (só com assinatura do plano renovando); "Cancelar o plano" (só com assinatura renovando; abre a janela da 9.2).
- Botão de contorno **"Tenho um código"**. Janela: título "Digite o código que você recebeu"; texto "A escola, a clínica ou o projeto educativo passa um código para as famílias."; campo "Código que você recebeu" (exemplo GIRASSOL-CRIAR); botão "Continuar"; erro "Confira o código: ele tem letras, números e hífen, como GIRASSOL-CRIAR."
- **De onde vem o acesso de cada filho**, um cartão por perfil:
  - linha 1, as inscrições confirmadas: escola "<Colégio Araucária>, contraturno, [6º ano]"; clínica "<Clínica Girassol>, atendimento"; parceira "<Projeto X>, projeto";
  - linha 2, em negrito:
    - plano pelo código ativo: "Entra pelo seu plano, com o código <da Clínica Girassol>." (a instituição da inscrição da criança; sem inscrição, a primeira da elegibilidade);
    - Comunidade: "Entra pelo seu plano de [R$ 97].";
    - manual: "Entra pelo plano da família.";
    - sem plano: "Sem o plano da família agora.";
  - link "Ver a inscrição <na Clínica Girassol>" para cada inscrição.
  - Recado de cobertura (com perfis > teto): "O plano cobre [3] crianças, e a sua família tem [4] perfis. Nada foi apagado. Para criar outro perfil, inclua um perfil extra."
  - Perfil extra sem plano: "Você tem [1] perfil extra sem o plano da família. Cada perfil extra só soma uma criança com um plano ativo. Para não pagar mais, cancele em Minhas compras."
- **Minhas compras:** como hoje.
- **Se algo mudar:**
  - "**Se você cancelar o plano,** as ferramentas livres ficam até o fim do período pago, em [data]. Tudo o que [Theo e Lia] criaram continua guardado."
  - (plano pelo código) "**Se a família deixar de ter vínculo com uma escola ou instituição,** você não consegue assinar de novo nem renovar pelo preço do código. Nada é cancelado sem você pedir."
  - (com perfil extra) "**Se um perfil extra terminar,** nenhum perfil é apagado. Só fica bloqueado criar outro perfil acima do que o plano cobre."
  - "**Em qualquer mudança,** o que eles criaram continua com eles."
- **Seus dados:** nome, e-mail, celular; "Alterar" (janela com nome, sobrenome e celular; "Para trocar o e-mail, fale com o Atendimento."). Erros: os do `authMe` de hoje.

### 9.2 B9, Planos

- "← Conta"; H1 "Planos"; texto "Você paga um plano só. Com o código de uma escola ou instituição, ele custa menos."
- **Cartão "Plano pelo código"** (chip "O seu plano" quando é o atual): "[R$ 69,90] por mês"; itens "Todos os cursos da Jornada do Criador", "Estúdio, Pinta, Pensa e Molda livres, para criar à vontade", "Até 2 filhos", "<O acompanhamento da Clínica Girassol> e <o encontro do contraturno do Colégio Araucária>" (das inscrições confirmadas), "Os cursos para pais e a área dos pais para você", "Ou 6 meses por [R$ 399], no Pix".
  - Ações: o atual renovando → "Cancelar o plano"; cancelado → "Voltar a assinar"; C-6 → "Renovar por mais 6 meses" (janela) ou "Vale até [data]. A renovação abre em [data]."; outro plano → "Passar para este plano" (escolha "Mensal no cartão" ou "6 meses no Pix"); sem plano → "Assinar este plano" (a mesma escolha).
  - Não elegível: "Para famílias de escolas e instituições parceiras, com o código delas." e o link "Tenho um código".
- **Cartão "Plano de R$ 97"** (chip "O mais completo"): "[R$ 97] por mês"; itens "Tudo do plano pelo código", "O Arquipélago e o ranking geral", "O Mural e o Clube dos Criadores, com famílias do Brasil inteiro", "Não depende de escola nem de instituição", "Ou [R$ 970] por ano". Ações análogas (escolha "Mensal no cartão", "Anual no cartão", "Anual no Pix").
- **Janela do valor da troca:**
  - `now` (subida): título "Se você passar para o [plano de R$ 97]"; "**Hoje você paga [R$ 27,10],** que é o preço do plano novo menos o que ainda falta do mês que você já pagou. A partir de [3 de outubro], [R$ 97] por mês." (anual: "[R$ 970] por ano."); "Você digita o cartão de novo. Por segurança, o Sistema Zero não guarda o número."; "A assinatura de hoje é cancelada assim que o pagamento novo for confirmado."; botão "Continuar para o pagamento".
  - `now` (voltar a assinar): "**Hoje você paga [R$ X],** descontados os dias que ainda faltam do período já pago. A partir de [data], [R$ 69,90] por mês."
  - `scheduled` com assinatura renovando: "Seu plano atual está pago até [3 de outubro], e a troca acontece nesse dia. Ao guardar o pedido, a assinatura de hoje deixa de renovar. Em [3 de outubro], mandamos por e-mail o link para assinar o [plano pelo código], e ele também aparece aqui. Até lá, tudo continua como está."; botão "Guardar o pedido".
  - `scheduled` com plano pago adiantado: "Seu plano foi pago até [data], sem devolução depois dos 7 dias. A troca acontece nesse dia: mandamos por e-mail o link para assinar o [plano], e ele também aparece aqui."
  - `scheduled` com motivo `overdue`: "O pagamento do seu plano está em aberto. Ao guardar o pedido, a assinatura de hoje é encerrada, e o link para assinar o [plano] aparece aqui em seguida."
  - Frase extra por motivo: `downgrade` "Quem passa para um plano menor troca no fim do período pago, e o plano de hoje vale até lá."; `credit-exceeds` "O que você já pagou é mais do que a primeira cobrança do plano novo, por isso a troca fica para o fim do período pago."; `renewal-close` "A próxima cobrança do seu plano é muito perto de hoje, por isso a troca fica para esse dia."
- **Faixa do pedido guardado** (no alto da B9): "**Troca guardada.** Em [data], mandamos o link para assinar o [plano]." Botões "Mudar a escolha" e "Desistir da troca".
  - Janela "Desistir da troca?": com a assinatura antiga cancelada, "A assinatura de antes já não renova. Seu plano termina em [data]. Depois disso, você assina de novo quando quiser."; com plano adiantado, "Seu plano termina em [data], como foi pago." Botões "Desistir" e "Voltar".
- **Troca pronta:** "**Sua troca está pronta.** Assine o [plano] para continuar." Botão "Assinar agora".
- **Janela "Cancelar o plano?"** (assinatura): "Você não é cobrado de novo, e o plano continua até o fim do período pago, em [data]. Depois disso, as ferramentas livres saem. Tudo o que [nomes] criaram continua guardado."
  - Com perfis extras, a caixa "Cancelar também [o perfil extra | os 2 perfis extras] ([R$ 39,90] por mês cada)." Sem marcar: "Os perfis extras continuam sendo cobrados até você cancelar cada um."
  - Com troca guardada: "A troca guardada também é desfeita."
  - Botões "Cancelar o plano" e "Manter o plano".
  - Plano adiantado: "Seu plano foi pago até [data] e não renova sozinho: não há nada a cancelar." Nos primeiros 7 dias: "Nos primeiros 7 dias, devolvemos o valor inteiro: fale com o Atendimento." (`PARENT_SUPPORT_HREF`).
- **Rodapé:** "O plano pelo código custa [R$ 69,90] enquanto a sua família estiver ligada a uma escola ou a uma instituição parceira." / "Tem mais de 2 filhos? Cada criança a mais entra com um perfil extra, por [R$ 39,90] por mês." Botão "Incluir mais uma criança".
  - Sem plano: "O perfil extra soma uma criança ao plano da família. Assine um plano primeiro."
  - No limite: "Para mais crianças, fale com o Atendimento."
  - Lista "Seus perfis extras": "Perfil extra · [R$ 39,90] por mês · próxima cobrança em [data]" e "Cancelar este perfil extra" (janela: "Você não é cobrado de novo, e este perfil extra vale até [data]. Depois disso, a conta passa a criar até [n] perfis. Nenhum perfil é apagado."); cancelado: "termina em [data]".
- **"Pronto" do mini checkout:**
  - troca: "Pronto. Seu plano agora é o [plano de R$ 97]." e "A assinatura de antes não renova mais."; botão "Ver os planos";
  - perfil extra: "Pronto. A sua família pode ter mais uma criança." e "Adicionar filho(a)" (→ `/pais/nova-crianca`).

### 9.3 Erros (o painel e a tela mostram a frase do servidor)

| Código | HTTP | Frase |
|---|---|---|
| `PLAN_CHANGE_STALE` | 409 | "Seu plano mudou desde que você abriu esta tela. Confira o valor de novo." |
| `PLAN_CHANGE_BUSY` | 409 | "Há uma cobrança ou alteração da sua assinatura em andamento. Tente de novo em alguns minutos." |
| `PLAN_CHANGE_OPEN` | 409 | "Você já tem uma troca guardada. Mude a escolha ou desista dela antes de pedir outra." (`details.changeId`) |
| `PLAN_CHANGE_SCHEDULE_REQUIRED` | 409 | "Esta troca acontece no fim do período pago. Guarde o pedido na tela Planos." |
| `PLAN_CHANGE_NOT_ALLOWED` | 409 | por `details.reason`: `same-plan` "Este já é o seu plano."; `manual-plan` "O seu plano foi liberado pela nossa equipe. Para trocar, fale com o Atendimento."; `not-yet` "A renovação abre em [data]."; `renew-elsewhere` "Perto do fim, mandamos o lembrete para renovar o anual."; `period-unknown` e `unknown` "Não conseguimos conferir o período pago agora. Tente de novo mais tarde." |
| `PLAN_CHANGE_NOT_FOUND` | 404 | "Não encontramos esta troca." |
| `CODE_PLAN_NOT_ELIGIBLE` | 409 | "O plano pelo código é para famílias inscritas numa escola ou instituição que oferece o código." |
| `FAMILY_PLAN_REQUIRED` | 409 | (a do Lote 14) "Não encontramos um plano da família ativo nesta conta." |
| `EXTRA_PROFILE_SLOT_TAKEN` | 409 | "Este perfil extra já foi incluído. Confira em Conta." |
| `EXTRA_PROFILE_LIMIT` | 409 | "A sua família já tem o número máximo de perfis extras por aqui. Para mais crianças, fale com o Atendimento." |
| `EXTRA_PROFILE_REQUIRES_PLANOS` | 403 | "O perfil extra é incluído na tela Planos, em Conta." |
| `ORIGIN_OFFER_MISMATCH` | 403 | "Esta compra não aceita esta oferta." |
| `PAYMENTS_UNAVAILABLE`, `INSTITUTIONS_UNAVAILABLE`, `CATALOG_UNAVAILABLE` | 503 | "Não conseguimos conferir os planos da sua conta agora. Tente de novo em instantes." |
| `INVALID_CODE` (BFF do código) | 400 | "Confira o código: ele tem letras, números e hífen, como GIRASSOL-CRIAR." |
| `SUBSCRIPTION_CANCELLATION_PENDING` | 409 | (a de hoje) "Pedido de cancelamento recebido. Estamos aguardando a confirmação da operadora." |
| `SUPPORT_SESSION` | 403 | "A sessão de suporte só olha. Peça à família para fazer a mudança." |

### 9.4 As frases de troca que voltam (regra adotada 22 aposentada)

- Funil, E1, "Já tem o plano da família?": acrescenta "Se preferir, pode trocar para o plano pelo código, em Conta, na tela Planos. A troca acontece no fim do período pago."
- Funil, B3, "Já paga os R$ 97?": a mesma frase.
- Kids 7.5, "Comunidade ativa": "Se preferir o plano pelo código, a troca fica em Conta, na tela Planos, e acontece no fim do período pago." (com link)
- Kids, janela de encerrar a última inscrição com o plano pelo código: "Sem outra inscrição, você não consegue assinar de novo nem renovar pelo preço do código. A mensal continua até você cancelar, em Conta."

### 9.5 E-mails

- `plan-change-ready`: assunto "Sua troca de plano está pronta, {{nome}}"; título "Sua troca está pronta"; "Olá, {{nome}}. Hoje termina o período pago do seu plano, como você pediu. Para continuar com o {{plano}}, assine pelo link."; "Você digita o cartão de novo. Nos planos pagos no Pix, você gera o código na hora."; botão "Assinar o {{plano}}" (`{{link}}`); "Se você já assinou, pode ignorar este e-mail."
- `code-plan-ended`: assunto "O plano pelo código terminou, {{nome}}"; "Olá, {{nome}}. O perfil, o posto da Jornada, os projetos e os jogos publicados continuam na conta."; "Para voltar, assine de novo em Conta, na tela Planos: com a inscrição numa escola ou instituição, pelo preço do código; sem ela, pelo plano completo."; botão "Ver os planos" (`{{link}}`).

---

## 10. Riscos de dinheiro e como cada um fecha

1. **Cobrança dobrada na troca na hora.** A nova só é criada depois de a guarda conferir, antes da trava, que a antiga tem pelo menos 2 dias até a próxima cobrança. A antiga é cancelada logo depois de a nova ser paga. Na hora do `pay`, se o ciclo pago mudou, 409 `PLAN_CHANGE_STALE`. Sobra uma janela de segundos (a antiga renovar entre o pagamento da nova e o cancelamento), que a margem torna impraticável. Se acontecer, o ciclo grava `funnel.plan_change.old_renewed_after_switch` (erro), ao conferir um `paidCycle` novo na antiga depois do `completed`, e o Atendimento estorna (ressalva).
2. **Renovação da antiga na troca guardada.** A antiga é cancelada **na hora do pedido**, com o aviso na tela; o link chega no dia do fim. Nada depende de uma rotina acertar a hora da renovação.
3. **Corrida entre abas:**
   - duas abas na mesma troca usam o mesmo checkout (único por conta e oferta) e a mesma reivindicação do grupo: uma cobrança só;
   - dois "Guardar o pedido" esbarram no índice único parcial (`PLAN_CHANGE_OPEN`);
   - aba velha do perfil extra recebe `EXTRA_PROFILE_SLOT_TAKEN`;
   - "Cancelar o plano" numa aba enquanto a outra paga a troca: o cancelamento é idempotente nos dois lados;
   - inscrição pelo código numa aba e troca na outra: a inscrição responde `FAMILY_PLAN_ACTIVE` antes de cobrar.
4. **Notificação atrasada da Efí.** A 1ª cobrança `waiting` deixa a linha `paying` e a antiga intacta. A notificação (ou a reconciliação do payments) confirma, e o `afterGrant` completa. Sem confirmação em 24 h, o `FirstChargeSetupService` cancela a recorrência nova, e o ciclo do funil fecha a linha. A margem de 2 dias cobre a espera.
5. **Pix pendente.** A troca na hora é só no cartão. Pix pendente de outro plano segura a reivindicação do grupo (`PAYMENT_IN_PROGRESS`) e recusa a troca. Pix da renovação dos 6 meses ou da compra guardada expira sem mudar nada (`restart` passa de novo pelas guardas).
6. **Troca no meio do ciclo.** O crédito é proporcional aos dias, sobre o valor pago, arredondado a favor da família. Descer de plano não usa crédito (acontece no fim). Voltar a assinar desconta os dias pagos.
7. **Estorno nos 7 dias.** O estorno é do Admin, como hoje, e não revoga acesso sozinho. Na troca, o arrependimento devolve o que a troca cobrou; o plano antigo, já cancelado, não volta sozinho (regra adotada 37). O Atendimento cancela a nova e, se for o caso, libera o antigo à mão.
8. **Renovação antecipada sem perder dias.** O members ancora o período novo no fim do atual (`stackOnActiveSameOffer`). O lembrete do período antigo não sai.
9. **Elegibilidade no escuro.** Sem o `institutions`, a compra ou troca para o código responde 503, e nada é cobrado. A leitura incompleta do members, do catálogo ou do payments dá `unknown` e recusa.
10. **Cancelamento que não confirma.** O ciclo repete por 48 h e grava erro alertável. O worker de cancelamento do payments também retoma.
11. **Assinatura com cobrança em andamento** (nova tentativa ou troca de cartão): `busy` recusa a troca até terminar. Sem isso, cancelar durante uma nova tentativa que pode cobrar deixaria a antiga paga e a nova também.

---

## 11. Divisão para implementar em paralelo

### 11.1 Agente A: core, payments, funil, members, institutions, api-gateway e messaging

Ordem: **primeiro o core** (os tipos da 11.3 são a interface do agente B), depois payments, institutions e borda, depois funil e members, por fim o seed do messaging.

Arquivos (só dele):
- **core:** `packages/core/src/commerce/index.ts`, `packages/core/src/family-plan/index.ts` (novo), `packages/core/package.json`, `packages/core/src/institutions/index.ts` (campo `institutionSellsCodePlan` e o tipo `CodePlanEligibilityView`), `packages/core/tests/family-plan.test.ts`, `packages/core/src/commerce/commerce.test.ts`, `packages/core/CLAUDE.md`.
- **payments:** `cancellation-record.ts` e o mapeador, `cancel-subscription.service.ts`, `subscriptions.routes.ts`, `dtos.ts`, `get-subscription` (serviço), `subscription-billing.ts`, `subscription-billing.repository.ts`, `subscription-view.ts`, `composition-root.ts`, `schema.ts`, a migration (gerada) com snapshot e journal, os testes e o `CLAUDE.md`.
- **funil:** `src/db/schema.ts`, a migration com snapshot e journal, `src/server/{family-plan,plan-change-cycle,member-commerce,member-commerce-charge,member-commerce-claim,member-commerce-plan-group,member-commerce-origin,member-commerce-store,checkout,purchased-offer-snapshot,members-grant,deps,codigo-page}.ts`, `src/lib/gateway-client.ts`, `src/pages/api/internal/commerce/[action].ts`, `src/pages/api/webhooks/payments.ts`, `src/content/{termos-plano-codigo,termos-perfil-extra}.ts`, `src/pages/termos/perfil-extra.astro`, os testes e fakes e o `CLAUDE.md`.
- **members:** `grant-entitlement.service.ts`, porta e repositório de entitlements, `dtos.ts`, `webhooks.routes.ts`, `access-check.service.ts`, `send-renewal-reminders.service.ts`, `send-access-ended-messages.service.ts`, `renewal-reminder.repository.ts` e a porta, os testes e o `CLAUDE.md`.
- **institutions:** o serviço da inscrição (view e elegibilidade), `enrollment.repository.ts`, `enrollment.routes.ts`, `server.ts` (se houver erro novo), os testes e o `CLAUDE.md`.
- **api-gateway:** `gateway.config.ts`, `institutions-routes.ts`, os testes e o `CLAUDE.md`.
- **messaging:** `scripts/seed-templates.ts` e o teste de cópia.

### 11.2 Agente B: member-shell, community-kids e a linha do Admin

Pode começar pelas telas com os tipos deste contrato e liga ao core quando o agente A avisar.
- **member-shell:** `src/routes/commerce.ts`, `src/routes/family-plans.ts` (novo), `src/server/family-plans.ts` (novo), `src/index.ts`, `src/components/commerce/{purchase-form,commerce-panel,commerce-copy}.ts(x)`, `src/lib/subscription-card.ts`, `src/lib/types.ts`, os testes e fixtures e o `CLAUDE.md`.
- **Kids:** `src/app/pais/conta/**`, `src/app/api/parents/{planos,codigo}/**`, `src/lib/codigo-inscricao.ts`, `src/app/pais/profile-allowance-note.tsx`, `src/app/pais/inscricao/[id]/inscricao-status-client.tsx`, os testes e o `CLAUDE.md`.
- **Admin:** `packages/admin/src/lib/referral-origin.ts` (uma linha).

Nenhum arquivo em comum. O funil (A) e o member-shell (B) só se falam pela rota `member-commerce` e pelos tipos do core.

### 11.3 A interface exata

**`@sistemazero/core/commerce`:** a seção 8.1.

**`@sistemazero/core/family-plan`:**
```ts
import type { FamilyPlanProductSku } from '../family-tier'
export { MAX_EXTRA_PROFILES_PER_ACCOUNT } from '../commerce'

export const PLAN_CHANGE_MIN_FIRST_CHARGE_CENTS = 300
export const PLAN_CHANGE_RENEWAL_MARGIN_DAYS = 2
export const CODE_PLAN_EARLY_RENEWAL_DAYS = 30
export const PLAN_CHANGE_REMINDER_AFTER_DAYS = 2
export const PLAN_CHANGE_EXPIRES_AFTER_DAYS = 30
export const EXTRA_PROFILE_OFFER_SLUG = 'perfil-extra-mensal'
export function isExtraProfileOffer(offer: { product: { sku: string } }): boolean
/** plano pelo código 1, Comunidade 2. */
export function familyPlanRank(sku: FamilyPlanProductSku): 1 | 2

export const PLAN_CHANGE_STATUSES = [
  'scheduling', 'scheduled', 'paying', 'completed', 'canceled', 'expired',
] as const
export type PlanChangeStatus = (typeof PLAN_CHANGE_STATUSES)[number]
export const PLAN_CHANGE_OPEN_STATUSES = ['scheduling', 'scheduled', 'paying'] as const
export const OLD_PLAN_CANCEL_STATES = [
  'not-needed', 'pending', 'requested', 'confirmed', 'failed',
] as const
export type OldPlanCancelState = (typeof OLD_PLAN_CANCEL_STATES)[number]
export const PLAN_TARGET_MODES = ['purchase', 'now', 'scheduled', 'renew-early', 'not-allowed'] as const
export type PlanTargetMode = (typeof PLAN_TARGET_MODES)[number]
export const PLAN_TARGET_REASONS = [
  'upgrade', 'reactivate', 'downgrade', 'prepaid', 'pix-target', 'overdue', 'renewal-close',
  'credit-exceeds', 'same-plan', 'not-eligible', 'eligibility-unknown', 'manual-plan', 'busy',
  'period-unknown', 'not-yet', 'renew-elsewhere', 'unknown',
] as const
export type PlanTargetReason = (typeof PLAN_TARGET_REASONS)[number]

export interface FamilyPlanOfferSummary {
  id: string; slug: string; name: string; productSku: string; priceCents: number
  pricingMode: 'one_time' | 'subscription'; billingIntervalMonths: number | null
  accessDurationValue: number | null; accessDurationUnit: string | null
  paymentMethods: ('pix' | 'card' | 'boleto')[] | null; guaranteeDays: number | null
}

export type FamilyPlanCurrent =
  | { state: 'none' }
  | { state: 'unknown' }
  | { state: 'manual'; sku: FamilyPlanProductSku }
  | {
      state: 'active'
      sku: FamilyPlanProductSku
      offerId: string
      offerSlug: string
      paidUntil: string // ISO, fim do período pago (sem a carência)
      billing:
        | {
            kind: 'subscription'
            subscriptionId: string
            renewing: boolean
            amountCents: number
            intervalMonths: number
            card: { brand: string; last4: string }
            paidPeriod: { startsAt: string; endsAt: string } | null
            paidCycle: { paymentId: string; amountCents: number } | null
            nextChargeOn: string | null // AAAA-MM-DD
            overdue: boolean
            busy: boolean
          }
        | { kind: 'one-time'; purchasedAt: string | null }
    }

export interface PlanTargetQuote {
  offerSlug: string
  mode: PlanTargetMode
  reason: PlanTargetReason | null
  priceCents: number
  creditCents: number
  firstChargeCents: number | null // só em 'now'
  recurringFrom: string | null // 'now'
  availableOn: string | null // 'scheduled'
  startsOn: string | null // 'renew-early'
}

export interface PlanChangeView {
  id: string
  status: PlanChangeStatus
  mode: 'now' | 'scheduled'
  reason: PlanTargetReason
  fromSku: FamilyPlanProductSku; fromOfferSlug: string
  toSku: FamilyPlanProductSku; toOfferSlug: string
  creditCents: number; firstChargeCents: number | null
  availableOn: string | null
  oldCancel: OldPlanCancelState
  createdAt: string
}

export interface FamilyPlanOptionsView {
  current: FamilyPlanCurrent
  eligibility: {
    codePlan: 'yes' | 'no' | 'unknown'
    institutions: { id: string; name: string; kind: 'escola' | 'clinica' | 'parceira' }[]
  }
  offers: {
    codeMonthly: FamilyPlanOfferSummary | null
    codeSixMonths: FamilyPlanOfferSummary | null
    communityMonthly: FamilyPlanOfferSummary | null
    communityAnnual: FamilyPlanOfferSummary | null
    extraProfile: FamilyPlanOfferSummary | null
  }
  targets: PlanTargetQuote[] // uma por oferta do grupo existente
  openChange: PlanChangeView | null
  extraProfiles: {
    active: number
    max: number
    nextSlot: number | null
    canBuy: boolean
    reason: null | 'no-plan' | 'limit' | 'unknown' | 'no-offer'
    subscriptions: { subscriptionId: string; renewing: boolean; paidUntil: string | null }[]
  }
  checkedAt: string
}

/** No estado do checkout (inspect/pay/status) da troca na hora. */
export interface FamilyPlanCheckoutChange {
  changeId: string | null
  creditCents: number
  firstChargeCents: number
  listPriceCents: number
  recurringFrom: string
  fromOfferSlug: string
}

export function planChangeCredit(input: {
  paidCents: number
  periodStartsAt: string
  periodEndsAt: string
  now: Date
}): { totalDays: number; remainingDays: number; creditCents: number }

export function planTargetQuote(input: {
  now: Date
  current: FamilyPlanCurrent
  target: FamilyPlanOfferSummary
  codeEligibility: 'yes' | 'no' | 'unknown'
}): PlanTargetQuote

export function resolveFamilyPlanCurrent(input: {
  items: readonly {
    productId: string; offerId?: string | null; subscriptionId?: string | null
    expiresAt: string | null; grantedAt?: string | null; kind: string; accessType?: string | null
  }[]
  offerSkus: ReadonlyMap<string, string | null> | null
  offers: ReadonlyMap<string, FamilyPlanOfferSummary> // pelo id da oferta
  subscriptions: ReadonlyMap<string, {
    status: string; cancelRequestedAt: string | null; amountCents: number
    intervalMonths: number; card: { brand: string; last4: string }
    paidPeriod: { startsAt: string; endsAt: string } | null
    paidCycle: { paymentId: string; amountCents: number } | null
    nextExecution: string | null; pendingOperation: boolean
  } | null> // null = o payments não respondeu
  now: Date
}): FamilyPlanCurrent
```

**Ações novas do funil** (S2S do member-shell pela rota `member-commerce`, com o token interno):

| Ação | Corpo | Resposta |
|---|---|---|
| `POST /funnel/internal/commerce/plan-options` | `{ account }` (o mesmo objeto de hoje; só `audience: 'kids'`) | 200 `FamilyPlanOptionsView`; adulto 404 |
| `POST /funnel/internal/commerce/plan-change` | `{ account, data: { op: 'schedule'; toOfferSlug } \| { op: 'retarget'; changeId; toOfferSlug } \| { op: 'cancel'; changeId } }` | 200 `{ change: PlanChangeView }`; erros da 9.3 (`PLAN_CHANGE_OPEN`, `PLAN_CHANGE_NOT_ALLOWED`, `PLAN_CHANGE_NOT_FOUND`, `CODE_PLAN_NOT_ELIGIBLE`, `PLAN_CHANGE_BUSY`, 503) |
| `inspect`/`pay`/`status`/`restart`/`recover` de sempre | origem `family-plan` (com ou sem `changeId`) ou `extra-profile` | o estado de sempre, mais `planChange: FamilyPlanCheckoutChange` na troca na hora; erros da 9.3 |

**Rotas do BFF do Kids** (atalhos do member-shell, `requireParentGateAccountOnly`):

| Rota | Vai para |
|---|---|
| `GET /api/parents/planos` | funil `plan-options` |
| `POST /api/parents/planos/troca` `{op, toOfferSlug?, changeId?}` | funil `plan-change` |
| `POST /api/parents/planos/cancelar` `{extraProfiles: boolean}` | funil `plan-change cancel` (se há pedido aberto), depois `DELETE /payments/my/subscriptions/:id` do plano e, marcado, de cada perfil extra; 200 `{ plan: 'canceled' \| 'pending' \| 'none' \| 'failed', extras: { subscriptionId, result }[], change: 'canceled' \| null }` |
| `POST /api/parents/codigo` `{code}` | 200 `{ next }`; 400 `INVALID_CODE` |
| `POST /api/commerce` (já existe) | origens `family-plan` e `extra-profile` |
| `DELETE /api/payments/my/subscriptions/[id]` (já existe) | cancelar um perfil extra |

**Payments** (interno ao agente A): `POST /subscriptions/:id/cancel` (8.2) e o `GET /subscriptions/:id` com `billing.paidCycle` e `pendingOperation`.

**Institutions** (interno ao agente A): `POST /institutions/internal/families/code-plan-eligibility` (8.5).

**Members** (interno ao agente A): `stackOnActiveSameOffer` no corpo do grant; `grantedAt` nos itens do `commerce/access`.

---

## 12. Testes

**"Pronto quando": as três trocas (código para R$ 97, R$ 97 para código, cancelar) funcionam sem cobrança dobrada, mais a renovação e o perfil extra.**

**Funil**, `tests/integration/family-plan-change.test.ts` (novo; fakes de borda, catálogo, members, payments e institutions; loja do mini checkout de sempre):
1. **Código → R$ 97 na hora:**
   - C-M paga de 3/9 a 3/10 e relógio em 3/9: `plan-options` cota K-M com `firstChargeCents` 2710 e `recurringFrom` 2026-10-03;
   - `pay` chama `createSubscription` **uma vez**, com `amountInCents` 9700 e `firstChargeAmountInCents` 2710;
   - a ordem é pagamento confirmado → grant → `cancelSubscriptionForPlanChange` da antiga (`PLAN_CHANGE`, conta e id da troca) → linha `completed`;
   - a antiga **não** é cancelada antes do pagamento novo.
2. Meio do mês: o crédito proporcional arredonda para cima (casos de 31, 30 e 28 dias); valor pago com cupom entra pelo valor pago.
3. Cartão recusado na troca: a antiga não é tocada, a linha fica `canceled` e a nova tentativa funciona.
4. Menos de 2 dias para a próxima cobrança da antiga: `scheduled` (`renewal-close`); `pay` sem `changeId` dá 409 `PLAN_CHANGE_SCHEDULE_REQUIRED`.
5. Ciclo pago mudou entre o `inspect` e o `pay`: 409 `PLAN_CHANGE_STALE`, sem chamar o payments.
6. Cancelamento da antiga: 409 pendente vira `requested`; 5xx vira `pending`, e o ciclo repete até `confirmed`; 404 vira `failed` com o log.
7. **R$ 97 → código, pedido guardado:**
   - `schedule` cancela K-M na hora;
   - o ciclo manda `plan-change-ready` no `available_on` às 8 h e de novo 2 dias depois;
   - "Assinar agora" com `changeId`, com o acesso antigo ainda ativo (carência), passa pela reivindicação (`replacing`) e cobra C-M pelo preço cheio;
   - linha `completed`, sem segundo cancelamento.
8. Sem elegibilidade: 409 `CODE_PLAN_NOT_ELIGIBLE`; `institutions` fora: 503 e nada é cobrado.
9. Plano adiantado (C-6 → K-M e K-A no Pix → C-M): `scheduled` sem cancelar nada. Comprar C-M com C-6 valendo pela origem `family-plan` sem `changeId` é recusado (o fecho da ressalva do Lote 13).
10. Cobrança em aberto: `schedule` cancela primeiro e `available_on` = hoje. Com `pendingOperation`: 409 `PLAN_CHANGE_BUSY`.
11. Duas abas: dois `pay` da mesma troca dão um `createSubscription` só; dois `schedule` dão um pedido só, e o segundo recebe `PLAN_CHANGE_OPEN`.
12. Notificação atrasada: 1ª cobrança PENDING deixa a linha `paying` e a antiga intacta; o webhook `payment.paid` completa e cancela a antiga.
13. Desistir do pedido guardado: `cancel` → `canceled` e nenhuma chamada ao payments. `retarget` troca o alvo e o `available_on` fica igual.
14. **Renovação:**
    - C-6 nos últimos 30 dias: `renew-early`, troca do checkout pago e `stackOnActiveSameOffer: true` no grant;
    - fora da janela: `PLAN_CHANGE_NOT_ALLOWED` `not-yet`;
    - C-6 vencido: `purchase` com elegibilidade;
    - C-M cancelada e valendo: `reactivate` com crédito, ou `scheduled` com `credit-exceeds`.
15. **Perfil extra:**
    - vaga 1 compra;
    - vaga 2 depois de a 1 paga troca o checkout e gera uma segunda assinatura;
    - aba velha com a vaga 1 recebe `EXTRA_PROFILE_SLOT_TAKEN`;
    - sem plano, `FAMILY_PLAN_REQUIRED`; na 4ª vaga, `EXTRA_PROFILE_LIMIT`;
    - perfil extra pela origem `community` recebe 403 `EXTRA_PROFILE_REQUIRES_PLANOS`;
    - duas abas na mesma vaga geram uma cobrança.
16. **Não regressão:**
    - compra da Comunidade pela origem `community` e pela página pública igual à de hoje;
    - inscrição pelo código (Lote 14) igual, inclusive `FAMILY_PLAN_ACTIVE`;
    - cupom na assinatura do checkout público igual;
    - compra sem origem nova não chama `institutions` nem `plan_changes`.

Unidades do funil: `commerceOriginKey` das origens novas, `commerceClaimKey` por vaga, `canReleaseProductClaim` com `replacing`, `prepareSubscription` com `firstChargeCents`, `termsForOffer` do perfil extra, `codigo-page` com as frases novas, e o ciclo com relógio falso (`tests/unit/plan-change-cycle.test.ts`). Banco opt-in (`member-commerce-postgres.test.ts`): o índice único parcial e as transições condicionais.

**Core**, `tests/family-plan.test.ts`:
- a régua da 3.4 em tabela (cada linha uma vez, inclusive a ordem);
- o exemplo da B9 (2710);
- crédito com arredondamento e virada da meia-noite de São Paulo;
- `resolveFamilyPlanCurrent` (presente não conta, manual, renovando vence, carência fora do `paidUntil`, `unknown` sem payments);
- `isExtraProfileOffer` e as origens no schema.

**Payments:** origem `PLAN_CHANGE` no registro e no audit (o CHECK em banco opt-in); rota escopada pelo consumidor; idempotência; `GET` com `billing.paidCycle` e `pendingOperation`.

**Members:**
- o grant com `stackOnActiveSameOffer` ancora no fim do período atual da mesma oferta, nunca numa assinatura, e sem ele fica como antes;
- o link do lembrete do plano pelo código;
- quem já renovou não recebe lembrete;
- `code-plan-ended` nos dois casos e pulado com outro plano ativo;
- `profile-allowance.test.ts` sem mudança.

**Institutions:** elegibilidade pelos estados e situações da instituição; só a conta pedida; `institutionSellsCodePlan` na view; consumidor `funnel`; bateria em banco de verdade.

**Borda:** as duas rotas, consumidores, colisões e a política Kids sem mudança.

**Member-shell:**
- `originConfig` das origens novas (Kids sim, adulto 404, oferta fora do grupo 404);
- a elegibilidade local não roda para elas;
- `place` `pais-planos`;
- o BFF de Planos (leitura com suporte só de leitura, escrita recusada, cancelar orquestrado com falha parcial);
- o código normalizado;
- o painel com `planChange` manda `expectedPriceCents` = 1ª cobrança.

**Kids:**
- B8 nos estados da 9.1, inclusive cobertura, perfil extra sem plano e troca guardada;
- B9 nos modos (`purchase`, `now`, `scheduled` pelos motivos, `renew-early`, `not-allowed`), a janela do valor, o pedido guardado (mudar e desistir), "Sua troca está pronta", cancelar com e sem perfis extras, e o perfil extra (incluir, limite, cancelar um);
- sessão de criança não vê preço nem oferta;
- os guardas de cópia.

**Na staging (fechamento do lote, com o seed aplicado):** C-M → K-M na hora com cartão de teste (a 1ª cobrança com o crédito e a antiga cancelada); K-M → C-M guardado (a antiga cancelada e o link no dia; dá para simular o `available_on` no banco); perfil extra 1 e 2; renovar os 6 meses (Pix de teste). O que não der vira ressalva.

---

## 13. Regras adotadas (entram em `REGRAS-DE-NEGOCIO.md`, seção 17, e no controle)

A regra 22 (Lote 14) sai: as frases da troca voltam às telas (9.4).

23. **Crédito da troca:** proporcional aos dias que faltam no ciclo pago (dias de São Paulo), sobre o valor que a família pagou, arredondado a favor dela.
24. **Troca na hora só para subir:** para o plano de R$ 97, ou de mensal para anual, numa assinatura no cartão, com a primeira cobrança de pelo menos R$ 3 e, com a assinatura atual renovando, pelo menos 2 dias até a próxima cobrança dela. Descer de plano, ir para o Pix ou sair de plano pago adiantado acontece no fim do período pago. Assim a família nunca usa o plano maior nos dias que já foram descontados.
25. **Pedido guardado:** a assinatura atual deixa de renovar na hora, com aviso na tela. O link chega por e-mail na manhã do dia em que o período pago termina, de novo 2 dias depois, e o pedido vence 30 dias depois. Cancelar na hora evita depender de uma rotina acertar o dia da renovação.
26. **Desistir do pedido guardado** não desfaz o cancelamento da assinatura antiga (a Efí não reativa); a família assina de novo quando quiser.
27. **Plano com pagamento em aberto:** o pedido guardado encerra a assinatura antiga primeiro e libera o link na hora.
28. **Renovação antecipada dos 6 meses:** nos últimos 30 dias, com o período novo começando no fim do atual.
29. **Voltar a assinar a mensal cancelada que ainda vale:** é a troca para o mesmo plano, com o crédito dos dias pagos.
30. **Preço do código:** comprar, renovar ou trocar pelo código pede inscrição confirmada (ou esperando a criança) numa instituição em uso que vende pelo código. O código desativado depois não tira o preço de quem já entrou.
31. **Encerrar a última inscrição não cancela a mensal do código** (regra 6 vence): só impede assinar de novo e renovar os 6 meses pelo código. **Decisão para a Helena:** a regra 4.6 pede o fim no período pago.
32. **Perfil extra:** só com o plano da família ativo, até 3 por conta pela tela; mais que isso, pelo Atendimento. O limite evita assinaturas por engano.
33. **Perfil extra que acaba:** nenhum perfil é apagado e o acesso das crianças não muda até o Lote 29; só fica bloqueado criar perfil acima do teto.
34. **Cancelar o plano não cancela os perfis extras**, a menos que a família marque na mesma janela.
35. **Plano liberado à mão pela equipe** não troca pela tela: é pelo Atendimento.
36. **O botão da Conta é "Tenho um código"** até o bilhete existir (Lote 28), e o cartão "Só com a escola" só aparece com vaga paga pela escola (Lote 29). A tela só fala do que existe.
37. **Arrependimento de uma troca nos 7 dias** é pelo Atendimento; o plano antigo não volta sozinho.
38. **A instituição do "preço do código"** é a da inscrição da criança; na frase geral, a da inscrição confirmada mais antiga, e com mais de uma, todas.
39. **"Se você cancelar, <nome> sai do contraturno"** fica fora até o Lote 19 decidir o fim do vínculo junto com o plano.
40. **A Comunidade anual no Pix renova pelo lembrete de sempre** (fora da tela Planos), como hoje.
41. **Nenhum lembrete de renovação para quem já renovou** a mesma oferta (vale para todo prazo fixo).

---

## 14. Ressalvas para o controle

- O seed do catálogo (Lotes 13 e 14) segue sem aplicar na staging: bloqueia o teste de verdade.
- **Lote 16:** a troca para o código e a renovação não gravam `enrollment_plans`; contar as famílias pagantes pela conta.
- **Lote 19:**
  - o fim do vínculo quando o plano termina;
  - a instituição tirando a família e a alta, com o que acontece com a mensal do código (decisão da regra 31);
  - a frase do contraturno no cancelar;
  - o profissional e a escola filtrarem pelo plano ativo.
- **Lote 28:** o bilhete no botão da Conta (o campo já posta no BFF, e o ramo do bilhete entra antes do da instituição).
- **Lote 29:** cobertura por criança (regra adotada 1), as vagas da escola, o cartão "Só com a escola", e o `/commerce/access` expondo a origem da matrícula.
- O Admin sem campo para `paymentMethods`/`extraProfiles` (lote do Admin).
- O checkout público da Comunidade não tem trava de grupo: a família com o plano pelo código ainda consegue comprar a Comunidade pela página pública (já existe hoje).
- O e-mail `subscription-ended-kids` da Comunidade aponta a página pública mesmo para quem tem pedido guardado.
- O aviso `kids-new-access` de sempre também sai na troca e no perfil extra.
- O estorno não revoga acesso sozinho (já existe hoje); o Atendimento faz estorno, cancelamento e revogação à mão.
- A janela irredutível de segundos entre o pagamento da nova e o cancelamento da antiga (risco 10.1).
- A confirmação na documentação da Efí de que não há data de início na assinatura no cartão (2.5).
- Termos para a Helena conferir: plano pelo código (versão nova) e perfil extra.
- Telas B8 e B9 não conferidas no navegador sem login e banco, se for o caso.
- Typecheck de core, payments, funnel, members, institutions, api-gateway, messaging, member-shell, community-kids e admin com o CI. Testes de banco opt-in: sem banco local, fica a ressalva.

**Tarefas do Lote 15 no controle** (substituem as quatro de hoje):
- [ ] Core: origens novas e régua da troca (`@sistemazero/core/family-plan`)
- [ ] Payments: origem `PLAN_CHANGE`, rota de cancelar da troca, ciclo pago na leitura (migration do CHECK)
- [ ] Funil: `plan_changes` (migration), ações `plan-options` e `plan-change`, guardas, troca na hora, pedido guardado e o ciclo, renovação, perfil extra, termos
- [ ] Members: período que começa no fim do atual, link e corte do lembrete, aviso de fim do plano pelo código
- [ ] Institutions: elegibilidade ao código e campo na view
- [ ] Borda: rota de cancelar da troca e a de elegibilidade (política Kids sem mudança)
- [ ] Messaging: `plan-change-ready` e `code-plan-ended`
- [ ] Member-shell: origens no mini checkout, BFF de Planos e do código, valor da troca no painel
- [ ] Kids: Conta (B8), Planos (B9), frases de troca de volta, perfil extra no teto

---

## Arquivos mais importantes para a implementação

- `packages/core/src/family-plan/index.ts` (novo)
- `packages/funnel/src/server/family-plan.ts` (novo) e `packages/funnel/src/server/plan-change-cycle.ts` (novo)
- `packages/funnel/src/server/member-commerce.ts`, `member-commerce-charge.ts` e `member-commerce-claim.ts`
- `packages/payments/src/application/cancel-subscription/cancel-subscription.service.ts` e `src/domain/subscription/cancellation-record.ts`
- `packages/members/src/application/grant-entitlement/grant-entitlement.service.ts`
- `packages/member-shell/src/routes/commerce.ts` e `src/routes/family-plans.ts` (novo)
- `packages/community-kids/src/app/pais/conta/planos/planos-client.tsx` (novo)

### Arquivos críticos para a implementação (Critical Files for Implementation)

- C:\Users\tocha\projects\sistema-zero\packages\funnel\src\server\member-commerce.ts
- C:\Users\tocha\projects\sistema-zero\packages\funnel\src\server\member-commerce-charge.ts
- C:\Users\tocha\projects\sistema-zero\packages\payments\src\application\cancel-subscription\cancel-subscription.service.ts
- C:\Users\tocha\projects\sistema-zero\packages\core\src\family-tier\index.ts (e o subpath novo `src/family-plan/index.ts` ao lado)
- C:\Users\tocha\projects\sistema-zero\packages\member-shell\src\routes\commerce.ts
---

## Acertos da revisão (sessão principal, 29/11/2026)

1. **Efí, data de início:** antes de programar a troca, quem implementa o payments confere na documentação oficial da Efí (`dev.efipay.com.br`, assinaturas no cartão) que a assinatura não aceita data de início. Se aceitar, NÃO mude o desenho sozinho: pare e avise a sessão principal (o pedido guardado poderia virar assinatura agendada).
2. **O pedido guardado avisa com todas as letras** (textos 9.2 e a janela de confirmação): a assinatura atual deixa de renovar agora; o plano atual vale até `<data>`; nesse dia chega o link para assinar o novo plano; **se a família não assinar, o acesso termina em `<data>`**; desistir do pedido não religa a assinatura antiga. O botão de confirmar diz o que faz ("Guardar o pedido e parar a renovação"), nunca só "Confirmar".
3. **Falha de dinheiro é alerta:** `funnel.plan_change.old_cancel_failed`, `funnel.plan_change.old_renewed_after_switch` e qualquer falha de cancelar a assinatura antiga depois de a nova ser paga saem como `logger.error` (o que o Sentry pega), com o id da troca, a conta e a assinatura, sem dado pessoal. O Admin ganha essa lista só num lote do Admin (ressalva).
4. **Divisão em três agentes, não dois** (a parte do agente A da seção 11.1 é grande demais): primeiro o **core** sozinho; depois, em paralelo e sem arquivos em comum, (A1) payments, institutions, members, api-gateway e messaging; (A2) funil; (B) member-shell, Kids e a linha do Admin.

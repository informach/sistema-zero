# MP-12: compra do pacote familiar na staging (28/12/2026)

A compra de verdade do pacote familiar, feita pela porta da conta da Família, na staging, com a
homologação da Efí (`EFI_SANDBOX=true`) e o cartão de teste da Efí. A dona passou esta conferência
para mim em 28/12 ("Essas coisas você mesmo pode fazer").

## Contas

Duas contas compradoras novas, só de teste, criadas no Auth da staging pelo `scripts/seed-admin.ts`
(papel `customer`, e-mail `@teste.invalid`), cada uma com a própria família
(`POST /auth/families/initial`) e excluída das métricas (`POST /payments/admin/metrics-exclusions`).
As credenciais ficam fora do repositório. Ninguém comprou em nome de uma pessoa de verdade.

| Conta | Família | Plano |
| --- | --- | --- |
| `acdd8dbb-ae12-44e6-bbf1-132b848b5d57` | `c03c65d1-bc24-4efa-b27d-dcf7340d2ede` | mensal |
| `6f924eaa-20bc-410a-9de5-0468564f532a` | `b651ec36-2d76-4af0-9215-1f5b7059dfff` | 12 meses |

## O caminho

O mesmo da tela `/conta/assinar`, pela borda, com o token da sessão regular da conta:

1. `POST /funnel/internal/family-account/subscribe-quote` com `{plano, extras: 0}`;
2. `GET /payments/my/card-config` (ambiente `sandbox`);
3. o cartão vira token no navegador, com o SDK `payment-token-efi` 3.3.0, num Chromium sem interface
   (cartão de teste Visa terminado em 0087, que a homologação aprova);
4. `POST /funnel/internal/family-account/subscribe-order` com o aceite dos termos de cada componente;
5. `POST /funnel/internal/family-account/subscribe-status` até a entrega.

Nada do cartão nem dos tokens foi gravado ou impresso.

## Plano de 12 meses: pago e entregue

- Cotação: um componente, "Assinatura familiar — 12 meses", R$ 3.190,00, cobrança única, Pix ou
  cartão.
- Pedido `1b2ea02a-4886-4641-aaba-a3cbf9ff51db`: 200 em 1.269 ms, cobrança `one_time` enviada.
- Na primeira consulta, menos de 30 s depois: pedido `fulfilled`, cobrança `paid`, componente pago e
  entregue, período de `2026-12-28T12:19:24.083Z` a `2027-12-28T12:19:24.083Z`.
- No Members (leitura em transação somente leitura no banco da staging):
  - uma fonte `purchase` `64406ece-b32c-4f5b-99db-894ce8df8e2f`, `confirmed`, versão 1, da família
    compradora;
  - o período pago dela em `purchase_source_periods`, o mesmo do pedido, sem base (é a base);
  - sete direitos ativos da fonte, política `family-purchase-fulfillment-v1`, até
    `2027-12-28T12:19:24.083Z`: o catálogo digital da família, a Jornada Kids, o Arquipélago
    (Vagalume) e as ferramentas Estúdio, Pinta, Molda e Pensa.
- A pergunta de hospedar do Multiplayer ao Members
  (`/members/internal/multiplayer/hosting-decisions`, feita de dentro do serviço multiplayer da
  staging com o token próprio):

| Pergunta | Resposta |
| --- | --- |
| adulto, JavaScript, reconferência (`edge: null`) | `allowed: true`, `accessEnd: 2027-12-28T12:19:24.083Z`, reconferência em 1 h, política 2 |
| adulto, Python, reconferência | `allowed: false`, `editor_rights` |
| adulto, JavaScript, abertura com a extensão `multiplayer` | `allowed: false`, `extension_locked` |

Leitura:
- **O Estúdio Completo do adulto vem do pacote.** O JavaScript abre, e o fim do acesso de quem
  hospeda é o fim do pacote.
- **Hospedar não tem carência.** O `accessEnd` é o fim da cobertura do editor (`coverageEnd`), como
  manda a regra da MP-11 no Passo 2. As carências T + 30 dias (salvar) e T + 90 dias (abrir) valem
  para o trabalho guardado, não para abrir sala. O "mais a carência" do roteiro de 24/12 estava
  impreciso, e a decisão real segue o código.
- **O Python pede um curso.** A regra do editor exige um curso Python concluído para criar em
  Python ("Conclua um curso Python para liberar a criação no Estúdio Completo."). A conta nova não
  tem, e a negação é a esperada.
- **A trava da extensão continua.** Abrir sala com a extensão instalada é recusado, como a dona
  decidiu em 27/12: a extensão fica travada e só a equipe abre sala até o curso dos blocos sair.

## Plano mensal: enviado, pendente na Efí, sem direito

- Cotação: "Assinatura familiar — mensal", R$ 297,00, recorrente, só cartão.
- Pedido `007c1462-529c-4835-9e53-b7e9e67e4933`: assinatura criada na Efí (`110948`), primeira
  cobrança `PENDING`. O pedido ficou `awaiting_payment`, sem período e sem direito no Members. A
  pergunta de hospedar respondeu `editor_rights`. É o comportamento certo: sem dinheiro confirmado,
  nada é concedido.
- **A homologação da Efí não confirma a primeira cobrança de assinatura no cartão.** As outras seis
  assinaturas de teste da staging (110527, 110532, 110597, 110600, 110880 e 110901) seguem com a
  primeira cobrança `PENDING` desde que foram criadas. A documentação da Efí só traz cenários de
  homologação (por final do cartão) para a cobrança de cartão avulsa e para o 3DS, e nenhum para a
  cobrança de assinatura
  ([cartão](https://dev.efipay.com.br/docs/api-cobrancas/cartao/),
  [assinatura](https://dev.efipay.com.br/docs/api-cobrancas/assinatura/)).
- O caminho da confirmação do período mensal até o direito já tem prova no PostgreSQL real, sem a
  Efí: `family-order-postgres` e `commerce-fulfillment`.
- A assinatura mensal de teste foi cancelada pela própria conta ao final
  (`DELETE /payments/my/family-subscriptions/:id`): `CANCELED`.

## Achado: o pedido pela conta cabe numa janela de 2 s

A primeira tentativa do pedido mensal voltou 503 `FAMILY_ACCOUNT_AUTHORITY_UNAVAILABLE` ("Não foi
possível conferir sua sessão atual antes desta operação."), sem criar pedido nem cobrança. A
repetição com um token novo passou em 1.975 ms. A de 12 meses passou em 1.269 ms.

A causa:
- `CurrentFamilyAccountAuthority.capture` (`packages/funnel/src/server/family-order/account-authority.ts`)
  limita a conferência da sessão a 2 s depois de capturada (`started + 2000`, e o `validUntil` do
  Auth também é de 2 s).
- O pedido (`createOrder` em `packages/funnel/src/server/checkout-components.ts`) faz, dentro dessa
  mesma janela, várias idas: Auth, Catálogo (escopo e reserva), Members (cobertura), o banco do funil
  e de novo o Auth.
- Na staging isso fica perto de 2 s. Quando passa, a família vê o erro de sessão no checkout.

Fica registrado para correção pela causa (conferir a sessão de novo antes de cada etapa que grava,
sem alargar o prazo da prova). A MP-12 fecha junto com essa correção.

## Decisões tomadas pela recomendação

- O plano de 12 meses fez a prova do pagamento confirmado até o direito, porque a homologação da Efí
  não confirma a primeira cobrança de assinatura. O mensal fez a prova até a cobrança enviada e a
  recusa sem dinheiro.
- O fim do acesso de quem hospeda é o fim do pacote, sem carência, como está no código e na regra da
  MP-11.
- Contas compradoras novas e só de teste, separadas das contas usadas nas salas, para a fonte
  `purchase` ficar limpa.

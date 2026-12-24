# CLAUDE.md — @sistemazero/catalog


## Oferta familiar única (24/12/2026)

O Catálogo não vende cursos infantis nem bibliotecas avulsas. A lista de bibliotecas à venda é vazia e a reserva de uma cotação anterior é recusada. O modo histórico existe para reproduzir recibos anteriores nos testes de banco. Ver [regra e roteiro de promoção](../../docs/cursos-avulsos.md).

## Histórico anterior a 24/12/2026 · Vitrine das bibliotecas avulsas (proposta Família, 05/12/2026)

"Avulsos para não assinantes": `POST /catalog/internal/family-prices/libraries` (consumidor de
checkout, `private, no-store`; borda `catalog-family-price-libraries`, HMAC só do `funnel`) recebe
o corpo estrito `{limit?, q?, after?}` e devolve `FamilyLibraryOfferListSchema` do Core
(`{items, hasMore, nextCursor}`, itens com `libraryId, slug, title, mensal, anual`, preço por
condição ou `null`). `limit` 1..50, padrão 20, limita a página, não o catálogo; `q` é uma busca
normalizada de título. Cursor por UUID imutável e hash da busca, nunca autoridade. A SQL
readonly/RR filtra vendabilidade ANTES de selecionar `limit+1` grupos de bibliotecas; depois
lê as duas condições desses grupos. O cursor avança pelo último candidato examinado, inclusive
quando a página não contém metadados qualificados. Regra pura em `domain/pricing/family-library-offers.ts`
(`familyLibraryOfferList`): só entra a oferta `family_v2` vendável (`isSellable`, a mesma régua do
`assertSellable` da cotação) cujo código é EXATAMENTE uma das duas condições da biblioteca congelada
no produto (`familyLibraryOfferCodes` da identidade com a impressão certa); o resto fica de fora, a
vitrine nunca adivinha. Não há teto global de 100 bibliotecas/200 ofertas. A vitrine
não sabe da família: quem esconde de quem já assina é o funil (cobertura do Members), e a cotação
continua recusando o que já está incluído. `POST /libraries/lookup` no mesmo prefixo recebe
`{libraryId, slug}` e devolve `{request, item|null}` com eco exato, sem varrer a primeira página.
Identidade presente corrompida é indisponibilidade; ausência qualificada é `null`. As duas rotas
assinam o corpo completo e não criam cotações/pedidos. O GET recém-preparado não foi implantado
e foi substituído, sem compatibilidade paralela. Testes: `tests/family-library-offers.test.ts`,
`tests/db/family-library-offers-pagination.test.ts`, `tests/integration/server.test.ts` e
`tests/db/family-library-quotes.test.ts`.

## Renovação do plano de 12 meses na cotação (proposta Família, 04/12/2026)

`family-quote-eligibility.ts` (`renewalIneligibility`): com uma base vigente, o pacote só passa
quando é a renovação do plano de 12 meses (base `one_time`, carrinho com a base de 12 meses) e a
janela do core (`familyAnnualRenewal`) está aberta; senão recusa com a frase do caso (troca de
plano tem fluxo próprio, a data em que a renovação abre, já renovado, período terminado). Na
renovação as extras do período atual não contam no teto e as novas não têm proporcionalidade.
`buildFamilyQuote` (`family-price-revision.ts`) põe `renewsLicense` na base e limita o `expiresAt`
ao início do período novo. Teste: "renovação do plano de 12 meses…" em
`tests/family-pricing-eligibility.test.ts`.
**Mês zerado pelo crédito do curso (proposta "base R$ 0"):** a base `one_time` que não cobre 12 meses
civis (`familyBaseIsAnnual` do core) é o primeiro mês do mensal pago só pelo crédito. Com ela
vigente, qualquer pacote é recusado com a data do fim ("O primeiro mês, pago com o crédito do curso,
vai até DD/MM/AAAA. A mensalidade pode ser contratada a partir desse dia."), e a criança extra
coterminal é a mensal (`familyBaseOfferMode`), cobrada pelos dias que faltam do mês. Teste: "mês sem
cobrança do crédito do curso…".

## Regras da assinatura conferidas contra a tabela (proposta Família, 04/12/2026)

`tests/family-pricing-eligibility.test.ts` compara `grace`, `pause_reminder_days`,
`family_package.annual_notice_days` e `withdrawal_days` da fonte com `FAMILY_SUBSCRIPTION_RULES` do
Core. Mudou a tabela, mude o Core junto (o teste reprova a divergência).

## Pacote familiar da proposta Família (04/12/2026)

Fonte: `docs/propostas/sistema-zero-familia-2026-12-03/precificacao.py` (`PRECOS`, versão
`proposta-2026-12-03-v8`), exportada por `scripts/export-family-pricing.py write|check` para
`family-pricing.source.json`. A fonte antiga (`docs/plans/...fase-1...`) não é mais lida.
- **Ofertas gerais (4):** `familia-completa-{mensal,12-meses}-v2` (R$ 297/mês no cartão, R$ 3.190
  por 12 meses em compra única; 2 crianças, jornada, comunidade, criação livre, jogo e
  `digitalCatalog: true`) e `perfil-extra-{mensal,12-meses}-v2` (R$ 49,90 / R$ 539, "Criança
  extra"). Nomes neutros enquanto a marca é decidida: "Assinatura familiar" e "Criança extra".
  Bibliotecas selecionadas geram `biblioteca-<uuid>-{mensal,12-meses}-v2` (avulsas para quem não
  assina). Os avulsos de jogo e criação livre não são mais gerados; os códigos `-v1` e
  documentos antigos continuam legíveis (`FamilyDraftOfferSchema` aceita 6 meses). Os códigos
  das quatro gerais vêm de `FAMILY_PACKAGE_OFFER_CODES` do Core e o slug da preparação, de
  `familyOfferSlug` (o funil procura a oferta por ele para a assinatura pela conta); teste "os
  códigos do pacote no Core…" em `tests/family-pricing-source.test.ts`.
- **Schema da fonte:** `family_package`, `extra_profile` (`max_per_family` 3, termo
  `co_termed_prorata_by_days`), `standalone_course_credit`, `pause_reminder_days` [30, 60],
  `grace` (7 dias, tentativas D0/D3/D7), `referral_bonus`, `withdrawal_days` 7. Os blocos
  institucionais e de oficinas continuam (tabelas preparadas). Sem `cost_assumptions`.
- **Elegibilidade:** biblioteca avulsa com a assinatura no carrinho ou vigente
  (`includesDigitalCatalog`) é recusada com `FAMILY_INCLUDED_IN_SUBSCRIPTION`
  ("Incluído na sua assinatura.", a mesma frase do funil e da Conta). Mais de 3 crianças extras
  no carrinho: "A assinatura aceita até 3 crianças extras." (teto lido da fonte). As regras de
  jogo/criação livre avulsos ficam para documento antigo ou avulso futuro "se ofertado".
  `coverage.activeFamilyPlan` (DTO da rota e Core) exige `includesDigitalCatalog`.
- **Criança extra numa base vigente (P1-06, 04/12/2026):** a cobertura traz
  `activeFamilyPlan.base` (`licenseId`, `licenseVersion`, `pricingMode`, período vigente e
  `extraProfiles`, lido pelo Members de `purchase_source_periods`). `familyQuoteIneligibility`
  recusa: plano sem base ("não recebe criança extra por aqui; fale com a equipe": parceria e
  legado), forma de pagamento diferente da base (`familyBaseOfferMode`), período que termina hoje em São Paulo
  (`contractDaysBetween` = 0) e extras da base + carrinho acima do teto. `buildFamilyQuote` aplica
  `prorateByRemainingDays` (referência = preço cheio da linha, período = o da base, entrada =
  `quotedAt`): bruto = cheio, desconto = cheio − cobrado, líquido = cobrado; o componente leva
  `coTerm` com a memória de cálculo e a validade da cotação não passa do fim da base. O Core
  recusa a cotação cujo valor não sai da memória (`coTermProblem`) e o extra sem `coTerm` com
  plano vigente. O funil transforma o `coTerm` em pedido `co_termed` + `existing_family_license`
  e o Members entrega contra a base vigente (CLAUDE.md de lá). Testes: o fim de
  `tests/family-pricing-eligibility.test.ts` (exemplo da proposta 53900 → 26581, mensal 4990 ×
  10/30 = 1663; e o `max_per_family` igual ao `FAMILY_EXTRA_PROFILES_MAX` do Core).
- Provas: os testes de banco desta seção rodaram num Postgres 16 local descartável em 04/12/2026
  (`FAMILY_PRICING_TEST_DATABASE_URL`, 57 casos). "cotação que expira enquanto aguarda trava" é
  sensível a carga quando roda junto das outras suítes; isolado passa.

## Fonte comercial selecionada de bibliotecas (02/12/2026)

`MembersLibraryDirectoryHttpClient` consulta somente o endpoint privado
`/members/internal/activity-libraries/commercial-directory`, com `MEMBERS_BASE_URL` e
`MEMBERS_INTERNAL_TOKEN` (credencial do serviço Members), `x-consumer-id: catalog`, sem cookies
ou headers do usuário. Sem configuração, echo completo, digest dos metadados ou prazo válido,
falha fechada com `FAMILY_LIBRARY_SOURCE_UNAVAILABLE`503; ausência real vem explícita em200.
Os 2s começam antes do RPC e não renascem na resposta; o getter privado `deadline` expõe o menor
prazo para orçamento de SQL. O repositório recebe o diretório obrigatoriamente na composição.
Não criar variáveis remotas nem dar fallback para token do Catalog ou assunto fixo.

O catálogo base gera 4 ofertas gerais (pacote familiar e criança extra). `POST /catalog/admin/family-prices/source/library`
seleciona um UUID publicado e projeta 2 condições familiares (mensal/12 meses), com identidade
própria do Members; não é inventário global nem concessão. `prepare` recebe opcionalmente
`librarySelection:{libraryId,expectedFingerprint}` e cria 1 produto/2 ofertas draft, SKU/códigos
estáveis por UUID. Preserva cadastros/recibos antigos; não reprecifica nem ativa. Metadados
`familyLibrary` e origem comercial não são redirecionáveis pela edição genérica.

Preparação, criação de revisão e publicação consultam Members antes da TX e reconhecem replay
antes da dependência; a janela original de 2s limita pool/SQL/locks até o efeito. A revisão congela o vínculo
factual; mudar cabeçalho exige novo documento/aceites, novo acervo não invalida preço. Histórico
sem UUID só resolve o slug que a revisão anterior já congelou; nome/código nunca classifica.
Nova quote/claim reconfirma identidade e vendabilidade em lote antes da TX; a TX relê as revisões,
recusa mudança concorrente de head e limita SQL/locks ao menor prazo original das fontes. O título
do preço continua congelado: acervo novo ou cabeçalho renomeado não reprecifica o documento.
O componente novo congela `libraryBinding:{libraryId,slug}`; histórico sem o campo permanece
legível e não é regravado. Funnel confere o destino ao montar a entrega. Replay de quote válida e
claim já aceito não exige Members atual; o claim aceito permanece retomável após prazo/arquivo
ou venda desabilitada. Nunca converte indisponibilidade em ausência/zero. Gestão paginada e UI
selecionada são descritas abaixo; liberação comercial e aceite de fase continuam dependentes dos gates.

`POST /catalog/admin/family-prices/libraries/search` busca nomes/slugs reais no Members por
`{query,limit,afterLibraryId?}`. `limit`1..100 é página, não inventário. A pesquisa devolve só
metadados publicados com atividade vigente, nunca preço/capacidade/qualificação. Escolher um
UUID exige a consulta `source/library` atual e preparar com seu fingerprint; não copiar nome
ou assunto do navegador para classificar produto. O endpoint privado Members é
`/members/internal/activity-libraries/commercial-search`, consumer `catalog`, mesmo token/config
da fonte selecionada, sem ator humano ou fallback. SQL readonlyRR e orçamento original2s.

`GET state` recebe `limit,afterOfferId?,afterApprovalId?,productId?`; cursores UUID estáveis e
independentes informam `pagination.nextOfferId/nextApprovalId`. Filtro de produto também filtra
aceites pelo destino factual, sem misturar páginas de outras ofertas. `historyOfferId` seleciona
uma oferta; `revisionBefore` navega revisões e a tríade
`publicationBeforeAt/publicationBeforeKind/publicationBeforeId` navega eventos. Tempo do cursor
é UTC com6casas (não derivar do Date truncado a ms). Os cursores continuam válidos se a âncora
sair da página. Head/latestRevision e contagens são do histórico completo. A consulta usa
row_number por oferta e21itens para expor janelas20+continuação real, sem materializar todo o histórico no processo.
CAS de oferta começa em0; o DTO preserva esse valor, diferente da revisão comercial>=1.

## Fase 1, P1-04: preço versionado, catálogo e cotações (01/12/2026)

Arquivos: `domain/pricing/*` (fonte, rascunhos, revisão, elegibilidade, aceites, tabelas
preparadas), `application/family-pricing` + `application/quote/quote.service.ts`,
`infrastructure/persistence/drizzle/family-pricing.repository.ts` e
`family-catalog.repository.ts`, rotas em `interfaces/http/routes/family-pricing.routes.ts`.
Contratos em `@sistemazero/core/family-commerce` (cotação, cobertura, tabelas preparadas, estado).

- **Fonte única:** `scripts/export-family-pricing.py write|check` exporta `PRECOS` com o hash da
  origem; o runtime lê `family-pricing.source.json` validado por `FamilyPricingSourceSchema`, que
  agora valida TODA a configuração comercial (família, parceria, instituições, oficinas). Custos
  (`cost_assumptions`) ficam fora do read-model. Sem Python nem import de `docs` em produção.
- **Ofertas familiares (4 gerais + 2 por biblioteca selecionada, ver o pacote familiar acima):** `pricing-table.ts`. Anual direto = compra única por 12
  meses (pix/cartão, sem renovação automática); mensal = assinatura no cartão. Avatar e quarto
  não têm SKU. Simulação (`simulateFamilyPriceDrafts`) nunca vira revisão publicável.
- **Tabelas preparadas** (`prepared-schedules.ts`, rota `GET .../family-prices/prepared`):
  parceria por faixa de famílias pagantes (volume, `paid_family_program_snapshot`), Flex (piso
  de cobrança 10), Reserva (piso 50, blocos marginais), adicionais institucionais (mensal e 12
  meses = ×10) e oficinas. Só leitura: NÃO são ofertas, não têm revisão nem cotação.
  `releasedBy` diz a etapa que pode publicá-las (P1-16, P2-04, P2-05, P2-12). A F1 não publica B2B.
  `priceBasis` diz se o valor é mensal, total do prazo ou por compra (a Reserva é por vaga e por
  mês; os adicionais de 12 meses são o total). Piso não recusa quantidade menor: use
  `calculatePreparedPrice`, que cobra `max(quantidade, piso)`. Ids derivados da fonte e do código.
  A fonte é `strictObject`: campo novo em `PRECOS` quebra a validação até ser modelado aqui.
- **Revisões:** `family_price_revisions` (imutáveis), `family_price_heads` (atual),
  `family_price_publications` (log publicar/retirar). Publicar copia preço/termos para a linha
  da oferta, mas NÃO a ativa. O editor genérico não muda preço/termos de `family_v2`, não a ativa
  e não converte oferta antiga (assinatura anual antiga continua como está).
- **Aceites** (`family_price_approvals`, migrations 0017 e 0019): `pricing` e
  `delivery_qualification`, escopo `homologation` ou `sale`, sobre REVISÕES exatas
  (`revisionIds`; oferta e fonte são derivadas). Publicar exige os dois, ativos, distintos e
  cobrindo aquela revisão (erro `FAMILY_PRICE_APPROVAL_INVALID`, 422): aceite da revisão 1 não
  publica a revisão 2. Revogar não despublica: para parar, retire a revisão. Limites conhecidos:
  qualquer admin registra o aceite (separação de funções é decisão pendente da direção), o hash do
  documento é declarado, não conferido, e o escopo `sale` só será exigido na ativação (P1-21).
- **Cotação** (`buildFamilyQuote`): cada componente congela unidade, quantidade, prazo
  (`accessPolicy`), `autoRenew`, renovação (`automatic_cycle` com os mesmos termos e aviso de
  30 dias para aumento, ou `none`), termos, garantia, meios de pagamento, benefícios e o hash da
  fonte. Repetir a mesma solicitação devolve a cotação original; documento de versão anterior do
  contrato responde `FAMILY_QUOTE_EXPIRED`.
- **Elegibilidade** (`family-quote-eligibility.ts`, política `family-quote-eligibility-v1`):
  o checkout interno informa `coverage` (plano vigente e o que inclui, perfis admitidos e já
  cobertos por jogo, criação livre e cada biblioteca, com `asOf` dentro da validade). Recusa
  (`FAMILY_QUOTE_NOT_ELIGIBLE`, 422): jogo/criação livre já incluídos no plano (na cotação ou
  vigente); segundo plano base (troca de plano é P1-06); perfil extra sem plano, com prazo
  diferente do plano do carrinho, ou num plano vigente (entra no mesmo contrato com valor
  proporcional, P1-06); quantidade acima dos perfis sem cobertura (admitidos ou capacidade do
  plano do carrinho, mais extras do carrinho), somando mensal e anual do mesmo recurso. A cobertura
  é gravada na cotação e a reserva (`claim`) exige cobertura medida de novo, reconfere e a grava
  em `claim_coverage` (0018). A cotação não tem chave de família: compras paralelas ainda não
  pagas da mesma família são serializadas pelo pedido da P1-05. Na P1-05 a cobertura vem do
  `AccessDecision` (P1-03), nunca do navegador. Repetir a cotação com cobertura medida de novo
  devolve a original (identidade = seleção e contexto).
- **Reserva:** trava pedido e depois cotação; índice único protege pedido→cotação; o relógio é
  reavaliado depois das travas. `claimedAt` não é pagamento nem aceite humano.
- **Leitura administrativa:** `GET .../family-prices/state` (head com preço e termos, histórico,
  aceites, contagem de cotações, sem dados de pedido) e a seção "Revisões de preço" em
  `/admin/catalogo/familias`: criar, descartar rascunho, registrar aceites e publicar, retirar,
  revogar aceite. Rascunho de outra versão da fonte não pode ser publicado.
- **Seed:** `db:seed plan|status|apply` inclui `family` (inspeção das4ofertas gerais contra a fonte:
  ausente/preparada/bloqueada, preço e head). O seed NUNCA cria nem altera ofertas familiares; a
  preparação é `POST .../family-prices/prepare` (Admin), com recibo.
- **Entrega:** ofertas `family_v2` não usam `FulfillmentSpec`; o manifesto e a cotação legados
  recusam o modelo. A entrega V2 a partir da cotação é da P1-05.
- **Configuração:** `FAMILY_COMMERCE_ENABLED` começa false (cotação nova recusada; claim
  repetido continua). Habilitar exige `FAMILY_CHECKOUT_TERMS_VERSION` e token interno.
  `FAMILY_QUOTE_TTL_SECONDS` padrão 900, máximo 3600 (também limita a idade da cobertura).
- **Provas:** `tests/proposta/p1-04.test.ts` (probe do plano) e `tests/db/family-pricing.test.ts`
  são opt-in com `FAMILY_PRICING_TEST_DATABASE_URL` (localhost, caminho `/fase1_auth` ou
  `/sistemazero`), criam banco aleatório e usam as migrations reais; no CI são obrigatórios.
  Unidade: `family-pricing-eligibility`, `family-pricing-schedules` (T26/T34),
  `family-pricing-source`, `application/family-seed-inspection`.

## Plano pelo código, perfil extra e meio de pagamento da oferta (29/11/2026, Famílias e Escolas, lote 13)

- **Seed** (`scripts/catalog-seed-definitions.ts`, 22 produtos e 16 ofertas): combo
  `plano-familia-codigo` (kids, molde da Comunidade Kids: chave-mestra `todos-os-cursos-kids`
  `isPrimary` + Estúdio, Pensa, Pinta e Molda; SEM Clube e SEM Mural; os cursos para pais vêm pela
  chave-mestra) com as irmãs `plano-familia-codigo-mensal` (assinatura R$ 69,90/mês,
  `maxProfiles: 2`, `paymentMethods: ['card']`) e `plano-familia-codigo-6-meses` (avulsa R$ 399,
  `fixed` 6 meses, `maxProfiles: 2`, `paymentMethods: ['pix']`), ligadas por `altOffer`, garantia 7.
  Produto `perfil-extra` (kids, `kind: 'service'`, entrega `community` courseRef `perfil-extra`) e a
  oferta `perfil-extra-mensal` (assinatura R$ 39,90/mês, `extraProfiles: 1`, `paymentMethods:
  ['card']`). Nenhuma tem `pageSellable` nem é principal de produto: nada as vende até o lote 14. O
  seed só cria o que falta (as ofertas de hoje ficam iguais; `catalog-seed.test.ts` congela preço,
  intervalo, perfis e meios das 13 ofertas anteriores e os 7 componentes da Comunidade).
- **`content.paymentMethods`** (opcional, JSONB, sem migração): limita o meio de pagamento; ausente =
  todos. O agregado (`assertProfilesAndPaymentMethods`, no create e no `updateDetails` consolidado)
  recusa lista inválida, lista sem Pix nem cartão (só boleto não se paga em tela nenhuma) e
  assinatura não anual sem `card` (a renovação é no cartão). DTO:
  `t.UnionEnum(OFFER_PAYMENT_METHODS)`. Quem COBRA a regra é o funil (`paymentMethodError`).
- **`content.extraProfiles`** (1..`MAX_EXTRA_PROFILES_PER_OFFER` = `OFFER_MAX_EXTRA_PROFILES` do
  core = 10, nunca junto de `maxProfiles`):
  o `getEntitlements` injeta no fulfillment do item primário, como o `maxProfiles`
  (`EntitlementFulfillment`), e loga `catalog.extra_profiles_unapplied` sem item primário.
- ⚠️ **Staging/produção:** o seed NÃO roda no deploy. Rodar `bun run db:seed plan` e, sem bloqueio,
  `apply` no ambiente (ou criar pelo Admin). Componente com drift bloqueia o combo novo
  (`dependency-drift`).

## Oferta principal da página de venda (25/11/2026)

`products.primary_offer_id` (uuid, nulo; migration `0013_product_primary_offer`, sem FK porque
`offers` já referencia `products`): a oferta com que o funil abre a página de venda do produto.
`PATCH /catalog/products/:id` aceita `primaryOfferId` (uuid ou null); o `UpdateProductService`
recusa (400) oferta de outro produto ou arquivada. A view admin traz `primaryOfferId`; a pública
`GET /catalog/products/:slug` traz `primaryOfferSlug` (null sem marca, com oferta rascunho ou de
outro produto). O funil lê pelo SKU em rota PRÓPRIA, `GET /catalog/products/by-sku/:sku`
(gateway `catalog-product-by-sku`): slug e SKU são espaços de nome separados, e o fallback antigo do
slug para o SKU podia abrir a página com o produto errado. Só oferta ATIVA vira `primaryOfferSlug`
(pausada/arquivada sai null e a página responde "indisponível"); criar/editar oferta também limpa o
cache de produto. O PATCH confere `primaryOfferId` só quando ele MUDA (o formulário manda o payload
inteiro; uma principal arquivada depois não trava a edição do resto). `content.pageSellable`
(opt-in na OFERTA): a oferta pode ser vendida na página do produto pelo `?oferta=` (além da
principal e da irmã do alternador); oferta de presente fica sem a marca.
Substitui as envs `FUNNEL_OFFER_*` do funil. ⚠️ Operação: antes do deploy do funil sem as envs,
marcar a oferta principal de CADA página no Admin de staging e de produção (Comunidade Kids e
adulta, Desafio Kids e adulto, Cadê Kids e adulto, guia dos pais); página sem marca responde 503.


> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Elysia, Drizzle, Zod, jose,
> Bun, etc.) — não confie só na memória; APIs mudam. Para **pesquisa, exploração e entender padrões**,
> use o **MCP do Octocode** em repositórios GitHub relevantes. Faça certo e atualizado — não "de cabeça".

Guia operacional para trabalhar neste package. Leia antes de editar.

## Prazo divulgado da oferta (25/11/2026)

`content.advertisedAccessDays` (inteiro de dias): o prazo que página, confirmação e e-mails
mostram, MENOR que o prazo real (`fixed` em `days`); a diferença chega de surpresa (o members
avisa os dias extras no fim do prazo divulgado). O agregado recusa em oferta vitalícia, em meses,
igual ou maior que o real, e também quando uma edição do prazo real o deixa abaixo do divulgado
(`assertAdvertisedAccessDays`, estado consolidado). Sai no `content` da leitura pública
(`GET /catalog/offers/:ref`) e no topo de `GET /catalog/offers/:ref/entitlements`
(`advertisedAccessDays`, null sem o campo), ao lado da política de acesso.

## O que é

**Serviço de catálogo**: a **fonte da verdade comercial e de fulfillment** do monorepo. Cadastra
**produtos**, **combos** e **ofertas**, e **resolve entitlements** (dado uma oferta, o conjunto exato de
produtos entregáveis). É consumido pelo **funil** (preço + "o que está incluído") e pela
**área de membros** (resolve, no grant, exatamente o que a oferta incluía). Runtime: **Bun**. Linguagem: **TS (ESM)**.

> Estado: **slice completo e testado** (produtos/combos/ofertas + cupons + leitura pública +
> escrita admin + resolução de entitlements). Migrations `0000`…`0007` no Postgres
> compartilhado (cria o **schema `catalog`**; `0003` = enum `product_kind` += `'tool'`; `0004` =
> `offers.billing_interval_months` — periodicidade da assinatura; `0005`…`0007` = política de acesso
> da oferta com expand → backfill → constraints, ver Invariantes da oferta). Seed
> (`scripts/seed.ts`): **No Comando da IA** (ebook, R$37) · **Estúdio Completo** (kids, R$97 —
> **`kind: 'tool'`/Ferramenta**, entrega `accessType:'community'` courseRef `estudio-completo`; o seed
> apenas relata diferenças de kind, preservando a autoria existente) · **Pensa** (kids, R$97 —
> `kind: 'tool'`, entrega `community` courseRef `pensa`; o app de PLANEJAMENTO guiado/metodologia
> ZERO — a chave casa com o gate do members no create de projeto do Pensa e com o
> `/members/access?refs=pensa` da página `/pensa`; oferta padrão `pensa`, ajustável no painel —
> combo Pensa+Estúdio é decisão do operador) · **Pinta** (kids, R$97 — `kind: 'tool'`, entrega
> `community` courseRef `pinta`; o EDITOR DE ASSETS de jogos (pixel art/animações/tiles/vetorial),
> terceiro irmão do fluxo Pensa→Pinta→Estúdio — a chave casa com o `/members/access?refs=pinta`
> da página `/pinta`; os DADOS são locais ao navegador, sem backend; oferta padrão `pinta`) ·
> **Molda** (kids, R$97 — `kind: 'tool'`, entrega `community` courseRef `molda`, 04/09/2026; a
> OFICINA 3D (modelos low poly `.glb`, texturas `.png`, céus `.hdr` para os jogos 3D do Estúdio),
> quarto irmão do fluxo Pensa→Pinta→Molda→Estúdio — a chave casa com o
> `/members/access?refs=molda` da página `/molda` (portão de jornada no Explorador(a) de Mundos
> desde 05/09, `THREE_D_CREATION_MIN_LEVEL`); galeria local ao navegador + "Guardado na sua conta" pela tool
> `molda` do members; oferta padrão `molda`; componente `sortOrder: 6` do combo abaixo — ⚠️ o seed só
> CRIA o combo quando não existe: em staging/prod o operador adiciona o componente pelo admin E
> concede `molda` aos assinantes ativos) ·
> **Clube dos Criadores** e
> **Mural dos Criadores** (kids, `kind: 'community'`, entrega `community` courseRef = slug — SEM oferta
> no seed; o Mural é dado de BÔNUS na oferta do desafio) · **Desafio do Primeiro Jogo** (kids,
> `kind: 'course'`, entrega `course` courseRef `desafio-primeiro-jogo`) **+ duas ofertas preservadas**:
> a histórica `desafio-primeiro-jogo` (R$ 37, vitalícia) e a pública
> `desafio-primeiro-jogo-30-dias` (R$ 67, `fixed`/30 dias, criada em `draft` para homologação), ambas
> com o Mural completo como item de BÔNUS (`items`). A nova compra da oferta de 30 dias também
> concede, no members, Mural visitante permanente após o fim do prazo; a oferta vitalícia não recebe
> esse grant adicional. Após homologar, o funil `/kids/desafio-primeiro-jogo`
> deve usar `FUNNEL_OFFER_KIDS_DESAFIO_PRIMEIRO_JOGO=desafio-primeiro-jogo-30-dias`; eventos aplicam
> cupom fixo de R$ 30 na mesma oferta. Nunca reinterprete nem exclua a oferta vitalícia. O **Clube**
> fica SEM oferta no seed (preço/venda no painel) · **Todos os cursos kids** (`todos-os-cursos-kids`, 07/2026 — a
> chave-mestra kids como produto-FOLHA: `kind:'course'`, **`sellable:false`**, entrega
> `all_kids_courses` SEM courseRef; só chega ao aluno dentro do combo) · **Comunidade dos
> Criadores** (`comunidade-dos-criadores`, 07/2026 — o 1º COMBO real do seed: `kind:'bundle'`,
> fulfillment null, componentes = chave-mestra **`isPrimary`** + Clube + Mural + Estúdio Completo +
> Pensa + Pinta + Molda → a compra espalha os 7 entitlements; o Desafio do Mês destrava sozinho
> [clube+estúdio] e Quarto/Jornada/Recados são núcleo grátis do kids) **+ 2 ofertas IRMÃS de
> ASSINATURA ativas**: `comunidade-dos-criadores-mensal` (R$ 97, `billingIntervalMonths: 1`) e
> `comunidade-dos-criadores-anual` (R$ 970, intervalo 12, compareAt R$ 1.164 = 12× o mensal),
> ligadas por `content.altOffer` nos DOIS sentidos, ambas com `maxProfiles: 2` + `guaranteeDays: 7`
> e SEM cupom/parcelas — a MENSAL é a oferta do funil `/kids/comunidade-dos-criadores`
> (env `FUNNEL_OFFER_KIDS_COMUNIDADE_DOS_CRIADORES`); o `maxProfiles` é injetado no fulfillment do
> componente PRIMÁRIO (a chave-mestra) pelo `getEntitlements`. **Comunidade dos Criadores ADULTA**
> (`comunidade-dos-criadores-adulto`, 20/10/2026 — combo com as chaves ADULTAS de
> `docs/plans/2026-10-18-comunidade-adulta-operacao.md`): chave-mestra **`todos-os-cursos-adultos`**
> (`all_courses`, `sellable:false`, `isPrimary`; não concede vaga em oficina) + ferramentas
> `adult-estudio-completo`, `adult-pinta`, `adult-molda`, `adult-pensa` (`kind:'tool'`, entrega
> `community`, as chaves de `creativeToolAccessRef` do core; sem oferta própria) + espaços
> `adult-clube-dos-criadores` e `adult-mural-dos-criadores` **+ 2 ofertas irmãs ativas**
> `comunidade-dos-criadores-adulto-mensal` (R$ 97, intervalo 1) e `-anual` (R$ 970, intervalo 12,
> compareAt R$ 1.164), `altOffer` nos dois sentidos, garantia 7 dias, SEM `maxProfiles`/cupom/parcelas
> — a MENSAL é a oferta do funil `/pro/comunidade-dos-criadores`
> (env `FUNNEL_OFFER_PRO_COMUNIDADE_DOS_CRIADORES`). Preço inicial igual ao Kids (decisão da dona).
> **Desafio do Primeiro Jogo ADULTO** (`desafio-primeiro-jogo-adulto`, 21/10/2026 — `kind:'course'`,
> courseRef `desafio-primeiro-jogo-adulto`) **+ oferta ATIVA `desafio-primeiro-jogo-adulto-30-dias`**, a
> MESMA do Kids (R$ 67, `one_time`/`fixed`/30 dias, garantia 7, `allowsCoupon`) com o Mural ADULTO
> completo como item — a oferta do funil `/pro/desafio-primeiro-jogo`
> (env `FUNNEL_OFFER_PRO_DESAFIO_PRIMEIRO_JOGO`). O members concede o Mural adulto visitante depois do prazo.
> A compra adulta não amplia direito Kids e vice-versa; a jornada adulta (Admin → Professor →
> Jornada adulta) decide quando cada ferramenta abre. ⚠️ A CHAVE de comunidade (= slug) casa com o `accessConfig`
> `community_gated` do servidor homônimo no hub e com o `/members/access`. **`tool` é só TAXONOMIA do
> produto** — a entrega/acesso segue por `fulfillment.accessType`, NÃO há accessType `tool` no members.
> ⚠️ Os CURSOS (`no-comando-da-ia`, `desafio-primeiro-jogo`) NÃO são seedados (members é DEV-only) —
> são autorados no admin com ESSES slugs (audience kids no desafio); o produto só guarda o courseRef
> (texto), então o checkout do funil funciona mesmo antes do curso existir (o aluno só vê o conteúdo
> quando o curso for publicado).
> **2º full review 06/2026 com TODOS os achados implementados**: view pública de produto sanitizada +
> `draft` 404 público, `x-internal-token` (entitlements S2S + admin/escrita + redeem, obrigatório em
> prod), 23505 via `cause` (drizzle ≥0.44), escape do ILIKE, uuid nas bordas, `/readyz` + `HOST ::`,
> `REQUIRE_ADMIN` fail-closed em prod. **3º full review (prod-readiness, 06/2026) idem**: ciclo
> INDIRETO de combo barrado na ESCRITA, invariante `compareAt ≥ preço` revalidado no PATCH só de
> preço, janela `availableFrom/Until` validada (create+update), cupom que ZERA o preço → 422 na
> quote, micro-cache TTL das leituras públicas (`PUBLIC_CACHE_TTL_MS`), log próprio do S2S de
> entitlements. **4º full review (06/2026)**: serviço volta a compilar, oferta ativa exige
> produto principal ativo + todos os entregáveis ativos com `fulfillment`, preço de oferta > 0,
> grafo de entitlements profundo demais falha explicitamente, gateway usa `/readyz` — **~128 testes**.

## Modelo (decisões de design — leia antes de mexer)

> 📖 A explicação CONCEITUAL (produto × oferta × matrícula, chave-mestra, as 3 formas de bônus)
> está em [`docs/catalogo-e-entitlements.md`](../../docs/catalogo-e-entitlements.md) — voltada ao
> OPERADOR do painel. **Mudou regra de negócio aqui? Atualize o manual também.**

Validado contra Hotmart, Kiwify, Teachable, Thinkific, Kajabi, Gumroad, Podia (+ Stripe). Princípios:

1. **Produto ≠ Preço.** O `Product` é o entregável/conteúdo e **NÃO guarda preço**. O preço vive na `Offer`.
2. **1 Produto → N Ofertas.** Cada oferta tem seu próprio `slug`/`code` (link).
3. **Combo é um produto** (`kind: 'bundle'`) que inclui outros via `product_components`, um deles
   `is_primary` (o "principal" destacado na venda). Comprar o combo espalha o acesso para os filhos.
4. **NÃO existe "bônus" como entidade.** O que seria bônus-produto entra no **combo**; material extra que
   varia por oferta entra no que a **oferta concede** (`offer_items`). "BÔNUS" é só rótulo de copy no funil.
5. **`sellable=false`** = material entregue só dentro de combo/oferta (nunca vendido sozinho).
6. **Entitlement = registro durável por produto, desacoplado da cobrança** (insight Kajabi: revogar acesso ≠
   parar cobrança; apagar oferta ≠ revogar acesso). O catálogo resolve a **definição** de acesso
   (`resolve-entitlements`); os **grants por usuário** são materializados pelo **members**
   (tabela `members.entitlements`, snapshot congelado + idempotência).
7. **Entrega EXCLUSIVAMENTE via área de membros** (decisão 06/2026, modelo Hotmart Club):
   `FulfillmentSpec.accessType` = `'course'` (um curso, `courseRef` = slug no members) ou
   `'all_courses'` (**chave-mestra** — todos os cursos publicados, atuais E futuros; sem courseRef).
   Os antigos `download`/`external`/`none` + `assets` foram REMOVIDOS do cadastro (entregas mortas —
   criavam acessos invisíveis ao aluno); e-book avulso = curso com bloco de livro 3D. Linhas legadas
   no JSONB carregam sem erro (o type descreve o que se ESCREVE). `community` (tiers) é fatia futura.
   **`maxProfiles` (06/2026, kids) MUDOU p/ a OFERTA (28/06):** o teto de PERFIS estilo Netflix
   (planos "N perfis") vive em **`OfferContent.maxProfiles`** (1..50, JSONB, sem migração) — NÃO
   mais no produto (ofertas diferentes do mesmo produto dão quantidades diferentes). `GetOfferService.
   getEntitlements` **injeta** o valor da oferta no `fulfillment` do entitlement PRIMÁRIO (e descarta
   qualquer valor legado do produto) → é o que o members congela no snapshot do grant. O members
   resolve o teto efetivo da conta (MAX entre as matrículas kids ativas) e o `auth` consome ao criar
   perfil. **Tipos SEPARADOS (28/06):** o produto NÃO tem mais `maxProfiles` em lugar nenhum
   (saiu do `FulfillmentSpec`, do DTO e do `assertCoherent`); o campo de FIO/snapshot vive num tipo
   próprio **`EntitlementFulfillment = FulfillmentSpec & { maxProfiles? }`** (em `mappers/entitlement-view.ts`)
   — só a view de entitlement o carrega. ⚠️ **Deploy:** ofertas kids autoradas com o teto no
   PRODUTO (antes de 28/06) precisam ser **re-autoradas com `maxProfiles` na OFERTA**, senão novos
   compradores caem no `DEFAULT_KIDS_MAX_PROFILES` do members (compradores existentes ficam a salvo —
   snapshot congelado); `getEntitlements` LOGA `catalog.max_profiles_unapplied` quando a oferta tem
   teto mas nenhum item primário o recebe.
8. **Coerência de cadastro validada no domínio** (`ProductAggregate.assertCoherent()`): produto
   `active` não-bundle exige fulfillment (`course`+courseRef OU `all_courses`); `bundle` exige
   fulfillment null e, `active`, ≥1 componente; não-bundle não aceita components; `draft`/`archived`
   livres (cadastro progressivo). Chamada no `create()` e UMA vez no fim do `UpdateProductService`
   (estado consolidado — validar por setter falharia em estados intermediários); NUNCA no `restore()`
   (legado precisa carregar p/ ser corrigido). `kind='bundle'` é a fonte do CADASTRO; o resolvedor
   segue usando `components.length` como sinal de expansão.

### Resolução de entitlements (`domain/services/resolve-entitlements.ts`)
Função PURA: dado a oferta (produto principal + `offer_items`), expande combos → folhas entregáveis,
deduplica e marca o principal. Combos são **containers** (expandem, não são entregues). Guarda de ciclo +
profundidade máxima. A aplicação (`ResolveOfferEntitlementsService`) carrega o fechamento do grafo
(`findNodesByIds`, iterativo) e chama o resolvedor.

**Ciclo INDIRETO de combo é barrado na ESCRITA** (`assertNoComponentCycle`, chamado no
`UpdateProductService` quando `components` muda — no create é impossível, o id é recém-gerado):
a guarda do resolvedor é só de leitura e DESCARTA o caminho cíclico silenciosamente — um combo
A→B→…→A resolveria para **zero entregáveis** e a falha só apareceria no grant do members, DEPOIS
do pagamento. BFS pelos componentes armazenados; alcançar o próprio id = 400.

### Invariantes da oferta (06/2026)
- **`compareAt ≥ preço` sempre**: o PATCH que só sobe o preço REVALIDA contra o `compareAt`
  existente (sem isso, "de R$X por R$Y" invertia — precificação enganosa).
- **Janela coerente**: `availableUntil > availableFrom` validado no create E no `updateDetails`
  (estado consolidado) — janela invertida tornava a oferta indisponível sem nenhum erro.
- **Assinatura tem PERIODICIDADE (07/2026, migration `0004`)**: coluna
  `offers.billing_interval_months` (nullable; mensal = 1, anual = 12) — é o que o funil manda ao
  payments como `intervalMonths` do plano Efí. `one_time` NORMALIZA p/ null (mesmo se enviado);
  assinatura **ATIVA exige o intervalo** (invariante na ATIVAÇÃO — create com status active,
  `setStatus('active')` e `updateDetails` consolidado; rascunho segue livre p/ cadastro
  progressivo). DTOs aceitam 1..24. Views pública/admin expõem `billingIntervalMonths`.
- **Política de acesso é da OFERTA (09/2026, migrations `0005`…`0007`)**:
  `access_mode ∈ {lifetime,fixed,billing_cycle}` + duração opcional em dias/meses. Compra única
  aceita `lifetime` ou `fixed`; assinatura exige `billing_cycle`. Oferta `fixed` ativa exige
  duração inteira positiva e unidade. Rascunho/pausada pode ficar `fixed` sem duração durante o
  cadastro progressivo. O default retrocompatível de criação é `one_time → lifetime` e
  `subscription → billing_cycle`; o backfill usa a mesma regra e não toca matrículas existentes.
  Converter assinatura em compra única exige escolher explicitamente vitalício ou prazo fixo.
  `Offer.restore()` continua sem validar legado; coerência é cobrada na criação/edição/ativação.
  As views pública e admin, a cotação e o endpoint interno de entitlements expõem os três campos;
  consumidores não devem inferir prazo pelo preço ou pelo `pricingMode`.
- **Alternador mensal↔anual (`OfferContent.altOffer`, 07/2026, JSONB sem migração)**:
  `{slug, label?}` aponta a oferta IRMÃ (a mensal aponta a anual e vice-versa — autorado no admin
  nos DOIS sentidos). O funil VALIDA o slug escolhido no checkout contra este link (anti-forja);
  `label` é o texto do alternador ("Economize no anual").

## Arquitetura (DDD + Hexagonal — espelha `auth`/`payments`)

```
src/
├── domain/           # núcleo puro (SEM framework)
│   ├── shared/          # AggregateRoot, Entity, ValueObject, DomainEvent, errors/result (re-export core), concurrency
│   ├── product/         # product.aggregate (+ kind/status/fulfillment/events/errors)
│   ├── offer/           # offer.aggregate (+ status/pricing-mode/events/errors)
│   ├── coupon/          # coupon.aggregate (+ type/status/events/errors) — desconto na oferta
│   ├── value-objects/   # money (centavos), slug, sku, coupon-code
│   ├── services/        # resolve-entitlements (puro)
│   └── ports/           # product-repository, offer-repository, coupon-repository
├── application/      # casos de uso: create/update product+offer+coupon, get-offer/-product,
│   │                 #   resolve-offer-entitlements, quote-offer (cupom), redeem-coupon
│   └── mappers/         # product-view, offer-view, entitlement-view, coupon-view, quote-view
├── infrastructure/
│   ├── config/env       # Zod fail-fast
│   └── persistence/drizzle/  # schema (products, product_components, offers, offer_items, coupons,
│                             #   coupon_offers), db, repositórios, migrations
├── interfaces/http/  # Elysia: server, routes/{catalog(público),admin(escrita),health}, dtos (TypeBox), auth (X-Auth-*), error-handler
├── composition-root.ts  # injeção de dependências (ÚNICO lugar que instancia adapters) — SÍNCRONA
└── index.ts             # loadEnv → createApplication → start (+ sinais)
```

## Comandos (de dentro de `packages/catalog`)

| Comando | O quê |
|---------|-------|
| `bun run dev` / `start` | servidor (watch / produção), porta **3003** |
| `bun run typecheck` | `tsc --noEmit` |
| `bun test` | testes (rode com **sandbox off** — gotcha do monorepo) |
| `bun run db:generate` / `db:migrate` | migrations (Drizzle) |
| `bun run db:seed` | popula o produto + oferta atuais (idempotente) |
| `bun run check` / `check:fix` | Biome |

**Sempre** rode `typecheck` + `bun test` + `check` antes de concluir.

## HTTP

**Leitura (pública via gateway — dados de marketing):**
- `GET /catalog/offers/:slug` → preço, condições, garantia + `includes` (itens resolvidos, com `isPrimary`).
  O param aceita **slug OU UUID** (fallback `getBySlugOrId`, 06/2026): o serviço **fiscal** resolve a
  oferta pelo `metadata.offerId` do pagamento (guaranteeDays + nome p/ a NFS-e). Mesma view, mesmo
  micro-cache, mesma regra de draft-404 — zero vazamento novo.
  O `includes` é **labels-only** (`EntitlementItemView`, SEM `fulfillment`) — seguro p/ exibição pública.
  Oferta **`draft` é inexistente ao público (404)** — rascunho não vaza preço/campanha por adivinhação
  de slug; `paused`/`archived` seguem legíveis (página existente degrada; a `quote` bloqueia a cobrança).
  **Micro-cache TTL** nas leituras públicas por slug (oferta E produto; `MicroCache`,
  `infrastructure/cache/`): sem cache cada render da página de vendas custa 6–8 queries. TTL via
  `PUBLIC_CACHE_TTL_MS` (ausente → **30s em produção, 0 fora dela**); por réplica, FIFO com teto de
  entradas, cacheia misses (negative cache anti slug-spam). Staleness máxima pós-edição = o TTL.
  A `quote` **NUNCA** é cacheada.
- `GET /catalog/products/:slug` → detalhe do produto em **view PÚBLICA sanitizada**
  (`PublicProductView`: id/sku/slug/name/kind/status/sellable/description/currency — **SEM
  `fulfillment`/`metadata`/`components`/`version`**, que são da view admin); `draft` → 404. Achado do
  full review 06/2026: a rota pública devolvia a `ProductView` completa (vazava o manifesto de entrega).

**Leitura interna (S2S, NÃO exposta no gateway):**
- `GET /catalog/offers/:slug/entitlements` → definição de acesso completa, **com `fulfillment`**
  (asset url/ref, courseRef). Consumida pela **área de membros** direto na rede interna (`CATALOG_URL`),
  no momento do grant. NÃO tem rota pública no gateway (evita vazar o manifesto de entrega à internet)
  **e o serviço exige `x-internal-token`** (= `INTERNAL_API_TOKEN`; o members envia via
  `CATALOG_INTERNAL_TOKEN`) — sem o token, qualquer processo que alcançasse o catálogo direto leria
  o manifesto. Como essa chamada NÃO passa pelo gateway (sem access log lá), a rota emite log próprio
  (`catalog.entitlements_read`).
- `POST /catalog/offers/:slug/quote` → preço com cupom opcional (`{ couponCode? }` → preço/desconto/total).
  Público + rate-limit por IP; é o valor AUTORITATIVO que o funil cobra. **Só cota oferta disponível**
  (`isAvailable()`: status `active` + dentro da janela) — pausar/arquivar interrompe a venda
  (`OFFER_NOT_AVAILABLE`→409). **Revalida também a ENTREGABILIDADE** (reusa
  `assertActiveOfferDeliverable`): produto principal/entregáveis arquivados ou alterados DEPOIS
  da ativação da oferta → 409 (fecha o "checkout pago vira matrícula `none`"). Custo: +1
  `findById` + resolução do grafo por quote (NÃO cacheada) — aceitável por ser frequência de
  checkout. A resolução de entitlements (pós-pagamento) NÃO é gated por isso.
  **Preço de oferta precisa ser > 0** e **cupom que ZERA o preço → 422 `COUPON_NOT_APPLICABLE`**
  (cobrança de R$ 0,00 não existe — a Efí rejeita; melhor erro legível aqui do que o checkout
  quebrar na criação da cobrança).

**Cupons:** desconto (percentual ou fixo) sobre o preço da oferta, com escopo (todas/ofertas específicas),
validade, mínimo e limite de usos. `POST/PATCH /catalog/coupons` (admin). `POST /catalog/coupons/:code/redeem`
(HMAC do funil no gateway **+ `x-internal-token`** — sem a prova de origem, acesso direto queimaria contador)
registra um uso ATÔMICO na confirmação do pagamento. O funil consome: `quote` no checkout
(valor final) + `redeem` na confirmação; cobra o final no payments e passa `metadata.offerId`/`couponCode`.

**Escrita (admin):** `POST/PATCH /catalog/products` e `/catalog/offers`. O RBAC real é do **gateway**
(JWT + `authorize.roles: [superadmin,admin,staff]`); o serviço confere os headers `X-Auth-User-Role`/
`X-Auth-User-Status` (anti-spoof, injetados pelo gateway) como **defesa em profundidade** (`REQUIRE_ADMIN`,
**não desligável em produção** — boot falha) **e exige o `x-internal-token`** (header-inject do gateway,
06/2026): os `X-Auth-User-*` só são confiáveis se a chamada passou pelo gateway — sem o token, qualquer
processo que alcançasse o serviço direto forjaria um admin. `:id` dos `PATCH` valida **uuid** (non-UUID →
404 direto, não 22P02→500); ids referenciados nos DTOs (`productId`, `componentProductId`, `items[].productId`,
`offerIds`) validam uuid por pattern (→ 400 na borda).
Oferta em `draft`/`paused` pode ser montada progressivamente; para ficar `active`, o backend revalida
que o produto principal está ativo e que a resolução de entitlements produz pelo menos um produto-folha
ativo com `fulfillment` válido. Isso evita checkout pago que viraria matrícula `none` no members.

**Leitura admin (listagens paginadas — painel `@sistemazero/admin`):** `GET /catalog/admin/{products,offers,coupons}`
(`?q&status&limit&offset`; offers aceita `?productId` — uuid validado na borda) + `GET /catalog/admin/products/:id`
(GET-one da página de edição do painel — `ProductView` completa com `fulfillment`/`components`; non-UUID → 404
direto). Mesmo gating da escrita (JWT+RBAC no gateway, `requireAdmin` + `x-internal-token` defesa em
profundidade). A busca `q` **escapa `%`/`_`/`\`** antes do ILIKE (literal, não padrão — `pg-errors.escapeLike`).
Caminho `/catalog/admin/*` é **distinto**
das leituras públicas `/:slug` p/ gating inequívoco no gateway. Serviços `List{Products,Offers,Coupons}Service`;
repos ganharam `list(query)` (batch dos filhos p/ evitar N+1). Ofertas listadas trazem o nome do produto
principal (sem resolver entitlements) **e os `items` crus** (extras/bônus — o painel precisa deles p/ editar
sem apagar, já que o PATCH substitui a coleção inteira).

DTOs em **TypeBox**; erros de domínio → status no `error-handler` (PRODUCT_NOT_FOUND→404,
DUPLICATE_*→409, CONCURRENCY_CONFLICT→409, INVALID_STATE_TRANSITION→409, OFFER_NOT_AVAILABLE→409,
COUPON_NOT_APPLICABLE/COUPON_EXHAUSTED→422, VALIDATION_ERROR→400).

## Integração com o gateway

Rotas em `packages/api-gateway/gateway.config.ts` (serviço `catalog`, `CATALOG_URL`). As rotas de escrita
(produtos/ofertas/cupons) usam `auth: jwt` → o gateway **exige JWT configurado** (`JWT_HS256_SECRET` OU
`JWT_JWKS_URL`). Leituras (`offers/:slug`, `products/:slug`) + `quote` são `auth: 'public'` + rate limit
por IP. `redeem` usa `auth: hmac` (consumer `funnel`). **`offers/:slug/entitlements` NÃO tem rota no
gateway** (devolve `fulfillment`; só a área de membros consome, S2S interno **enviando o
`x-internal-token`**). O `:slug`/`:id` no gateway é só placeholder de match — o path real é repassado
intacto. **`CATALOG_INTERNAL_TOKEN` no gateway** (06/2026): injeta `x-internal-token` (header-inject,
sobrescreve valor do cliente) nas rotas admin/escrita + `redeem` do catálogo — MESMO valor do
`INTERNAL_API_TOKEN` daqui (e do `CATALOG_INTERNAL_TOKEN` do members). Vazio em dev (injeção +
checagem desligadas); **obrigatório em produção** (o boot do catalog falha sem o token).

## Convenções

- `verbatimModuleSyntax: true` → `import type` para tipos. Imports relativos sem extensão.
- **Não anote** `: Elysia` no retorno das factories de rota.
- Dinheiro **sempre em centavos** (inteiro). `Money` (VO) valida.
- Concorrência otimista: `version` + `UPDATE ... WHERE version = ?` nos repositórios → 0 linhas =
  `ConcurrencyConflictError`.
- **⚠️ Gotcha do drizzle ≥ 0.44:** erros do driver chegam ENVELOPADOS em `DrizzleQueryError` — o
  `PostgresError` (com `code: '23505'`) fica em **`error.cause`**. Use o `isUniqueViolation` de
  `infrastructure/persistence/drizzle/pg-errors.ts` (caminha a cadeia de `cause`, com teto) em qualquer
  mapeamento novo de erro do Postgres; `escapeLike` (mesmo arquivo) para toda busca ILIKE.
- **Liveness/readiness**: `/health` (estático) + **`/readyz`** (probe `select 1`; 503 sem banco) —
  healthcheck do Railway aponta p/ `/readyz`. Bind **dual-stack `::`** (env `HOST`) — private networking
  do Railway é IPv6. Espelha o payments/members.

## Banco (schema `catalog`)

1 Postgres compartilhado (`sistemazero`, Docker porta **5433**), schema próprio via `pgSchema('catalog')` +
`schemaFilter:['catalog']`. Tabelas: `products`, `product_components` (auto-referencial), `offers`,
`offer_items`, `coupons`, `coupon_offers`. **Journal próprio** (`migrations: { table: 'catalog_migrations' }`)
— NÃO compartilhe `__drizzle_migrations` entre pacotes (dedupe por `created_at` pularia migrations). A
migration faz `CREATE SCHEMA "catalog"`.

## Deploy (Railway)

Serviço próprio no projeto `sistema-zero` via **`packages/catalog/railway.json`** (config-as-code:
Dockerfile com a base Bun fixada por versão e digest, build context = RAIZ do repo, watchPatterns catalog/core/lockfile,
healthcheck **`/readyz`**). `preDeployCommand` roda **`db:deploy` = somente migrations**. Seed comercial
é explícito: `bun run db:seed plan`, `status`, e depois `apply`. Sem argumento, apenas planeja.
As definições aprovadas vivem em `scripts/catalog-seed-definitions.ts`; o relatório inclui preços,
status e referências. Apply cria somente ausentes, preserva alterações do Admin e relata drift.
Conflitos de identidade ou novas ofertas dependentes de produtos divergentes ficam bloqueados.
Nenhum curso/conquista/aluno é criado pelo seed. Ver
[operação dos seeds](../../docs/superpowers/plans/2026-10-22-platform-production-seeds.md).
**SEM domínio público por design** — o catálogo só é alcançado pelo gateway e pelo
members via private networking (`catalog.railway.internal:3003`). Envs de prod: `NODE_ENV=production`
(todo o fail-closed depende disso), `PORT=3003`, `DATABASE_URL=${{Postgres.DATABASE_URL}}`,
`DATABASE_POOL_MAX`, `INTERNAL_API_TOKEN` (≥16; o MESMO valor vira `CATALOG_INTERNAL_TOKEN` no
gateway E no members — 3 hosts, 1 token; ler com `railway variables --kv`).

## Pontos em aberto (futuro)

**Reconciliação de combo alterado pós-venda** (Teachable-style: adicionar curso a combo já vendido →
re-conceder aos compradores; hoje o snapshot é congelado — workaround: grant manual) ·
**estorno → revogação automática da matrícula** (hoje são 2 passos manuais no admin) ·
drip (`release` é armazenado mas o members não aplica) · order bumps/upsells ·
**reserva de cupom no checkout**: `coupon_redemptions` dá idempotência/limite duro no `redeem`, mas a
`quote` ainda não reserva uso; se muitas cobranças forem criadas antes da confirmação, descontos podem
passar do limite comercial embora o contador final não duplique ·
**rate-limit próprio na `quote`** (risco ACEITO no 3º review): o limite por IP vive só no gateway;
acesso direto na rede interna enumeraria códigos de cupom sem teto (rede privada do Railway +
cupons de baixo valor — não vale a complexidade hoje) · **`/metrics`** (espelhar o payments quando
houver dashboard; o gateway já loga/metrifica o tráfego roteado).

> O **funil já consome** o catálogo (preço/inclusões via gateway, `metadata.offerId`/`couponCode` no
> checkout, `quote`/`redeem` de cupom). O `redeem` é atômico e idempotente por pagamento quando recebe
> `idempotency-key`; no funil ele segue best-effort porque o desconto já foi aplicado na cobrança.
> A `quote` é o gate de cobrança: só cota oferta **disponível** e com preço cobrável.

## Checklist antes de finalizar

- [ ] `bun run typecheck` limpo · `bun test` verde (sandbox off) · `bun run check` limpo.
- [ ] Sem `any` novo; entradas validadas (Zod/TypeBox).
- [ ] Mudou schema? Gerou a migration (`db:generate`) e commitou.
- [ ] Mudou contrato de rota/config/modelo? Atualizou este `CLAUDE.md`.

## Cupons vinculados e primeira cobrança (05/11/2026)

`metadata.campaignId` é imutável e exige uma oferta do mesmo público. Datas vêm da política
interna do Referrals (`REFERRALS_BASE_URL`/`REFERRALS_INTERNAL_TOKEN`); falha recusa o cupom
vinculado, sem afetar preços normais ou cupons avulsos. Expiração retorna COUPON_EXPIRED.
Assinaturas aceitam desconto apenas na primeira cobrança, mínimo R$3. Migração 0012 habilita
cupons nas quatro ofertas canônicas quando não há escolha explícita do Admin; preserva false.

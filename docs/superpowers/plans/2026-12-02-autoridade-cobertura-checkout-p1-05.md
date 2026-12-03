# Autoridade e cobertura reais do checkout P1-05

**Objetivo:** substituir as portas pendentes do Funnel por fatos atuais do Auth e dos direitos do Members, sem modificar os protocolos financeiros045/052 ou os hashes comerciais históricos.

**Arquitetura aprovada pela coordenação:** Auth acrescenta `checkout_scope` e `selection_scope`, mantendo as perguntas antigas. Atestados correlacionam conta/família/perfis e têm janela original de dois segundos. Members produz cobertura comercial num único snapshot e autoriza a seleção novamente antes de gravar/repetir o recibo. O transporte `{accountId, command}` mantém autorização fora do comando durável. Gateway autentica somente o Funnel e injeta a credencial comercial exclusiva.

## Restrições

- Nenhum efeito financeiro novo, ativação de oferta, commit, push ou operação remota.
- Nenhuma edição da identidade de acesso Auth, aprendizagem Members, bolsas ou autoria de bibliotecas.
- Rede fora das travas; prazo conferido novamente depois das esperas e antes dos efeitos/replays.
- Fonte ausente, truncada ou desconhecida nunca significa ausência de cobertura.
- Plano familiar vigente é reconhecido mesmo sem criança/alocação. Fontes independentes continuam independentes.
- Legado sem projeção qualificada permanece explícito: o writer P1-05 gera fontes positivas vinculadas às matrículas originais antes do corte P1-03, preservando valores, prazos e recursos. Não inferir plano completo pelo SKU ausente.

## Entregas e verificação

- [x] Contratos Core estritos, correlação e janela: testes de contratos antes da fonte.
- [x] Auth: leitura RR de permissões, família e IDs; limites explícitos; negativas e prazo original. SQL4/10 inclui B na recuperação sem promoção à cobrança e membro de duas famílias sem atribuição financeira indevida.
- [x] Members: cliente Auth privado, cobertura por família/fontes/perfis em RR, sem biblioteca fixa; prova de base não alocada e indisponibilidade.
- [x] Seleção: envelope externo, autorização revalidada no SQL e no replay; comandos/recibos/hashes preservados. SQL com barreira PostgreSQL real verifica janela vencida e licença expirada durante espera.
- [x] Gateway/Funnel: rotas exatas HMAC e credencial dedicada, adapter estrito, composição real; nenhum fallback.
- [x] Prova integrada com Auth real (quarto banco), Members, Funnel e Payments:5/79. Gateway real valida HMAC e encaminha aos produtores reais; cadastro é sintético em bancos GUID, Efí permanece simulada. Preço cotado e oficinas não são qualificados por esta prova de identidade/cobertura.
- [ ] Regressões dirigidas; tipos/build/browser apenas nos gates GitHub coordenados. Revisão da root antes de integrar.

## Escopos e recuperação

`checkout_scope` exige família ativa e `manage_billing`. `selection_scope` exige `manage_family` e todos os IDs admitidos na família; conserva a seleção de B em `recovery_pending` com principal financeiro ausente, conforme `familyStudyStatePredicate`. Família fechada não seleciona. B não recebe dados de cobrança nem se torna comprador de um pedido de A. Nova compra nessa família exige regularizar a responsabilidade financeira; uma licença já confirmada não é removida por essa pendência.

`legacyAccountIds` contém somente o dono V1 ligado por fato histórico àquela família. Não representa todos os membros ativos, antigos ou gestores financeiros: pertença não transfere compras de outra família. V2 lê diretamente fontes com beneficiário familiar e alocações do Members.

A retomada financeira automática conserva o mandato já aceito e o snapshot validado: concilia a mesma fonte/reserva e os mesmos comandos idempotentes, sem exigir nova autorização que abandone um efeito financeiro incerto. O worker não fabrica pedido/cotação nem inicia novo dispatch de cobrança. Criação, retomada interativa e novo dispatch exigem autoridade atual; essa diferença não cancela implicitamente compra já aceita nem libera crédito desconhecido.

## Writer legado limitado e seguro

- Coluna nullable `access_grant_sources.legacy_entitlement_version`, migration oficial0207_mute_kronos, CHECK para inteiro não negativo somente em fonte `legacy`; sem DML/backfill.
- `POST /members/admin/access-rights/legacy-migrations`, com sessão regular da administração e ação Auth `migrate_legacy`. Body contém IDs/versão esperada, sem recurso, capacidade, período, motivo financeiro ou dono arbitrários.
- Projeção inequívoca conserva recurso explícito e prazo V1. Todos os perfis devem ter a mesma origem histórica atestada por D3. UUID igual em namespace adulto/criança não prova benefício pessoal; origem mista exige revisão.
- Fonte, concessão, alocações e recibo gravam na mesma transação; autorização fica fora do hash. Ordem de travas: operações → fonte → matrícula. Admissão/continuidade usam SHARE da matrícula para conservar a versão até COMMIT.
- Leitura de licença, cobertura comercial, fonte D2, admissão e continuidade verificam a versão V1. Fonte desatualizada não produz outra vaga nem graça e não concede uso por continuidade já emitida.
- Revogação V1 não congela causa comercial versus segurança. A unidade retorna `needs_review(revocation_cause_unresolved)` sem atualizar a fonte ou inventar evento/30–90 dias. Provas usam os produtores reais de revogação admin e cancelamento de assinatura, preservando `revokedAt` original sem trocá-lo pela data da revisão. A divergência de versão mantém o acesso indisponível até qualificação.
- Default antigo, extras/pool, origem institucional, período não comprovado e origem mista ficam na prévia explícita proposta em [prévia coletiva](2026-12-02-previa-qualificacao-legado-p1-05.md). Não são aceitos como zero, capacidade nova ou migração concluída. Nenhum cliente foi migrado nesta unidade.
- Matrículas V1 supostamente pessoais/gifts sem namespace e destino comprovados são coorte não qualificada da prévia P1-20. A cobertura não pesquisa `entitlements.userId` por igualdade com `profileId`; isso atribuiria compras de outro adulto à criança. Grants positivos já tipados por perfil permanecem na união de direitos. A exclusão dessa inferência não declara que o direito V1 inexiste: exige sua classificação explícita antes do corte.

## Fronteira de UI/BFF e gate P1-18

A P1-05 oferece comandos S2S; não há consumidor Kids de `family-orders/select-profiles` nesta entrega. O `status` financeiro continua exclusivo do comprador. A fonte D2 já utilizada em `pais/familia/nova/family-profile-sources.ts` fornece `sourceRef`, capacidade, recursos e contagem de alocações; não expõe `orderId/componentId` ou dinheiro.

A P1-18 deve oferecer seleção de criança existente a partir dessa fonte familiar: BFF injeta a conta autenticada, servidor resolve o `sourceRef` para o componente comprado sob `manage_family` atual e reutiliza o comando de seleção. Não pode buscar o pedido de A para tornar B autorizado. Esta ponte de navegação/resolução não é alegada como implementada; criação mínima de perfil por fonte D2 permanece o fluxo P1-02 existente. Recursos de origem não comercial (bolsa/manual) seguem seus próprios comandos, sem gerar pedido fictício.

## Gates

Os workflows canônicos já executam `Auth tests/db` com `FAMILY_IDENTITY_TEST_REQUIRED=1`, `Members tests/db` com `ACCESS_RIGHTS_TEST_REQUIRED=1` e os dois arquivos Funnel `family-order-postgres.test.ts`/`proposta/p1-05.test.ts` com `FAMILY_ORDERS_TEST_REQUIRED=1`. A prova P1-05 cria seu Auth GUID a partir da URL local obrigatória do próprio teste; as novas provas não dependem de opt-in ausente nesses jobs. Não é necessário duplicar comandos ou enfraquecer o CI global.

Tipagem/build/browser, deploy e corte continuam sujeitos aos gates GitHub e à coordenação. Esta unidade não ativa ofertas, não chama Efí real e não fecha toda a P1-05/P1-03 nem a migração coletiva.

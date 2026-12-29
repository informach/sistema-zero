# Fonte factual Auth para participantes Pensa

Recorte aprovado Root e alinhado diretamente com aprendizagem. Somente fatos readonly; o Members
comprova no próprio ledger a participação aceita, projeto, alvo, papel e escopo antes de consultar
um terceiro. A fonte Auth não conhece esse ledger, não autoriza projeto/inventário e não emite
Study, licença, capacidade de colega ou bypass por papel. Não há DDL/mutação/worker nesta unidade.

## Contrato

Subpath aditivo `@sistemazero/core/pensa-participant-facts`. Pedido estrito com finalidade
`pensa_participant_facts_v1`, operationId, target reutilizando `PensaSubjectSnapshot` e window
original checkedAt/validUntil positiva e ≤2s. Sem SID/ator do colega, projectId, participationHash,
role ou capabilities. Envelope ecoa o pedido inteiro e inclui resultado, hash factual versionado
do pedido+resultado e janela intersectada com início local+2s. Hash não é assinatura/aceite.

Resultado `not_current` distingue ausência, origem A alterada e geração UTC6 alterada, sem adotar
novos fatos nem emitir Cnull. Resultado `observed` contém lifecycle atual e origem financeira:

- `known/family_legacy`: familyId, familyState explícito e C atual inclusive null comprovado.
- `known/legacy_private`: C=A somente por inscrição A7 genuine atual, sem custódia/família/histórico
  de guarda, com criador ativo e sem cerca/recibo terminal.
- `known/adult_self`: ID factual da conta adulta; active no lifecycle permanece fato separado.
- `unqualified`: sem accountId/C, com motivo registration_unproven ou financial_source_unproven.

Família closed/recovery_pending, perfil archived/pending e conta inactive são fatos, não grants.
O consumidor combina esses dados com participação, política e recursos reais atuais. Não junta
users(C) para apagar a proveniência financeira histórica; criador, principal e guardião não
preenchem C ausente. Mudança de custódia/C exige leitura/política novas; não herda o C do join.

## Reuso e execução

- `readLearnerProfileLifecycleFacts`/projeção de custódia/UTC6 já compartilhados.
- Extração literal das consultas intent/família/registro privado V2 em
  `learner-legacy-origin-facts.ts`; autorização Study continua nos produtores existentes.
- Extração literal dos SELECTs de registration/adulto do lifecycle em
  `learning-event-lifecycle-facts.ts`; DTOs/hashes publicados V1/V2/lifecycle preservados.
- Fonte nova executa tudo em uma RR readonly. Latch de relógio desde antes da TX, antes/depois
  de cada SQL e no retorno. Rearma statement/lock timeout restante antes de cada consulta;
  checkedAt do pedido não muda. Expiry/recuo/NaN/corrupção/timeout são503 próprio sem SQL/cause.
- Rota `/auth/internal/pensa-participant-facts` composta no Auth: token obrigatório configurado,
  `x-consumer-id: members`, sem Bearer/x-auth, private no-store. Sem consumidor Members nesta etapa.

## Provas e entrega

Core: seleção estrita, janela e hash inteiro, tuple/geração e distinção unqualified/null. SQL/HTTP
reais em GUID Auth: origem histórica A/P/B/C, perda dos logins A/C, família null/closed, genuine
legado versus guarda histórica, mesmo UUID adulto/perfil, geração1µs, origem diferente, clocks e
lock real com503 seguro, fronteira privada. Regressões dirigidas V2/lifecycle após a extração.
SQL serial somente após janela Root; sem globais/tsc/build/browser/ambiente/commit/push.

Entrega em manifesto `.tmp/pensa-participant-facts-manifest.json`; Root revisa e integra. Prova
de participação, autorização V1/IA por destinatário e efeito transacional no engine Pensa continuam
na U3; esta fonte factual não as substitui nem fecha P1-02.

## Evidência do produtor preparado

Core3/11, seis corpos SQL/HTTP novos qualificados entre execução inicial e focais (a única falha
inicial era expectativa de fixture422 em vez da recusa400 vigente), lifecycle4/26 e V2real8/55
verdes após extrações literais; montagem createServer1/7 verde. Focal final legacy_private1/4
confirma estado unqualified antecipado. Todos os GUIDs/processos limpos. Import real e Biome
limpos; sem globais/tsc/build/browser. Fonte congelada para revisão Root, manifesto acima.

# Plano de implantação financeira70/71/API72 no staging

**Fiscal antigo retirado em05/12 às11:00UTC; nova composição61c implantada e conferida.** O levantamento inicial usou repositório e ajuda
do CLI local Railway 5.62.1. As leituras remotas realizadas posteriormente estão registradas
no fim deste documento e nas evidências. Nenhuma delas alterou configuração ou dados de aplicação.
A autorização de atualizar o staging não equivale a emitir/cancelar nota fiscal real.

## O que está integrado e o que ainda exige uma janela operacional

O código70/71/API72 está integrado em b0d828a84 e preservado em6904a4691. A inspeção local posterior
em65ded5510 não mostrou delta em Fiscal, Payments ou ci.yml. As provas de código constam em
[achados.md](achados.md): API/assinatura com rede controlada88/247, PostgreSQL16/75 e BFF/UI38/110.
Não é necessário executar o Fiscal remoto para reconhecer essa integração e essas provas locais.

A implantação exige separar a parada do Fiscal antigo da entrada do novo processo. É uma barreira
de execução, não um pedido de outro motor, flag ou migration. O workflow atual não implementa essa
parada; integrar o código não prova que ela ocorreu. Sem cumprir a barreira, não considerar seguro
o rolling deploy misturando as duas versões.

A coordenação informou inventário de Fiscal LIVE no código d7b33ee, deployment09ed55bd… de03/12,
com SUCCESS. Isso invalida usar uma anotação antiga de certificado vencido como prova de que os
workers estariam desligados. Este plano trata o processo antigo como capaz de executar efeitos;
não afirma a validade atual do certificado sem leitura própria.

## Ordem que o workflow já garante

Em [ci.yml](../../../.github/workflows/ci.yml), linhas1421–1435, a onda comercial dispara
catalog/payments/referrals e espera SUCCESS no SHA esperado antes de disparar os demais serviços,
incluindo Fiscal. Portanto Payments precede Fiscal quando ambos estão selecionados. O novo Fiscal
exige o DTO financeiro explícito, inclusive parcial, e falha fechado diante do produtor antigo.

[staging-deploy-monitor.mjs](../../../scripts/ci/staging-deploy-monitor.mjs), linhas43–74, acompanha
somente os deployments novos recebidos no ACK. SUCCESS e SHA corretos não provam que todos os
processos antigos foram removidos. O monitor não dá a barreira Fiscal já existente para Auth na
onda da Jornada. Não estender essa garantia de outro serviço ao Fiscal.

## Não existe pausa configurável dos workers

Em [composition-root.ts](../../../packages/fiscal/src/composition-root.ts), linhas207–213, iniciar
o app liga emissão, cancelamento e entrega incondicionalmente. Em
[env.ts](../../../packages/fiscal/src/infrastructure/config/env.ts), linhas86–101,
`NFSE_WORKER_INTERVAL_MS` e `NFSE_WORKER_BATCH_SIZE` são positivos; não há `enabled`, manutenção ou
dry-run dos workers. Intervalo alto não é pausa; batch0 é inválido.

`APP_ENV=staging` exige `NFSE_AMBIENTE=producao-restrita` e série distinta da produção
(env.ts137–149/209–218). Isso impede selecionar a emissão fiscal de produção, **mas não elimina
chamadas ao provedor**. Com A1 configurado, a composição75–118 usa SefinHttpGateway real. O fake só
é selecionado sem certificado; NODE_ENV=production exige certificado também no staging. Não retirar
certificado, trocar NODE_ENV ou enfraquecer refines como mecanismo de manutenção. Desligar o e-mail
também não desliga emissão, cancelamento nem geração de PDF.

A convenção documentada é série902 no staging,901 no desenvolvimento e2 na produção. O refine
proíbe2 no staging, mas não obriga902 e o default é901; conferir o valor efetivo e a segregação da
numeração antes da retomada, sem mudar contador. Não presumir esse valor por leitura do código.

`stop()` dos workers apenas limpa o intervalo; não espera nem cancela um tick/RPC já iniciado
([emission-worker.ts](../../../packages/fiscal/src/infrastructure/workers/emission-worker.ts)29–37,
mesmo padrão nos outros dois). Application.stop fecha servidor e pool, e o shutdown tem limite15s;
isso não é recibo de drenagem de todos os efeitos externos. Confirmar a retirada efetiva de TODAS
as réplicas antigas, não apenas a chamada de stop ou o desaparecimento da rota HTTP.

Uma requisição que o provedor já recebeu pode terminar mesmo depois da remoção do processo.
DPS alocada/ACK incerto precisa de conferência: o novo código recupera por leitura ou mantém hold
quando falta XML durável; não remontar, renumerar ou reenviar para resolver a incerteza.

## Inventário proposto antes de qualquer parada

As consultas abaixo são propostas, **não foram executadas**. Usam colunas já presentes no schema
Fiscal de d7b33ee02. Executar apenas no staging validado, em transação readonly RR, com timeout
curto e operador autorizado. O retorno é exclusivamente contagem; não selecionar customer,
e-mail, CPF, XML, motivos, chaves fiscais, conteúdo ou segredos.

`fiscal_filas_e_alocacoes`: separar estoque total de agendadas do que está vencido agora; um
agendamento futuro pode vencer durante a janela, e um claim ativo pode estar no meio de um RPC.
Os contadores são conservadores: não excluir por lease/limite de tentativas para aparentar fila vazia.

```sql
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SELECT
  count(*) FILTER (WHERE status = 'SCHEDULED') AS emissao_agendada_total,
  count(*) FILTER (WHERE status = 'SCHEDULED'
    AND scheduled_for <= clock_timestamp()
    AND (next_attempt_at IS NULL OR next_attempt_at <= clock_timestamp())) AS emissao_vencida,
  count(*) FILTER (WHERE status = 'CANCEL_PENDING') AS cancelamento_pendente,
  count(*) FILTER (WHERE status = 'EMITTED' AND
    (pdf_stored_at IS NULL OR
     (email_sent_at IS NULL AND coalesce(customer->>'email', '') <> ''))) AS entrega_potencial,
  count(*) FILTER (WHERE status IN ('SCHEDULED', 'CANCEL_PENDING', 'EMITTED')
    AND (claimed_at IS NOT NULL OR claim_token IS NOT NULL)) AS claims_para_conferir,
  count(*) FILTER (WHERE (dps_number IS NOT NULL OR dps_id IS NOT NULL)
    AND (nullif(dps_xml, '') IS NULL OR nullif(competence_date, '') IS NULL)) AS alocacao_incompleta,
  count(*) FILTER (WHERE status IN ('FAILED', 'CANCEL_FAILED')) AS falhas_para_conferir
FROM fiscal.invoices;
ROLLBACK;
```

`fiscal_webhooks_em_processamento`: mede reservas e evidência histórica mínima, não a fila upstream.
Uma linha processada de parcial na versão antiga merece conferência; não apagar dedupe para
forçar replay. O handler antigo não tratava payment.partially_refunded e retornava ok no default.

```sql
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';
SELECT
  count(*) FILTER (WHERE processed_at IS NULL) AS reservas_sem_conclusao,
  count(*) FILTER (WHERE processed_at IS NULL AND processing_at IS NOT NULL) AS reservas_com_lease,
  count(*) FILTER (WHERE event_name = 'payment.partially_refunded'
    AND processed_at IS NOT NULL) AS parciais_marcadas_processadas
FROM fiscal.processed_webhooks;
ROLLBACK;
```

Para atestar o estoque de entregas, também é necessária uma leitura **separada** no banco Payments:
`payments_entregas_fiscal`, agrupando `payments.webhook_deliveries` por event_name/status, apenas
consumer_id='fiscal', retornando count, contagem vencida e contagem com attempts>0. Os estados reais
são PENDING/SUCCEEDED/DEAD; não inventar PROCESSING nessa tabela. Complementar com
`payments_outbox_fiscal_potencial`: contagens por evento/status do outbox para payment.paid,
payment.refunded e payment.partially_refunded ainda PENDING/DEAD. Um outbox não publicado pode
alimentar a fila depois. Não afirmar ausência de entregas só por fiscal.processed_webhooks vazio.

O worker Payments marca2xx como sucesso e tem retry finito para parcial e outros eventos não
classificados como renovação ([webhook-delivery-worker.ts](../../../packages/payments/src/infrastructure/workers/webhook-delivery-worker.ts)133–174).
Uma indisponibilidade prolongada pode produzir DEAD; não prometer entrega eterna nem zerar
attempts/apagar recibos. A retomada desses casos requer roteiro próprio baseado nos mesmos fatos.

## Avaliação do caminho proposto: filas vazias, Família fechada, down e deploy normal

O caminho reduz o risco e pode separar versões sem alterar dados, sob estas condições verificadas:

1. Confirmar projeto/ambiente, SHA e configuração efetiva; `FAMILY_COMMERCE_ENABLED=false` precisa
   estar efetivamente aplicado, não apenas ter defaultfalse no código. Esse flag bloqueia novos
   subscribe-quote/order familiares, mas não pausa Fiscal, assinaturas/pedidos já aceitos, cursos
   avulsos, reembolsos nem webhooks da operadora.
2. Inventariar as contagens acima e resolver qualquer claim/efeito incerto antes de prosseguir.
   Filas atuais vazias não impedem a chegada de um evento novo durante a janela. Não transformar
   uma leitura pontual em garantia de ausência de execução futura.
3. Garantir uma janela sem concorrência de deploys, antes de qualquer novo Fiscal queued/deploying.
   Identificar que o mais recente é exatamente o único LIVE antigo e que não há outra réplica ou
   região ativa. Não parar um deployment novo por confusão com o antigo.
4. Parar o deployment antigo pelo controle oficial abaixo e confirmar REMOVED para todas as suas
   réplicas, sem reinício concorrente. Repetir a leitura de contagens e conferir os efeitos/ACKs
   incertos; stop do processo não prova que uma requisição já enviada não foi aceita externamente.
5. Só então publicar/iniciar a atualização pelo workflow normal. A onda comercial coloca Payments
   antes do Fiscal. Confirmar a versão/DTO Payments e a identidade/SHA de cada deployment, sem
   chamada de cobrança, emissão, cancelamento, retry manual ou substituição para “testar”.

**Limite decisivo:** ao subir o novo Fiscal, os três workers voltam automaticamente. Mesmo com as
contagens zeradas e Família fechada, não há uma trava de código que impeça trabalho novo. O caminho
não garante “nenhuma chamada ao provedor”. Ele pode sustentar uma janela operacional controlada,
com produção-restrita efetivamente confirmada, mas isso é decisão de execução da coordenação,
não uma conclusão obtida destas leituras locais.

Se a condição é ausência absoluta de efeitos fiscais/provedor durante a qualificação, manter o
Fiscal parado até haver uma estratégia explicitamente aprovada para a retomada. Não fingir que
um deploy novo SUCCESS satisfaz essa condição. O workflow6904 seleciona Fiscal normalmente quando
ele é afetado; não possui exclusão/pausa específica para esse corte. Separar a execução do Fiscal
é, portanto, necessário para prometer essa condição estrita; não é necessário para integrar ou
testar o código. Não foi implementado novo helper/flag/orquestrador nesta revisão.

## Comando oficial de parada: escopo e limite

A ajuda LOCAL do Railway5.62.1 informa: `railway down` **remove o deployment mais recente**.
Ela não remove o serviço ou o banco. Não existe argumento deploymentId nesse comando; o grupo
`railway deployment` local só oferece list/up/redeploy. Não inventar uma mutation GraphQL ou
usar redeploy/upload como se fossem parada.

Os IDs abaixo vêm do alvo staging do repositório e do SVC_ID Fiscal em ci.yml. São escopo de
infraestrutura, não segredos. **Exemplos para execução futura pela coordenação, não executados:**

```powershell
# Leitura para conferir o alvo; não prova sozinha ausência de outras réplicas.
railway deployment list --project 415d5a1c-5f75-432c-8445-b395d0977ce3 --environment f634cff6-aafb-4804-8b69-172fad4e946e --service 2ea11afd-bdfd-4736-b400-c3db13fd8a0e --limit 100 --json

# APENAS se o mais recente conferido é o LIVE antigo, sem novo deploy concorrente.
# Sem --yes: a confirmação do CLI permanece.
railway down --project 415d5a1c-5f75-432c-8445-b395d0977ce3 --environment f634cff6-aafb-4804-8b69-172fad4e946e --service 2ea11afd-bdfd-4736-b400-c3db13fd8a0e
```

Como não há expectedDeploymentId/CAS, uma leitura anterior não fecha corrida com um novo deploy.
Se houver mais de um LIVE, novo queued/deploying ou dúvida sobre qual “mais recente” o CLI removerá,
não executar esse comando como solução genérica. É necessária decisão operacional pelo alvo
específico com ferramenta oficial qualificada; este plano não possui evidência de outro comando
local capaz de selecionar o deployment antigo por ID. A paginação/limite do inventário também não
pode esconder um ativo e ser apresentada como exaustiva.

## Retomada e rollback

- Qualificar boot, versão, schema e readiness sem acionar ações fiscais. Uma prova local verde não
  substitui o recibo da parada/entrada dos processos do staging.
- Não reativar o binário antigo sobre notas que o novo já congelou: ele não respeita o protocolo
  de payload durável. Em falha da nova versão, parar e manter conferência em vez de remontar a DPS.
- Não limpar claims, contadores, dedupe, XML, recibos ou filas para “destravar” a onda. Escalar os
  legados com alocação incompleta e qualquer ACK incerto à conciliação protegida.
- Registrar contagens e recibos de deployment/SHA, sem dados de compradores ou certificados. CI,
  deploy e operação fiscal permanecem resultados distintos; nenhum deles foi executado por este plano.


## Leitura executada posteriormente pela coordenação em05/12

A coordenação validou por SSH a identidade completa dos runtimes antigos Fiscal/Payments e
executou somente SELECTs em transações RR readonly (statement timeout5s/lock timeout1s).
Fiscal confirmou APP_ENV=staging e NFSE_AMBIENTE=producao-restrita. Todos os contadores de
agendamento, cancelamento, entrega, claims, alocação incompleta, falhas e webhooks pendentes
foram0; não havia ACK histórico de parcial. Payments não tinha entregas PENDING/DEAD ao Fiscal
nem outbox PENDING/DEAD dos três eventos fiscais. Sem dados de compradores no retorno.

A prova está em [evidencias/staging-fiscal-filas-2026-12-05.json](evidencias/staging-fiscal-filas-2026-12-05.json).
É fotografia pontual: não garante o estoque futuro nem executa parada, deploy, emissão ou retomada.
A resolução do módulo no SSH usa o package.json de cada serviço e a exportação default de postgres;
não foi instalada dependência nem lida uma variável secreta no cliente. Os erros preliminares do
probe não foram tratados como prova de filas vazias. Produção permanece fora do alvo.

A leitura posterior do A1 no próprio runtime confirmou certificado vigente e série 902,
com identidade de projeto/ambiente/serviço/deployment/SHA validada antes da leitura. O PFX
e sua chave permaneceram em memória no servidor; só os indicadores de validade foram
retornados. Não houve chamada Sefin nem emissão. Evidência:
[fiscal-configuracao-2026-12-05.json](evidencias/fiscal-configuracao-2026-12-05.json).


## Retirada efetivamente conferida em 05/12

O CI completo47505615964 passou nos gates do SHA61c448e45 e entrou no deploy.
Antes da onda comercial foram conferidos novamente identidade completa, uma só réplica
Fiscal09ed55bd…, ausência de outro deployment Fiscal pendente, configuração de uma região
e todos os contadores Fiscal/Payments zerados. O CLI oficial `down --yes`, com projeto,
ambiente e serviço explícitos, retirou exclusivamente esse processo de staging.
Railway confirmou REMOVED em2026-12-05T11:00:19Z, zero deployments ativos.
A leitura posterior via conexão Payments readonly confirmou novamente todos os contadores
Fiscal zerados. Não houve chamada ao provedor nem alteração de filas/numeração/cobrança.
A nova versão Fiscal ainda precisa ter SHA, saúde e ausência de processo antigo confirmados.
Recibo: [fiscal-retirada-2026-12-05.json](evidencias/fiscal-retirada-2026-12-05.json).


A implantação global47505615964 terminou com sucesso. Fiscal novo a1591233… e Payments
f92dd344… estão SUCCESS no SHA61c448e45, processos anteriores REMOVED. As leituras readonly
posteriores no runtime exato continuaram com todos os contadores Fiscal zerados e filas
Payments vazias. Isso não qualifica os lotes posteriores ainda em revisão. Recibo:
[implantacao-61c-2026-12-05.json](evidencias/implantacao-61c-2026-12-05.json).

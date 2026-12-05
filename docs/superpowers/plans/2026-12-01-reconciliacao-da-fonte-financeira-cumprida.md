# Reconciliação da fonte financeira já cumprida

**Objetivo:** aplicar a referência financeira nova de uma compra já entregue, usando o original privado recuperado e a mesma transação de direitos existente. Etapa do consumidor completo de MP-13, sem ativação pública.

**Contratos:** reutilizar `FinancialSourceRecoveryPort`, `FinancialPurchaseAccountPort`, `FinancialSourceRefreshPort`, `PurchaseContractRepository.find` e `FinancialSourceUnitOfWork`. A conta vem exclusivamente do contrato recuperado; o consumidor vem do contexto privado. Pendências de original/vínculo/comprador são resultados explícitos, sem confirmação pública nem criação de conta. Ausência de contrato cumprido em Members exige a primeira entrega, não um original inventado pela matrícula física.

**Arquitetura:** `ReconcileFulfilledFinancialSourceService` prepara recuperação, Auth, contrato original e observação fora de locks. Compara a definição original de Members à oferta aceita recuperada e confere novamente fonte, contrato comercial, intervalo e inicial na observação fresca. A unidade financeira relê sob suas fences e normaliza cursos/ferramentas/hospedagem no mesmo commit de inbox/cabeça/outbox. Não executa o grant antigo para uma atualização, nem usa dedupe genérico. Crédito continua recusado neste caminho até a qualificação do bloco 7 principal.

1. [x] Reproduzir cenários reais de contrato já cumprido e atualização (estorno, cobertura atual vazia e revisão) com a unidade financeira/SQL verdadeiros; fixtures de dinheiro controladas não equivalem à homologação do provedor.
2. [x] Implementar preparação e resultados explícitos de recuperação/primeira entrega, sem efeitos nessas pendências. Capturar contexto/sinal e validar a correlação antes e depois das esperas.
3. [x] Aplicar a observação pela unidade financeira existente, com conferência do contrato cumprido e normalização conjunta. Preservar manual independente, exclusão, relógio e versões mais novas; crédito sem prova não é liberado.
4. [x] Revisar SQL de duas conexões, reentrega/versões invertidas, falha após normalização, corte/restauração e fonte em revisão. Conferir que uma versão nova não reexecuta o grant ou modifica o recibo original.
5. [x] Executar tipos, regressões pertinentes, Biome/diff e registrar evidências. Comitar localmente. Primeira entrega por evento, fila de recuperação, transporte público, financiamento e matriz final continuam nos planos principais.

**Arquivos:** serviço em `packages/members/src/application/grant-entitlement/reconcile-fulfilled-financial-source.service.ts`; qualificação SQL na suíte existente `packages/members/tests/integration/first-financial-purchase.test.ts`, rodada pelo harness descartável. A atualização que antes usava diretamente a unidade financeira passa pelo serviço novo, reaproveitando Payments/ledger reais e as fixtures originais existentes, sem copiar uma matrícula mutável como prova.

Revisão: `docs/qa/multiplayer/MP-13-reconciliacao-da-fonte-cumprida.md`. O serviço ainda não foi ligado a um ingresso público; os resultados de pendência não são confirmações de evento.

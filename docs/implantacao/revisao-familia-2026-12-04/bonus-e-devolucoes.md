# Bônus e devoluções: implementação e roteiro de abertura

Worktree exclusiva D:/sz-familia-commerce-fixes-20261204. Base da unidade: fe0a06c32; predecessor local51f9b3d9a é o bloco1 já integrado pelo Root como2e6de0973. Integrar SOMENTE o novo commit deste bloco2. Nenhum push/deploy/env/provider/Pix/SMTP real.

## Implementação
- Referrals0017 oficial: duas colunas nullable (bonus_basis_context e paid_bonus_cents), uma tabela append-only conversion_bonus_reconciliation_entries.0018 custom oficial: B0/contexto/marcação paga imutáveis; receipts imutáveis; proteção de novos mature/mark-paid/ledger até COMMIT com clock_timestamp e janela transacional. Prefixo0–16 preservado;17/18 têm encadeamento oficial,18sem delta de schema/backfill.
- Estado do pagamento continua no Payments. Ledger próprio guarda recibos terminais e observações com versão/hash, acordo legado e atos humanos idempotentes. Bnet=floor(B0*(E-R)/E), sobre caixa da BASE; EXTRA não reduz. UNKNOWN/PENDING e legado sem atribuição são explícitos. B0 nunca é reescrito. Parcial zero não libera a vaga da primeira atribuição. Full refund factual zera líquido inclusive após o pagamento.
- Marcação nova paga grava valor nominal/ator/referência, sem transferência. Diferença após pago é contratual. Ato separado de acerto tem operationId global único/versão esperada/valor limitado ao saldo; repetição devolve recibo exato sem nova fonte Payments. Acordo legado documentado cobre o conjunto exato de refunds não qualificados, sem inventar componente/caixa/estorno.
- Fonte Payments direta via HMAC Referrals + token atuais: owner financeiro independente, echo/hash/schema/inventário completo, no-store/redirect:error, frame original2s fechado. RPC sempre fora das TX.
- ADMIN atual: CurrentBonusAdminAuthority nominal captura OwnRegularSession existente via Gateway HMAC Referrals; exige role admin/superadmin atual, ator/SID/exp e liga conversão+ação+comando. JWT role é só filtro da borda. Prazo original de Auth/JWT minora o frame Payments e chega ao guard SQL diferido. Ação sem prova não tem fallback. Jobs automáticos usam fonte Payments, sem SID humano inventado.
- Sweep percorre TODA a população pending/eligible/paid por keyset. Sub-batches independentes até5, sem renovar frame usado num efeito; item em hold/lock não bloqueia páginas seguintes. Novos avisos usam idempotency key com versão financeira, não reescrevem aviso já aceito. Contagem de promoção não representa ausência de pendências; falhas de fonte/itens são logadas de modo estável.

## Operação / caminhos reais
- Admin atual: /admin/embaixadores, seção de bônus, botão Conciliar bônus em pending/eligible/paid/canceled. Mostra original, líquido, nominal marcado pago, legado, acertos e diferença restante; timestamps e recibos. Atualizar fatos antes da confirmação. Referências são privadas, sem dados da família. Pix é feito fora do sistema; botão apenas registra comprovante/atestado humano. Acordo legado e acerto contratual são atos distintos. ACK desconhecido permite repetir MESMO operationId/body;409 exige nova leitura/decisão.
- BFF real: GET /api/admin/referrals/conversions/:id/reconciliation; POST /reconciliation/{refresh,review,settle}; mark-paid existente agora exige operationId/expectedLedgerVersion/expectedBonusCents/reference. Serviço usa paths equivalentes /referrals/admin/conversions/... . Request não aceita actor/recipient/base arbitrários.
- Portal existente /embaixador/:token: original/líquido/pago/diferença/conciliado. Somente view pública mínima; sem familyId, e-mail/nomes da família, reason, actor ou referência privada. Ausência/hold não vira R$0 nem promessa de Pix.

## Rollout e limites obrigatórios
1. Root integra fonte Payments/bloco1 e consumer/guards/UI/bloco2 junto da allowlist Referrals na fonte OwnRegularSession existente. Sem credenciais/fonte/versão compatível, novos atos503/401/403, não fallback.
2. Pausar consumidores/sweeps antigos e marcações durante a troca. Binário antigo pode ACKar evento desconhecido ou notificar pelo B0:0018 impede maturação/pagamento antigo sem frame, mas não torna aquele binário leitor de parcial. Novo sweep completo repara eventos perdidos/fora de ordem em TODAS as fases. Não declarar rollout concluído só pela migration.
3. Aplicar apenas migrations oficiais por fluxo normal; nenhum banco remoto foi migrado. Inventário operacional readonly deve apurar pagamentos parciais históricos e conversões/fases/atribuições. Sem retag/backfill por motivo/nome/UUID. Casos sem prova ficam em revisão; acordo humano é documentado como acordo, não como classificação financeira.
4. Parciais automáticas continuam restritas ao caminho já suportado de cobrança única Pix. Parcial recorrente/cartão NÃO implementada. Não usar payment.refunded para uma parcial nem desfazer bundle/Fiscal inteiro. Nenhuma chamada Efí/transferência foi executada.
5. Fiscal e indicadores ficam fora desta unidade. AdminPaymentView continua sem expor partialRefunds; esta UI é o demonstrativo do bônus, não uma tela fiscal de devoluções. Outros relatórios legados que leem bonusCents ainda leem B0 original e não foram convertidos em demonstrativo líquido. Não alegar fechamento fiscal/contábil completo.
6. Lista Admin legada conserva JWT/RBAC atual; detalhe privado e novos atos usam ADMIN factual. Não alegar auditoria de todas as ACLs do serviço. Portal mantém capacidade própria preexistente, com projeção mínima.
7. Ainda não há prova composta Auth+Gateway+Referrals/SQL em uma única execução: Root qualificou produtor Auth/Gateway2/54 independentemente. Nossos testes de ator usam dublê explícito do protocolo com a classe nominal real; nosso TCP Payments/Referrals/PG é real. Não os chamar de Auth real.

## Provas
- RED oficial: partial event era ACK ok sem fonte;0/1. Restauração byte-exata e GREEN. Log D:/fam38-block2-partial-red.log.
- RED PG testemunhado após último guard da aplicação: desligando apenas os guards novos dentro do GUID descartável, expiração original do JWT devolvia erro mas deixava paid. Fonte do teste restaurada em finally; GREEN comprova rollback payout+ledger no COMMIT, Payments ainda válido. D:/fam38-block2-commit-red.log e -commit-restored-green.log.
- Referrals unit/application/HTTP296testes/1788checks, D:/fam38-block2-referrals-unit-final.log.
- PG novo7/39, D:/fam38-block2-sql-final.log: proporção, extra, duas parciais, fora de ordem/poda, pós-pago/acerto/replay, pending/outage/CAS, legado, writers antigos, locks e COMMIT/JWT, paginação sem starvation.
- TCP real Payments→fonte HMAC→Referrals webhook+ledger/PG1/9: D:/fam38-block2-tcp-final.log. Owner != funnel, parcial antes da conversão, ACK perdido, reentrega e poda; sem provider/SMTP.
- Regressões PG em GUIDs/processos separados: conversions8/27, campaign13/71, referral23/150, origin10/55, benefit4/34. Logs D:/fam38-block2-db-{conversions,campaign,referral}-final.log e -sql-{origin,benefit}.log. Os auxiliares dos testes antigos usam repo qualificado real + fonte de protocolo declarada, sem afrouxar trigger nem criar snapshots históricos.
- Admin React real+origem26/77; portal SSR35/302. D:/fam38-block2-admin-ui-final.log e -portal-final.log. Sem browser/full sessão BFF local.
- Tipos completos Referrals verdes; folhas novas Admin/Funnel verdes. D:/fam38-block2-referrals-types-green.log, -admin-leaf-types.log, -portal-types.log. Diagnóstico mais amplo Admin atravessou Studio e foi encerrado; não há claim de tipos globais/UI inteira.
- Biome39arquivos sem erro;1warning preexistente fora do hunk (internal.routes benefit optional-chain). git diff --check verde. Artefatos do gerador não reformatados.

Todos os testes SQL usaram bancos GUID locais no15480 com drop em finally e pools/servidores encerrados; nenhum banco de aplicação/produção. Casos opt-in pulados não contam. Snapshot/hashes/lista exata em .tmp/fam38-block2-manifest.json. Sem modificação dos arquivos financeiros/early-exit/SDK/recorrência reservados ao Root/peer33.

## Complemento da coordenação: qualificação e ativação

O delta1839d3dba foi integrado eme28e4c008: constraints diferidas são executadas sob o orçamento
original antes da última guarda da transação. FAM58 reproduziu o caso posterior ao último guard:
resposta indisponível com marcação paga já persistida. A correção precisa passar a prova inversa:
nenhum payout/receipt persistido.0018 não foi afrouxada e não houve DDL adicional.

Os dois testes novos de banco agora criam um GUID interno próprio a partir da URL local de teste.
A composição de todos os testes Referrals não pode deixar seus dados ou triggers nativos no banco
compartilhado dos cenários legados. A base externa não é migrada pelos dois novos arquivos.

Antes de ativar as parciais, conferir a inscrição do consumidor Referrals nos três eventos:
`payment.paid`, `payment.refunded` e `payment.partial_refund_updated`. Preservar os demais eventos,
URL, CIDRs e segredo do consumidor. O script genérico `payments/scripts/seed-consumer.ts` gera
segredo quando omitido e sobrescreve a configuração: não deve ser reexecutado como uma suposta
alteração parcial nem imprimir segredos num registro de implantação. Essa configuração não foi
alterada nesta revisão. O sweep e a atualização explícita do demonstrativo reconferem os fatos,
mas não dispensam cadastrar o evento correto e testar a entrega no ambiente.

Parcial automática de cobrança recorrente ou cartão continua sem aceite. Checkout anual com
cartão e saída antecipada não devem ser liberados comercialmente sem resolver esse fluxo e a
conciliação do provedor/Fiscal. Um documento de revisão não é autorização de cobrança ou estorno.
Nenhuma NFS-e, pagamento, Pix, mensagem ou variável real foi alterada nesta rodada.


Atualização de composição697: a migration remota0017_sad_sinister_six foi preservada; expansão e guard da revisão foram regeneradas oficialmente como0018/0019, após a0017. A coluna histórica não substitui as coordenadas/ledger imutáveis. Eventos novos de liquidação usam a mesma conciliação qualificada.

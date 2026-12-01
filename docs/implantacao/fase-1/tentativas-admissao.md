# Tentativas de admissão familiar — P1-02

A intenção original registra a criação da criança e o aceite. Trocar a fonte de
financiamento não altera esse documento, seu criador ou o perfil. Cada tentativa
conserva fonte/revisão, responsável/prova e IDs de alocação, reserva,
materialização e cancelamento. Só seu estado/versão evoluem. Não há outra fila,
contador ou worker: profile_admissions aponta a tentativa corrente com FK
composta que impede apontar para outra criança.

0044_chubby_tusk foi gerada pelo CLI oficial. Cria profile_admission_attempts e
profile_admission_changes e adiciona current_attempt_id nullable à tabela do job.
NULL continua restrito ao fluxo legado sem custódia/histórico. Nenhum backfill,
novo índice em tabela ativa ou alteração de migration publicada. O preparo
familiar insere tentativa e job na mesma transação dos demais documentos.

## Processamento

FamilyAdmissionService é uma iteração do worker atual. O ciclo alterna legado e
canônico, mantendo o limite de20 e reivindicando só um job antes de cada RPC.
Uma lease tem30s; a perda de resposta conserva os IDs, com retry limitado a60s.
Nenhuma HTTP ocorre sob lock do Auth.

1. Reivindicar o job com tentativa/versão e lease específicas. Conferir custódia,
   estado do perfil, gestão familiar, guarda atual e aferição educacional atual.
2. Reservar pelo comando durável. Fonte cheia/revisão ou identidade conflitante
   inicia compensação; transporte indisponível mantém retry.
3. Materializar pelo RPC canônico, usando o criador somente como snapshot. Seed
   indisponível mantém a mesma tentativa pendente.
4. Reconfirmar a MESMA reserva depois da materialização. Sua conferência pode
   vencer durante a RPC anterior; não criar outro allocationId para renová-la.
5. Na transação final, conferir job/tentativa/lease, guarda/custódia/idade atuais,
   correlação dos recibos e prazo de conferência. Rechecar o prazo depois dos
   UPDATEs. Se vencer, desfazer perfil ready, tentativa admitted e job completed.

Locks locais seguem conta do responsável da tentativa → família → perfil →
job/tentativa. Qualificação usa as cercas de política de responsabilidade,
assunto etário e política etária existentes. O qualificador de idade é o mesmo
usado pelos leitores e pode autorizar somente educação restrita quando a
política publicada realmente permitir. Declaração inconclusiva de guarda não
inicia reserva/materialização. A sessão original da criação é histórica; o
worker confere responsabilidade e gestão atuais, sem depender daquela sessão
continuar aberta. Comandos parentais exigem sua sessão atual e autenticação recente.

## Troca, cancelamento e retomada

O comando estrito informa requestId, perfil, tentativa/versão esperadas e ação.
Trocar fonte cria sucessora imutável. Se a anterior ainda está pendente, a nova
fica waiting_predecessor enquanto a anterior está cancelling. Só o recibo exato
de cancelamento terminal ativa a sucessora. Uma resposta perdida repete o mesmo
comando; outra troca concorrente recebe conflito. ACK antigo perde lease/versão
e não libera a criança, mesmo depois de outra tentativa concluir.

Compensação automática confirmada termina em needs_action e expõe motivo
canônico. Nova tentativa pode usar fonte corrigida ou a mesma fonte com prova
regularizada. Cancelamento solicitado encerra job/tentativa, preservando criança,
projetos e documentos. Em needs_action a reserva já foi cancelada: encerrar
localmente sem nova RPC. Nenhum cancelamento de pendência encerra outra alocação.

Mudanças são idempotentes em ledger próprio, com hash do comando completo.
Reenvio continua exigindo sessão, guarda e gestão familiar atuais. Replay de uma
troca reconhece a tentativa já admitted; o estado pending é exigido somente para
comando novo. Não ressuscitar perfil arquivado ou custódia que mudou.

## Evidências e ativação

SQL35 testes/151 asserções com repositório e serviço reais do Auth e transportes
simulados estritos; produtor Members foi qualificado separadamente em SQL real.
Não apresentar essa prova como E2E entre os dois serviços. Legacy SQL20/86 e
unit/transportes/migration26/50 passaram. Há disputa real por lease e bloqueio
real durante UPDATE final. Retirar a conferência pós-SQL reproduziu ready
indevido com janela de1s (RED0/1); restaurar desfez tudo (GREEN1/5). Reviews020:
doisP2 de replay/cancelamento demonstrados RED0/2 e corrigidos, confirmação
independente sem achado remanescente. Logs em
D:/sistema-zero-review-fase1-20261129-evidencias/family-admission-*.

Preflight01:23UTC de01/12/2026 foi somente leitura: nomes novos ausentes,
Auth staging8ad/prodd726. Members também ainda8ad na última confirmação. O
adapter canônico e o ramo familiar NÃO estão compostos nem expostos na borda.
Confirmar produtor implantado antes de ligar o consumidor. Integração de
LearningOwner e demais escritores/leitores, arquivo infantil/remoção adultaV2,
BFF/UX e E2E do conjunto continuam abertos. Reconciliação do journal Members em
produção permanece gate independente. Nenhuma nova oferta foi liberada e
nenhuma política real foi publicada automaticamente.

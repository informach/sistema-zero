---
status: resolved
file: packages/admin/src/app/admin/usuarios/adult-removal-dialog.tsx
line: 70
severity: medium
author: codex
provider_ref: adult-removal-admin-integrated
---

# Referências de caso e operação precisam sobreviver à recarga

caseId/operationId ficam somente em useState por abertura. Fechar desmonta o
diálogo. Confirmação com ACK perdido, fechar e reabrir gera novos IDs; a captura
nova é recusada porque já existe operação para o adulto, e a UI não consegue
acompanhar a anterior. Preservar referências/comando por operador e alvo e
recuperar caso/operação existentes. Não registrar motivo/PII em armazenamento
do navegador. Provar perda de ACK→reabrir→mesma operação, sem efeito duplicado.

Correção implementada pela coordenação: fonte por alvo com operação prioritária
ou drafts próprios paginados; UI recupera antes de nova análise, seleção explícita,
comando congelado, cancelamento reconhecido e invalidação de respostas antigas.
AuthSQL296/1572 +delta6/32, BFF8/60, collector5/15, Gateway3/130; TTL e motivo
redigido ajustados após revisão independente. Browser real no workflow GitHub
adicionado, com HTTP simulado. Continua pending até qualificação browser/tipos
do novo SHA; não é aceite da fase nem ativação do worker. Guia:
docs/implantacao/fase-1/recuperacao-remocao-admin.md.

Browser920/run46779668540, SQL46779668447 e tipos46779668535 passaram.
No fluxo integrado foi encontrada outra lacuna: alvo finalizado some da lista
de usuários. Implementada página privada por referência, sem depender da linha
do usuário; reload/fechar/reabrir consultam o servidor. Página e regressão Admin
15/82, review limpo; browser real ampliado ainda pendente, por isso não fechar
a issue com base apenas na primeira fixture.

Qualificação final deste achado: noSHAb6b74f233 o passo de browserAdmin do
run46782642109 passou com a página durável, recarga após finalização, reabertura
e isolamento. Capturas1280/320 inspecionadas sem transbordo; animação da captura
neutralizada apenas no harness. Tipos46782642029 passaram nas quatro lanes e
SQL46782642170 passou nos sete serviços. A falha posterior do workflow de
interfaces é no gabarito da fixturePinta e segue separada, sem aceitá-la como verde.
047001 resolvida;046002/003, A8 e qualificação da fase continuam abertas.


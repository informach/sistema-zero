# Execução financeira não reciclável — revisão045/001

O prazo de uma reserva não comprova ausência de cobrança. O Payments agora
reivindica a execução no ledger durável antes de processar uma criação de
pagamento ou assinatura. O CAS confere consumidor, chave, hash, dono, fase,
estado e lease ainda válida. Uma request antiga não inicia o trabalho de outra.

A migration oficial `0032_wild_vulcan` acrescenta somente `execution_phase` e
seu CHECK ao ledger existente. Nova reserva é `unstarted`; claim a torna
`started`. Registro anterior com NULL é historicamente desconhecido, nunca
classificado como não executado. Apenas IN_FLIGHT explicitamente não iniciado
pode ser reciclado ou limpo por expiração. Execução iniciada e recibo COMPLETED
permanecem; a identidade financeira não é reutilizada após o TTL.

Release permanece cercado pelo dono e só é usado nos ramos que demonstram que
não houve efeito externo nem persistência financeira. Uma leitura histórica
falha antes do claim não cria execução incerta artificial. Agregado histórico
já existente, sem recibo original comprovável, impede nova criação; não se
reconstrói um requestHash para aprovar o replay. A reconciliação usa fatos
canônicos e não nova chamada de criação ao provedor.

## Provas e alcance

RED da aplicação:6 testes passaram e2 falharam, reproduzindo recriação após TTL
e perda de recibo após cleanup. GREEN:56 testes /162 asserções em idempotência,
pagamento e assinatura; regressão adicional30/87 em crédito de troca,
concorrência e worker. SQL final9/38 com o ledger real, incluindo serviço real
que chama provedor de teste, cria e perde o ACK. Tanto pagamento quanto
assinatura permanecem com uma única criação após expiração e limpeza.

Os testes SQL também conferem dono antigo, reserva não iniciada, recibo
concluído e legado NULL. Provedor e repositórios de agregados são dublês
explicitamente identificados nessa prova; nenhuma cobrança real foi executada.
Revisão independente do delta não encontrou residual. Migrations aplicadas duas
vezes no banco próprio. Tipos/CI e implantação do novo delta são provas remotas.

## Reconciliação e promoção

Resultado desconhecido não expira para permitir nova compra. Consultar a
identidade da operação e os registros canônicos de pagamento/assinatura; se o
provedor recebeu a chamada mas a resposta não foi persistida, obter evidência
na fonte e registrar a resolução. Nunca apagar a chave para tentar cobrar de
novo. Os avisos operacionais e o fluxo do pedido precisam conservar essa
incerteza; as demais issues045 continuam abertas para integrar esse comportamento.

Antes da promoção a produção, é obrigatório interromper novas criações na borda,
drenar criadores e encerrar workers de limpeza do binário anterior, aplicar o
avanço e confirmar todos os novos binários antes de reabrir criações. O worker
antigo não entende a nova fase e não pode conviver apagando o ledger durante
o corte. Esse procedimento exige qualificação na implantação da fase; este
commit não executa manutenção ou alteração em produção. Staging permanece sem
ativação da nova oferta.

Este recorte corrige045/001. Não encerra expiração/recusa/snapshot/período inicial
do Funnel, operação completa de reconciliação, P1-05 ou implantação da fase1.

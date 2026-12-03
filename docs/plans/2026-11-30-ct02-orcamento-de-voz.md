# CT02 — orçamento do lote de voz

A revisão do PR305 identificou que 24 falas com quatro trabalhadores e prazo individual de 20 segundos exigem seis ondas e podem ultrapassar o proxy. A publicação canônica 46349972183 permanece na fonte 385ea6a9a; esta correção será uma nova onda somente do Admin, sem interromper a passagem Members/Auth.

A contraprova 46350888897 executou o serviço real contra provedor HTTP local, sem chamadas pagas: quatro casos anteriores passaram, e o lote máximo exigiu seis ondas quando a expectativa era três. Os sete testes do roteiro/botão também passaram. O limite antigo de 24 foi mantido nessa fonte 2d0e28465 para comprovar o problema.

A correção reduz MAX_TEXTOS_POR_PEDIDO, compartilhado pela rota, botão e script de mídia, para 12. Mantém quatro chamadas simultâneas, o prazo individual de 20 s, o cache, as vozes existentes e a retomada. O botão continua dividindo uma aula de qualquer tamanho em lotes; não há uma segunda implementação nem redução do tamanho do curso. São até 60 s de síntese por lote, com margem para armazenamento, sem transformar isso em medição de latência externa.

A candidata corrigida ainda precisa de qualificação dirigida, tipos, CI completo, plano e promoção canônica somente do Admin. Nenhuma chamada ao ElevenLabs real foi realizada.

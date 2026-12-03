# Snapshot do avatar próprio — P1-02

Estado: plano Root para implementação completa antes do corte. Não há liberação
de deploy nem alteração do avatar atual. A foto da conta do responsável é uma
finalidade separada do snapshot do personagem da criança.

## Problema e resultado

Hoje o BFF escolhe o prefixo pela apresentação visual do app, grava no R2 antes
da autorização factual do Members e limpa todo o prefixo do UUID. Isso pode
criar órfãos após recusa e mistura a conta adulta exibida na Kids com um perfil
infantil. A substituição deve autorizar antes de qualquer PUT e selecionar
kind/id/A/geração exclusivamente pelo CurrentActor publicado. Avatar e quarto
continuam nativos, sem compra ou licença de ferramenta.

## Protocolo único

1. Preservar o endpoint de upload e o retorno público de URL. A sessão estrita,
   same-origin e vínculo da captura ao SID/perfil originais continuam obrigatórios.
   Sessão parental não vira persona infantil; suporte não pode emitir snapshot.
2. Decodificar e otimizar pelo `optimizeImage('avatar')` existente: WebP512×512,
   qualidade82 e limites de entrada vigentes. Medir os bytes/hash no servidor.
   Essa preparação não grava em armazenamento externo. Revalidar o JWT original.
3. Admitir a operação no Members, por fronteira privada do BFF que o proxy genérico
   não alcança. Reutilizar o transporte/contexto privado das criações; não confiar
   num ator ou prova recebidos do navegador. CurrentActor novo e prazo original2s
   até o INSERT, sem criar SID, matrícula ou grant.
4. Na mesma TX: lifecycle, geração e proveniência do domínio persona; nonce/hash
   imutáveis, revisão atual do head e objeto exato. A reserva não altera a foto.
   Replay devolve o aceite original; outro corpo com mesmo nonce conflita.
5. Chave nova inclui namespace factual, geração e operação, dentro dos prefixos
   confiáveis existentes. Nunca derivar namespace do app, do catálogo, de B/C ou
   somente do UUID. A chave é imutável e exclusiva daquele aceite.
6. O aceite de bytes tem duração fixa de600s, independente da autorização2s.
   O BFF confere eco/hash/tupla e faz PUT condicional com checksum dos bytes medidos.
   Uma tentativa não pode sobrescrever o objeto aceito. Falha/ACK perdido preserva
   a admissão e é consultada antes de refazer efeitos.
7. Confirmar com sessão e autoridade atuais, original aceite e prova medida pelo
   BFF. Conferir bytes/hash/formato/chave/geração e URL exata no prefixo configurado.
   Não aceitar apenas URL pública ou HEAD/tamanho como comprovação de conteúdo.
8. Na TX final: revalidar proveniência e janela, travar head/objeto na ordem global,
   exigir attempts=0 e sem lease/remoção, CAS pela revisão admitida e atualizar o
   campo de foto do motor atual, head e ACK atomicamente. Outro salvamento vencedor
   não é sobrescrito por uma resposta atrasada.
9. ACK já confirmado é histórico idempotente; não repromove foto antiga. Retorno
   tardio consulta recibo, nunca apaga o objeto que pode ter sido confirmado.

## Persistência e aposentadoria

Propor duas tabelas isoladas para revisão: intenções/objetos de snapshot e heads.
Ambas têm FK4 para a geração exata. O head só pode referir intenção confirmada do
mesmo sujeito/geração, com versão positiva. Request/ticket/ACK e hashes são fechados;
nenhum documento, imagem, SID, token ou corpo de arquivo fica na fila.

A intenção contém o inventário e a aposentadoria do único objeto; não criar um
segundo worker. O worker existente recebe nova finalidade tipada para o bucket
correto, chave/hash/geração e recibo exatos. Seguir a mesma ordem de locks da
promoção. Claim incrementa attempts; falha/lease liberada nunca o zera. Não remover
objeto ainda apontado pelo head nem permitir promoção após DELETE incerto.

Só aposentar o head anterior quando sua proveniência nativa estiver demonstrada.
URLs antigas sem inventário permanecem em revisão explícita até classificação e
recuperação; não listar/apagar um prefixo por UUID. A drenagem dos produtores antigos
inclui PUT/DELETE em voo e aceites ainda válidos. Incerteza externa mantém trabalho
durável/reconciliação, sem recibo de exclusão fictício ou órfão silencioso.

## Integração e aceite

Substituir o setter público de URL pelo protocolo privado no mesmo corte do BFF;
o navegador continua usando o endpoint visual de snapshot. Operação repetida usa o
mesmo nonce; conflito explica que outra atualização venceu e oferece nova captura.
Não introduzir conceitos técnicos na tela. Preservar a identidade visual Kids e
renderização atual da foto, inclusive no tablet.

Provas: adulto regular na Kids continua adulto; criança e adulto com UUID igual
não compartilham prefixo/head/limpeza; A removido e B atual; suporte/parental/Study
revogado/Auth indisponível recusam antes de PUT; falha de upload, ACK perdido,
corpo trocado, duas confirmações, duas capturas concorrentes, limite dentro do
INSERT, claim/fail nas duas ordens, ausência de DELETE por prefixo e preservação
dos bytes antigos não classificados. SQL GUID e Auth/Members/BFF reais, R2 double
declarado até prova no bucket de staging. Nenhum dado de cliente real é usado.

Não ligar schema principal ou gerar migration antes de revisar as duas tabelas e
reservar ordinal. O ledger de proveniência por domínio em implementação é uma
dependência real; uma âncora222 isolada não conclui essa classificação.

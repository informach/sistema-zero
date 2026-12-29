# Limpeza de objetos canônicos por intenção qualificada

Unidade Root da P1-02 U2. As novas filas canônicas precisam de consumo, exclusão
externa e confirmação durável próprios; UUIDs não escolhem implicitamente entre
filas antigas/nativas. O worker antigo continua recebendo somente suas capacidades.

1. Contrato Core portátil e estrito: sujeito explícito, ferramenta, ID da fila,
   chave exata no namespace canônico, SHA da chave/intenção, data original de
   elegibilidade e lease com tentativa. Não há SID/JWT nem conta de responsável.
   Negar prefixos, outro sujeito/ferramenta, namespace antigo e campos adicionais.
2. Centralizar a derivação do endereço canônico e o algoritmo de elegibilidade:
   mesma origem qualificada e todas as referências vivas relevantes, mesma trava
   de quota/sujeito e GRACE dos PUT/GET. A existência de um nome no R2 não prova
   autoria. A recuperação histórica copia/verifica antes de assumir o nome novo.
3. Claim canônico privado separado seleciona somente filas canônicas conhecidas;
   processo legado não recebe essas intenções. Não apaga por prefixo, audience,
   criador A ou lista ambígua de usuários. Conteúdo infantil continua independente
   da remoção da aprendizagem adulta A.
4. Recibo mínimo novo (ordinal221 reservado, após220 da outra frente), gerado
   oficialmente. Confirmação compara fila/ferramenta/sujeito/chave/hash e lease;
   retirar fila e gravar recibo é uma TX. Repetição da mesma intenção reconhece o
   recibo; outro namespace/chave/intent é conflito. Fila não some antes do ACK.
5. Worker atual valida o contrato e os hashes, exclui somente a chave exata e só
   confirma após resposta válida do R2. Falha mantém retry com motivo fechado,
   sem query/dado privado. Nenhum job canônico finaliza exclusão de conta.
6. Fonte congelada/ativação e cleanup geral entram no protocolo aceito, sem GUC,
   bypass de guarda, timestamp renovado ou escrita no store antigo congelado.
7. Provar colisão de IDs entre filas, dois namespaces de mesmoUUID, objeto vivo,
   lease antigo/resposta perdida, rollback de confirmação, R2 indisponível e
   papel da remoção A. Usar bancos/objetos sintéticos e testes dirigidos; tipos,
   SQL, navegador e gates remotos no corte coeso. Não ativar DI canônica antes
   dos produtores/leitores/selagem/recuperação/filas e aceites correspondentes.

Não é mudança de catálogo, preço, fonte comercial, oficina ou autorização de
produção. Inventário/política da remoção contam o recibo mínimo e os objetos
pendentes; um arquivo sem destinação não recebe qualificação de limpeza.

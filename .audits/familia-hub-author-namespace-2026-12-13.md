# Fonte do apelido conserva o namespace qualificado

`AdultAuthorNames` escolhia a fonte adulta por ausência de kidsContext e
igualdade userId/accountId, mesmo com a identidade física já qualificada.
Uma coincidência de UUID poderia consultar o apelido da conta no lugar do perfil.
O contexto atual agora decide primeiro e exige sua janela original; o caminho
legado sem contexto conserva seu contrato, sem conceder nova autoridade.

A fixture privada sintética usa o capturador real e permite escolher o autorizador
para representar P e D com UUID igual, preservando criador histórico distinto.
O controle falhou antes ao classificar P como conta; agora comprova também que
nenhuma fonte adulta é consultada nesse caso. Conta adulta continua usando o
apelido atual e janela vencida é recusada. Não é prova Auth/SQL ou login de staging.

Verificação focal:14casos/63asserções, incluindo HTTP de publicação/comentário,
apelido moderado, fonte indisponível e ausência de reexposição de nome privado.
Isso corrige a escolha de fonte; não habilita nem encerra o transporte/produtores
Own do Hub, que continuam parte da integração F08 com flag desligado.

# F63 — janela física do armazenamento e entrega depois do commit

O helper compartilhado de armazenamento usava somente o relógio civil. Com esse
relógio parado, uma dependência podia consumir mais que os dois segundos originais
e ainda permitir leitura ou escrita. O retorno da transação também não conferia
novamente a janela depois do COMMIT.

RED no código71b14ee8eb: execução48850014719, job150212614109, PostgreSQL16 real:
112 aprovados, três falhas,562 asserções. As três novas provas esperam2100ms com
relógio civil parado (leitura e escrita) ou avançam esse relógio no COMMIT real
observado pelo debug oficial do driver. As falhas confirmam entrega/gravação tardia.

A correção reutiliza createAuthorityWindow, com relógio monotônico e civil, sem
renovar a janela entre as instruções. O orçamento SQL usa seu tempo restante e
as duas operações conferem novamente depois de a transação terminar. A escrita
que expira dentro do callback é revertida; expiração durante COMMIT impede entregar
sucesso, mas não afirma desfazer uma transação já confirmada pelo PostgreSQL.

Verificação focal anterior:55 casos,208 asserções, sem falhas. GREEN SQL posterior
obrigatório; esta mudança continua privada e não conclui maioridade/governança.

## Ajuste da prova ampla de continuidade

A execução SQL48848112648, job150205951023, encontrou três casos P1-03 que exigiam
SQL e auditoria completos no último milissegundo civil da licença. F59 limita a
operação também pelo tempo físico restante: recusar entrega depois desse prazo é
o comportamento correto. Não foi alterada essa proteção.

As bordas end-1ms/end continuam exatas, agora verificadas pela função real de
cobertura sobre evidências reais lidas do banco, incluindo recibos de continuidade.
As decisões completas continuam exigindo permitido antes e negado no fim; o caso
permitido começa um minuto antes, mantendo o limite operacional original de2s.
Não há tolerância de expiração, relógio de produção falso ou seam para os testes.
O GREEN da bateria ampla ainda precisa confirmar essa composição.

GREEN específico d20a945879/48853019381:todos os13 jobs passaram. Members:
115 testes SQL/563 asserções, incluindo as três recusas novas, e81 focais/320.
Grupo1 amplo48853017254/150223277040:1014 aprovados, zero falhas,7273 asserções.
Grupo0:854 aprovados, uma falha em native-own-gamification por esperar timeout1s
exato depois do tempo físico consumido (997ms). Sua prova agora exige um tempo
positivo e não crescente após cada chamada (limites1000ms,1500ms,omitido),
mantendo1000ms como teto inicial. Nova prova ampla ainda necessária.

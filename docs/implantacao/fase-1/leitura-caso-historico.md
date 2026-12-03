# Leitura do caso para revisão administrativa

A P1-02 permanece em implementação. O leitor do caso e seu serviço estão
preparados sem DI ou rota pública. São uma consulta administrativa privada para
revisar o histórico antes da classificação, sem usar uma sessão de estudo ou
transformar a existência de um perfil em prova de propriedade.

O comando seleciona coorte, conversa e sujeito originais, os hashes esperados,
limite1..100 e cursor opcional. O serviço captura ator e comando antes de consultar
o Auth. A resposta deve corresponder à conta/SID próprios e ao sujeito selecionado,
com finalidade manage, papel administrativo e janela atual. O SQL recebe essa
evidência depois da rede e reconfere o vínculo com o item capturado.

Uma consulta em snapshot somente de leitura compara o hash completo da fonte.
Se ela foi excluída, responde `missing`; se mudou, responde `changed`. Esses
estados não devolvem mensagens, cabeçalho privado ou fatos de identidade. O
operador deve recapturar e revisar a fonte atual antes de classificá-la.

Quando a fonte corresponde à captura, o caso apresenta os metadados históricos,
mensagens com autoria e contexto originais, contagens e os fatos mínimos Auth
separados em conta, perfil e pedido de criação. Não consulta nomes/e-mails no
diretório ou devolve a prova/SID do operador. Texto, contexto e nomes históricos
são conteúdo privado necessário à revisão, não devem ser registrados em logs ou
renderizados como HTML confiável. A UI deverá tratar também JSON e links como
conteúdo não confiável.

A paginação segue a cronologia `(created_at,id)` em ordem crescente. O cursor
preserva os seis dígitos de microssegundos do SQL e precisa corresponder a uma
mensagem da própria conversa e fonte. `done` indica somente o fim da página; a
consulta não afirma que o operador examinou o histórico inteiro. Cada página
revalida a captura, e uma mudança na fonte impede continuar sob o hash anterior.

O caso mostra a revisão atual da cabeça global, seu motivo e o recibo verificado,
mesmo que ela pertença a outra coorte. Não altera esse ponteiro e não exige que
a identidade histórica ainda exista hoje para mostrar uma decisão já registrada.
Os fatos atuais e a decisão histórica permanecem distintos. O revisor continua
responsável por manter conflitos sem comprovação em `needs_review`.

A leitura não cria perfil, decisão ou mensagem, não marca recados como lidos e
não concede licença. O prazo vale até a projeção e a resposta final; o timeout
SQL respeita a mesma janela. O importador deverá reconferir fonte e classificação
sob freeze/drain, pois uma consulta anterior não bloqueia edições futuras.

Verificação: cinco cenários SQL novos/27 asserções; regressão186/887. Serviço
novo2/6; regressão dos dois serviços e gateway11/52. Cobertura inclui precisão
de microssegundos, paginação, cursores inválidos, fonte alterada/excluída, hashes,
head entre coortes, ausência de efeitos, prazo e timeout real. Revisão independente
sem novos achados. Sem DDL ou aplicação
operacional. Integração, UI, backup, importador, consumidores, V2 e corte conjunto
permanecem obrigatórios antes do fechamento da P1-02.

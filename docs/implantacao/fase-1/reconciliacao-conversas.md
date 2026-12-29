# Conferência atual da importação de conversas

A P1-02 continua em implementação. A conferência está preparada como operação
privada, sem DI, rota, execução sobre dados reais ou ativação de consumidores.

O serviço recebe somente coorte, hash esperado e versão frozen esperada. A conta
e a sessão próprias do administrador consultam o Auth antes do SQL. O reader
exige finalidade manage, papel admin/superadmin, ausência de cerca do operador e
prazo vigente até devolver a resposta. O corpo não aceita prova administrativa.

Um único snapshot repeatable-read readonly cobre captura, controle da fonte,
revisões, backup, recibo e destino. Nenhuma linha é bloqueada ou modificada.
Os helpers compartilhados de validação de recibos usam a opção snapshot nesta
leitura; escritores continuam usando locked por padrão, com FOR UPDATE no backup.
Esta diferença é explícita: diagnóstico não oferece proteção transacional a um
corte posterior. A ativação deverá reconferir sob os locks daquela operação.

Por conversa, são conferidos:

- Existência e hash integral SQL da fonte comparados com a captura imutável.
- Cabeça global da revisão, aprovação, conversa/sujeito/hash e correspondência
  com a revisão usada pelo importador; pendências continuam visíveis.
- Integridade do recibo completo, comando, digests, referências e backup usando
  o mesmo verificador dos ACKs. Corrupção não gera relatório de sucesso.
- Backup ainda retido, versão frozen e identidade canônica infantil existente,
  com origem preservada e sem marca terminal. Conta adulta usa sua própria cerca.
  Cerca do criador ou de conta UUIDigual não exclui uma criança independente.
- Contagens atuais de mensagens e leitores individuais, hash registrado no
  recibo, hash do destino atual e hash da transformação esperada da fonte.

O hash esperado é produzido por uma consulta SQL própria sobre a fonte antiga.
Ela recompõe os campos nativos, IDs, autoria nullable, datas com microssegundos,
sequências por data/ID e cortes temporais originais, incluindo empates e NULL.
Não usa o conteúdo copiado para calcular o esperado. Assim, alterar o destino e
recalcular seu baseline não esconde uma cópia incorreta. Conversas vazias mantêm
arrays vazios; não são fabricados leitores a partir da data compartilhada staff.

O relatório contém referências, hashes, contagens, códigos de pendência e data.
Não devolve nomes, textos, SID, contexto privado ou payload de backup. Não marca
recados lidos, materializa perfil, altera revisão, corrige destino, concede
licença ou gera XP. Repetir a conferência nunca restaura uma conversa removida.

Uma captura tem no máximo200 itens e cobre o intervalo `(after,upperBound]`.
Referências novas dentro desse intervalo são apresentadas como uncapturedIds,
limitadas a201 e acompanhadas de uncapturedTruncated. hasMore informa se existe
cauda depois do limite. Na captura vazia, a cauda atual também é conferida.

cohortMatches exige modo frozen na versão esperada, ausência de referências
extras no intervalo e nenhum item com pendência. wholeSourceMatches exige ainda
início NULL e ausência de cauda: uma página íntegra não representa todo o acervo.
Mesmo um relatório integralmente correspondente traz activationAllowed=false.
Ele é um diagnóstico datado; não é recibo durável, autorização de acesso ou token
de ativação. Uma mudança posterior pode invalidar a situação observada.

O corte continua dependendo de manifesto completo e reconciliação atômica,
confirmação do produtor Auth implantado, fatos atuais na finalidade adequada,
consumidores/efeitos/licenças/remoção V2 integrados e retirada do escritor antigo.
O relatório não substitui essas condições nem o gate produtivo de journal P1-20.

Verificação:17 casos SQL novos/46 asserções; arquivo completo240pass/0fail/1106
asserções. Serviço2/9; regressão dos serviços históricos mais journal16/62 em7
arquivos. Há provas de baseline incorreto recalculado, perda de mensagens,
remoção terminal, backup expirado/purgado, fonte alterada/ausente, revisão
pendente, extras/cauda/truncamento, µs/NULL, snapshot concorrente, timeout real e
separação adulto/criança. Revisão independente sem novo achado; sem DDL.

O importador cbb437bc8 passou SQL remoto46642417440 e SSH46642417213. Tipos
46642417060 tinham aprendizagem/identidade/financeiro aprovados, interfaces ainda
em execução na consulta. O CI global d56046633020250 seguia ativo. A qualificação
remota deste novo commit será conferida separadamente, sem presumir rollout.

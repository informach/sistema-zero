# Caixa de recados da equipe do Sistema Zero

A P1-02 continua aberta. Esta unidade prepara a consulta canônica da caixa e a
gestão individual do estado da conversa, sem DI, rotas ou corte operacional.

O serviço consulta o Auth com a conta e a sessão próprias do profissional, na
finalidade read. O produtor verifica uma sessão regular atual e um papel global
TEAM_ROLE do Sistema Zero. A resposta precisa corresponder ao mesmo ator, SID e
finalidade; uma negativa ou falha não é convertida em caixa vazia. Esse contrato
não representa autoridade de escola, instituição, turma ou aprendiz. Não poderá
ser reutilizado como permissão de atendimento institucional nas fases futuras.

O reader abre um snapshot repeatable-read readonly, limita cada instrução ao
prazo restante e recusa operador cercado. Não modifica leituras ou dados. A
janela vale até a devolução do resultado. O escopo consultado é o pessoal,
profile; execuções e oficinas não entram nessa caixa por coincidência de UUID.

A consulta oferece vitrine Kids/adulto, sujeito opcional com kind/UUID explícitos,
estado de atendimento, tipo de contexto, curso e somente não lidos. O filtro por
sujeito não usa OR com conta de criador, pagador ou guardião. Perfis infantis
precisam de classificação canônica ativa e origem correspondente; contas
adultas precisam estar sem cerca própria. Retirar o login do criador ou de uma
conta UUIDigual não esconde a conversa de uma criança independente.

O resultado conserva título e contexto da conversa, curso atual quando existir,
última mensagem com preview de até140 caracteres, papel, quantidade de mensagens
e não lido deste profissional. Cada não lido depende de uma mensagem student
posterior à sequência individual de leitura da equipe. Ler a lista não marca
essa mensagem lida. A leitura de outro profissional é independente, e o
watermark infantil não é alterado. O timestamp compartilhado antigo da equipe
não substitui as leituras individuais.

Broadcasts sem resposta de aluno ficam fora da caixa de atendimento, preservando
o comportamento existente. Quando há resposta, a conversa passa a ser exibida.
O título atual do curso é consultado sem reclassificar o sujeito; apagar ou mudar
o público do curso não apaga a referência histórica da conversa.

A página tem limite1..100. Cursor usa lastMessageAt em UTC com seis casas e UUID,
ordenados de forma decrescente. Contadores total e unreadCount correspondem aos
mesmos filtros antes do cursor, não apenas à página exibida. Conteúdo de preview
continua UGC: a integração visual deverá usar o renderer seguro existente.

Durante a preparação, histórico antigo sem importação correspondente bloqueia
a caixa inteira. Não se apresenta um resultado parcial como se não houvesse
recados. Essa cerca de migração será retirada somente no corte qualificado,
junto da retirada dos consumidores antigos e do tratamento V2 do histórico.

A alteração individual de workflow usa a finalidade manage e o target por
sujeito/vitrine/escopo já qualificado. O comando informa sequência da última
mensagem e estado observados, além do novo estado. A conversa é travada antes
da comparação. Uma mensagem nova ou mudança de estado concorrente causa conflito
e exige atualização da tela; não se encerra atendimento sobre uma resposta nova.

O UPDATE não cria mensagens ou recibos de postagem nem altera watermarks, ordem,
datas ou autoria. Ele não é um nonce de mensagem: repetição com estado observado
obsoleto produz conflito, sem fingir um ACK durável. A aplicação deverá atualizar
a conversa e apresentar o estado vigente. O prazo é reconferido depois do SQL;
se vencer durante o UPDATE, a transação inteira é desfeita.

Permanecem necessários: marcação em lote com corte de leitura correto, broadcasts
e efeitos duráveis, coordenação das rotas/telas, fontes de licença reais, remoção
V2, manifesto/reconciliação do corte e ensaio integrado. Esta unidade não libera
venda, não integra instituições e não encerra a P1-02 ou o achado021001.

Verificação:10 casos SQL/34 asserções desta caixa/workflow, arquivo completo
251pass/0fail/1146asserções em54.40s. Serviço2/8, regressão dos serviços históricos,
journal e alvo descartável21/79 em9arquivos. Revisão independente sem defeito
funcional concreto. Sem alterações de schema ou migrações.

A primeira regressão encontrou uma corrida na reabertura do banco de upgrade:
249pass/1fail. O driver encerra o socket local sem confirmar a ausência no
pg_stat_activity. O helper de teste agora observa a condição real em conexão
separada antes das três reaberturas, com limite2s; não mata clientes, não altera
a guarda de reutilização nem repete a migração silenciosamente. Uma prova real
mantém outra conexão ativa, confirma a recusa e só libera após desconexão. A
reprodução isolada100vezes não repetiu o timing original; a falha completa foi
preservada. Review030 resolvido, delta revisto e regressão completa final verde.

O importador cbb437bc8 passou tipos46642417060, SQL46642417440 e SSH46642417213.
A reconciliação1bf525380 passou SQL46644568188 e SSH46644568260; tipos46644568222
ainda aguardavam interfaces na consulta. Globais/rollout e o novo commit serão
conferidos no GitHub, sem presumir produtor Auth READY ou aprovação comercial.

# Importação transacional do histórico revisado

A P1-02 permanece em implementação. O importador está preparado sem DI, rota ou
aplicação operacional. Nenhuma conversa real foi classificada, pausada, copiada
ou importada por este fluxo. A reconciliação da coorte, remoção V2, integração
dos demais consumidores e corte conjunto continuam obrigatórios.

Cada comando seleciona coorte, conversa, sujeito original, revisão e backup,
hashes esperados, versão frozen e justificativa. O serviço consulta o Auth real
com a conta/SID próprios do administrador antes de abrir SQL, captura o comando
e mantém a janela até a resposta. Prova, papel e fatos não vêm do navegador.

Nova importação exige a cabeça global atual classified e a identidade escolhida
correspondente às fontes Auth atuais. O qualificador é compartilhado com backup:
mesma origem/data e intenção infantil nullable, sem condicionar adulto ao perfil
coexistente. Uma mudança requer nova revisão. Criança canônica deve existir e
estar ativa; o helper de bloqueio da identidade foi extraído sem alterar a
materialização anterior, e o caminho de cópia usa somente a variante que recusa
criar ou ressuscitar perfil. Não há troca de criador por guardião ou pagador.

Sob contas ordenadas, nonce, perfil/quota quando aplicáveis, trava da fonte
frozen, conversa histórica, item e backup, o fluxo confere revisão, contagens,
hash e validade da cópia. O backup pode referenciar outra revisão do mesmo
conteúdo; a importação sempre exige a cabeça atual. A versão frozen deve ser a
mesma da cópia, e a fonte permanece travada até o commit.

A importação usa INSERT SELECT para preservar IDs e timestamptz sem levar
conteúdo privado à Date JavaScript. Mensagens recebem sequence por created_at/id;
empates conservam a ordem determinística do UUID. Papel, autor inclusive NULL,
nome, texto, spoken, helpContext e data são copiados. O request importado é NULL:
seu ID não pode ser adotado como recibo de um comando novo do aluno ou da equipe.

studentReadSequence é o maior sequence cujo horário está até o watermark antigo,
com epoch como default. A mesma conversão vale para cada leitor staff original.
Empates de tempo ficam do mesmo lado do corte, como no modelo anterior. Não são
inventados leitores a partir de teacherLastReadAt: esse campo é conservado como
snapshot, enquanto cada leitura individual continua independente. Conversa
vazia é preservada sem criar mensagens. Timestamps não finitos ou mensagens
anteriores ao epoch exigem revisão para não inventar semântica de leitura.

O destino conserva contexto, vitrine, escopo pessoal revisado, broadcastId sem
dependência da FK antiga, workflow, campos denormalizados e datas. A origem
canônica vem da revisão qualificada; account_id NULL no legado permanece NULL
na fonte e no backup. Não é preenchido retroativamente. O processo não concede
licença, publica conteúdo ou gera XP, conquistas e efeitos de aprendizagem.

Um destino anterior sem recibo, colisão de contexto ou ID de mensagem exige
reconciliação explícita. Nada é adotado ou sobrescrito para fazer a operação
passar. Fonte, thread canônica, mensagens, leituras e recibo são conferidos na
mesma transação; falhas desfazem todos os efeitos novos. Backup e perfil
preexistentes ficam intactos. Expiração do backup é reconferida inclusive depois
do INSERT do recibo, e a autoridade vale até o último efeito.

A migration oficial `0196_wet_machine_man` cria somente o ledger de importação,
suas constraints e referências. Não tem FK para a conversa canônica que a V2
poderá eliminar. O resultado guarda o hash do destino e um resultHash versionado
da projeção imutável completa. O hash do destino também usa uma projeção
versionada dos campos migrados, sem incluir colunas futuras não relacionadas.

Nonce exige mesmo comando completo e operador. Nova sessão repete o recibo
histórico mesmo após novas mensagens, remoção canônica ou purga do payload do
backup, sem restaurar dados. O ACK confere o resultHash; não compara o destino
atual com o snapshot antigo. A reconciliação do estado atual é uma operação
distinta, obrigatória antes da ativação. Nenhum texto, nome ou SID aparece no
recibo devolvido. Hash de integridade não é assinatura contra administrador SQL.

Verificação:223 testes SQL/1.060 asserções, foco de importação16/77; serviço2/10
e regressão de cinco serviços mais journal14/53. Há provas de IDs/µs, autores NULL,
watermarks/empates/leitores diferentes, namespaces iguais por UUID, conversa
vazia, nonce concorrente, backup expirado, rollback durante mensagens e recibo,
destino/contexto/ID ocupados e ausência de restauração após remoção. Review029:
um achado reproduzido RED0/1 e corrigido; confirmação independente final.
Snapshot195→196: uma tabela nova, nenhuma alteração existente ou outra estrutura.

O backup anterior11e281054 passou tipos46637154869, SQL46637154803 e diagnóstico
SSH46637154833 no GitHub. O CI global ativo d560c24ac ainda não confirma o produtor
histórico implantado; o novo SHA continua sujeito às verificações remotas. Gate
de produção do journal Members e backup externo permanecem em P1-20.

# Backup privado para a migração de conversas

A P1-02 permanece em implementação. O backup, o serviço e a retenção estão
preparados sem DI, rota ou cron. Nenhuma cópia operacional ou pausa real foi
executada. Importador, reconciliação, remoção V2 e corte conjunto continuam
obrigatórios. A instalação mantém a fonte antiga em legacy.

Este backup é uma cópia de migração no próprio PostgreSQL, para conferir e
reverter uma importação antes da ativação. Não protege contra a perda do banco
inteiro; backup externo e ensaio de recuperação permanecem no gateP1-20. A
captura durável anterior guardava apenas referências/hash. A nova tabela guarda
o conteúdo privado integral, com retenção explícita e eliminação do payload.

O comando seleciona coorte, conversa, sujeito original e revisão aprovada,
hashes esperados, versão frozen, justificativa e retenção de1..30 dias de24horas.
Não há prazo padrão ou renovação implícita. Essa janela operacional é escolhida
na revisão administrativa; não representa uma alegação de obrigação legal.

O serviço captura o ator próprio e o comando antes da rede. Consulta a fonte
Auth real, correlaciona conta/SID/seleção e mantém a prova atual até a resposta.
O navegador não fornece operador, papel, versão ou fatos de identidade. A nova
cópia confere a identidade explicitamente escolhida na classificação: mesma
origem e data de criação, com estado atual ativo. Para criança, exige identidade
canônica existente e ativa, sem criar perfil ou trocar criador por guardião.
A cerca do login do criador não exclui a criança; a cerca do operador bloqueia.

A intenção infantil nullable precisa corresponder ao objeto revisado, incluindo
presença, requestId, origem e data. Se ela mudar ou desaparecer, uma nova revisão
explícita é necessária. O ensaio prova que o operador pode revisar a nova fonte
e prosseguir depois, sem impedir a continuidade da criança. Fatos da criança
coexistente com o mesmo UUID não condicionam o backup da conta adulta.

Contas são travadas em ordem, seguidas do nonce e da identidade canônica quando
aplicável. Sob a trava compartilhada da fonte frozen, a operação serializa a
conversa na mesma chave da classificação, trava o item e confirma a cabeça
global atual. Um INSERT SELECT copia conversa, mensagens e leituras staff para
JSONB e confere o SHA256 SQL no mesmo snapshot. Datas privadas não passam pela
Date JavaScript. A tabela mantém referência à revisão histórica; uma decisão
nova não reescreve o conteúdo do backup.

A migration oficial `0195_silky_toro` cria somente a tabela de backups, suas
constraints/FKs e um índice de expiração da própria tabela. Hash, contagens e
IDs do payload são conferidos no banco; fatos mínimos Auth têm hash canônico
reconferido na leitura. O recibo devolve somente referências, hash, contagens,
datas e disponibilidade, sem mensagens, nomes ou SID. O payload e a justificativa
não devem entrar em logs ou interfaces públicas.

O UUID da operação exige mesmo comando inteiro e operador. Repetição com nova
sessão preserva a data de expiração original e pode devolver o recibo depois
de mudar a identidade atual. Não cria outra imagem nem renova retenção. Payload,
comando ou referências divergentes recusam a repetição, sem reparar pela fonte.
A disponibilidade é calculada com relógio fresco depois das consultas e locks.
O futuro importador também terá de reconferir validade antes do commit.

O worker privado trabalha em lotes de1..200 com relógio do servidor e SKIP LOCKED.
Ao expirar, apaga somente o payload, registra purgedAt/retention e conserva o
recibo. Cópias travadas por conferência/importação são puladas. Backup vencido ou
purgado é recusado para importar. Repetir uma operação purgada não recria seu
conteúdo. Uma eventual nova cópia exige nova operação, revisão vigente e perfil
ativo; encerramento canônico impede recriá-la.

O modelo também distingue eliminação antecipada por erasure, com referência à
operação V2 real. Não existe método público para aceitar um UUID arbitrário de
exclusão. A V2 ainda deverá eliminar cópias por conversa e namespace classificados,
sem apagar dados de adulto/criança por coincidência de userId. Essa integração,
assim como a política de retenção e o cron, precede qualquer uso operacional.

Não restaurar snapshot sobre mensagens canônicas novas. Antes da ativação,
rollback só pode desfazer efeitos daquela importação que continuem íntegros;
depois, exige reconciliação reversa explícita. A fonte antiga será retirada
fisicamente após conferir o conjunto e substituir seus leitores e escritores.

Verificação:207 testes SQL/983 asserções; foco do backup12/45. Unidade do serviço
2/11; regressão de quatro serviços e journal12/43. Review028 registrou três achados
resolvidos: intenção desaparecida, relógio anterior à espera e dependência
indevida do adulto na intenção infantil. Os dois primeiros tiveram RED0/2 e o
terceiro RED0/1, seguidos de GREEN12/45; revisão independente confirmou o delta.
Snapshot194→195 adiciona somente uma tabela, sem mudar tabelas existentes ou
outras estruturas. Tipos/globais/SQL remotos do novo SHA ficam sujeitos ao GitHub.

O bloco anterior d560c24ac passou tipos46633020179 e SQL46633020123 no GitHub.
Isso não aprova o fechamento da P1-02, a implantação do produtor histórico Auth
ou o gate de reconciliação do journal produtivo Members.

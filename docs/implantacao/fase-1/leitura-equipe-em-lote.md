# Leitura de recados da equipe em lote

A marcação em lote está preparada dentro da P1-02, sem DI, rotas ou execução
operacional. Usa uma sessão própria da equipe global do Sistema Zero, conferida
no Auth na finalidade read. Não utiliza identidade infantil, StudySID fabricado,
origem histórica ou uma permissão de instituição como autoridade da equipe.

O comando seleciona a vitrine e de1a50 conversas, sem IDs duplicados. Cada item
identifica o sujeito por kind/UUID, a conversa e throughSequence: o corte que o
profissional efetivamente observou. A origem não é recebida no comando; é lida
do armazenamento canônico e reconferida com o ciclo de vida vigente.

Uma única transação processa todo o lote. Primeiro lê as referências, depois
trava todas as contas reais em ordem, os perfis/quota em ordem e as conversas em
ordem. A origem de cada perfil precisa ser consistente em todas as conversas
selecionadas; um mesmo perfil é qualificado uma vez sob sua trava. Existência,
namespace, vitrine, escopo profile e origem são reconferidos após as travas.
Nenhum perfil é criado ou ressuscitado.

O profissional e as contas adultas selecionadas precisam estar sem cerca.
Crianças precisam de perfil canônico ativo e origem correspondente. Cercar o
criador ou uma conta UUIDigual não exclui uma criança independente. A cerca de
migração histórica é a mesma usada pela caixa, extraída sem mudar sua semântica.
Ela continua obrigatória nesta preparação, até o corte conjunto qualificado.

O corte precisa existir na própria conversa e não pode ultrapassar sua última
mensagem. Zero representa a conversa sem mensagem observada. O upsert atualiza
somente a leitura individual do staff real, usando GREATEST para nunca reduzir
uma leitura mais recente. read_at vem do timestamp SQL da mensagem exata, ou da
criação da conversa no corte0; microssegundos não passam pela Date JavaScript.

Uma mensagem nova depois da observação continua não lida. O lote não muda
mensagens, autores, workflow, ordem ou leitura do aluno, nem a leitura de outro
profissional. Qualquer destino inválido, sequência inexistente, perfil terminal
ou expiração durante uma gravação desfaz todos os watermarks do lote.

O resultado contém apenas IDs, sequência final e changed, em ordem de UUID.
Repetir o pedido é seguro: um watermark igual ou maior permanece igual e retorna
changed=false. Não é recibo durável de postagem ou autorização de uso; não há
efeitos externos, concessão de licença ou XP. Uma nova linha no corte0 é uma
mudança de estado, sem inventar uma mensagem ou uma leitura de mensagem.

Na integração futura, a ação deve transportar cortes observados da caixa,
renovar a autorização a cada lote e mostrar progresso real. Falha de um lote
não pode ser apresentada como conclusão geral. Novos recados após o corte
permanecem na lista de não lidos. O limite protege a duração da transação;
não limita a quantidade de recados, famílias ou alunos da plataforma.

Permanecem necessários broadcasts/efeitos duráveis e consumidores restantes,
remoção V2, licença real, coordenação das rotas/telas, manifesto/reconciliação
do corte e ensaio integrado. Nenhuma ativação é autorizada por esta unidade.

Verificação:11 casos SQL/34 asserções da leitura em lote, arquivo completo
262pass/0fail/1180asserções em52.73s. Serviço2/11; regressão dos serviços de
conversas, journal e alvo descartável23/90 em10arquivos. Foram provados o lote
de50, concorrência com ordem inversa, watermark superior, timestamp SQL exato,
UUIDigual em namespaces distintos, vazio, rollback integral por destino inválido
e expiração durante INSERT. Revisão independente sem novo achado; sem DDL.

A caixa anterior a8f87e314 passou SQL46647169759 e SSH46647169812. Tipos
46647169773 tinham aprendizagem/financeiro/identidade aprovados, interfaces
ainda em execução na consulta. A reconciliação1bf525380 passou tipos46644568222.
Globais/rollout e o novo commit continuam sujeitos à verificação remota; não
se presume implantação do produtor Auth ou liberação comercial.

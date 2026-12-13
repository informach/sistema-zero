# Permissões entre responsáveis: fechar o desvio da concordância

O PATCH recebido da staging alterava as permissões do companheiro imediatamente,
inclusive retirando organizar atividades e gerir autorizações. Não exigia a
participação dele e só admitia o principal como proponente. A permanência do
vínculo não elimina o efeito da retirada de gestão. Isso contraria a gestão
equivalente da proposta e contorna a concordância definida nesta revisão.

O comando agora cria um pedido pendente no mesmo registro de governança. A
alteração depende da resposta do afetado em sessão regular própria recente.
Ambos os papéis podem propor se tiverem manage_consents vigente. Recusa,
retirada, prazo, CAS, travas e provas seguem o mecanismo existente. O escritor
unilateral e suas portas foram removidos, sem manter caminho alternativo.

A confirmação reconfere as versões e provas dos dois, aplica a lista de forma
atômica e usa o predicado nominal completo para provar o novo escopo do afetado.
Se a prova original não permitir a lista, toda a transação volta. A versão
avança uma vez, o replay confirma o resultado atual e não reaplica escolhas
antigas. Retirar organizar atividades revoga somente os acessos emitidos por
essa pessoa. O acompanhamento continua ativo na mudança de permissões.

O BFF correlaciona tipo, pedido, perfil, pessoas e lista. A interface mostra a
proposta e a espera, distingue a confirmação de permissões da saída e recarrega
o documento após aprovação para reler as permissões atuais.

Migração oficial: geração49057620517, fonte1abb63ad0cdd37deb8e45fabc0bf2a982754e003.
Os três arquivos foram copiados após verificação dos hashes, prefixo do journal,
snapshot anterior e delta exclusivo de auth.guardian_changes. SQL0064SHA256:
8e27ef0c586738a0499a49d24d55f2df0839698c92a2b501d9468753a274571e.
A FK da política e todas as migrações anteriores permanecem preservadas.

Qualificação do commitb0f888a21b em49057849986: PostgreSQL16 e18 e interface
concluídos com sucesso. Os casos novos provam os dois papéis, estado intacto
enquanto pendente, recusa, proibição de confirmar pela outra pessoa, replay sem
segunda alteração e rollback de ampliação além da prova original. O navegador
com transporte controlado prova aprovação de permissões sem acionar saída;
não é prova de sessão autenticada em staging. Contratos locais:10casos/38asserts
e BFF15casos/97asserts. O resultado global dos tipos ainda estava em andamento
na captura deste registro. Nenhuma migração privada foi aplicada ao ambiente.

O QA49057849986 posteriormente concluiu todos os20jobs com sucesso. A revisão
seguinte encontrou que o convite normal começava só com read_progress, embora
a proposta determine a mesma gestão por padrão. O novo padrão replica apenas
as permissões já autorizadas de quem convida, inclusive companheiro; continua
possível escolher menos e continua obrigatório o aceite nominal. Não amplia
guardas anteriores. O controle DOM falhou antes e passou depois; o navegador
remoto passa a exigir os quatro controles marcados e a mesma lista no comando.

Ampliação que não caiba na prova original agora retorna o conflito nominal
GUARDIAN_SCOPE_REVIEW_REQUIRED, preservado e sanitizado pelo BFF. A mensagem
explica a necessidade de nova confirmação protegida e a ausência de alteração,
sem transformar a concordância numa ampliação de prova ou num convite fictício.
Esta fatia posterior ainda precisa de nova qualificação remota antes do deploy.

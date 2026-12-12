# F52: uma leitura de recados para os dois menus

ResourceTiming do projeto próprio em staging b4998a4700 mostrou duas consultas simultâneas
a /api/members/teacher-threads/unread-count a cada ciclo. Sidebar e barra móvel montavam
RecadosBell com seu próprio useTeacherUnread, mesmo quando uma estava escondida por CSS.
A reprodução local com os dois componentes esperou1 consulta e recebeu2.

KidsTeacherUnreadProvider centraliza uma única leitura para o documento/perfil e alimenta
ambas as apresentações. O layout usa perfil+SID Kids como chave; mudar de perfil remonta
a fonte. O sinal de sessão alterada oculta o contador e encerra o polling dessa instância.
Não há cache global entre pessoas. O contador do Família já tinha uma única fonte na sua
moldura e conserva esse caminho. As permissões/leitura privadas continuam no BFF/Members.

Provas locais:69 casos/253 asserções em3 arquivos, incluindo consulta única, refresh único,
fim da sessão e resposta atrasada de A após mudar para B. Biome e diff ainda são conferidos
no commit. O navegador oficial foi ampliado para verificar os dois selos e contar um GET
na montagem e outro no refresh explícito; aguarda qualificação remota e posterior staging.
A economia demonstrada é de consultas duplicadas por ciclo; não comprova redução de p95
nem explica sozinha as diferenças de abertura do Estúdio.

A medição anterior em b499 conservou primeira abertura2731/2224ms (controles/execução) e
reaberturas122/277,225/275,121/161ms, com13 itens e rAF~17ms. O indicador de salvamento
foi observado depois dos autosaves naturais. Recibo local staging-editor-after-b499.json;
nenhuma edição de conteúdo ou de outro projeto. Comparação de latência segue aberta.

# Integração com a staging recebida durante a revisão

A revisão privada em8396e4f0d9 incorpora a staging7ef1fc1c1b, incluindo o
redesenho Realizador. A seleção principal do histórico continua desligada.

O DELETE antigo de responsável continua recusando a retirada unilateral e
orientando o fluxo de concordância. O método de revogação unilateral não volta
ao serviço nem ao repositório. A edição de permissões recebida na integração
continua em revisão; sua presença não qualifica a governança completa.

As migrações privadas anteriores não foram implantadas. Auth0061–0068 e
Members0331 colidiram com os incrementos novos da staging. A integração conserva
exatamente o diretório de migrações publicado e os schemas finais combinados.
O workflow `familia-integration-generation.yml` gera oficialmente o delta na
nuvem, com Bun1.3.11 e sem credenciais dos ambientes. Seus artefatos ainda devem
ser aplicados antes de qualificar SQL ou implantar esta candidata.

Os links conservam o transporte documental da revisão; a navegação, a busca de
ajuda, a aba de autorizações e os avisos do redesenho são incorporados. O tema
integrado também deve vir do gerador oficial. Os17arquivos com conflitos de
fonte passaram no parser/lint; isso não substitui tipos, SQL, UI ou CI completo.

A imagem imutável8396e4f0d9 passou em49047884175. A matriz nativa completa
49050037616 foi iniciada, sem capturas diagnósticas e sem relaxar critérios.
Essa prova ainda não qualifica a interface integrada nem representa deploy.

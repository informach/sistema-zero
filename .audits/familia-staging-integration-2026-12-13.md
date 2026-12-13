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

O gerador49050206133 passou e seus sete arquivos foram aplicados com verificação
SHA256 byte a byte. Os journals preservam todas as entradas publicadas, acrescentam
somente um incremento posterior e encadeiam os snapshots aos IDs públicos.
Auth0062 contém64instruções DDL e Members0332 contém12; não há DML ou placeholders.
O snapshot Auth conserva todas as tabelas da candidata privada anteriormente
qualificada; a única diferença dessas tabelas é `consent_policies.change_summary`,
recebida da staging. O SQL Members tem o mesmo SHA256 do incremento privado
anterior. O tema também veio do gerador; nenhuma migration foi aplicada ao ambiente.

A validação de origem do SDK no modo isolado agora reutiliza a mesma autoridade
de publicação: job real da imagem, tentativa concluída, origem e ancestralidade.
A verificação adicional dos bytes testados na imagem permanece. O caso novo
falhou antes e passou depois; três testes de publicação e três de autoridade
passaram. Os13testes Node de origem, binding e diagnóstico também passaram.

A QA49050596575 reprovou o incremento Auth consolidado em PostgreSQL16/18:
o gerador colocou a FK ampliada de consentimento antes da nova unicidade que
ela referencia. Nenhum banco de ambiente recebeu esse incremento. O candidato
descarta somente esse delta privado não implantado e regenera oficialmente em
duas fases: fundação sem a FK, depois a FK sobre a unicidade existente. O schema
final é restaurado byte a byte entre as duas gerações; não se edita SQL gerado.
As novas provas SQL ainda são necessárias. A validação sintática desse gerador
foi local; sua execução permanece exclusivamente na nuvem.

Corrigidas também as duas referências que os tipos integrados revelaram:
`GuardReceipt` no PATCH do BFF e o caminho do cartão de consentimento na interface.
As execuções completas conhecidas inválidas foram interrompidas quando ainda
ativas. O agregador Firefox anterior recebeu `cancelled`; não foi identificado
defeito de navegador por esse resultado.

A geração em duas fases49051413113 passou. Seus cinco arquivos foram copiados
sem alteração e conferidos por SHA256: Auth0062 cria a fundação e a unicidade,
Auth0063 acrescenta somente a FK dependente. Os dois snapshots encadeiam os IDs
corretos; o journal conserva integralmente o prefixo público0061. Todas as
tabelas do snapshot privado anterior foram preservadas; a coluna pública nova
de resumo das políticas também permanece. A mesma falha ainda precisa ser
retestada em PostgreSQL real. Nenhuma migration foi aplicada à staging.

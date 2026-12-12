# Emissão nativa e agrupamento da política financeira

O CI completo de `946d3b023d`, job `150468732192`, encontrou cinco falhas
na continuidade de tentativas, licenças antigas e alocação familiar encerrada.
A condição financeira compartilhada era uma expressão composta sem parênteses;
`NOT` negava apenas a primeira comparação. Isso descartava fontes que deviam
ser independentes do corte da nova base.

Uma consulta literal somente leitura no PostgreSQL de staging, às 04:03:38 UTC,
reproduziu a causa isoladamente: a negação sem agrupamento devolvia falso para
licença antiga, família de política anterior e perfil individual. A expressão
agrupada devolveu verdadeiro nesses três casos e falso para a nova base.
Os predicados compartilhados agora são expressões atômicas parentetizadas.
As cinco provas passaram a integrar a bateria SQL focada; a nova execução
ainda precisa confirmar o comportamento completo.

A emissão reconfere a origem V1 antes de filtrar o candidato, conservando o
erro explícito quando a versão da matrícula não pode ser comprovada. O cálculo
da continuidade foi movido para o domínio e é compartilhado pela preparação,
leitura e emissão. Sob a trava, o emissor compara a identidade do recibo e as
concessões normalizadas com o cálculo nativo; a revogação de segurança mantém
a precedência. O teste adicional exige rejeitar uma concessão alterada para
iniciar trabalho novo, sem escrever recibo, e aceitar o pedido nativo original.

A fixture da origem V1 usa agora esse cálculo real em vez de montar uma
concessão com política fictícia. Também fixa o relógio na data que está sendo
avaliada. O compilador remoto apontou um acesso possivelmente indefinido ao
primeiro recibo de outra fixture; ele foi substituído por uma guarda explícita.
Não se retirou nenhuma asserção de prazo, versão ou revogação.

Verificação local leve: 31 testes/89 asserções dos contratos de continuidade
e início original passaram. Biome e diff passaram. SQL e tipos finais ainda
devem executar sobre a base pública integrada.

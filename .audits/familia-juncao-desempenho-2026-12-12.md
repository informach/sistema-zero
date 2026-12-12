# Listagem de junções: custo e equivalência

O recorte F17 ainda está aberto. Medições abaixo usam PostgreSQL descartável no CI,
dez históricos escolares assumidos, guarda nominal real e o serviço/SQL de produção.
Não medem tráfego de usuários, Cloudflare, Railway ou o navegador.

## Referência

- Árvore 60ca135a7d; QA48975422384, PostgreSQL18, job150635650418.
- 3 aquecimentos e 10 amostras: 53 consultas SQL por listagem em todas as amostras.
- Mediana203,93ms; p95219,09ms. Dez candidatos corretos em todas as leituras.
- Cinco fingerprints repetidos somaram44 das53 consultas; o mais repetido apareceu11 vezes
  por leitura. As consultas individuais de guarda são parte desse custo.
- Log: `PROFILE_MERGE_CANDIDATES_SQL_PROFILE`. O recibo operacional guarda o log bruto
  `merge-candidates-baseline-60ca135a7d-pg18.log`; parâmetros SQL não são registrados.

## Primeiro ajuste: guarda em um snapshot

Impacto4 × confiança5 ÷ esforço3 =6,67. Uma leitura SQL para os perfis da mesma conta,
sessão e permissão, limitada a50 entradas. O método individual usa o mesmo produtor,
com uma entrada; a listagem não recorre a um laço se a capacidade de lote estiver ausente.

O SQL conserva sessão, usuário, idade civil, delegação adulta, custódia, guarda,
ativação da autoridade e todos os prazos. Cada perfil recebe sua própria decisão,
versão e prazo; ausência permanece recusa. A projeção não troca o comprador histórico.

- Ordem: a resposta do lote segue os pedidos; a ordem dos candidatos permanece a do repositório.
- Desempate: nenhuma ordenação de candidatos ou escolha de bilhete/run foi alterada.
- Números aleatórios e cálculos de prêmios: não participam dessa leitura.
- Resultado: a prova SQL repete a projeção integral de referência em cada amostra.
- Regressão local: o teste reproduziu três autorizações individuais antes do ajuste;
  depois confere um lote, nenhuma leitura individual e rejeição de resposta incoerente.
- A prova PostgreSQL adicional compara lote com leituras individuais, inclui perfil ausente,
  exige uma consulta e recusa mistura de ator/permissão ou lote excessivo antes do SQL.

Resultado em fa341d7f30: QA48976288640 aprovou os19 grupos. PostgreSQL18/job150638405312
registrou43 consultas em cada uma das10 amostras, mediana125,05ms e p95139,63ms.
A projeção integral permaneceu igual; a prova de decisões em lote e uma consulta passou.
Os tempos são de executores de CI distintos; a redução de consultas é determinística,
mas essa amostra não estabelece uma garantia de latência em staging.

O N+1 de metadados,
estado da última junção, verificação adicional da origem e consulta de trabalho ao Members
ainda precisa ser eliminado e medido; este primeiro ajuste não encerra F17.

Próxima prova: capturar a consulta real da última junção e executar seu EXPLAIN sobre20mil
históricos sintéticos alheios. O schema atual tem índices parciais para junções vivas e não
tem índice completo do par ordenado por criação; o teste de crescimento exige que essa
consulta não varra a tabela inteira. Uma eventual correção exige migração gerada oficialmente.

O RED em b8bae87f80/QA48977442740 foi factual: PostgreSQL18/job150642144140 mostrou
`Limit → Sort → Seq Scan(profile_merge_runs)` no EXPLAIN da consulta capturada do serviço.
Os outros22 casos do arquivo passaram; o único erro foi a exigência de não varrer a tabela.
O log operacional é `merge-history-red-b8bae87f80-pg18.log`.

A correção de crescimento adiciona o índice completo não único
`(source_profile_id, target_profile_id, created_at DESC NULLS FIRST)`, correspondente à ordem
já usada pela consulta. A migração0069 foi gerada pelo comando oficial; nenhuma consulta,
escolha de candidato, desempate ou mutação de histórico mudou. O teste agora exige também
ausência de Sort. Snapshot e journal foram conferidos: somente esse índice entrou no schema,
com os ids de encadeamento esperados. SHA256 do SQL:
`2c325cb5589d8859f70610954e1cd6360c629182e843e58931279e0b0324b07f`.

Leitura de staging às13:15UTC, source65d760e07c: zero junções, zero junções vivas/falhas,
49.152bytes na relação e índice ainda ausente. Recibo read-only:
`staging-merge-history-size-20261212.json`. O índice não foi aplicado por esta revisão.
A prova PostgreSQL após a correção e os testes da árvore integrada ainda aguardam o CI.

## Fluxo operacional do índice

QA48978904338 e o CI completo48978916556 em d0c295d379 recusaram corretamente a geração
0069 transacional: a política do Auth exige índices online em tabelas existentes. Nenhuma
dessas alterações privadas foi implantada. A inspeção read-only de staging às13:35UTC
confirmou hash aplicado zero e índice ausente.

A geração normal foi retirada da cadeia ativa, com SQL, snapshot e journal originais
arquivados em `docs/implantacao/fase-1/evidencias/p1-02/auth-0069-normal-index-original`.
O manifesto registra d0c295d379 e os três hashes; o migrador recusa bancos que tenham aplicado
essa geração, sem reescrever seu journal. O comando oficial de geração voltou a informar
que não há mudanças de schema a migrar.

O índice passa ao registro operacional de `scripts/migration-operations.ts`, executado pelo
migrador oficial após o Drizzle, fora da transação e sob a mesma trava de implantação.
`CREATE INDEX CONCURRENTLY` conserva a ordem exata. A validação confere método, tabela,
unicidade, quantidade de atributos, colunas, tipos, opclasses padrão, collation, opções de
ordenação, ausência de expressão/predicado e flags de prontidão. Definição alheia bloqueia
o deploy; só uma definição própria exata interrompida pode ser reconstruída.

Os três índices operacionais compartilham o mesmo procedimento de conferência/reparo;
as regras específicas dos índices antigos permanecem iguais. As provas PostgreSQL novas
exercitam o migrador real, repetição sem alterar journal, definições alheias e interrupção
da própria operação sob um escritor ativo. O teste de crescimento usa o fixture do migrador
oficial e continua exigindo o plano real sem Seq Scan ou Sort.

Verificação local: cinco testes de segurança/arquivo e13 de investigações passaram.
O SQL operacional e os tipos ainda aguardam nova execução no CI. O CI d0 continua sendo
uma referência com falhas, não uma qualificação final da integração.

Resultado do índice online em457ace45a6: QA48981746386 aprovou os19 grupos. Na prova
PostgreSQL18 o plano capturado foi Limit→Index Scan(profile_merge_runs_pair_history_idx),
sem Sort/Seq Scan, sobre20mil históricos alheios. A listagem ainda fez43 consultas;
mediana82,37ms e p9587,27ms nessa máquina de CI. Continua sem ser medição de staging.

## Próximo ajuste isolado: última junção por lote limitado
Impacto4 × confiança5 ÷ esforço3 =6,67. O perfil capturado confirma dez leituras de última
junção por listagem de dez pares. O índice resolveu a busca com crescimento, mas não as
idas individuais ao banco. A alteração em preparação usa VALUES dos pares já autorizados
(limite estrutural30), com LEFT JOIN LATERAL, uma busca indexada ORDER BY created_at DESC
LIMIT1 por par dentro da mesma instrução. Não varre/rankeia históricos globais.

- A ordem dos candidatos continua o laço original em memória, com correlação por índice.
- A escolha da última linha e seu desempate permanecem a mesma ordem SQL, sem novo critério.
- As guardas extras da origem são preservadas e antecedem a consulta de metadados.
- Sem linha continua null; done continua omitido; id de outro iniciador continua oculto.
- Leituras antes podiam observar snapshots separados; o lote observa um snapshot da instrução.
- A fixture mede novamente3 aquecimentos/10 amostras e compara a projeção integral em cada uma.
- A prova agora inclui históricos antigos/novos, iniciador próprio/terceiro e pares sem histórico,
  exigindo uma única ida SQL para esses históricos. A prova real de crescimento continua ativa.
- A implementação está local, ainda sem commit nem qualificação PostgreSQL. Não declarar ganho.
Metadados institucionais, guarda extra da origem e hasWork ainda têm N+1 e ficam pendentes.
O teste unitário do serviço permanece verde em18casos/60asserções; a verificação SQL e os
novos custos só serão conhecidos no executor de CI. A mudança de desempenho será um commit
separado do conserto de tipos da fixture de titularidade, preservando atribuição do resultado.

Resultado7e14a85d14/QA48988574572: cadeia PostgreSQL16 e18 passaram. No18/job150677642819,
as dez amostras fizeram34consultas cada (antes43, originalmente53); mediana74,95ms,
p9577,96ms. Todos os23 casos do repositório passaram, incluindo último histórico próprio,
id de terceiro oculto, ausência de histórico, guarda e uma leitura SQL em lote.
O EXPLAIN real sobre20mil históricos preservou Nested Loop→Result→Limit→Index Scan no índice
do par, sem Sort/Seq Scan. Log bruto: qa-7e14a85d14-chain18.log no diretório operacional externo.
Tempos de executores diferentes continuam sem estabelecer ganho de latência em staging;
a redução determinística de consultas e o comportamento factual foram conferidos.
Ainda não encerra F17: restam metadados, guarda adicional e consulta de trabalho por perfil.

## Metadados institucionais por lote (em qualificação)
Próxima alavanca isolada: as dez leituras repetidas do nome da escola aparecem entre os dois
fingerprints mais frequentes da amostra de34consultas. Impacto4×confiança5/esforço3=6,67.
Uma leitura limitada aos vínculos visíveis substitui essas idas. O helper individual usa o
mesmo produtor de lote com uma entrada, removendo o SQL duplicado.

O lote deduplica instituição/matrícula (máximo30), conserva o bilhete mais novo pela mesma
ordem e só consulta o crachá se não houver bilhete. A CASE verifica presença da linha,
sem criar um fallback diferente. Campos de nome são NOTNULL no schema atual; ausência de
ambas as fontes continua null. Não há modificação do schema, de guardas ou das fontes de estudo.
Históricos done e arquivos sem trabalho permanecem filtrados antes da leitura dos nomes.
Ordem da resposta, ocultação do run de outro adulto e desempates anteriores são preservados.

A prova real adiciona duas matrículas com nomes diferentes: bilhete prevalece sobre crachá,
remoção do bilhete permite o crachá e remoção das duas fontes conserva null, sem misturar a
outra matrícula. A medição permanece3 aquecimentos/10amostras e projeção integral igual;
exige uma ida SQL para os nomes, além da única leitura dos históricos. Resultados pendentes.

Resultado cce13de9a5/QA48990559937: todos19grupos passaram. PostgreSQL16 e18 aprovaram a
precedência real de nomes e o isolamento das matrículas. No18/job150683870977:25consultas em
cada uma das10amostras; p5080,31ms/p9597,83ms.24casos do repositório passaram e o plano de
histórico com20mil linhas manteve o índice, sem Sort/Seq Scan. Log qa-cce13de9a5-chain18.log.
A contagem caiu34→25; esta amostra entre máquinas não comprova redução de latência, e o p95
observado não foi menor que na amostra anterior. F17 segue aberto para perfilamento e restantes
verificações da origem/hasWork, janela original e validação de desempenho no ambiente.

## Janela da listagem: correção de integridade separada do desempenho
A listagem descartava validUntil após montar o conjunto de perfis permitidos. O restante do
SQL/consulta de trabalho podia terminar depois do prazo e ainda devolver o resultado.
RED em três relógios controlados confirmou resolução indevida após prazo civil, tempo físico
com UTC parado e recuo do relógio. A operação agora conserva createAuthorityWindow original,
limitada a2s desde o começo e estreitada pelos prazos factuais das decisões permitidas.
Confere antes/depois do produtor e da consulta de trabalho, e novamente antes da resposta.
Expiração/recuo é terminal; nenhuma consulta seguinte nem retorno ao relógio anterior revive
essa operação. Não se cria um novo prazo nem se reautoriza implicitamente para terminar a lista.
Contrato inválido da fonte vira indisponibilidade, sem transformar isso em erro do usuário.

23testes78asserções passaram: casos de prazo, fonte lenta, trabalho lento, não reviver e
regressões do coordenador, sem espera real. As consultas SQL/filtragem não foram alteradas;
ainda resta levar a disciplina de budget a consultas longas e agrupar a guarda adicional.
Os custos da listagem e a execução PostgreSQL desta árvore ainda aguardam o próximo CI.

QA48993624766 de9cf concluiu19grupos com sucesso, incluindo PostgreSQL16/18 e tipos.

## Agrupamento da guarda adicional da origem (em qualificação)
A amostra de25consultas ainda repetia dez leituras nominais da origem. Impacto4 × confiança5 /
esforço3 =6,67. readGuardianAuthorities substitui essas idas por um lote limitado a50perfis;
readGuardianAuthority individual delega ao mesmo SQL. O lote filtra ator, prova/cadeia,
permissão, ciclo ativo, idade/delegação e admissão conforme o parâmetro original.
Somente origens tomadas e organizadas dos pares já autorizados são consultadas, deduplicadas.
O fallback de origem legada continua exigindo o proprietário histórico. A ordem dos pares,
históricos/desempate, dados de matrícula e projeção de saída não mudam; não há RNG/floats.
A comparação integral com o golden continua em três aquecimentos/dez amostras e agora exige
uma leitura adicional de guarda, além de uma de histórico e uma de metadados.

O prazo de cada prova nominal do lote é carregado até a resposta, usando a MESMA janela física
criada no serviço. Chamadas diretas também recebem sua janela de2s. SQL e chamadas externas
são cercados antes/depois, sem RPC dentro de transação. Cancelamento/orçamento de SQL longo
ainda precisa de qualificação própria; o cercamento da resposta não é cancelamento do banco.
Novas provas reais comparam lote/individual, isolamento do ator, ausência/revogação, exigência
opcional de admissão, prazo da cadeia e expiração durante a leitura dos nomes. A execução local
leve permanece23casos/78asserções verdes; tipos, SQL e medição desse agrupamento aguardam CI.

Qualificação e732848594/job150701366096 (PostgreSQL18):26casos aprovados, zero falhas.
Dez amostras preservaram o golden integral e tiveram16consultas cada, p5036,91ms/p9544,54ms.
O prazo durante metadados e o lote nominal/admissão/revogação passaram; a cadeia do Auth
também passou. Log qa-e732848594-chain18.log. No primeiro CI, a instrumentação contava também
a leitura de consenso; passou a identificar especificamente o lote por perfil. Os tipos de
duas consultas foram corrigidos capturando o accountUserId já não nulo antes dos callbacks.
Não houve cast, supressão ou afrouxamento da prova. A execução geral dessa árvore ainda continua;
a comparação de latência entre hosts não substitui a medição em staging. F17 segue aberto.

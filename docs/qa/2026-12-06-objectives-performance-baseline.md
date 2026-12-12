# Conferência de objetivos — baseline remota de 06/12

Ensaio [47662553654](https://github.com/informach/sistema-zero/actions/runs/47662553654),
fonte `a78b66f56a742807f9fec6e0624370dd8a9ca312`. Todos os jobs passaram. Nenhuma operação
de teste ou build deste ensaio foi executada na máquina da Helena.

## Condições e alcance

Projeto oficial sintético do Jardim Secreto 3D, cinco objetivos. GitHub Ubuntu, container sem rede,
quatro CPUs e limite de 3 GiB. Cada execução recebe um container novo; cada objetivo recebe
contexto novo, com dois processos Chromium isolados. Capturas desligadas e densidade de pixels
0,15, preservando a geometria CSS, os relógios e os passos de navegação do jogo.

A preparação do projeto ocorre antes da medição. O tempo inclui executar o container e o
executor; não inclui fila do Worker, aquisição remota do sandbox, compilação no serviço,
transporte da resposta nem atualização da página. Não é uma medida da espera total do aluno.

Baseline controlada: executor `d9f73b3ce879d4edf67722fd5d3f8dfcfe0dfb5d`, com as camadas e os
contratos atuais. O perfil foi gerado e conferido pelo procedimento oficial. Os dois rótulos
resultaram na **mesma imagem** `sha256:c73849c3f93d5fa9e97064ac399b4aefd206b1191f7b7ecaecfbe9bf0400ac80`.
Portanto, o ensaio estabelece repetibilidade e custo atual; **não demonstra ganho de desempenho**
nem compara duas versões diferentes implantadas.

## Resultados

Percentis pelo posto superior da amostra, sem interpolação.

| Série do projeto correto | Amostras | Mediana | P95 | Menor / maior | Pico de memória |
|---|---:|---:|---:|---:|---:|
| Referência controlada | 4 | 30,869 s | 32,163 s | 30,684 / 32,163 s | 510,1 MiB |
| Série principal | 20 | 30,773 s | 31,094 s | 30,394 / 31,690 s | 523,2 MiB |

Todas as amostras do projeto correto e da renomeação cumpriram os cinco objetivos. Cada cenário
de controle executou três pares de referência/candidata, alternando a ordem:

| Controle | Resultado exigido e observado em todas as execuções |
|---|---|
| Memória renomeada de forma coerente | Cinco objetivos cumpridos |
| Sem guardar a memória | Reação com regador e reação uma única vez não cumpridas |
| Sem decisão de possuir o regador | Reação indevida sem regador detectada |
| Sem movimento | Movimento e percursos dependentes dele não cumpridos |

Falhas técnicas de execução não foram aceitas como controles negativos corretos. O harness
exigiu observações completas, sem erros de página/execução, antes de comparar cada veredicto.

## Pendências

- O alvo de primeira verificação 3D em até 15 segundos permanece não atingido.
- Ampliar as medições por fase já feitas no diagnóstico para a matriz frio/quente e a espera total do aluno.
- Otimizar a fase dominante e repetir a matriz preservando os resultados e o isolamento.
- Qualificar novamente a imagem que incorporará os contratos semânticos; esta fonte é anterior
  ao novo núcleo de identificadores e análise. Não promover um perfil antigo com código novo.
- Os arquivos de amostras estão preservados nos artefatos do workflow e, privadamente, em
  `D:/sz-python-staging-20261206/performance-*`. Nenhum projeto de aluno foi usado.

## Diagnóstico por etapas

Rodada [47666662941](https://github.com/informach/sistema-zero/actions/runs/47666662941),
fonte `5fb47ac9d312c72508cfd3a36b0eaf34b6c2e315`, **modo diagnóstico: um par por cenário**.
O nome antigo do job ainda mostra o tamanho da matriz completa; a execução usa explicitamente
uma amostra. Isso não equivale à série de vinte amostras nem demonstra melhora estatística.

A imagem passou por tipos do runtime, validações da imagem e testes 3D clássico/Pro, incluindo
retorno incorreto, erro de página e rede bloqueada. No par correto, a referência levou 34,523 s
e a candidata instrumentada 29,600 s, com os cinco resultados corretos. A rodada terminou aprovada:
renomeação coerente e os controles sem memória, sem decisão e sem movimento mantiveram os
resultados esperados. Cada cenário executou um par, não vinte amostras.

Na candidata correta, os tempos por objetivo foram:

| Objetivo | Prontidão | Ações, incluindo seus checkpoints | Total do objetivo |
|---|---:|---:|---:|
| Andar | 3,168 s | 2,990 s | 6,896 s |
| Coletar | 3,147 s | 3,316 s | 7,192 s |
| Sem regador | 2,967 s | 5,826 s | 9,464 s |
| Com regador | 3,261 s | 9,343 s | 13,233 s |
| Uma vez | 3,159 s | 8,827 s | 12,611 s |

Os objetivos se sobrepõem em dois processos: não somar os totais como se fossem tempo de parede.
A espera dos modelos está incluída em prontidão; as leituras de checkpoints estão incluídas
nas ações. O início de cada navegador ficou abaixo de 0,101 s; carregar a página ficou entre
0,300 e 0,427 s. Nesta amostra, a maior parcela está nas ações reais repetidas e na prontidão de
cinco mundos novos. Isso orienta a investigação seguinte; ainda não é uma conclusão sobre todas
as aulas ou sobre os outros trechos da plataforma.

Os registros de tempo são optativos, feitos no host, e contêm somente etapa, índice e duração.
Não entram na página da criança, na resposta pedagógica ou na chave do cache. O instrumento
não troca relógios, passos, sorteios, quantidade de processos ou isolamento. O perfil e o contrato
Python que incorpora a validação comum de nomes foram gerados no GitHub, transportados sem
alteração e confrontados com o fingerprint local de 180 arquivos:
`193e4ae7ff1f58caca711490a3640c70522048c173fd9570106115afa126a02d`.


## Telemetria de produção — consulta de 06/12

Consultas somente de leitura no Sentry dos projetos `sistema-zero-community-kids` e
`sistema-zero-members` não retornaram spans: filtro `environment:production`, sete dias,
agregações por transação com contagem/mediana/P95; o confronto sem filtro de ambiente,
por trinta dias, também não trouxe amostras. A tentativa inicial de query em linguagem
natural com filtro misturado foi descartada: o serviço a interpretou literalmente.
Só as consultas corrigidas em sintaxe de busca sustentam este registro.

Isso não comprova que a plataforma está rápida, que não há uso ou que um curso está sem
problemas. A ausência é compatível com o código consultado: o Members configura
`tracesSampleRate: 0`, e o BFF compartilhado pelo Kids envia somente eventos de erro via
envelope. Portanto, os percentis de abertura de aula, Estúdio e livro não estão disponíveis
nessa fonte para comparar com o ensaio do executor. Nenhuma taxa de tracing ou configuração
remota foi alterada.

A consulta pode ser aberta nos painéis de
[Kids](https://informach-nucleo-de-aprendizag.sentry.io/explore/traces/?query=environment%3Aproduction&project=4511543589535744&statsPeriod=7d&table=span) e
[Members](https://informach-nucleo-de-aprendizag.sentry.io/explore/traces/?query=environment%3Aproduction&project=4511514626031616&statsPeriod=7d&table=span).

O gate de desempenho continua exigindo medidas por etapa na hospedagem/BFF, transporte,
preparação, executor e retorno, com amostragem limitada e sem fonte, respostas esperadas,
identificadores de crianças ou URLs resolvidas nas métricas. A métrica atual do gateway agrega
latência média por réplica; ela não substitui P95 por operação nem mede carregamento do livro
no navegador. Preservar as medidas controladas e o requisito de não executar cargas locais.


## Peso da biblioteca de conferência no navegador

Dois ensaios no GitHub, sem subir o produto nem executar código de aluno:
[47690764475](https://github.com/informach/sistema-zero/actions/runs/47690764475) e
[47691076870](https://github.com/informach/sistema-zero/actions/runs/47691076870).
Bun1.3.11, Node24.3.0, mesma instalação imutável; o harness exige que Core, lockfile e manifests
não tenham mudado. Cada comparação usa árvores de código distintas e rejeita bundles idênticos.
Alvo `browser`, ESM, minificado, sem splitting; compressão gzip nível9 e Brotli do mesmo Node.

| Versão | Bytes minificados | Bytes gzip | Bytes Brotli |
|---|---:|---:|---:|
| Referência antes deste lote,58af7ce9b5 |2.843.302 |683.554 |505.483 |
| Conceitos antes da redução,7cb3c9f4a1 |3.134.053 |741.563 |546.970 |
| Conceitos com travessia compartilhada,2295396085 |2.854.586 |686.721 |508.384 |

A referência gerou exatamente o mesmo SHA256 nos dois ensaios:
`54af9aefefdc0f26a1131d281d6842906791c1bda92fdb90109bdf2aa61adaad`.
A versão otimizada gerou
`ed2728b44ad1cd53e9621980730b8c6e387c301b3aeb96c001f6bc46c147231d`.
Os JSONs completos estão nos artefatos e, privadamente, em
`D:/sz-python-staging-20261206/objectives-bundle-before/` e `objectives-bundle-after/`.

O diagnóstico apontou um import novo da tabela de tipos do Babel: a biblioteca cresceu58.009
bytes gzip. `2295396085` remove esse import e compartilha a travessia de filhos do AST já usada
pelo leitor de conceitos, excluindo os mesmos metadados, posições e comentários. O acréscimo
sobre a referência caiu para3.167 bytes gzip (0,46%) e2.901 bytes Brotli (0,57%). A redução frente
à candidata anterior é54.842 bytes gzip. A travessia coleta contagens e vínculos para a análise estática; não executa o programa.
A redução de dependências não modifica passos, valores, sementes ou execução do jogo.

Prova de preservação: a suite existente de `codeIdeas` entrou na qualificação e a matriz
completa [47691076506](https://github.com/informach/sistema-zero/actions/runs/47691076506)
passou na fonte2295396085:794 testes funcionais,4 PostgreSQL,3 de inventário, tipos dos quatro
pacotes afetados, fronteiras de servidor e perfil do runtime. A aprovação funcional vem dessa
matriz, não da redução de tamanho.

Esta é a biblioteca completa exportada pelo verificador, não um bundle real de página Next
nem o tamanho total do Estúdio. O ensaio mede bytes de código e compressão; não mede tempo
de abertura, parse no dispositivo da criança, uso de CPU, fila de hospedagem ou o alvo de15s.
Portanto, ele evita uma regressão de peso neste componente, mas não declara resolvida a
lentidão da plataforma nem substitui a matriz remota do executor.


## Ampliação para papéis na fonte JavaScript

Ensaio [47702387479](https://github.com/informach/sistema-zero/actions/runs/47702387479),
fonte `9934bb4f2e`, mesmas dependências/Bun/Node/referência e contrato da tabela anterior.

| Versão | Bytes minificados | Bytes gzip | Bytes Brotli |
|---|---:|---:|---:|
| Referência58af7ce9b5 |2.843.302 |683.554 |505.483 |
| Papéis da fonte9934bb4f2e |2.863.524 |690.225 |511.166 |

Acréscimo de6.671 bytes gzip (0,98%) e5.683 Brotli (1,12%) sobre a referência.
SHA256 da candidata `f6659eb18939b9eefe387c21fe23f7b31d4c6c98b3b5880fd3f4385dc4ca836e`;
JSON privado em `D:/sz-python-staging-20261206/objectives-bundle-source-roles/` e no artefato.
Não é bundle de página/Estúdio inteiro, não mede carregamento/latência e não demonstra que
as verificações3D atendem15s. O workflow agora observa todos os módulos do verificador.

O lote também separa a inicialização confiável do leitor de variáveis do código do aluno.
Com isso, a instrumentação da guarda de loops não atravessa os laços internos desse leitor;
a guarda continua cobrindo o programa do aluno. Isso é uma alteração de organização/custo,
não uma alegação de ganho medido. O executor acrescenta captura inicial de globais de sonda,
com novo perfil gerado remotamente; imagem e medições precisam usar esse perfil exato.
Os tempos da baseline anterior não foram reaproveitados como prova desta nova versão.


## Regressão do observador após a separação do bootstrap

Matriz [47704047900](https://github.com/informach/sistema-zero/actions/runs/47704047900),
fonte `53c0e4e5ec`, aprovada:892 testes funcionais,4 PostgreSQL,3 inventário,
tipos Core/Studio/Members/Admin e gates de fronteira/perfil. O job nativo acrescenta2 testes
de globais capturados,6 testes Chromium reais sob CSP e1 harness que exige7 casos CDP
aprovados, sem skips. Cobre nomes padrão da linguagem usados pelo aluno, módulos com
export na mesma linha, controles de resultado incorreto, eval/then/innerText hostis,
funções, teclas e Jogo2D. As provas de colisão falharam antes da correção nos ensaios
47702915357 e47703277908; não são apenas testes que já eram verdes.

As sondas capturam os vínculos de globais da plataforma antes dos scripts de aluno e
continuam por CDP; não passam a usar eval/then do jogo. Preparação, cenários, relógios,
isolamento entre objetivos e respostas esperadas permanecem sob autoridade do host.
Esses testes comprovam correção funcional; não medem ganho de latência ou a meta de15s.


A ampliação [47705262430](https://github.com/informach/sistema-zero/actions/runs/47705262430),
fonte0fefa3133e, passou em894 testes funcionais,4 PostgreSQL,3 inventário, tipos dos
cinco pacotes afetados (incluindo o executor e seus testes) e a prova nativa/Chromium/CDP.
O primeiro build de imagem47704186730 detectou um módulo omitido no COPY do Dockerfile.
A correção inclui a dependência e um gate que percorre imports ESM nativos dos módulos
copiados antes de gerar/conferir o perfil, sem executar seus entrypoints. O controle que
omite a dependência exige rejeição. O fingerprint corrigido é
`5569348fe2a05e9bb6e84db40551d8555310bae9b8674ddd3a8066db56d16ea0`.
Essa alteração de empacotamento não muda nenhum tempo da baseline nem cumpre a meta de15s.


A imagem corrigida [47705265852](https://github.com/informach/sistema-zero/actions/runs/47705265852)
foi aprovada na fonte0fefa3133e com o perfil acima. Inclui provas reais de Python/Three,
clássico/Pro, controles negativos, cenas regionais, usuário não-root, dependências protegidas
e rede bloqueada. O artefato remoto contém imagem, distribuição e recibos; não foi baixado
para o computador da Helena e não houve deploy. Aprovação funcional da imagem não substitui
um novo ensaio de desempenho nem prova que Python já resolve os nomes por papel semântico.


## Evidência Python e controle de custo — lote seguinte

Matriz [47711354809](https://github.com/informach/sistema-zero/actions/runs/47711354809),
fontefde5d918ad, aprovada:982 testes funcionais,4 PostgreSQL real,3 inventário, cinco
pacotes tipados e provas nativas/Chromium/CDP. Nativo47711910053:14 testes CPython3.14.2,
22 relatórios reais lidos pelo contrato TypeScript e20 casos estruturais anteriores aprovados.

O produtor v2 calcula identidades por escopo e assinaturas em fluxo, com hashes entre
referências a vínculos. Evita serializar um AST/corpo grande por declaração. O controle
negativo de literal incorreto mantém assinatura distinta; renomear função/parâmetro conserva
a identidade sintática testada. Isso não é uma prova de equivalência universal nem veredicto.
O limite por arquivo é512KiB para essa evidência mais rica; o total permanece2MiB. O controle
novo confirma interrupção antes dos módulos restantes e descarte da sessão ao exceder o total.

A imagem [47712648368](https://github.com/informach/sistema-zero/actions/runs/47712648368),
fonte7e1784147a, passou com inspeção WebAssembly real, BOM, Latin-1, módulo vazio, compilação
sem execução do aluno, missões/playtest Python, Three e isolamento. Distribuição oficial única
`8c171f661ed8ab7fc8977161719585ca9152d4ea565198af4b88e5e5edf5dbcc`,129 arquivos;
perfil `11cbebb6f186b8e8cb9445479f01a0f4264e45d0c9385b9e83dabf579cbfdbba`.
A prova anterior detectou permissões inadequadas na fixture, depois o uso de opções de build
inconsistentes no smoke. Os gates foram mantidos e as causas corrigidas; a imagem final só
foi empacotada após todas as provas e a confirmação de distribuição única.

Esses resultados qualificam evidência e limites de recursos. Não medem abertura do Estúdio,
livro ou latência completa da verificação; não cumprem a meta de15s. O grading privado Python,
a análise em lote/reuso e o contrato de análise sem transportar recursos desnecessários ainda
precisam ser implementados e medidos. Não inferir melhoria de tempo a partir desses testes.


## Resolvedor Python por arquivo — prova funcional e controle de custo

Nativo [47717777190](https://github.com/informach/sistema-zero/actions/runs/47717777190),
fonte `4f194c3e3a`:16 testes CPython3.14.2,79 relatórios reais atravessando o leitor
TypeScript,26 cenários de resolução,13 execuções de fixtures nativas e4 veredictos
canônicos no host aprovados. Os veredictos incluem memória renomeada correta/incorreta
e algoritmo diferente correto/incorreto. Respostas esperadas e programas autorais
ficam fora do processo que executa a fixture do aluno; não há aprovação fabricada.
Também passaram20 casos estruturais anteriores e31 testes Bun de leitores/contratos.

O fallback passa a agrupar candidatos e demanda por tipo. A fixture de700 memórias
ambíguas e uma função clara resolve a função dentro do orçamento, sem construir uma
matriz de todas as combinações. Isso comprova o caso funcional sob limite de trabalho;
não é uma medição da latência integral, abertura do editor ou meta de15s. A ambiguidade
das memórias continua inconclusiva. Uma `.pyi` genérica auxiliar não veta o papel claro
do arquivo `.py` solicitado; limitações do próprio arquivo continuam explícitas.

Imagem do PRODUTOR [47716846890](https://github.com/informach/sistema-zero/actions/runs/47716846890),
fonte `a4bb498529`, aprovada. Qualifica o grafo interno v2 e capacidade
`python-scoped-evidence-v2` no SDK WebAssembly real, além das provas Python/Three,
regional, proteção de runtime, UID1000 e rede bloqueada. Distribuição oficial única,
129 arquivos: `45fcd517e18b31bf972baac82785e139492977f495adfb00ee896ac4c2b8a7c2`.
Perfil dessa imagem: `c13ce985637a741afeff19c26259330836dc19902c36894ceb14cd9511a89466`.
Artefato remoto `studio-runtime-image-a4bb498529b71054e0e50e1516cd5cfe8312fa3b`,
509.681.743 bytes; digest do ARQUIVO do artefato (não ID Docker):
`sha256:5212be2a51f2633fa695817038a3556eb967336d156d4e67bbe41ddbbd26c86a`.
Não baixamos a imagem para a máquina local nem ativamos distribuição/catálogo.

Os ajustes posteriores no resolvedor puro alteraram o perfil do Core. O perfil gerado
final deste lote é `b927cdd5cd26fd916105b996b7800108fdd2d9b6b23ca863a2fc0263e498bc8c`,
gerado remotamente em47717777122 e reconferido na fonte7bc8e938be. A imagem acima
comprova o produtor/SDK, NÃO é a imagem final para publicar a nova fonte. Reconstruir
e qualificar a imagem na fonte integrada final antes de qualquer implantação. Evita-se
repetir imagens completas enquanto mudam apenas helpers ainda não integrados ao fluxo.

A matriz ampla47716843407 detectou TS7022 na inferência do subprocesso da fixture
nova do Studio; a tipagem concreta foi corrigida. A matriz final
[47717947469](https://github.com/informach/sistema-zero/actions/runs/47717947469), fonte
`7bc8e938be`, concluiu APROVADA:983 testes funcionais em21 grupos,4 PostgreSQL real,
3 de inventário,9 do observador nativo/Chromium/CDP e tipos dos cinco pacotes, incluindo
o Studio e a fixture corrigida. Os7 casos internos exigidos pelo harness CDP não
são somados novamente. Perfil/fronteiras conferidos na mesma fonte.

Grading privado, imports/namespace, análise de fontes em lote, compatibilidade
com SDKs fixados e migração de todos os critérios permanecem pendentes. Não há deploy,
integração parcial nem alegação de que a lentidão geral já foi resolvida.


## Análise privada Python em lote — SDK real e regressão

Matriz [47723916188](https://github.com/informach/sistema-zero/actions/runs/47723916188),
fonte `b6169ce56f`, APROVADA:989 testes funcionais em21 grupos,4 PostgreSQL real,
3 de inventário,9 do observador nativo/Chromium/CDP, tipos de cinco pacotes e perfil.
O harness exige ainda os7 casos internos CDP, sem dupla contagem. Focal47723446168:
16 testes CPython,79 relatórios reais,26 cenários/13 execuções/4 veredictos,37 testes
Bun de contratos/leitores (12 Core +25 Studio), incluindo seis novos do lote.

A imagem [47723920255](https://github.com/informach/sistema-zero/actions/runs/47723920255)
passou na MESMA fonte. Quatro cenários do lote privado no SDK WebAssembly real:
compilação válida, fonte inválida, compilador incorreto e bytes alterados. Os dois
últimos precisam falhar sem relatório; não aceitar qualquer falha como controle verde.
Cada positivo usa3 projetos/12 fontes, uma navegação efetiva de análise, limpeza da
sessão e conferência de hashes/revisões/compilador. Cache:5 compilações/7 reutilizações
no válido;6/6 na fonte inválida. Uma memória autoral `ready` foi mapeada a `ação` sobre
o relatório nativo Latin-1. Fontes vazias, caminho de240 caracteres/16 segmentos e
recursos que não são materializados também são exercitados. As fontes incluem raise
no main/import inexistente/loop infinito: não se deve executá-las para analisar.

Pins de execução das fixtures são metadados controlados; não equivalem a admissão
nem execução de SDKs antigos/contas reais. A prova verifica preservação de seleção,
lock e revisão, separação do compilador real e análise sem assets. Não julga saúde
ou resultado do programa; isso continua exigindo execução real posterior. Nenhum
relatório/esperado autoral foi levado ao worker de execução do aluno.

SDK oficial único,131 arquivos e Pinta:
`0e5451bdb040dee1d9fb486e4bbc4d5ae4d3a9f67225af4a00ff79851ce4fa3d`.
Perfil: `78cc80c5e0e0d6aa71a431de7624e0a8957bfdd0b6c8f8c347acb1f697cff743`.
Artefato remoto `studio-runtime-image-b6169ce56f89ae939f33e478e7ddeb1b5d4523d6`,
510.753.844 bytes; digest do arquivo (não ID Docker):
`sha256:bc34b90125dfcfab01e386014f15de8ff110de473471327f4505c60aa8811751`.
Todas as provas anteriores de inspeção/missão/playtest Python, Three e regiões passaram,
com UID1000, runtime read-only e rede bloqueada. Não baixamos a imagem localmente.

Isso fecha o kernel/SDK/CLI da análise privada, não seu endpoint/cliente S2S nem o
fluxo integrado de grading. A integração deve evitar re-inspeção fria redundante e
preservar a procedência de compilação, sem fabricar um relatório do SDK antigo.
Faltam referências protegidas, namespace/imports, consumidores, critérios de todos
os cursos/status, aceites de projetos reais e medições da experiência completa.
Nenhuma implantação/integração parcial; a baseline/meta de15s não mudou com esse lote.


## Serviço privado de fontes Python — isolamento, limpeza e adaptador real (07/12)

Fonte qualificada `40d34d1bac40c93714b24b697acf9d0cef59de47`. Focal
[47779639827](https://github.com/informach/sistema-zero/actions/runs/47779639827)
APROVADO:11 testes Core,11 de isolamento/ingresso e um harness em workerd real, com
RPC e SQLite. Cinco cenários do harness: sucesso/reinício, cancelamento anterior à abertura,
limpeza com falha, perda da resposta de limpeza e cancelamento durante a execução. O positivo
usa fonte de1MiB e180 assets extras por projeto só nos metadados, cruzando o limite de64KiB
de fragmentação; uma única fonte é enviada por hash e os3 inputs conservam suas revisões.
Esse teste usa SDK controlado: comprova transporte, persistência, cercas e limpeza, não parsing,
interpretação ou desempenho nativo. Endpoints de controle/reinício existem só na fixture.

O cliente exige autorização contextual entre etapas, comprova todos os bytes enviados e pede
limpeza independente após cancelamento ou perda de autorização. A consulta `attest()` exige um
comprovante vigente no coordenador, com identidade de contexto/nonce/revisão/compilador. Ele
atesta somente compilação; um checksum fornecido pelo chamador não aprova objetivo nem acesso.
Dados e cerca de retirada compartilham transação SQL: envio tardio não recria as fontes. Falhas
de limpeza, inclusive resposta RPC perdida, não bloqueiam a próxima tentativa por alarme.

Matriz [47779629865](https://github.com/informach/sistema-zero/actions/runs/47779629865)
APROVADA na mesma fonte:1011 testes funcionais em23 grupos,4 PostgreSQL real,3 de inventário,
10 do observador/navegador/lifecycle, tipos Core/Studio/Members/Admin/runtime, tipos dos testes
do runtime e perfil/fronteiras. Os7 casos internos do harness CDP não são somados novamente.
Conferência local leve: Biome em19 arquivos de código, sem ajustes/avisos; diff sem whitespace.
Nenhum teste, navegador, compilador ou contêiner pesado rodou na máquina local.

Imagem [47779635167](https://github.com/informach/sistema-zero/actions/runs/47779635167)
APROVADA: aos quatro controles anteriores da análise em lote foi acrescentado `service-adapter`,
que passa pelo adaptador de materialização usado pelo serviço e executa o CLI/SDK/CPython reais.
Com3 projetos/12 fontes, obtém uma navegação de análise,5 compilações/7 reutilizações, preserva
pins/revisões originais, mapeia `ready` para `ação` e confirma destruição do contêiner. O fluxo
validou a fronteira estrita de deployment: só release/distribuição atravessam o DTO; metadados
internos derivados pelo verificador não podem ser reenviados como configuração de entrada.
Não executa o programa do aluno ou as soluções para construir o grafo. Fixtures com SDKs antigos
continuam metadados controlados, não prova de admissão/execução desses SDKs em contas reais.
Também passaram novamente inspeção/missão/playtest Python, Three, cenários regionais e proteção
de UID1000/runtime read-only/rede bloqueada. Esta prova local de Docker no runner não equivale
a um aceite hospedado do novo coordenador ligado ao SDK Cloudflare; ele permanece na integração.

SDK oficial único com Pinta e análise privada,131 arquivos:
`0e5451bdb040dee1d9fb486e4bbc4d5ae4d3a9f67225af4a00ff79851ce4fa3d`.
Perfil: `0254abdc82b893cea9453132d88c878af12c9d1741e16d08a9ca5a33b4c370d2`.
Artefato remoto `studio-runtime-image-40d34d1bac40c93714b24b697acf9d0cef59de47`,
510.739.946 bytes, digest do arquivo (não ID Docker):
`sha256:80b53a8fccc2348af200af3963e61d180d71fad8bd81d8ec947d34ded33bde45`.
Imagem mantida no GitHub, sem download local nem implantação/catálogo ativado.

Isso qualifica o serviço isolado; faltam provedores protegidos, namespace/imports, aliases/fluxo,
coordenação com execução/julgamento, demais destinos e migração dos critérios. Medir também o
custo da autorização e da materialização no percurso integrado, incluindo frio/repetição. Os
contadores de compilação não comprovam a meta de15s nem resolvem por si a lentidão geral.
Nenhum projeto, progresso ou recompensa foi alterado. Integração em staging e promoção continuam
bloqueadas pela conclusão do motor e pela qualificação da fonte integrada final.


## Referências e preparação Python no Members — contexto atual e SDK preservado (07/12)

Fonte `09b854d38e2795a7a84674f5878f75a12bfbf048`. Focal
[47786668510](https://github.com/informach/sistema-zero/actions/runs/47786668510) APROVADO:
17 testes de captura/preparação/cliente/política,5 PostgreSQL reais e tipos Members. A leitura
privada continua limitada à entrada/solução da parte, por revisão; a revalidação escalar devolve
só existência/ID ativo, sem reler os snapshots. O teste com Python no PostgreSQL confirma também
a remoção dos modelos da projeção pública e a retirada do lease após revisão/arquivamento.

O lease captura modelos e contexto antes de esperas, vincula conta/perfil e exige autorização
atual para estrutura, workspace, critérios e baseline. Referência inválida ou pendente não vira
um modelo alternativo. O serviço Members resolve um compilador ativo do catálogo e confere a
metadata imutável do Worker; snapshots mantêm seus IDs, pins/locks/extensões e revisões. Só fontes
Python são transferidas; assets continuam no digest original, sem subir ao compilador. Erro no
modelo autoral é indisponibilidade técnica, sem liberar diagnóstico privado como erro do aluno.

Um controle por mutação retira somente a cerca de identidade/configuração do snapshot, na cópia
descartável do CI. O leitor que repina o projeto passa indevidamente e o teste precisa falhar pelo
motivo EXATO de promessa resolvida; qualquer falha operacional diferente não qualifica o controle.
O arquivo é restaurado em `finally`. Com a cerca, o mesmo leitor é recusado antes do envio privado.
A preparação tem orçamento próprio de60s e metadata de10s; o atestado posterior mantém o sinal
do solicitante sem herdar o timeout consumido na preparação. A retirada independe da permissão.

Matriz [47786667892](https://github.com/informach/sistema-zero/actions/runs/47786667892) APROVADA
na mesma fonte:1028 testes funcionais em24 grupos,5 PostgreSQL,3 inventário,10 do
observador/navegador/lifecycle e tipos Core/Studio/Members/Admin/runtime (incluindo os testes do
runtime). Os7 casos internos CDP não são somados novamente. Perfil/fronteiras conferidos.
A matriz47784919144 passou antes, na fonte9b275caaeb; a rodada final cobre a API completa de
contexto e a proteção contra leitores que reclassificam o ambiente. Biome local leve em10 arquivos,
sem ajustes/avisos; diff sem whitespace. Nenhum teste/compilador pesado rodou localmente.

A árvore de bytes do produtor (Core/runtime/Dockerfile/scripts/SDK/snapshot) não mudou em relação
à imagem47779635167; conferida por diff e pelo perfil. A alteração no fixture de distribuição
acrescenta a capacidade de grafo v2 declarada pelo produtor, sem mudar SDKs ou distribuições reais.
Não reconstruímos/baixamos uma imagem idêntica para testar apenas consumidores Members. A imagem
anterior continua prova do produtor, NÃO um aceite hospedado deste serviço nem a imagem da futura
integração completa; esta exigirá imagem nova da fonte final integrada.

Ainda faltam namespace/imports e fluxo/aliases, julgamento, consumo do atestado para evitar nova
inspeção fria, leitores concretos dos demais destinos, migração dos critérios e aceites reais. O
serviço não foi ligado ao checker/progresso/recompensas, nem integrado ou implantado. Nenhuma
escrita em projetos/progresso/prêmios reais. Os testes de transporte não comprovam latência integral:
medir autorização, preparação, compilação, execução e frio/repetição antes de declarar ganho/meta15s.


## Produtor do namespace público Python — qualificado (07/12)

Fonte Python final `499309298ee3a4ec5aa504237d4783e6f1606002`. Focal
[47797702909](https://github.com/informach/sistema-zero/actions/runs/47797702909) APROVADO:
24 testes novos CPython3.14.2 e 44 relatórios novos nos leitores Core/Studio; 16 testes nativos
anteriores com 79 relatórios; 26 cenários file-local; 13 execuções de fixtures e 4 veredictos
canônicos; 18 testes Core (seis novos) e 25 Studio. Sem skips ou execução das soluções autorais.

O produtor acrescenta declarações/imports/aliases em ordem, exportação literal, identidades
nativas e limitações explícitas. Corrigidos os falsos sinais causados por `__all__` local,
chamadas normais de builtins e importações locais com nomes iguais a parâmetros. Nomes/caminhos
públicos excedentes falham na fronteira nativa. A passagem por escritas fora do módulo é linear
em definições e compartilha o orçamento existente; isto não é benchmark da experiência completa.

`python-public-namespace-v1` entra na distribuição oficial única com Pinta. SDKs fixados antigos
continuam legíveis sem namespace fabricado. O consumidor semântico novo deve exigir campo e
capacidade; não pode usar essa compatibilidade como fallback nominal. O serviço Members ainda
não exige/consome o namespace no julgamento. Estes fatos propõem declarações, não atestam valores,
presença ou saúde de execução. Resolução entre módulos, SDK original, aliases/fluxo, demais
destinos, integração do veredicto, critérios e desempenho integral continuam pendentes.

Matriz [47795414735](https://github.com/informach/sistema-zero/actions/runs/47795414735)
APROVADA na fonte `6c01784511`: 1034 testes funcionais em 24 grupos, 5 PostgreSQL reais, 3 inventário,
10 do observador/navegador/lifecycle e tipos dos cinco pacotes (incluindo testes do runtime),
perfil/fronteiras. Os 7 casos internos CDP não são somados novamente. A imagem/SDK final também
foi aprovada, conforme o aceite abaixo. A ordem de efeitos dos headers/defaults também tem regressão nativa, inclusive
escrita no nome anterior da função antes de vinculá-la à definição concluída. O diff6c01784511..499309298e contém somente produtor
Python/ensaio nativo, sem mudanças TypeScript/contratos gerados. A matriz de contratos/tipos da
fonte `6c01784511` é complementada pelo focal e imagem da fonte Python final, evitando duplicação
idêntica. Na futura integração do motor inteiro, qualificar novamente a fonte integrada completa.
Nenhum deploy, catálogo, projeto, progresso ou recompensa alterado; testes/geradores/contêineres
somente no GitHub, sem download da imagem grande na máquina local.

Imagem [47798035615](https://github.com/informach/sistema-zero/actions/runs/47798035615)
APROVADA na fonte `499309298ee3a4ec5aa504237d4783e6f1606002`, incluindo todos os ensaios
anteriores de inspeção/missões/playtest Python, Three clássico/Pro, regiões e isolamento.
A análise privada no SDK real cobre cinco cenários (válido, sintaxe inválida, compilador errado,
bytes alterados e adaptador do serviço). Com 3 projetos/15 fontes, os positivos usam uma única
navegação para análise, 6 compilações/9 reutilizações; o negativo de sintaxe usa 7/8. SDK errado
e bytes alterados exigem falha pelo motivo exato e nenhum relatório. A fonte adicional prova
imports próprios/relativos/star, alias, `__all__` e raiz stdlib no CPython/WebAssembly real,
sem importar/executar essas fontes. Os pins/revisões originais continuam preservados e os
metadados passam pelos leitores reais. O resolvedor file-local ainda liga `ready` a `ação`.

Distribuição CANDIDATA única com Pinta, lote e `python-public-namespace-v1`, 131 arquivos:
`a3ace2a997e3f02cdbefbd00520e0947e3c9d7a299d72e4edcfb9ddce4ec3fda`.
Perfil: `22b13539d1a08d760b94e71ae89201be9b40ae18af4e69797495d7487fbb0343`.
SDKs de cena/contratos gerados somente no GitHub (47793821089/47794515886) e reconferidos
pelos workflows/imagem. O perfil da fonte final confere; a distribuição Python nova tem seu
próprio hash de conteúdo. Nenhum fingerprint ou SDK foi fabricado/gerado localmente.
Artefato remoto `studio-runtime-image-499309298ee3a4ec5aa504237d4783e6f1606002`,
510.772.874 bytes; digest do ARQUIVO do artefato, não ID Docker:
`sha256:411ce4969bc45889f761ef3dcb794cced6fb8a4cdc4769003abcda5d873b1848`.
A imagem grande permanece no GitHub. Sem deploy, integração em staging, ativação de catálogo,
reescrita de projetos, mudança de progresso ou recompensa. A imagem não substitui o futuro
aceite hospedado do coordenador privado com o SDK Cloudflare nem a prova do motor integrado.
As contagens de cache não comprovam latência integral ou meta de 15s.

Conferência local leve: Biome em 6 arquivos TypeScript, sem ajustes/avisos; diff sem whitespace.


## Projeção multi-arquivo Python — qualificada (07/12)

Produtor/SDK/runtime na fonte `c02e9ada08b37efed3914abce10be60f93e40600`; script de prova final
`6e53e54d10dde83ecf4e4eed776d5c87276ffb96`. O diff entre as fontes contém apenas script de
verificação, configuração focal e workflow: nenhum byte de produção/SDK/runtime mudou.

Focal [47872404743](https://github.com/informach/sistema-zero/actions/runs/47872404743) APROVADO:
tipos Core/script; 53 projetos de teste multi-arquivo (109 relatórios) em CPython3.14.2, incluindo
casos negativos, com 50 candidatos e 13 técnicos; 46 veredictos do host, dois resultados errados
recusados. Só programas controlados do aluno/SDK são executados em subprocessos; esperados e
modelos autorais não entram nesses processos. Mais 24 testes do produtor/44 relatórios, 16 nativos
anteriores/79 relatórios, 26 cenários file-local/13 execuções/4 veredictos e 27 Core/25 Studio.
Os nove testes Core novos não são somados novamente fora da matriz funcional.

A projeção separa storage local da origem declarada, conserva instâncias/ocorrências e segue
ordem/pacotes/cache/exports. Contrato SDK explicitamente preso ao runtime ORIGINAL e à revisão;
módulos/aliases de cache/injeções/builtins exigem curadoria do host. Não infere instalação da
stdlib do compilador. Sobreposição de namespace pré-carregado sem porções provadas é técnica.
`missing-declaration` não é prova de ausência no runtime; `external` é contrato público opaco,
não prova de origem/identidade da implementação. Fluxo/efeitos locais e o curador real seguem
pendentes; candidatos não são veredictos, não persistem progresso nem autorizam acesso.

Imagem [47869360631](https://github.com/informach/sistema-zero/actions/runs/47869360631) APROVADA:
ensaios Python/Three/regiões/isolamento e cinco controles da análise privada. A prova real agora
projeta imports entre arquivos para aluno/inicial/solução e distingue a cópia do acesso pelo
módulo. Com 3 projetos/18 fontes, os positivos usam uma navegação, 7 compilações/11 reutilizações;
negativo sintático 8/10. Compiler errado/bytes alterados continuam exigindo falha exata e ausência
de relatório. Os pins históricos das fixtures são metadados controlados, não teste de execução
ou admissão dos SDKs antigos. Modelos com raises não são executados para produzir o grafo.

SDK candidato único com Pinta, 131 arquivos:
`a3ace2a997e3f02cdbefbd00520e0947e3c9d7a299d72e4edcfb9ddce4ec3fda`.
Perfil remoto47868371260: `4e76f95e2f520c4d0854b6b031f67c4fb8376ea42fcd3eeba9d2d2596136ee94`.
Artefato `studio-runtime-image-c02e9ada08b37efed3914abce10be60f93e40600`,510.753.509 bytes;
digest do arquivo, não ID Docker:
`sha256:e51607475226410b49479ddafd4fb2380d1c244e987af4d458958ebd2e52329e`.
Sem download da imagem grande ou testes/compilador/contêineres locais; somente Biome/diff leves.
Sem integração/deploy ou escrita em projetos/progresso/recompensas. Ainda faltam SDK/probes por
instância, matching de papéis, consumidores/julgamento, critérios e medição integral/meta15s.
Matriz [47872839551](https://github.com/informach/sistema-zero/actions/runs/47872839551)
APROVADA na fonte `6e53e54d10`: 1043 testes funcionais em 24 grupos, 5 PostgreSQL reais, 3 inventário,
10 do observador/navegador/lifecycle e tipos dos cinco pacotes, incluindo testes do runtime.
Os 7 casos internos CDP não são somados novamente. O Studio completo passou após a correção
focal do script (observação tipada e distinção entre escalar behavior / JSON functionReturns).
Nenhum contrato de produção foi ampliado para acomodar o teste; nenhuma supressão/cast.
A matriz anterior47869368155 não é aceite completo porque falhou esse script; a final a sucede.
O aceite hospedado e a fonte integrada continuam exigindo nova qualificação. Biome local leve
em seis arquivos, sem ajustes/avisos; diff sem whitespace.


### Instâncias de módulos do projeto — lote de 07/12/2026

Fonte: `ff3cd979beedc772e14d3dcc75bb280a230b8083`.
Focal [47901570327](https://github.com/informach/sistema-zero/actions/runs/47901570327)
APROVADO: 28 testes nativos do registro; 4 Core dos endereços/contratos e 3 Studio
(observador anterior + conversão explícita de duas observações reais para o juiz
canônico, aceitando soma e recusando subtração). Os 7 casos internos do observador
anterior não são somados novamente. Mantidas as provas anteriores: 53 projetos,
109 relatórios, 46 veredictos e dois resultados errados recusados; 27 Core/25 Studio.

A capacidade nova `python-project-module-probes-v1` registra as instâncias pelo
protocolo público `PathFinder`/`SourceFileLoader`, na posição do finder original.
Outros finders mantêm a ordem e não são chamados duas vezes. Cada carga registra
objeto, nome lógico, arquivo, SHA dos bytes realmente executados e geração; módulos
retidos por alias não passam a apontar para uma nova cópia de `sys.modules`. A sonda
não importa arquivos, não confia em `__file__`/`__name__` mutáveis e não chama
`__getattr__`. Cópias por valor continuam distintas do armazenamento do exportador.
Referências da API: [importlib](https://docs.python.org/3.14/library/importlib.html)
e [protocolo de carga](https://docs.python.org/3.14/reference/import.html#loading).

O carregador original lê os dados e decide entre fonte/cache; o observador não
chama `open()` alterado pelo programa nem força compilação da fonte. Os hooks públicos
capturam o SHA da compilação nativa e os bytes opacos do cache produzido por ela.
Cache reconhecido exige SHA exato do buffer produzido pelo carregador e SHA da fonte
atual. Não há parsing, serialização própria ou comparação parcial de objetos de
código; nenhum bytecode é reconstruído pelo observador. Cache preexistente,
desconhecido, alterado ou com colisão de timestamp continua executando como no Python
normal, mas sem testemunho de origem. Os testes incluem o resultado real desse cache,
a recusa do testemunho e a preservação da execução. Não são promessa de desempenho.

O inventário inicial confere caminhos e tamanhos. Limites: 80 fontes, 1MiB por fonte,
2MiB no inventário, 2MiB no histórico de fontes compiladas, 512 recibos de cache e
512 instâncias observadas. Excedê-los mantém o programa executando e torna a sonda
técnica. Bytes escritos pelo aluno antes do import continuam sendo executados segundo
o carregador original; seu SHA não se passa pelo do snapshot anterior. O registro não
é sandbox contra introspecção Python arbitrária. Nenhum compilador/teste/contêiner
local; Biome e diff leves somente. A imagem grande não foi baixada.

`projectValue`/`projectFunctionReturns` recebem endereços/casos, sem esperados. Falta de
identidade, módulo ainda não carregado, pacote namespace sem identidade própria ou
loader customizado são técnicos; não viram reprovação nem import automático. O host
reconfere endereço completo, contagem de instâncias, identidade da função e casos.
O registro cobre membros finais de módulos próprios e funções; não qualifica sozinho
caminhos de objetos/sprites, curadoria dos módulos SDK ou matching de papéis. A conexão
a esses consumidores é continuação obrigatória. SDKs antigos e a consulta antiga por
arquivo NÃO são fallback do motor novo.

Matriz [47901814511](https://github.com/informach/sistema-zero/actions/runs/47901814511)
APROVADA na fonte exata: **1060 testes funcionais em 25 grupos**, 5 PostgreSQL reais,
3 de inventário, 10 do observador/navegador/lifecycle e tipos Core/Studio/Members/Admin/
studio-runtime, incluindo os testes do executor. Os 7 internos CDP não são somados
novamente, e os 4 Core deste lote já estão no total funcional. Inventário: 150 manifestos,
1974 objetivos, nenhuma falha de inventário; isso não é migração nem aceite semântico
individual desses 1974 objetivos. A fonte anterior c35c8f32de também passou em47899543414.
As falhas iniciais de tipos eram de fixtures/narrowing e foram corrigidas sem casts.

Imagem [47901576939](https://github.com/informach/sistema-zero/actions/runs/47901576939)
APROVADA na mesma fonte: mantidos os smokes anteriores de inspeção, missões/playtest
Python, análise privada em lote, Three clássico/Pro, regiões e isolamento. A prova
nova retornou **10 observações por instância**, 2 veredictos canônicos (cálculo certo
aceito e errado recusado),1 resposta técnica para o módulo não carregado e parada
confirmada. O cache do programa foi efetivamente criado; as instâncias antigas/novas,
o main importado e as cópias por valor permaneceram distintos no SDK WebAssembly.

SDK candidato oficial ÚNICO com Pinta e a capacidade nova, 131 arquivos:
`3a4cf63302e45ef39fe1dbdf0cf22c5a12c316b1562fb546e1d681467e1926c6`.
Perfil gerado remotamente em47896888853 e conferido na fonte final:
`c57905c6e326682a8f3181a61b45422f5d520f2d5eddb94d51aefee74e523159`.
Artefato `studio-runtime-image-ff3cd979beedc772e14d3dcc75bb280a230b8083`, 510843853 bytes;
digest do ARQUIVO de artefato (não ID Docker):
`sha256:57a09167468613667396d130a66636a822d901c97cfa59283565c4b6b736d71c`.
O ID Docker, a fonte, o perfil e a distribuição estão no artefato remoto; a imagem
grande não foi baixada. Rodadas canceladas/intermediárias sem jobs não são aceite.

O smoke novo usa Chromium/Pyodide real, fontes do snapshot verificadas, rede externa
fechada, a imagem por ID e uma execução para sondas múltiplas. Esperados ficam no
host Bun. O driver de QA fica fora da imagem de produção; usa player, transporte e
observador reais. Exige distinção de cópia/duas instâncias/main, cache realmente
criado e reutilizado, import com `open()` alterado, resposta errada recusada pelo juiz,
arquivo não importado retornando técnico e parada confirmada.

Continua pendente o curador real do SDK ORIGINAL, matching/fluxos JS/Python,
coordenação de compilação e execução, consumidores/destinos, migração de critérios,
desempenho integral e integração/deploy. Estas provas não autorizam declarar o motor
completo nem prometem tempo de abertura/verificação à criança.


### Curadoria privada do SDK original — 08/12/2026

Implementados o programa SDK-only controlado, a preparação privada do bootstrap e a
verificação de cabeçalho/páginas/execução. Só metadados do alvo entram na preparação;
nenhum byte de aluno, projeto inicial, solução ou esperado é materializado no bootstrap.
O SDK, o lock e as extensões originais são preservados; a revisão original e a revisão
do projeto técnico são distintas e conferidas nas respectivas fronteiras. O relatório
de execução precisa estar concluído e parado. Evidência recebida do browser do aluno
não é admissível por este helper: o host ainda precisa de admissão, lease e origem S2S.

O produtor congela os dicionários iniciais e o cache de módulos antes do seu trabalho.
Adaptadores temporários dos loaders registram imports SDK e restauram os finders e
metadados dos loaders. Não acessa atributos dinâmicos de módulos. Metadados de funções
/classes só sugerem um provedor: o mesmo objeto precisa existir no dicionário capturado
e atual do SDK. A origem canônica só é emitida depois de validar o inventário do
provedor; módulo inconclusivo não pode receber um alias pendurado. Escalares nunca
se tornam aliases por coincidência ou interning. Objetos opacos não provam estado.

A expansão inclui namespaces solicitados, provedores reais de APIs, nomes injetados,
builtins e pais necessários. Referências a outros módulos conservam identidade/tipo,
mas têm inventário/exports null até serem solicitados ou necessários como provedores.
Isso é desconhecimento explícito, não lista vazia nem wildcard. O consumidor deve
solicitar os imports SDK necessários à análise; olhar um shell não autoriza reprovar
o aluno por suposta ausência. Um módulo solicitado acima do orçamento falha tecnicamente,
sem truncar a lista ou aumentar os limites para fazê-lo passar. Limites:32 raízes,
512 módulos,100mil nomes brutos,16mil nomes públicos,2MiB de relatório e4096 páginas de
até768 unidades UTF-16;8 páginas por sonda functionReturns. O protocolo legado e suas
cotas ordinárias permanecem intactos. SDK sem esse transporte e pacotes externos no
lock ainda são técnicos. Colisão potencial de fonte autoral com módulos do bootstrap
é técnica: não executamos o original para adivinhar a precedência.

Focal [48027197138](https://github.com/informach/sistema-zero/actions/runs/48027197138)
APROVADO em131a31bfc2:18 testes nativos internos e7 testes de preparação/projeção/contrato.
Inclui aliases reais/metadados enganosos, instâncias pré-carregadas, exports, paginação
Unicode acima de64KiB, restauração em erro/sucesso, provedor opaco, escalares internados,
colisão autoral e namespace compartilhado. Dependência de17mil membros não solicitada
é shell; quando solicitada, exceder o orçamento continua sendo erro técnico explícito.

SDK preservado real [48027340291](https://github.com/informach/sistema-zero/actions/runs/48027340291)
APROVADO em7b898a87fa. Modo curation_only: qualifica estes5 casos no SDK anterior, NÃO
qualifica uma imagem nova. A imagem e a distribuição são as do artefato47901576939,
sem reconstrução/alteração do SDK; conferidos o arquivo comprimido, ID Docker e perfil.
Cada caso usa Chromium/Pyodide real sem rede externa, o player/observador originais,
o bootstrap técnico e a compilação nativa apenas declarativa da fonte original. O
original contém um raise sentinela e nunca é executado/materializado no navegador.

| Caso | Módulos (incluindo shells) | Páginas | Bytes | API canônica observada |
|---|---:|---:|---:|---|
| stdlib math/json |74|204|156018|math.sqrt|
| Turtle |89|241|184333|turtle.Turtle|
| Pygame Zero |90|218|166790|pgzero.actor.Actor|
| Raylib2D |99|537|412204|_szraylib._structs.Vector3|
| Raylib3D |101|554|425118|_szraylib._structs.Vector3|

O caso Pygame Zero confirma que Actor injetado e importado possui a mesma identidade.
A prova cobre estas APIs declarativas, não objetos de tela/sprites nem injeções SDK
posteriores ao programa (por exemplo, screen no ciclo do Pygame Zero). O inventário
inicial não é prova de ausência em fases posteriores; o resolvedor de fluxo/objetos
precisa manter essa distinção. A prova não admite todos os SDKs históricos no catálogo
nem garante equivalência de APIs entre pins distintos. O coordenador final deverá usar o conjunto necessário de
imports/configuração e manter os contextos de cada snapshot; não comparar grafias de
origem de distribuições diferentes como se fossem a mesma prova.

Fonte final de código: bff73ff10b3e993edae58a2aebbf24ec4f58ddf2. Imagem
[48027977576](https://github.com/informach/sistema-zero/actions/runs/48027977576) e matriz
[48027429595](https://github.com/informach/sistema-zero/actions/runs/48027429595) APROVADAS.
Matriz:1060 funcionais/25 grupos,5 PostgreSQL,3 inventário,10 observador/navegador/lifecycle
e tipos dos cinco pacotes (incluindo testes do executor). Os7 internos CDP não são
somados outra vez. Inventário:150 manifestos/1974 objetivos, zero falhas; não é migração.
A matriz intermediária48026163660 passou, mas o aceite final é48027429595.

Imagem: preservados TODOS os smokes anteriores, inclusive as10 observações por instância,
2 veredictos canônicos (certo aceito/errado recusado), módulo não carregado técnico,
análise privada Python e contratos de Three/Pro/regiões/isolamento. A curadoria da
candidata passou nos mesmos5 ambientes, nas mesmas contagens de módulos/páginas/bytes
da tabela. Estes números são escopo/volume de evidência, não latência ao aluno nem
aceite da meta de15s. Não há ganho geral de desempenho declarado.

SDK candidato oficial único com Pinta,131 arquivos:
2685ec7d638cf4ae39137abd5872ab0a64f141ca5f11a86d596273bbab64a6d2.
SDK preservado da prova:3a4cf63302e45ef39fe1dbdf0cf22c5a12c316b1562fb546e1d681467e1926c6.
Perfil gerado remotamente em48027195924 e reconferido em48027429722:
9e5d5a718059bdccc72fd9253563cbaf85bb30b837179f6eae0ca13e8ffbacd2.
Artefato studio-runtime-image-bff73ff10b3e993edae58a2aebbf24ec4f58ddf2,
510858727 bytes. Digest do artefato GitHub, não ID Docker:
sha256:4391337ac8bed9f9d8326852e17b91d5e1aa80c2055abef24271bbb29c366974.
Somente arquivos pequenos de contratos/recibos foram baixados no D:. Nenhum teste,
compilação, geração, contêiner ou download da imagem grande foi executado localmente.

Continuação obrigatória: execução privada hospedada com admissão/lease/limpeza,
coordenação com a análise sem compilação fria repetida, matching JS/Python e tradução
de candidatos/objetos/sprites em sondas, julgamento/consumidores, migração com backup/CAS,
medidas integrais e integração às stagings. O bootstrap controlado e sua prova isolada
não fecham esses itens. Sem mudança de critérios, catálogo, dados de alunos ou deploy.


**SDK anterior sem as capacidades novas:**
[48029891989](https://github.com/informach/sistema-zero/actions/runs/48029891989) APROVADO
na fonte final bff73ff10b. Carregou no GitHub o artefato47705265852 da fonte0fefa3133e,
com seus hashes/imagem/perfil originais conferidos. A distribuição
`a3f50e1f867d4bc90f9f57509950a3089dd4073f19d3e2d1f8975536e4ff1e9f` não contém as
capacidades novas de namespace, compilação privada ou sondas por instância (catálogo
de features daquela fonte). O bootstrap usou apenas project-missions-v1; os fatos de
código vieram separadamente do compilador nativo de QA. Não há troca de pin nem
relatório do compilador rotulado como execução do SDK antigo.

| Caso no SDK anterior | Módulos | Páginas | Bytes |
|---|---:|---:|---:|
| stdlib |74|203|155828|
| Turtle |89|240|184143|
| Pygame Zero |90|218|166790|
| Raylib2D |99|537|412204|
| Raylib3D |101|554|424928|

As APIs e os candidatos de projeção foram os mesmos da tabela anterior, incluindo a
igualdade de Actor injetado/importado. As3 distribuições reais passaram nos5 ambientes;
isso não é qualificação de todos os pins históricos nem de objetos/injeções tardias,
julgamento ou desempenho integral. Não houve integração/deploy deste motor, mudança de
catálogo, critérios ou dados de alunos. A continuação é o serviço privado hospedado,
seguido dos consumidores/fluxos/caminhos e demais gates já listados no plano.


### Serviço privado de curadoria do SDK — 09/12/2026

Fonte de código: `5aaa39d0cba93dec07576b43a2bf59ffb24fcd32`.
Implementados o protocolo `python-sdk-service`, cliente `curateStudioPythonSdk`,
`PythonSdkCurationJob`, ledger SQLite, ingresso S2S e executor/driver de produção.
O pedido vincula contexto, metadados/revisão do alvo, SDK original, imports e SHA da
fonte canônica do curador. A finalidade `python-sdk-namespace` é distinta da
compilação; nenhum recibo vira grant/nota nem relatório de um compilador novo é
reclassificado como execução do SDK antigo.

O cliente reconfere a autorização antes/depois das operações, atesta o mesmo digest
antes de devolver e expõe atestação/retirada. Os consumidores ainda devem manter o
lease válido ao julgar e retirar ao final. Cancelamento do solicitante/retirada de
permissão não impede a confirmação independente de limpeza. Resposta de admissão
perdida é retirada por dono/nonce. Atestação detecta alteração de contexto, geração,
SDK, inventário ou curador; SDK/recibos enviados por navegador não são autoridade.

O ingresso exige token antes de ler o corpo e não oferece upload. Só metadados do
original entram. Materializam-se o SDK admitido e uma fonte técnica controlada;
não há porta para ler fonte/asset original. A operação sdk-curation reutiliza a
materialização verificada sem exigir a capacidade do compilador novo. O driver
canônico de produção usa um navegador/worker para todas as páginas, valida a parada
e seu relatório; o host verifica novamente. O arquivo do relatório mantém modo0600.

`PythonSdkCurationJob` possui finalidade/namespace próprios, não mistura arquivos
com o serviço de compilação e não usa armazenamento público de projetos/prévias.
O helper de metadados SQL é compartilhado; os ledgers e tabelas permanecem distintos.
Payload em blocos64KiB é apagado na MESMA transação da retirada/resultado. Só o
comprovante mínimo permanece até expirar. SDKs active/retired admitidos pelo catálogo
podem ser usados; revogados não são readmitidos. Configuração/bindings/token/revisão
permanecem cercados entre etapas assíncronas. A limpeza independe de readmitir o SDK.

Prazos:referência15min, execução120s, driver105s, destruição5s, retirada do cliente10s
e tombstone até60s após a expiração. Alarmes são persistidos antes da alocação; o
estado mais recente reconcilia o único alarme após admissão repetida/intercalada,
sem alongar o deadline de uma execução. Reinício/resposta de limpeza perdida não
transforma SDK pendente em sucesso. Referências da infraestrutura:
[alarmes](https://developers.cloudflare.com/durable-objects/api/alarms/) e
[SQL transacional](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/).

Focal [48368624340](https://github.com/informach/sistema-zero/actions/runs/48368624340)
APROVADO na fonte final:38 testes de contratos/cliente/ingresso/isolamento (incluindo
as regressões do serviço de fontes), tipos Core/runtime e tipos dos testes do executor.
Duas provas Bun executam RPC/SQLite REAL em workerd no GitHub:5 cenários já existentes
de fontes e7 cenários da curadoria. Os cenários internos NÃO são somados como testes
Bun independentes. A curadoria cobre:

1. Admissão idempotente, payload acima de64KiB, geração errada, sucesso com limpeza,
   reinício, atestação persistida, recusa de regressão da limpeza e retirada/purge.
2. Cancelamento antes da abertura, impedindo admissão tardia.
3. Falha de destruição, ausência de recibo e retomada por alarme após reinício.
4. Resposta de destruição perdida e recuperação sem fixar uma promessa expirada.
5. Cancelamento durante execução; resposta tardia não é aceita. Abertura repetida não
   adia o alarme/deadline da execução ativa.
6. SDK revogado entre abertura e execução, recusado antes de executar.
7. Expiração de execução, retirada persistida e encerramento sem comprovante.

O harness também envia JSON inválido sem token ao handler REAL do Worker e exige401.
O SDK desse harness é um transporte controlado, não prova de execução Python. A prova
com os SDKs reais vem da imagem abaixo, sem mocks do produtor ou do adaptador.

Matriz [48368971134](https://github.com/informach/sistema-zero/actions/runs/48368971134)
APROVADA:1060 funcionais/25 grupos,5 PostgreSQL reais,3 inventário,10 observador/
navegador/lifecycle e tipos Core/Studio/Members/Admin/runtime, incluindo testes.
Os7 internos CDP não são somados novamente. Inventário150 manifestos/1974 objetivos,
zero falhas; não significa que esses objetivos já foram migrados/aceitos individualmente.

Imagem [48370073732](https://github.com/informach/sistema-zero/actions/runs/48370073732)
APROVADA: todos os smokes anteriores, as10 sondas por instância com cálculo certo/errado,
análise privada, Three/Pro/regiões/isolamento e os5 casos do curador. Agora também roda
o ADAPTADOR E DRIVER DE PRODUÇÃO em stdlib, Turtle, Pygame Zero e Raylib2D/3D: em cada
caso o inventário coincide com a captura direta, parada/destruição são confirmadas e
o programa original com raise sentinela permanece sem execução/materialização.

O primeiro ensaio48367546626 não é aceite: bloqueou no primeiro arquivo da porta de
escrita de QA, antes de executar o produtor. A correção5aaa39d0cb usa a mesma escrita
em fluxo verificada pela análise privada, sem aumentar deadlines. Tipos das fixtures
(Request de entrada/sobrecarga de escrita) também foram corrigidos nas fronteiras,
sem casts/supressões. A porta Docker lê o relatório protegido pelo contêiner;
[Docker cp](https://docs.docker.com/reference/cli/docker/container/cp/) preserva a
permissão e cria a cópia com o dono do destino, sem trocar o UID do processo testado.
Nenhuma permissão do arquivo de produção foi relaxada.

SDK candidato oficial permanece único,131 arquivos, incluindo Pinta:
`2685ec7d638cf4ae39137abd5872ab0a64f141ca5f11a86d596273bbab64a6d2`.
Perfil gerado em48366430868, reconferido no CI final:
`0ab1ce91bb8c712988f55ea13d92eb1b163d437b1ecfdb285738a16a304c6d7f`.
Artefato `studio-runtime-image-5aaa39d0cba93dec07576b43a2bf59ffb24fcd32`,510988770 bytes.
Digest do artefato GitHub (não ID Docker):
`sha256:b1e7967e464fb29dc3afe3dfc6aa1e3cc68e629bb39fbbe37b2734c6fda029db`.
A imagem grande NÃO foi baixada. Apenas contratos/recibos pequenos no D:, Biome/diff
locais leves. Nenhum teste, compilação, contêiner, geração ou processo pesado local.

Limites que continuam abertos: consumidor Members com seleção/união correta dos
imports SDK dos snapshots (distinguindo módulos próprios e preloads), caminhos de
objetos/sprites e injeções tardias, matching/fluxos/conceitos JS/Python, julgamento
em todos os destinos, migração com backup/CAS e medição integral/meta15s. O serviço
não é ativação do motor, admissão de todos os SDKs históricos nem aceite hospedado
após integração. Sem integração/deploy, catálogo/critério/projeto/progresso/recompensa
alterados. A implantação e o aceite da fonte integrada seguem sendo gates futuros.


Reconferência nativa Python na mesma fonte:
[48372379476](https://github.com/informach/sistema-zero/actions/runs/48372379476) APROVADA.
Mantidas as provas nativas de vínculos/namespace/projeção,18 casos internos do curador,
7 contratos de preparação/projeção,28 casos de registro de módulos e os controles
anteriores de execução/resultado errado. Não recontar os testes internos como casos
Bun adicionais. Todos os quatro gates finais estão concluídos com sucesso na mesma
fonte; rodadas anteriores com falha/cancelamento não substituem esses aceites.


## Consumidor privado de namespaces — 10/12/2026

Fonte de qualificação: `e8106d5aa6ab39dfc1249c0392e905b24bd1b66b`, branch isolada
`feat/objectives-complete-20261206`. Sem rotas/ativação ou dados de usuário alterados.

- Matriz [48509581458](https://github.com/informach/sistema-zero/actions/runs/48509581458)
  APROVADA:1075 funcionais em25 grupos,5 PostgreSQL reais,3 inventário,
  10 provas de observador/navegador/ciclo de vida e tipos de Core, Studio, Members,
  Admin e studio-runtime, incluindo o projeto de testes do executor. Os7 cenários
  internos CDP não são somados novamente. Inventário:150 manifestos/1974 objetivos;
  zero falhas não equivale a migração dos critérios nem reconciliação do banco vivo.
- Focal [48509583062](https://github.com/informach/sistema-zero/actions/runs/48509583062)
  APROVADO:14 contratos Core de namespace,26 contratos Members,21 de fontes/SDK
  e18 de isolamento/ingresso, total79 em4 grupos. Além disso,2 wrappers Bun usam
  workerd/RPC/SQLite reais: os5 cenários de fontes e7 de SDK anteriores preservados.
  Tipos Core/Members/runtime e runtime.test aprovados. Transporte SDK controlado
  nessas provas não comprova semântica nativa do Python.
- Python nativo [48509370501](https://github.com/informach/sistema-zero/actions/runs/48509370501)
  APROVADO com os mesmos arquivos Core/Python/QA da fonte final (a fonte do run é
  aeffd2e4b3; as alterações posteriores foram captura do requisito no Members e
  perfil gerado). Mantém53 projetos/109 relatórios/53 execuções próprias isoladas,
  mais8 controles do protocolo de descoberta sobre esses grafos:4 demandas explícitas
  SDK e4 controles próprios. O contrato SDK desses8 controles é da fixture; curadoria
  real é a prova separada da imagem. Demais controles nativos anteriores preservados.
- Perfil gerado remotamente em48509368609 e conferido pela matriz final:
  `2a3d70441df8f24c923c9d0cdcc0fb844c179a082401dda2f4f9d8b7c0d53126`.
- Imagem Linux [48509586337](https://github.com/informach/sistema-zero/actions/runs/48509586337):
  APROVADA. Todos os smokes anteriores preservados (Python, módulos próprios,
  inspeção/compilação privada, projetos/objetivos3D, região, erros e isolamento).
  Curadoria SDK direta +adaptador/driver de produção em6 casos:stdlib, namespace
  próprio, Turtle, Pygame Zero e Raylib2D/3D; parada/remoção confirmadas. O sexto caso
  usa pasta própria com filho-fonte sentinela; somente o bootstrap é materializado
  e nenhuma fonte do aluno/modelo/filho é executada. O namespace e a função importada
  por valor são projetados com o inventário real. O job opcional de SDK histórico
  não foi solicitado; não se declara nova qualificação de versões históricas.

A nova conexão preserva pins/revisões distintos, solicita somente namespaces
alcançados, diferencia import de valor de import de submódulo e conserva um lease
conjunto de fontes/SDK. Saídas incluem digest do mapeamento; atestar um objeto
alterado ou aposentado por expansão é recusado. Cancelamento durante captura,
revogação e repetição de ACK perdido das duas limpezas têm provas específicas.
Não usa `providedModules` como catálogo da stdlib nem executa inicial/solução.

Falha inicial registrada: a prova concorrente c6979f097f usava matcher Bun antes de
liberar o latch e terminou por timeout; f84596f325 passou após observar a Promise
sem matcher antecipado. Não houve aumento de prazo. Revisão adicional serializou
atestação/expansão e corrigiu o cliente de fontes para permitir repetir limpeza
cuja confirmação falhou; ambas estão cobertas na fonte final.

**Desempenho continua pendente.** SDKs são capturados por snapshot, com união
incremental dos imports e reaproveitamento da sessão quando o pedido não cresce.
Pode haver vários arranques. Antes de ativar, consolidar capturas por contexto
comprovadamente compatível, fechar identidades comuns e medir o percurso completo.
Pin sozinho não é chave suficiente: configuração, entrypoint, extensões, lock,
topologia e preloads também contam. Não reatribuir revisão/comprovante de um
snapshot a outro para fabricar cache. Este lote não demonstra a meta de15s, não
migra critérios e não completa objetos/sprites, injeções tardias ou julgamento.
QA pesada permaneceu exclusivamente no GitHub; no computador, somente edição,
Biome/diff exatos e leitura de contratos/recibos pequenos no D:.


Recibo da imagem deste lote: `studio-runtime-image-e8106d5aa6ab39dfc1249c0392e905b24bd1b66b`,
511051265 bytes; SHA do ZIP de artefato GitHub (não ID Docker/tar interno)
`sha256:a0d7965f205cc589d167ed46c32c912368b204bef4a784a9982b87d0d0e7b77f`.
SDK candidato oficial único,131 arquivos/Pinta, manteve
`2685ec7d638cf4ae39137abd5872ab0a64f141ca5f11a86d596273bbab64a6d2`.
Recibos SDK(232646 bytes compactados) e SQL/RPC pequenos preservados em
`D:/sz-jornada-hotfix-20261206/output/objectives-namespace-service-20261210/`.
Nenhuma imagem pesada baixada localmente. Matriz, focal e imagem concluídos com
sucesso na mesma fonte final; perfil gerado no GitHub e conferido nessa fonte.
O lote está qualificado isoladamente, sem integração/deploy/alteração de dados.


## Reuso exato de capturas SDK — alavanca1,10/12/2026

Implementação isolada em5a99125c317b7094ecd356a363104eb68cc1fe53. Antes de alterar o
consumidor, mediu-se o SDK real: exec=26120,183ms de27067,200ms médios(96,50%).
Impacto4×confiança5/esforço2=10. Alavanca única: memoizar requestSha256 canônico dentro
da análise privada, incluindo contexto/curador, alvo INTEIRO e imports ordenados.
Não há cache global entre contas, nem reuso só por SDK/revisão, nem cache de nota.

O pool retém até o número de inputs(até3), incluindo ociosos. Evicção só sem consumidor,
com retirada confirmada antes de nova admissão. SDKs já foram destruídos no sucesso;
retenção é só inventário/lease de comprovante. Atestar e autorizar novamente no hit.
Imports/mapeamentos são por ID; uma expansão não aposenta o irmão que ainda depende
da captura imutável anterior. A retirada conjunta inclui também entradas ociosas.

Escopo do ensaio:3 snapshots COMPLETAMENTE idênticos, resolução sequencial, compilação
compile-only REAL no SDK feita uma vez à parte, transporte/auth/autoridade dos recibos
em portas de QA controladas. Capturas pelo adaptador/driver de produção, sandbox
Linux CPU1/memória1GiB/rede externa bloqueada e parada/destruição confirmadas.
Não mede JWT/Gateway/SQL hospedados, login, rede do aluno ou o tempo público de
“Verificar projeto”. É cenário de duplicação máxima, não distribuição dos cursos reais.

| Medida(10 amostras após3 aquecimentos) | Baseline | Candidata |
|---|---:|---:|
| Capturas por amostra |6 em todas |2 em todas |
| p50 empírico |26888,802ms |9392,727ms |
| p95/p99 empíricos(nearest-rank,10 amostras) |28191,782ms |9577,250ms |
| Média total |27067,200ms |9417,739ms |
| Média de execução SDK |26120,183ms |9004,280ms |
| Média de escrita |375,648ms |128,612ms |
| Média de limpeza |69,310ms |25,062ms |
| Throughput |0,036945/s |0,106183/s |
| RSS máximo observado do processo pai |255545344 bytes |264531968 bytes |

Redução de65,07% no p50 e66,03% no p95 deste cenário. RSS observado aumentou8986624
bytes(aprox.3,52%); não alegar ganho de memória. Não é pico interno do sandbox e não
é SLO de produção. Limite lógico de capturas continua no orçamento anterior deaté3.
Sem inferência de estabilidade estatística/população a partir dos10 dados de CI.

[Baseline48514589968](https://github.com/informach/sistema-zero/actions/runs/48514589968)
APROVADO, fonte80b1cd8d2e45ee407c135b3a625bee866623966c.
[Comparação48516587839](https://github.com/informach/sistema-zero/actions/runs/48516587839)
APROVADA, fonte5a99125c317b7094ecd356a363104eb68cc1fe53. Harness e adaptador de QA são
os mesmos blobs dos dois lados, respectivamente7226859415e060273e4c5aca1b4cc36ea299fa99
 e915f30f1c7b56438d9e88064a3aad9499f1674e4. O próprio script conferiu:
- SDK `2685ec7d638cf4ae39137abd5872ab0a64f141ca5f11a86d596273bbab64a6d2`;
- revisão `ce43e100bbd65771acfb32d1518f86d8114e925bdbb9d18b438e3782244d2caf`;
- golden `afb66a31df091f513aff9dbdffaeda832c17280f709de3842052e2b1e4b840a2`.

Golden conserva cada input, módulos, consultas, contexto de execução original,
origens, storage e valores. Só exclui nonces/digests opacos dos recibos. Ordem de
imports/união por ID e empates preservados; nenhum float/RNG de programa alterado,
nenhuma fonte executada/reescrita. Todos os SDKs de todas as amostras limpos.
A imagem original/evidências são48509586337(e8106d5aa6); checksum do tar conferido
no runner antes do load e SHA da distribuição conferido antes do benchmark. O job
image não foi solicitado nesses dois runs(curation_only); NÃO são builds/imagens novas.

[Focal48516589511](https://github.com/informach/sistema-zero/actions/runs/48516589511)
APROVADO:14+31+21+18=84 contratos em4 grupos,2 wrappers workerd/SQLite e tipos
Core/Members/runtime/runtime.test. [Matriz48516592349](https://github.com/informach/sistema-zero/actions/runs/48516592349)
APROVADA:1080 funcionais/25 grupos,5 PostgreSQL reais,3 inventário,10 provas de
observador/navegador/ciclo, tipos dos5 pacotes e runtime.test. Não somar de novo
os casos internos SQL/CDP. Inventário 150/1974 intacto, não equivale a migrar os critérios.

Os5 testes de reuso/limite foram rodados vermelhos antes da mudança(f8e70e29d2,
focal48515906814), com26 contratos Members anteriores verdes. A candidata passou
os5, incluindo4 variantes de separação(ID/revisão/pin/pasta), reuso de apenas inicial/
solução, preservação do irmão em expansão e evicção limitada/limpeza. Demais controles
de revogação, cancelamento e ACK perdido mantidos. Falha inicial do harness64a36945a2
foi um import não resolvido no pacote runtime, corrigido em80b1cd8d2e sem casts ou
dependência nova de produção; run48513485556 cancelado antes de medir, não aceito.

Resumos pequenos no D:/sz-jornada-hotfix-20261206/output/objectives-sdk-pooling-20261210/.
QA pesada toda no GitHub. Sem imagem pesada baixada localmente, sem deploy, dados,
projetos, progresso ou recompensas alterados. Rollback: revert5a99125c31. O consumidor
tem uma única implementação, sem flag/caminho antigo de fallback. Identidades entre
módulos/APIs, objetos/injeções tardias, fluxo/conceitos, julgamento/destinos e migração
continuam pendentes. A meta15s e o ganho público integral NÃO estão qualificados.


## Ligação de papéis a sondas, candidata de10/12

Fonte funcional fde528fdccf732a91edef9a5160803c6b274cb76. A checagem estrutural
48527650603 passou1091 testes em25 grupos, mais inventário e PostgreSQL. O run de
push não executa os tipos globais/observador: esses dois jobs foram explicitamente
pulados pelo contrato do workflow. Matriz COMPLETA solicitada em48527972886;
aguardando concluir antes de registrar aceite.

Fonte do novo lote de produção c6906c9a18df495438451f8e4b5fba19682495e1. fde528fdcc
altera apenas o teste de transporte: desfaz alias da estrutura controlada entre
inputs e acrescenta lote, mutação após início e ambiguidade. A primeira falha de
contrato não foi ignorada: mesmo objeto de fixture fazia a edição da referência
sobrescrever o nome do learner. Guarda de release opcional na fixture Core corrigiu
a falha inicial de tipos. Nenhuma regra de resolução foi relaxada para esses testes.

Novo perfil gerado remotamente em48524911172 e reconferido em48526909939:
434c2445f7576a33b9be7f8908e6ae63aacad5e0df3bd4e51a163519a0a052c0.
Gerados da cena e bundles não mudaram; o fingerprint mudou pelas fontes novas do
Core. O ensaio nativo48526910062 passou:53 projetos/109 relatórios/53 execuções
isoladas, com os contratos novos. Imagem c6906c9a18 em48526909424 ainda em ensaio.

Não é uma medição nova de desempenho. O ganho p50/p95 acima é da alavanca anterior,
em alvos integralmente idênticos e sem estas sondas novas. O preparo agora percorre
cada endereço com trace O(path), confere snapshot/SDK uma vez por lote e evita
repetir o percurso por prefixo/objetivo. Isso é estrutura do algoritmo; latência
pública e meta15s ainda exigem medições próprias no fluxo final.


Aceites finais deste lote: focal48527650471 e matriz completa48527972886 APROVADOS
na fonte fde528fdcc. Focal95 contratos(20+36+21+18),2 wrappers workerd/SQLite e tipos;
matriz1091 funcionais/25 grupos,5 PostgreSQL,3 inventário,10 observador/navegador/
ciclo,5 pacotes tipados e runtime.test. Contagens internas não duplicadas.
Inventário150 manifestos/1974 objetivos mantido, não equivale a migrar critérios.

Imagem48526909424 APROVADA na fonte funcional c6906c9a18, SDK2685ec7d… preservado.
Ponte real com3 snapshots compilados sem executar, curadoria só SDK e programa
learner original:2 controles/6 observações, soma correta aceita, substituição por
subtração recusada; valor7 e cópia0 conferidos por asserções. RunId verificado antes
do julgamento; referências protegidas nunca materializadas no observador. Limpeza
de compilador/curador/observador confirmada nos2 recibos pequenos baixados no D:.
Artefato da imagem511005554 bytes, digest ZIP GitHub(NÃO imageId/tarSHA)
sha256:8814268d3d733669355de35a5984d57b4f8e605d5a573655b2f7ce9ebb29d909.
Nenhuma imagem/compilação/teste pesado local. Nenhuma implantação ou escrita em dados.
O ensaio novo não mede latência pública nem o pipeline hospedado completo.


## Imports de valores/funções,10/12

Implementação d857c006fa4ecb7fbc89600be6a039d56b9dc98b, smoke ampliado
9550fcea3da1eb00ad441ea0ff995e06eb793ac2. Teste publicado antes emf291987423:
matriz48530156085 registrou1 falha esperada(alias válido ainda recusado) e37
contratos Members verdes; tipos pendentes do commit de teste foram cancelados
após registrar a falha, não são aceites. Controles negativos não foram relaxados.

Focal48530847224 APROVADO na implementação:100 contratos(20+41+21+18),2 wrappers
Bun com workerd/SQLite e tipos Core/Members/runtime/runtime.test. Matriz COMPLETA
48531299205 APROVADA na fonte9550fcea3d:1096 funcionais/25 grupos,5 PostgreSQL
reais,3 inventário,10 observador/navegador/ciclo e5 pacotes tipados+runtime.test.
Inventário 150/1974 intacto. Não contar novamente os casos internos SQL/CDP.

Casos novos: nome de import renomeado, API diferente, aliases ambíguos apesar de um
ter nome do modelo, alias canônico exportado pelo SDK, declaração própria renomeada
com cópia importada, referência que expande seu SDK sem trocar o do learner.
O resultado sela dependências de SDK das referências e deixa de ser aceito se uma
for substituída. Essas provas do consumidor usam transporte/compilador controlados;
a prova de SDK/navegador real passou no smoke da imagem48531304829.

Sem medição nova de latência. Índices são preparados por lote: arquivos/módulos,
raízes/declaradores e candidatos por identidade, sem scan objetivo×binding. Reuso
de captura permanece restrito ao pedido integralmente idêntico. Uma referência
com ID/revisão diferente mantém curadoria própria; não estender o ganho anterior
a esse cenário. Meta15s e percurso público continuam gates antes da integração.
Perfil434c2445… e distribuição2685ec7d… não mudaram; sem geração/contêiner pesado local.


Imagem48531304829 APROVADA na fonte9550fcea3da1eb00ad441ea0ff995e06eb793ac2.
SDK2685ec7d…/perfil434c2445… preservados. Smokes anteriores mantidos, mais2 controles/
10 observações da ponte: valor7/cópia0, função correta/errada no helper, API SDK com
alias, cópia de função no main que conserva soma5 mesmo após substituição no helper.
Esperados ficam no host; julgamento usa o runId verificado. Referências só compiladas,
nenhum programa protegido no observador e todos os processos/sandboxes limpos.

Recibos pequenos em `output/objectives-namespace-probes-20261210/import-receipts`.
Artefato de imagem511035516 bytes, digest ZIP GitHub(NÃO imageId ou SHA do tar)
sha256:2208603c42539130755f5efffd106b46f49858570d69b0146a70f830ebec7682.
Não baixada a imagem localmente. Tipos/testes/banco/observador da matriz completa
48531299205 passaram, assim como os contratos/SQL/tipos de referências48530847211.
Somente documentação mudou depois desse código qualificado. Sem implantação,
migração ou alteração de dados; nova medição de latência pública continua pendente.


## Arquivos por papel e histórico de imports,10/12

Fonte qualificada `8afd19526f8275566686219cb4798c08b6028da9`. Focal48541641144
APROVADO:114 contratos(30+45+21+18),2 wrappers workerd/SQLite e tipos. Matriz completa
48541697465 APROVADA:1110 funcionais/25 grupos,5 PostgreSQL,3 inventário,10 provas
observador/navegador/ciclo e tipos dos5 pacotes+runtime.test. Não duplicar contagens
internas SQL/CDP. Inventário 150/1974 preservado, sem migração de critérios.

Imagem48541702346 APROVADA: smokes anteriores mais4 controles/20 observações,
entrypoint/helper originais ou renomeados e função correta/errada. Cada cenário
compila3 snapshots e cura o SDK original de cada input sem executar suas fontes;
só learner materializado no observador. Valor7/cópia0, API SDK e cópia de função
mantêm veredictos esperados. Todos os sandboxes/processos encerrados e destruídos.
Corpus nativo48541777130 também APROVADO(53 projetos/109 relatórios/53 execuções).

Perfil `d3975575fd285773250f6e3627eecbe04fd4ce85e9d9fe6dbacf0bcd3ce55cee`;
SDK `2685ec7d638cf4ae39137abd5872ab0a64f141ca5f11a86d596273bbab64a6d2` preservado.
Artefato da imagem511005487 bytes, digest ZIP do GitHub(NÃO imageId ou SHA do tar)
`sha256:5824863cc6325e5dcf8530dceb683cb9844d0e310e86fcd9f6da1f244f088e01`.
Só recibos pequenos no D:, nenhuma imagem pesada ou teste/compilação local.

A revisão preservou o teto conjunto do namespace(1024), incluindo512 módulos do
inventário SDK mais fontes próprias; teste vermelho antes do conserto em2bac.
Histórico star agora é proporcional aos imports, não ao número de exportações:
100 imports de256 nomes geram100 registros. O primeiro teste estava com flags
incompletos de fatos e falhou em Zod; essa falha foi descartada como prova. A matriz
48541697465, com fixture válida, confirmou o negativo no namespace ba42b193… pelo
limite em recordImport e o positivo no código atual, restaurado byte a byte antes
de conferir o perfil. Nenhuma implementação antiga fica no produto.

Não é benchmark de latência. Root é relacionado pela configuração sem iniciar
curadoria extra das referências; arquivos não raiz podem exigir os3 SDKs, com
leases/contextos distintos. Não estender o ganho de reuso exato anterior a esse
caminho. Ainda faltam consolidação qualificada de arranques, percurso público e
meta15s. Sem implantação, migração, mudanças de projetos/progresso/recompensas.


## Imports canônicos e pacotes reais,10/12

Fonte de imagem/matriz `41a78d5675a67216125371391508be342c74bf86`.
Focal48547704612 APROVADO:123 contratos(38+46+21+18),2 wrappers workerd/SQLite
e tipos Core/Members/runtime/runtime.test. Matriz48549141380 APROVADA:1119
funcionais/25 grupos,5 PostgreSQL,3 inventário,10 observador/navegador/ciclo
e5 pacotes tipados+runtime.test. Inventário 150/1974 preservado, sem migração.

Dois testes novos foram publicados antes da implementação emc6bd14d188: o Core
falhou somente no vínculo dos inicializadores iguais (30 anteriores verdes);
Members somente nos wrappers de mesma forma distinguidos por imports (45 verdes).
Não recuperamos assinatura nominal para passar o corpus nativo: o harness foi
atualizado para fornecer metadata SDK CONTROLADA explicitamente. O gate nativo
48548239980 passou; essa metadata não substitui a prova de SDK real abaixo.

Imagem48549147993 APROVADA:4 cenários/28 observações, wrappers, imports de worker
em pacotes reais com __init__.py vazio, nomes/ordem diferentes e entrypoint
renomeado. A sonda localiza primeira/segunda pelos imports; ambas são corretas
nos4 cenários. Helper errado recusado nos2 controles negativos, aceito nos2
positivos; API SDK e cópia importada conservam o resultado. Compilação dos3
snapshots não executa programas protegidos. Somente learner no observador,
todos os compiladores/curadores/observadores encerrados nos4 recibos. Imagem
48548244799 foi cancelada antes do aceite para incluir os pacotes nessa prova.

Perfil `8c422b15021c758d8adf54d162faad2d52e4ed1d2637bfc5c0fd6f7eade454ba`
gerado no GitHub48547319610. SDK2685ec7d… preservado. Artefato remoto511006625
bytes; digest ZIP GitHub (NÃO imageId/SHA do tar):
`sha256:6d5059f46e12974027ab68ff87503d120e41bdd867fd2c044e613c76b44528a8`.
Só4 recibos pequenos no D:, nenhuma imagem ou execução pesada local.

Sem benchmark novo: resolver assinaturas com imports pode exigir curadoria
por referência. O ganho anterior do pool de pedidos idênticos não se aplica
automaticamente a esse caminho. Arranques compatíveis, latência pública e meta15s
continuam pendentes; não declarar melhoria de tempo com base na correção funcional.
Sem implantação, integração ou alterações de projetos/progresso/acessos/recompensas.


## Caminhos de membros próprios e preparação privada,10/12

Core de9758ac39cc com perfil gerado no GitHub48554948018:
`f07cfc2623f4b5f4f4b33c44a372445739970fbb38bd37974a539df1111c718c`.
SDK original2685ec7d… intacto. O resolvedor indexa slots uma vez por módulo,
separa storage de valor e não carrega módulos/objetos para adivinhar caminhos.
Alias/membro, entrypoint, arquivo helper e módulo filho podem ser renomeados
quando os papéis comprovam uma correspondência única. Não normaliza ainda os
atributos dentro do shape de funções; objetos/SDK/namespace como intermediários
e ambiguidades permanecem indisponibilidade técnica, nunca erro do aluno.

TDD Core emdce270c0b5/48553308693:2 falhas esperadas nos caminhos novos e42
verdes. Após implementação,3 controles adicionais cobrem modelos conflitantes,
caminho ausente no modelo inicial e duas instâncias do mesmo arquivo; snapshot
de membros é destacado. D406 detectou perda de narrowing nos tipos, corrigida
sem casts em9758. Corpus nativo48554949329 aprovado nessa fonte.

Preparação Members em9451c7706e: receitas copiadas antes de await, declarações
raiz deduplicadas, mapping/sondas e SDKs dos modelos selados, comprovante adulterado
recusado. A primeira edição67c tinha erro de parse e foi descartada como prova.
O negativo correto83d4630b75 em48555796091 mostrou48 Core verdes/47 Members
verdes e1 falha esperada no percurso novo. Candidata9451: focal48556435810
registra135 contratos verdes (48+48+21+18) e2 wrappers SQLite/workerd. Estrutura
48556433755:1131 funcionais/25 grupos;5 PostgreSQL,3 inventário e10 observador/
navegador/ciclo aprovados. A imagem48555234043 foi aprovada. Os tipos detectaram retorno demasiado amplo
para as sondas no Members; emdd2eb1ee93 ele deriva do tipo real da fábrica,
sem mudar testes nem usar casts. Focal48557875591 e matriz48557874817
APROVADAS emdd2eb1ee93, incluindo todos os tipos finais.

A imagem usa o Core de b93d65665f, idêntico ao de9451; o novo método Members
não muda o SDK/driver. Comprovou4 cenários/32 observações, incluindo módulo filho
renomeado worker→motor, percurso de3 donos e função errada no storage original.
Só learner executa; modelos são apenas compilados e esperados ficam no host.
O transporte Members desses contratos é controlado; a prova nativa do Core
na imagem é separada, não é aceite público/hospedado do serviço integrado.

Não é benchmark. Curadorias das referências podem continuar adicionais; o reuso
exato anterior não prova latência deste percurso. Meta15s, consolidação de
arranques e medição pública continuam obrigatórios antes da ativação completa.
Sem testes/compilação/contêineres pesados locais, migração ou implantação.


Os4 recibos nativos de48555234043 foram inspecionados:8 observações cada,
caixa.moeda/juntar e conjunto.worker/motor.work; membro do pacote, wrappers,
API SDK e cópia importada corretos em todos os cenários. Função errada no mesmo
storage recusada nos2 negativos, aceita nos2 positivos. Todos os processos/
sandboxes confirmaram encerramento. Apenas recibos pequenos no D:, sem tar.
Artefato remoto511024572 bytes; digest ZIP GitHub(NÃO imageId/SHA do tar):
`sha256:2339319380d474b38f3549744e519de01173ca9e92c2f66ea19ad32afcadb9fc`.


Aceite final da preparação privada: `dd2eb1ee933b3ec09af7a43196c8059273a112a0`.
Focal48557875591 APROVADO:135 contratos(48+48+21+18),2 wrappers workerd/SQLite
e tipos Core/Members/runtime/runtime.test. Matriz48557874817 APROVADA:
1131 funcionais/25 grupos,5 PostgreSQL,3 inventário,10 observador/navegador/
ciclo e5 pacotes tipados+runtime.test. Inventário 150/1974 intacto. Não contar
novamente os casos internos SQL/CDP. Imagem48555234043 usa o mesmo Core/SDK/
driver, sem alteração deles após seu aceite. Sem implantação ou benchmark novo;
a preparação do serviço ainda depende de aceite hospedado ao integrar o motor.


## Atributos vinculados nas assinaturas Python,10/12

Fonte de qualificação d6e7b26ba3 (produção de códigoce91 +controles38698).
O compilador emite tabela nativa de acessos e tokens separados, sem reescrever
fonte nem texto dos hashes. IDs, raízes/escopos/modos e limites são validados.
Origem vem do namespace/SDK e papéis; locais/objetos opacos não recebem
assinatura nominal. Perfil de arquivo sem prova de acessos não usa esses IDs
como âncora. Original execution pin e fonte/progresso dos alunos preservados.

Negativo correto178d em48561155223:16 testes nativos verdes/2 novos recusados
por ausência de accesses. As falhas de tipos anteriores6c/771 no matcher de
fixture não são evidência do extrator. Leitor48560468967:66 verdes/1 falha
no contrato novo. Corpus nativo48562859405 APROVADO após implementação, com
função diferenciada pelo membro renomeado no helper. Modelo só compilado.

Focal48562859495 APROVADO:144 contratos(55+50+21+18),2 wrappers workerd/SQLite
e tipos. Matriz48563040952 APROVADA:1142 funcionais/25 grupos,5 PostgreSQL,
3 inventário,10 observador/navegador/ciclo e5 pacotes tipados+runtime.test.
Inventário 150/1974 intacto; não duplicar casos SQL/CDP internos. Perfil gerado
no GitHub48562352964:
`886467ce575c182f426c00297672420d6646eae3dfca5722c4f56614498bf718`.

A imagem48563301560 foi APROVADA com36 observações/4 cenários. A prova
original-sdk já passou, com6 recibos no pin2685ec7d… preservado:5 ambientes
e topologia. Tar/contêineres apenas no GitHub. Não é benchmark novo nem aceite
público/hospedado; meta15s e consolidação de arranques continuam pendentes.


Aceite da imagem48563301560 nos dois jobs: SDK candidato4e308c9f… e SDK anterior
2685ec7d… preservado. Os4 recibos de namespace foram inspecionados:9 observações
cada; work→fazer no pacote/módulo renomeado, math.sqrt por alias de módulo e
mesmo storage depois de substituir a função. Soma, primeiro wrapper e membro
direto errados recusados nos2 negativos; aceitos nos2 positivos. Segundo wrapper,
SDK API, wrapper sqrt e cópia anterior corretos em todos os controles. Compilador,
curador e observador encerrados; somente learner executado, modelos só compilados.

SDK candidato `4e308c9fb1e3c658185368149f5e757e8cef4091a9b5f32bc0d718e2fd0d15d1`.
Perfil886467ce…; artefato remoto511036349 bytes, digest ZIP GitHub (NÃO imageId/SHA
do tar): `sha256:89175aa9f94517490f7f1cc2fc3942200887ff0e0dc3280bc88b41930ccfce48`.
Somente recibos pequenos em output/objectives-bound-members-20261210; nenhum
processo pesado local ou alteração de pin/dados de projetos. Sem medição nova de
latência, implantação ou aceite público/hospedado do motor completo.


## Handles de sprites em storage próprio, 10/12

Código produtivo e36f0fa3ce, fixture de funções restaurada em 34a40898e9 e
contratos remotos importados em 836a1bfb08. Perfil:
`90fdf354b5e179cb75efc6a0ad6e645199fc8a7c6fb9f36a58da7a4ed961cee6`.
A receita projectSprite conserva endereço/hash/instância de módulo, requer
capacidade no SDK original e não percorre propriedades de objetos. Um handle
de tipo não comprova renderer/posição/movimento nem aprovação pedagógica.

Negativo correto 1497/48569029966: 28 testes nativos de módulo verdes e 2 novos
recusados por tipo de sonda não suportado; a falha de tipos anterior ae2 é de
fixture, não comprova o caso. Após implementar, 31 testes nativos passaram. O
ensaio e36 também expôs uma asserção antiga trocada indevidamente; restaurada
em 34a, corpus 48570771462 aprovado. Novos testes conferem storage mutado,
cópia, erro de endereço, adaptador ausente, retenção/GC, 512 objetos e colisão.

Focal 48570094783 APROVADO: 146 contratos (56+51+21+18), 2 wrappers workerd/SQLite
e tipos. Estrutura 48570965746: 1145 funcionais/25 grupos e gates de banco/
inventário/observador e tipos finais APROVADOS. Imagem 48570971550 falhou antes
da execução dos sprites: o pedido de curadoria da fixture listava só math,
embora o cenário importe turtle. A guarda recusou corretamente o módulo sem
prova; dc30549f5c inclui turtle na lista explícita, sem mudar o motor.
Imagem 48573781196 APROVADA para 44 observações/4 cenários com Turtle real.
O job original-sdk 149238596665 passou no artefato 4e308c9f… preservado,
baixado/carregado só no GitHub; esse aceite independe da correção da fixture.

Aceite final: [48573781196](https://github.com/informach/sistema-zero/actions/runs/48573781196),
fonte `dc30549f5c4f2b207311ca613bf629e8c4586eb6`. A diferença para 836a1bfb08 é
apenas a lista de imports da fixture. Quatro recibos/11 observações cada:
sprite atual/cópia com o mesmo handle nos dois positivos; dicionário recusado
e cópia real preservada nos dois negativos. Nomes de arquivos, pacotes e membros
renomeados permanecem cobertos. Os nove controles anteriores por cenário
conservaram seus resultados. Modelos apenas compilados; compilador, curador e
observador encerrados. Sem medição nova de latência ou aceite hospedado.

SDK candidato: `077bcbfc75b0162fb6e4e30874953fa28c478328fa5055c5e0b52c43399ebd7a`.
Curadoria candidata também aprovada: seis recibos, cinco ambientes e topologia.
O SDK anterior 4e308c9f… ficou intacto e sua curadoria passou na rodada 48570971550.
Recibos pequenos em `output/objectives-sprite-handles-20261210`.
Artefato remoto da imagem: 511013800 bytes; digest ZIP GitHub (não imageId/SHA tar)
`sha256:7be5ac456e79e0acf1341e88fec93f44f7c55b4a3aa1d33e9e679c922b7df5e4`.
O tar e a distribuição pesada nunca foram baixados na máquina local.

A sonda requer ligação posterior ao frame e aceites de Actor/pygame ao ampliar
o uso. Objetos/locais, conceitos/fluxos, julgador/destinos e migração permanecem
gates. Não há benchmark novo, melhora de latência declarada ou implantação.


## Sprite ligado ao frame aplicado — 10/12, qualificado

Código a11b203ceb, contratos remotos de 48579335504 importados em 1df2edd6cd.
Perfil `518ca4a1c7b0f76c085150626abd9fe249ed432460c9dfdf3870ff469b0bfd01`.
Novo contrato visual com capacidade própria no SDK original, pose aplicada ou
nula e cercas de coerência/endereço. Sessão sem a capacidade recusa antes do
envio sem inutilizar as leituras antigas suportadas.

Negativo funcional em5ce2eaaea8:18 casos de sessão/pose/renderer passaram e o novo
falhou no job 149264386017 (48578211331). No job 149264375089 (48578209157),
cinco contratos Core passaram e dois novos falharam por falta das guardas.
Após implementar, o matcher da fixture escalar exigiu discriminante literal
para os tipos. Corrigido em d8e50780bc, sem alterar o produto ou o perfil.
A rodada focal anterior foi cancelada após confirmar essa falha de tipos;
não conta como aceite. A falha anterior da estrutura sem perfil atualizado
também não é falha de comportamento nem aceite final.

Matriz 48580150943 APROVADA: 1167 testes funcionais em 26 grupos,
PostgreSQL, inventário, observador e todos os tipos.
Focal 48580158710 APROVADA:166 contratos (20+56+51+21+18),
dois wrappers workerd/SQLite e todos os tipos. Corpus nativo48580153972 APROVADO.
Imagem 48579891568 APROVADA; original-sdk 149270446536 também passou no SDK
077bcbfc… preservado. Aceite visual e recibos inspecionados abaixo. Sem benchmark novo, implantação ou alteração de dados/progresso.


Admissão antecipada no Members: controle e3ff28bfbb/149276482851 confirmou uma
captura desnecessária em resolveMemberPaths antes da recusa (51 casos anteriores
passaram, um novo falhou). A guarda comum foi centralizada em 6e2b5f4a8e e
chamada antes da curadoria nas três entradas. Focal 48582050264 e matriz
48582048312 APROVADAS na fonte final. O perfil e o produtor da imagem não mudaram nesse ajuste.
Não é benchmark nem prova de ganho de latência nos caminhos suportados.


Aceite do produtor: [48579891568](https://github.com/informach/sistema-zero/actions/runs/48579891568)
APROVADO nos dois jobs, image e original-sdk. Fonte da imagem:
`1df2edd6cde148334276f1554354e2df9a451fd6`. Os quatro recibos inspecionados
contêm 21 observações cada (84 no total). Em todos, o sprite começa em 12/-4;
a mudança Python para 91/33 sem update conserva a pose anterior. Após update,
a pose passa a 91/33; fica nula ao ocultar, volta após reapresentar e fica nula
após limpar a tela. A cópia mantém o handle; o dicionário substituto é recusado.
Os controles anteriores de funções, pacotes, SDK e nomes renomeados permanecem
corretos. Compiladores, curadores e observadores encerrados; modelos só compilados.

SDK candidato qualificado, ainda sem publicação:
`d4db58ba3300876c04c8953b4b4b11989e5dacaf06ed828153098d9a86c309ac`.
SDK anterior preservado e recurado no original-sdk:
`077bcbfc75b0162fb6e4e30874953fa28c478328fa5055c5e0b52c43399ebd7a`.
Cada curadoria passou nos cinco ambientes e na topologia, com seis recibos.
Isso não estende o aceite de pose de Turtle a Actor/pygame ou Raylib.

Artefato remoto `studio-runtime-image-1df2edd6cde148334276f1554354e2df9a451fd6`,
511032566 bytes; digest do ZIP GitHub (não imageId nem checksum do tar):
`sha256:9bbede867f9ae27828524e2ebcbd04a3494f27f85ae1e3e0831f9417b3ead1cd`.
Só recibos pequenos em `output/objectives-sprite-frames-20261210`; nenhuma imagem,
compilação ou execução pesada local. O Core/runtime produtivo da imagem não
mudou depois dela: a diferença até 6e2b5f4a8e é a fixture tipada e a admissão
antecipada no Members, qualificada separadamente na focal/matriz finais.

Ainda faltam aceites específicos de Actor/pygame, objetos/raízes locais,
SDK implícito/star, fluxos/conceitos, composição do julgamento/destinos e
migração com backup/CAS. Desempenho público, catálogo vivo e integração das
stagings continuam gates. Esta prova não é um novo benchmark nem implantação.


Fonte final: `6e2b5f4a8e17ce228d7243be5f1bdada540b5719`.
Focal [48582050264](https://github.com/informach/sistema-zero/actions/runs/48582050264)
APROVADA: 167 contratos (20+56+52+21+18), dois wrappers workerd/SQLite e tipos.
Matriz [48582048312](https://github.com/informach/sistema-zero/actions/runs/48582048312)
APROVADA: 1168 funcionais/26 grupos, PostgreSQL, inventário, observador/navegador/
ciclo e tipos dos cinco pacotes+runtime.test. Sem duplicar os casos internos
SQL/CDP na contagem. Inventário 150/1974 preservado, sem migração.
O controle novo confirma recusa sem captura de SDK nas duas entradas privadas.
Biome leve nos 13 arquivos de código aprovado; nenhum teste/build pesado local.
Nenhuma promoção parcial do motor ou alteração de projetos/progresso/pins.


## Actor e pygame — proveniência de desenho, 10/12, qualificados

Negativo nativo na fonte880137ef77, run48587157197/job149296753891: pygame-ce2.5.7
real instalou e recusou a asserção de sprite nunca desenhado. O Core na fonte
0bbd606937, job149295945988/48586935462, passou56 casos e falhou no novo controle
de SDK sem evidência de desenho. O workflow48586930869 era YAML inválido e não
conta como prova funcional; a opção pip foi corrigida antes do ensaio nativo.

Implementação9ee0be3282: desenho real de grupos, preservação do retorno nativo,
posição capturada no desenho (não rect alterado depois), remoção/retorno/kill,
recusa de desenho fora da superfície de exibição, recorte total, ambiguidade e
retenção dos objetos do frame. Corpus48588486190 APROVADO, incluindo o novo
job pygame-bridge149301491154 com SDL dummy e pygame-ce nativo. Esse ensaio usa
transporte controlado e não substitui o navegador/Pyodide.

Focal48588486175 APROVADA:168 contratos (20+57+52+21+18), dois wrappers
workerd/SQLite e tipos Core/Members/runtime/runtime.test. Perfil gerado no
GitHub48588484552 e importado em8cacda863e:
`12e995c172ffaf6f51daa6a76c6bb91395e231667cf86911380220ec6875f266`.
Na primeira rodada, matriz48589661173 e imagem48589669283 ainda estavam em andamento. O smoke tem12 cenários/
252 observações; Actor usa seu loop real, sem esperar estado completed.
Não há benchmark novo nem modificação de catálogo, projetos/progresso ou deploy.


Fechamento da versão de qualificação: corpus nativo48593863040 APROVADO na
fonte6c6922a5f7, incluindo não interferência de sprites(), identidade de classe,
hash dos sprites, metadados/assinatura e retenção. O perfil remoto48593860243
confirma o mesmo fingerprint12e995c1…: a alteração final ficou na distribuição
Python imutável, cujo hash próprio será conferido nos recibos, não no hash do
validador host. Os contratos gerados foram comparados e permaneceram idênticos.

Fonte candidata91218d59b5 inclui a comparação correta das coordenadas/generação
no loop cooperativo: o contador de frames pode avançar sem mover o ator. O teste
não exige igualdade artificial de relógios entre duas observações distintas.
Matriz48595167627 APROVADA com1169 funcionais/26 grupos, banco/inventário,
observador e tipos dos cinco pacotes+runtime.test. Focal48588486175 permanece o
aceite do mesmo Core/Members produtivo (168 contratos), e o corpus nativo final
cobre a ponte Python alterada. Naquele checkpoint, a imagem48595161150 ainda estava em execução para12 cenários/
252 observações. O aceite final, após inspeção dos recibos, está registrado abaixo.

O original-sdk149305759166 da rodada48589669283 foi aprovado e seus seis recibos
foram conferidos, mantendo d4db58ba… exato em stdlib, Turtle, pgzero, Raylib2D/3D
e topologia. O rerun final não repete essa curadoria inalterada: só mudaram a
ponte candidata e as fixtures, sem trocar o SDK anterior ou o protocolo curador.
Não houve benchmark novo, integração, implantação nem mudança de dados de aluno.


**Aceite final deste lote:** fonte
`91218d59b515519f53127ad6273b336912ebc70a`. Matriz
[48595167627](https://github.com/informach/sistema-zero/actions/runs/48595167627)
APROVADA: 1169 funcionais/26 grupos, banco, inventário, observador/navegador/ciclo,
tipos dos cinco pacotes e runtime.test. Focal48588486175 APROVADA: 168 contratos
(20+57+52+21+18), dois wrappers workerd/SQLite e tipos do mesmo Core/Members.
Corpus48593863040 APROVADO na ponte final, incluindo o job pygame-bridge.

Imagem [48595161150](https://github.com/informach/sistema-zero/actions/runs/48595161150)
APROVADA. Os 12 recibos foram inspecionados: quatro por família, 21 observações
cada (252 no total). Em Turtle, posição 12/-4 passa a 91/33 após update; em Actor
e pygame, 12/44 passa a 91/80 após apresentação. Posição pendente é conservada,
ocultação/remoção produz pose nula e reapresentação restaura a pose correta.
Cópia importada continua sendo o objeto real; o dicionário substituto não vira
sprite. Arquivos/membros renomeados conservam esses resultados. Funções,
wrappers, SDK e cópias anteriores mantêm os controles positivos/negativos.
Modelos só compilados; todos os compiladores, curadores e observadores parados.

SDK candidato qualificado, ainda sem publicação:
`37269654cb36e5cc5d4e09aacaed68d232fbe6cd0e0ecc9edd4e725baa911905`.
SDK anterior recurado e preservado:
`d4db58ba3300876c04c8953b4b4b11989e5dacaf06ed828153098d9a86c309ac`.
A curadoria candidata também passou nos cinco ambientes e na topologia, com
seis recibos; pygame foi exercitado adicionalmente nas curadorias/execuções dos
quatro cenários próprios. A curadoria do anterior está no
[job original-sdk149305759166](https://github.com/informach/sistema-zero/actions/runs/48589669283/job/149305759166).
O job original-sdk do rerun final foi intencionalmente dispensado: nenhuma
mudança no curador ou nos bytes do SDK anterior depois dessa prova.

Artefato remoto `studio-runtime-image-91218d59b515519f53127ad6273b336912ebc70a`,
511046123 bytes; digest ZIP GitHub (não imageId nem SHA do tar):
`sha256:e23dfdbc56686c73d6429e9afb9adefae62f048f9035726cb9a804b31a41c9ae`.
Somente recibos/contratos pequenos em `output/objectives-pygame-draws-20261210`.
A imagem pesada, instalação pygame, execução, compilação e geração ficaram no
GitHub. Sem nova medição de latência, integração ou implantação.

**Alcance:** navegador real cobre Turtle, Actor e pygame Group; o pygame-ce
nativo cobre adicionalmente GroupSingle, RenderUpdates e LayeredUpdates,
retorno de draw, recorte total, superfície fora da exibição, ambiguidade,
retirada/retorno/kill, retenção, assinatura/metadados e não interferência dos
callbacks de enumeração/hash/igualdade. Isso não é prova de todos os pixels
visíveis ou ausência de oclusão. Blit direto, LayeredDirty e grupos customizados
continuam funcionando no jogo; sua associação de identidade não foi comprovada
para o novo avaliador. Não substituir falta de prova por coordenadas do modelo.

**Próximo gate:** objetos/raízes locais e fluxo/conceitos JS/Python, SDK implícito/
star/injeções tardias e ampliação dos caminhos gráficos onde houver critério.
Depois, composição do julgamento e leitores de todos os destinos, migração com
backup/CAS e confronto do catálogo vivo, desempenho e integração/qualificação
completa das stagings. Sem promoções parciais ou duas implementações finais do
avaliador; SDKs imutáveis compatíveis continuam sendo um assunto separado.


## Raízes locais Python — aceite nativo de 10/12

Fonte `b8afc636d7928e1c3519b6d8707bff7e1e32ee2d`, corpus
[48600681375](https://github.com/informach/sistema-zero/actions/runs/48600681375)
APROVADO: 35 casos de resolução, 17 execuções reais, quatro veredictos canônicos.
Os oito casos novos cobrem parâmetros, métodos, dois parâmetros coerentes ou
incoerentes, sombra de closure, modo de escrita, propriedade incompatível e
ambiguidade apesar do nome original. Nenhum callback de identidade de módulo é
admitido para essas raízes locais. Negativo na fonte86543d3d46/run48600296362.
A identidade alfa conserva path/mode e o vínculo léxico; não renomeia propriedades,
não observa objeto local runtime e não aprova a solução por assinatura.

A mudança exige novo fingerprint do host. O gate48600681355 recusou o perfil
anterior como esperado; a matriz/imagem novas ainda não estão qualificadas.
Geração remota automática48601077069, após incluir as fontes de produção diretas
no gatilho do gerador. Dispatch manual retorna500/erro de resposta vazia. Sem
benchmark, integração/deploy, alteração de dados/progresso ou geração local.


Passos de geração/conferência remotos de48601077069 aprovados na fonte2506f2d27e.
Perfil importado sem geração local:
`e7391370a5b9b03e8d7ef1cb2219f4a3e740975c109df6e60b18c3cd1ad2d9e6`.
Somente o JSON do perfil mudou; sete contratos runtime e dois de cena comparados
byte a byte iguais. As fontes da ponte SDK não mudaram; a distribuição candidata anterior é37269654….
O hash do próximo build ainda deve ser conferido nos recibos.
O job contracts149345767120 da fonte b8afc636d7 passou os168 contratos focais
(20+57+52+21+18); os tipos/ciclo e o resultado agregado da rodada são gates
separados, assim como a matriz/imagem na fonte já com o perfil novo.


Fonte com perfil importado210d6497470374246b9526f4f72621c79272dc98. Matriz automática
48601688727 e perfil48601688704 aguardando execução. Dispatch completo e imagem
nessa fonte retornaram HTTP500 sem criar rodada; gates continuam pendentes, sem
reaproveitar a imagem anterior como qualificação desta mudança. Trabalho isolado.


## Qualificação completa do incremento local — 10/12

Matriz [48601946676](https://github.com/informach/sistema-zero/actions/runs/48601946676)
APROVADA na fonte `ccb1a2b222f8224a7d232f696088ccef23094456`: nove jobs aprovados,
1169 funcionais/26 grupos, cinco casos PostgreSQL, três testes de inventário,
relatório150/1974 sem falhas, observador/navegador/ciclo e tipos dos cinco pacotes
mais runtime.test. Logs de structure149351183013 conferidos: zero falhas e
perfil e7391370… válido. Focal48600681918 e corpus48600681375 também aprovados
no mesmo código produtivo b8afc636d7; commits posteriores são perfil/CI/documentação.
Imagem48601946238 ainda em execução; SDK/distribuição e recibos a conferir.
Sem benchmark novo e sem integração ou implantação.


**Imagem e recibos APROVADOS:**
[48601946238](https://github.com/informach/sistema-zero/actions/runs/48601946238),
fonte `ccb1a2b222f8224a7d232f696088ccef23094456`, job149350703618.
12 cenários/252 observações conferidos, quatro por Turtle/Actor/Pygame Group.
Posições iniciais/apresentadas/retornadas, pendência de apresentação, ocultação,
remoção, cópias e nomes alternativos corretos. Controles negativos recusados;
todos os compiladores/curadores/observadores encerrados. Os seis recibos de SDK
conservam módulos/páginas/bytes/valor da candidata anterior. Distribuição exata:
`37269654cb36e5cc5d4e09aacaed68d232fbe6cd0e0ecc9edd4e725baa911905`.
O original-sdk foi dispensado nesse rerun; sua prova anterior continua separada.

Perfil e7391370… qualificado. Artefato remoto pesado
studio-runtime-image-ccb1a2b222f8224a7d232f696088ccef23094456:511040234 bytes;
digest ZIP GitHub (não imageId/tar SHA):
sha256:f9b15d590f1ddf267ec8e0f7f9e41758826a1d56a5608949a274feda27eef59e.
Somente recibos pequenos baixados; imagem, build, compilação e testes no GitHub.
Aceite do incremento isolado, sem prova nova de desempenho e sem integração/deploy.
A conciliação com a staging e o novo inventário são o próximo gate; as diferenças
de autoria de extensões e do dono de projeto no crachá escolar estão no plano.

## Base conciliada e peso da biblioteca — 10/12

Staging `a395dd944bf2a063a5173c517fce477043789251` incorporada somente à branch
isolada de implementação. Matriz completa
[48625471107](https://github.com/informach/sistema-zero/actions/runs/48625471107),
fonte `fa757f87f5`:1182 funcionais/26 grupos, cinco PostgreSQL, dez testes externos
de observador/navegador/ciclo, tipos dos cinco pacotes+runtime.test e inventário
157 manifestos/1995 objetivos. Os sete casos internos CDP não são somados novamente.
Reconciliação48624964465:95 Multiplayer JS,49 consumidores e66 Multiplayer Python.
Esse aceite funcional não demonstra desempenho ou encerramento do motor integrado.

Imagem48621650359 APROVADA na fonte executável `e4b7b3fd22`;12 cenários/252 observações
e seis curadorias por SDK atual/anterior. Distribuição candidata:
`57d920e596dff6376356b2c6f71dc3d7fc4db37bb9f3f0b4dbfb1c3de5fe10c4`.
SDK anterior d4db58ba… reutilizado pelo artefato remoto original, requalificado.
Perfil `3e421b3f7ee1262026e0563f24d32ba058dfa069dc78a3e25ff5109cfeceb15f`.
O ajuste posterior de checkScope altera somente tipos; não foi construída outra
imagem do HEAD. Detalhes dos recibos/digests no último aceite do plano.

A rodada48624964514 do diagnóstico de peso falhou antes da compilação: base antiga,
compartilhamento de node_modules e uma comparação integral de Core produziram
diff enorme/ENOBUFS. Não há medida de tamanho válida nessa tentativa.

Correção qualificada em
[48627178072](https://github.com/informach/sistema-zero/actions/runs/48627178072),
fonte `7e4dc6ec906cbf86df0df1808a7f369fbffb2422`. Referência:staging a395dd944b.
Mesmo Bun1.3.11, build browser/ESM/minificado, sem splitting; gzip nível9 e Brotli.
Duas instalações frozen independentes, sem scripts de instalação. Root package/lock
e pins Core/Studio idênticos; cada árvore resolve o Core dentro de si. Core fonte/
exports podem variar porque fazem parte da funcionalidade medida. Builds sequenciais
e recusa de artefatos idênticos mantidos. Nenhuma compilação ou instalação local.

| Biblioteca completa exportada | Staging conciliada | Candidata | Acréscimo |
|---|---:|---:|---:|
| Minificada, bytes |2332541|2929311|596770 (+25,58%)|
| gzip, bytes |578354|710548|132194 (+22,86%)|
| Brotli, bytes |425484|526862|101378 (+23,83%)|

Hashes dos bundles: referência450d4181b4143570f44838156cc1b1f993c1fa8caa8b6f60f6c74254b48f27ac;
candidata b5454221f3597346bb8b3a4d2e09796fe0c854a9bda8c5e401fab5e21a19c96b.
Artefato do relatório917 bytes; digest ZIP GitHub
`sha256:36bea57b036e92c846d7f893cd4450d9889556ca70dd28f3f978556d4c59b282`.

**Achado aberto:** custo adicional da biblioteca. Não há orçamento automático nesse
job; seu sucesso atesta o experimento, não aceita o crescimento. Inspeção estática
identificou projectCheckAuthoring→initialProjectSymbols→projectSymbolSyntax→
gerador JS/schema IR como caminho a medir. Isso ainda não atribui os bytes extras.
Localizar as contribuições e medir os chunks reais dos consumidores no GitHub antes
de decidir a separação de carregamento. Conservar validação, compilador e provas.

**Limites:** biblioteca exportada não é a página Next nem o Estúdio completo; bytes
comprimidos não medem CPU, abertura, renderização ou espera total da criança. Não
há ganho temporal demonstrado e a meta de primeira verificação3D de15s continua
pendente. Tratar esse custo antes da promoção, junto ao julgamento, destinos e
migração segura dos critérios. Não houve benchmark integral novo, integração do
motor na staging/produção nem alteração de dados, progresso ou catálogo.

### Atribuição por dependência confirmada

[48628484602](https://github.com/informach/sistema-zero/actions/runs/48628484602),
fonte `985b119af376d86aadc969cec11a694f748fe786`, APROVADO. Acrescentar metafile
nativo do Bun1.3.11 manteve exatamente os dois hashes/tamanhos da medição acima.
449 entradas na referência e545 na candidata. Maiores contribuições novas:

| Arquivo | Bytes não comprimidos atribuídos pelo compilador |
|---|---:|
|generators/js.ts|210719|
|ir/schema.ts|135783|
|three/physicsLiteRuntime.ts|33410|
|generators/expr.ts|19789|
|codecs/programming/irToCode.ts|18621|

O conjunto completo de entradas atribui2331548 de2332541 bytes na referência e
2928279 de2929311 na candidata; o restante é overhead da saída. Compressão por
arquivo não é aditiva. Nenhum desses valores é tempo de execução ou chunk real
de uma página. Isso confirma a cadeia estática a investigar, sem dispensar a
validação IR ou o gerador usado pelos projetos legados sem fonte capturada.

Relatório e dois metafiles remotos:43193 bytes ZIP;
`sha256:102666d7c1439ded52de48bf433569490f1a45c324e4e4dfa88161b79cecf8b5`.
Próxima prova: imports reais das telas/consumidores e fronteira de carregamento,
seguida do aceite funcional e de latência. Não substituir o verificador por uma
variante simplificada para reduzir o diagnóstico.

## Carregamento da autoria sob demanda — 10/12

Mudança de fronteira, sem reduzir o verificador: modelo de autoria em
projectCheckModel, fachada atual reexportada; leitores privados e transporte em
objective-projects, relatório completo carregado ao testar/simular. A API síncrona
do servidor permanece. Gerador e validação IR continuam disponíveis para executar
os testes, inclusive projetos sem script capturado. Um único modelo/avaliador.

Oportunidade medida: gerador/schema eram os dois maiores acréscimos de bytes. Impacto4,
confiança5, esforço2:score10. Ordenação, desempate, valores numéricos e aleatoriedade
do modelo/relatórios/transporte preservados; as mesmas funções foram movidas.
Comparação textual (desconta somente indentação/linhas vazias) registrada em
output/objectives-deferred-authoring-20261210/extraction-integrity.json; não é prova
funcional. Reversão do incremento de produto:git revert346731c251.

Matriz [48679589612](https://github.com/informach/sistema-zero/actions/runs/48679589612)
APROVADA, fonte `7c716617db1123c63e9338d2b94efcbe1e43fb08`:1199 funcionais/27 grupos,
cinco PostgreSQL, três testes de inventário, dez externos do observador/navegador/ciclo,
tipos Core/Studio/Members/Admin/runtime e runtime.test; perfil3e421b3f… válido.
As suites novas exercitam também modelos, seletor/padrões e o carregamento do relatório.
Fixture novo corrigido para IR/rawJS e script coerentes; o avaliador não foi alterado
para contar script gerado como código adicional da criança.

Medições da fonte346731c251 em48678710656 (relatório de bundles aprovado antes da
falha do gate separado de grafo); mesmos resultados executáveis na fonte935a74e868:

| Consumidor real de modelos do Admin | Staging conciliada | Candidata | Diferença |
|---|---:|---:|---:|
| Minificado, bytes |2249819|1953925|−295894|
| gzip, bytes |550344|473638|−76706|
| Brotli, bytes |403143|342836|−60307 (−14,96%)|

Gerador JS, schema IR e parser Babel ausentes desse consumidor, conferidos no metafile.
O bundle da biblioteca COMPLETA continua2929372 bytes/gzip710534/Brotli526888.
Não afirmar que o custo da nova análise sumiu: ele foi adiado nos consumidores que
ainda não pediram análise. O custo incremental da biblioteca completa permanece.
Esses tamanhos não são a espera do aluno ou o bundle final de uma página Next.

Chromium real [48680066371](https://github.com/informach/sistema-zero/actions/runs/48680066371),
fonte `935a74e868578cf40a45c1fc0179d61b4ac3f552`, APROVADO:

- Abrir os controles não pede o chunk do avaliador. Testar pede exatamente uma vez.
- Com chunk atrasado, a mesma parte usa o avaliador real e cumpre o objetivo esperado.
- Trocar projeto/parte antes da resposta usa o contexto novo, sem reaproveitar aprovação.
- Desmontar o componente durante a espera não gera atualização tardia ou erro de página.
- Nas quatro condições, zero requisições de execução paga e originais inalterados.

Sem mock do avaliador. O arquivo virtual do QA só monta o componente e controla os
fixtures; o código de produto não recebe métodos de teste. Os quatro recibos foram
conferidos, artefato527 bytes, ZIP GitHub
`sha256:6356e16eaa49bc9bacb90307ef948c098baf7b9f7ca83213aa4e1cb8623757a0`.

Gate final do grafo48680704226 APROVADO. O gate usa os CHUNKS emitidos:
no Bun1.3.11 as arestas de fonte podem apontar fachadas CommonJS que foram removidas.
Não ignorar aresta desconhecida como externa. O controle negativo do componente
antigo já apontou Babel/verificador no carregamento inicial; a rodada anterior parou
porque rg não existia no runner. O shell passa a usar grep para a string exata de erro.

Recibo da fonte `8a248791a1e3665a7c1548bb832f62e86a1c9371`:446 entradas em quatro
chunks iniciais, nenhum byte emitido de Babel/gerador/schema IR/verificador neles;
relatório completo em chunk adiado. Fonte anterior recusada pelo motivo exato.
Relatório final mantém os mesmos bytes e SHA256 dos bundles da implementação346731c251;
somente QA mudou. Artefato149559 bytes ZIP GitHub,
`sha256:d58d8bdcdfeb19312f81db680a76357226ef3492cad713bd0dce91fef4c55eba`.
Conferido em output/objectives-deferred-authoring-20261210/measurement-8a248791a1.

**Limites:** build Bun e Chromium não qualificam o loader Next publicado ou falha/retry
de chunk nessa distribuição. Esse aceite fica no gate final de integração. Não há
benchmark integral novo nem ganho temporal público demonstrado. A meta15s3D permanece
aberta. Testes/builds/browser somente no GitHub; localmente só edição, leitura pequena
de recibos, Git e Biome. Sem staging/produção, migração ou alteração de projetos/alunos.

## Contrato de dono antes da integração — 10/12

Matriz48689807503 APROVADA, fonte502a359a98:1209 funcionais/27 grupos, cinco PostgreSQL,
inventário157/1995, observador/navegador e tipos dos cinco pacotes+runtime.test.
Focal48689809139 aprovado em199 contratos e ciclo RPC/SQLite; referências48689809280
aprovadas em57 contratos/cinco PostgreSQL/tipos. Prova histórica confirmou a diferença
exata entre o dono privado anterior e o dono público de perfil escolar, restaurando
as fontes após o controle. O helper compartilhado preserva os dois hashes públicos
atuais e aceita accountId=null explícito, sem inventar conta nem trocar a chave do
projeto do crachá. Autoridade e revisão continuam nos callbacks atuais.

Alteração somente no Members, sem mudança de bytes de código runtime/Core/SDK.
Perfil3e421b3f… validado. Não foi feita nova medição de latência ou tamanho nem novo
build de imagem. Os resultados de peso/Chromium anteriores mantêm seus SHAs e alcance;
não constituem prova de desempenho da integração que ainda falta. Próximo contrato:
seletores verificados no pedido canônico de execução, antes de ligar o julgamento.
Sem integração/deploy, migração, mudança de catálogo/progresso ou testes pesados locais.

## Ponte canônica de seleção — 11/12, executor real qualificado

Fonte2c11d8c6a7: pedido canônico admite endereços de módulo verificados sem enviar
comparações/respostas esperadas ao programa. Normalização única no Node e no receptor
confere endereço, instâncias, casos de função e pose aplicada; identidade malformada
continua falha técnica. Exceção/tempo esgotado do programa conserva o encerramento e
os erros reais. Pedido, relatório e snapshot são capturados antes das esperas de hash.

Focal48744708406 APROVADO:28 contratos e tipos Core/runtime.test, incluindo campos
extras, mapa incompleto/duplicado, revisão/hash/arquivo/entrypoint, casos faltantes,
instância trocada, controle ocioso, valor alterado e captura durante espera assíncrona.
Matriz48744711951 APROVADA nos nove jobs:1230 funcionais/28 grupos, cinco PostgreSQL,
três de inventário, dez externos de observador/navegador/ciclo e tipos dos cinco
pacotes+runtime.test. Inventário157 manifestos/1995 objetivos, zero falhas.

Perfil ed4f5bbc6f0838496f996ccd1bf3d8a4be39f41b17a8076decf2c29f875669a9 gerado e
conferido em48744333626; importação somente dos bytes gerados no GitHub. Nova imagem
48744707169 APROVADA, fonte executável2c11d8c6a7, imagem
sha256:3c0361b39610d937559f294c04b0eeb5cfa2f7f23c998c892cfa309d17f94d7f.
Os51 recibos de missão conferem resultado esperado/observado e parada;18 usam seletores
resolvidos. Dezesseis conservam a prova; os dois programas que falharam antes de uma
observação (exceção e laço travado) conservam somente erro/encerramento. Função ausente,
retorno incorreto, exceção da função e movimento autônomo ficaram reprovados; funções
renomeadas, async/entrada, módulo carregado uma vez e movimento correto passaram.
Turtle, pgzero e pygame Group foram exercitados pelo executor canônico.
Namespace:12 cenários/252 observações; SDK:seis curadorias aprovadas. Distribuição
57d920e596dff6376356b2c6f71dc3d7fc4db37bb9f3f0b4dbfb1c3de5fe10c4 preservada.
Imagem de512313193 bytes ficou somente no GitHub; baixados apenas recibos pequenos.
ZIP GitHub da imagem cf2086094e422c9552b99d67f69ad6d0a1a346e15dcd2ad659e57b830ff777f1;
esse digest não é o ID da imagem nem o SHA do tar. Recibos de missão25450 bytes,
ZIP GitHub aa1861ba9c3ee44f7dc6e7a4b09099e6ce9fb2ff1ab0a04d53290c96332a1435,
conferidos em output/objectives-integration-20261211/mission-selection-2c11d8c6a7.
Focal inicial48744086301 expôs erro de fixture (identidade com campo extra); corrigido.
48744333582 passou os28 testes e parou nos tipos por documentos fora do checkout;
checkout corrigido no focal aprovado. Nenhuma dessas falhas foi tratada como aceite.

Controle histórico48747319999 APROVADO na fonte8c050ae1fb: o teste específico falha
com o erro exato de revisão na fonte anterior b96d4f0e73. Script GitHub-only aguarda
o processo e restaura/confere o validador atual em finally; depois passam novamente
os28 contratos, tipos Core/runtime.test e sintaxe do runner. O delta posterior à
fonte2c11d8c6a7 é somente QA/CI, sem mudança de código da imagem. Rerun automático
48747320000 cancelado em favor desse focal; não conta como outro aceite completo.

Não houve medição nova de latência pública ou ganho temporal demonstrado. A meta15s3D,
o loader Next final, a composição dos consumidores e a migração protegida continuam
abertos. Sem integração/deploy ou mudança de projetos/progresso. Nenhum processo pesado
foi executado no computador local.

## Composição privada no mesmo grader — 11/12, qualificada no contexto de execução

Fonte executável `7fcc8e1c5f`, QA atual `ba19f210cd`. A sessão privada prepara em lote os
seletores do plano canônico; o mesmo verificador executa e julga as observações reais.
A resolução de caminhos agora admite também um membro de primeiro nível, conservando
as provas de arquivo, declaração e instância. Isso permite combinar a função do módulo
próprio e sua cópia importada sem substituir a lease entre lotes independentes.

O contexto de referências é exclusivamente do servidor. Pedido, critérios e projeto
são capturados antes das esperas; a revisão analisada precisa coincidir com a executada.
Os recibos do namespace são conferidos antes/depois da execução; uma modificação no
pedido emitido é recusada. O encerramento das sessões acontece antes do resultado;
falha de limpeza impede aprovação. Cancelamento anterior à entrega de uma sessão
provoca sua retirada assim que ela chega. A autorização é conferida novamente após
o encerramento. Sintaxe inválida produz orientação de correção, sem fingir uma execução
no SDK original nem gerar um resultado de objetivos a partir do compilador privado.

Focal48757255538 APROVADO: 212 contratos, dois cenários reais RPC/SQLite no ciclo
dos serviços e tipos Core/Members/runtime, incluindo runtime.test. Controles
históricos comprovam o membro de primeiro nível recusado na fonte anterior e o dono
escolar antigo divergente, com restauração dos arquivos antes do teste da candidata.
A checagem inicial de tipos Members apontou captura de variável opcional na closure,
corrigida. O teste inicial de sintaxe descartava também os fatos dos modelos válidos;
a fixture passou a preservar esses fatos e alterar somente a falha do aluno.

Matriz completa48757254279 APROVADA nos nove jobs: 1243 funcionais/28 grupos, cinco
PostgreSQL, três de inventário, dez externos de observador/navegador/ciclo e tipos dos
cinco pacotes, incluindo runtime.test. Inventário: 157 manifestos/1995 objetivos,
zero falhas. Imagem48759997304 APROVADA na fonte de QA `ba19f210cd`. O perfil
`eef1259c575a812c80f3948abf4041714f09a26a25a64bd018b825abf63b4a05` foi gerado e
conferido remotamente. A imagem anterior não qualifica este incremento. Os novos casos
nativos exercitam Members namespace/grader com compilação CPython, curadoria de SDK e
execução isolada reais. Autoridade/recibos de fonte e HTTP de SDK são portas controladas
de QA: esse ensaio não é aceite do ingresso hospedado/SQL, da autenticação pública ou
da latência para o aluno. O modo funcional `--verify-mission` não executa o benchmark
com três aquecimentos/dez amostras e não gera uma nova promessa de desempenho.

A primeira imagem48756523412 passou os 51 cenários do executor e os 12 cenários/252
observações de namespace, mas o novo ensaio do grader parou no catálogo controlado
da fixture: a release declarava kinds/modes mais amplos que o perfil aprovado. A
fixture agora declara somente Pro/código nesse modo funcional, preservando o modo
original de benchmark. Essa rodada não qualifica a imagem. O upload de diagnóstico
também apontou arquivo de fase UID1000/mode0600; os diagnósticos passam pela cópia de
bytes do sandbox para arquivos do host, preservando as permissões. O host retém o
container até a coleta e confirma sua retirada em finally. Os quatro casos novos
passaram para o início do estágio nativo. Delta desde `7fcc8e1c5f`: somente QA/CI.

Os leitores públicos não foram ativados. O contexto privado deste lote admite apenas
execução; conceitos estruturais são recusados até concluir o vínculo léxico. Continuam
abertos os demais objetos/fluxos exigidos pelo inventário, os leitores concretos, a
migração protegida e a latência integral. Sem deploy, catálogo ou alteração de progresso;
nenhum processo pesado local.

**Recibos finais conferidos:** imagem48759997304, fonte `ba19f210cd`, ID
`sha256:759d28999ed6577ae11c555240f34ebcad3f47a511274c09f4a0e7178520c03c`.
Quatro casos integrados: correto aprovado; função substituída com retorno errado
reprovada, com console aprovado; revogação após executar sem resultado; sintaxe sem
SDK/execução e sem resultado. Cada caso retirou uma sessão de fonte. Nos três que
executaram houve parada/retirada confirmadas e duas capturas de SDK encerradas; no de
sintaxe foram zero capturas. Os quatro compartilham a revisão protegida, distinta da
revisão do aluno. Nenhum gabarito foi executado. SDK57d920e5… preservado.

Também conferidos 51 recibos de missão, 18 resolvidos; 12 cenários/252 observações de
namespace; seis curadorias do SDK candidato. Os resultados esperados/observados e
encerramentos coincidem. Resumo em
`output/objectives-integration-20261211/qualified-ba19f210cd/qualification-summary.json`.
Os quatro recibos ocupam 2677 bytes; digest ZIP GitHub
`b0047fac6a130e66911a8071d8048cdf3503294173be70ba83173652b96b0a5d`.
Artefato da imagem512287643 bytes, digest ZIP GitHub
`d53765da756d3d53900ba775875571f0f5d6e7553bd1ece4904cf5935e65cc14`, mantido no GitHub.
Esse digest não é o ID da imagem nem o SHA do tar. Não houve nova prova do SDK anterior
d4db58ba nem medição nova de latência. O delta desde a fonte executável7fcc8e1c5f é
somente QA/CI/documentação, conferido por Git. Os limites de ativação e desempenho
descritos acima continuam abertos.

## Identidade de métodos do SDK — 11/12, volume de transporte

Fonte canônica415f91eaa8; perfil gerado/conferido no GitHub e importado em
5d2a736643, sem geração local. O contrato opcional de classes conserva aliases
comprovados pelo objeto função e herança por dicionários/MRO capturados antes de
imports posteriores. Não instancia classes nem executa descritores. O inventário
é restrito às APIs solicitadas/globals fornecidos; inclui o dono de reexports e
não envia classes de dependências sem demanda.

Focal48779054760 APROVADO: sete CPython,217 contratos TypeScript (cinco novos),
dois ciclos RPC/SQLite e tipos Core/Members/runtime+runtime.test. A fixture de
reexport foi ajustada para JSONDecoder, uma classe comum; UserList usa ABCMeta,
opaca por contrato. As recusas de metaclasse/lookup próprios permanecem testadas.

Curadoria remota48778678581 APROVADA nos seis cenários com o SDK57d920e5… preservado
da imagem48759997304. Comparação com a primeira implementação852d249a8d na rodada
48777798806, mesma distribuição SDK e mesmos seis cenários:

| Cenário | Classes inicial → final | Bytes inicial → final | Páginas inicial → final |
|---|---:|---:|---:|
| Tartaruga | 295 → 11 | 238477 → 197010 | 311 → 257 |
| Biblioteca padrão | 270 → 3 | 183134 → 156453 | 239 → 204 |
| Namespace próprio | 265 → 0 | 178359 → 151791 | 233 → 198 |
| Pygame Zero | 277 → 2 | 199843 → 171613 | 261 → 224 |
| Raylib2D | 316 → 39 | 443570 → 416225 | 578 → 542 |
| Raylib3D | 316 → 39 | 456484 → 429139 | 595 → 559 |

O relatório Turtle anterior, sem esse inventário, tinha184653 bytes/241 páginas
na imagem48759997304. O incremento final acrescenta12357 bytes/16 páginas e
preserva `dot`, `circle`, `forward`, `back`, `fd→forward` e `backward→back` no
SDK real. A redução relativa à primeira implementação não é ganho sobre a base
anterior e não representa redução comprovada de latência.

ZIP da curadoria final:237904 bytes, digest GitHub
`a32d57d3c2b3005e0b7ea593a15987cc464ecd05db1d560dbccd0047d4d19f5d`.
Recibos conferidos em `output/objectives-integration-20261211/sdk-class-original-415f91eaa8/`.
A imagem completa ficou no GitHub. Matriz final48779259090 APROVADA nos nove jobs:
1243 funcionais/28 grupos, cinco PostgreSQL, três de inventário, dez externos do
observador/navegador/ciclo e tipos dos cinco pacotes+runtime.test. Inventário157/1995
sem falhas. Nova imagem48779189625 APROVADA na fonte2f06faff92, ID
`sha256:2ae0924c0095da7defaf7685c15d4739feb534a1561f8ab5412f33cb1118ed35`, perfil
`f8b1b49005d9fa16ebc36ca9a127bdaff05de29a7372f448e5eb2061ece1d73d`.
SDK candidato `064809fb0d1bf1ff753d9c22fc11a710197da3dd984a298c83955c7576c104c1`,
distinto do preservado57d920e5… acima. Conferidos quatro fluxos privados com retirada
de sessões,51 missões (18 resolvidas),12 cenários/252 observações e seis curadorias
do candidato. Os controles `resolved-program-error` e `resolved-unresponsive`
reprovam com parada e sem prova de seleção, conforme o contrato. Turtle no SDK novo:
11 classes/197010 bytes/257 páginas. Sem promessa de latência hospedada ou meta15s3D.

Resumo dos recibos em `output/objectives-integration-20261211/qualified-sdk-classes-2f06faff92/qualification-summary.json`.
Imagem mantida só no GitHub:512283590 bytes, digest ZIP
`20b96c98519489d30c85a331a81c0860bfb5c8e71f08c248709cd2df9a28d774`.
Quatro recibos privados:2676 bytes, digest ZIP
`ffcab1bb85f57f302e19e8b7c83e15889bcd970f863c7823dd79e3327af49ffc`.
O vínculo de construção/aliases do aluno, os leitores e a migração ainda não foram
ativados. Sem integração externa/deploy ou alterações de projetos/progresso.

## Origens de valores e exclusões léxicas — 11/12

Fonte canônica final `6e3a36aae2`; contratos/perfil importados do GitHub em
`1a3766100b`, com perfil
`0e6d839dad2985ff1be5c7dfcaf0c0394478d812fc939e24f13e428d929a0811`.
O campo opcional `bindings.origins.version=1` liga cada definição de variável ao
caminho lido, à chamada AST exata ou a desconhecimento explícito. Exclusões têm
binding/escopo próprios, sem inventar atribuição ou construção de objeto. Mantém
reatribuições, sombra e nonlocal separados. Não certifica tipo/instância/execução.

Native48789778812 APROVADO nos três jobs:22 novos CPython3.14.2,13 contratos Core
e leitura separada dos22 relatórios; testes anteriores e reconciliação/Multiplayer
preservados. Focal48788987087 APROVADO:217 contratos, sete nativos de classes SDK,
dois ciclos RPC/SQLite e tipos Core/Members/runtime+runtime.test. Esse focal cobre
o mesmo código desses pacotes, anterior apenas ao ajuste de diagnóstico no Python.
Matriz48789785434 APROVADA nos nove jobs:1256 funcionais/29 grupos, cinco PostgreSQL,
três de inventário, dez externos do observador/navegador/ciclo e tipos dos cinco
pacotes+runtime.test. Inventário157/1995 sem falhas. Nova imagem48789780816 aprovada.

Contagem de dados nos22 exemplos nativos, todos da mesma fonte e sem executar os
programas durante a compilação:

| Medida | Bytes |
|---|---:|
| JSON de bindings com o campo novo | 40987 |
| Mesmo JSON removendo apenas origins | 37042 |
| Contribuição do campo no corpus | 3945 |
| Contrato Node playtest:342453 → 344588 | +2135 |
| Contrato Node source-analysis:302113 → 304248 | +2135 |

São medidas de volume; não constituem uma medição de latência nem comparação com
outro SDK em execução. Sem aumento de cotas/prazos e sem promessa nova de velocidade.
Artefato nativo:108673 bytes, digest ZIP GitHub
`dfb917acd0820cea684c30a7460479b95290f2aca74f701f46ef4b71a8eb72bf`.
Relatórios novos:46321 bytes; quatro têm exclusões. Arquivos/resumo em
`output/origins-6e3a36/`. Os dados de desempenho integral ainda serão qualificados
com o consumidor completo e o fluxo publicado. Nenhum processo pesado local.

Imagem48789780816 APROVADA, fonte `6e3a36aae2`, ID
`sha256:9803f3b605c3a012ab6093cbee0b7e3a3cad9a9772e1fecade0aed54977440ca`.
SDK `e79c0df28d51a191d0409e1c405845677dcca5fccc6b5b684d258f926f455a84`.
Conferidos quatro fluxos privados,51 missões/18 resolvidas,12 cenários/252 observações
e seis curadorias. Retirada/parada e resultados esperados preservados. Turtle:
11 classes/197010 bytes/257 páginas. Imagem só no GitHub:512356535 bytes, digest ZIP
`dbdda9e5388c916526700ca8095f91943423fb122de868a71816c13413b5f9b8`.

Emissão direta no SDK48795727178 APROVADA na QA `96097d6042`, mesma imagem e SDK
conferidos por hash, sem reconstruir a imagem. Tipos runtime.test e seis curadorias
aprovados; cinco controles de análise privada (três relatórios, dois rejeitados) e
oito inspeções. O caso de origem demonstrou construtor/aliases/exclusão no compilador
do SDK, sem executar os programas. Onze recibos com runtime parado; disposal confirmado
nas oito inspeções e no adaptador de fontes. Os dois controles diretos de fontes
usam `docker --rm` e não abrem adaptador/lease (`sourceRetired=false` nesse escopo).
Não contabilizar esse flag como prova de encerramento de lease SQL.

Artefato de emissão:5059 bytes, digest ZIP
`2039d463fca5f6369b76357cf2e801d055573a18d8ebc328d92ac23f1cc7fab6`.
Resumo em `output/origins-6e3a36/qualification-summary.json`. Depois da imagem,
somente QA/CI/documentação; nenhum delta executável nesses pacotes. Ainda pendentes
consumidor SDK/conceitos, ativação/migração, compatibilidade com leitores antigos/
abas abertas e latência integral. Sem integração de saída ou deploy.

### Candidatos a métodos de objetos — 11/12

Core `476edab513`, QA/perfil `eab5bebc66`. Native 48805711776 APROVADO nos três jobs:
38 projetos CPython/42 arquivos compilados sem execução, lidos pelo consumidor
separado. 18 candidatos, 18 inconclusivos, duas recusas técnicas; controle histórico
do alias de objeto comprovado. Relatório dos projetos: 88349 bytes, SHA256
`118d2073d7fe3f94c94991b99d9158a5754f00fb08bd8207e377373a0027b007`.
ZIP nativo: 113661 bytes, digest GitHub
`3a36de83f79052585c639aebbdd37dd748effddfbced732f81d2b481b11bec4d`.

Focal 48803642490 APROVADO: 218 contratos, sete CPython de classes SDK, dois ciclos
RPC/SQLite e tipos Core/Members/runtime+runtime.test. A identidade SDK dos 38 casos
é um fixture explícito; a curadoria original permanece qualificada separadamente.
Não contar essa compilação como execução de construtores, medição de latência ou
qualificação de uma nova imagem. Nenhuma nova prova de execução/grade foi ativada.

Perfil `ac9ca08931957463332bd1a554a777be40ff94dc6f54b77c94547658a11d7534`
gerado/conferido remotamente 48804904334 e importado; os sete bundles gerados não
mudaram. Preparação usa mapas/cache por binding e índices de eventos, com guardas
de profundidade/volume; isso não substitui benchmark do fluxo integral. Imports
locais/deferidos, conceitos, composição nos leitores, compatibilidade e desempenho
integral continuam pendentes. Sem processo pesado local ou deploy neste lote.

Matriz 48805800057 APROVADA nos nove jobs, fonte `eab5bebc66`: 1257 funcionais/29
grupos, cinco PostgreSQL, três inventário, dez externos de observador/navegador/
ciclo e tipos dos cinco pacotes+runtime.test. Inventário: 157 manifestos/1995
objetivos. Resumo em `output/methods-eab5/qualification-summary.json`.

### Imports dentro de funções — 11/12

Core `f5e33a82f1`, perfil importado em `8d5fd0b1e6`. Native 48824236637 APROVADO nos
três jobs: 60 projetos/77 arquivos CPython 3.14.2 compilados sem execução, incluindo
22 novos cenários na projeção declarativa separada. 31 candidatos, 23 inconclusivos
e seis recusas técnicas. Passaram os cinco testes do guard de importação, controle
histórico, tipos e regressões/reconciliação. Namespace normal conferido antes e
depois da outra projeção, sem alteração de módulos/imports/globais.

JSON dos projetos: 173053 bytes, SHA256
`782c315a861588a57931865616aaa7c944873aad34ace858701e4773b941acad`.
ZIP nativo: 118062 bytes, digest GitHub
`eb6e310ddafcb61eef178a497b589d37e594244ca1b50d6aca9b359c240f6ee3`.
Dados pequenos em `output/deferred-f5e33/native/`; identidade SDK dos fixtures
explícita, sem nova prova de execução em SDK original/imagem.

Focal 48824236697 APROVADO na mesma fonte Core: 218 contratos, sete CPython de
classes SDK, dois ciclos RPC/SQLite e tipos Core/Members/runtime+runtime.test.
Perfil `d40423d2877c888368e207a87b334be9a48e232904431bab9ecda299ffa9da8f`
gerado/conferido no GitHub 48824236640 e importado; os sete bundles gerados ficaram
idênticos. Não houve geração/build/testes pesados locais, integração ou deploy.

A passagem desses casos confirma contratos estáticos e preservação de regressões;
não mede a latência do fluxo de objetivos. A curadoria/leases do host ainda precisa
consumir a projeção declarativa para compor identidades/conceitos. A medição integral
e os gates de compatibilidade/ativação permanecem pendentes.

Matriz 48824975060 APROVADA nos nove jobs, fonte `8d5fd0b1e6`: 1257 funcionais/29
grupos, cinco PostgreSQL, três de inventário, dez externos de observador/navegador/
ciclo e tipos dos cinco pacotes+runtime.test. Inventário: 157 manifestos/1995
objetivos. Resumo em `output/deferred-f5e33/qualification-summary.json`.

### Vínculo dos candidatos à curadoria privada — 11/12

Fonte `2a80a4b7a4`, perfil `8df41e7d56`. Focal 48829663727 APROVADO: 229 contratos
(três novos Core e oito do host), sete casos CPython de classes SDK, dois ciclos
RPC/SQLite e tipos Core/Members/runtime+runtime.test. O host usa transporte SDK/
compilador controlado com hashes, recibos, snapshots e autorização reais; isso
não prova semântica adicional em uma imagem/SDK real. Sem execução das referências.

Native 48829663433 APROVADO nos três jobs: 60 projetos/77 arquivos compilados sem
execução, com quatro conferências novas de identidade de imports deferred, os
cinco testes do guard e regressões/reconciliação. JSON dos projetos permanece
173053 bytes, SHA256 `782c315a861588a57931865616aaa7c944873aad34ace858701e4773b941acad`.
ZIP: 118061 bytes, digest GitHub
`26a6aaf3240d809db462c71e681945edd09159a95a08faf97264ae0fdd9f4b61`.
Referências protegidas 48829663453: três jobs aprovados, 77 contratos, fence do
SDK original, cinco PostgreSQL e tipos Members.

Matriz 48830480040 APROVADA nos nove jobs: 1268 funcionais/29 grupos, cinco
PostgreSQL, três inventário, dez externos de observador/navegador/ciclo e tipos
dos cinco pacotes+runtime.test. Inventário: 157 manifestos/1995 objetivos.
Perfil `78316556c3e07a529ae2be62955987fae6fb1eb6a463c2d45108e46625e09c3f`
gerado/conferido remotamente 48829663396 e importado; sete bundles gerados idênticos.
Dados/resumo em `output/host-methods-2a80/`. Sem processos pesados locais.

Ainda não é medição de latência nem aprovação pedagógica. Identidades de acessos/
métodos, conceitos, leitores/migração, SDKs/abas aceitos e latência integral
permanecem pendentes. Sem integração de saída ou deploy deste motor parcial.

### Identidades de acesso por escopo — 11/12

Fonte executável `da50315746`, perfil `8dd5147e19`, QA final `d51e93cb3a`. Uma análise
Core compartilhada atende chamada, acesso, binding e lookup de módulo exato. Os
leitores de identidades conferem contexto de revisão/SDK; caminhos opacos não
herdam identidade do prefixo. O host sela seletores de acesso/binding em resposta
declarativa, separada de probes e resultados de objetivo.

Native 48841402040 APROVADO nos três jobs: 68 projetos/85 arquivos CPython 3.14.2
compilados sem execução, 38 candidatos esperados, 24 inconclusivos e seis recusas
técnicas. Pares local/global com nomes diferentes e aliases `fd`/`forward` mapeiam;
duas funções preservam seus receptores mesmo com objetos reordenados. O controle
de função única foi corrigido apenas na QA: alvo de probe não significa aprovação.
Não houve alteração do motor para forçar essa contraprova.

JSON dos projetos: 197036 bytes, SHA256
`eb41e29bf26a4ad62e4865021a33c87e8c463e7dc25c1cbdc623b3113836b525`.
ZIP nativo: 119057 bytes, digest GitHub
`8de5c685a20c600a0499dbec2976b165eabae602199a3a1679353cf7ba425890`.
Inventário SDK dos fixtures explícito; não é nova execução em SDK/imagem reais.

Focal 48839411234 APROVADO: 234 contratos, sete CPython de classes SDK, dois ciclos
RPC/SQLite e tipos Core/Members/runtime+runtime.test. Cinco novos contratos
(dois Core, três host), incluindo contexto, adulteração e espera. Referências
protegidas 48839411270 APROVADAS nos três jobs.

Matriz 48840700999 APROVADA nos nove jobs: 1273 funcionais/29 grupos, cinco
PostgreSQL, três inventário, dez externos de observador/navegador/ciclo e tipos
dos cinco pacotes+runtime.test. Inventário: 157 manifestos/1995 objetivos. A fonte
da matriz é `8dd5147e19`; somente fixtures/asserts de QA mudaram depois, cobertas
pelo native final e seus tipos. Perfil
`139c12d6527fb23b54d62c0a6a08a4e3474ba4414fc8410ce695645a504cc529`
gerado/conferido no GitHub 48839411262 e importado; sete bundles gerados idênticos.
Dados/resumo em `output/access-d51e/`. Sem processos pesados locais.

Ainda não há medição da latência integral nem ativação dos novos callbacks no
grader/leitores. Composição, conceitos, SDKs/abas aceitos, migração e desempenho
integral continuam pendentes. Sem integração de saída ou deploy neste lote.

### Host: composição de papéis por escopo — 11/12

Fonte executável `960af0cc0e`, QA `9b0b40466e`/`01a22e9467`. A análise declarativa
e seus callbacks passam a participar da escolha privada dos alvos de probes,
com cache por revisão/recibo e invalidação por recaptura. O namespace dos probes
permanece separado e sua resposta não contém evidência declarativa de objetos.

Quatro contratos adicionais: duas funções renomeadas/reordenadas com aliases SDK
canônicos, percurso por caminhos de missão, ausência de origens, recaptura de
dependência e autorização revogada. Repetir a resolução na mesma sessão não abre
novas capturas SDK; a sessão mantém no máximo três produtores e confirma retirada.
Isso verifica reutilização/limites; não mede latência percebida pela criança.
Compilador/transporte controlados neste fixture; não é nova prova em SDK real.

Contraprova histórica fixada no host `33e0388193`, exclusiva do GitHub, confirma
falha no caso positivo atual e restaura a candidata antes dos testes seguintes.

Focal 48848423702 APROVADO nos cinco jobs: 238 contratos (5/27/64/103/21/18),
sete CPython de curadoria de classes, dois ciclos RPC/SQLite e tipos
Core/Members/runtime+runtime.test. Contraprova e percurso de missão finais passaram.

Matriz 48847813322 APROVADA nos nove jobs: 1277 funcionais/29 grupos, cinco
PostgreSQL, três inventário, dez externos de observador/navegador/ciclo e tipos
dos cinco pacotes+runtime.test. Inventário: 157 manifestos/1995 objetivos.
Fonte da matriz `960af0cc0e`; commits posteriores alteram somente QA, coberta
pelo focal final. Referências finais 48848423904 APROVADAS nos três jobs:
84 contratos, cinco PostgreSQL, fence do SDK original e tipos Members.
Nenhum processo pesado foi executado localmente.

Perfil `139c12d6527fb23b54d62c0a6a08a4e3474ba4414fc8410ce695645a504cc529`
inalterado. Resumo em `output/scoped-host-960/qualification-summary.json`.
Conceitos, leitores/migração, SDK/abas aceitos e latência integral
permanecem pendentes. Sem ativação, integração de saída ou deploy deste lote.

### Conceitos privados no grader canônico — qualificação aprovada

Fonte `75b5d2acec`, QA mista `49b907b4ea`, tipo Core `1b5fb3561b`, perfil
remoto/contraprova `80efe87edc`, tipos/captura do host `576375454f`, trabalho SDK
evitado para conceitos puros em `1cc44e6e11`.
Uma análise privada prepara conceitos e papéis
em lote; o mesmo grader combina presença estática com resultados/saúde observados
no SDK original. Não há um segundo grader nem retorno ao nome literal após recusa
semântica. O contexto privado ainda não está nos leitores públicos.

Os cinco tipos de conceito têm planejamento comum, índices de símbolos/chamadas,
IDs admitidos e provas sob os recibos SDK atuais. Métodos usam dono/canônico e
sítio declarado do receptor. Laços/condicionais permanecem conceitos sintáticos,
sem afirmar execução do trecho. Objetivos de comportamento continuam separados.
Binding privado local sem contrato de papel é inconclusivo; não usa homônimo global.

Doze contratos adicionais do host incluem nomes livres, quatro métodos Turtle,
operação errada, laço ausente, saúde, revogação, dois resultados mistos, captura de
critérios, recaptura SDK, critério sem referência e conceitos puros com zero
produtores SDK. Isso verifica trabalho evitado, sem medir latência integral.
Transporte/compilador controlados.
Native: 74 projetos CPython compilados sem execução e 12 conferências de conceitos,
com inventário SDK explícito; isso não substitui imagem/SDK originais nem latência.

A primeira rodada detectou `TS2345` no descritor de papel e foi rejeitada. A origem
do descritor recebeu tipo explícito em `1b5fb3561b`, sem cast ou supressão. A
contraprova histórica usa o grader `77fc57c3b4`, exige sua recusa do caso positivo
e restaura a candidata antes dos contratos seguintes.
Os tipos Members apontaram também `projects` implícito e captura de opcional em
await; `576375454f` tipa a coleção e captura a referência antes da espera.

Native 48883338898 APROVADO nos três jobs: 74 projetos/91 arquivos, 40 candidatos,
28 inconclusivos, seis recusas técnicas e 12 casos de conceitos, tipos e regressões.
Core não mudou depois. JSON: 423288 bytes, SHA256
`777ef1a09c7dbfb7cfb3cc9d3be88e77264273b10d8bd25e5bcde7b48c88f541`.
ZIP: 124795 bytes, digest GitHub
`e9221d06e8ee30176ddc189035ea05ab2fa699bc675c86e0c17b6c6e8b81bd19`.

Focal final 48885214199 APROVADO nos cinco jobs: 250 contratos (5/27/64/115/21/18),
sete CPython SDK, dois ciclos RPC/SQLite e tipos Core/Members/runtime+runtime.test.
Contraprovas históricas e contratos positivos finais passaram. Referências
48885214153 APROVADAS nos três jobs: 96 contratos, cinco PostgreSQL, fence SDK e
tipos Members.

Matriz final 48885244999 APROVADA nos nove jobs, fonte `1cc44e6e11`: 1289 funcionais/
29 grupos, cinco PostgreSQL, três inventário, dez externos de observador/navegador/
ciclo e tipos dos cinco pacotes+runtime.test. Inventário: 157 manifestos/1995
objetivos. Rodadas anteriores rejeitadas por tipos não são usadas como aceite.

Perfil
`13206f6a04ddcc5117270e1edc268ee2d82d35114e341ac98f7032cc1bf3b1d2`
gerado em 48883049408 e importado; conferência 48883339391 aprovada. Sete bundles
idênticos. Não foi feita geração/teste pesado local, integração de saída ou deploy.
Dados/resumo em `output/concepts-1b5f/qualification-summary.json`.

Restam prova em SDK original para esta composição, papéis locais necessários,
leitores/migração de todos os destinos/status, compatibilidade de abas/SDK e
medição da latência integral antes da reconciliação e corte público único.

### Conceitos Turtle na imagem real — composição privada qualificada

QA `6847d7361d` e gate de tipos anterior ao build `6c3c19ed02`. O harness real
acrescenta quatro cenários `--verify-mission --concepts`: correto, método errado,
revogação após execução e sintaxe inválida antes da curadoria. Os quatro cenários
anteriores de execução continuam obrigatórios. Sem alteração do código executável
de produção em relação à fonte qualificada `1cc44e6e11`.

Onze critérios combinam métodos Turtle, laço, função/receptor renomeados, variável,
condição, retorno e console. O caso negativo mantém retorno e demais conceitos
corretos e erra somente a operação pedida. O entrypoint do modelo lança marcador
de recusa; não pode executar. O roteiro exige retirada e encerramento confirmados.

Imagem 48899519439 rejeitada: primeiro caso Turtle sem a extensão instalada no
fixture; cabeçalho recusado antes de executar o aluno. Quatro casos antigos sem
conceitos passaram. `5d0e3ab631` habilita `python-turtle` no release/projeto da
prova, sem mudar critérios. `be2c92d93f` preserva cabeçalhos SDK recusados em
diagnóstico privado e a porta de QA os copia antes da retirada, mantendo a recusa.

Perfil remoto 48901135766 importado em `261d78cf67`:
`b2fd359d9eb202aa251ba25a8766afa4d727ff292e8210f78d70f59010ab90d0`.
Sete bundles idênticos. Imagem 48901379386 REJEITADA no veredito positivo, depois
de SDK/compilação/execução concluídos. Os status de processo não mostravam qual
objetivo falhou. `3556cbb1be` salva observações e resultados por objetivo antes das
asserções. A rodada 48902960255 mostrou nove conceitos corretos e retornos 2/-1;
só o marcador de console falhou. Ele estava após importação animada, fora da janela
de 250 ms: console observado em 279 ms, função em 1515 ms; ambas saudáveis.
`af2ab508cf` move o marcador de início para antes da importação e exige ocorrência
única em cada execução, sem aumentar janela ou relaxar comparação. A intenção é
testar entrada no programa, não fim da animação. Imagem 48904564353 REJEITADA no
segundo cenário (operação errada), antes de executar: a ausência do método acionou
a recusa de chamada desconhecida (`python-concepts.ts:238`). O cenário correto
passou nos 11 critérios e na ocorrência única do marcador; os quatro cenários
antigos também passaram. Suspeita: `range(1)` não resolvido pela projeção de membros
de módulo, que não aplica o fallback léxico para builtins. Reprodução nativa menor
`147f39e40f`, rodada 48906475003: builtin capturado/alias, função própria, sombra
opaca e nome fora do SDK. Não ignorar chamadas desconhecidas para aceitar o teste.

A primeira reprodução 48906475003 parou na preparação do contrato do teste; seu
provedor builtin precisava existir antes de validar a tabela inicial. Corrigida
a ordem em `dcd7e84076`, 48906912476 reproduziu a recusa exata do conceito ausente
com `range()`. Fonte `8b9f8cb714`: consulta léxica global usa a tabela capturada,
mantendo consulta exata de membros, sombras e recusa de chamadas desconhecidas.
Sete novos projetos nativos, dois testes de namespace e contraprova de alias de
`eval` preservam as distinções. Nativa 48907374401 APROVADA nos três jobs:
81 projetos/98 arquivos, 18 conceitos, tipos e reconciliação. JSON 457202 bytes,
SHA256 `34e2fcb15531f013e51608818cc1531029ac10642ea40ffccc0bfeb8396cc5b4`;
ZIP 125651 bytes, artefato 16586194148, digest
`39239859f2d82e0ad08a5bd43deffba4a19ff05a931d0a6b24d1efe2418ad479`.
Focal 48907374455 APROVADO nos cinco jobs: 252 contratos (5/27/66/115/21/18),
sete CPython SDK, dois RPC/SQLite e tipos Core/Members/runtime+runtime.test.

Perfil gerado 48907374459, importado em `8145782ad2` e conferido em 48907657467:
`cf3aa1f27195d5d4e0cd46b0f98ffe7dae7ce2b5e9336ebc1594c8b10a181ebe`;
sete bundles idênticos. Matriz final 48907681277 APROVADA nos nove jobs: 1291
funcionais/29 grupos, cinco PostgreSQL, três inventário e dez externos; tipos dos
cinco pacotes+runtime.test. Inventário permanece 157 manifestos/1995 objetivos.
Imagem real 48907720295 APROVADA e recibos conferidos abaixo. Automática
48907374449 rejeitada no perfil anterior à importação; duplicada 48907657536
cancelada para liberar a matriz completa. Rodadas intermediárias não autorizam
publicação.

Matriz anterior à correção de builtins 48901573697 APROVADA nos nove jobs em
`261d78cf67`: 1289 funcionais/29 grupos, cinco PostgreSQL, três inventário, dez
externos e tipos dos cinco pacotes+runtime.test. Focal anterior 48901135939:
250 contratos, sete CPython SDK, dois ciclos RPC/SQLite e tipos. O delta imediatamente
seguinte era somente QA; a correção Core posterior foi qualificada separadamente
nas rodadas acima. Contratos 48899429847 passaram com 1289 funcionais/29 grupos e
PostgreSQL/inventário; são anteriores ao driver de diagnóstico.

Imagem final [48907720295](https://github.com/informach/sistema-zero/actions/runs/48907720295)
APROVADA na fonte `8145782ad2419c591fa103cdb947a0692cabf60f`. Conferidos oito recibos
privados: correto 11/11; operação errada somente `concept-0` falso, preservando
outros oito conceitos, função e console; revogação e sintaxe sem veredito. Quatro
casos anteriores sem conceitos também aprovados. Sintaxe sem captura SDK nem
execução; demais sessões encerradas/retiradas e sandboxes destruídos. Uma retirada
de fontes por cenário. Programa/modelo/SDK mantêm suas identidades originais;
somente o programa do aluno executa.

Imagem `sha256:b97504e2a8f29705034461e6736cdb3842b7ce701db17360ae3ca4d2d81992be`;
distribuição Python/SDK
`e79c0df28d51a191d0409e1c405845677dcca5fccc6b5b684d258f926f455a84`;
perfil `cf3aa1f27195d5d4e0cd46b0f98ffe7dae7ce2b5e9336ebc1594c8b10a181ebe`.
Também conferidos 51 recibos de missão (18 com seleção), 12 cenários/252 observações
pgzero/pygame/turtle e seis curadorias. Saúde/encerramento Python, cenas regionais e
Three passaram. Autoridade/HTTP de QA continuam controlados; isto não mede latência
integral de aluno nem autenticação/SQL hospedados.

ZIP dos oito recibos: 5524 bytes, artefato 16587328024, digest
`22ab8b3b1b97efd23d6a6c5f62ee65c3fec33b77dfa3dac7820b061deb366337`.
Imagem completa: 512325265 bytes, artefato 16587363088, digest
`9c926b36d476262af8c7349733a830e209b743d9efd3dbea807ec912862afcf0`;
fica no GitHub, sem download/execução local. Resumo e índice SHA256 dos recibos em
`output/concepts-builtin-8b9/qualification-summary.json` e
`output/concepts-builtin-8b9/image/receipt-file-index.json`.

Pendentes antes do corte público: papéis locais necessários, consumidores/referências
de todos os destinos/status, migração protegida, compatibilidade SDK/abas, latência
integral e reconciliação das outras frentes. Nenhum leitor público ativado e nenhum
deploy deste motor parcial. O alvo de desempenho continua sem novo aceite público.

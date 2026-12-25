# Objetivos por lógica e comportamento — implementação

Execução inline pela skill executing-plans, sem subagentes. A Helena aprovou o desenho na
conversa e acrescentou cobertura de TODOS os cursos: publicados, rascunhos e previstos.

**Objetivo:** aceitar nomes coerentes e soluções equivalentes, conferir os conceitos declarados
e o comportamento real, com verificação mais rápida e sem alterar projetos/progresso dos alunos.

**Arquitetura:** análise única por revisão, resolução de símbolos por escopo e papel no programa,
critérios de comportamento independentes da grafia e conceitos pedagógicos explícitos. O Admin,
os manifestos e os geradores usam o mesmo contrato; a execução continua autoritativa no servidor.
Não prometer equivalência universal de programas: provar os cenários e contratos da atividade,
com limites explícitos de análise e indisponibilidade distinguível de erro do aluno.

**Tecnologias:** Core TypeScript puro, IR/Blockly e AST JavaScript/Python, Members, Admin,
studio-runtime e execução isolada; QA e medições no GitHub/serviços remotos.

## Estado atual — 12/12, integração e implantação em staging concluídas

- Código funcional `0c71fe7ff64049d02a7958e8dfd61db7965ac56e` integrado à staging local e
  remota, incluindo integralmente a revisão anterior `65d760e07c` e o código de
  produção `16a89d7913`. Sem alteração no trabalho aberto de outras frentes.
- CI geral [48979370807](https://github.com/informach/sistema-zero/actions/runs/48979370807)
  aprovado: 32 jobs, nenhuma falha. Qualificação focal
  [48979284710](https://github.com/informach/sistema-zero/actions/runs/48979284710)
  aprovada nos três jobs, incluindo os quatro fluxos de arte e os quatro testes
  reais de investigação/pausa/avanço de quadro/desempenho.
- Executor publicado e rollout verificado em
  [48982725074](https://github.com/informach/sistema-zero/actions/runs/48982725074).
  Worker `02f4eead-c82b-4dff-b0d4-656966a6cb3e`, com 100% do tráfego. Imagem
  nativa qualificada `sha256:9b797e74d945357078196bc2dcd7ef000a9c224a2803d13e8d8df27272ea7661`,
  digest imutável no registro
  `sha256:01fe9f4814cf42e7ab52ea213749063872bf506085b97934da542dfe2710f8d9`.
  As sete variáveis e todos os componentes existentes foram preservados;
  adicionados somente os dois namespaces privados previstos.
- Os dois coordenadores responderam no Cloudflare real: 401 antes de ler
  metadados sem autenticação e 200 com retirada/limpeza confirmadas de escopos
  sintéticos expirados. Nenhum projeto executado ou dado de aluno utilizado.
  A credencial temporária do GitHub foi removida após o rollout.
- Pipeline de staging
  [48983563076](https://github.com/informach/sistema-zero/actions/runs/48983563076),
  **concluído com sucesso: 32 jobs de qualificação e o job de implantação**.
  Os 23 serviços selecionados estão `SUCCESS` na mesma revisão funcional,
  os 23 predecessores registrados estão `REMOVED` e não há operação pendente
  no Railway. A ordem gateway → produtor Arquipélago → Members/Auth → serviços
  comerciais → aplicativos foi preservada. Produção não foi alterada.
- Kids, área adulta e Admin responderam com HTTP 200/`status: ok` em seus
  endpoints públicos de saúde após a ativação. Esta conferência é de liveness;
  os fluxos autenticados reais são cobertos pela qualificação remota, sem
  alegar novo aceite manual no Edge ou na conta de uma criança neste fechamento.
- Backfill privado confirmado às 15:02 UTC: oito blocos, oito rascunhos e 80
  associações. Conferência posterior confirmou os documentos esperados e a
  preservação do conteúdo/revisão públicos. Auditoria geral de staging:
  110 partes/658 critérios ativos e 110 partes/658 critérios em rascunhos,
  **zero partes ou critérios sem referência privada em ambos os conjuntos**.
  Nenhum dado de aluno lido ou alterado. Recibos de aplicação, conferência e
  auditoria preservados junto ao backup anterior à operação. Auditoria repetida
  após a implantação, às 15:29 UTC, confirmou novamente zero referências faltantes.
- Limite de desempenho: a série nativa de 20 amostras corretas mediu mediana
  de aproximadamente 30 s para os cinco objetivos 3D. O alvo de 15 s ainda não
  foi atingido; não há alegação de latência hospedada ou Edge real qualificados.

Recibos operacionais e backups sem credenciais em
`D:/sistema-zero-backups/objectives-20261212`. O histórico abaixo registra as
etapas anteriores; os estados deste quadro prevalecem sobre suas pendências.

Recibos principais: `runtime-release-staging.json`,
`backend-epoch-receipt.json`, `private-backfill-apply-receipt.json`,
`private-backfill-verify-receipt.json`, `catalogue-reference-final.json`,
`railway-completed-wave.json` e `interfaces-liveness.json`. O último reúne a
resposta das três interfaces; o recibo Railway liga cada serviço ao deployment,
à revisão funcional e à retirada do predecessor. A documentação final pode ter
commit posterior, sem mudança dos artefatos funcionais qualificados.

### Alcance e critérios de uso

- O mecanismo compartilhado atende aulas, missões, bibliotecas e autoria,
  Kids/adulto, em JavaScript e Python nos ambientes admitidos. Não contém uma
  lista de nomes de cursos que limite a avaliação. Os manifestos, geradores e
  validação de publicação preparam o mesmo contrato para conteúdo futuro.
- A autoria continua definindo o comportamento e o conceito que deseja ensinar,
  com exemplos privados associados à parte. O motor resolve os nomes escolhidos
  pelo aluno por vínculo e papel. Contratos explícitos de APIs, mensagens e
  recursos conservam seus valores; nomes de variáveis não viram contratos ocultos.
- Ambiguidade, limite de análise, revisão alterada ou executor indisponível têm
  resultado técnico identificável. Não contam como erro pedagógico nem autorizam
  uma aprovação presumida. A ausência comprovada de uma peça obrigatória pode
  produzir objetivo incompleto sem pagar uma execução desnecessária.
- A auditoria editorial anterior à aplicação encontrou 110 partes e 658 critérios
  nos blocos ativos, e a mesma quantidade nos rascunhos. Faltavam referências em
  40 partes/152 critérios de cada conjunto. O plano de oito blocos/oito rascunhos
  acrescenta as 80 associações de partes necessárias, sem republicar cursos.
- Permanecem limites explícitos: a mediana nativa 3D de aproximadamente 30 s não
  atinge a meta de 15 s; os ensaios não representam o Edge no computador da criança.
  Esta entrega não constitui comprovação de equivalência de qualquer programa.

### Proteções e provas acrescentadas na conciliação final

- **Revisão privada:** a projeção SQL retorna `xmin` como versão opaca. Leitores JS
  e leases Python conferem essa versão novamente antes do resultado/progresso.
  Atualizar só o gabarito não reinicia o trabalho da criança. Contraprovas SQL e
  HTTP Kids/Adultos recusam a avaliação anterior, sem gravação ou recompensa.
- **Catálogo real:** leitura somente de conteúdo editorial: staging 304 cursos,
  produção 297. Nenhum gabarito global legado nos blocos consultados. Produção tem
  506 critérios com associação; staging tinha 658, dos quais 152 sem associação
  nas edições cadastradas de Nave/Corre, Dino, antes do backfill de 12/12.
  Após a aplicação, os 658 têm referência. Não se republica a edição reautorada
  por cima delas. O plano privado cobre oito blocos e oito rascunhos, 80 associações;
  backup, versão da tupla, revisão da estrutura e hash do documento impedem
  sobrescrita concorrente. Publicação, mídia, critérios, iniciais e progresso ficam
  fora da operação. A revisão do rascunho muda para invalidar a autoria aberta.
- **Qualificação editorial:** os 13 manifestos de Corre, Dino recebem exemplos
  privados por aula. A edição Nave já cadastrada usa os programas editoriais
  correspondentes; o treino inicial tem seu próprio checkpoint (estrelas com
  velocidade 6). A preparação exige que as soluções cumpram os critérios
  estruturais reais. Ausência ou incompatibilidade bloqueia a atualização.
- **Regressão de material:** o CI completo capturou Pinta → Estúdio com 424 ao
  trocar a imagem da chave. O round trip transforma números abreviados em nós
  literais da IR e recria IDs. O resolvedor normaliza somente literais equivalentes
  e considera declarações de todos os snapshots privados da parte. Associações
  repetidas não viram papéis duplicados; ambiguidade continua recusada. O fixture
  preserva o caso sintético real, sem dados de alunos nem binários.
- **Desempenho:** ensaio 48966973934 usa a mesma imagem dos SDKs reais. Os quatro
  controles passaram (três amostras cada); as 20 amostras corretas passaram nos
  cinco objetivos. Mediana 29.926 ms, P95 30.492 ms, intervalo 29.316–34.424 ms
  dentro do container. A medição não comprova latência hospedada nem experiência
  no Edge do aluno; o alvo de 15 s não foi atingido.
  Falhas técnicas não são aceitas como reprovação pedagógica. Não há promessa de
  equivalência universal de programas nem de latência hospedada já comprovada.
- **Publicação:** o runtime de staging pode sair de candidata interna cujo SHA
  inclui a staging remota atual e cuja mesma tentativa completa de CI passou.
  Desde 24/12/2026 a candidata também pode estar atrás da staging (a staging anda a
  cada push e cancela o CI anterior), desde que inclua a origem do último deploy
  do runtime na staging (o run bem-sucedido mais novo deste fluxo fora da main):
  assim nada do que já está no ar é desfeito. Divergente continua recusada.
  Cada amostra é ligada ao ID da imagem qualificada. Produção conserva a guarda
  main/PR/plano. Não há reconstrução de imagem nem atualização de variáveis no
  deploy. Antes de publicar, conferir novamente a versão ativa do Worker e a
  ausência de deriva de outras frentes.
- **Migração do Worker:** a publicação 48982725074 acrescentou os namespaces
  `PythonSourceAnalysisJobs` e `PythonSdkCurationJobs`. O plano operacional aceita
  somente essas duas adições, com as migrações SQLite v5/v6 declaradas. Confere
  namespace novo distinto e preservação exata de cada componente existente;
  não exige igualdade integral de um conjunto que precisa crescer. Testes
  recusam remoção, mudança de tipo/classe, duplicação e reutilização de namespace.
- **Entrada ainda incompleta:** fonte completa sem candidato para um papel
  privado comprova objetivo não cumprido; não é ambiguidade técnica. O preparo
  não paga execução de uma regra cujo ator/alvo obrigatório está comprovadamente
  ausente, e resultado fornecido posteriormente não pode sobrepor essa prova.
  Obstáculo opcional ausente sai somente da lista de desvio. Vários candidatos
  indistinguíveis, análise incompleta e limite excedido continuam inconclusivos.
  A prova inclui a peça do Molda antes de sua criação e a proteção contra uma
  variável local se passar pela raiz observável do jogo.
- **Grupos recriados pelo Blockly:** a nave do Meu Jeito revelou que dois grupos
  vazios não se distinguem pela declaração. Cabeçalhos de chamadas e callbacks,
  com identidade léxica e demais papéis já resolvidos, selecionam o grupo usado.
  Não usam posição da declaração, grafia, corpo do callback ou valor esperado
  como prova de resultado. O caso sintético foi capturado do navegador em
  48972928517; testes incluem a renomeação dos dois grupos. Qualificação aprovada
  em 48979284710 e no CI geral 48979370807.
- **Integração concorrente:** a candidata inclui a staging `65d760e07c`, com os
  Marcos B/C das faixas. O único conflito dessa conciliação foi documental em
  `packages/members/CLAUDE.md`; os dois registros foram preservados. A staging
  local recebeu essa integração. A onda CI espera o produtor Arquipélago antes
  do consumidor Members e preserva a barreira Members/Auth dos demais trabalhos.
- **Revisão geral 48975532248:** a suíte do Estúdio passou em 6.167 testes e
  revelou duas guardas que ainda procuravam texto no arquivo anterior à
  centralização. Elas agora conferem os registros compartilhados reais, incluindo
  o campo local ANAME. A rodada também identificou o player regional do Pinta
  sem os novos contratos de evidência do Core após a conciliação. Regenerado e
  homologado no GitHub com Bun 1.3.11 em 48978077828;
  os oito artefatos do executor continuam idênticos à imagem qualificada.
- **Regressão real de Investigar:** o shard Chromium 1 de 48975532248 mostrou
  `ReferenceError` do leitor privado ao abrir a investigação 2D/3D. O componente
  `PreviewIframe` instrumentava o código, mas não passava o mesmo `checkScope`
  ao construtor do documento. O bootstrap confiável existente passa a ser
  inicializado antes do jogo também nesse consumidor. Não se restaura o leitor
  anterior. Os quatro cenários reais de pausa, avanço, valores e desempenho
  passaram na qualificação focal 48979284710 e na suíte geral 48979370807.
- **Credencial operacional:** secret temporário do GitHub configurado a partir
  do acesso OAuth já autenticado, sem refresh token ou segredo no repositório.
  `SZ_RUNTIME_EPHEMERAL_TOKEN` removido após o rollout; ausência conferida no
  GitHub. Ensaio transacional 48973236300 repetido com ROLLBACK antes da
  aplicação real de 12/12, 15:02 UTC: oito blocos e oito rascunhos, sem alteração
  pública/dados de alunos. Backup e recibos preservados em
  `D:/sistema-zero-backups/objectives-20261212`.

Todos os testes, builds, geração Blockly e execuções de navegadores/containers
continuam no GitHub. Nesta máquina ficam operações leves de Git, leitura de
metadados, formatação pontual e transporte operacional; imagens de runtime não
são baixadas nem executadas localmente.

## Histórico das etapas anteriores — consultar o estado atual no início

As descrições de pendências e próximos passos nesta seção registram a situação
de cada revisão passada. Não substituem o quadro atual nem indicam trabalho
aberto na candidata publicada.

**Integração e deploy de staging autorizados até concluir, sem parada entre lotes.**
Branch `feat/objectives-complete-20261206`, worktree `D:/sz-jornada-hotfix-20261206`.
A candidata já inclui a staging `407bd1de5b`; a publicação depende da qualificação
final e da ordem executor → produtor de missões → Members/Auth → aplicativos.
Nenhuma autorização para sobrescrever o trabalho de outra frente é inferida disso.

**Resumo da revisão anterior:** aulas, autoria, missões e bibliotecas usam referências privadas
fixadas ao contexto autorizado. O grader Python nominal foi removido: há um único
caminho público. Matriz 48964433760 APROVADA nos nove jobs, incluindo a proteção
contra mudança privada sem alterar a revisão pública. Imagem conciliada
48962284911 APROVADA, fonte `be7ad3dde5`, com SDKs, missões, namespace, observações
e retirada real. Perfil atual `dcca23be27aad602412be2564433337f5b76604a6a9bb80a7f11341653428ca3`.
Os registros antigos abaixo permanecem como histórico de evidência de cada fonte.

**Fechamento previsto naquela revisão:** qualificar o conserto de reconhecimento de objetos após
troca de material/round trip do Blockly, aplicar a migração privada com backup/CAS,
concluir a matriz geral do monorepo e implantar/verificar o conjunto. O CI completo
48965436921 encontrou esse caso real no Pinta → Estúdio e fixtures antigas do Admin
e do BFF Python; não é um aceite. Correções e regressões correspondentes estão na
candidata. Ainda não houve deploy deste motor nem alteração de dados de alunos.
Os registros abaixo documentam os incrementos anteriores; as pendências descritas
em cada baseline se referem àquela fonte. A evidência mais recente está no fim.

**Lote concluído — aulas:** ligado `SectionProgressionService.checkProject` ao lease de
referências privadas já qualificado. Capturar a associação da parte por revisão
do bloco, estrutura, workspace e critérios; manter a autorização do baseline/sala
e do perfil em cada atestado e antes de salvar progresso. Compor os serviços de
fonte/namespace no servidor quando o executor estiver configurado, sem expor
referências no HTTP da criança. A ausência de leitor/configuração ou associação
inválida deve recusar a avaliação, sem retomar comparação nominal.

Qualificação do lote: compartilhar o transporte controlado já usado no QA do
namespace para os testes HTTP das aulas; manter snapshots, políticas, comprovantes,
grader e controle de progresso reais. Acrescentar associação correta, ausência de
vazamento, troca da referência durante execução, cancelamento e autoria inválida.
Rodar regressões/tipos/banco exclusivamente no GitHub e atualizar este plano.
Os lotes seguintes de missões e bibliotecas foram implementados e qualificados;
migração, aceite hospedado e implantação permanecem no fechamento descrito acima.

**Execução contínua autorizada em 12/12:** a Helena determinou seguir até concluir
toda a implementação, integração nas stagings local/remota e publicação, sem
paradas entre lotes. Preservar as outras frentes; executar testes/builds pesados
apenas no GitHub; manter um único caminho público ao final do corte.

**Aceite das aulas:** fonte de produção `eacea458c4`, QA final `30ad1b6f94`.
Referências 48955413014 APROVADAS: contraprova histórica do HTTP 200 indevido com
referência inválida, restauração da candidata, 96 contratos, 28 HTTP, cinco testes
PostgreSQL e tipos Members. A primeira rodada foi rejeitada por alias de objetos
no transporte de teste; `58458d450f` separa os fatos de cada fonte e acrescenta o
controle de que o gabarito não fornece o laço que falta ao aluno. Cancelamento após
admissão também aprovado, com retirada confirmada e sem execução/progresso.
Matriz 48955457695 APROVADA nos nove jobs: 1297 funcionais/29 grupos, banco,
inventário 157/1995, observador e tipos dos cinco pacotes+runtime.test. Focal
48955413051 APROVADO nos cinco jobs. Core/runtime executável não mudou em relação
à imagem 48907720295; sua prova não substitui o futuro aceite hospedado da integração.

**Autoria implementada e qualificada:** o ensaio identifica a seção e lê somente seus exemplos
no rascunho persistido da revisão autorizada. `referenceProject` deixa de ser fonte
de autoridade do navegador. Compartilhar a projeção SQL com o leitor publicado;
recusar seção/workspace/revisão incorretos e conservar os snapshots antes do próximo
await. Qualificar SQL real, escopos/cópias/cancelamento e o ensaio HTTP com o mesmo
grader, incluindo mudança de rascunho durante execução. Continuar em seguida com
missões/bibliotecas e os demais gates, sem aguardar nova confirmação.

Aceite da autoria: fonte `bf226ef7d9`, ajuste de QA `32489e512d`.
Referências 48957528635 APROVADAS nos três jobs (contratos/histórico, sete casos
PostgreSQL e tipos Members). Matriz 48957795175 APROVADA nos nove jobs; ensaio real
do navegador 48957269295 aprovado. Geração remota 48957299992 aprovada: os oito
arquivos resultantes são idênticos aos existentes, mantendo o perfil `cf3aa1f2…`.
Não houve geração pesada local nem alteração de imagem executável neste lote.

**Missões em implementação:** o produtor Arquipélago encaminha ao Members a revisão
publicada fixada, o gabarito privado e a conta real do dono, além do sinal de
cancelamento. O Members prende os snapshots privados à autoridade da chamada
interna autenticada e limitada; essa autoridade não é uma nova prova de acesso do
aluno. Antes de persistir tentativa/prêmio, o jogo relê publicação/disponibilidade.
Uma revisão nova não invalida a publicação anterior já aberta, mas arquivamento e
perda de disponibilidade impedem gravação. As referências também alimentam o
avaliador JavaScript, preservando o programa original. Testes, tipos e banco
continuam exclusivos do GitHub; nenhuma publicação foi feita neste lote.

**Ordem obrigatória do corte dos serviços:** publicar o produtor Arquipélago com os
campos internos novos antes de ativar o consumidor Members que os exige. A API
pública e o navegador não recebem gabarito nem novos campos de autoridade. O teto
privado S2S acomoda três projetos UTF-8; o teto público do aluno é preservado.

**Bibliotecas em implementação:** a tentativa continua presa à revisão editorial e
à variante publicadas. Ler os dois objetos privados por hash e audiência, conferir
bytes/SHA-256 e encaminhar as referências ao mesmo avaliador JavaScript. Não ampliar
a admissão da biblioteca para Python, que ainda não faz parte do seu contrato.
Conferir todos os critérios da etapa em um lote, com resultados por critério, em vez
de repetir a preparação/execução para cada critério. Preservar o controle de revisão
do projeto salvo, a requalificação de sessão/acesso e a transação antes da evidência.
Versão da evidência: `members-semantic-section-objectives-v2`. Leitor R2 usa as
credenciais privadas já previstas; sem configuração ou material íntegro não há
aprovação nominal. Cobrir nomes coerentes, um conceito ausente, material corrompido,
retirada e autoridade no PostgreSQL remoto; nenhuma medição de teste simulado será
apresentada como ganho real de latência pública.

**Qualificação dos consumidores — atualização:** a candidata das bibliotecas
`eb91196465` passou contratos e PostgreSQL em 48960601121: 36 testes de banco nas
quatro suites (referências de aula, semântica das bibliotecas, tentativas e autoridade).
A primeira rodada apontou a posição errada do argumento de referências no transporte
de QA; `ffac8c5e6f` corrigiu o contrato sem afrouxar os resultados esperados. Tipos
continuam em execução. Nas missões, os contratos passaram em 48959768369 e
48960601116; o teste de perda de disponibilidade revelou uso do cache de apresentação
de 30s na cerca final. `07589f104e` acrescentou leitura atual fora desse cache antes
da persistência, mantendo o cache das telas. Tipos das fixtures ajustados em
`eb91196465`, sem casts para simular documentos válidos.

**Corte único em qualificação:** `PythonProjectCheckerService.grade` exige o lease
privado e o serviço de namespace; ausência não retoma o avaliador nominal antigo.
Retirar a extração estrutural duplicada da execução e o pedido nominal de missão:
o compilador privado prova conceitos e o SDK original continua provando a execução
saudável. Os antigos testes de borda passam pelo namespace real com transporte
controlado, sem mock de veredito; as contraprovas históricas restauram também o
grader antigo fixado e depois conferem a restauração exata da candidata. Ainda não
publicar até concluir as qualificações, inventário/migração e aceite de desempenho.

**Conciliação da base em 12/12:** preflight remoto 48961150564 apontou nove conflitos
contra a staging `407bd1de5b1ad4d5d95e83808164ef6998403b5d` (1831 arquivos
alterados desde a base anterior). Merge dessa fonte na candidata, com preservação
das notas/desenhos/investigações, entregas Pensa, nova apresentação por faixa e
regras de autorização atuais. `observado` continua na aula, limitado e vindo da
execução real; o ensaio Admin remove esse campo do DTO estrito. A regressão da outra
frente foi adaptada ao contexto privado persistido, não removida. Os arquivos
gerados conflitantes ficam temporariamente nos bytes da candidata até serem
regerados e conferidos no GitHub. Este merge não é implantação nem aceite final.
Bibliotecas `eb91196465`: 48960601121 APROVADO nos três jobs, incluindo os tipos
Members e os 36 testes PostgreSQL. Corte Python `dac1a7c5b5`: contratos, ciclo
nativo e tipos Core aprovados no focal 48961127602; matriz funcional
48961127550 aprovada (tipos/observador não fazem parte do push automático).

Geração da fonte conciliada `fea251cc98`: 48961900616 APROVADA. Importados os dez
arquivos dos artefatos sem geração local, com SHA-256 da origem e do destino iguais
(`output/merged-fea251/import-receipt.json`). Mudaram o perfil e os três bundles
Python; os seis restantes são idênticos. Perfil atual da conciliação:
`dcca23be27aad602412be2564433337f5b76604a6a9bb80a7f11341653428ca3`.
A guarda da rodada automática 48961862411 recusou corretamente o playtest antigo
antes desta importação. Requalificar a matriz completa e a imagem exata; a imagem
da base anterior não substitui essa prova. Nenhum deploy ou dado de aluno alterado.

**Incremento qualificado — identidades de acessos/métodos por escopo:** a análise Core única
passa a atender chamadas, acessos e bindings. Preserva o último lookup real de
dicionário de módulo e recusa herdar uma identidade de prefixos opacos do SDK.
Os leitores de identidades compõem método canônico/import aliases com contexto
de revisão/SDK; o comparador de papéis pode receber identidade local explícita,
conservando o vínculo léxico do receptor. O host prepara e sela seletores de acesso/
binding em outra resposta declarativa, sem probes ou resultado de objetivo.
Preparados 68 projetos nativos, pares local/global com nomes e aliases diferentes,
contraprova com funções/receptores reordenados e testes de contexto, adulteração e
espera. Native 48841402040 APROVADO nos três jobs. Focal 48839411234 APROVADO:
234 contratos, sete casos nativos de classes SDK, dois ciclos RPC/SQLite e tipos.
Matriz 48840700999 APROVADA nos nove jobs: 1273 funcionais e tipos dos cinco pacotes.
Os callbacks ainda não foram ligados ao fluxo de composição dos leitores/conceitos.

**Base anterior — candidatos privados vinculados ao SDK original:** o coordenador do
host prepara a projeção declarativa, descobre os imports no mesmo fluxo de curadoria
e sela candidatos com o contexto/captura SDK. A saída tem tag explícita e não pode
conter lookups, probes ou papéis de execução. Não substitui o cache dos probes.
O leitor de identidades de imports aceita escopos de função apenas com a origem
deferred e o índice nativo coerentes. Ainda pendentes a composição de identidades
de acesso/métodos/conceitos e os leitores públicos. Testes novos preparados para
mutação, recaptura SDK, revogação/cancelamento, origem desconhecida e pedidos
alterados durante espera. Focal 48829663727 APROVADO: 229 contratos, sete casos
nativos de classes SDK, dois ciclos RPC/SQLite e tipos. Native 48829663433 APROVADO
nos três jobs, incluindo 60 projetos compilados sem execução e as identidades
deferred nos scopes nativos. Referências protegidas 48829663453 APROVADAS nos três
jobs. Matriz 48830480040 APROVADA nos nove jobs: 1268 funcionais, banco, inventário,
observador e tipos dos cinco pacotes.

**Base anterior — imports dentro de funções:** projeção declarativa separada, reutilizando
o mesmo carregador/member lookup/import dotted-as. Não cria globais com nomes locais
nem altera uma projeção já preparada para probes. O consumidor passa a conservar a
origem léxica de aliases opacos importados e a aplicar a mesma recusa de alterações
no mecanismo de importação, inclusive após reexports/aliases locais. Native 48824236637
APROVADO nos três jobs: 60 projetos nativos (os 38 anteriores mais 22), cinco testes
do guard compartilhado e regressões/reconciliação. Focal 48824236697 APROVADO: 218
contratos, sete casos nativos de classes SDK, dois ciclos RPC/SQLite e tipos.
Matriz 48824975060 APROVADA nos nove jobs: 1257 funcionais, banco, inventário,
observador e tipos dos cinco pacotes.
Não representa execução/inicialização nem aprovação de objetivo. Ainda falta ligar
essa projeção à curadoria privada do host e às identidades de imports/acessos que
compõem os papéis/conceitos. Sem alteração dos leitores ou integração de saída.

**Baseline anterior — candidatos a métodos de objetos:** consumidor Core cruza as
origens nativas com os módulos/imports já projetados e a identidade de classe/método do
SDK original. Inclui aliases de construtor, receptor e método, homônimos, arquivos próprios
e invalidação conservadora de escritas/exclusões. Ainda NÃO é prova de tipo vivo, chamada
executada, inicialização ou aprovação de objetivo. Imports locais/deferidos continuam
inconclusivos até integração com o resolvedor compartilhado; não inferir pelo nome.
Native 48805711776 APROVADO: 38 projetos CPython compilados sem execução, controle histórico
do alias `mover = caneta.forward`, tipos e regressões nativas/reconciliação. Focal 48803642490
APROVADO: 218 contratos, sete casos de classes SDK, dois ciclos RPC/SQLite e tipos.
Matriz 48805800057 APROVADA nos nove jobs: 1257 funcionais, banco, inventário, observador
e tipos dos cinco pacotes. Todos os processos pesados permaneceram no GitHub.

**Base anterior — origens do compilador:** origens de valores e exclusões léxicas no
compilador, fonte `6e3a36aae2`, contratos importados em `1a3766100b`. O produtor liga
caminhos/chamadas às definições reais e conserva reatribuições, parâmetros, sombra,
nonlocal e exclusões sem afirmar tipo/execução. Native48789778812 APROVADO:22 casos
novos CPython e13 contratos Core; matriz48789785434 APROVADA nos nove jobs, com
1256 funcionais/29 grupos. Imagem48789780816 APROVADA: quatro fluxos privados,
51 missões,12 cenários/252 observações e seis curadorias. SDK candidato `e79c0df2…`,
perfil `0e6d839d…`. Prova direta48795727178 APROVADA no mesmo SDK/imagem preservados:
tipos runtime.test, análise privada, inspeção e caso de construtor/alias de método/
exclusão sem executar os programas. Onze recibos conferidos. Naquele lote, alterações
posteriores à imagem eram somente QA/CI/documentação. O consumidor que cruza esses
fatos com o SDK foi qualificado depois; conceitos e leitores continuam pendentes.
Nenhum leitor público foi ativado.

**Métodos do SDK já qualificados:** identidade de métodos do SDK original na fonte canônica
`415f91eaa8`, contratos gerados importados em `5d2a736643`, QA final `2f06faff92`.
O inventário distingue aliases reais de homônimos, preserva herança e recusa lookup
dinâmico/dicionários alterados sem executar descritores para descobrir métodos.
Focal48779054760 APROVADO: sete CPython,217 contratos e dois ciclos RPC/SQLite,
com tipos Core/Members/runtime. Matriz48779259090 APROVADA nos nove jobs, incluindo
1243 funcionais/28 grupos. Imagem48779189625 APROVADA com quatro fluxos privados,
51 missões,12 cenários/252 observações e seis curadorias. SDK candidato064809fb…
e preservado57d920e5… qualificados separadamente; o segundo passou na rodada48778678581.
Perfil `f8b1b490…`, gerado/conferido no GitHub. O relatório Turtle final tem11 classes,
197010 bytes/257 páginas; não é medição de latência. O vínculo desses métodos à
construção/aliases do aluno ainda está pendente, assim como os conceitos e destinos.
Nenhum leitor público foi ativado e não houve integração/deploy do motor parcial.

**Composição privada já qualificada:** execução na fonte `7fcc8e1c5f`. O namespace
prepara um lote único de caminhos, incluindo membro de primeiro nível, e o mesmo grader
executa o pedido canônico, reatesta os recibos e confirma a retirada das sessões antes
de devolver um resultado. O contexto privado é host-only e ainda não foi ligado aos
leitores públicos; critérios estruturais são recusados nesse contexto até seu vínculo
léxico. Diagnóstico de sintaxe não é relabelado como execução no SDK original. O focal
atual passou 212 contratos, incluindo os controles históricos e a captura tardia de
sessão; tipos Core/Members/runtime aprovados. A matriz48757254279 também passou nos nove
jobs, com 1243 funcionais/28 grupos e os gates de banco/inventário/observador/tipos.
Imagem48759997304 APROVADA na fonte de QA `ba19f210cd`, com código executável igual a
`7fcc8e1c5f`. Conferidos quatro casos integrados: nomes/arquivos diferentes com retorno
correto, substituição da função com retorno errado, revogação após executar e sintaxe
inválida. As sessões foram retiradas; revogação/sintaxe não devolveram um resultado.
Também passaram 51 missões, 12 cenários/252 observações de namespace e seis curadorias.
Perfil `eef1259c…` gerado/conferido no GitHub48755007597 e48755901901.
Os leitores continuam inativos para esse contexto; nenhum deploy deste incremento.

**Ponte canônica já qualificada:** ponte única entre a seleção verificada e o executor canônico
Python, fonte `2c11d8c6a7`. O pedido mantém a identidade dos critérios privados e passa
apenas ações, argumentos e endereços de módulos conferidos contra a revisão. A resposta
traz prova de seleção, instâncias e pose; servidor refaz a normalização antes de julgar.
Perfil `ed4f5bbc…` gerado e conferido no GitHub48744333626, importado sem geração local.
Focal48744708406 APROVADO:28 testes e tipos Core/runtime.test. Matriz completa48744711951
APROVADA nos nove jobs:1230 funcionais/28 grupos, cinco PostgreSQL, inventário157/1995,
observador externo e tipos dos cinco pacotes+runtime.test. Nova imagem48744707169
APROVADA:51 cenários de missão,18 com seleção resolvida, incluindo as três famílias
gráficas, funções assíncronas/entrada, módulo já carregado e falhas reais do programa.
Doze cenários de namespace/252 observações e seis curadorias do SDK também aprovados;
recibos conferidos. Ainda falta compor a análise privada com o grader e os destinos.
Nenhuma integração externa/deploy deste lote.

Controle histórico adicional48747319999 APROVADO na fonte8c050ae1fb: confirmou a falha
exata de captura na fonte anterior, restaurou o validador atual e passou novamente
os28 contratos/tipos Core/runtime.test. Esse delta posterior contém somente QA/CI;
o código executável permanece idêntico ao da imagem2c11d8c6a7 qualificada.

**Contrato de dono já qualificado:** dono técnico comum entre grader público,
referências, análise e namespace Python, incluindo perfil escolar sem conta familiar.
Matriz48689807503 APROVADA na fonte `502a359a98`:1209 funcionais/27 grupos, banco,
inventário, observador e tipos dos cinco pacotes. Focal48689809139:199 contratos,
ciclo SQL/RPC e tipos aprovados; prova da divergência real na base anterior e restauração
das fontes confirmada. Referências48689809280:57 contratos e cinco PostgreSQL aprovados.
O contrato aceita null explícito, recusa ausência e conserva os hashes públicos atuais.
Não altera progresso, chave de projeto do crachá, autorização ou catálogo. A ligação do
namespace ao julgamento ainda está pendente.

**Autoria já qualificada:** autoria com avaliador sob demanda. Matriz48679589612
APROVADA na fonte `7c716617db`:1199 funcionais/27 grupos, banco/inventário,
observador e tipos dos cinco pacotes. Chromium48680066371 APROVADO: quatro cenários
com chunk atrasado, troca de projeto/parte e desmontagem; zero chamadas de execução,
sem mutação e sem resultado tardio. Modelos do Admin:−14,96% Brotli; não é medição
de latência. Gate de chunks48680704226 APROVADO, sem parser/gerador/verificador
no carregamento inicial do componente de critérios. O custo
da biblioteca completa permanece; foi retirado do carregamento não solicitado.

**Base conciliada qualificada:** staging `a395dd944b` incorporada à branch
isolada, preservando Multiplayer, extensões, crachá escolar e as regras novas da
Jornada. Matriz completa48625471107 na fonte `fa757f87f5`:1182 funcionais/26 grupos,
cinco PostgreSQL, observador e tipos dos cinco pacotes. Reconciliação48624964465:
95 contratos JS,49 consumidores de prévia/laboratório/sala e66 contratos Python.
Inventário atualizado:157 manifestos/1995 objetivos. Imagem48621650359, fonte
executável `e4b7b3fd22`:12 cenários/252 observações, seis curadorias do SDK candidato
57d920e5… e seis do SDK anterior d4db58ba…; recibos conferidos. O ajuste posterior
de checkScope é de tipos/testes/CI, sem mudança executável da imagem.

**Próxima entrega:** conectar o julgamento canônico e os consumidores concretos,
confrontando os critérios com o inventário atualizado. Permanecem pendentes os
casos de resolução necessários a esses critérios, a migração protegida e o aceite
de desempenho público. A conciliação ocorreu da staging para a branch isolada;
não houve integração do motor na staging, implantação ou alteração de alunos.


| Entrega | Situação comprovada | O que ainda impede encerrar |
|---|---|---|
| Inventário |157 manifestos,1995 objetivos; inventário48625471107 aprovado | Confronto final com todos os cadastros/status e conteúdo local das outras frentes |
| Papéis privados JS | IR, fonte JavaScript capturada e `rawJS`; dependências, funções equivalentes e aliases privados de entrada/solução qualificados em47702781197 | Fluxo geral, aliases de valores/importações, conceitos em escopos privados locais e demais destinos |
| Conceitos JS | Declaração/chamada ligados ao vínculo léxico, com controles de sombra, propriedades e ausência | Integração do contrato em todos os destinos e migração dos critérios |
| Referências de aula | Leitura privada por parte/revisão e lease conta/perfil ou perfil escolar; dono técnico comum em502a359a98;57 contratos e cinco PostgreSQL em48689809280 | Ligar o serviço ao julgamento e aos leitores concretos dos demais destinos |
| Evidência Python | Grafo v2, namespace e acessos vinculados v1; corpus48624964465 e imagem48621650359 aprovados na base conciliada; módulos/instâncias e frame nas três famílias qualificadas | Objetos/SDK implícito e aceites no fluxo integrado |
| Resolvedor Python | Arquivos/imports, caminhos e atributos em corpos para módulos próprios/SDK curado e acessos locais estruturais;35 casos nativos/17 execuções;199 contratos focais48689809139 e matriz1209 funcionais48689807503 aprovados | Objetos runtime/aliases gerais, APIs implícitas/star, fluxo/conceitos e julgamento integrado |
| Sondas Python por instância | Ponte/frame qualificados em48621650359:12 cenários/252 observações em Turtle, Actor/pgzero e pygame Group; posição aplicada, cópia/dicionário, nomes renomeados e ciclo gráfico | Blit direto/LayeredDirty/grupos customizados, objetos/locais/injeções tardias e julgamento/destinos; pose não aprova por identidade |
| Executor canônico Python | Requalificado em48759997304:51 cenários,18 seleções resolvidas; prova de endereço/instâncias/frame refeita no receptor; matriz1243 funcionais aprovada | Ativar os consumidores concretos e concluir critérios estruturais/objetos antes do corte geral |
| Composição privada da execução Python | Imagem48759997304 aprovada: quatro casos integrados; seleção em lote, recibos vivos antes/depois e encerramento anterior ao resultado; focal212 e matriz1243 aprovados | Conceitos estruturais, objetos/SDK, mensagens dos elementos do aluno e ativação de todos os leitores; ainda não há corte público |
| Curadoria inicial do SDK Python |18 casos nativos,7 contratos/projeção; cinco ambientes e topologia, com APIs/aliases, origens opacas e inventário limitado; candidata57d920e5… e SDK anterior d4db58ba… requalificados em48621650359 | Admissão/lease e consumidor qualificados; consolidação dos imports/arranques, injeções tardias/objetos e julgamento |
| Análise privada Python | Compilação estática dos3 snapshots e consumo conjunto da curadoria qualificados, com atestação de fontes/SDK e limpeza | Matching global, consumidores/destinos, coordenação da execução e julgamento no fluxo público |
| Serviço privado do SDK Python |38 testes de contratos/cliente/isolamento;7 cenários SQL/RPC reais;5 ambientes com adaptador/driver de produção; imagem48370073732 e matriz48368971134 aprovadas | Consumidor com descoberta por snapshot e lease conjunto qualificado; consolidar capturas, objetos/fluxos/julgamento e aceite integrado |
| Consumidor privado Python |212 contratos focais48757255538; dono escolar/família coerente; composição de execução no mesmo grader qualificada em48759997304 | Objetos/injeções tardias, fluxos/conceitos e ativação dos destinos; o contexto privado atual recusa critérios estruturais |
| Serviço privado Python | Cliente/ingresso S2S, SQL próprio e ciclo de limpeza qualificados; preparação privada Members e admissão do compilador qualificadas em47786668510 | Julgamento e consumidores concretos ainda pendentes; aceite hospedado após integração |
| Autoria, fonte e observador | Autoria sob demanda na matriz48679589612:1199 funcionais e cinco pacotes tipados; quatro cenários Chromium48680066371; fronteira48680704226 aprovada; avaliador único | Aceite com loader Next final e demais consumidores/julgamento/migração |
| Desempenho | Reuso SDK:6→2 capturas e26,9→9,4s controlados. Modelos Admin:−14,96% Brotli; gerador/parser fora da abertura de critérios; biblioteca completa ainda+23,83% | Latência pública e primeira verificação3D ainda sem aceite da meta de15s; custo do primeiro teste continua a medir |
| Integração/publicação | Motor completo ainda não integrado às stagings nem publicado | Matching e fluxos restantes, consumidores/destinos, migração de critérios, desempenho e nova qualificação da fonte integrada |

A qualificação anterior completa47688093959 passou na fonte `e55e8e89fd`, incluindo tipos
Core/Studio/Members. Ela não substitui a qualificação das alterações posteriores de autoria.

As seções seguintes preservam a cronologia e as evidências de cada lote. Referências a
"próximo passo", "pendente" ou distribuições anteriores dentro de um lote descrevem aquele
momento; o estado e a próxima entrega atuais são os do quadro acima e do último aceite abaixo.

## Lote qualificado — serviço privado Python (07/12)

Implementados na branch isolada o contrato S2S, o cliente com autorização atual em cada etapa,
o ingresso autenticado e o coordenador `PythonSourceAnalysisJob`. O coordenador conserva
metadados em blocos de64KiB e fontes de até1MiB no próprio SQLite; nenhum gabarito vai ao
armazenamento público ou ao projeto do aluno. Uma transação síncrona une a retirada do pedido
à exclusão dos dados, impedindo reenvios tardios. Alarmes persistidos antes da alocação cobrem
prazo, cancelamento, retomada de limpeza e exclusão final. O comprovante serve somente para
compilação, vincula contexto/revisão/compilador e exige atestado atual do coordenador; não
aprova objetivo nem concede acesso. Os dados são apagados ao encerrar; só o comprovante mínimo
expira em até15min, com retenção técnica de60s para a cerca de cancelamento.

**Qualificação deste lote:** fonte `40d34d1bac40c93714b24b697acf9d0cef59de47`.
Focal [47779639827](https://github.com/informach/sistema-zero/actions/runs/47779639827)
APROVADO:22 testes de contratos/cliente/ingresso/isolamento, tipos Core/runtime (incluindo
os testes) e um harness RPC/SQLite real em workerd no GitHub. O harness cobre5 cenários:
sucesso/reinício, cancelamento anterior à abertura, limpeza com falha, resposta de limpeza
perdida e cancelamento durante a execução. Exercita fonte de1MiB, metadados em múltiplos
blocos de64KiB, proteção de dono/geração, reenvio tardio e expiração do atestado após retirada.
O SDK desse harness é controlado: não serve como prova de compilação nativa ou aceite hospedado.

Matriz ampla [47779629865](https://github.com/informach/sistema-zero/actions/runs/47779629865)
APROVADA na mesma fonte:1011 testes funcionais em23 grupos,4 PostgreSQL,3 inventário,
10 testes nativos/observador/navegador e tipos dos cinco pacotes. Os7 casos internos CDP não
são contados novamente. A imagem [47779635167](https://github.com/informach/sistema-zero/actions/runs/47779635167)
também APROVADA: cinco cenários da análise privada no SDK real, incluindo o adaptador completo
com3 projetos/12 fontes, uma navegação,5 compilações/7 reutilizações e destruição confirmada.
Os controles negativos continuam exigindo falha pelo motivo exato e ausência de relatório.
Nada deste lote foi integrado ou implantado. A correção do contrato
de deployment foi comprovada no percurso real: só release/distribuição atravessam a fronteira;
metadados derivados da validação não entram no DTO estrito do compilador.

SDK oficial único,131 arquivos, com Pinta e análise privada:
`0e5451bdb040dee1d9fb486e4bbc4d5ae4d3a9f67225af4a00ff79851ce4fa3d`.
Perfil final: `0254abdc82b893cea9453132d88c878af12c9d1741e16d08a9ca5a33b4c370d2`.
Artefato remoto `studio-runtime-image-40d34d1bac40c93714b24b697acf9d0cef59de47`,
510.739.946 bytes; digest do ARQUIVO do artefato, não ID Docker:
`sha256:80b53a8fccc2348af200af3963e61d180d71fad8bd81d8ec947d34ded33bde45`.
Não baixamos a imagem localmente nem mudamos catálogo, distribuição ativa ou dados de alunos.
Somente19 arquivos de código passaram pelo Biome local leve: zero ajustes/avisos; testes,
compilação, geração de contratos e imagem foram executados no GitHub.

### Lote qualificado — referências e preparação Python no Members (07/12)

Implementados `captureLessonPythonObjectiveReferences`, o lease privado comum e
`PythonObjectiveSourceAnalysisService`. A leitura de entrada/solução usa a associação da parte
e a revisão do bloco, com consulta escalar de validade; não relê os gabaritos em cada etapa.
A autorização recebe a tupla completa fixada de aula/bloco/parte/revisão/estrutura e precisa
verificar também workspace, critérios e baseline. Uma permissão genérica de curso não basta.
O lease está vinculado à conta/perfil e conserva cópias dos modelos; erros na autoria nunca
viram ausência nem fallback de solução antiga. Só a ausência legítima pode usar o projeto inicial.

O serviço seleciona um compilador ativo com as capacidades de lote/grafo v2, da mesma versão
CPython, pelo catálogo do host. Confere a metadata verificada do Worker; nem projeto nem HTTP do
aluno escolhem outro compilador. Os snapshots preservam ID, runtime, lock, extensões, revisão
e assets; somente fontes Python são transferidas. Um leitor de materiais protegidos não pode
reclassificar o snapshot como se usasse outro ambiente. Critérios/referências entram no contexto;
retirada de permissão/revisão ou revogação do compilador interrompe o aceite. Erro de sintaxe no
modelo da professora é técnico, sem devolver a evidência privada como erro da criança.

Fonte `09b854d38e2795a7a84674f5878f75a12bfbf048`. Focal
[47786668510](https://github.com/informach/sistema-zero/actions/runs/47786668510) APROVADO:
17 testes,5 PostgreSQL reais e tipos Members. O controle por mutação retira a cerca de ambiente
na cópia isolada do CI e exige a falha exata por promessa resolvida indevidamente; o arquivo é
restaurado em `finally`. Com a cerca presente, o leitor que troca o SDK é recusado. Todos os testes
e esse controle rodam só no GitHub. A matriz completa
[47786667892](https://github.com/informach/sistema-zero/actions/runs/47786667892) também APROVADA
na mesma fonte:1028 testes funcionais em24 grupos,5 PostgreSQL reais,3 de inventário,10 do
observador/navegador/lifecycle, tipos dos cinco pacotes e dos testes do runtime, perfil/fronteiras.
Os7 casos internos CDP não são somados novamente. A qualificação anterior47784919144, na fonte
`9b275caaeb`, também passou; a nova rodada cobre a API de contexto completo e a cerca do leitor.

O SDK oficial/imagem47779635167 continuam a prova do produtor: a árvore de runtime/Core/Snapshot
incluída nessa imagem não mudou neste lote, conferida por diff e perfil; não reconstruir uma imagem
idêntica apenas para qualificar os novos consumidores Members. Antes da implantação do motor
integrado, qualificar novamente a imagem da fonte final e reconciliar as alterações das outras frentes.

**Limites mantidos:** o serviço ainda não está ligado ao `PythonProjectCheckerService`, ao
progresso ou às recompensas. A fronteira comum admite leases de autoria/missão/biblioteca, mas
esses destinos ainda precisam dos seus leitores e conferências concretos. Namespace/imports,
fluxo/aliases, consumo do atestado na execução e migração dos critérios seguem pendentes.
Materiais regionais protegidos exigem o leitor autorizado do destino; o novo callback não prova,
sozinho, seu aceite hospedado. Não houve integração, implantação, ativação de catálogo nem escrita
em projetos, progresso ou prêmios de alunos. A meta de desempenho integral continua pendente;
medir também custo de autorização/materialização, frio e repetição. Conferência local: Biome leve
em10 arquivos de código, sem ajustes/avisos e diff sem whitespace.

### Lote qualificado — produtor do namespace público Python (07/12)

Implementada a evidência nativa opcional `bindings.namespace.version:1`: ordem das declarações,
imports e aliases diretos, exportação literal `__all__`, raízes reservadas do compilador, slots
com escrita fora do módulo e caminhos de mutação. Declarações condicionais, destruturação,
encadeamento de aliases e definições decoradas permanecem incertas. Importações relativas não
são rotuladas como stdlib por coincidência de nome. Reflexão, exportações dinâmicas e alterações
de `sys.path`/`sys.modules`/importlib são limitações explícitas. O produtor não importa fontes,
não executa callbacks, soluções, decorators ou anotações para descobrir nomes.

A passagem nova é limitada pelo orçamento comum. A classificação de escrita fora do módulo
percorre definições uma vez, sem cruzar todas as definições com cada símbolo. Caminhos e nomes
públicos respeitam profundidade/tamanho também na fronteira nativa; eventos e mutações têm
limites, deduplicação e validação de referências/escopos. O leitor admite relatórios de SDKs
fixados anteriores sem inventar o campo ausente. A distribuição oficial única acrescenta a
capacidade `python-public-namespace-v1`, mantendo Pinta e as demais capacidades.

**Este lote entrega o produtor, não o resolvedor entre módulos.** O serviço Members ainda
seleciona lote/grafo v2; não foi ligado ao julgamento nem passou a aceitar objetivos por esses
metadados. A declaração não prova presença em runtime, valor, execução saudável ou correção.
O resolvedor precisa exigir a capacidade e o campo nativo antes de consumi-los.

#### Critérios do próximo consumidor entre módulos

- Usar o diretório de importação real do entrypoint e resolver módulos/pacotes/namespace packages
  próprios; `.pyi` não é módulo executável. Conservar identidades distintas para `__main__` e
  módulos importados, mesmo quando o arquivo físico coincide.
- Distinguir origem do valor de armazenamento local: `from ... import` e aliases preservam seu
  slot local; não representam a memória viva do exportador. Reatribuições precisam de identidade
  por ocorrência, não apenas arquivo/nome. Escritas globais em funções não podem descartar uma
  memória legítima; os efeitos e valores continuam dependentes da observação real.
- Confrontar raízes/APIs do SDK de EXECUÇÃO de cada projeto, incluindo módulos fornecidos, não
  presumir os do compilador novo. A lista nativa reservada indica candidatos da stdlib/bridge,
  incluindo nomes que podem não estar disponíveis neste ambiente; não prova instalação,
  precedência ou API no SDK original. Imports externos sem contrato/exports, precedência não
  demonstrada, ciclos parciais e mutações não resolvidas permanecem inconclusivos.
- O SDK atual declara em `providedModules` somente a família de áudio portátil; esse campo não
  inventaria stdlib, Turtle, Pygame/Pgzero, Raylib ou Pinta. Confrontar artefatos e hooks do SDK
  fixado, inclusive módulos pré-carregados e ordem de `sys.path`. Em `install_turtle`, por exemplo,
  o diretório oficial entra na posição1, sem pré-importar Turtle: `turtle.py` autoral tem precedência.
  `install_pgzero` também chama `runner.prepare_mod` antes do código principal: o namespace
  inicial pode conter APIs injetadas sem import explícito. `install_pygame` detecta o módulo
  autoral `pygame.py`/pacote e preserva sua precedência, sem instalar a bridge sobre ele.
  Só uma colisão de precedência não demonstrada deve ficar inconclusiva; não proibir módulos
  próprios válidos nem fabricar globais a partir de uma lista genérica do compilador.
- Respeitar `__all__`, nomes privados e ordem de sobrescrita no `import *`. Não importar um módulo
  só para inspecioná-lo nem executar a solução autoral. A API propõe alvos de observação sobre o
  programa original; não aprova objetivos por uma previsão de estado.
- Conferir a sonda antes de ligá-la ao resolvedor: `_mission_module` atual põe a raiz do projeto
  em `sys.path` e importa pelo caminho pontuado; isso pode criar `src.helper` separado de `helper`
  já carregado pelo entrypoint `src/main.py`. `function_returns` atual busca nome simples no dict,
  e sondas de valor têm profundidade4. Arquivo físico igual não prova a mesma instância. Resolver
  seletor/identidade e capacidade do observador do SDK ORIGINAL; não importar módulo não usado,
  reescrever o programa nem tratar uma segunda instância como evidência do estado original.
- Compartilhar orçamento/detachment, consultar só módulos necessários e provar a correspondência
  em fixtures nativas com controles de resultado correto/incorreto, seguidos do SDK real.

Focal [47797702909](https://github.com/informach/sistema-zero/actions/runs/47797702909)
APROVADO na fonte `499309298ee3a4ec5aa504237d4783e6f1606002`: 24 testes novos CPython3.14.2,
44 relatórios novos lidos pelos contratos Core/Studio, os 16 testes nativos anteriores com 79
relatórios, 26 cenários de resolução file-local com 13 execuções reais e 4 veredictos canônicos.
Também 18 testes Core (seis novos) e 25 Studio, zero falhas. As fixtures de análise não executam
imports, raises, loops ou soluções autorais. Os testes de resolução anteriores observam somente
as fixtures controladas do aluno em processo separado; não são prova de imports entre módulos.

A revisão corrigiu falsos sinais de exportação por `__all__` local e de mudanças de imports por
`len`/`sum`, além de conferir mutações por alias de import local sem confundi-lo com parâmetro do
mesmo nome. A ordem de efeitos de defaults/headers precede o vínculo da função/classe concluída, inclusive
quando um default escreve no nome anterior da própria função. A matriz ampla
[47795414735](https://github.com/informach/sistema-zero/actions/runs/47795414735) APROVADA na
fonte `6c01784511`: 1034 testes funcionais em 24 grupos, 5 PostgreSQL reais, 3 inventário, 10 do
observador/navegador/lifecycle e tipos Core/Studio/Members/Admin/runtime, inclusive os testes do
runtime. Os 7 casos CDP internos não são somados novamente. A imagem/SDK final também foi aprovada, conforme o aceite abaixo. A comparação
`6c01784511..499309298e` altera somente `analyzer.py` e seu ensaio nativo; os contratos/consumidores
TypeScript e os arquivos gerados são idênticos. Não repetir a mesma checagem de tipos por essas
duas mudanças Python: usar a matriz `6c01784511`, o focal final e uma imagem nova da fonte `499309298e`.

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

Referências da semântica: [import system](https://docs.python.org/3.14/reference/import.html),
[import statement](https://docs.python.org/3.14/reference/simple_stmts.html#import) e
[`__main__`](https://docs.python.org/3.14/library/__main__.html).

### Lote qualificado — projeção de módulos Python (07/12)

Implementados `prepareStudioPythonNamespace` e o contrato privado `StudioPythonNamespaceSdk`.
A projeção captura o inventário de caminhos (inclusive diretórios vazios, assets e stubs), usa
somente o diretório de importação do entrypoint e segue os módulos alcançados por declarações.
Consulta posterior não importa arquivo nem executa código. Pacote regular precede `.py`, que
precede porção de namespace; pacote SDK regular pode vencer uma porção local sem `__init__`.
Pacotes regulares não misturam filhos de diretórios externos. Imports relativos, reexports,
`__all__`, sobrescrita por star e ciclos com valores já declarados respeitam a ordem registrada.
O initializer do pai pode carregar o filho: ele não é projetado novamente após o retorno.

Armazenamento e origem declarada ficam separados. Cópia/import por valor conserva o slot local;
acesso pelo módulo usa o slot do exportador. Cada ocorrência de declaração tem índice próprio,
sem colapsar funções antigas/novas que reutilizam nome/binding. `__main__` e o arquivo importado
normalmente são instâncias distintas. Escritas globais não apagam um slot válido: a origem do
valor fica incerta. Mutação identificada invalida a origem correspondente; mudanças do sistema
de imports por aliases de módulos/builtins ou metadados do pacote ficam inconclusivas.

O contrato SDK está preso ao pin de EXECUÇÃO e à revisão do projeto (inclui configuração,
extensões, lock e fontes). Não usa a lista de stdlib do compilador como disponibilidade ou
precedência. Descreve módulos pré-carregados/fallback, membros conhecidos, exports e injeções
no principal/builtins. Aliases explícitos do cache preservam identidade canônica (`os.path` /
`posixpath`); não podem substituir `__main__`. `starExports: 'public'` exige inventário público
completo, uma lista parcial de APIs não o satisfaz; lista explícita representa exports exatos e
`null` representa desconhecido. `external` identifica o contrato público opaco, não a origem de
implementação ou a identidade de reexports arbitrários. O curador concreto ainda precisa
qualificar essas equivalências e o bootstrap/configuração do SDK original.

Busca ambígua de namespace SDK pré-carregado sobreposto a diretório local não é adivinhada;
requer curadoria das porções. Declarações opacas, ciclo parcial sem membro e imports sem contrato
permanecem técnicos. Ausência declarativa é `missing-declaration`, nunca prova de ausência no
runtime ou reprovação. Atributos implícitos sem contrato explícito não ganham presença fabricada.
A API não resolve por si todo fluxo local/efeitos de chamadas. Só recebe evidência privada já
verificada pelo host: hashes, compilador/recibo, ator, revisão e autorização atual continuam
obrigatórios antes de consumir os candidatos. Não altera os modelos ou o programa do aluno.

Focal [47872404743](https://github.com/informach/sistema-zero/actions/runs/47872404743)
APROVADO na fonte `6e53e54d10dde83ecf4e4eed776d5c87276ffb96`: tipos Core e do script focal, 53 projetos multi-arquivo
compilados (109 relatórios) e submetidos a execução isolada CPython3.14.2, incluindo negativos.
A conferência obteve 50 candidatos, 13 casos técnicos e 46 veredictos canônicos do host; os dois
controles de resultado errado são reprovados sem confundir declaração com correção. As sondas
nativas recebem só fontes do aluno, endereços e argumentos, nunca esperados ou código autoral.
Também passaram os 24 testes do produtor/44 relatórios, os 16 nativos anteriores/79 relatórios,
26 cenários file-local/13 execuções/4 veredictos, 27 testes Core (nove novos) e 25 Studio.
Os casos cobrem cópia versus memória viva, defaults/redeclarações, módulos/pacotes/namespace,
root do entrypoint, mesma fonte em duas instâncias, cache do pai, SDK/injeções, Unicode e limites.

O primeiro focal47863815314 encontrou checkout sem a dependência de tipos `qa/caminhos`; a
pasta necessária agora é obtida sem carregar todo o conteúdo editorial. O47864914022 encontrou
uma fixture que compartilhava o mesmo objeto entre dois arquivos, fora do contrato JSON-tree;
os dados do teste foram separados, mantendo a guarda contra ciclos/aliases e o orçamento.
O focal47867798346 também passou antes da proteção adicional de revisão do SDK. As rodadas
automáticas anteriores ao novo perfil foram recusadas pela guarda de fingerprint, como previsto.
Perfil/contratos gerados em47868371260, copiados sem geração local. Imagem
[47869360631](https://github.com/informach/sistema-zero/actions/runs/47869360631) APROVADA na
fonte `c02e9ada08b37efed3914abce10be60f93e40600`: aos ensaios antigos acrescenta projeção multi-arquivo
sobre os relatórios reais de aluno/entrada/solução, preservando storage distinto e a mesma origem
declarada da cópia e do acesso pelo módulo. São 3 projetos/18 fontes, uma navegação, 7 compilações/
11 reutilizações nos positivos; 8/10 no negativo sintático. Nenhuma fonte/modelo é executada para
montar os candidatos; os raises das fixtures impediriam uma execução acidental. A prova não
atesta que o programa dessas fixtures é saudável nem que um objetivo está correto.

A matriz47869368155 passou testes/banco/inventário/observador e quatro pacotes tipados, mas
reprovou o script novo nos tipos Studio: observação precisava de anotação explícita e a regra
`behavior` aceita escalar, enquanto `functionReturns` aceita JSON. Os tipos reais foram respeitados,
sem ampliar o contrato de produção ou usar casts/supressões. O focal agora confere esse script
antes da bateria. A fonte6e53e54d10 muda só script de prova, tsconfig focal e workflow em relação
à imagem c02e9ada08; diff do produtor/SDK/runtime vazio. A matriz completa final
[47872839551](https://github.com/informach/sistema-zero/actions/runs/47872839551) APROVADA na
fonte `6e53e54d10dde83ecf4e4eed776d5c87276ffb96`: 1043 testes funcionais em 24 grupos, 5 PostgreSQL
reais, 3 inventário, 10 do observador/navegador/lifecycle e tipos Core/Studio/Members/Admin/runtime,
incluindo os testes do executor. Os 7 casos internos CDP não são somados novamente. O Studio
completo também passou após a correção do script. Nada foi dispensado ou tratado como sucesso
por ter sido pulado. A imagem c02e9ada08 continua a mesma prova de bytes de produção/SDK;
não reconstruir uma imagem idêntica por mudanças apenas no script/CI.

SDK candidato único continua com Pinta e namespace, 131 arquivos:
`a3ace2a997e3f02cdbefbd00520e0947e3c9d7a299d72e4edcfb9ddce4ec3fda`.
Perfil: `4e76f95e2f520c4d0854b6b031f67c4fb8376ea42fcd3eeba9d2d2596136ee94`.
Artefato remoto `studio-runtime-image-c02e9ada08b37efed3914abce10be60f93e40600`,
510.753.509 bytes, digest do arquivo de artefato (não ID Docker):
`sha256:e51607475226410b49479ddafd4fb2380d1c244e987af4d458958ebd2e52329e`.
A imagem grande não foi baixada localmente. Esses contadores não medem latência integral,
meta15s ou o aceite hospedado do coordenador ligado ao SDK Cloudflare.

**Ainda pendentes:** curador SDK real (incluindo dependências/bootstrap/porções e equivalências),
sondas que provem a instância original, matcher de papéis entre os módulos, fluxo/conceitos locais,
conexão aos julgamentos/demais destinos, critérios de todos os cursos e desempenho integral.
Não ligar o novo motor ao checker/progresso enquanto essas partes estiverem abertas. Nenhum
deploy ou integração em staging deste lote; nenhum projeto, progresso ou prêmio alterado.

Conferência local leve: Biome em seis arquivos de código/configuração, sem ajustes/avisos, e
diff sem whitespace. Execuções, tipos, geração e imagem somente no GitHub.

### Próxima sequência técnica

1. Implementar o curador concreto do SDK original (bootstrap, dependências, APIs, porções e
   equivalências), e sondas que confirmem a instância original sem importar outro módulo. A
   projeção qualificada recebe contrato explícito; ela não substitui essas duas peças.
2. Consumir a projeção no matcher de papéis entre módulos, completar aliases/fluxo/conceitos em
   escopos locais JS/Python e conectar o serviço ao julgamento/demais destinos. Conservar
   autoridade, revisão, ator, compilador e identidade original; sem desempate por grafia.
3. Coordenar análise, resolução dos papéis, preparação dos cenários e execução real. O atestado
   deve evitar a inspeção fria redundante SOMENTE quando confirmado pelo coordenador atual;
   não fabricar um relatório que pareça ter sido produzido pelo SDK antigo.
4. Integrar o contrato único nos demais destinos, autoria e geradores; reconciliar/migrar os
   critérios de TODOS os cursos/status com backup e CAS, conservando IDs, projetos e progresso.
5. Qualificar desempenho integral (autorização, preparação, compilação e execução; frio/repetição),
   projetos reais e regressões antes de integrar ao staging atualizado e promover para produção.

## Restrições

- Nenhum teste, build, navegador automatizado ou compilador pesado na máquina local.
- Preservar arquivos, código, IDs de aulas/partes/objetivos, conclusões, recompensas e permissões.
- Regras/gabaritos e provas da solução permanecem no servidor; cliente não atesta o próprio acerto.
- Identificador exato só quando representa contrato explícito da atividade. Renomear não altera
  literais de mensagens, assets, propriedades de APIs ou textos por substituição de strings.
- Declarações homônimas em escopos distintos não viram uma variável; uso sem declaração,
  referências incoerentes, código morto e resultado pronto sem causa não demonstram o objetivo.
- A mesma implementação cobre aulas, missões, bibliotecas, Kids/adulto e JS/Python nos ambientes
  oficialmente admitidos. Sem manter um motor antigo em paralelo ao novo.
- O inventário inclui conteúdo local ainda não integrado, apenas por leitura; não sobrescrever
  autoria de outras frentes. Publicação dos critérios usa CAS, backup e comparação de escopo.
- Medir custo inicial/repetição e fases dominantes. Preservar isolamento, reset, relógios, sementes,
  veredictos e limites em cada otimização. Metas anteriores permanecem critério, não prova obtida.

## 1. Inventário completo e testemunhas

Arquivos: `scripts/ci/audit-project-objectives.mjs`, relatório em
`docs/qa/objetivos-semanticos-20261206/`; fontes em `docs/aulas-interativas`,
`docs/aulas-interativas-tecnico/qa`, `docs/desafios-do-jogo` e catálogo persistido.

- [ ] Inventariar objetivos, regra, linguagem, versão, curso/parte, status, nome fixo/bloco e
  proveniência do arquivo. Confrontar manifests/gabaritos/geradores e cadastros nos dois ambientes.
- [ ] Capturar RED no GitHub: renomear consistentemente chave/memória/aviso/atores; aceitar
  alternativa lógica correta; rejeitar uso incoerente, guarda falsa e reação independente.
- [ ] Registrar linha de base de execução por fase, com frio/quente e controles negativos.

## 2. Contrato e análise compartilhados

Arquivos: `packages/core/src/learning/section-progression.ts`, `project-structure.ts`,
`project-execution.ts`, `collection-memory.ts`, `game-causality.ts`; novo módulo de vínculos
semânticos e testes no mesmo diretório. Estúdio: `blockly/projectCheckAuthoring.ts`, `codeIdeas.ts`.

- [ ] Implementar índice por escopo e vínculos coerentes, com orçamento limitado e resultado
  explícito para análise inconclusiva. Analisar uma vez por revisão; compartilhar entre objetivos.
- [ ] Separar comportamento e conceito exigido. Conceitos não exigem o nome do gabarito; contratos
  de função/API explicitamente declarados conservam a assinatura necessária.
- [ ] Cobrir declarações/leitura/escrita, sombras de escopo, parâmetros, aliases e comentários/
  strings intactos. Não aceitar apenas variável sobrando ou blocos desconectados.
- [ ] Mesma semântica no JavaScript, Python e nos adaptadores dos projetos admitidos, sem inferir
  permissões de um programa nem executar código do aluno na análise estática.

## 3. Comportamento e desempenho do executor

Arquivos: `packages/studio/src/check/`, `packages/studio-runtime/runtime/check-objectives.mjs`,
contratos/SDK Python e `packages/members/src/infrastructure/gateways/studio-runtime-checker.ts`.

- [ ] Observar efeitos e relações causais nos cenários da atividade, resolvendo símbolos pelo
  papel declarado, não pela grafia da professora. Casos antes/depois, repetição e reinício.
- [ ] Qualificar compartilhamento de preparação/observações de passos comuns com contexto novo
  para cenários independentes. Provar isolamento e resultados iguais antes/depois da otimização.
- [ ] Manter cache por executável, regras, versão/recursos e autoridade; invalidar alterações.
  Não reutilizar aprovação de outra revisão, cenário, pessoa ou resultado incompleto.
- [ ] Feedback rápido e diagnóstico de etapa/custo; falha técnica não é reprovação pedagógica.

## 4. Autoria, conteúdo e prevenção

Arquivos: formulários de objetivos no Admin/member-shell; DTOs, schemas de autoria, geradores,
manifestos de TODOS os cursos/missões e `packages/core/src/activity-library/studio-objectives.ts`.

- [ ] Autoria apresenta comportamento, conceito e contrato explícito; nomes livres como padrão.
- [ ] Preservar metadados e checkpoints por todas as rotas de edição/importação/publicação.
- [ ] Migrar critérios rígidos dos publicados, rascunhos e previstos; registrar cada objetivo
  resolvido e cada exigência pedagógica intencional. Nenhum curso fica fora do inventário.
- [ ] Criar gate de CI/autoria para impedir nova exigência oculta de nome/bloco; conferir projeto
  inicial, gabarito, renomeação, alternativa válida e controles negativos antes de publicar.

## 5. Qualificação, integração e publicação

- [ ] RED/GREEN remoto, suites afetadas, tipos, imagem exata e matriz JS/Python/2D/3D/Pro admitida.
- [ ] Medir primeira verificação e repetição em condições equivalentes; não declarar lentidão
  resolvida só com cache nem trocar a matriz por um único projeto correto.
- [ ] Integrar nas stagings local/remota preservando outras frentes e a correção da Jornada.
- [ ] Publicar runtime antes dos consumidores/critérios compatíveis, com gates e recibos reais;
  conferir fluxos publicados, sem concluir/recompensar em nome dos alunos nos ensaios.
- [ ] Atualizar documentação e matriz completa, inclusive limites reais e continuidade.

## Incidente paralelo — Jornada do Lipe

06/12 13:22 UTC: conta adulta do Júlio200; Study Lipe409 por histórico sem classificação.
Previews factuais e snapshots revisados nos quatro domínios; quatro recibos aplicados sem
reescrever projetos ou atividade. Após: Jornada e lista de cursos200. Evidências privadas em
`D:/sz-python-staging-20261206/history-review-julio-*.json` e `julio-diagnostic.json`.
Demais sujeitos da staging ainda dependem da revisão de coorte da migração. Não atribuir o caso
a outro computador e não ativar GET que classifica silenciosamente o histórico.

## Retomada após o incidente de acesso

06/12,14:24UTC: o incidente exigiu também restaurar a permissão factual da equipe no fluxo
nativo de cursos e distinguir a Study com papel administrativo da prévia com SID regular.
Publicações manuais47658183998 e47660187073 concluídas; fonte Members final
`dbbf780bbaf02ac6b61340ae7cbad221496356c0`. O código está na staging remota e na local,
preservando as frentes de vagas por perfil, custódia e Jornada única.

Doze consultas com o papel real de equipe, nas três Study disponíveis, responderam200:
Jornada, coleção com oito cursos, detalhe do Cadê Todo Mundo e primeira aula. Um vínculo faltante
do histórico de uma aula do segundo perfil foi revisado e classificado pelo procedimento oficial;
os hashes dos três fatos existentes ficaram idênticos. A Helena confirmou curso e primeira aula
no navegador após Ctrl+F5; a navegação da aula ainda conservava a resposta anterior ao deploy.
Registro: `docs/qa/2026-12-06-admin-study-courses-staging.md`.

O inventário ampliado no GitHub47658461634 passou sem falhas de leitura:150 manifestos de aulas
e missões,1974 objetivos e64 fontes TypeScript indexadas por hash. As regras encontradas incluem
1018 verificações JS de comportamento,881 padrões de blocos e20 verificações Python de
comportamento, além dos conceitos/causalidade/funções. As64 fontes ainda precisam de reconciliação
e os materiais locais não integrados ainda precisam de confronto. O inventário e a correção
de acesso não representam a entrega dos objetivos completos.

## Histórico — primeiro núcleo de implementação

Registros abaixo descrevem os lotes na data em que ocorreram. O estado vigente e a próxima
sequência técnica estão no início deste plano; pendências antigas podem ter sido resolvidas
nos aceites posteriores, sem alterar os registros originais.

Somente na branch `feat/objectives-complete-20261206`; sem nova publicação de objetivos.

- Inventário somente de leitura do catálogo às14:29UTC:304 cursos e658 objetivos por estruturas
  em staging;297 cursos e506 objetivos em produção. Os rascunhos repetem esses totais no momento
  da captura. Bibliotecas: tabelas presentes e vazias em staging, ainda ausentes em produção.
  Os critérios foram preservados em evidência privada, sem projetos ou progresso de alunos.
- Inspeção estrutural incompleta: RED47661499327,40 testes passam/2 falham. O orçamento agora
  gera o erro técnico existente, em vez de gravar uma resposta pedagógica falsa. As buscas
  aninhadas continuam gastando o mesmo orçamento; seus testes passaram a exigir inconclusão.
- Identificadores Unicode: REDs47662553953 e47663376205. O observador, o gerador e os contratos
  agora compartilham a mesma grafia JS; nomes acentuados e formas Unicode distintas não são
  confundidos. As guardas de caminho/propriedades e os limites continuam nos seus validadores.
- Vínculo inicial de símbolos: usa o contrato de declarações já existente na IR e IDs estáveis
  apenas para selecionar candidatos. A revisão posterior corrigiu a distinção entre área de edição
  e escopo: Moldes e Ao iniciar pertencem ao mesmo escopo gerado do projeto. Não altera projeto,
  literais, materiais ou propriedades. O índice é preparado uma vez por avaliação da seção.
  RED47663969441 mostrou rejeição de renomeação coerente em2D/3D, com as fixtures conferidas
  pelo schema real. GREEN47664378824:60 casos Core,14 do observador e4 de renomeação/controle
  negativo passaram. A revisão de lógica da memória continua obrigatória; ID não é prova de acerto.
- Regressões adicionais de autoria/IR/memória e tipos Core/Studio em qualificação remota a partir
  de fa7d72e585. A qualificação posterior e seus limites estão registrados abaixo.
- Desempenho: a primeira tentativa47661033274 não mediu gameplay: o harness tentou aplicar
  perfil antigo sobre contratos novos e recusou corretamente a baseline. O ensaio47662553654
  usa o executor atual de d9f73b3ce8 com contratos/camadas comuns e perfil gerado oficialmente;
  não representa uma imagem antiga implantada. Imagem, controles e série principal de20 amostras
  passaram. Os dois rótulos produziram a mesma imagem; nenhum ganho foi declarado.

### Qualificação seguinte

- `7581cd5b95`: rodada completa47665592854 aprovada, incluindo tipos Core/Studio e168 testes
  focais/regressivos. O checkout de tipos passou a incluir os experimentos realmente importados;
  a validação sintática de nomes retorna booleano, preservando também o ramo de grafia inválida
  do gerador. Os schemas estreitam os valores desconhecidos antes de consultar comprimento.
- Limites de memória/causalidade: RED47665999869 com61 testes passando e4 falhas reproduzidas.
  A análise truncada de constantes, listas extensas, profundidade e estados booleanos limitados
  agora lança o mesmo erro técnico, sem fabricar reprovação pedagógica. A classe foi extraída
  para módulo compartilhado para evitar dependência circular entre os avaliadores.
  GREEN focal47666229078 em `e0958454a1`:173 testes passaram. Rodada completa47666204596
  aprovada, incluindo tipos Core/Studio. As suites históricas adicionais tinham duas expectativas
  de reprovação por profundidade; elas agora exigem o erro técnico, mantendo o controle negativo
  de reação em objeto errado. Focal47666746161 e completa47666746196 em `8620b98902` passaram:
  244 testes, tipos Core/Studio e inventário. Nenhum controle de lógica incorreta foi removido.
- Desempenho47662553654 concluído:20 primeiras verificações do projeto correto, mediana30,773s,
  P95 31,094s; controles de renomeação, ausência de memória/decisão/movimento preservados.
  Os rótulos de referência/candidata produziram a mesma imagem; não há ganho demonstrado.
  Condições e limites em `docs/qa/2026-12-06-objectives-performance-baseline.md`.
- A correção urgente de acesso continua nas duas stagings. Estas mudanças semânticas continuam
  somente na branch de implementação; não foram anunciadas ou publicadas como solução completa.
- Instrumentação de fases: rodada 47666662941 aprovada, incluindo imagem, testes 3D clássico/Pro
  e todos os controles. No único par correto diagnóstico, a candidata instrumentada levou 29,600 s.
  Prontidão por objetivo de 2,967–3,261 s; ações de 2,990–9,343 s. É uma amostra
  diagnóstica, não prova de ganho. Próximo passo: reduzir repetição de cenários e custo de
  prontidão com provas de comportamento, sem compartilhar mundos/estado ou antecipar aprovação.
- Perfil e contrato gerados oficialmente no GitHub já preservados em `d9e1d8ce31`, com
  fingerprint dos 180 arquivos conferido; nenhuma compilação foi executada na máquina local.
  A rodada completa 47667537070 também passou: 244 testes, tipos Core/Studio e inventário.
- Preparação estrutural antes do executor: RED 47668230838 demonstrou uma chamada remota mesmo
  quando a prova estrutural acabaria inconclusiva. Em `cc44e032b8`, as duas entradas JS do serviço
  agora preparam uma única vez os resultados estruturais antes da execução. A composição posterior
  aceita resultados remotos somente para objetivos de execução; não sobrescreve uma rejeição
  estrutural nem aceita resultado ausente. Preservadas as rechecagens de posse/revisão e a ordem
  de persistência/recompensa. GREEN focal 47668548933: 267 testes, incluindo preparação, chamada
  remota evitada, controle de objetivo não cumprido e progressão das aulas. A rodada completa
  47668549036 passou, incluindo tipos Core/Studio/Members e inventário. A matriz ampliada passou
  na focal 47668766426:
  **330 testes**, incluindo objetivos HTTP, persistência/XP, Arquipélago e regras privadas de
  bibliotecas. Os serviços e critérios continuam sem nova publicação; não é promoção do motor inteiro.
  A árvore de `packages/` não mudou após o código qualificado `cc44e032b8`; as revisões posteriores
  acrescentaram somente provas no workflow e documentação. Não foram executados testes pesados locais.

### Referências tipadas e escopos — lote seguinte

- RED 47672115265: cinco casos novos falharam no verificador anterior. Em `42cd1373b1`, o catálogo
  passou a identificar campos de referências, separando-os de imagens, textos, propriedades e
  valores literais. A leitura de padrões cobre campos, alternativas completas, opções, soquetes
  recursivos e relações com blocos posteriores. Rodada completa 47672634546 aprovada: 335 testes
  e tipos Core/Studio/Members. O índice é compartilhado entre os objetivos da seção.
- O vínculo admite uma declaração simples equivalente sem os IDs originais. O orçamento inclui
  quantidade, profundidade e tamanho dos valores. Corpos com escopos próprios não são tratados
  como declarações equivalentes apenas pela aparência. Papéis do modelo sem correspondência
  unívoca geram `PROJECT_CHECK_SYMBOL_UNRESOLVED`, sem reprovar nem gravar resultado.
- A revisão de escopos reproduziu a aprovação indevida de um parâmetro local com a grafia de uma
  referência do modelo, além de sua contagem indevida em outro contexto. O adaptador agora confere
  a ocorrência real, usando os mesmos contratos de declarações e callbacks dos seletores. Os dados
  foram extraídos para módulo puro compartilhado; não foi criado outro catálogo de nomes.
- Um caso inicial dessa bateria usava duas declarações raiz com o mesmo nome, rejeitadas pelo
  schema real. A fixture foi corrigida, sem flexibilizar o schema. O gerador comprovou que Moldes
  e Ao iniciar compartilham o envelope do projeto. RED 47675204310: uma declaração movida de área
  ainda perdia seu vínculo. `4a5cfed41d` corrigiu a identidade do escopo, preservando sombras locais
  e a distinção entre área pedagógica e escopo léxico.
- GREEN focal 47675335795: **466 testes**, incluindo os 126 casos de catálogo e seletores, os novos
  casos de nomes/escopos e as regressões de aulas, missões, bibliotecas, persistência e XP.
  A rodada completa 47675335858 passou. A prova adicional de recriação com IDs diferentes
  também passou: focal47676098927 e completa47676099459, com467 testes e tipos Core/Studio/Members. Nenhum build ou teste pesado
  foi executado localmente; nenhuma dessas mudanças foi promovida ainda.

### Limites que ainda impedem encerrar o motor

O vínculo com o modelo ainda é apenas uma fonte de candidatos. Recriações com declaração simples
equivalente já são admitidas. Dependências declarativas tipadas e referências privadas de parte
ampliam essa correspondência; mudanças de construtor e alternativas de fluxo/escopo ambíguas ainda
precisam do solucionador por papel/fluxo. A identidade de um nó não é exigência
pedagógica. Referências conhecidas do modelo sem vínculo unívoco ficam inconclusivas. Nomes que
não existem no modelo podem usar as referências privadas da parte nas aulas JavaScript quando
há candidato unívoco. Papéis sem referência ou ambíguos, variáveis locais e os demais destinos ainda
precisam da análise de fluxo e dos novos contratos pedagógicos. Essa lacuna impede
promover a solução como completa.

Os padrões de blocos já usam o adaptador de referências por ocorrência. Alvos privados de execução
que pertencem ao projeto inicial também usam a identidade real do compilador. Faltam papéis que não
existem no modelo, vínculos semânticos dos scripts, AST JavaScript completo, evidência Python e
funções introduzidas pelo aluno.
Também faltam migração dos critérios, autoria/gates, reconciliação das 64 fontes TypeScript e
materiais locais e desempenho final. A análise de escopos ainda depende dos contratos de blocos;
não equivale a um analisador geral de JavaScript ou Python.


### Alvos de execução e fonte capturada — lote seguinte

- RED47676820392 executou JavaScript nativo e demonstrou a rejeição indevida de dois rótulos
  distintos que geram a mesma base de identificador. O compilador já reserva sufixos diferentes;
  o índice não pode fundir rótulos antes dessa alocação. Focal47677219068 passou em469 testes.
  Um caso de classe homônima na mesma área era recusado pelo schema real e foi substituído por
  uma classe admitida, em Moldes, com rótulo distinto e base emitida coincidente.
- `579d7b71ff`: preparação única retorna provas estruturais, critérios privados vinculados e
  composição final dos resultados. As duas entradas JS do serviço usam os critérios preparados
  antes de chamar o executor. Funções privadas, raízes de valores/posições, navegação, obstáculos,
  cliques e checkpoints seguem o vínculo com o modelo. Propriedades, assets, valores esperados,
  seletores DOM, exports por módulo e textos de scripts permanecem contratos literais.
- A consulta de identificadores usa a MESMA preparação do compilador, incluindo classes, Canvas,
  imports e ordenação; não aloca nomes desconhecidos nem avalia o programa. O caso de colisão é
  conferido executando o JavaScript efetivamente gerado. As 206 provas existentes/ampliadas do
  gerador também passaram. A preparação comum conserva a guarda de profundidade sem duplicá-la.
- Uma revisão da Ponte explicitamente mais nova não fornece IR antigo como prova. Se houver
  arquivo capturado, o identificador vinculado precisa estar visível ao observador desse arquivo.
  Isso é uma guarda de presença, não prova de equivalência completa entre AST e IR; o analisador
  de fluxo continua pendente. Documentos do aluno e gabaritos não são reescritos.
- Falha de vínculo é `PROJECT_CHECK_SYMBOL_UNRESOLVED`, com mensagem sem nomes/gabaritos.
  RED47678317899 demonstrou retorno400 em aulas Kids/adulto. `55f43b50d7` corrigiu o mapa HTTP
  e o adaptador do Arquipélago para424. As provas exigem nenhuma execução remota, progresso ou XP
  quando uma referência conhecida fica inconclusiva. Bibliotecas já distinguem erro técnico de
  objetivo não cumprido no seu avaliador.
- GREEN47678488295:707 testes funcionais. GREEN47679268513 e47679358934:713 testes, incluindo
  seis provas da fronteira dos bundles do servidor, sem Blockly/React/Monaco, além da conferência
  oficial dos contratos/perfil do runtime. Nenhum teste, build ou compilador pesado rodou localmente.
- A rodada completa47678489308 aprovou tipos de Core/Members, mas encontrou dois erros de tipos
  nas fixtures novas de execução do Studio. `a299994880` estreita os testes ao contrato de execução
  e declara os arquivos/flag da captura, sem alterar o comportamento nem silenciar diagnósticos.
  A rodada completa47679358036 passou:713 testes, os três pacotes de tipos e o inventário v3
  com três testes e zero falhas nos150 manifestos/1974 objetivos.
  Rodadas antigas sabidamente vermelhas foram canceladas; testes funcionais aprovados não são
  apresentados como substitutos dessa checagem completa.

### Inventário completo das posições de critérios

- `8a509d94e5` amplia o inventário para opções e alternativas completas de campos, padrões aninhados,
  grupos de clique e todos os obstáculos de navegação. APIs de módulos ficam identificadas como
  contratos explícitos. O relatório v3 preserva também a regra integral para o confronto posterior.
- Uma fonte inválida não contribui com objetivos parciais; profundidade excedida falha a leitura,
  sem produzir uma cobertura de sucesso truncada. Metadados de projetos-exemplo não são contados
  como critérios de aula. Três testes de ponta a ponta do inventário passaram no GitHub.
- Inventário47679028361:150 manifestos,1974 objetivos,64 fontes TypeScript indexadas e zero falhas.
  O total foi preservado; o alcance dos achados aumentou. Há265 contratos de campo NAME em leituras
  de variável e105 em atribuições, por exemplo. Esses números são ocorrências para revisar,
  não declarações de que as regras foram migradas ou de que todas exigem grafia indevidamente.
- Artefato privado preservado em `D:/sz-python-staging-20261206/objectives-inventory-v3/`.
  Nenhum cadastro ou material de curso foi alterado neste lote.

### Próximo lote e critério de promoção

1. Resolver os papéis introduzidos pelo aluno, que não existem no projeto inicial. Usar provas
   de fluxo e referências autorais privadas validadas; ambiguidades não viram exigência de grafia.
2. Completar escopos/fluxo do JavaScript e a evidência nativa Python. Conceitos, funções privadas
   e vínculos dentro de scripts precisam do mesmo contrato, com controles negativos causais.
3. Confrontar cada fonte/manifesto/cadastro de todos os status e migrar critérios por CAS, mantendo
   identidades, permissões, conclusões e recompensas. Autoria e CI precisam impedir a volta da rigidez.
4. Qualificar a redução de cenários repetidos e prontidão sem compartilhar estado entre provas
   independentes. A meta de primeira verificação3D permanece não atingida; o diagnóstico está em
   `docs/qa/2026-12-06-objectives-performance-baseline.md`.
5. Só então integrar/publicar a solução completa, com matriz e imagem exatas, preservando as outras
   frentes. Estes lotes continuam na branch de implementação; não foram integrados nem implantados.
   A correção urgente de acesso da Jornada continua nas stagings local/remota já confirmadas.


### Papéis criados pelo aluno e referências privadas da parte

- RED47680255993 demonstrou quatro lacunas: memória nova, alias entre entrada/solução, função
  privada com outra implementação correta e ambiguidade. `bb2107e986` acrescenta candidatos
  das referências privadas, sem transformar essa correspondência em aprovação. Declarações
  com o mesmo papel não são duplicadas entre os exemplos. Uma declaração restante única de
  mesmo tipo pode ser candidata mesmo com inicializador/corpo diferente; as provas autorais
  e a execução real continuam decidindo o acerto. Duas memórias indistinguíveis não são escolhidas
  pela grafia da autora. Não há reescrita de projetos, textos, propriedades ou materiais.
- As referências precisam manter linguagem, tipo e ambiente admitidos. Uma Ponte explicitamente
  mais nova não fornece representação antiga. No máximo entrada+solução da mesma parte entram
  no índice. Aliases e seus índices usam operações limitadas, sem copiar acumuladores em cada item.
- RED47680742205/47680908759 mostrou a dependência da fronteira privada: a leitura pública da aula
  remove corretamente `projectExamples`. O avaliador nativo e o legado de armazenamento usam
  agora uma porta privada compartilhada, preservada também por `forStorage`; não foi aberta a
  projeção pública. As referências são lidas após autorização e conferência da parte/revisão.
- `DrizzleLessonObjectiveReferenceReader` faz uma única consulta por bloco, aula e token de revisão,
  na vista de blocos ativos. O JSON seleciona somente os dois exemplos associados à parte antes
  de cruzar o driver. Chave ausente continua ausência; versão/associação inválida ou referência
  pendente não vira ausência. Não há escrita ou mudança de schema. Revisão ausente/divergente
  ou bloco retirado gera conflito antes de aceitar resultado.
- A consulta não usa remoção recursiva de valores nulos dos projetos. RED47682133580 reproduziu
  um erro de precedência dos operadores JSONB na consulta inicial. `9021fee9af` parentetiza as
  expressões e protege o token opcional da fronteira histórica. O PostgreSQL real passou nos quatro
  cenários, incluindo oito classes de dados inválidos, igualdade com o adaptador de memória,
  snapshots intactos e leitura pública sem os exemplos. Na fixture, só os snapshots selecionados
  atravessam a consulta: menos de2KB, excluindo outro gabarito de20KB. Isso comprova a seleção,
  não uma promessa de latência da produção.
- GREEN completo47683539009, fonte `b04e625aee`:720 testes funcionais,4 testes PostgreSQL real,
 3 testes do inventário, tipos Core/Studio/Members, bundles de servidor e perfil do runtime.
  O último ajuste foi preservar o literal de formato nas fixtures do banco, sem mascarar tipos.
  Bancos e migrações de teste foram descartáveis no GitHub; nenhum banco local ou remoto de
  staging/produção foi modificado para qualificar esta implementação.

### Dependências declarativas sem exigir os IDs originais

- RED47683947952: três falhas novas, com fórmulas dependentes, objetos3D ligados a mundo
  renomeado e preservação de literal. `989050a024` usa os contratos de referências já consumidos
  pelo validador de IR: Programação, Jogo3D e Canvas3D. Não foi criado um catálogo paralelo.
- A correspondência progride por dependências conhecidas, mantendo um orçamento global de nós,
  profundidade e caracteres. Não exige IDs antigos, não substitui strings e não muda dados do
  aluno. Cache de assinaturas só guarda provas que já não dependem de vínculo pendente.
- IDs de Canvas/recursos, propriedades e nomes de construtores em namespace permanecem literais.
  O teste adicional `bc4fb59f16` combina classes privadas homônimas e `THREE.Mesh`/`THREE.Scene`:
  nomes públicos não são confundidos com as classes locais renomeadas.
- GREEN focal47684448108 e completo47684448748:724 testes funcionais,4 PostgreSQL e3 de inventário,
  todos os tipos e contratos aprovados. Focal47685019710 acrescentou o caso de namespace e passou
  em725 testes. A rodada completa47685020480 também passou, com725 testes funcionais,4 PostgreSQL,
 3 do inventário, tipos Core/Studio/Members, fronteiras de servidor e perfil exato conferidos.

### Limites atuais do lote de papéis

A consulta privada por parte está ligada às aulas JavaScript nos dois públicos. Arquipélago,
variantes de bibliotecas e seus contextos privados ainda precisam fornecer as referências certas
por revisão. Não usar o projeto do aluno como gabarito ou ampliar a projeção pública para isso.

Fórmulas declarativas sem escopo local e dependências tipadas já fornecem candidatos coerentes.
Isso não equivale a fluxo geral: callbacks/locais, múltiplos candidatos indistinguíveis, construtores
alternativos, imports renomeados e programas que só têm AST ainda precisam da análise completa.
Conceitos sem papel privado identificado e vínculos de scripts continuam pendentes; o lote
léxico abaixo cobre os conceitos ligados a raízes privadas JS. Python continua exigindo
prova nativa e o contrato comum; o adaptador JavaScript não o substitui.

Nenhum critério de curso foi migrado neste lote. O confronto das64 fontes e dos cadastros de todos
os status, gates de autoria, redução de custo dos cenários e qualificação final continuam impedindo
encerrar/promover o motor inteiro. A meta de primeira verificação3D continua não atingida. A branch
segue isolada; as stagings mantêm a correção de acesso já publicada, sem receber um motor parcial.


### Conceitos ligados ao vínculo léxico real — lote de 06/12

- RED47687311103, fonte `1a734a7201`: seis falhas reproduziram nomes privados recusados,
  métodos/parâmetros locais aceitos como chamada da função do jogo e ambiguidade tratada como
  resultado pedagógico. A primeira rodada47687122212 também revelou fixtures `rawJS` sem
  `advanced: true`; elas foram corrigidas sem mudar o contrato de produção.
- `9042e27e91` acrescenta a prova de conceitos pelo AST do JavaScript capturado. O mesmo contrato
  de corpos observáveis usado pelo leitor do executor fornece as raízes; nenhuma outra lista
  de nomes do jogo é inventada. Declarações e chamadas se ligam a identidades léxicas, incluindo
  closures, parâmetros, desestruturação, laços, `catch`, métodos, `var` e parâmetros default.
  `call`/`apply` e chamada opcional da função privada são reconhecidas; propriedade homônima,
  texto e chamada de outro vínculo não a substituem. Isso prova sintaxe, não que um caminho
  executou: os critérios comportamentais continuam usando a execução real.
- A análise é preparada uma vez por conferência, com limites de caracteres, nós e profundidade.
  Fonte capturada diferente do IR não é regenerada para obter aprovação. Projetos que só têm
  IR usam a geração oficial para a prova sintática. Escopo dinâmico e raízes observáveis
  homônimas continuam tecnicamente inconclusivos. Não há reescrita do projeto ou dos critérios.
- RED47687594026 encontrou uma regressão de integração: um conceito ainda não criado,
  inclusive extra opcional, não pode tornar a parte inteira indisponível. `319d6bea58` diferencia
  ausência comprovada de candidatos ambíguos. As fixtures antigas de HTTP tinham fonte vazia
  e um `repeat` numa área não admitida; `e55e8e89fd` as torna projetos nativos com código gerado,
  mantendo as asserções de persistência, XP único, autoria sem progresso e isolamento de conta.
- Focal47688095837 passou. A checagem completa da fonte `e55e8e89fd` (47688093959) também passou: tipos
  Core/Studio/Members, PostgreSQL, inventário, fronteiras de servidor e contrato do runtime.
  Este resultado não cobre as mudanças posteriores na autoria; elas têm qualificação própria.
- Contratos explicitamente literais fora dos papéis privados preservam a contagem relativa ao
  projeto inicial. O novo vínculo não transforma o checkpoint na base de comparação do curso.
  Fluxo por aliases mutáveis, papéis que só existem em AST e scripts privados ainda não estão
  completos. O lote não é uma prova geral de equivalência de programas.

### Autoria e Python — investigação seguinte

O relatório nativo Python atual compila os bytes exatos (BOM/PEP263 incluídos), em worker
isolado, e coleta `assignedNames`, `definedFunctions` e `callTargets`. Ele ainda não traz
identidades/escopos; essas listas não sustentam renomeação semântica segura. A expansão precisa
acontecer no analisador nativo e no relatório verificado por revisão, junto da distribuição
Python admitida. O observador da execução recebe somente sondas, sem respostas esperadas:
não enviar soluções privadas para o programa do aluno para tentar resolver essa pendência.
Não foi adicionado parser de Python em JavaScript nem execução de autor/estudante no host.

A revisão encontrou também uma lacuna na autoria: a seleção de exemplos por parte existe no
Admin, mas ainda não é passada ao teste estrutural e ao endpoint privado de execução. O lote
RED `9bffe23acb` acrescenta provas do relatório, transporte, autorização e ausência de progresso.
O transporte deve ficar restrito à autoria autenticada e aos dois snapshots selecionados;
a requisição do aluno continua usando exclusivamente o leitor privado do servidor.

Para evitar recompilar todos os tipos em cada commit intermediário desta branch, os tipos do
workflow focal passam a rodar apenas na chamada completa explícita. Ela inclui também o Admin
após esta alteração de autoria. Uma rodada de push ou `contracts_only` não substitui esse gate.
Todos os testes/builds/typechecks continuam remotos; nenhuma carga pesada foi movida ao Windows.


### Referências privadas na autoria — implementação e regressão

- RED47688541710 confirmou que o endpoint de autoria ignorava os snapshots privados: o executor
  recebeu o nome antigo e o programa nativo não oferecia esse vínculo. `feb8ddff1d` admite somente
  os dois exemplos selecionados, na rota protegida por equipe, e valida formato, tamanho,
  sincronização e continuidade do ambiente antes do executor. Nenhuma rota de aluno passou a
  aceitar referências autorais; a leitura privada por parte/revisão continua responsável por elas.
- RED47688773264, após corrigir o endpoint, isolou as três falhas da interface: aliases de entrada/
  solução ignorados no relatório, IR/fonte incoerentes aceitos e snapshots omitidos no transporte.
  `c73352281e` liga as referências selecionadas ao mesmo avaliador usado na aula; trata vínculo
  inconclusivo como diagnóstico e preserva a conferência de revisão/parte e cancelamento de ACKs
  antigos. A simulação e o relatório local avaliam somente critérios estáticos; preparar nomes
  de execução antes do pedido remoto não pode ocultar o resultado estrutural do projeto inicial.
- Push47688977775 passou nos testes funcionais, inventário e PostgreSQL. A chamada completa
  explícita47688976872 também passou:772 testes funcionais,4 PostgreSQL real,3 de inventário
  e tipos Core/Studio/Members/Admin. O push (que não roda tipos) não foi usado como gate completo.
- O teste de HTTP executa o JavaScript efetivamente capturado e mantém o controle de valor
  incorreto; também rejeita referências inválidas/excessivas e conta sem papel de equipe.
  Não há progresso, XP ou resposta privada gravados/entregues por esses ensaios de autoria.

O código desses lotes continua sem implantação. Critérios/cursos, projetos de aluno e bancos
staging/produção não foram alterados. A distribuição nativa Python, o desempenho e as demais
pendências de promoção continuam abertas; não usar estes resultados para declarar a solução
completa ou uma melhora de latência que ainda não foi medida.


### Evidência ausente ou da Ponte mais nova

RED47689534394 mostrou que a distinção de ausência precisava preservar outro limite:
IR ausente ou Ponte explicitamente mais nova não comprova que o aluno deixou de criar o conceito.
`2dfe751c65` mantém esses casos tecnicamente inconclusivos. Um projeto com IR atual e nenhum
candidato continua recebendo objetivo incompleto; o teste de ambiguidade continua exigindo
resposta técnica. Qualificação completa47689667715 aprovada:773 testes funcionais,4 PostgreSQL real,3 de
inventário, tipos Core/Studio/Members/Admin, fronteiras e perfil do runtime. A proteção está
qualificada; a redução posterior de dependência tem a própria chamada completa47691076506.

A consulta de desempenho no Sentry não trouxe spans de Kids/Members, mesmo sem filtro de
ambiente por30 dias. O código mantém apenas erros nessas integrações; não usar a ausência de
amostras para alegar melhora. Investigação documentada na baseline de desempenho, sem ativar
tracing ou modificar configurações de produção.


### Prevenção de regressão de peso na análise JS

A nova leitura léxica introduziu um import da tabela de tipos do Babel, medido como58.009 bytes
extras gzip no bundle minificado da biblioteca. A fonte `2295396085` reutiliza a travessia de AST
existente e os mesmos descartes de metadados: o acréscimo caiu para3.167 bytes gzip sobre a
referência. Ensaios47690764475/47691076870 com baseline e dependências idênticas, sem cargas
locais; detalhes e limites na baseline de desempenho. Não apresentar bytes como ganho de tempo.

A qualificação funcional inclui agora também a suite existente de conceitos em código,
`codeIdeas.test.ts`. A chamada completa [47691076506](https://github.com/informach/sistema-zero/actions/runs/47691076506),
fonte `2295396085a575a2c9da78aa218f1f12d212c07b`, passou em794 testes funcionais,4 testes
PostgreSQL real,3 testes do inventário, tipos Core/Studio/Members/Admin, fronteiras de servidor
e perfil do runtime. Nenhum gate ficou pendente para este lote; isso não fecha os demais itens
da solução completa.
Nenhuma alteração do pacote foi promovida ou integrada em staging por causa desses ensaios.


### Continuidade após o lote qualificado

O lote seguinte abaixo implementa a leitura da fonte capturada e de `rawJS`, sem reaproveitar
IR explicitamente antigo. A evidência nativa Python permanece pendente. Fechar aliases/fluxo, scripts e os provedores
privados dos demais destinos antes de migrar os critérios. Os gates de conteúdo/CAS, matriz do
runtime e desempenho continuam valendo; o novo motor permanece sem integração/deploy.


### Fonte JavaScript capturada, aliases e escopos do observador

- RED47696912055 reproduziu a divergência entre o índice léxico e o leitor executável:
  `var` dentro de um bloco pertence ao escopo da partida/programa, mas não era observado.
  O observador agora consulta o mesmo índice nativo de vínculos. `let` de bloco e variáveis
  locais de outra função continuam fora do escopo observável da partida.
- RED47697421238 isolou12 casos de resolução da fonte. O cache por preparação usa o
  `script.js` capturado; usa o gerador oficial somente quando esse arquivo não existe.
  Ponte explicitamente mais nova que o IR continua tecnicamente inconclusiva.
- O mesmo resolvedor aceita papéis presentes somente na fonte/`rawJS`, declarações por
  desestruturação e funções nomeadas/expressões/setas. Identidades léxicas normalizam
  parâmetros e referências privadas; propriedades de APIs, assets e valores literais são
  preservados. A assinatura apenas escolhe candidatos: valores incorretos e comportamento
  incorreto continuam reprovando na execução. Não há substituição textual no projeto.
- RED47699923609 mostrou duplicação de papéis entre entrada/solução sem IDs. O vínculo agora
  une assinaturas exatas apenas quando os snapshots autorais são disjuntos; duas declarações
  parecidas no mesmo projeto permanecem distintas. Todas as origens tipadas dos aliases são
  retidas. Mais de um candidato possível continua sendo falha técnica, inclusive se um deles
  usa a grafia original do autor.
- Conceitos com projeto inicial somente em fonte preservam a contagem de base; renomear
  uma declaração existente ou criar uma sombra local não concede o conceito novamente.
- As regressões com documento real usam `prepareClassicCheckDocument`, decodificam o
  script efetivamente emitido e executam a guarda de loop oficial junto do código conhecido
  da fixture, com controles positivo/negativo. A primeira rodada do harness omitiu a guarda;
  a correção foi no harness, sem remover a guarda da aplicação.

Qualificação completa [47702781197](https://github.com/informach/sistema-zero/actions/runs/47702781197),
fonte `4f1650db30`:813 testes funcionais,4 PostgreSQL real,3 inventário, tipos
Core/Studio/Members/Admin, fronteira de servidor e perfil então vigente aprovados.
A falha anterior de tipos47701140827 foi corrigida por validação do nó retornado pelo
parser, sem coerção de tipo. Esse resultado não qualifica automaticamente as mudanças
adicionais do observador abaixo.

### Observador independente dos nomes do aluno — matriz funcional qualificada

RED47702915357 reproduziu colisões com nomes legais `Object`, `Array` e `globalThis`.
O bootstrap do leitor passa a ser um script confiável separado, autorizado pelo hash da
CSP e executado antes de qualquer HTML/código de aluno. O código instrumentado registra
somente closures no nonce privado; não acrescenta wrapper, import, eval ou declarações
que alterem os escopos do programa. O caminho de servidor, a fábrica do editor, a aba
Meus testes e as fixtures de navegador usam esse contrato único. A fábrica exige o nonce.
O leitor preserva sua proteção contra troca, cópias da lista de nomes e precedência da
partida mais recente; o índice de nomes deixa de deduplicar com buscas quadráticas.

A prova Chromium47703277908 revelou mais duas causas:

1. As funções de observação por CDP ainda resolviam globais no ambiente léxico do aluno.
   O executor captura apenas globais da plataforma antes do primeiro script e fornece-os
   como vínculos léxicos privados às sondas por CDP, inclusive às de alvos. Não recebe
   soluções/gabaritos nem modifica o estado observado. Probes do mundo isolado continuam
   isoladas; cada objetivo mantém página/contexto próprios.
2. A montagem da prévia escolhia módulo por uma expressão de início de linha. Um `export`
   depois de outra instrução era executado como script clássico. A classificação usa o
   parser nativo, distinguindo ESM real de comentários/strings e de `import()` dinâmico.

Essas correções estão na fonte `27c5df47e1`; o perfil `53c0e4e5ec` foi produzido no
GitHub pelo ensaio [47703899618](https://github.com/informach/sistema-zero/actions/runs/47703899618).
Os cinco módulos gerados permaneceram byte a byte iguais; o fingerprint atualizado é
`7518e2b91d6327e63db7141980f27126d64673b23f652ea50fe45a51203e39bc`.
A nova matriz explícita inclui Chromium real sob CSP: nomes padrão usados pelo aluno em
script clássico/módulo, leitura correta e controle de valor incorreto, além dos contratos
existentes de teclas, script, função, código hostil e Jogo2D. Não admitir skips por falta
silenciosa de Chromium; o workflow confere o binário antes da suite.

A rodada completa [47704047900](https://github.com/informach/sistema-zero/actions/runs/47704047900),
fonte `53c0e4e5ecebf5c1296ca82bf7f3e7853d605ad7`, foi aprovada:892 testes funcionais,4 PostgreSQL
real,3 inventário, tipos Core/Studio/Members/Admin, fronteira de servidor e perfil vigente.
O job de observador acrescenta2 contratos em contexto nativo,6 testes com Chromium real sob
CSP e1 invólucro de CDP que exige7 casos nativos passados sem cancelamento/skip. As contagens
são separadas para não contar os7 casos internos novamente como7 testes Bun.

A primeira imagem Linux47704186730 detectou uma falha de empacotamento: o novo módulo
`check-probe-globals.mjs` não estava na lista COPY do Dockerfile. O arquivo foi incluído em
`da13e57617`. O gerador oficial de perfil agora confere toda a árvore de imports ESM relativos
contra a lista de módulos copiados; um teste remove intencionalmente essa dependência e exige
rejeição antes do build. Não executar entrypoints para descobrir os imports.

Os contratos foram regerados remotamente em47705129291; os cinco módulos gerados continuam
idênticos. O perfil corrigido0fefa3133e é
`5569348fe2a05e9bb6e84db40551d8555310bae9b8674ddd3a8066db56d16ea0`.
A qualificação completa [47705262430](https://github.com/informach/sistema-zero/actions/runs/47705262430)
foi aprovada na fonte0fefa3133e:894 testes funcionais,4 PostgreSQL real,3 inventário,
Core/Studio/Members/Admin/studio-runtime tipados, incluindo o contrato dos testes do executor,
e os mesmos9 testes Bun nativos/Chromium/CDP (com7 casos CDP internos exigidos).
A árvore ESM da imagem e sua rejeição quando falta uma dependência compõem os2 novos testes
funcionais. A imagem [47705265852](https://github.com/informach/sistema-zero/actions/runs/47705265852)
também foi aprovada na mesma fonte: build Linux, usuário não-root/dependências protegidas,
validação/templates, cenas regionais com erros autorais, distribuição Python hermética,
missões/playtest Python e objetivos Three clássicos/Pro com controles negativos e rede
bloqueada. A imagem foi empacotada somente depois dessas provas, sem credenciais de deploy.

Artefato remoto `studio-runtime-image-0fefa3133eb1e52654a6a17b7f7b0bf3f6745ae4`,
509.624.741 bytes, digest do ARQUIVO do artefato
`sha256:4ec78cb4c48e7570260e93f3d9160c2004e5ac6cda55888da270490bf5193ae2`.
Esse digest não é o ID Docker; o ID da imagem, o SHA da fonte e o perfil estão nos recibos
internos do artefato. Não baixamos a imagem para o computador da Helena.

O lote está qualificado, mas a solução completa continua sem integração/deploy. Os commits
posteriores de documentação não mudam os executáveis da fonte0fefa3133e. Na integração futura,
requalificar a árvore resultante com as outras frentes antes de qualquer promoção.
Não publicar o consumidor com o executor antigo: a alteração nas sondas exige imagem exata
qualificada e coordenada com o consumidor antes de qualquer promoção do motor.

Python nativo, scripts/aliases gerais, provedores privados dos demais destinos, migração
CAS de todos os critérios e alvo de15s continuam abertos. Nenhum curso, projeto, progresso,
XP ou banco staging/produção foi alterado neste lote. Não integrar este motor parcialmente.


### Histórico — primeira evidência nativa Python

O RED [47707330566](https://github.com/informach/sistema-zero/actions/runs/47707330566)
comprovou a ausência de identidades no relatório estrutural. O diagnóstico do compilador
3.14.2 também mostrou que list/set/dict comprehensions são inlined na tabela pública;
generator expressions mantêm tabela própria. Não inferir escopos apenas pelo nome do nó.

O produtor agora cruza AST e tabela de símbolos do CPython, depois de compilar os bytes
originais. A decodificação BOM/PEP263 usa o tokenizer nativo. Não importa bibliotecas do
aluno, não executa o programa e não faz parsing Python em JavaScript. Os fatos v2 incluem:

- Identidades por arquivo, árvore de escopos, vínculos distintos para parâmetros/variáveis,
  leituras/escritas e chamadas ligadas ao vínculo correto, com caminhos de propriedades literais.
- Resolução de `global`/`nonlocal`, variável livre de método que ignora atributo homônimo da
  classe, lambdas na mesma linha, compreensões com primeiro iterador no escopo externo e
  aliases explícitos de importação. Anotações adiadas são metadados, não chamadas do jogo.
- Assinaturas em fluxo: trechos estáticos são hashes separados por referências a vínculos.
  Renomear coerentemente preserva essa identidade; mudar o literal altera a assinatura.
  Corpos grandes de literais não são duplicados no relatório. Isso seleciona candidatos,
  não comprova comportamento nem substitui a execução do projeto.
- Limites compartilhados:512 escopos,4096 vínculos/chamadas/definições,20 mil tokens compactos,
  profundidade128 e512KiB por evidência. O relatório completo continua limitado a2MiB;
  o inspector interrompe a acumulação ao ultrapassar esse teto, descartando a sessão.
  O limite maior por arquivo acomoda as identidades e assinaturas; não aumenta o teto global.
- Leitores estritos rejeitam v1, IDs repetidos, referências penduradas, ciclos, chamadas
  apontando para local de outra função, nomes não normalizados pelo CPython e flags de autoridade.
  A árvore é limitada antes da decodificação recursiva. Metadados de arquivo/revisão/hash/runtime
  continuam sendo verificados pelo coordenador; gráfico não concede autorização nem XP.

Nativo [47709439194](https://github.com/informach/sistema-zero/actions/runs/47709439194)
aprovado na fonte567a2c6fee. Inclui o serviço Python real, relatórios atravessando o leitor
TypeScript e os contratos estruturais existentes; casos com módulos inexistentes, raise e
loop infinito confirmam que o analisador não roda o programa. A versão dos fatos mudou só
nesse contrato; os envelopes de compilação/execução e documentos não tiveram versão forjada.

A matriz completa [47709608629](https://github.com/informach/sistema-zero/actions/runs/47709608629)
passou na fonte9290fe1c30, incluindo os cinco pacotes e a regressão Python de Members/autoria.
Isso ainda não substitui a prova WebAssembly do SDK.

A primeira imagem47709611871 parou corretamente na guarda dos carregadores gerados de
cenários. O workflow remoto de contratos foi ampliado para gerar/conferir esses dois
carregadores antes dos contratos da imagem. O ensaio47710217784 produziu os bytes copiados
em0ed9f10258; nenhum gerador/build foi executado localmente. Perfil atual:
`11cbebb6f186b8e8cb9445479f01a0f4264e45d0c9385b9e83dabf579cbfdbba`.
A matriz47710387443 passou com981 testes funcionais. A ampliação47711354809 passou na
fontefde5d918ad, acrescentando o controle de orçamento agregado; tipos dos cinco pacotes,
PostgreSQL, inventário e Chromium continuam aprovados. A imagem mais recente é47712648368. O smoke da imagem pede
estrutura explicitamente e cobre separação módulo/parâmetro, BOM, Latin-1 real, fontes inválidas,
módulo vazio e compilação sem importar/executar código do aluno. O SDK declara somente a
capacidade implementada `python-scoped-evidence-v1`; isso não declara o novo grading completo.

#### Continuação obrigatória do Python

O grading ainda precisa consumir esses vínculos e as referências privadas; as antigas listas
sintáticas não resolvem nomes livres. Não usar a qualificação do produtor para afirmar que o
problema do aluno já foi corrigido no Python. Tampouco promover apenas o novo leitor contra
SDKs antigos: a distribuição v2 e os consumidores precisam passar pela admissão coordenada.

`status: unsupported` permanece explícito para namespaces dinâmicos, imports `*`, parâmetros
de tipo/type aliases, células implícitas de classe e LOAD_NAME de classe com fallback. O
resolvedor deve distinguir contratos das APIs do SDK/arquivos curados e fechar esses casos
admitidos, em especial os imports `*` dos exemplos, antes de declarar cobertura dos cursos.
Não trocar a inferência por exigência silenciosa do nome antigo nem marcar erro do aluno.

A próxima integração deve compilar aluno e até dois snapshots autorais num contexto privado
somente de análise, reutilizando a sessão entre os arquivos/snapshots. Não iniciar um intérprete
novo por referência nem enviar os projetos do autor para o worker do programa do aluno.
Após vincular os nomes, só as sondas/argumentos vão à execução isolada; respostas esperadas
continuam no host. O servidor deve conferir novamente revisão, runtime, hashes das referências
e autoridade antes de julgar/persistir. Isso evita uma preflight ingênua de três chamadas frias,
que agravaria a lentidão já aberta. Ainda não há implantação/integração deste motor.


#### Provas complementares e correções da homologação

- Nativo47711910053, fonteb5a166911b: inclui gerador, armazenamento do walrus no escopo
  correto e função/parâmetros renomeados com a mesma assinatura, além das provas anteriores.
  Os fatos são derivados do [compilador e das tabelas de símbolos do CPython](https://docs.python.org/3.14/library/symtable.html),
  com os escopos sintáticos das compreensões inlined preservados pelo AST nativo.
- O controle de relatório agregado usa dados de transporte válidos por arquivo e exige
  interrupção antes dos módulos restantes, com descarte da sessão. Ele não usa um programa
  fake como prova de extração nativa ou de grading; essas provas são separadas.
- A imagem47710390289 chegou a produzir o relatório SDK, mas não conseguiu gravá-lo no
  diretório montado da fixture. A prova remota47711205060 reproduziu EACCES para um usuário
  estrangeiro e confirmou escrita após ajustar grupo/permissão apenas do diretório de prova.
  O smoke mantém UID1000, filesystem read-only e a verificação de que /opt/sz-runtime
  não aceita escrita. Não usa root/chown nem muda o serviço de produção.
- A imagem47711204847 passou nos smokes de SDK/compilação, Python, Three e isolamento, mas
  o empacotamento recusou duas distribuições no cache. O smoke de inspeção ainda chamava
  o builder sem PYTHON_RELEASE_BUILD_OPTIONS, produzindo uma candidata sem os cenários Pinta.
  7e1784147a alinha as opções oficiais e o cache com os demais ensaios e exige também a
  capacidade Pinta esperada. Não escolher uma das duas distribuições nem remover a guarda.
- Nova imagem47712648368 na fonte7e1784147a, aprovada. O código executável do
  produtor/leitores permanece o qualificado na matriz; os últimos ajustes são de fixtures.
  Não declarar a imagem empacotada antes do término e da conferência do artefato único.

Na ligação ao grading, preservar o ambiente dos projetos salvos. Um relatório v2 não pode ser
obtido do SDK antigo, e trocar silenciosamente o runtime/dependency lock do projeto não é
uma migração aceitável. Considerar um compilador aprovado separado do runtime de execução,
com identidade da ferramenta explicitamente verificada e versão CPython compatível; a análise
não executa os imports do projeto. Qualificar esse contrato antes de substituir o fluxo atual.

As referências autorais só precisam de bytes de fonte para a análise. Evitar transportar seus
modelos/imagens como se fossem executar: qualquer projeção somente de fontes precisa de um
contrato próprio ligado à revisão/contexto original, sem falsificar o snapshot completo ou seu
hash. Manter a execução real do aluno com o snapshot completo e todos os recursos verificados.
O resolvedor ainda precisa de fatos explícitos de imports/namespace para fechar os casos
admitidos com import *, em vez de adivinhar o nome ou ignorar status unsupported.


#### Aceite da base nativa — sem promoção do motor

- Matriz [47711354809](https://github.com/informach/sistema-zero/actions/runs/47711354809),
  fontefde5d918ad:982 testes funcionais,4 PostgreSQL real,3 de inventário, tipos
  Core/Studio/Members/Admin/studio-runtime, perfil/fronteiras e os9 testes nativos/Chromium/CDP
  já descritos. Os7 casos internos CDP não são contados de novo como testes Bun.
- Nativo [47711910053](https://github.com/informach/sistema-zero/actions/runs/47711910053),
  fonteb5a166911b:14 testes CPython,22 relatórios reais atravessando o leitor TypeScript,
  20 casos estruturais anteriores e30 testes Bun de leitores/contratos. A prova Docker de
  permissões reproduziu EACCES e depois escrita com UID estrangeiro não-root.
- Imagem [47712648368](https://github.com/informach/sistema-zero/actions/runs/47712648368),
  fonte7e1784147a: todos os contratos/smokes e o empacotamento foram aprovados. A prova de
  inspeção usa o SDK oficial com Pinta, estrutura v2 explícita, WebAssembly real, UID1000,
  runtime protegido e rede bloqueada. A imagem mantém as provas de missões/playtest Python,
  Three clássico/Pro e cenas regionais com controles negativos. As últimas mudanças dessa
  fonte são nas fixtures; o produtor/leitores são os mesmos qualificados na matriz.
- Perfil do executor: `11cbebb6f186b8e8cb9445479f01a0f4264e45d0c9385b9e83dabf579cbfdbba`.
  Distribuição Python ÚNICA empacotada,129 arquivos:
  `8c171f661ed8ab7fc8977161719585ca9152d4ea565198af4b88e5e5edf5dbcc`.
  O artefato remoto `studio-runtime-image-7e1784147aea47adb3dfab07592f07ab6706c80b`
  tem509.676.286 bytes; digest do ARQUIVO de artefato (não é o ID Docker):
  `sha256:df53da40f1427a9234ebc3d94ecfce36c3b87c8d029cd1f4380ae674d3b05114`.
  Os recibos internos registram o ID Docker, fonte e perfil. Não baixamos a imagem para
  a máquina da Helena; não ativamos catálogo, não implantamos e não integramos este motor.

Essa etapa fecha o produtor/leitor da evidência. Ainda NÃO fecha nomes livres no grading Python.
Próximo lote: fatos de namespace/imports e resolvedor privado, compilação de fontes em lote
separada da execução, compatibilidade com os ambientes dos projetos salvos, integração de
Members/Admin e demais destinos, com fonte/revisão/autoridade conferidas no retorno. Depois
seguem a migração dos critérios de todos os status e a qualificação de desempenho/implantação.
Nenhum desses resultados comprova15s ou melhora da espera percebida pelo aluno.


#### Histórico — qualificação da resolução privada de papéis Python

Em 06/12, a candidata evolui o grafo interno para versão2/capacidade
`python-scoped-evidence-v2`: definições registram seu escopo de ocorrência;
imports registram módulo/membro/alias e nível relativo, e limitações têm motivos
explícitos. Não confundir essa evolução ainda não publicada com a distribuição
v1 qualificada acima. O envelope de inspeção e os fatos estruturais externos
mantêm suas versões; o leitor exige a nova versão do grafo, sem fallback silencioso.

O novo `python-symbol-roles.ts` é um resolvedor puro e limitado, por arquivo `.py`,
sem concessão de autoridade e sem julgamento positivo. Recebe fatos nativos
previamente vinculados pelo chamador à fonte/revisão e até duas referências privadas.
Desacopla as estruturas do chamador, ignora nomes como desempate e distingue
armazenamento de módulo de parâmetros/locais. Usa assinaturas compactas, relações
entre funções e memórias e aliases autorais exatos de snapshots que não coexistem.
Uma única alternativa de tipo compatível pode ser alvo de sonda mesmo com algoritmo
ou valor errado: o valor/resultado real continua tendo de ser julgado na execução.
Duas alternativas indistinguíveis são falha técnica, não erro do aluno. Atribuição
global originada dentro de uma função não é normalizada como um local autoral livre.

A prova focal está sendo enviada ao GitHub: relatórios produzidos por CPython3.14.2
alimentam o resolvedor TypeScript, incluindo positivos, negativos, dependências,
recursão, nomes NFKC, imports e separação de `.pyi`. Observações de valores/funções
usam apenas programas de fixture do repositório, em processo nativo separado; nunca
executam o projeto do autor. Ainda não há resultado de CI deste lote.

Este lote NÃO liga o resolvedor ao grading/API nem admite `import *` ou imports de
módulos próprios como se fossem um único armazenamento compartilhado. Ainda faltam
namespace público curado/fluxo de imports, análise privada de fontes em lote,
compatibilidade com SDKs fixados, integração dos destinos e todos os critérios.
Nenhuma implantação/integração parcial e nenhuma alegação de ganho de desempenho.


Revisão do lote: a prova focal47716717716 passou com16 testes CPython,74 relatórios
nativos,24 cenários de resolução e11 observações reais. A matriz ampliada está em
qualificação. O ensaio é reforçado com o julgamento canônico no host de dois casos
corretos e dois incorretos; respostas esperadas não são enviadas ao processo da fixture.

A revisão de custo encontrou que o fallback cruzava todas as raízes, mesmo quando
ambiguidade de memórias não afetava uma função já identificada. Ele passa a contar
candidatos/demanda por tipo, sem matriz quadrática. Uma fixture nativa nova tem700
memórias ambíguas e uma função clara, e precisa resolver essa função sem estourar o
orçamento. Continua inconclusivo escolher uma daquelas memórias sem outra evidência.
Os perfis/imagem precisam ser regenerados remotamente após esse ajuste; não reutilizar
o fingerprint anterior como se correspondesse aos novos bytes do Core.


A prova47717369032 aprovou25 cenários,12 execuções nativas e4 veredictos canônicos
no host (correto/incorreto, incluindo algoritmo alternativo). O caso de700 raízes
ambíguas passou dentro do orçamento. A revisão seguinte restringe a rejeição de
status não suportado ao arquivo efetivamente analisado: uma `.pyi` genérica auxiliar
não veta um papel claro de `main.py`. Import aberto/dinamismo no arquivo do objetivo
continuam inconclusivos, sem descarte silencioso da limitação. A fixture nova exige
esse caso real no CPython antes do resolvedor TypeScript (26 cenários).

A matriz47716843407 passou nas provas funcionais, PostgreSQL, inventário, observador
e tipos de quatro pacotes, mas detectou inferência recursiva de tipos na fixture Bun
nova do Studio (TS7022). Anotações concretas de subprocesso Blob/pipe/pipe e tupla de
resultado substituem a inferência, sem `any`/supressão. A nova fonte precisa passar
novamente pelo compilador fixo antes de se declarar a matriz completa aprovada.


#### Continuidade após os26 cenários nativos — antes do lote de análise privada

A fonte funcional do resolvedor é `4f194c3e3a`, com perfil remoto fixado em
`7bc8e938be`: `b927cdd5cd26fd916105b996b7800108fdd2d9b6b23ca863a2fc0263e498bc8c`.
Nativo47717777190 aprovou16 testes CPython,79 relatórios reais,26 cenários de resolução,
13 execuções de fixtures,4 veredictos canônicos,20 casos estruturais anteriores e31
testes Bun dos leitores. Referências e resultado esperado não atravessam para o
processo da fixture do aluno. Os26 casos não são26 testes Bun adicionais da matriz.

A imagem47716846890 da fonte `a4bb498529` qualifica o PRODUTOR do grafo interno v2,
com Pinta e distribuição oficial única (129 arquivos):
`45fcd517e18b31bf972baac82785e139492977f495adfb00ee896ac4c2b8a7c2`.
Perfil dessa imagem: `c13ce985637a741afeff19c26259330836dc19902c36894ceb14cd9511a89466`.
Artefato remoto `studio-runtime-image-a4bb498529b71054e0e50e1516cd5cfe8312fa3b`,
509.681.743 bytes; digest do arquivo de artefato (não ID Docker):
`sha256:5212be2a51f2633fa695817038a3556eb967336d156d4e67bbe41ddbbd26c86a`.
Os ajustes seguintes do helper puro mudaram o perfil do Core. Essa imagem NÃO é a
imagem final para publicar a nova fonte. Reconstruir na fonte integrada final antes
de liberar; não repetir imagens completas para cada helper ainda não integrado.
Nenhuma imagem grande foi baixada localmente e nenhuma distribuição foi ativada.

O próximo lote continua sendo integração, não implantação deste helper isolado:

1. Provar namespace público vinculado ao SDK real e imports de módulos próprios,
   sem tratar aliases/imports por valor como armazenamento compartilhado universal.
   `import *` conhecido precisa de exports verificados; desconhecido fica inconclusivo.
2. Criar análise privada de fontes em lote, com uma sessão de compilação para aluno e
   até duas referências. Separar explicitamente identidade do compilador e SDK de
   execução do projeto salvo; conferir versão CPython, bytes, contexto e revisões.
   Não transportar recursos autorais desnecessários nem falsificar snapshot/hash.
3. Só depois construir sondas mapeadas e executar o programa original do aluno com
   seu ambiente. Conceitos usam vínculos reais; respostas esperadas ficam no host.
   Revalidar autoridade/revisão no retorno antes de persistir. O fluxo Python atual
   ainda usa listas nominais em `python-activity-structure.ts` e prepara sondas antes
   dessa resolução; portanto o problema de nomes livres NÃO está encerrado nele.
4. Fechar fluxo/aliases JS e todos os destinos; migrar critérios dos150 manifestos,
   1974 objetivos,64 fontes TS e cadastros de todos os status com backup/CAS.
5. Medir desempenho completo, qualificar fonte integrada/imagem exata e então integrar
   nas stagings e promover na ordem de compatibilidade, preservando outras frentes.

A meta de15s segue aberta. Não usar a prova de custo interno do resolvedor para
anunciar que Estúdio/livro/verificação completa ficaram rápidos. A correção da
Jornada permanece integrada nas stagings; este motor continua isolado.


#### Aceite do resolvedor puro — recibos finais, sem integração parcial

- Matriz [47717947469](https://github.com/informach/sistema-zero/actions/runs/47717947469),
  fonte `7bc8e938bee52d8b37b67e3afb6d1729c6fbf323`, CONCLUÍDA/APROVADA:
  983 testes funcionais em21 grupos de comando,4 testes com PostgreSQL real,
  3 de inventário,9 testes do observador nativo/Chromium/CDP, tipos de
  Core/Studio/Members/Admin/studio-runtime e conferência de perfil/fronteiras.
  O harness exige ainda os7 casos internos CDP, que não são contados de novo.
  Studio inclui a fixture do subprocesso com tipos concretos, sem supressões.
- Nativo [47717777190](https://github.com/informach/sistema-zero/actions/runs/47717777190),
  fonte `4f194c3e3a`, APROVADO:16 testes CPython,79 relatórios reais,26 cenários,
  13 execuções de fixtures e4 veredictos do host. A mudança seguinte em7bc8e938be
  apenas fixa o fingerprint remoto; não altera o resolvedor nem o produtor.
- Contratos remotos47717777122 gerados na fonte4f194c3e3a, conferidos novamente
  em47717930334 na fonte7bc8e938be. Perfil final do helper: `b927cdd5cd26fd916105b996b7800108fdd2d9b6b23ca863a2fc0263e498bc8c`.
- A imagem do produtor47716846890 e a distribuição45fcd517… continuam com o escopo
  exato registrado acima. Não tratá-las como imagem final do novo perfil. A próxima
  imagem para promover será reconstruída após a integração completa da fonte.

Código e prova deste lote estão publicados apenas na branch de implementação.
Plano/QA atualizados; nenhum build/teste/compilador pesado executado localmente.
Os consumidores, os critérios persistidos e as stagings/produção NÃO foram alterados
por esse lote. A continuidade obrigatória permanece na lista imediatamente acima.


#### Análise privada de fontes em lote — desenho e implementação

Contrato próprio de análise, sem fabricar um snapshot de execução reduzido. Conserva
metadados/revisão ORIGINAIS completos, incluindo hashes dos recursos; somente fontes
`.py`/`.pyi` são materializadas/lidas. A identidade do compilador (pin, CPython e Pyodide)
é separada do SDK de execução de cada projeto. O contexto protegido do objetivo e
as entradas aluno/inicial/solução entram no digest do pedido. Cada resposta deve
conferir esse digest, compilador real, projetos, revisões, fontes e hashes completos.
Mesmo CPython é necessário; não atualizar lock/SDK do projeto silenciosamente.

O produtor privado usa uma única sessão compile-only e cache local ao pedido por
compilador/versões/caminho/hash. Cada entrada ainda precisa provar seus próprios bytes;
cache de compilação não é cache de aprovação. Sessão tardia após cancelamento é
encerrada; todos os caminhos de saída descartam a sessão. Não existe porta de execução
de código autoral nessa análise. Limites:80 fontes/projeto,1MiB/fonte, até3 projetos,
32MiB de conteúdo por projeto como já admitido,2MiB de relatório por projeto e6MiB
no lote. O receptor do resolvedor precisará alinhar seu agregado a esses limites.

Qualificação focal executada remotamente; aceite final e escopo estão nos recibos abaixo.
Fixtures controladas só verificam contrato,
cache, cancelamento e limpeza; não são prova de parsing nativo/grading. Antes de
anunciar capacidade no SDK, concluir o entrypoint, coletor isolado e prova real do
SDK WebAssembly com projetos de pins históricos e recurso autoral não materializado.
O endpoint S2S, referências protegidas e integração ao grading permanecem posteriores.


Implementação do coletor privado/entrypoint: o SDK novo oferece `source-analysis.mjs`,
com capacidade própria `python-source-analysis-batch-v1`. O coletor valida o deployment
aprovado e usa esse SDK; os pins de execução antigos permanecem nos metadados de cada
entrada. Não adapta o lote para um snapshot falso do runtime novo. O reader de recursos
é compartilhado com inspeção/playtest, mantendo integridade, confinamento e bloqueio de
rede. Entradas privadas têm diretórios/URLs próprios; o prefixo do lote não consome os
240 caracteres/16 segmentos permitidos no caminho lógico original da fonte.

A prova de imagem nova inclui aluno/inicial/solução, Latin-1 real, fonte vazia, fonte
que não pode ser executada e caminho no limite. Um modelo/imagem e uma nota não-Python
ficam só nos metadados, sem arquivos materializados. Exige uma única navegação efetiva
para o compilador, cache mensurado, resolução real de alias sobre o resultado nativo,
rejeição de SDK errado/bytes alterados e diagnóstico real de fonte inválida. Mantém
UID1000, filesystem protegido, rede bloqueada e uma distribuição oficial com Pinta.
A prova foi aprovada na imagem47723920255; o escopo exato está no aceite abaixo.

Primeiro focal47722230227 expôs uma fixture de orquestração com `nodesVisited:0`,
inválida para o contrato (até módulo vazio tem AST Module). A fixture foi corrigida,
sem relaxar o leitor. O focal47722613254 passou com os seis testes novos e toda a
prova nativa anterior. O gerador47722613140 expôs bootstrap do módulo novo: a guarda
COPY tentava lê-lo antes da primeira geração. Geração/comparação canônica passa a
preceder a mesma guarda completa de imports, antes do fingerprint; nenhuma dependência
é dispensada. A regeneração47723446099 e a imagem47723920255 qualificaram a correção remotamente,
mantendo a guarda completa antes do fingerprint.


#### Aceite da análise privada em lote — fonte exata, sem implantação

Fonte qualificada: `b6169ce56f89ae939f33e478e7ddeb1b5d4523d6`.
Perfil: `78cc80c5e0e0d6aa71a431de7624e0a8957bfdd0b6c8f8c347acb1f697cff743`.
Os contratos/SDKs de cena foram gerados remotamente em47723446099, fonte350f27a95e,
e reconferidos em47723843701 após a cópia dos bytes gerados. Nenhum gerador local.

- Matriz [47723916188](https://github.com/informach/sistema-zero/actions/runs/47723916188)
  APROVADA:989 testes funcionais em21 grupos,4 PostgreSQL real,3 de inventário,
  9 testes nativos/Chromium/CDP e tipos de Core/Studio/Members/Admin/studio-runtime.
  Os7 casos internos exigidos pelo harness CDP não são somados novamente.
- Focal [47723446168](https://github.com/informach/sistema-zero/actions/runs/47723446168)
  APROVADO:16 testes CPython3.14.2,79 relatórios,26 cenários de resolução,13 execuções
  de fixtures e4 veredictos canônicos. Leitores/contratos:12 testes Core e25 Studio,
  incluindo os seis novos de orquestração do lote. Não são prova substituta de SDK.
- Imagem [47723920255](https://github.com/informach/sistema-zero/actions/runs/47723920255)
  APROVADA, incluindo quatro cenários da análise privada real e TODOS os smokes antigos:
  inspeção, missões/playtest Python, Three clássico/Pro, regiões e isolamento.
  Os positivos tiveram uma única navegação efetiva para `analysis.html`, fecharam
  a sessão e mantiveram os pins de execução originais das fixtures. No cenário válido,
  12 fontes resultaram em5 compilações únicas e7 reutilizações; no cenário de fonte
  inválida,6 e6. Os relatórios passaram pelos leitores Core e pelo resolvedor real:
  a referência `ready` foi ligada à memória `ação` no programa Latin-1 do aluno.
  SDK incorreto e bytes alterados foram rejeitados sem emitir relatório de evidência.

As fontes de entrada/solução e do aluno contêm `raise` no arquivo inicial; uma fonte
adicional tem import inexistente e loop infinito. A compilação completa sem executar
isso. Esse é um aceite de ANÁLISE; `passed` nesse relatório não atesta saúde/correção
na execução. As seleções de SDK de execução das fixtures são metadados controlados,
não admissões de catálogo nem testes de contas de clientes. A prova NÃO executa nem
qualifica SDKs antigos, migração ou projetos reais; comprova que analisar fontes não
reescreve a seleção/lock/revisão original. O código do compilador vem do deployment
novo realmente verificado e executado em WebAssembly.

Distribuição oficial ÚNICA com Pinta e capacidade `python-source-analysis-batch-v1`,
131 arquivos: `0e5451bdb040dee1d9fb486e4bbc4d5ae4d3a9f67225af4a00ff79851ce4fa3d`.
Artefato remoto `studio-runtime-image-b6169ce56f89ae939f33e478e7ddeb1b5d4523d6`,
510.753.844 bytes; digest do ARQUIVO de artefato (não ID Docker):
`sha256:bc34b90125dfcfab01e386014f15de8ff110de473471327f4505c60aa8811751`.
ID Docker, fonte, perfil e recibos estão dentro do artefato. Imagem grande não foi
baixada localmente. Sem ativação de catálogo, mudança de projeto, progresso ou deploy.

#### Continuidade obrigatória após a análise em lote

1. Criar o endpoint/job S2S privado e o cliente com admissão do compilador aprovado,
   owner/contexto/revisão, cancelamento e limpeza. Os inputs de referência ficam
   privados e não entram na pasta/mapa de recursos do programa do aluno. O relatório
   vem da inspeção do próprio serviço; nunca aceitar fatos/flags enviados pelo browser.
2. Ligar a leitura protegida de referências ao Python e aos demais destinos. Capturar
   contexto, critérios e hashes autorais uma vez, verificar novamente no retorno e
   antes de persistir. Sem override de referência pelo aluno; autoria protegida da
   equipe segue seu contrato próprio.
3. Fechar namespace de SDK e módulos do projeto. Resolver APIs/exports segundo o SDK
   de EXECUÇÃO de cada projeto, não presumir que sejam os do compilador novo. Imports
   por valor não são armazenamento compartilhado. Conhecer exports de `import *` ou
   retornar inconclusivo. Completar aliases/escopos locais/fluxo JS e todos os destinos.
4. Integrar análise e execução com procedência explícita. Não chamar simplesmente
   análise nova antes do fluxo antigo e introduzir outra compilação fria redundante.
   Não relabelar um relatório do compilador novo como inspeção do SDK antigo. Usar
   coordenação/recibo de compilação pertencente ao job e à revisão, seguido de sondas
   mapeadas e execução real com o SDK original. Esperados ficam no host, fora do worker
   do aluno. `python-activity-structure.ts` ainda usa listas nominais e precisa mudar.
5. Migrar todos os critérios/status com backup/CAS, medir latência completa e validar
   regressões da fonte integrada, preservando as outras frentes. Só então integrar
   nas stagings local/remota e publicar na ordem de compatibilidade. Nada de motor
   antigo como fallback silencioso ao novo ou aprovação parcial de um projeto.

A meta de15s e a experiência completa continuam abertas. Cache de compilação e uma
sessão privada por lote são trabalho evitado comprovado; não são um benchmark da
verificação inteira, abertura do Estúdio/livro ou promessa de tempo para a criança.


#### Lote qualificado — instância de módulo próprio observada (07/12/2026)

Antes de ligar o curador do SDK original ao avaliador, fechar o endereço das sondas:
a consulta antiga por arquivo pode importar `src.helper` quando o programa já usa
`helper`. A sonda nova deve ler a instância carregada, com identidade registrada
antes da execução de seu código e SHA dos bytes executados, confrontado com o
snapshot; observar nunca importa.
Ausência de identidade verificável é falha técnica, sem reprovação da criança.

- [x] Registro limitado de módulos próprios pelo protocolo oficial de importação;
  preservar aliases, cópias por valor e instâncias distintas do mesmo arquivo.
- [x] Contrato estrito de endereço/observação, sem respostas esperadas no worker;
  funções e valores usam o dono real do armazenamento, sem `getattr` dinâmico.
- [x] Provas nativas positivas/negativas e qualificação no SDK WebAssembly real,
  tipos e regressões remotos. Regenerar contratos/perfil remotamente.
- [ ] Curador concreto do SDK original, caminhos de objetos/sprites e conexão ao
  avaliador (continuação).

Este lote não muda critérios dos cursos nem ativa o novo motor. Compatibilidade
de SDKs antigos não autoriza usar a consulta antiga como fallback do motor novo.

Fonte qualificada: `ff3cd979beedc772e14d3dcc75bb280a230b8083`.
Focal [47901570327](https://github.com/informach/sistema-zero/actions/runs/47901570327)
aprovado: 28 nativos, contratos Core/Studio e as provas anteriores multi-arquivo.
Matriz [47901814511](https://github.com/informach/sistema-zero/actions/runs/47901814511)
aprovada: 1060 funcionais/25 grupos, 5 PostgreSQL, 3 inventário, 10 observador/navegador/
lifecycle e tipos dos cinco pacotes. Os 7 internos CDP não são somados novamente.
Imagem [47901576939](https://github.com/informach/sistema-zero/actions/runs/47901576939)
aprovada com TODOS os smokes anteriores e 10 observações novas no SDK real, cálculo
errado recusado e módulo não carregado técnico, sem importá-lo. O loader preserva
imports e cache nativos; os recibos opacos vêm da compilação real, sem reconstruir
bytecode, chamar `open()` do aluno para importar ou forçar compilação da fonte.

Distribuição oficial candidata única com Pinta, 131 arquivos:
`3a4cf63302e45ef39fe1dbdf0cf22c5a12c316b1562fb546e1d681467e1926c6`.
Perfil remoto47896888853, reconferido na fonte final:
`c57905c6e326682a8f3181a61b45422f5d520f2d5eddb94d51aefee74e523159`.
Artefato `studio-runtime-image-ff3cd979beedc772e14d3dcc75bb280a230b8083`, 510843853 bytes,
digest do ARQUIVO (não ID Docker)
`sha256:57a09167468613667396d130a66636a822d901c97cfa59283565c4b6b736d71c`.
Só geração/testes/contêineres remotos; Biome/diff leves locais, sem baixar a imagem.
Relatório detalhado: `docs/qa/2026-12-06-objectives-performance-baseline.md`.

**Próximo lote obrigatório:** curador concreto do SDK original, caminhos de valores/
objetos/sprites e tradução dos candidatos/fluxos para sondas. Depois: matching JS/
Python, consumidores/julgamento, coordenação sem compilação fria redundante, migração
com backup/CAS, desempenho integral e fonte integrada às stagings antes de produção.
O resolvedor file-local e `python-activity-structure.ts` nominal ainda precisam ser
substituídos na integração final; não servem como fallback silencioso. Não houve
ativação de catálogo, mudança de projetos/progresso/recompensas ou implantação neste
lote. A meta de 15s e o aceite hospedado completo continuam abertos.


#### Lote qualificado isoladamente — curadoria inicial do SDK original (08/12/2026)

Usar um projeto técnico de código controlado, com o mesmo SDK/configuração, para
capturar o ambiente antes do script e importar apenas os módulos SDK solicitados.
Os arquivos privados do aluno/inicial/solução NÃO vão a essa execução. O transporte
é o protocolo functionReturns já existente: um cabeçalho e páginas limitadas, sem
relaxar a cota das sondas ordinárias. SDK antigo sem esse protocolo é indisponível;
nenhum relatório de compilador novo é relabelado como SDK original.

- [x] Produtor limitado de módulos, membros, exports, aliases de cache e nomes
  iniciais/builtins; leitura por dicionário sem getters dinâmicos.
- [x] Contrato de aliases reais de APIs por identidade do objeto; não unificar
  escalares só porque o Python os internou ou os valores coincidem.
- [x] Preparação privada do bootstrap e leitura/verificação de páginas, SDK e
  revisões distintos (alvo original e projeto técnico). Guardar colisões potenciais
  de módulos autorais com dependências do bootstrap como técnicas.
- [x] Provas CPython e SDK real, projeção no Core e regressões remotas. O serviço
  hospedado, os objetos/sprites e o julgamento continuam sendo integração seguinte.


A prova inicial no SDK WebAssembly real confirmou stdlib e Turtle, e encontrou no
Pygame Zero uma origem de alias cujo módulo tinha inventário inconclusivo após a
inicialização da tela. A correção faz duas etapas: valida os inventários primeiro e
só depois escolhe o provedor canônico entre os membros efetivamente verificáveis.
Uma referência de metadados não torna completo um módulo opaco. Aliases da mesma
API usam um único provedor válido; nomes injetados sem provedor ficam desconhecidos.
Constantes escalares não viram aliases por identidade de valores internados.

A correção seguinte limita a expansão aos namespaces solicitados e provedores de
APIs; dependências meramente referenciadas conservam identidade/tipo com inventário
null, sem fingir lista vazia. Inventário solicitado acima do orçamento continua sendo
técnico. SDKs de execução e compilador de fontes mantêm pins/relatórios distintos.

Fonte final de código: `bff73ff10b3e993edae58a2aebbf24ec4f58ddf2`.
Focal48027197138 aprovado em131a31bfc2 (mesmo código):18 testes nativos internos e7
contratos/projeção. O7b898a87fa acrescenta só o modo focal de CI, e bff73ff10b incorpora
o perfil gerado remotamente em48027195924, reconferido em48027429722. Os problemas de
tipagem de QA foram corrigidos por validação nas respectivas fronteiras, sem casts.

Matriz [48027429595](https://github.com/informach/sistema-zero/actions/runs/48027429595)
APROVADA:1060 funcionais/25 grupos,5 PostgreSQL,3 inventário,10 observador/navegador/
lifecycle e tipos Core/Studio/Members/Admin/studio-runtime, incluindo testes do executor.
Os7 internos CDP não são contados novamente. Inventário:150 manifestos/1974 objetivos,
zero falhas; isso não é migração nem aceite semântico individual de todos os objetivos.

SDK preservado [48027340291](https://github.com/informach/sistema-zero/actions/runs/48027340291)
APROVADO em7b898a87fa:5 casos Chromium/Pyodide reais usando imagem/distribuição do
artefato47901576939 inalterados. Imagem candidata
[48027977576](https://github.com/informach/sistema-zero/actions/runs/48027977576)
APROVADA na fonte final, com5 casos de curadoria,10 observações por instância/cálculo
certo e errado, análise privada e TODOS os smokes anteriores de Python/Three/regiões/
isolamento. Casos novos:stdlib, Turtle, Actor do Pygame Zero, Vector3 do Raylib2D/3D.
Eles provam APIs/aliases iniciais; não fecham caminhos de tela/sprites ou injeções SDK
posteriores ao programa (screen do Pygame Zero), nem admitem todos os SDKs históricos.

SDK candidato oficial único com Pinta,131 arquivos:
`2685ec7d638cf4ae39137abd5872ab0a64f141ca5f11a86d596273bbab64a6d2`.
SDK preservado da prova: `3a4cf63302e45ef39fe1dbdf0cf22c5a12c316b1562fb546e1d681467e1926c6`.
Perfil: `9e5d5a718059bdccc72fd9253563cbaf85bb30b837179f6eae0ca13e8ffbacd2`.
Artefato `studio-runtime-image-bff73ff10b3e993edae58a2aebbf24ec4f58ddf2`,510858727 bytes.
Digest do artefato GitHub (não ID Docker):
`sha256:4391337ac8bed9f9d8326852e17b91d5e1aa80c2055abef24271bbb29c366974`.
Só contratos/recibos pequenos baixados no D:, sem imagem grande/compilação/testes/
contêineres/geração locais. Relatório detalhado no documento de QA.

**Próxima etapa:** implementar o produtor hospedado privado da curadoria (sem usar
o driver de QA como endpoint de produção), com admissão do SDK original, lease,
revogação/limpeza e união dos imports necessários aos snapshots. Depois ligar os
caminhos de objetos/sprites e injeções tardias, matching/fluxos JS/Python, tradução
para sondas e julgamento dos destinos. Permanecem migração com backup/CAS,
desempenho integral/meta15s, integração às stagings e qualificação da fonte integrada.
Não houve ativação de catálogo, alteração de critérios/projetos/progresso/recompensas
ou implantação.

Prova adicional [48029891989](https://github.com/informach/sistema-zero/actions/runs/48029891989)
APROVADA na fonte final: os mesmos5 ambientes no SDK original do artefato47705265852
(fonte0fefa3133e), anterior às capacidades novas de namespace/análise privada/sondas
por instância. Distribuição a3f50e1f867d4bc90f9f57509950a3089dd4073f19d3e2d1f8975536e4ff1e9f.
A curadoria usou project-missions-v1, sem reconstruir o SDK nem executar o modelo;
a compilação declarativa foi feita separadamente pelo compilador nativo de QA.
Total desta prova:5 ambientes em3 distribuições, sem admissão automática de outros pins.


#### Lote em execução — serviço privado de curadoria (09/12/2026)

Continuação autorizada do desenho já aprovado; execução inline, sem agentes. A
curadoria tem dono/nonce/geração e finalidade próprios: não reaproveita um recibo de
compilação como prova do SDK original. Não recebe fonte de aluno/inicial/solução.
O runtime original é admitido pelo catálogo atual. Snapshot, imports, contexto e
fonte canônica do curador entram no digest; autorização permanece responsabilidade
do chamador e é reconferida entre etapas. Retirada exige limpeza confirmada.

- [x] Core: pedido/referência/comprovante próprios, cercas de contexto/revisão/SDK,
  curador e digest; não criar grants nem aceitar evidência enviada pelo aluno.
- [x] Executor: driver de produção com contrato canônico, execução SDK-only limitada,
  leitura independente no host, parada confirmada e destruição em todos os caminhos.
  Reutilizar materialização verificada sem exigir capacidades novas no SDK antigo.
- [x] Coordenador: namespace SQLite exclusivo, admissão S2S, nonce, persistência antes
  de alocar o sandbox, cancelamento anterior à abertura, revogação/configuração,
  alarmes e retomada da limpeza, recibo sem inventário/fonte após o término.
- [x] Cliente/ingresso: autorização atual entre etapas, leitura limitada, sem upload
  de fontes e sem rota pública de aluno; atestar antes de consumir e retirar ao final.
- [x] QA remoto: fronteiras positivas/negativas, ciclo SQL/RPC real, execução do
  adaptador no SDK real, regressões e tipos; contratos/perfil gerados no GitHub.
  Continuam separados matching, objetos/injeções tardias e migração dos critérios.


Implementados os contratos próprios, cliente privado com autorização/atestação e
retirada, driver de produção, adapter de isolamento e `PythonSdkCurationJob` com
metadados SQLite, nonce/geração, cercas e alarmes de limpeza. O ledger compartilhado
de metadados mantém tabelas/DOs distintos das fontes e remove o payload na mesma
transação da retirada. A leitura de relatórios continua privada (modo0600); a porta
Docker de QA usa a cópia do contêiner para simular o RPC, sem alterar UID/permissões.

Provas iniciais de contratos e os7 cenários RPC/SQLite da curadoria passaram; o CI
apontou ajustes nas fixtures (tipo do Request de entrada e sobrecarga de escrita),
resolvidos sem alterar os contratos de produção. A porta de arquivo passou a usar
a mesma escrita em fluxo da análise privada. Fontes e curadoria compartilham o
lançador de QA, preservando as provas anteriores. Rodadas finais em andamento;
registrar IDs e resultados completos ao terminar, sem tratar intermediárias como aceite.


**Lote qualificado isoladamente.** Fonte de código
`5aaa39d0cba93dec07576b43a2bf59ffb24fcd32`. Focal
[48368624340](https://github.com/informach/sistema-zero/actions/runs/48368624340) aprovado:
38 testes de contratos/cliente/ingresso/isolamento, tipos Core/runtime e testes do
executor;2 provas Bun com SQL/RPC real em workerd (5 cenários de fontes preservados
+7 de curadoria). O harness confirma401 antes de ler JSON inválido sem token.
Matriz [48368971134](https://github.com/informach/sistema-zero/actions/runs/48368971134)
aprovada:1060 funcionais/25 grupos,5 PostgreSQL,3 inventário,10 observador/navegador/
lifecycle e cinco pacotes tipados. Os7 internos CDP não são somados novamente.
Inventário150 manifestos/1974 objetivos, zero falhas; não é migração individual.

Imagem [48370073732](https://github.com/informach/sistema-zero/actions/runs/48370073732)
aprovada com TODAS as regressões anteriores e o ADAPTADOR/DRIVER DE PRODUÇÃO nos5
ambientes reais (stdlib/Turtle/Pygame Zero/Raylib2D/3D). Inventários coincidem com a
captura direta; parada e destruição são confirmadas. Modelos com raise sentinela não
são executados/materializados. A porta de QA passou a escrever os streams como a
análise privada, após detectar um bloqueio no primeiro arquivo; deadlines intactos.
Detalhes e limitações no relatório de QA.

Distribuição oficial candidata única com Pinta,131 arquivos, inalterada:
`2685ec7d638cf4ae39137abd5872ab0a64f141ca5f11a86d596273bbab64a6d2`.
Perfil remoto48366430868: `0ab1ce91bb8c712988f55ea13d92eb1b163d437b1ecfdb285738a16a304c6d7f`.
Artefato `studio-runtime-image-5aaa39d0cba93dec07576b43a2bf59ffb24fcd32`,510988770 bytes;
digest do artefato GitHub (não ID Docker):
`sha256:b1e7967e464fb29dc3afe3dfc6aa1e3cc68e629bb39fbbe37b2734c6fda029db`.
Só contratos/recibos pequenos baixados no D:. Sem geração/testes/compilação/
contêineres/imagem grande/processos pesados locais, sem implantação ou dados alterados.

**Próxima etapa:** ligar o consumidor à leitura privada no Members, mantendo as
seleções originais de cada snapshot, formando os pedidos SDK necessários a aluno/
inicial/solução e o lease conjunto. Classificar imports próprios/SDK e preloads com
proveniência; não tentar importar os arquivos da criança para descobrir. Depois:
objetos/sprites/injeções tardias, matching/fluxos/conceitos JS/Python, tradução em
sondas e julgamento de todos os destinos, migração com backup/CAS, desempenho integral
(meta15s), integração às stagings e nova qualificação da fonte integrada antes de
produção. Não há fallback nominal/antigo como substituto desses gates.


Reconferência Python [48372379476](https://github.com/informach/sistema-zero/actions/runs/48372379476)
aprovada na mesma fonte, preservando vínculos/namespace/projeção e as provas do
curador/registro de módulos. Focal do serviço, matriz, imagem e Python nativo estão
todos concluídos com sucesso; isso qualifica o lote isolado, não a ativação do motor.


#### Lote qualificado isoladamente — consumidor privado dos namespaces (10/12/2026)

- [x] Conectar a análise privada a um coordenador Members próprio, preservando o
  snapshot/SDK original por aluno, inicial e solução; contexto conjunto ligado ao
  lote e ao comprovante vivo de compilação. Não disponibiliza fontes/esperados ao SDK.
- [x] Descoberta guiada pela projeção dos imports alcançados: arquivos próprios não
  viram imports SDK; `from math import sqrt` solicita math, não math.sqrt; shells
  opacos pedem seu inventário. Diretórios namespace exigem conferir a precedência
  do SDK antes de assumir que somente a pasta própria participa.
- [x] Sessões por snapshot, autorização atual, substituição com limpeza, retirada
  conjunta/cancelamento e detecção de demanda repetida; limite canônico de32 imports.
- [x] Qualificação final remota de contratos, tipos, namespaces nativos, imagem e perfil gerado na fonte final.
- [ ] Consolidação das capturas/arranques para orçamento de desempenho. A descoberta
  incremental hoje pode precisar de várias capturas SDK: não está autorizada para
  fluxo público nem constitui ganho de velocidade. Somente o mesmo snapshot e união
  acumulada de imports reutilizam sessão; não se misturam pins/revisões diferentes.

Este coordenador ainda produz candidatos de declarações, nunca vereditos. Não está
ligado às rotas públicas/julgamento e não integra o motor incompleto em staging.
Continuam objetos/injeções tardias, fluxos/conceitos locais, tradução de sondas,
consumidores/destinos, migração, desempenho e qualificação da fonte integrada.


Revisão do consumidor neste lote: o retorno de cada resolução leva digest do
mapeamento e comprovante do SDK. `attest(results)` recaptura JSON limitado, confere
os valores efetivos e serializa a atestação com novas consultas. Uma expansão retira
os mapeamentos anteriores daquele snapshot; não atesta silenciosamente outro SDK.
A limpeza do cliente de fontes passou a permitir repetir ACK perdido, conservando
as credenciais de retirada e sem renovar a autorização de uso. Há provas específicas
para cancelamento em captura pendente e limpeza de ambas as modalidades.

A primeira rodada c6979f097f passou os14 contratos Core, vínculos nativos, tipos e
ciclo SQL/RPC, mas a prova concorrente Bun bloqueou ao executar o matcher de rejeição
antes de liberar o latch. A rodada f84596f325 confirmou o cancelamento com observação
normal de Promise, sem aumentar timeout. Não aceitar a rodada inicial como gate verde.
As alterações finais de atestação/limpeza,8 controles com grafos nativos e o sexto
cenário SDK (pasta namespace própria sem código de aluno) estão na fonte
`e8106d5aa6ab39dfc1249c0392e905b24bd1b66b`; aceites finais concluídos com sucesso.

Ponto de continuidade técnica: a descoberta é incremental e só solicita namespaces
alcançados pela projeção/consulta. Não percorre dependências transitivas inteiras,
não usa `providedModules` como inventário da stdlib (esse contrato descreve módulos
fornecidos específicos), nem tenta adivinhar se `from pacote import nome` importa
valor ou submódulo. Consolidar pedidos em um bootstrap por ambiente compatível sem
perder topologia/preloads/revisão, e fechar a identidade comum das APIs entre
snapshots antes do matching. Não confundir candidatos de declaração com estado
inicializado, equivalência comportamental ou objetivo aprovado.


Aceites finais do lote de10/12:
- [Matriz48509581458](https://github.com/informach/sistema-zero/actions/runs/48509581458):
 1075 funcionais em25 grupos,5 PostgreSQL reais,3 inventário,10 observador/navegador/
 ciclo e tipos dos5 pacotes, incluindo o projeto de testes do runtime. APROVADA.
- [Focal48509583062](https://github.com/informach/sistema-zero/actions/runs/48509583062):
 79 contratos em4 grupos (14 namespace,26 Members,21 fontes/SDK,18 isolamento/ingresso),
 2 wrappers workerd/SQLite e tipos Core/Members/runtime/test. APROVADO. Os5 cenários
 internos de fontes e7 de SDK não são contados como testes Bun adicionais.
- [Nativo48509370501](https://github.com/informach/sistema-zero/actions/runs/48509370501):
 mesmos arquivos Core/Python/QA da fonte final;53 projetos/109 relatórios e os8 novos
 controles de demanda/projeção. APROVADO; contratos SDK desses8 vêm das fixtures.
- [Imagem48509586337](https://github.com/informach/sistema-zero/actions/runs/48509586337):
 todos os smokes anteriores preservados; curadoria direta e adaptador/driver de
 produção em6 casos (stdlib, namespace próprio, Turtle, Pygame Zero, Raylib2D/3D),
 parada/remoção confirmadas, sem executar o modelo ou o filho próprio. APROVADA.
 O ramo opcional de SDK histórico não foi acionado nesta rodada; as provas anteriores
 de SDKs preservados continuam identificadas separadamente, sem afirmar nova cobertura.

SDK oficial candidato único/Pinta,131 arquivos, inalterado:
`2685ec7d638cf4ae39137abd5872ab0a64f141ca5f11a86d596273bbab64a6d2`.
Perfil: `2a3d70441df8f24c923c9d0cdcc0fb844c179a082401dda2f4f9d8b7c0d53126`.
Artefato: `studio-runtime-image-e8106d5aa6ab39dfc1249c0392e905b24bd1b66b`,511051265 bytes;
digest ZIP GitHub, não ID Docker nem checksum do tar interno:
`sha256:a0d7965f205cc589d167ed46c32c912368b204bef4a784a9982b87d0d0e7b77f`.
Somente contratos/recibos pequenos baixados no D:, sem imagem pesada local.
Detalhes e limites em `docs/qa/2026-12-06-objectives-performance-baseline.md`.

**Próximo lote:** consolidar a captura SDK/arranques e a identidade de APIs entre
snapshots comprovadamente compatíveis; depois caminhos de objetos/sprites/injeções
SDK tardias e matching/fluxos/conceitos JS/Python, para traduzir os candidatos em
sondas e julgar todos os destinos. Preservar os pins originais e a atestação conjunta.
Continuam migração integral de critérios com backup/CAS, reconciliação dos cadastros,
desempenho completo(meta15s), integração às duas stagings, nova qualificação da fonte
integrada e só então produção. Sem fallback nominal e sem promover o motor incompleto.


#### Lote qualificado isoladamente — reduzir capturas SDK idênticas (10/12/2026)

Primeira alavanca: reunir somente alvos COMPLETAMENTE idênticos dentro do mesmo lote
privado. Chave inclui projectId, revisão, pin/configuração, entrypoint/extensões/lock,
diretórios e todo o manifesto de arquivos/tamanhos/hashes. Não se compartilha só por
pin ou por semelhança do código. Isso atende especialmente inicial/solução que são
o mesmo snapshot de fallback, sem reatribuir comprovante a outra revisão. Casos com
pins, IDs, revisões ou topologia diferentes continuam separados.

- [x] Baseline remoto do consumidor:3 aquecimentos/10 amostras; compilação real
  compile-only no SDK e capturas pelo adaptador/driver de produção, p50/p95/p99,
  contagem de arranques e tempos de execução/materialização/leitura/limpeza.
  Autoridade/auth/HTTP/recibos do harness são portas de QA controladas; não alegar
  latência pública, SQL hospedado ou login real. Salvar golden dos mapeamentos.
- [x] Confirmar gargalo e registrar a prova de equivalência/ordem/empate; só então
  implementar o reuso exato do pedido, mantendo a expansão/invalidação por ID.
- [x] Controle de cancelamento/retirada e comprovação dos alvos diferentes separados.
- [x] Repetir amostras no mesmo SDK/revisão, conferir golden e qualificação final.

Reuso de ambientes apenas compatíveis, com revisões diferentes, não faz parte dessa
primeira alavanca: exigirá contrato explícito de evidência por alvo. O relatório
atual não autoriza trocar o target ou projectRevision de um comprovante existente.


Refinamento da alavanca (antes da implementação): memoizar o PEDIDO SDK canônico
inteiro, incluindo imports ordenados, contexto e fonte do curador, além do alvo
completo. Usar o requestSha256 verificado como chave dentro de `analyze`, nunca cache
global/entre contas. Manter imports e mapeamentos por ID como antes; uma expansão
invalida apenas os resultados daquele ID. IDs irmãos podem continuar atestando sua
captura imutável anterior, sem mudança de pin, alvo ou comprovante.

Reter no máximo tantas capturas quantos inputs do lote (até3), incluindo entradas
sem consumidor atual. Evicção somente de entrada sem consumidores, mais antiga,
com retirada confirmada antes de reutilizar a vaga. SDKs de capturas bem-sucedidas
já têm sandbox destruído; o cache retém inventário/lease de comprovante, não kernels.
Atestar na reutilização, reconferir autorização atual e retirar TODAS as capturas
(inclusive as ociosas) no finally. Limpeza falha continua visível/repetível.

Prova de equivalência prevista: mesma sequência de imports de cada ID; mesmos
mapeamentos/ordem/empates e revisões; sem números aleatórios de programa ou floats
alterados. Somente nonces/digests opacos dos comprovantes podem ser compartilhados
quando o pedido completo é idêntico. Golden normaliza apenas essas identidades
privadas e conserva contexto de execução, origem, storage e valores das consultas.
Controles: alvos idênticos, apenas inicial/solução idênticos, IDs/revisões/pins/pastas
diferentes, expansão de um ID sem invalidar irmão, limite/evicção, cancelamento,
revogação e retirada com ACK perdido. O benchmark de3 alvos idênticos mede um cenário
controlado de duplicação máxima; não promete igual ganho para cursos/alunos reais.


Baseline [48514589968](https://github.com/informach/sistema-zero/actions/runs/48514589968)
APROVADO na fonte80b1cd8d2e, SDK2685ec7d… preservado da imagem48509586337, sem rebuild:
10 amostras após3 aquecimentos,6 capturas em TODAS as amostras; p50=26888,802ms,
p95/p99 empíricos=28191,782ms; média27067,200ms, execução SDK26120,183ms(96,50%),
escrita375,648ms, limpeza69,310ms. Throughput0,036945 verificações/s; RSS observado
máximo do processo pai255545344 bytes; sandbox limitado a1GiB, não medição de pico
interno. Compilação real feita uma vez à parte; autoridades/auth/HTTP/recibos de QA.
Não equivale à latência pública de verificar objetivos nem à meta15s.

Matriz de oportunidade: capturas SDK idênticas — impacto4×confiança5/esforço2=10,
acima do mínimo2. A maior parcela é execução repetida, não micro-otimização de JSON.
Alavanca única: memoizar pedido canônico idêntico dentro do lote. Isomorfismo:
ordem/união de imports POR ID preservadas; mesmos alvos, revisões, pins, empates e
valores das consultas; sem alteração de floats ou RNG do programa; nenhuma fonte
executada/reescrita. Nonces/comprovantes são identidades opacas, normalizadas no
golden; origens, storage, contexto original e valores permanecem no hash.
Golden `afb66a31df091f513aff9dbdffaeda832c17280f709de3842052e2b1e4b840a2`,
revisão alvo `ce43e100bbd65771acfb32d1518f86d8114e925bdbb9d18b438e3782244d2caf`.
Rollback da alavanca é revert do commit de produção do consumidor; não afeta dados.

A fonte64a36945a2 do harness falhou tipos por import de pacote ausente no workspace
do runtime; corrigido para import de fonte do mesmo módulo de snapshot, sem casts,
novas dependências de produção ou geração local. A rodada inicial48513485556 foi
cancelada antes do benchmark; não serve de baseline. Focal48514868261 APROVADO no
harness corrigido80b1cd8d2e. Testes de reuso/limites preparados emf8e70e29d2 antes
da implementação; resultados e comparação da candidata ainda pendentes.


Comparação SDK [48516587839](https://github.com/informach/sistema-zero/actions/runs/48516587839)
APROVADA na fonte `5a99125c317b7094ecd356a363104eb68cc1fe53`, alavanca no mesmo commit:
3 aquecimentos+10 amostras,2 capturas em cada amostra(antes6), p50=9392,727ms(−65,07%),
p95/p99 empíricos=9577,250ms(−66,03%), média9417,739ms. Throughput0,106183/s(antes
0,036945/s). Execução média9004,280ms, escrita128,612ms, limpeza25,062ms. Golden,
revisão do alvo e SDK conferidos pelo script contra o artefato do baseline, todos
idênticos. Todas as capturas confirmaram parada/destruição. Não houve rebuild do SDK:
o job usou a imagem previamente qualificada e verificou SHA do tar antes do load,
mais SHA da distribuição antes dos ensaios. Isso não qualifica uma imagem nova.

RSS máximo OBSERVADO do pai:264531968 bytes, antes255545344(↑8986624 bytes, cerca de
3,52%). Não afirmar redução de memória. Cache limitado ao mesmo orçamento lógico de
até3 capturas, sandbox1GiB; RSS de runner/Bun não mede pico interno do sandbox.
O ganho é desse cenário controlado, não do percurso público de todas as aulas.

Os5 testes novos foram enviados ANTES da implementação(f8e70e29d2); focal48515906814
registrou exatamente os5 vermelhos esperados por falta de reuso(6 vs2/4 capturas e7
vs5 no controle de evicção), mantendo26 contratos Members anteriores verdes. Após
alavanca, focal48516589511:14+31+21+18=84 contratos verdes, lifecycle nativo e tipos
APROVADOS. Matriz48516592349 COMPLETA APROVADA:1080 funcionais/25 grupos,5 PostgreSQL
reais,3 inventário,10 observador/navegador/ciclo e tipos dos5 pacotes+runtime.test.


Aceites finais desta alavanca, todos na fonte5a99125c317b7094ecd356a363104eb68cc1fe53:
- [Focal48516589511](https://github.com/informach/sistema-zero/actions/runs/48516589511)
 APROVADO:84 contratos em4 grupos,2 wrappers Bun com workerd/SQLite e tipos.
- [Matriz48516592349](https://github.com/informach/sistema-zero/actions/runs/48516592349)
 APROVADA:1080 funcionais em25 grupos,5 PostgreSQL reais,3 inventário,10 provas de
 observador/navegador/ciclo,5 pacotes tipados e runtime.test. Contagens internas de
 SQL/CDP não são novamente somadas. Inventário150 manifestos/1974 objetivos intacto.
- [Comparação48516587839](https://github.com/informach/sistema-zero/actions/runs/48516587839)
 APROVADA:mesmo SDK2685ec7d…, mesma revisão e golden, mesmos arquivos do harness
 (blob7226859415e060273e4c5aca1b4cc36ea299fa99) e adaptador Docker de QA
 (blob915f30f1c7b56438d9e88064a3aad9499f1674e4),3 aquecimentos/10 amostras por lado.
 O ramo image foi intencionalmente não acionado em curation_only; a imagem/SDK são
 os bytes previamente qualificados em48509586337, carregados só no GitHub.

SDK e perfil não mudaram; sem geração de artefatos, testes/contêineres/build/compilação
pesada locais. Somente edição/Biome/diff e download de resumos pequenos no D:.
Recibos em `output/objectives-sdk-pooling-20261210/{baseline,candidate}/summary.json`.
Sem integração/deploy, migração de critérios ou dados/projetos/progresso alterados.
Rollback da alavanca: reverter5a99125c31. A versão anterior não fica como caminho
alternativo nem flag: existe uma única lógica de consumidor no código da candidata.

**Próximo lote:** fechar identidades/papéis entre módulos e APIs dos snapshots,
com proteção das referências privadas, para traduzir candidatos em sondas do programa
original e julgamento. Continuam caminhos de objetos/sprites e injeções tardias do
SDK, fluxo/conceitos locais JS/Python e todos os destinos. Reuso entre alvos apenas
compatíveis e união de imports em menos arranques exigem evidência própria; não
extrapolar esta otimização exata. Depois: critérios de todos os cursos, backup/CAS,
reconciliação, desempenho público/meta15s, integração e QA da fonte atual das duas
stagings; só então promover o motor completo. Sem fallback nominal.


#### Lote em andamento — endereços executáveis a partir do namespace (10/12/2026)

Conectar os candidatos privados às sondas de instâncias JÁ existentes, sem importar
novamente módulos nem executar referências privadas. Uma cópia de valor é observada
no seu storage, não no módulo de origem. Trace opcional na mesma travessia O(path)
do namespace, sem alterar lookup comum nem multiplicar consultas por prefixo.

- [x] Core: receitas estritas de valor/função(só argumentos, sem esperados/endereços
  externos), preparo em lote, snapshot/SDK original conferidos e SHA de cada dono.
  Exigir a capacidade `python-project-module-probes-v1` DO SDK DE EXECUÇÃO, não do
  compilador. Rejeitar SDK/namespace/objetos no meio do endereço, módulos finais,
  caminhos ausentes e origens inconclusivas como indisponibilidade técnica.
- [x] Members: receita opcional nas consultas, metadata original verificada/cercada,
  um preparo por lote, sondas incluídas no digest do mapeamento e na atestação atual.
  Fluxo sem receita preservado; nenhuma rota de execução/avaliação ativada.
- [x] QA remota de contratos/tipos, grafos nativos, perfil gerado e imagem exata.
- [x] Prova real: compilar3 snapshots, curar só SDK, mapear somar→juntar e saldo→moeda,
  gerar endereços e observar programa original. Conferir valor mutado7 vs cópia0;
  aceitar soma correta e recusar comportamento errado após troca da função em runtime.
  Somente o learner pode ser materializado/executado no observador; referências têm
  sentinelas e são compiladas apenas. Amarrar julgamento ao runId real verificado.

Este lote prepara sondas e qualifica a ligação dos componentes. Não conclui matching
entre arquivos renomeados/APIs/SDKs diferentes, caminhos de objetos/sprites/injeções
posteriores, conceitos/fluxos locais nem o avaliador integrado de todos os destinos.
Critérios/migração/desempenho público/meta15s e integração das stagings continuam gates.


Atualização do lote de sondas: `resolveSymbols` conecta o resolvedor de papéis
file-local aos nomes/storage do learner e prepara todos os objetivos em um lote.
Uma projeção de módulos e um preparo de sondas para o conjunto, sem duas travessias
por objetivo. Papéis, índices, sondas e mapeamentos são selados juntos na atestação.
Não há tentativa pelo nome do modelo quando o papel está ausente/ambíguo, quando
o módulo não foi carregado ou quando a mesma fonte tem duas instâncias candidatas.
Imports e identidade entre arquivos renomeados continuam explicitamente pendentes.

Primeira rodada na fonte e97f0bec13: contratos focais executados sem falha de teste;
o compilador apontou fixture de release Python opcional sem guarda. Corrigida a
fixture, sem cast. A matriz também recusou corretamente o perfil ainda antigo.
Contratos/perfil gerados no GitHub em48524911172 foram importados por lista exata;
SDK/gerados de cena não mudaram. Próxima rodada precisa qualificar tipos, o novo
consumidor batched e a prova real da imagem. Nenhuma publicação ou integração.


Aceite do lote de sondas,10/12:
- Focal48527650471 APROVADO na fonte fde528fdcc:20 Core+36 Members+21 protocolo+
  18 isolamento/ingress=95 contratos,2 wrappers workerd/SQLite e tipos Core/Members/
  runtime/runtime.test. Não contar casos internos SQL novamente.
- Matriz COMPLETA48527972886 APROVADA na mesma fonte:1091 funcionais/25 grupos,
  5 PostgreSQL reais,3 inventário,10 observador/navegador/ciclo, tipos Core/Studio/
  Members/Admin/runtime e runtime.test. Inventário150 manifestos/1974 objetivos intacto.
- Nativo48526910062 APROVADO na fonte c6906c9a18:53 projetos/109 relatórios/53
  execuções isoladas, testes de nomes/grafos/namespace e controle de SDK.
- Imagem48526909424 APROVADA na fonte c6906c9a18: smokes anteriores Python/Three/
  regionais/fontes/módulos/SDK mantidos, mais2 controles novos da ponte. Cada um
  observa3 sondas: valor7 no helper, cópia0 no main, função renomeada. A soma passa,
  a subtração substituída em runtime é recusada. Fontes privadas apenas compiladas;
  sentinelas e fonte learner conferidos, todos os processos encerrados/destruídos.

O código funcional de fde528fdcc é o mesmo de c6906c9a18; só muda a fixture Members
(desfaz alias de estrutura entre inputs) e seus controles de lote/mutação/ambiguidade.
A falha foi investigada: o último nome do modelo sobrescrevia o learner no objeto
compartilhado da fixture. Não foi removida asserção nem relaxada regra de resolução.

Perfil434c2445f7576a33b9be7f8908e6ae63aacad5e0df3bd4e51a163519a0a052c0, SDK
2685ec7d638cf4ae39137abd5872ab0a64f141ca5f11a86d596273bbab64a6d2.
Artefato da imagem `studio-runtime-image-c6906c9a18df495438451f8e4b5fba19682495e1`:
511005554 bytes; digest ZIP do GitHub(NÃO imageId/SHA do tar)
sha256:8814268d3d733669355de35a5984d57b4f8e605d5a573655b2f7ce9ebb29d909.
Recibos pequenos `namespace-probes-receipts-c6906c9a18df495438451f8e4b5fba19682495e1`
foram baixados no D:/output da frente; imagem grande permanece só no GitHub.

Este é aceite dos componentes e transporte controlado, não das rotas públicas
integradas/hospedadas ou desempenho percebido. Sem deploy, integração das stagings,
migração de critérios ou dados/projetos/progresso/recompensas alterados. Próximo:
identidade semântica dos imports/APIs, nomes de arquivos e demais fluxos do plano.


#### Lote qualificado — imports de valores/funções (10/12)

Conectar `resolveSymbols` a imports sem exigir o alias do modelo. Usar somente a
origem canônica do namespace curado no SDK original de cada input, ou declaração
própria mapeada por papel. Não comparar os valores escalares para inventar aliases.
Projetar todos os candidatos do arquivo em lote e indexar identidades; empate/
origem desconhecida permanecem falha técnica, sem nome nominal de desempate.
Uma cópia importada será observada no storage do learner. Modules/objetos como
valor final e arquivos renomeados ainda precisam da etapa correspondente.

O resultado derivado de imports precisa selar também os SDKs de referência usados
como dependências. Atestar só o SDK do learner seria insuficiente: expansão ou
substituição posterior de um lease de referência deve invalidar o resultado.
Manter contexto/digests/autoridade e limpeza; nenhum gabarito ou esperado no curador.
Testes primeiro no GitHub, depois implementação e qualificação. Sem ativação parcial.


Implementação do lote de imports em d857c006fa, smoke ampliado em9550fcea3d.
Teste positivo foi publicado antes da implementação emf291987423: matriz
48530156085 registrou exatamente1 falha esperada no alias válido,37 controles verdes.
Jobs de tipos ainda em execução desse commit de teste foram cancelados depois de
capturada a falha; não são aceites. Focal48530847224 APROVADO na implementação:
20+41+21+18=100 contratos,2 wrappers workerd/SQLite e tipos Core/Members/runtime e
runtime.test. Inclui API diferente/empate apesar do nome idêntico, alias canônico
exportado, função própria importada, alteração de dependência sem trocar learner.

A implementação indexa módulos por arquivo, símbolos de referência e candidatos
por identidade antes de cruzar objetivos; sem scan quadrático objetivo×binding.
Preflight do SDK de execução antes de curadoria com receita. Resultados de imports
selam dependências de SDK inicial/solução e atestam novamente antes de emitir/usar.
Matriz completa48531299205 e imagem48531304829 APROVADAS na fonte9550fcea3d.
O perfil/SDK não mudaram porque só consumidor Members e smoke de QA foram alterados.
Sem integração/deploy ou alteração de dados, projetos, progresso e recompensas.


Escopo do lote de imports: alias de valor/função explicitamente ligado no módulo,
com arquivo de storage correspondente entre aluno e modelos. Referências podem
importar de módulo próprio cujo nome de declaração foi alterado pelo aluno, ou de
API com origem canônica do SDK. Não cobre módulo/objeto como valor final, arquivos
renomeados, star/nomes implícitos sem binding comprovado ou injeções tardias.
Sondas preparadas são candidatos para execução, nunca aprovação por identidade.

Desempenho ainda gate: indexação evita cruzamento quadrático; reuso continua apenas
pelo pedido de SDK integralmente idêntico. Alvos com ID/revisão distintos conservam
seus leases e podem exigir várias capturas frias. Não atribuir a este novo caminho
a latência do benchmark anterior nem a meta15s. Reuso de curadoria entre alvos
compatíveis precisa de prova própria de configuração/topologia/sombreamento,
contexto de fonte e atestação multi-alvo antes de mudar essa fronteira.


Aceite final dos imports:
- [Matriz48531299205](https://github.com/informach/sistema-zero/actions/runs/48531299205)
  COMPLETA APROVADA em9550fcea3da1eb00ad441ea0ff995e06eb793ac2:1096 funcionais/
  25 grupos,5 PostgreSQL,3 inventário,10 observador/navegador/ciclo, tipos dos5
  pacotes e runtime.test. Sem somar novamente casos internos SQL/CDP.
- [Focal48530847224](https://github.com/informach/sistema-zero/actions/runs/48530847224)
  APROVADO no código d857c006fa:100 contratos em4 grupos,2 wrappers workerd/SQLite,
  tipos. A frente de referências48530847211 também passou contratos/SQL/tipos.
- [Imagem48531304829](https://github.com/informach/sistema-zero/actions/runs/48531304829)
  APROVADA em9550fcea3d:smokes anteriores e2 controles ampliados/10 observações.
  Alias da API `math.sqrt` aceita os argumentos e retorna3; a função importada no
  main conserva a soma5 mesmo depois de o helper receber a subtração. O helper
  incorreto é recusado. Cada cenário confirma compilador/curador/observador parados
  e destruição dos sandboxes. Nenhuma referência privada executada no observador.

Imagem `studio-runtime-image-9550fcea3da1eb00ad441ea0ff995e06eb793ac2`:511035516 bytes,
digest ZIP do GitHub(NÃO imageId ou checksum do tar)
sha256:2208603c42539130755f5efffd106b46f49858570d69b0146a70f830ebec7682.
SDK2685ec7d638cf4ae39137abd5872ab0a64f141ca5f11a86d596273bbab64a6d2 e perfil
434c2445f7576a33b9be7f8908e6ae63aacad5e0df3bd4e51a163519a0a052c0 preservados.
Recibos pequenos em `output/objectives-namespace-probes-20261210/import-receipts`;
nenhum tar/imagem pesado baixado localmente. QA pesada toda no GitHub.

**Próxima sequência:** identidade entre arquivos renomeados e imports de módulos;
APIs implícitas/star e objetos/sprites/injeções tardias com prova própria; fluxos/
conceitos locais JS/Python e composição com o julgamento em todos os destinos.
Consolidar arranques com prova de contexto, medir percurso público/meta15s. Só então
migração completa de critérios com backup/CAS/reconciliação do inventário e das
outras frentes, integração local/remota em staging e qualificação atual para produção.
Não ativar este lote separado nem usar o parser nominal como fallback. Sem mudanças
em dados/cursos/projetos/progresso/recompensas ou implantação nesta execução.


#### Lote qualificado — identidade de arquivos pelo grafo de imports (10/12)

Causa: o resolvedor de papéis ainda usa path físico como papel do arquivo. Preparar
um papel por arquivo carregado, com entrypoint como raiz comprovada pelo snapshot.
Expor no namespace o grafo dos imports efetivamente projetados, antes de aliases
serem sobrescritos; não reconstruir imports por grafia nem importar para descobrir.

Mapear dependências próprias a partir das raízes já correspondentes, com assinatura
alpha de declarações/API canônica para separar vizinhos e unicidade de vizinhos como
candidato de execução quando algoritmos mudam. Aplicar propostas por rodada com
bijeção, orçamento e empate técnico. Não usar mesmo filename como desempate nem
arquivos não alcançados como semente. Initial/solution conservam paths/revisões reais;
a normalização de papéis é privada e nunca reescreve arquivos/snapshots.

Ligar esse mapa à resolução atual de papéis e imports, selando também os SDKs das
referências usadas. Falta/ambiguidade não viram aprovação. Testes primeiro no GitHub,
Core/Members, grafos nativos e imagem com files renomeados. Observar o programa
original com nomes/SHAs reais, sem materializar modelos privados no observador.


Andamento:4 contratos Members novos publicados em200fc49807. Matriz48536765356
registrou4 falhas esperadas(renomeação, storage da cópia, empate pelo filename e
arquivo antigo não importado), com41 contratos anteriores verdes. Implementação
55646f8f43:8 contratos Core novos+4 Members, focal48538390468 APROVADO(112 contratos,
2 wrappers SQL/RPC e tipos). Matriz COMPLETA48538865079 APROVADA em6687ceaf72,
incluindo smoke novo tipado; imagem dessa fonte48538872108 foi cancelada antes do
aceite para fechar revisão dos limites. Não é imagem qualificada.

Dois controles de revisão: SDK512 módulos mais fontes próprias deve manter o teto
1024 já admitido pelo namespace, não512. Teste em2bac8052b8 ficou vermelho no focal
48539237955,28 casos Core verdes e1 falha esperada; conserto cba1661afb centraliza
STUDIO_PYTHON_NAMESPACE_MODULES_MAX e passou os contratos(113). Jobs de tipos ainda
abertos foram cancelados para a rodada seguinte; o focal parcial não é aceite final.
Outro controle registra100 imports star de256 exportações: histórico deve ter100
entradas, sem multiplicar por exportação. A correção mantém o orçamento de trabalho
e os valores projetados, sem baixar limite válido no percurso comum.


Aceite final de arquivos por papel, fonte `8afd19526f8275566686219cb4798c08b6028da9`:

- [Focal48541641144](https://github.com/informach/sistema-zero/actions/runs/48541641144)
  APROVADO:30 Core(namespace/sondas/file roles),45 Members,21 protocolos e18
  isolamento/ingress =114 contratos;2 wrappers workerd/SQLite e tipos Core,
  Members, runtime e runtime.test.
- [Matriz48541697465](https://github.com/informach/sistema-zero/actions/runs/48541697465)
  COMPLETA APROVADA:1110 funcionais em25 grupos,5 PostgreSQL reais,3 inventário,
  10 observador/navegador/ciclo, tipos Core/Studio/Members/Admin/runtime e runtime.test.
  Inventário150 manifestos/1974 objetivos intacto; não equivale a migrar critérios.
- [Nativo48541777130](https://github.com/informach/sistema-zero/actions/runs/48541777130)
  APROVADO: corpus de grafos nativos preservado,53 projetos/109 relatórios/53
  execuções isoladas, contratos novos incluídos. Nenhuma compilação local.
- [Imagem48541702346](https://github.com/informach/sistema-zero/actions/runs/48541702346)
  APROVADA: smokes anteriores preservados e4 controles/20 observações da ponte.
  main/helper e play/calculo, função correta/errada;3 snapshots compilados e SDK
  curado separadamente para cada input. Só learner no observador. Sondas usam os
  paths/nomes/SHAs reais. A cópia importada conserva soma5 mesmo quando o helper
  passa a subtrair; API SDK com alias retorna3, valor7 e cópia0 mantidos. Todos os
  compiladores/curadores/observadores parados, sandboxes destruídos.

Revisão do controle star: a primeira fixture faltava declarar `star-import` e
status `unsupported` conforme o protocolo de fatos. A falha Zod de ba42/57 NÃO é
prova do limite. Corrigida a fixture, o controle de QA em48541697465 substituiu
apenas no runner o namespace por `ba42b193d3e21b2a7e4dba9a6ad5c510708b6d40` e
exigiu falha em recordImport/ProjectStructureAnalysisLimitError, sem ZodError.
Restaurou os bytes atuais em finally, conferiu a restauração e exigiu sucesso no
mesmo teste. Depois passaram perfil e toda a matriz. O snapshot antigo não está
na implementação final, não foi implantado e não é caminho alternativo do motor.

Perfil gerado no GitHub e conferido: `d3975575fd285773250f6e3627eecbe04fd4ce85e9d9fe6dbacf0bcd3ce55cee`.
SDK original preservado: `2685ec7d638cf4ae39137abd5872ab0a64f141ca5f11a86d596273bbab64a6d2`.
Artefato `studio-runtime-image-8afd19526f8275566686219cb4798c08b6028da9`:
511005487 bytes; digest ZIP GitHub(NÃO imageId ou checksum do tar)
`sha256:5824863cc6325e5dcf8530dceb683cb9844d0e310e86fcd9f6da1f244f088e01`.
Somente4 recibos pequenos baixados em `output/objectives-file-roles-20261210/receipts`.
Nenhum tar pesado local, testes/build/contêineres/compilação somente no GitHub.

**Escopo e próximo passo:** o mapeamento é conservador e exige correspondência
comprovada de arquivos. Ainda faltam aliases de módulos e relações implícitas de
pacotes no grafo geral de papéis, APIs implícitas/star sem binding, objetos/sprites/
injeções tardias e fluxo/conceitos locais JS/Python. Depois composição do julgamento
em todos os destinos, consolidação de arranques com prova de contexto, latência
pública/meta15s, migração com backup/CAS/reconciliação e qualificação integrada das
stagings antes da produção. Não prometer reorganização arbitrária de funções entre
arquivos ou equivalência universal de algoritmos. Sem integração/deploy e sem escrita
em dados/cursos/projetos/progresso/recompensas. Root/filename não vira aprovação.


#### Lote qualificado — origens dos imports e inicialização de pacotes (10/12)

Conectar as assinaturas de imports aos registros verificados do namespace por
arquivo/binding/ocorrência. O nome escrito do módulo deixa de ser identidade;
valores SDK usam origem canônica e arquivos próprios usam o papel já comprovado.
Assinatura sem prova fica desconhecida, sem fallback nominal. Conservar a ordem
quando o mesmo binding é importado várias vezes, impedir recursão entre resoluções
e amarrar dependências aos recibos atuais.

Incluir as dependências implícitas de pacotes que o loader já alcançou: um módulo
filho depende da inicialização dos seus pacotes pais. Usar apenas pais reais do
namespace, nunca inferir arquivo por basename. Testes antes da implementação:
inicializadores iguais em pacotes renomeados e funções de mesma forma distinguidas
pelos imports, com ordem/nome diferentes no learner. Execução continua a decidir
correção; nenhuma fonte/projeto/modelo é reescrito.


Andamento do lote: contratos publicados antes emc6bd14d188. O Core registrou1 falha
esperada de inicializador com30 casos anteriores verdes; Members registrou1 falha
esperada de funções ligadas aos módulos,45 casos anteriores verdes. Implementação
1612cd7b62 e anotação de tipo/smoke9fd771fc4f: focal48547704612 APROVADO,38+46+21+18
=123 contratos,2 wrappers workerd/SQLite e tipos Core/Members/runtime/runtime.test.

A remoção da assinatura nominal também exigiu atualizar o harness nativo de papéis:
ele antes inferia origem pela grafia sem receber namespace. Não restaurado esse
comportamento: em7b15b6a6c1 os casos de SDK do harness recebem metadata explícita
CONTROLADA. O corpus mantém o gate de pelo menos26 casos e4 veredictos reais; o ensaio
nativo48548239980 passou. SDK REAL continua qualificado separadamente na imagem.

Matriz48549141380 APROVADA em41a78d5675:1119 funcionais/25 grupos,5 PostgreSQL reais,
3 inventário,10 observador/navegador/ciclo e tipos dos5 pacotes+runtime.test. Imagem
48548244799 foi cancelada antes do aceite para incluir pacotes na prova real.
Imagem48549147993 APROVADA em41a78d5675,4 cenários/28 observações: pacotes reais
left/right e novo_a/novo_b, inicializadores vazios relacionados pelos filhos e
wrappers primeira/segunda aprovados nos4 controles. Função do helper errada recusada
nos2 controles negativos; positiva aprovada nos2 demais. API SDK/cópia de função
aprovadas; fonte/modelos só compilados, apenas learner no observador. Recibos dos
4 cenários confirmam compilador, curador SDK e observador encerrados.
Perfil `8c422b15021c758d8adf54d162faad2d52e4ed1d2637bfc5c0fd6f7eade454ba` gerado
no GitHub em48547319610, importado por whitelist; SDK2685ec7d… preservado.
Sem implantação, integração ou alterações em dados/código/progresso dos alunos.


Artefato remoto `studio-runtime-image-41a78d5675a67216125371391508be342c74bf86`,
511006625 bytes. Digest do ZIP do artefato GitHub, NÃO ID Docker ou checksum do tar:
`sha256:6d5059f46e12974027ab68ff87503d120e41bdd867fd2c044e613c76b44528a8`.
Somente4 recibos pequenos baixados em
`output/objectives-import-identities-20261210/receipts`. Sem imagem pesada local;
testes/tipos/banco/geração/compilação/contêineres somente no GitHub.

O lote não mede a latência pública. Assinaturas com imports podem exigir curadoria
SDK de cada referência; o reuso exato anterior não prova ganho neste cenário.
Próximos gates: acessos/propriedades e aliases gerais (o shape ainda contém grafia
de atributos), APIs implícitas/star e objetos/injeções tardias; fluxo/conceitos
locais JS/Python; composição do julgamento e leitores de todos os destinos;
consolidação de arranques e meta pública de15s; migração com backup/CAS e confronto
do catálogo vivo; integração das outras frentes nas stagings e qualificação final.
Nenhuma edição de fonte de aluno, progresso, acesso ou recompensa neste lote.


#### Lote qualificado — caminhos de propriedades em módulos próprios (10/12)

Próximo recorte: resolver caminhos privados como ferramenta.somar para
caixa.juntar a partir das instâncias e bindings já comprovados, não da grafia.
O namespace expõe cópias limitadas dos slots já projetados; não importa nem
executa nada para descobrir membros. Cada segmento intermediário precisa ser
um módulo próprio alcançado, único no papel e na instância. O último segmento
usa o binding de storage do arquivo correspondente, inclusive se o valor foi
alterado: o observador deve ler esse storage e recusar o resultado errado.

Empates entre aliases, módulos SDK/namespace como intermediários, objetos e
sprites sem prova própria continuam indisponibilidade técnica. Dois modelos
que propõem caminhos diferentes não são resolvidos por nome ou ordem.
Caches por módulo/caminho e orçamento global evitam objetivo×todos os slots.
Contrato puro primeiro, prova nativa no SDK original em seguida; integração
Members e normalização de atributos dentro dos corpos são gates separados. A preparação
privada no Members foi implementada adiante neste lote; o julgamento continua pendente.


Prova negativa publicada emdce270c0b5: focal48553308693 registrou as2 falhas
esperadas de caminhos renomeados/storage final desconhecido,42 casos verdes.
Implementação d40697446d: contratos passaram, mas os tipos detectaram perda de
narrowing na variável de módulo do laço. Corrigida em9758ac39cc com invariantes
de tipo explícitas, sem casts nem alteração do algoritmo. Novos controles em
6914d2012c cobrem modelos conflitantes, caminho ausente no modelo inicial e duas
instâncias do mesmo arquivo; a prova nativa foi ampliada para32 observações.
Imagem/matriz6914 canceladas antes do aceite para qualificar a fonte com a
correção de tipos. Sem implantação ou alteração de fontes/progresso dos alunos.


Integração privada no Members em9451c7706e: `resolveMemberPaths` prepara as
sondas e sela os caminhos e as dependências dos SDKs de modelos no resultado.
A edição inicial do contrato67c740497e tinha erro de sintaxe, corrigido em
83d4630b75 antes do ensaio negativo; esse erro NÃO conta como regressão comprovada.
Focal48555796091 na fonte83d4630b75: Core48 verdes, Members47 verdes/1 falha
esperada no percurso novo; o controle de ambiguidade já recusava. A candidata
9451c7706e qualifica também entrada mutada durante await, alias renomeado,
sonda com2 donos, comprovante adulterado e dependências dos2 modelos.

Core/matriz anterior b93d65665f APROVADA em48555228027 com1129 funcionais;
não substitui a matriz de9451c7706e após integrar a preparação privada.
A imagem48555234043 prova o mesmo Core da candidata9451 (Members não altera o
SDK/driver da imagem). Perfil final gerado no GitHub48554948018, fingerprint
`f07cfc2623f4b5f4f4b33c44a372445739970fbb38bd37974a539df1111c718c`.
SDK2685ec7d… preservado; nenhum código/SDK gerado ou teste pesado na máquina local.


Contratos da candidata9451c7706e em48556435810:135 verdes (48 Core +48 Members
+21 protocolo +18 isolamento), sem falhas. A estrutura da matriz48556433755
registrou1131 funcionais/25 grupos, sem falhas;5 PostgreSQL reais,3 inventário
e10 observador/navegador/ciclo aprovados. A imagem48555234043 foi APROVADA;
o Members detectou que a anotação nova de retorno ampliava sondas de projeto
para a união de sondas antigas. Emdd2eb1ee93 o retorno passou a derivar do tipo
real de prepareStudioPythonNamespaceProbes; nenhum cast ou enfraquecimento dos
testes. Focal48557875591 e matriz48557874817 APROVADAS nessa fonte, incluindo
os tipos finais; o lote de preparação privada está qualificado. O corpus nativo48554949329
passou na fonte9758ac39cc, com o mesmo Core e sem depender do novo método Members.

Continua pendente: normalizar atributos dentro dos corpos (o shape ainda contém
a grafia), SDK implícito/star, objetos/sprites/injeções tardias, fluxo/conceitos
locais JS/Python, composição do julgamento e consumidores de todos os destinos,
consolidação de arranques/meta15s, migração com backup/CAS/reconciliação e integração
/qualificação das stagings. A preparação privada não aprova objetivos nem altera
fontes, progresso, direitos de acesso ou recompensas. Nenhum deploy neste lote.


Imagem48555234043 APROVADA na fonte b93d65665f08f4faab8dc31a1e4ded451bbbe9a4:
4 cenários/32 observações. Os recibos confirmam caixa.moeda/juntar e o caminho
conjunto.worker.work ou conjunto.motor.work, com3 donos reais. Pacotes, módulos
filhos, entrypoint e helper renomeados; função substituída recusada nos2 negativos
e aceita nos2 positivos. Wrappers, SDK API, cópia importada e membro empacotado
aprovados nos4 cenários. Compilador, curador SDK e observador encerrados; só
learner executado, fontes dos modelos só compiladas.

Artefato remoto `studio-runtime-image-b93d65665f08f4faab8dc31a1e4ded451bbbe9a4`,
511024572 bytes; digest do ZIP GitHub (NÃO imageId ou SHA do tar):
`sha256:2339319380d474b38f3549744e519de01173ca9e92c2f66ea19ad32afcadb9fc`.
Só4 recibos pequenos em `output/objectives-member-paths-20261210/receipts`.
Sem imagem pesada local, mudança de SDK/distribuição ativa ou dados de alunos.


**Aceite final deste lote:** fonte `dd2eb1ee933b3ec09af7a43196c8059273a112a0`.
Focal [48557875591](https://github.com/informach/sistema-zero/actions/runs/48557875591)
APROVADO:135 contratos(48+48+21+18),2 wrappers workerd/SQLite e tipos
Core/Members/runtime/runtime.test. Matriz completa
[48557874817](https://github.com/informach/sistema-zero/actions/runs/48557874817)
APROVADA:1131 funcionais/25 grupos,5 PostgreSQL reais,3 inventário,10 provas
observador/navegador/ciclo e os5 pacotes tipados, incluindo runtime.test.
Inventário150 manifestos/1974 objetivos intacto; sem migração de critérios.

A imagem [48555234043](https://github.com/informach/sistema-zero/actions/runs/48555234043)
qualifica o mesmo Core/SDK/driver; só Members e documentação mudaram depois.
Os contratos Members têm transporte controlado e a prova de32 observações do
Core/SDK é nativa. Isso não substitui o aceite público do serviço integrado.
Plano, QA e contratos locais atualizados; nenhum deploy parcial do motor.
Próximo recorte: evidência nativa para normalizar atributos dentro das assinaturas
sem substituir grafia em hashes; depois objetos/SDK implícito e fluxos restantes.


#### Lote qualificado — atributos em assinaturas nativas Python (10/12)

Separar do hash os acessos a atributos com raiz vinculada pelo compilador.
Tabela nativa versionada de acessos/escopos/raízes/modos, tokens por identidade
local e limites compartilhados; não substituir strings dentro dos hashes.
O leitor confere referências e escopos antes de usar o grafo. O resolvedor
normaliza apenas a origem comprovada pelo namespace/SDK e pelos papéis; acessos
locais/objetos sem prova ficam sem assinatura, sem fallback nominal ou aprovação.

O compilador precisa anunciar o novo contrato e entregar a tabela em todos os
relatórios usados pelo consumidor. A seleção do compilador é independente do
SDK original do projeto: fontes, runtime, revisões e progresso dos alunos não
são migrados. Testar nomes de membros distintos em duas funções equivalentes,
raízes sombreadas, operações read/write/update/delete e controles errados.
Qualificar no CPython nativo, leitor destacado, serviço privado e imagem real;
testes/compilação/geração somente no GitHub. Sem implantação parcial.


Implementação do lote emce91df95e4, controles SDK em38698dad4d e contratos
gerados no GitHub48562352964/importados emd6e7b26ba3. Perfil:
`886467ce575c182f426c00297672420d6646eae3dfca5722c4f56614498bf718`.
Primeiros testes de leitor precisaram deixar o matcher independente do tipo
antigo; as falhas de tipos6c/771 não contam como prova do extrator. A fonte178d
em48561155223 mostrou16 casos nativos anteriores verdes e2 controles novos
falhando por ausência da tabela. O leitor em48560468967 mostrou66 verdes/1
falha no contrato novo. Após implementar, corpus48562859405 APROVADO, incluindo
a função localizada por membro renomeado em outro arquivo, sem executar modelo.

Focal48562859495 APROVADO:144 contratos(55 Core+50 Members+21 protocolo+18
isolamento),2 wrappers workerd/SQLite e tipos Core/Members/runtime/runtime.test.
Matriz48563040952 APROVADA emd6e7b26ba3:1142 funcionais/25 grupos,5 PostgreSQL,
3 inventário,10 observador/navegador/ciclo e tipos dos5 pacotes+runtime.test.
Inventário 150/1974 intacto, sem migração. A assinatura não se apoia em número
de access, grafia ou igualdade de valor; cache é por arquivo/acesso no lease.

Imagem48563048718 cancelada antes do aceite para acrescentar a prova do SDK
anterior na mesma rodada. Imagem48563301560 APROVADA nos dois jobs, image e original-sdk. O job
original-sdk dessa rodada APROVADO:6 recibos,5 ambientes(stdlib/turtle/pgzero/
raylib2d/3d) e topologia, mantendo o SDK2685ec7d… exato. Seu tar ficou apenas
no runner; recibos pequenos em output/objectives-bound-members-20261210/original-sdk.
O SDK candidato foi qualificado abaixo; o motor completo continua sem integração/implantação.


**Aceite final:** código `d6e7b26ba38238686fa99f22cba188d8efcdaeaf`, focal
[48562859495](https://github.com/informach/sistema-zero/actions/runs/48562859495)
APROVADO (mesmo código produtivo, fonte38698); matriz
[48563040952](https://github.com/informach/sistema-zero/actions/runs/48563040952)
APROVADA com1142 funcionais/25 grupos, banco, observador e todos os tipos.
Imagem [48563301560](https://github.com/informach/sistema-zero/actions/runs/48563301560)
APROVADA:4 cenários/36 observações. Os recibos confirmam work→fazer no módulo
filho renomeado, o wrapper SDK e os caminhos/storage corretos. Nos2 negativos,
a soma, o wrapper da primeira função e o membro direto do pacote são recusados;
nos2 positivos são aceitos. O segundo wrapper, SDK API, wrapper de math.sqrt
e cópia importada permanecem corretos nos4 controles. Todos os compiladores,
curadores e observadores encerrados, modelos apenas compilados.

SDK candidato qualificado (não publicado):
`4e308c9fb1e3c658185368149f5e757e8cef4091a9b5f32bc0d718e2fd0d15d1`.
SDK anterior preservado e recurado no original-sdk:
`2685ec7d638cf4ae39137abd5872ab0a64f141ca5f11a86d596273bbab64a6d2`.
Não atualizar automaticamente o pin dos projetos nem tratar a capacidade do
compilador como capacidade/permissão do runtime original.

Artefato remoto `studio-runtime-image-d6e7b26ba38238686fa99f22cba188d8efcdaeaf`,
511036349 bytes; digest do ZIP GitHub (NÃO imageId ou checksum do tar):
`sha256:89175aa9f94517490f7f1cc2fc3942200887ff0e0dc3280bc88b41930ccfce48`.
Só recibos pequenos baixados no D:, sem tar/compilação/contêiner pesado local.

Não é benchmark novo. Permanecem: objetos/raízes locais e sprites, SDK implícito/
star/injeções tardias, fluxo/conceitos JS/Python, composição do julgamento e
leitores de todos os destinos, consolidação de arranques/meta pública15s, migração
backup/CAS e confronto do catálogo vivo, integração/qualificação das stagings.
Sem alteração de fonte/progresso/acesso/recompensa e sem deploy parcial do motor.


#### Lote qualificado — identidade de sprites em storage próprio (10/12)

Primeiro recorte de objetos: observar identidade de sprite pelo SDK no storage
real de módulo próprio, incluindo cópia importada, sem percorrer propriedades
de um objeto nem trocar storage por origem. A sonda nova conserva arquivo/hash
e instância de cada módulo, recusa erro de identidade como falha técnica e exige
capacidade no SDK original. O reconhecimento de tipo não é prova de presença/
movimento visual nem aprovação; a ligação ao frame autoritativo vem depois.

Reusar o reconhecedor de tipos do SDK e comprovar no executor real, com nomes/
arquivos renomeados e troca do objeto por algo que só se parece com sprite.
Manter SDKs anteriores imutáveis: sem capacidade, indisponibilidade explícita,
sem leitura nominal alternativa. Objetos arbitrários, sprites locais/fluxos e
compatibilidade completa dos destinos seguem gates de integração. Testes e
compilação somente no GitHub, sem alteração de projetos/progresso ou deploy.


Contrato/negativo: ae2b12b409 introduziu as fixtures; após deixar o matcher
independente dos tipos antigos em 1497b670c6, o nativo 48569029966 confirmou
28 casos anteriores verdes e 2 novos recusados pelo DTO não suportado. As
falhas de tipos da primeira fixture não contam como prova do observador.
Implementação e36f0fa3ce passou os 31 testes de módulos (incluindo retenção,
cota e colisão), mas uma edição abrangente da fixture havia trocado uma
asserção antiga de função por sprite. Restaurada em 34a40898e9; o corpus
48570771462 passou inteiro, sem alterar essa cobertura anterior.

Perfil gerado remotamente em 48570090814/importado em 836a1bfb08:
`90fdf354b5e179cb75efc6a0ad6e645199fc8a7c6fb9f36a58da7a4ed961cee6`.
Focal 48570094783 APROVADO: 146 contratos (56+51+21+18), 2 wrappers workerd/SQLite
e tipos Core/Members/runtime/runtime.test. Estrutura 48570965746: 1145 funcionais/
25 grupos, banco/inventário/observador e tipos finais APROVADOS.
A imagem 48570971550 falhou antes de executar os sprites: a fixture passou só
math para a curadoria, embora o cenário novo importe turtle. A recusa por SDK
não comprovado foi correta. O pedido explícito da fixture agora inclui math e
turtle em dc30549f5c; imagem 48573781196 APROVADA com 44 observações/4 cenários.
O job original-sdk 149238596665 da rodada anterior passou com o SDK 4e308c9f…
preservado. Os 6 recibos locais pequenos confirmam stdlib, Turtle, Pygame Zero,
Raylib2D/3D e topologia. O rerun não repete essa curadoria inalterada; isso não
comprova sondas novas em um SDK antigo sem a capacidade.

**Aceite final deste lote:** imagem
[48573781196](https://github.com/informach/sistema-zero/actions/runs/48573781196)
APROVADA na fonte `dc30549f5c4f2b207311ca613bf629e8c4586eb6`. Comparada à matriz
836a1bfb08, só muda a lista explícita de imports da fixture; o motor e os
contratos gerados são os mesmos já qualificados. Os quatro recibos foram
inspecionados: 11 observações cada, 44 no total. Nos dois positivos, sprite
atual e cópia importada têm o mesmo handle. Nos dois negativos, o dicionário
no storage original não é reconhecido e a cópia real continua reconhecida.
Os controles anteriores de funções/membros/SDK mantêm os mesmos resultados.
Modelos só compilados; compiladores, curadores e observadores encerrados.

SDK candidato qualificado, ainda sem publicação:
`077bcbfc75b0162fb6e4e30874953fa28c478328fa5055c5e0b52c43399ebd7a`.
SDK anterior preservado e recurado:
`4e308c9fb1e3c658185368149f5e757e8cef4091a9b5f32bc0d718e2fd0d15d1`.
A curadoria candidata também passou nos cinco ambientes e na topologia, com
seis recibos. Isso é distinto do aceite de sprites: o ensaio real do handle
neste lote é Turtle; a curadoria Actor não comprova sua renderização/sonda.

Artefato remoto `studio-runtime-image-dc30549f5c4f2b207311ca613bf629e8c4586eb6`,
511013800 bytes; digest do ZIP GitHub, não imageId nem SHA do tar:
`sha256:7be5ac456e79e0acf1341e88fec93f44f7c55b4a3aa1d33e9e679c922b7df5e4`.
Somente recibos pequenos em `output/objectives-sprite-handles-20261210`;
imagem, compilação e contêineres ficaram no GitHub. Biome leve nos dez arquivos
de código aprovado, sem ajustes. Não há benchmark novo nem ganho geral de
latência comprovado neste lote.

Limites deste recorte: a sonda emite handle reconhecido pelo adaptador, não prova
formal de classe ou estado visual. Ligar ao frame e ampliar a qualificação para
Actor/pygame antes de oferecer o avaliador. Objetos genéricos, propriedades de
instância/locais, SDK implícito/star e fluxo/conceitos continuam pendentes; também
consumidores/julgamento, desempenho, migração e qualificação das stagings.
Nenhum dado/pin de aluno, catálogo ativo ou deploy alterado.


**Gate técnico do renderer — passos 1–3 comprovados no aceite abaixo; passo 4 pendente:**

1. Em `frame.ts`, obter a pose de projectSprite pelo mesmo renderer aplicado que
   atende sprite; não ler x/y do objeto Python. Ausente, escondido, não desenhado
   ou renderer encerrado deve produzir pose nula, preservando o endereço da sonda.
2. Em `session.ts`, admitir essa pose somente para as duas sondas de sprite e
   manter geração/canal/ordem e verificação completa do endereço/instâncias.
   Sonda escalar, de função ou endereço trocado nunca admite pose visual.
3. Qualificar no executor real o sprite desenhado e a cópia importada, inclusive
   após substituir o storage original por um dicionário. Conferir os controles
   de sprite real sem desenho e de remoção/ocultação, sem aprovação por tipo.
4. Antes de ampliar a família gráfica, qualificar Actor e pygame em provas
   próprias. O estado visual só poderá entrar no julgamento após a ligação
   privada dos critérios, cenários/comportamento e contexto de execução.

Essas etapas não autorizam duas implementações finais do avaliador nem uma
implantação parcial. A compatibilidade dos SDKs imutáveis permanece separada
até a migração completa e explicitamente qualificada.


#### Lote qualificado — ligação do sprite ao frame aplicado (10/12)

Avançar o gate acima: frame e sessão carregam somente a pose aplicada pelo
renderer; ausência gráfica é nula, distinguível de falta do novo contrato.
Capacidade própria no SDK original protege distribuições imutáveis anteriores.
Contratos focais devem recusar pose escalar, sprite ausente com pose, resposta
nova sem campo gráfico e endereço trocado. O aceite real cobre Turtle visível,
oculto, removido e não apresentado; não aprova por identidade ou coordenadas
lidas do Python. Sem implantação nem alterações em projetos/progresso.


Negativo na fonte 5ce2eaaea8: job 149264386017/48578211331 confirmou 18 testes de
sessão/renderer anteriores verdes e o caso novo recusado na sessão. O job de
estrutura 149264375089/48578209157 confirmou os cinco contratos anteriores e
os dois novos falhando por ausência das guardas. São falhas funcionais, não
falhas de tipos. A correção acrescenta python-project-sprite-frame-v1 no SDK
original, pose explícita (aplicada ou nula), admissão antes do envio e preserva
as respostas antigas de sprite. O smoke passa a 21 observações por cenário,
84 no total, incluindo cinco transições reais de Turtle e os nove controles
anteriores. Naquele checkpoint, os gates remotos positivos e o perfil novo
ainda estavam pendentes; os resultados finais estão registrados abaixo.


Perfil gerado no GitHub em 48579335504/importado em 1df2edd6cd:
`518ca4a1c7b0f76c085150626abd9fe249ed432460c9dfdf3870ff469b0bfd01`.
Focal e ciclo nativo passaram nos contratos. A fixture escalar exigiu somente
um discriminante literal para o matcher tipado; corrigido em d8e50780bc.
O código produtivo e os contratos gerados não mudaram. Focal 48580158710
APROVADA com 166 contratos (20+56+51+21+18), dois wrappers workerd/SQLite e tipos.
Matriz 48580150943 APROVADA com 1167 funcionais/26 grupos, PostgreSQL,
inventário, observador e todos os tipos. Corpus nativo
48580153972 APROVADO. Imagem 48579891568 APROVADA na fonte 1df2edd6cd;
seu original-sdk já passou, preservando o SDK 077bcbfc… sem mudar seus bytes.
A rodada antiga sem perfil novo e a falha de tipos da fixture não contam
como aceite final. Não há benchmark novo nem alteração de pin/dados/deploy.


Revisão adicional da admissão: o contrato negativo e3ff28bfbb, no job 149276482851
(48581348555), passou os 51 casos Members anteriores e falhou no novo controle:
resolveMemberPaths já havia feito uma captura quando devia recusar o SDK sem
capacidade visual. resolveSymbols já recusava antes. Em 6e2b5f4a8e, a guarda
comum probeDeployment é usada pelas três entradas antes da curadoria.
A rodada negativa foi cancelada após preservar essa falha funcional; não é
aceite positivo. Focal 48582050264 e matriz 48582048312 APROVADAS na fonte final.
Essa correção fica no Members: não muda o perfil nem a imagem em qualificação.
Sem captura extra para benchmark ou promessa nova de latência pública.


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


**Aceite final do lote:** fonte
`6e2b5f4a8e17ce228d7243be5f1bdada540b5719`. Focal
[48582050264](https://github.com/informach/sistema-zero/actions/runs/48582050264)
APROVADA: 167 contratos (20 frame/sessão/renderer +56 Core +52 Members +21 protocolo
+18 isolamento), dois wrappers workerd/SQLite e tipos Core/Members/runtime/runtime.test.
Matriz [48582048312](https://github.com/informach/sistema-zero/actions/runs/48582048312)
APROVADA: 1168 funcionais em 26 grupos, PostgreSQL, inventário, observador/navegador/
ciclo e tipos dos cinco pacotes e dos testes do runtime. O inventário continua
150 manifestos/1974 objetivos, sem migração. O novo controle confirma zero
capturas de SDK nas duas entradas recusadas e limpeza do lease de fonte.
Biome leve dos 13 arquivos de código aprovado, sem ajustes; trabalho pesado só
no GitHub. Sem novo benchmark, dado/progresso de aluno, integração ou deploy.

**Gate seguinte, executado abaixo:** qualificar separadamente Actor/Pygame Zero
e os grupos pygame na mesma fronteira de identidade/frame.
Continuam os gates de objetos/locais e fluxo/conceitos JS/Python, julgamento e
leitores de todos os destinos, desempenho público, migração dos critérios e
qualificação da fonte final integrada. O motor permanece na branch isolada.


#### Lote qualificado — Actor e pygame, desenho comprovado (10/12)

Qualificar Actor/Pygame Zero e pygame na fronteira de namespace/instância/frame.
A revisão encontrou pygame deduzindo pose de rect e participação em grupos,
sem provar desenho. O controle novo exige ausência de pose para sprite criado
mas não desenhado. Corrigir pela evidência produzida pelas chamadas nativas de
Group.draw e seus retornos de blit; não executar getters extras de Sprite.rect,
reescrever fonte do aluno ou inferir desenho pela aparência de coordenadas.

A capacidade específica do SDK pygame deve distinguir o novo contrato dos
artefatos anteriores imutáveis. Os caminhos suportados precisam de prova real
com nomes/arquivos diferentes, cópia importada, substituição indevida, mudança
sem apresentação, ocultação e remoção. Desenho direto por Surface.blit, grupos
customizados e LayeredDirty não ganham uma promessa de identidade por este
recorte: só anunciar o que tiver evidência. O motor continua sem integração ou
deploy; nenhuma mudança de pin, fonte, progresso, acesso ou recompensa de aluno.
Testes nativos, compilação, imagem e geração de contratos apenas no GitHub.


Controle funcional: 880137ef77/48587157197, job149296753891, reproduziu o sprite
em grupo nunca desenhado aparecendo na lista de poses. O SDK nativo real2.5.7
foi instalado e o teste falhou na asserção esperada. A primeira tentativa de
workflow0bbd606937/48586930869 teve YAML inválido na opção de pip e não comprova
comportamento; corrigida antes da prova. No Core, job149295945988/48586935462
passou56 contratos anteriores e falhou no novo controle de SDK sem evidência.

Implementação usa os Rects devolvidos pelos blits dos métodos nativos de grupos,
conserva o retorno original e retém objetos até substituir o frame apresentado.
Não lê Sprite.rect novamente, não associa por imagem/nome/posição parecida e
não publica uma pose única se o mesmo objeto foi desenhado em posições distintas.
Group/GroupSingle, RenderUpdates e LayeredUpdates são os alvos desta curadoria;
LayeredDirty e desenho direto permanecem sem promessa de associação de identidade.
Capacidade python-pygame-group-draw-evidence-v1 no SDK original distingue a nova
ponte. Core, Members e sessão verificam a mesma guarda de família gráfica.
Provas positivas desktop/SDK hermético e tipos ainda pendentes.


Prova positiva desktop e corpus48588486190 APROVADOS em9ee0be3282; o job
pygame-bridge149301491154 confirmou os retornos/draws e as cercas de retenção.
Focal48588486175 APROVADA:168 contratos (20+57+52+21+18), dois wrappers SQLite e
tipos. Contratos gerados remotamente em48588484552/importados em8cacda863e:
`12e995c172ffaf6f51daa6a76c6bb91395e231667cf86911380220ec6875f266`.
Matriz48589661173 e imagem48589669283 em qualificação. A prova no navegador
cresceu para12 cenários/252 observações (três famílias, quatro variantes), com
modelos só compilados. Actor usa o loop real e apresentação explícita nas fases;
nenhuma simulação de término. Ainda não é aceite final nem benchmark de latência.


Revisão de não interferência: cd821fed2c/48592419142, job149315695068, reproduziu
uma chamada extra a sprites() customizado pela observação. O controle falhou
na contagem exata de chamadas; esse resultado não é erro do aluno. Restringir
instrumentação aos tipos SDK conhecidos, sem override de instância, e preservar
metadados/assinatura do método por wraps. Grupos customizados continuam rodando
normalmente, sem inferência de identidade. Nova prova nativa/perfil em seguida.

A fixture PNG do Actor usava por engano o hash de texto: bdc0d5551f corrige para
hash binário. A imagem48589669283 foi cancelada sem aceite (o original-sdk já
havia passado). A rodada48591622964 também foi cancelada antes do aceite para
incluir a cerca de não interferência acima. Nenhuma delas qualifica o produtor
final. O teste de tipos de8cac apontou a fixture, não a lógica do produto.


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


#### Lote qualificado — assinaturas de acessos por raízes locais (10/12)

Escopo deste lote: reconhecer o papel de funções com parâmetros/variáveis locais
renomeados e caminhos de atributo literais coerentes. A assinatura nativa já
emite o vínculo léxico da raiz e o modo read/write/update/delete; o resolvedor
atual descarta esses acessos por exigir uma identidade de módulo. O conserto
será no resolvedor compartilhado: usar a mesma identidade alfa local empregada
pelos tokens binding, conservando caminho e modo. Acessos com raiz de módulo
continuam exigindo o namespace/SDK curado, sem emprestar sua identidade a locais.

Não inferir identidade runtime, renomeação de propriedades, equivalência de
algoritmos ou conceito aprovado a partir dessa assinatura. Oito novos casos
nativos cobrem parâmetros, métodos, dois parâmetros, sombra de closure, modos,
propriedade incompatível, uso incoerente e ambiguidade com nome original.
Primeiro executar o negativo no GitHub, depois a correção e corpus/matriz.
O motor continua isolado; sem alterações de catálogo, dados ou implantação.


Negativo comprovado na fonte `86543d3d46741a05ef87e0f37e1c900bf2df88e2`:
[48600296362](https://github.com/informach/sistema-zero/actions/runs/48600296362),
job native149344292692. O compilador nativo produziu as evidências, o corpus de
namespace existente passou e o resolvedor lançou ProjectSymbolResolutionError
na ampliação de raízes locais. A implementação `b8afc636d7` indexa os acessos
nativos e usa a mesma numeração alfa dos bindings locais, preservando path/mode.
O harness agora também exige zero callbacks de identidade de módulo nesses
casos, registra o identificador de cada caso e exige35 cenários nativos.

Qualificação da alteração ainda pendente. O novo fingerprint do host precisa
ser gerado remotamente e importado antes da matriz/imagem finais. As primeiras duas tentativas
de dispatch do gerador retornaram HTTP500 do GitHub, sem criar execução; não
substituir a geração por um hash local. A suíte nativa da correção está em48600681375.


**Aceite nativo deste incremento:** corpus
[48600681375](https://github.com/informach/sistema-zero/actions/runs/48600681375)
APROVADO na fonte `b8afc636d7928e1c3519b6d8707bff7e1e32ee2d`.
35 casos de resolução, 17 execuções nativas reais e quatro veredictos canônicos;
os oito casos novos passaram. O harness exige zero consultas de identidade de
módulo para locais. Tipos Core e do harness de namespace, banco de testes do
compilador e demais contratos nativos passaram na mesma rodada. Sem benchmark novo.

O gate de perfil da rodada48600681355 recusou corretamente o fingerprint anterior;
essa rodada não qualifica a nova matriz. A geração remota passou a observar também
as fontes de produção diretamente lidas por validation-profile.ts, excluindo testes.
Mudança de CI em `2506f2d27e`; geração automática48601077069 aguardando executor.
Nenhum teste foi dispensado e nenhum hash foi produzido na máquina local.

Limite mantido: a assinatura de acesso local só identifica o papel estrutural da
função. Objetos locais observáveis, aliases gerais, campos privados renomeados,
SDK implícito, fluxo/conceitos e julgamento integrado continuam pendentes. O
próximo gate imediato é importar o perfil e qualificar matriz/imagem da fonte
nova. As chamadas manuais de Actions estão retornando500/erro de resposta vazia;
registrar resultado final quando o serviço permitir novas rodadas.


Perfil gerado e conferido nos passos remotos de48601077069, fonte
`2506f2d27e8c85db6daecd00d342957e7d8bd3a1`:
`e7391370a5b9b03e8d7ef1cb2219f4a3e740975c109df6e60b18c3cd1ad2d9e6`.
Baixados apenas os dois artefatos pequenos. Sete contratos runtime e dois de cena
permaneceram byte a byte iguais; somente validation-profile.json mudou e foi
copiado do artefato. Não houve geração local nem alteração da distribuição SDK.


**Checkpoint para continuidade:** fonte com o perfil importado
`210d6497470374246b9526f4f72621c79272dc98`. A matriz automática48601688727 e a
conferência automática do perfil48601688704 estão na fila. Tentativas de disparar
objectives-semantic.yml completo e studio-runtime-image.yml nessa fonte retornaram
HTTP500, sem criar rodadas. Não dispensar tipos/observador nem reutilizar a imagem
91218d59… como aceite desse incremento. Retomar pelos resultados automáticos,
depois disparar matriz completa e imagem, inspecionar recibos e confrontar SDK.
O código produtivo novo não mudou desde b8afc636d7; commits posteriores são CI,
perfil gerado e documentação. Nenhuma integração em staging ou produção realizada.


#### Retomada da qualificação e confronto da base — 10/12

O dispatch voltou a funcionar. Fonte `ccb1a2b222f8224a7d232f696088ccef23094456`:
matriz completa48601946676 e imagem48601946238 iniciadas no GitHub, sem executar
carga pesada local. O SDK original não foi requalificado nesse rerun: a prova
anterior continua separada; comparar a distribuição candidata nos novos recibos.

Consulta somente de metadados, sem integrar código: staging remota
`d233ea009974beda54ff4864413f88fe10d6460e`; merge-base com a branch de objetivos
`a8490ce08d3ef88d74b0393137e98eb101440cd8`. GitHub compara 268 commits próprios
e 1180 commits exclusivos da staging. Esses números incluem história e não
medem quantidade de mudanças funcionais. O inventário150/1974 qualifica a fonte
isolada; não o tratar como inventário atualizado de toda a staging viva.

Antes da integração de saída, atualizar a base da implementação em ambiente
isolado, revisar conflitos/contratos com as outras frentes, repetir inventário e
qualificar a fonte conciliada. Não sobrescrever staging, trocar regras novas
pelas antigas ou usar a qualificação isolada como aceite da futura integração.


**Matriz completa da fonte ccb1a2b222 APROVADA:**
[48601946676](https://github.com/informach/sistema-zero/actions/runs/48601946676).
Nove jobs aprovados: 1169 testes funcionais/26 grupos, cinco casos PostgreSQL,
três testes de inventário e relatório150 manifestos/1974 objetivos sem falhas,
observação nativa/navegador/ciclo e tipos Core, Studio, Members, Admin e runtime,
incluindo runtime.test. Perfil e contratos gerados conferidos. Não somar casos
internos de wrappers novamente à contagem funcional. Imagem48601946238 ainda
executando Python/Three reais; o aceite deste produtor continua pendente.

Após esse aceite, priorizar a conciliação da base e o inventário atualizado antes
de ampliar capacidades. O catálogo vivo determinará os caminhos necessários;
limites explícitos de análise não são autorização para aprovar um caso sem prova.
A composição do julgamento, destinos, migração e desempenho público seguem como
critérios de conclusão do motor completo, sem publicação parcial.


**Pré-revisão da conciliação, sem mudar a candidata:** quatro arquivos da staging
fixada em d233ea0099 foram conferidos por metadados e dois diffs de texto leves.
Não é revisão completa dos1180 commits nem prova de compatibilidade integrada.

- Core project-execution.ts e section-progression.ts ainda têm os mesmos blobs
  da merge-base (146cc68d… e8268f054…), enquanto a branch contém as ampliações
  semânticas. Confirmar novamente no SHA escolhido para a integração.
- Studio projectCheckAuthoring.ts mudou de f32adb0f… para c4983d33…: preservar
  áreas/chapéus `sz_frame_*`, alcance por encaixe e sequência, e a restrição de
  multiplayer-rule. Juntar os testes de autoria das extensões com os contratos
  semânticos, sem retornar à validação anterior que ignora essas áreas.
- Members section-progression.service.ts mudou de2220c463… para39f85b1a…:
  conservar lessonProjectViewerId para o ID de projeto Python salvo pela sessão
  do crachá escolar, com owner.userId como padrão quando não informado. Conservar
  também a recusa de contexto live sem accountId. Conferir o vínculo com leases,
  autorização atual e perfil correto antes de compor o julgamento semântico.

Snapshots pequenos dos blobs consultados em output/objectives-local-roots-20261210;
base e staging obtidas por bytes Git, sem editar fontes da aplicação. Não usar
esses snapshots de revisão como substitutos de merge e testes da fonte conciliada.


**Aceite final deste incremento:** fonte
`ccb1a2b222f8224a7d232f696088ccef23094456`.
Matriz completa [48601946676](https://github.com/informach/sistema-zero/actions/runs/48601946676)
APROVADA, nove jobs, 1169 funcionais/26 grupos, banco, inventário, observador/
navegador/ciclo e tipos dos cinco pacotes+runtime.test. Focal 48600681918 APROVADA
(168 contratos e ciclo/tipos); corpus 48600681375 APROVADO no mesmo código produtivo
b8afc636d7, com 35 cenários, 17 execuções e quatro veredictos canônicos. Commits
posteriores ao fix são CI, perfil gerado e documentação.

Imagem [48601946238](https://github.com/informach/sistema-zero/actions/runs/48601946238)
APROVADA, job 149350703618. Os 12 recibos/252 observações foram conferidos após o
job: quatro variantes por família Turtle/Actor/Pygame Group, todas as combinações
de nomes renomeados e controles errados. Função/primeiro wrapper/membro errado
são recusados; cópia importada real, segundo wrapper e APIs SDK permanecem válidos.
Posição pendente, apresentação, ocultação, retorno e remoção conferidos em cada
caso. Todos os compiladores, curadores e observadores encerrados. Não interpretar
esse aceite como prova de visibilidade de todos os pixels ou de objetos locais
runtime; a ampliação deste lote é estrutural e não uma aprovação pedagógica.

SDK candidato permanece exatamente
`37269654cb36e5cc5d4e09aacaed68d232fbe6cd0e0ecc9edd4e725baa911905`.
Os seis recibos de curadoria têm os mesmos resultados de módulos/páginas/bytes/
valor da candidata anterior, nos cinco ambientes e topologia. O SDK anterior
`d4db58ba3300876c04c8953b4b4b11989e5dacaf06ed828153098d9a86c309ac`
não foi reconstruído nem requalificado neste rerun: sua prova é o job 149305759166
já registrado. A ponte e o protocolo curador não mudaram neste incremento.

Artefatos pequenos conferidos em output/objectives-local-roots-20261210:
- namespace-probes-receipts-ccb1a2b222f8224a7d232f696088ccef23094456,
  8548 bytes, ZIP GitHub sha256:e1ef8bd4a27db76ced02a45a2ba4026ac013fec20f50d4ba91ad6bc9a24166e2;
- sdk-curation-receipts-ccb1a2b222f8224a7d232f696088ccef23094456,
  232641 bytes, ZIP GitHub sha256:65f00361246089622cb1000a5af3460c34c08cf02a32e6c3f128ead4b08af965.

Artefato pesado mantido somente no GitHub:
`studio-runtime-image-ccb1a2b222f8224a7d232f696088ccef23094456`, 511040234 bytes,
ZIP GitHub sha256:f9b15d590f1ddf267ec8e0f7f9e41758826a1d56a5608949a274feda27eef59e.
Esse digest não é imageId nem SHA do tar. Perfil host qualificado:
`e7391370a5b9b03e8d7ef1cb2219f4a3e740975c109df6e60b18c3cd1ad2d9e6`.
Nada pesado foi executado/baixado localmente; leitura de recibos e quatro snapshots
pequenos de revisão apenas. Seus quatro blob IDs foram conferidos localmente.
Sem benchmark novo, alteração de fonte/progresso do aluno, migração, integração
ou implantação. Prosseguir pela base conciliada/inventário vivo e pelos gates
restantes de julgamento, destinos, migração e desempenho público.


#### Em execução — conciliação da base, 10/12

Staging consultada em a395dd944bf2a063a5173c517fce477043789251. Referência
qualificada de implementação preservada em6285473a7415c69ad0cb4c314cf8efe3839a8d53
(produto e imagem na fonte ccb1a2b222). Não reescrever a história ou promover o
motor incompleto. Primeiro simular o merge no GitHub, com SHAs fixados e token
somente de leitura. Git merge-tree não altera índice/working tree nem cria commit.
O job de prévia não publica, aplica resolução, muda branch ou executa código da
staging. Conflito deve produzir relatório e falha explícita, nunca falso aceite.

O relatório inclui todos os caminhos sobrepostos, mensagens Git e snapshots
textuais limitados dos conflitos, com IDs de blob; não depende do limite300 da
API compare. Antes da prévia, seis controles em repositórios Git descartáveis
cobrem merge limpo, conflito de conteúdo, modify/delete, nomes com tab/quebra de
linha, status de conflito sem caminhos e limites de exportação. Tudo no GitHub,
sem merge pesado, teste ou build local. Após conferir o relatório, resolver cada
conflito preservando as regras novas e requalificar a fonte conciliada.


**Conciliação preparada (10/12):** prévias48614739608 e48615924588.
Os seis controles nativos Git passaram nas duas rodadas. A prévia identificou
5815 arquivos alterados na staging,31 caminhos sobrepostos e16 conflitos. Onze
fontes/documentos foram resolvidos preservando ambas as funcionalidades; cinco
arquivos derivados conservam temporariamente os bytes da staging até a geração
canônica no GitHub. Não editar bundles nem inventar fingerprint de validação.

Preservados Multiplayer (hoisting de regras, dono único, revogação e preparação
transacional), áreas das extensões, contexto de crachá escolar e o observador de
módulos/frame dos objetivos. Imports antigos sem uso da Jornada foram retirados,
sem restaurar slugs estáticos ou repositório de níveis antigo. Os testes das duas
frentes foram conservados; o fixture de frame mantém seus argumentos anteriores.

A árvore combinada é montada a partir da staging fixada e do delta Git calculado
no executor remoto; cada novo blob é conferido pelo ID Git. O commit de mesclagem
terá os dois pais e atualizará somente a branch de implementação, com compare-and-
swap do SHA esperado e sem force. Não mudar staging, produção, catálogo ou dados.
Após criar a candidata: regenerar contratos/perfil, conferir tipos e testes das
duas frentes, atualizar inventário e só então considerar esta conciliação aceita.
O aceite anterior ccb1a2b222 não qualifica a fonte conciliada.


**Árvore conciliada criada:** commit50bac8c9d2b07309e3f2abb0b8a17c2b0a7eeb7f,
pais f100bccf07827193ab31faac0cf59e3dde9985a4 e a395dd944bf2a063a5173c517fce477043789251.
Atualização somente da branch de implementação, CAS sem force. Delta Git remoto de
263 caminhos aplicado sobre a árvore inteira da staging;27 blobs novos conferidos
por SHA. Históricos e mudanças não conflitantes preservados. Cópia local isolada
avançada por fast-forward; nenhum cálculo de merge pesado ou teste/build local.

Geração48618425947 APROVADA na fonte50bac8c9…; contratos copiados dos dois artefatos
pequenos, sem geração local. Perfil3e421b3f7ee1262026e0563f24d32ba058dfa069dc78a3e25ff5109cfeceb15f.
A tentativa manual duplicada48618427912 foi cancelada; não é outro aceite.

Corpus48618435235: pygame-bridge passou; a etapa de tipos Core parou porque o
checkout esparso antigo excluía scripts/missao-saber, agora importado pelos testes
novos da staging. Os arquivos existem no commit fixado; não são ausência de código.
O job passa a obter scripts/docs/experiments, como a matriz completa, sem excluir
testes ou abafar tipos. Novo job de reconciliação verifica as regras globais e ida
/volta Multiplayer JS, além do ciclo/portas/dono e revogação do Multiplayer Python.
Ainda qualificar tipos, matriz, inventário, imagem/SDK e os fluxos conciliados.


Qualificação da fonte add6605827: perfil48619872119 passou e o gate de perfil da
matriz48619871693 confirmou os contratos importados. Banco/inventário passaram;
a suite parou no import de scripts/multiplayer/qualified-kernel fora do checkout
esparso antigo. O contrato de checkout foi alinhado nos jobs afetados das suites
semântica e de serviço privado, mantendo todos os testes.

Job reconciliation149414902360:94 testes Multiplayer JS passaram; o95º parou por
.cache/multiplayer-sim/multiplayer_sim.wasm ausente. Não é justificativa para usar
um kernel falso ou dispensar a checagem. Os jobs que executam os fixtures novos
passam a preparar o kernel com o mesmo comando, cache e chave de fonte do CI
principal, verificando fonte/reprodutibilidade/lock/hash/ABI em cada uso. Build
frio roda em Docker só no GitHub, com prazo explícito para essa preparação.


Fonte e4b7b3fd22: corpus/reconciliação48621452665 e serviço privado48621452677
APROVADOS. Foram95 contratos Multiplayer JS e66 Python, além do corpus35/17 e
175 contratos privados (27+57+52+21+18). A matriz48621650620 passou1181 funcionais,
banco/inventário/observador e tipos Core/Members/runtime; tipos Studio/Admin
apontaram checkScope obrigatório em prévias comuns do Multiplayer.

Causa: PreviewDocumentRequest é compartilhado pelo laboratório/sala online, que
não pedem observador de objetivos. O nonce não pertence a esses pedidos comuns.
O contrato passa a ser opcional nessa fábrica geral; prepareClassicCheckDocument
continua exigindo e validando seu escopo, e runStudentTest continua criando e
enviando o nonce privado. Teste negativo novo cobre omissão/escopo vazio no
verificador; os testes reais de gravação, laboratório, sala e revogação são incluídos
na reconciliação. Sem criar nonce fictício, cast de tipo ou fallback de observação.
A mudança no contrato da fábrica é apenas de tipos; não altera o código executável
da imagem em qualificação48621650359. Revalidar os consumidores Studio/Admin.

#### Aceite da base conciliada — 10/12

Matriz completa [48625471107](https://github.com/informach/sistema-zero/actions/runs/48625471107),
fonte `fa757f87f5e3e5173cefeb6b0339b774720dc892`, APROVADA nos nove jobs:
1182 testes funcionais em26 grupos, cinco PostgreSQL reais, três testes de inventário,
dez testes externos do observador/navegador/ciclo e tipos Core/Studio/Members/Admin/runtime,
incluindo runtime.test. Os sete casos internos CDP não são somados novamente. Perfil
`3e421b3f7ee1262026e0563f24d32ba058dfa069dc78a3e25ff5109cfeceb15f` verificado.
Inventário:157 manifestos/1995 objetivos; artefato181213 bytes, digest ZIP GitHub
`sha256:d1f73d50b7be3d710efad8ec1f000fdd4e2ba6cf61213808035d29edaf3079ca`.
Esse inventário de arquivos não substitui o confronto com os cadastros vivos dos ambientes.

Reconciliação [48624964465](https://github.com/informach/sistema-zero/actions/runs/48624964465)
APROVADA na mesma fonte:95 testes de regras/compilação/ida e volta/projeto salvo Multiplayer JS,
49 consumidores de prévia/gravação/laboratório/sala e66 contratos Multiplayer Python,
com portas reais, SDK, kernel qualificado, dono e revogação. O corpus nativo continua
cobrindo35 cenários/17 execuções/quatro veredictos e53 projetos/53 execuções do grafo.
Focal privado48621452677 APROVADO na fonte executável `e4b7b3fd22`:175 contratos,
ciclo e tipos Core/Members/runtime. Não somar suites sobrepostas como cobertura distinta.

Imagem [48621650359](https://github.com/informach/sistema-zero/actions/runs/48621650359)
APROVADA na fonte executável `e4b7b3fd2249b5b8cef986027b5b7ec2822439e8`, jobs
149421258933 e149421258587. A mudança posterior da fábrica é apenas de tipos; o teste
negativo do nonce e os consumidores foram qualificados pela matriz acima. Não afirmar
que foi construída outra imagem do HEAD posterior. Não houve mudança de fonte executável
do runtime, Core, SDK ou ponte após essa imagem.

Recibos JSON conferidos, com identidades e controles explícitos:
12 cenários/252 observações, três famílias por quatro combinações de grafia/erro;
os controles de função/primeiro wrapper/membro incorretos são rejeitados, mantendo
cópia real, segundo wrapper e API SDK. Posição pendente/aplicada, ocultação, retorno,
remoção e encerramento dos compiladores/curadores/observadores comprovados. Isso não
prova visibilidade de pixels em todos os renderizadores ou suporte a todo objeto runtime.

Distribuição candidata exata:
`57d920e596dff6376356b2c6f71dc3d7fc4db37bb9f3f0b4dbfb1c3de5fe10c4`.
O SDK anterior `d4db58ba3300876c04c8953b4b4b11989e5dacaf06ed828153098d9a86c309ac`
foi requalificado por reutilização do artefato remoto original48579891568, sem reconstrução.
Seis curadorias por distribuição (cinco ambientes e topologia), encerradas. A candidata
Turtle contém184653 bytes de metadados contra184333 do SDK anterior; módulos/páginas
permanecem89/241. Os demais cinco resultados de módulos/páginas/bytes/valor coincidem.
Não confundir essa diferença real com falha ou alegar SDKs idênticos.

Artefatos pequenos da fonte e4b7b3fd22 conferidos em
`output/objectives-integration-20261210/qualified-{namespace,candidate-sdk,original-sdk}`:

- namespace-probes-receipts:8594 bytes; ZIP GitHub
  `sha256:dc5fdaaa9c42de6cee72b1531250b0ed835c3919864ef9c68a0ef1743e0f3e1f`;
- sdk-curation-receipts:232765 bytes; ZIP GitHub
  `sha256:21e079ff7283ecc6f805baffceb25347705e7cf5e443beb54821466be3ea948c`;
- sdk-original-curation:234703 bytes; ZIP GitHub
  `sha256:a2e9b09021ba6fd29bf8307b377b5e17336411f2c1491ad2202cfe92587b1348`.

Imagem pesada somente no GitHub: `studio-runtime-image-e4b7b3fd2249b5b8cef986027b5b7ec2822439e8`,
512273604 bytes, ZIP GitHub
`sha256:981fde3ff95c5a70fb5b5c0fad1f28731e04d116883ed7b94722eefcae03558e`.
Digest do artefato ZIP, não imageId ou SHA do tar. Build, geração, tipos, kernel,
banco e testes foram executados no GitHub. Localmente: Git, leitura de pequenos
recibos/JSON e Biome em arquivos exatos. Nenhum teste/build pesado nem imagem baixada.

**Limites e continuidade:** a staging fixada foi incorporada à branch isolada, nunca
o contrário. Nenhuma implantação, alteração em catálogo/progresso, migração ou código
de outra frente no worktree C. A verificação de integridade do merge confirmou os263
caminhos revisados e zero caminhos inesperados; os cinco derivados foram depois
regenerados pelo fluxo canônico remoto. Antes da promoção final, reconciliar novamente
qualquer avanço posterior da staging e requalificar a fonte final efetivamente publicada.
Priorizar agora o julgamento canônico/consumidores e os critérios do inventário; completar
as lacunas de resolução exigidas por esses casos, migração com backup/CAS e desempenho
integral. Não ampliar indefinidamente o resolvedor sem relação com os destinos/critério.

**Diagnóstico de peso corrigido:**48624964514 não mediu os bundles. A comparação
usava58af7ce9b5, anterior aos avanços da staging, e links de dependências para a candidata.
O bloqueio de diferenças em Core gerou diff enorme/ENOBUFS; não era regressão de tamanho
medida. A referência passa a ser a staging conciliada a395dd944b, com duas instalações
congeladas independentes. Preservados os pins do lock/manifesto e dependências Core/Studio;
as fontes/exports Core podem diferir, pois são parte da implementação medida. O script
recusa resolução de Core fora da própria árvore e usa diff silencioso.

Rodada [48627178072](https://github.com/informach/sistema-zero/actions/runs/48627178072)
APROVADA, fonte `7e4dc6ec906cbf86df0df1808a7f369fbffb2422`, Bun1.3.11. As duas
árvores resolveram seu próprio Core e conservaram os pins. Biblioteca completa
exportada/minificada, referência→candidata:2332541→2929311 bytes; gzip578354→710548;
Brotli425484→526862. Acréscimos:596770 bytes crus (+25,58%),132194 gzip (+22,86%)
e101378 Brotli (+23,83%). O job não tem orçamento de tamanho: sucesso significa
medição válida, não aprovação do acréscimo. Artefato917 bytes, ZIP GitHub
`sha256:36bea57b036e92c846d7f893cd4450d9889556ca70dd28f3f978556d4c59b282`.

**Achado de desempenho aberto:** a cadeia síncrona projectCheckAuthoring→
initialProjectSymbols→projectSymbolSyntax traz geração JS e schema IR ao bundle
da biblioteca. A participação exata de cada dependência ainda precisa de medição
no GitHub; a inspeção de imports não quantifica a causa do acréscimo. Não remover
validação de IR, recompilação necessária nem provas semânticas para baixar bytes.
Medir os imports/caminhos realmente usados pelos consumidores antes de escolher
a fronteira de carregamento. A medição não é chunk de página, tempo de abertura,
CPU ou primeira verificação3D; esses aceites continuam pendentes. Sem ganho de
desempenho ou meta pública declarados. Esse achado deve ser resolvido ou ter seu
custo justificado por medidas do fluxo real antes da promoção final.

Atribuição do compilador qualificada em
[48628484602](https://github.com/informach/sistema-zero/actions/runs/48628484602), fonte
`985b119af376d86aadc969cec11a694f748fe786`. Metafiles nativos do Bun1.3.11:
449→545 entradas, um bundle por fonte. Tamanhos e SHA256 dos dois bundles idênticos
aos da medição anterior; instrumentação não alterou o executável medido. O gerador
JS contribui210719 bytes e o schema IR135783 bytes que não estavam no bundle da
referência; physicsLiteRuntime adiciona33410 e expr19789. Isso confirma a principal
cadeia identificada, sem atribuir bytes comprimidos por arquivo (não são aditivos).
Metadados atribuem2331548/2332541 bytes da referência e2928279/2929311 da candidata;
o restante é overhead de saída. Relatório/metafiles43193 bytes no artefato ZIP,
digest `sha256:102666d7c1439ded52de48bf433569490f1a45c324e4e4dfa88161b79cecf8b5`.
Próximo passo deste achado: medir os imports reais das telas de autoria/consumidores
e definir a fronteira de carregamento sem tirar validação/compatibilidade. Não usar
uma versão simplificada do verificador para fazer a medição diminuir.

**Contrato a fechar antes de ligar o julgamento:** PythonProjectCheckerService.grade
e a nova fachada LearnerProjectCheckService admitem perfis escolares com accountId=null.
capturePythonObjectiveReferences, captureLessonPythonObjectiveReferences e
PythonObjectiveSourceAnalysisService ainda recebem accountId:string e vinculam a
tupla conta/perfil. Ampliar esse contrato com identidade autorizada explícita e provas
de isolamento/revogação para perfis escolares; não inventar conta familiar, trocar o
dono do projeto, dispensar autorização ou converter erro de infraestrutura em objetivo
não cumprido. Conferir todos os destinos na mesma revisão, incluindo prévia administrativa,
aula pública, sessão escolar/live, missão e biblioteca. A reconciliação de fonte não
torna esses consumidores automaticamente integrados ao novo serviço de namespace.

#### Próximo incremento — carregar a análise somente quando solicitada

Desenho dentro do plano de desempenho aprovado: extrair o modelo de autoria
(catálogo, encaixes, regras válidas e campos dos kits) para um módulo sem avaliador,
mantendo uma única implementação e reexportando a API atual. Mover os leitores
de referências e o transporte de testes do Admin para módulo independente; o
relatório continua usando o mesmo avaliador completo. Na tela de critérios,
carregar o avaliador ao testar/importar projeto, com estado de preparação, erro
visível e nova tentativa. As referências/critério correntes continuam regendo o
resultado; a importação tardia não autoriza progresso nem recupera um ACK antigo.

Uma extração apenas dos seletores não basta se a tela continuar importando o
avaliador pelo helper de relatórios. Remover essa ligação estática também.
Conservar síncronas as APIs de servidor e manter gerador/validação para projetos
sem fonte capturada; não criar um segundo verificador. Provar no GitHub a mesma
autoria/relatórios e a ausência de gerador/schema/analisador no consumidor de
modelos. Medir o peso desse consumidor real com o mesmo compilador/lock e registrar
separadamente biblioteca completa, carregamento adiado e latência ainda não medida.

Implementação candidata `346731c251`: modelo em projectCheckModel, fachada atual
reexportada, leitores/transporte em objective-projects e relatório completo carregado
sob demanda. Mesmas funções movidas, sem segunda implementação. Conferência textual
de extração confirmou modelo, publicação, relatório e transporte inalterados (não é
teste funcional). A fábrica dos seletores e os modelos de objetivos usam o subpath
leve; a tela carrega o avaliador somente ao testar/simular JavaScript. Preparação e
falha aparecem como estados próprios, com nova tentativa; nenhum deles vira resultado
pedagógico. Papéis/autorização/revisões do servidor não foram alterados.

Primeira matriz48678709308: banco/inventário/observador e tipos dos cinco pacotes
passaram; o teste novo de carregamento falhou porque seu fixture tinha script.js
com laço mas IR vazia. A regra existente corretamente ignora código gerado quando
há IR. Fixture corrigido em7c716617db para rawJS e fonte coerentes; nova matriz
48679589612 APROVADA nos nove jobs,1199 funcionais/27 grupos. Sem alterar o
avaliador para fazer o teste passar.

Medição48678710656 produziu relatório válido dos bundles antes de a etapa de grafo
falhar. Modelos de objetivos do Admin:2249819→1953925 bytes; gzip550344→473638;
Brotli403143→342836 (−14,96%). Gerador/schema/parser ausentes desse consumidor.
Biblioteca COMPLETA:2929372 bytes, gzip710534/Brotli526888; a extração não elimina
o custo de executar a nova análise, adia-o para quem a solicita. Não declarar ganho
de tempo de página ou de verificação a partir desses bytes.

O gate de fronteira anterior usava arestas de fonte do metafile, que no Bun1.3.11
podem conservar specifiers de fachadas CommonJS removidas. Não reclassificar essas
arestas como externas para obter verde. Em935a74e868, o gate percorre os CHUNKS
emitidos e suas dependências estáticas reais, separa importação dinâmica e atribui
as entradas com bytes emitidos. Controle negativo com o componente anterior deve
falhar pelo verificador inicial, e a candidata deve manter a importação adiada.
Qualificação48680066202 confirmou o controle negativo esperado, mas o shell não
tinha rg para ler seu log; não chegou a executar o controle positivo. Conferência
por string fixa usa o grep disponível, sem instalar outra dependência. Rodada
48680704226 APROVADA nos controles negativo e positivo. Metafiles pequenos
preservados no artefato.

QA adicional em Chromium real: componente e avaliador reais compilados, sem mock
do julgamento. Atrasar o chunk e testar mesma parte, projeto substituído, parte
trocada e componente desmontado; zero chamadas pagas nos critérios estruturais,
sem mutação dos modelos e sem resultado tardio do contexto anterior. Rodada
48680066371 APROVADA nas quatro condições. O endereço do chunk é relativo à saída do compilador,
ajustado na revisão935a74e868; não é uma mudança de comportamento do produto.
Limite explícito: falha/retry de chunk precisa também do aceite com o loader Next
efetivamente publicado. Bun/Chromium prova a fronteira e o ciclo, não aquele loader
nem a latência integral. Nenhuma integração ou implantação deste incremento.

Recibos do Chromium da fonte `935a74e868578cf40a45c1fc0179d61b4ac3f552`
conferidos em output/objectives-deferred-authoring-20261210/browser-935a74e868:
quatro combinações exatas (same/workspace/section/unmount), uma requisição do
avaliador por ação, zero requisições de execução, originais inalterados e zero
pageerrors. Artefato527 bytes, ZIP GitHub
`sha256:6356e16eaa49bc9bacb90307ef948c098baf7b9f7ca83213aa4e1cb8623757a0`.
Código de produto da matriz7c716617db e do browser935a74e868 é o mesmo; os commits
intermediários alteram exclusivamente os scripts de QA. Perfil3e421b3f… permanece
válido na matriz. Imagem e4b7b3fd22 segue como prova da distribuição de runtime;
este lote não mudou os arquivos executáveis dessa distribuição, nem a regenerou.

**Aceite da fronteira emitida:**
[48680704226](https://github.com/informach/sistema-zero/actions/runs/48680704226),
fonte `8a248791a1e3665a7c1548bb832f62e86a1c9371`, APROVADO. Controle anterior
recusado pelo motivo exato, candidata com446 entradas em quatro chunks iniciais;
zero entradas emitidas de parser Babel, gerador, schema IR e verificador nesses
chunks. objectives-test está no chunk adiado, conservando o avaliador completo.
As medidas/hashes da biblioteca e dos modelos são idênticas às da fonte346731c251:
apenas QA mudou desde a implementação. Recibo/grafos149559 bytes ZIP GitHub,
`sha256:d58d8bdcdfeb19312f81db680a76357226ef3492cad713bd0dce91fef4c55eba`.
Artefatos pequenos conferidos em output/objectives-deferred-authoring-20261210.

Este incremento de fronteira está qualificado isoladamente. Não é aceite de página
Next, latência pública ou do motor semântico inteiro. Sem implantação, migração,
alteração de catálogo/projetos/progresso e sem integração externa da branch. Próxima
entrega continua sendo julgamento/consumidores com identidade autorizada de família
e escola, seguido da migração protegida, orçamento integral e reconciliação final
com as frentes. Não voltar a ampliar bibliotecas sem um critério/destino concreto.

#### Ligação dos consumidores — dono técnico e perfil escolar

Primeiro contrato a fechar: usar a mesma correlação de dono no verificador público,
lease de referências, análise privada e curadoria do namespace. Preservar o hash
atual conta/perfil e o hash atual de perfil escolar sem conta familiar; null é um
estado explícito, nunca substituído por conta fictícia ou pelo ID da sessão. O ID
do projeto do crachá continua vindo de lessonProjectViewerId e o progresso continua
do perfil. A correlação não é autorização: conservar os callbacks de autorização
atual, a revisão da parte e o principal completo da nova camada de aprendizagem.

Alternativa descartada: tornar accountId opcional ou usar o perfil como conta,
pois isso confunde ausência acidental com contexto escolar e pode trocar o dono.
Concentrar a composição num helper, admitir string|null nos serviços privados e
recusar identificador ausente/inválido antes de abrir trabalho. Qualificar o mesmo
dono até os pedidos de curadoria, troca de perfil/conta, transferência para família,
revogação e limpeza. Controle remoto deve demonstrar a divergência real da base
anterior, sem mudar os modelos, julgamentos ou código do runtime.

Este contrato prepara a integração; não ligar o namespace ao julgamento por fallback
nem promover o motor parcial. Depois dele, compor os critérios e evidências reais
no grader e nos destinos, com as autorizações da fachada nova de aprendizagem.

**Contrato qualificado — 10/12:** fonte
`502a359a9810284ef710e43dd93d1f5ebf528761`. `pythonCheckOwnerSha256` é a única
composição compartilhada nos quatro consumidores. Não aceita campos omitidos
ou strings vazias; null é explícito. O chamador deve selecionar os IDs no principal
autorizado, nunca substituir o perfil pela chave de sessão. O perfil permanece
dono dos fatos e a chave do editor escolar não mudou. Os callbacks de
autorização/revisão seguem sendo a autoridade; o hash não concede acesso.

Focal [48689809139](https://github.com/informach/sistema-zero/actions/runs/48689809139)
APROVADO nos cinco jobs. Foram199 contratos em cinco grupos (27+57+76+21+18),
RPC/SQLite real de análise/curadoria e tipos Core/Members/runtime+runtime.test.
Os76 contratos Members incluem as referências/namespace, os três vetores/guardas
de dono e o grader; não somar suites sobrepostas como cobertura distinta.
Cobertos: dono igual no lease, pedido de análise e duas curadorias; outra criança,
transferência para família e conta omitida recusadas antes de RPC; retirada da sessão,
revogação das referências e cancelamento impedem aceite e encerram as três sessões.
IDs, projetos/fontes e política permanecem inalterados. Fatos do compilador nesse
teste são controlados; não é nova qualificação nativa do SDK nem aceite de login escolar.

O job contracts149661981269 executou também o controle histórico na fonte fixada
`5204e92ea0b32b5560127c91a91adab6b6eb8f2d`: a análise anterior produziu
87235b30… para o perfil escolar, divergindo do dono público9a1a29ff…. O caso
selecionado falhou exatamente por esse hash; não aceitamos falha de import/timeout
como prova. O script restaura e confere os quatro arquivos e aguarda o processo
encerrar antes de restaurá-los. Executado somente no GitHub, sem deploy/rollback
ou segunda implementação persistida.

Matriz completa [48689807503](https://github.com/informach/sistema-zero/actions/runs/48689807503)
APROVADA nos nove jobs:1209 funcionais/27 grupos, cinco PostgreSQL, três de inventário,
dez externos de observador/navegador/ciclo e tipos Core/Studio/Members/Admin/runtime,
incluindo runtime.test. Sete casos internos CDP não somados novamente. Inventário
157 manifestos/1995 objetivos, zero falhas. Perfil3e421b3f… conferido. O rerun
automático48689809097 foi cancelado em favor dessa matriz completa; não é outro aceite.
Referências [48689809280](https://github.com/informach/sistema-zero/actions/runs/48689809280)
também APROVADAS:57 contratos, cinco PostgreSQL reais e tipos Members. A mudança é
do Members; runtime/Core/SDK ficaram byte a byte fora do delta de código. Não foi
necessário gerar outra imagem para este lote; a imagem e4b7b3fd22 continua a prova
do executor, e o aceite da distribuição final integrada ainda é obrigatório.

**Próximo corte concreto:** `pythonMissionRequest` e `PythonProjectExecutionRequestSchema`
ainda admitem somente seletores antigos de valor/sprite por nome e função por
nome/módulo. Já `StudioPythonMissionProbeSchema` admite os endereços verificados
projectValue/projectSprite/projectFunctionReturns. Fechar a ponte host entre esses
contratos e os verificadores/runner, mantendo o plano de comparações/valores esperados
privado e a identidade de projeto/revisão/ambiente/objetivos. Os endereços devem vir
da projeção atestada, nunca do corpo enviado pela criança. Conferir endereço,
instâncias, frame, erro/encerramento e autorização antes/depois da execução; depois
normalizar para o julgamento canônico. Não remover a validação estrita para aceitar
mais campos e não serializar snapshots/gabaritos no retorno do aluno.

Só então ligar o coordenador ao grader e aos leitores reais de aula/autoria/missão/
biblioteca, com a mesma semântica para todos os status. Completar os conceitos por
vínculo léxico e os casos exigidos pelo inventário, migrar critérios com backup/CAS,
qualificar latência integral e reconciliar a staging final. Este lote não liga o
namespace por fallback, não integra o motor parcial e não altera catálogo/progresso.

#### Ponte de seleção verificada — desenho do incremento

Estender o pedido canônico único com alvos internos projectValue/projectSpritePosition
e chamadas projectFunctionReturns. Um construtor host exige o mapa completo dos
objetivos não console e confere tipo, ID e argumentos; seleção ausente/incoerente
falha, sem tentar o nome antigo. O plano privado de critérios/valores esperados
permanece o mesmo. Os seletores literais continuam representando contratos públicos
explícitos, dentro do mesmo executor; não criar outro grader ou outro formato de aluno.

Cada execução resolvida devolve as observações brutas autenticadas por endereço,
instâncias e frame, junto ao relatório de encerramento. Uma normalização compartilhada
produz o formato canônico de comportamento/função; o receptor refaz e compara essa
normalização, recusa prova faltante/trocada e confere hashes dos módulos contra o
snapshot exato antes da execução. IDs de instância devem ser coerentes dentro do
cenário. Resposta malformada/erro de identidade é técnico; exceção do programa ou
tempo esgotado do código continua falha do programa, com encerramento comprovado.

Qualificar contratos, controles negativos e a imagem real, incluindo nomes trocados,
resposta errada, função ausente, módulo já carregado, posição aplicada e falha do
programa. Regenerar contratos/perfil somente no GitHub. Não ligar ainda a composição
de destinos ou migrar critérios antes desse aceite; nenhum deploy deste incremento.

#### Aceite da ponte canônica — 11/12

Código nos commits b96d4f0e73 e be5d72c9db; contratos/perfil e corpus remoto
consolidados na fonte `2c11d8c6a7340f23ac23ae47220533c390a30479`. O pedido único
admite projectValue/projectSpritePosition/projectFunctionReturns; o construtor host
exige o mapa completo, preserva argumentos e identidade, e não tenta o nome antigo
quando a seleção falta. Os contratos literais públicos continuam no mesmo executor.
O receptor refaz a normalização das observações brutas e confere endereço, instâncias,
casos e pose; todos os módulos devem pertencer à revisão exata. Autorização atual e
atestação do namespace continuam responsabilidade da composição do grader, ainda aberta.

O Node usa o programa original e distingue erro de identidade/protocolo de exceção
ou tempo esgotado do programa. Há uma instância nova por cenário, com entrada limitada
e encerramento conferido. Se a execução falha antes da observação, só o erro real e
o encerramento podem ocupar esse lugar; prova ausente em execução saudável é falha
técnica. Pedido, relatório e snapshot ficam capturados antes das esperas assíncronas.

Focal [48744708406](https://github.com/informach/sistema-zero/actions/runs/48744708406)
APROVADO:28 testes, tipos Core/runtime.test e sintaxe do runner. Matriz completa
[48744711951](https://github.com/informach/sistema-zero/actions/runs/48744711951)
APROVADA nos nove jobs:1230 funcionais/28 grupos, cinco PostgreSQL, três de inventário,
dez externos de observador/navegador/ciclo e tipos Core/Studio/Members/Admin/runtime,
incluindo runtime.test. Inventário157 manifestos/1995 objetivos, zero falhas. Não somar
novamente os casos internos CDP. Perfil ed4f5bbc6f0838496f996ccd1bf3d8a4be39f41b17a8076decf2c29f875669a9
gerado/conferido remotamente em48744333626 e reconferido em48744708427.

Imagem [48744707169](https://github.com/informach/sistema-zero/actions/runs/48744707169)
APROVADA na fonte2c11d8c6a7, ID
`sha256:3c0361b39610d937559f294c04b0eeb5cfa2f7f23c998c892cfa309d17f94d7f`.
Foram51 cenários no executor canônico,18 com seleção resolvida: valores/funções
renomeados corretos e incorretos, função ausente, exceção de função, async, input,
módulo já carregado uma única vez, erro do programa, laço travado e movimento
Turtle/pgzero/pygame Group. Movimento autônomo e direção errada reprovados. Dezesseis
seleções retornaram prova; somente os dois programas que falharam antes da observação
retornaram o stub de erro/encerramento. Os51 recibos conferem resultado e parada.
Também passaram12 cenários de namespace/252 observações e seis curadorias do SDK.
Distribuição preservada57d920e596dff6376356b2c6f71dc3d7fc4db37bb9f3f0b4dbfb1c3de5fe10c4;
não houve nova qualificação do SDK anterior d4db58ba neste lote. Seu aceite histórico
48621650359 não é apresentado como outra execução agora.

Recibos de missão:25450 bytes, digest ZIP GitHub
`sha256:aa1861ba9c3ee44f7dc6e7a4b09099e6ce9fb2ff1ab0a04d53290c96332a1435`.
Imagem512313193 bytes, ZIP GitHub
`sha256:cf2086094e422c9552b99d67f69ad6d0a1a346e15dcd2ad659e57b830ff777f1`;
esse digest não é o ID da imagem nem o SHA do tar. A imagem permaneceu no GitHub;
somente recibos pequenos foram baixados para output/objectives-integration-20261211.

**Próximo corte concreto:** compor PythonObjectiveNamespaceService com
PythonProjectCheckerService e as referências privadas de aula/autoria/missão/biblioteca.
Resolver símbolos/caminhos para o mapa completo do pedido, atestar os mesmos recibos
antes/depois da execução e aposentar as leases em todos os caminhos. O construtor
de seleções não é uma autorização nem uma prova de lógica correta. Não abrir um
caminho alternativo por nome literal para seleção privada ambígua/ausente. Em seguida,
concluir objetos/fluxos/conceitos exigidos pelo inventário, migrar critérios com backup/CAS,
qualificar latência integral, reconciliar a staging atual e fazer o corte único.
Sem integração do motor parcial, implantação ou alteração de catálogo/progresso neste lote.

Controle histórico [48747319999](https://github.com/informach/sistema-zero/actions/runs/48747319999)
APROVADO na fonte8c050ae1fb. Somente no runner GitHub, substituiu temporariamente o
validador pela fonte b96d4f0e733b847d7b9ef9a50eb9d1141b6f9d38 e executou o caso
de relatório com mutação durante a espera. A fonte antiga falhou exatamente com
"O pacote não corresponde à revisão Python declarada."; import quebrado/timeout não
são aceitos como prova. O script aguardou o processo encerrar e restaurou/conferiu
os bytes atuais em finally. Depois,28 testes e tipos Core/runtime.test aprovados.
Somente fixture/workflow mudaram depois da fonte da imagem; delta executável zero.
O rerun automático48747320000 desse delta de QA foi cancelado em favor do focal;
a matriz completa48744711951 continua o aceite da fonte executável.

#### Composição privada da execução — desenho do próximo incremento

Preparar valores, funções e sprites do mesmo plano em uma única resolução de caminhos
do namespace, incluindo o membro de primeiro nível. Isso evita substituir uma lease do
SDK entre lotes independentes de símbolos/caminhos. O namespace conserva a identidade
privada dos snapshots e dos critérios; a preparação confere o plano, a revisão do aluno
e o arquivo de referência, cria o pedido canônico e mantém os recibos exatos para a
atestação anterior/posterior. O encerramento do namespace pertence ao grader.

Ligar esse preparo ao mesmo PythonProjectCheckerService por contexto de referências
fornecido exclusivamente pelo servidor. Não acrescentar campos ao contrato da criança,
não instalar outro grader e não tentar seletores literais após falha semântica. Os
contratos públicos explícitos atuais continuam na mesma implementação até o corte dos
destinos. O contexto privado deste incremento admite somente execução; critérios
estruturais aguardam o vínculo léxico e devem ser recusados tecnicamente nesse contexto,
sem avaliação nominal silenciosa. Não ativar a composição nos leitores públicos ainda.

Verificar captura anterior às esperas, autorização/revisão revogadas, pedido/prova
alterados, seleção ausente/ambígua, SDK insuficiente, cancelamento, resposta tardia e
limpeza que falha. Qualificar contratos e o consumidor real no GitHub; reconstituir o
perfil/imagem quando o contrato do Core mudar. Continuam pendentes conceitos/objetos,
leitores concretos, migração protegida e latência pública. Sem deploy deste incremento.

**Escopo concreto do próximo corte, conferido nos manifestos:** os sete critérios
estruturais Python do inventário estão nas duas aulas da Tartaruga: cinco chamadas
(`t.dot`, `t.circle`, `t.forward`, `t.back`, com repetição de `t.dot`), um `usesLoop`
e a definição `braco`. O receptor `t` e o nome da função pertencem ao papel privado;
o método do SDK precisa conservar sua identidade pública. O aceite deve incluir
receptor/função renomeados, aliases coerentes, sombra/local, mudança do objeto e
escopo de arquivo. Caminhos de módulos próprios, sozinhos, não cobrem métodos de
instâncias Turtle. Não ativar o contexto nos cursos enquanto esse limite permanecer.
Revisar também as mensagens para apontar os elementos do aluno e concluir os casos
de objetos/SDK exigidos pelos critérios de execução antes da migração geral.

#### Aceite da composição privada de execução — 11/12

Implementação em `acd123ec74`, diagnóstico de sintaxe em `fa03f1f598` e captura estável
da preparação em `7fcc8e1c5f692ea767e72634997852b2265d003c`. O restante do delta até a
fonte da imagem `ba19f210cd00058a8c91fe5e334ed2c259840875` é QA/CI. Não houve alteração
de código executável depois de `7fcc8e1c5f`, conferida por Git nas árvores Core,
Members, Studio e runtime. Continua um único executor e um único julgamento canônico.

O namespace captura os critérios e prepara todos os caminhos de execução no mesmo
lote, incluindo membros de primeiro nível. O plano precisa corresponder à análise e
à revisão executada; um mapa privado incompleto/ambíguo não retorna ao nome literal.
O grader recebe referências somente do servidor, confere autorização/recibos antes e
depois, espera o encerramento e revalida a autorização antes de devolver o resultado.
Sessão recebida após cancelamento também é retirada. Falha de encerramento impede
aprovação. Sintaxe inválida gera orientação de correção, sem devolver um veredito nem
rebatizar o compilador privado como se fosse o SDK original de execução.

Focal [48757255538](https://github.com/informach/sistema-zero/actions/runs/48757255538)
APROVADO na fonte de QA `2614f7e798`: 212 contratos, dois cenários de ciclo RPC/SQLite
e tipos Core/Members/runtime, incluindo runtime.test. Controle histórico do membro
de primeiro nível recusado na fonte anterior `f33478b0b2` confirmou exatamente a
restrição de dois segmentos; arquivos atuais restaurados antes dos testes. A prova do
dono escolar anterior também foi mantida. Import/timeout não contam como regressão.

Matriz [48757254279](https://github.com/informach/sistema-zero/actions/runs/48757254279)
APROVADA nos nove jobs: 1243 funcionais/28 grupos, cinco PostgreSQL, três de inventário,
dez externos de observador/navegador/ciclo e tipos dos cinco pacotes+runtime.test.
Inventário: 157 manifestos/1995 objetivos, zero falhas. Referências48757255347 também
aprovadas. Não somar novamente os casos internos do harness de navegador.

Imagem [48759997304](https://github.com/informach/sistema-zero/actions/runs/48759997304)
APROVADA na fonte `ba19f210cd`, ID
`sha256:759d28999ed6577ae11c555240f34ebcad3f47a511274c09f4a0e7178520c03c`.
Perfil `eef1259c575a812c80f3948abf4041714f09a26a25a64bd018b825abf63b4a05`, gerado e
conferido somente no GitHub. SDK preservado
`57d920e596dff6376356b2c6f71dc3d7fc4db37bb9f3f0b4dbfb1c3de5fe10c4`.

Conferidos quatro recibos do fluxo interno com compilação CPython, curadoria do SDK,
namespace/grader Members e executor isolado reais. O projeto usa arquivo/função com
nomes diferentes dos modelos. O caso correto aprovou; trocar a função no programa
original por uma que retorna outro valor reprovou, mantendo o objetivo de console
aprovado. Revogar a autoridade após executar impediu o resultado. Sintaxe inválida
impediu SDK/execução e não devolveu um resultado. Cada caso retirou uma sessão de fonte;
os três que executaram confirmaram parada/retirada e duas capturas de SDK encerradas.
As referências permaneceram distintas do projeto executado. Autoridade, recibos de
fonte e HTTP de SDK são portas controladas de QA; isso não qualifica ingresso
hospedado/SQL, autenticação pública ou latência do aluno.

A mesma imagem passou 51 missões (18 resolvidas), 12 cenários/252 observações de
namespace e seis curadorias do SDK candidato. O SDK anterior d4db58ba não foi
requalificado neste lote. Recibos pequenos conferidos em
`output/objectives-integration-20261211/qualified-ba19f210cd/qualification-summary.json`.
Artefato dos quatro recibos: 2677 bytes, digest ZIP GitHub
`sha256:b0047fac6a130e66911a8071d8048cdf3503294173be70ba83173652b96b0a5d`.
Artefato da imagem: 512287643 bytes, digest ZIP GitHub
`sha256:d53765da756d3d53900ba775875571f0f5d6e7553bd1ece4904cf5935e65cc14`;
não é o ID da imagem nem o SHA do tar. A imagem ficou somente no GitHub.

A rodada48756523412 não foi aceite: o catálogo da fixture tinha kinds/modes mais amplos
que o perfil, corrigidos restringindo a release do modo funcional a Pro/código. A
coleta de fase passou a usar a fronteira de bytes do sandbox e retirada explícita em
finally, preservando UID1000/mode0600. Novos casos ficaram no início do estágio nativo.
48759836407 foi cancelada para incluir essa correção de coleta. Outros reruns próprios
superados foram cancelados em favor da matriz/focal finais; não são novos aceites.

**Próximo corte:** os conceitos estruturais e os objetos/SDK exigidos pelos manifestos,
começando pelas duas aulas da Tartaruga descritas acima. Só depois ativar os leitores
de aula, autoria, missão e biblioteca, migrar critérios com backup/CAS, conferir todos
os status e a latência integral, reconciliar a staging atual e fazer o corte único.
O contexto privado de agora recusa estrutura, e nenhum leitor público foi ativado.
Sem integração do motor parcial, deploy, catálogo ou alteração de projetos/progresso.

#### Conceitos Turtle — primeiro incremento de identidade do SDK, 11/12

O receptor das duas aulas é construído explicitamente por `turtle.Turtle()`. Antes
de resolver esse receptor no vínculo léxico, acrescentar ao mesmo contrato do SDK
original um inventário opcional/versionado de classes e aliases de métodos.
Capturar dicionários brutos da classe e da MRO no carregamento do módulo; revalidar
essas identidades depois dos imports. Resolver a primeira entrada da MRO sem chamar
descritores. Canonicalizar aliases pelo mesmo objeto função, usando o nome apenas
para escolher a apresentação entre identidades já comprovadas.

Metaclasses próprias, lookup dinâmico de instâncias e hierarquias/dicionários
alterados não concedem evidência. Propriedades e descritores opacos bloqueiam o
método herdado correspondente. Não instanciar Turtle nem outro objeto para curar
o SDK. Contratos anteriores sem esse inventário continuam com métodos desconhecidos.
O inventário não é comportamento, execução, autorização ou aprovação do aluno.
Enviar somente classes expostas pelos módulos solicitados ou globals injetados;
reexports conservam o dono canônico. As classes de dependências sem demanda não
devem aumentar o transporte/paginação de cada verificação.

Provas deste incremento: aliases reais/herança, homônimos distintos, descritores
com erro caso executados, metaclass/lookup próprios, mutação de classe/base/MRO,
donos/aliases inválidos e orçamento compartilhado. Rodar CPython/contratos/tipos no
GitHub; conferir Turtle no SDK preservado por curadoria remota. Depois ligar fatos
de construção/aliases do compilador aos conceitos. Guardar a recusa de estrutura
na composição privada até o aceite completo.

**Evidências do incremento:** fonte canônica `415f91eaa8`, contratos gerados no
GitHub48778513044 e importados em `5d2a736643`; depois disso, somente a fixture de
QA mudou em `2f06faff92`. Perfil atual
`f8b1b49005d9fa16ebc36ca9a127bdaff05de29a7372f448e5eb2061ece1d73d`, conferido
novamente pelo GitHub48778760907. Não houve geração/build/teste pesado local.

Focal [48779054760](https://github.com/informach/sistema-zero/actions/runs/48779054760)
APROVADO: sete cenários CPython3.14.2, cinco contratos de classes e 212 contratos
existentes, dois cenários de ciclo RPC/SQLite e tipos Core/Members/runtime+runtime.test.
O reexport preserva o dono real; homônimos/metadata não inventam aliases. Os casos
de metaclasse, lookup dinâmico, propriedade, construtor e descritor com erro não
executaram esses mecanismos. Mutar método, adicionar propriedade, apagar método,
alterar a base ou a MRO após o import não concede inventário.

Curadoria [48778678581](https://github.com/informach/sistema-zero/actions/runs/48778678581)
APROVADA nos seis cenários sobre a imagem preservada48759997304, SDK
`57d920e596dff6376356b2c6f71dc3d7fc4db37bb9f3f0b4dbfb1c3de5fe10c4`.
Conferidos os recibos: Turtle contém 11 classes demandadas, com os métodos `dot`,
`circle`, `forward`, `back` e os aliases reais `fd`/`backward`. O inventário inicial
sem filtro tinha 295 classes/238477 bytes/311 páginas; o final tem
11 classes/197010 bytes/257 páginas. O relatório anterior sem classes tinha
184653 bytes/241 páginas. Isso mede volume, não latência nem experiência pública.
Métodos C, staticmethod/classmethod e metaclasses próprias continuam opacos para
esta prova de métodos Python comuns; ausência não significa método inexistente.

Artefato pequeno dessa curadoria:237904 bytes, digest ZIP GitHub
`sha256:a32d57d3c2b3005e0b7ea593a15987cc464ecd05db1d560dbccd0047d4d19f5d`.
Recibos em `output/objectives-integration-20261211/sdk-class-original-415f91eaa8/`.
A imagem de512MB permaneceu no GitHub. O modo preservado qualifica o SDK/curador;
o adaptador da imagem corrente foi qualificado separadamente na rodada abaixo.

A primeira matriz852d249a8d recusou corretamente o perfil anterior, antes da
importação dos contratos gerados. A prova inicial de reexport usava UserList,
cuja ABCMeta está explicitamente fora deste contrato; a fixture passou a usar
JSONDecoder, de metaclasse comum. A recusa de metaclasse própria permaneceu testada.
Rodadas próprias superadas foram canceladas em favor das fontes finais.

Matriz final [48779259090](https://github.com/informach/sistema-zero/actions/runs/48779259090)
APROVADA nos nove jobs na fonte2f06faff92:1243 funcionais/28 grupos, cinco PostgreSQL,
três de inventário, dez externos de observador/navegador/ciclo e tipos dos cinco
pacotes+runtime.test. Inventário157 manifestos/1995 objetivos, sem falhas.
Imagem [48779189625](https://github.com/informach/sistema-zero/actions/runs/48779189625)
APROVADA na fonte2f06faff92, ID
`sha256:2ae0924c0095da7defaf7685c15d4739feb534a1561f8ab5412f33cb1118ed35`.
SDK candidato `064809fb0d1bf1ff753d9c22fc11a710197da3dd984a298c83955c7576c104c1`,
distinto do SDK57d920e5… preservado na curadoria acima. Conferidos os quatro fluxos
do grader privado: solução correta aprovada, função substituída reprovada com console
aprovado, revogação e sintaxe sem resultado. Retirada de fonte/SDK e parada conferidas.
Também conferidos51 recibos de missão,18 resolvidos,12 cenários/252 observações de
namespace e seis curadorias do SDK candidato. Os controles `resolved-program-error`
e `resolved-unresponsive` reprovam e encerram sem prova de seleção; não exigir prova
desses dois controles negativos. Turtle manteve11 classes/197010 bytes/257 páginas no SDK novo.

Recibos em `output/objectives-integration-20261211/qualified-sdk-classes-2f06faff92/`,
com resumo em `qualification-summary.json`. A leitura local dos caminhos longos usou
o prefixo de caminho estendido do Windows; não houve testes/builds locais. Artefato
da imagem:512283590 bytes, digest ZIP GitHub
`sha256:20b96c98519489d30c85a331a81c0860bfb5c8e71f08c248709cd2df9a28d774`.
Quatro recibos privados:2676 bytes, digest ZIP GitHub
`sha256:ffcab1bb85f57f302e19e8b7c83e15889bcd970f863c7823dd79e3327af49ffc`.
O ZIP não é o ID da imagem nem o checksum do tar. A imagem continuou só no GitHub.

O próximo corte
continua sendo fatos de construção e aliases ligados às chamadas e bindings reais,
incluindo sombra/redefinição/escopo e aliases de método. Só depois preparar os sete
conceitos Turtle no mesmo grader e qualificar antes de remover a recusa privada
de estrutura. Não ativar os leitores públicos, migrar critérios ou integrar o motor
parcial. Projetos, progresso, catálogo e ambientes publicados não foram alterados.

No próximo corte, incluir troca entre `import turtle as ...` e `from turtle import
Turtle as ...`, além do nome do receptor e dos aliases de método. O shape isolado
da atribuição não é prova suficiente do construtor; exigir ligação ao import/valor
real do SDK e às escritas do binding no escopo do compilador. Funções que usam o
receptor global antes de sua declaração textual precisam conservar a semântica
léxica, sem confundir sombra local com o objeto de módulo. Nenhum desses fatos
estáticos substitui a saúde/observação do programa original quando exigida pelo
critério, nem autoriza executar os modelos para descobrir a resposta.

**Conferência de conciliação, somente leitura:** em11/12 o remoto e origin/staging
apontavam para `b4998a4700db85897146f7fa19e18898639dcd0a`, após a base já incorporada
`a395dd944b`. O intervalo toca977 arquivos; nove também foram alterados nesta frente:
package.json do Core/Studio; CLAUDE.md, composition-root.ts, error-handler.ts,
learning.routes.ts, tests/helpers.ts, python-project-check-authoring.test.ts e
section-objectives.test.ts do Members. Isso é interseção de caminhos, não conflitos
de merge já comprovados. As frentes novas incluem acesso por faixa, aulas de encontros,
adulto sem Jornada e reconferência de direito no Multiplayer. Preservar essas regras
ao conciliar e requalificar a combinação antes de publicar. Nenhum merge de saída,
checkout de staging ou atualização do diretório compartilhado C: nesta conferência.

**Compatibilidade a conferir antes da ativação:** o aceite deste lote cobre o SDK
candidato064809fb… e o preservado57d920e5…; não estendê-lo aos demais SDKs. O artefato remoto48579891568,
`studio-runtime-image-1df2edd6cde148334276f1554354e2df9a451fd6`, contém o SDK anterior
d4db58ba… e estava válido em11/12, com expiração em13/12/2026 15:36:56 UTC. Não foi
baixado localmente nem recurado neste lote. Para o corte público, levantar as
distribuições realmente aceitas pelo catálogo/política vigente e qualificá-las
explicitamente; não inferir compatibilidade nem ampliar a matriz a todo candidato
arquivado que já esteja fora desse catálogo.

#### Construção e aliases no compilador — desenho do incremento seguinte

Acrescentar `origins.version=1` ao mesmo relatório de bindings v2: cada definição
de variável recebe um registro por identidade de binding e índice de definição.
O valor descreve um caminho léxico, o índice da chamada AST que produziu o valor
ou desconhecimento explícito. `origins.deletes` conserva separadamente exclusões
de armazenamento e seu escopo, incluindo parâmetro/local/nonlocal. A chamada é
ligada pelo nó AST, sem comparar grafia. Identidades de função nos testes nativos
são obtidas pelos escopos reais, incluindo os escopos implícitos de anotação do
CPython3.14, sem presumir que a primeira função seja s1.
Importações, parâmetros e funções não recebem origem de construção inventada.

Preservar separadamente todas as definições e escritas: reassignment, escrita por
laço, deleção, parâmetro e sombra não viram um objeto estável pelo nome. Atribuições
encadeadas a nomes conservam a chamada comum; desempacotamento e expressões sem uma
origem direta ficam desconhecidos. O relatório não afirma execução, inicialização,
identidade de instância viva, classe SDK ou aprovação. SDK anterior sem o campo
continua desconhecido para esse consumidor, sem outra interpretação nominal.

Validar completude/duplicações, índices, nomes, escopos, ligação de chamadas e acessos,
orçamentos e ausência de campos de julgamento no Core. Provar o produtor CPython e
a leitura separada do mesmo relatório no GitHub, com renomeações, imports alternativos,
globais/nonlocal, sombra, aliases de método, reassignment e fonte que falharia se
fosse executada. Regerar contratos/perfil remotamente após o schema. O vínculo com
o inventário do SDK e a avaliação dos sete conceitos continuam sendo o corte seguinte;
não remover a recusa de estrutura nem ativar os leitores neste incremento.

O consumidor seguinte deve combinar esses fatos com namespace/inventário do SDK
original da mesma revisão. Não tratar toda chamada como construtor nem usar o nome
literal da API para preencher uma origem desconhecida. Conferir imports/aliases
locais, objeto substituído, parâmetro homônimo, exclusão e escrita/remoção de métodos
ou do construtor por aliases do módulo. Preservar a diferença entre identidade de
um valor retido por alias e armazenamento posteriormente alterado. Índices e ordem
AST não são ordem de execução de funções/condicionais; não escolher a última origem
como se fosse uma instância observada. Resolver informação insuficiente como
indisponibilidade técnica, sem fabricar aprovação/reprovação do aluno.

#### Qualificação dos vínculos do compilador — 11/12

Implementação inicial `1337f306db`, coerência de categoria/kind `718b7904ca`,
exclusões léxicas `0f3ba352bc` e diagnóstico nativo preservado em `6e3a36aae2`.
O relatório mantém bindings v2 e fornece `origins.version=1` com uma origem por
definição de variável, ligação ao nó de chamada e exclusões separadas. Escritas
por laço/atribuição aumentada não viram atribuições fictícias. Um parâmetro apagado
conserva seu binding e não ganha uma origem de construtor. O campo continua sendo
informação estática, sem afirmar tipo de retorno, execução ou correção.

Native [48789778812](https://github.com/informach/sistema-zero/actions/runs/48789778812)
APROVADO nos três jobs, fonte `6e3a36aae2`: 22 casos novos CPython3.14.2 e 13 contratos
Core, com os22 relatórios lidos pelo leitor separado. Passaram também os testes
anteriores de vínculos, namespace, módulos e reconciliação/Multiplayer. Os escopos
de função são identificados pelo tipo/nome real, preservando os escopos implícitos
de anotação do CPython. O diagnóstico de nome público excessivo foi mantido no
produtor para conservar o contrato existente, incluindo a fronteira de limite.

Focal [48788987087](https://github.com/informach/sistema-zero/actions/runs/48788987087)
APROVADO na fonte `1a3766100b`:217 contratos, sete casos nativos de classes SDK,
dois cenários RPC/SQLite e tipos Core/Members/runtime+runtime.test. O delta posterior
nesses pacotes e módulos gerados é zero; a alteração posterior do produtor Python
é o diagnóstico, qualificado pela rodada nativa final. Matriz final
[48789785434](https://github.com/informach/sistema-zero/actions/runs/48789785434)
APROVADA na fonte `6e3a36aae2`:1256 funcionais/29 grupos, cinco PostgreSQL, três de
inventário, dez externos de observador/navegador/ciclo e tipos dos cinco pacotes+
runtime.test. Inventário:157 manifestos/1995 objetivos, sem falhas.

Contratos/perfil gerados no GitHub48788637318, importados em `1a3766100b` e
reconferidos em48788983812. Perfil
`0e6d839dad2985ff1be5c7dfcaf0c0394478d812fc939e24f13e428d929a0811`.
Sem geração/build/teste pesado local. O artefato nativo tem108673 bytes, digest ZIP
GitHub `sha256:dfb917acd0820cea684c30a7460479b95290f2aca74f701f46ef4b71a8eb72bf`.
Os22 relatórios novos ocupam46321 bytes; quatro incluem exclusões de bindings. Dados
conferidos em `output/origins-6e3a36/native/`, resumo em
`output/origins-6e3a36/qualification-summary.json`.

No corpus, o campo acrescenta3945 bytes ao JSON dos bindings (40987 com o campo,
37042 retirando apenas esse campo). Os contratos Node de playtest e análise de
fontes cresceram2135 bytes cada, para344588 e304248 bytes. Isso é contagem de dados
e arquivos, sem nova medição de latência pública. As cotas de análise e prazos foram
preservados. A nova imagem48789780816 foi aprovada; detalhes abaixo.

A divisão de QA em `3d35be300d` conserva os12 comandos nativos na mesma ordem,
com oito etapas visíveis. Gatilhos, permissões, concorrência e timeout permanecem
iguais. Não altera o código executável da fonte da imagem `6e3a36aae2`; a rodada em
curso ainda usa a apresentação anterior do workflow.

O primeiro fixture TypeScript precisou declarar o tipo real do contrato; os testes
nativos também deixaram de presumir IDs fixos de função. A imagem83b57a803e e a
imagem1a3766100b foram canceladas para qualificar a fonte final após as correções.
Rodadas intermediárias sem o perfil atualizado não são aceites. O consumidor de
identidade SDK, os conceitos estruturais, os leitores e a migração continuam
pendentes. A recusa de estrutura permanece no contexto privado; sem integração
de saída/deploy, catálogo ou alteração de projetos/progresso neste lote.

Imagem [48789780816](https://github.com/informach/sistema-zero/actions/runs/48789780816)
APROVADA na fonte `6e3a36aae2`, ID
`sha256:9803f3b605c3a012ab6093cbee0b7e3a3cad9a9772e1fecade0aed54977440ca`.
SDK `e79c0df28d51a191d0409e1c405845677dcca5fccc6b5b684d258f926f455a84`.
Conferidos quatro recibos do grader privado,51 missões (18 resolvidas),12 cenários/
252 observações e seis curadorias. Respostas corretas/incorretas e controles de
revogação/sintaxe preservados; sessões retiradas e execuções encerradas. Turtle:
11 classes/197010 bytes/257 páginas, com os aliases públicos mantidos. A imagem
ficou somente no GitHub:512356535 bytes, digest ZIP
`sha256:dbdda9e5388c916526700ca8095f91943423fb122de868a71816c13413b5f9b8`.
Quatro recibos privados:2663 bytes, digest ZIP
`sha256:9a8deb64621d927ddb4c0d144565120f8d31ff60f474bc24deda3f8ecab6c68c`.

Prova adicional [48795727178](https://github.com/informach/sistema-zero/actions/runs/48795727178)
APROVADA na fonte de QA `96097d6042`, reutilizando a imagem/SDK acima por hash exato.
Passaram tipos runtime.test, seis curadorias, cinco cenários de análise de fontes
(três recibos e dois controles rejeitados antes da evidência) e oito inspeções.
O caso novo confirmou chamada de criação, alias de receptor, alias de método e
exclusão do parâmetro homônimo, sem executar o import/raise de controle. Os11 recibos
confirmam parada; os oito da inspeção e o adaptador de fontes confirmam disposal.
Nos dois ensaios diretos de fontes, `sourceRetired=false` indica que o adaptador não
foi aberto: execução direta com `docker --rm`, sem lease de fonte a retirar.
Não tratar esse flag como falha de limpeza nem como encerramento de uma lease SQL.
Artefato dos11 recibos:5059 bytes, digest ZIP
`sha256:2039d463fca5f6369b76357cf2e801d055573a18d8ebc328d92ac23f1cc7fab6`.
Dados/resumo em `output/origins-6e3a36/`; nenhum build/teste pesado local.

Antes do corte público, conferir a compatibilidade do relatório novo com os leitores
em uso e com abas já abertas: leitores anteriores usam schema estrito. A publicação
do SDK/consumidores precisa respeitar a admissão por versão/política e os gates do
loader, conservando projeto/salvamento ao atualizar a sessão. A aceitação de SDKs
anteriores pelo leitor novo não prova que um leitor antigo aceite o relatório novo.
Esse gate pertence à ativação e ainda não foi qualificado neste lote.

#### Consumidor de candidatos a métodos de objetos — 11/12

Fonte inicial `0490eadc07`, contexto obrigatório em `e94c1d1079`, imports star já
identificados pelo namespace em `476edab513`; QA/perfil em `eab5bebc66`.
`prepareStudioPythonObjectMethods` cruza origens AST, armazenamento/escopos, imports
retidos e o inventário de métodos do SDK original. A saída é um candidato declarado
com dono/método canônico e sítio AST da construção. Não é identidade de instância,
inicialização, tipo de retorno observado, execução ou resultado pedagógico.

O namespace conserva como desconhecido o valor de um alias de membro de objeto,
permitindo analisar o restante do módulo; consultas diretas a atributos de objetos
continuam recusadas ali. O novo consumidor segue a origem nativa separadamente.
Variáveis reatribuídas, exclusões, parâmetros, condicionais globais e mutações
conhecidas não ganham uma classe pelo nome. Escritas desconhecidas e mutações do
SDK impõem recusa conservadora. Uma alteração no lookup mágico pode ser recusada
antes pelo namespace: é indisponibilidade técnica, sem reprovação do aluno.

Native [48805711776](https://github.com/informach/sistema-zero/actions/runs/48805711776)
APROVADO nos três jobs, fonte `eab5bebc66`: 38 projetos/42 arquivos, sendo 18 candidatos
esperados, 18 inconclusivos e duas recusas técnicas. Compilação CPython 3.14.2 sem
executar os projetos; leitor separado usa identidades SDK declaradas e não é uma
prova adicional de execução no SDK. Cobertura de aliases de construtor/receptor/
método, homônimos, locais, sombra, arquivos próprios, reatribuição, exclusão e
mutações. Também passaram cópia dos dados, ausência de origins/classes, duplicações,
contexto divergente e os testes anteriores de vínculos/namespace/reconciliação.
O controle histórico comprova a falha específica de `follow()` no alias de objeto
na fonte `743a0b4837`, restaura a candidata e passa nela. O caso star falhou na fonte
`e94c1d1079` e passou após o uso do namespace já verificado, sem ignorar os demais
problemas nativos. Artefatos pequenos em `output/methods-eab5/native/`.

Focal [48803642490](https://github.com/informach/sistema-zero/actions/runs/48803642490)
APROVADO na fonte de QA `0f38508161`: 218 contratos, sete nativos de classes SDK,
dois ciclos RPC/SQLite e tipos Core/Members/runtime+runtime.test. Esse focal
antecede apenas os guardas/QA do consumidor novo; a matriz e o native finais
cobrem a candidata atual. Perfil `ac9ca08931957463332bd1a554a777be40ff94dc6f54b77c94547658a11d7534`
gerado/conferido no GitHub 48804904334 e importado em `eab5bebc66`; os sete bundles
gerados permaneceram idênticos. Não houve geração, build ou testes pesados locais.

Matriz [48805800057](https://github.com/informach/sistema-zero/actions/runs/48805800057)
APROVADA nos nove jobs, mesma fonte `eab5bebc66`: 1257 funcionais/29 grupos, cinco
PostgreSQL, três de inventário, dez externos de observador/navegador/ciclo e tipos
Core, Members, Studio, Admin, runtime e runtime.test. Inventário: 157 manifestos,
1995 objetivos, sem falhas. Resumo em `output/methods-eab5/qualification-summary.json`.
Esse aceite cobre candidatos estáticos e regressões; não qualifica uma nova imagem,
o desempenho integral ou a aprovação pedagógica por esse consumidor isolado.

**Próximo corte:** resolver imports locais/deferidos pelo mesmo carregador de
módulos, com projeção declarativa separada da inicialização e sem alterar o grafo
que já sustenta os probes atuais. Não derivar identidade pelo texto do import.
Depois, ligar a identidade de acessos/candidatos aos contratos de conceitos e às provas no programa
original, mantendo a recusa privada para estrutura até essa composição estar
completa. Permanecem pendentes os leitores, a migração, a compatibilidade de abas/
SDKs, o desempenho integral e o corte único em staging/produção. Nenhum leitor
público foi ativado; sem integração de saída ou deploy deste motor parcial.

#### Imports dentro de funções pelo carregador compartilhado — 11/12

Core `f5e33a82f1`; perfil importado em `8d5fd0b1e6`. A API privada
`prepareStudioPythonImportCandidates` prepara outra projeção declarativa com os
imports de escopos de função. Reutiliza a mesma resolução de módulo, import
relativo, membro de pacote e travessia dotted-as; não há outro importador Python.
O namespace normal continua sem carregar esses imports e sem receber globais com
nomes locais. Os 22 cenários novos conferem a independência das duas projeções.

Os registros extras conservam arquivo/índice/binding nativos e indicam `deferred`.
Na projeção declarativa, um membro importado cujo valor é opaco também pode
conservar seu armazenamento léxico (`retained`), para seguir a origem nativa de
um alias de método. Esse campo não contém tipo vivo, instância ou inicialização.
Reatribuição, exclusão, múltiplas origens e dados insuficientes não são promovidos
a uma identidade de SDK pela grafia. Os consumidores públicos não foram ligados.

A recusa de alterações no mecanismo de importação foi extraída para uma política
compartilhada. O consumidor cruza a origem canônica do SDK, inclusive reexports
e aliases locais de `sys.path`, antes de devolver candidatos. Um módulo próprio
chamado `sys` não recebe identidade SDK pelo nome. Raízes opacas de valores SDK
são conservadas apenas para essa recusa, sem inferir atributos, construção ou tipo.

Native [48824236637](https://github.com/informach/sistema-zero/actions/runs/48824236637)
APROVADO nos três jobs: 60 projetos/77 arquivos CPython 3.14.2 compilados sem
executar os programas; 31 candidatos esperados, 23 inconclusivos e seis recusas
técnicas. Inclui aliases, imports relativos/dotted-as, sombra por arquivo próprio,
prioridade de SDK preloaded, import reatribuído/apagado, parâmetros, funções com
aliases iguais e lookup de filho de pacote sobrescrito. Passaram também os cinco
testes do guard, tipos, controle histórico e regressões de namespace/reconciliação.
Relatórios pequenos em `output/deferred-f5e33/native/`; identidade SDK nos casos
é um fixture explícito, não uma nova prova de execução no SDK original.

Perfil `d40423d2877c888368e207a87b334be9a48e232904431bab9ecda299ffa9da8f`
gerado/conferido no GitHub 48824236640 e importado em `8d5fd0b1e6`; os sete bundles
de runtime gerados ficaram idênticos. Nenhuma geração/build/teste pesado local.
Focal [48824236697](https://github.com/informach/sistema-zero/actions/runs/48824236697)
APROVADO na mesma fonte Core: 218 contratos, sete casos nativos de classes SDK,
dois ciclos RPC/SQLite e tipos Core/Members/runtime+runtime.test.
Matriz [48824975060](https://github.com/informach/sistema-zero/actions/runs/48824975060)
APROVADA nos nove jobs, fonte `8d5fd0b1e6`: 1257 funcionais/29 grupos, cinco
PostgreSQL, três de inventário, dez externos de observador/navegador/ciclo e tipos
dos cinco pacotes+runtime.test. Inventário: 157 manifestos/1995 objetivos.
Resumo em `output/deferred-f5e33/qualification-summary.json`.

**Próximo corte:** integrar essa projeção à curadoria/leases privados e aos
consumidores de identidades de imports/acessos por escopo, conservando a projeção
atual dos probes e as invalidações por troca de captura. Depois compor conceitos
no grader canônico e qualificar o programa original antes de retirar a recusa
privada para estrutura. Não basta trocar o namespace usado pelos probes nem
atribuir identidade de API por nome. Permanecem leitores/migração, compatibilidade,
desempenho integral e corte único. Sem integração de saída ou deploy neste lote.

#### Candidatos privados com vínculo à captura original do SDK — 11/12

Fonte `2a80a4b7a4`; perfil importado em `8df41e7d56`. O coordenador privado oferece
`resolveObjectMethods` para IDs nativos do relatório já conferido. Prepara a
projeção declarativa e descobre os imports na curadoria existente, mantendo o SDK
original de cada snapshot, distinto do SDK do compilador. Reatesta fonte, captura
e autorização antes de emitir uma resposta selada pelo contexto e digest.

A resposta tem `declarationImports: true`, `objectMethods` e lookups vazios. O
leitor do recibo rejeita sua combinação com probes/papéis/dependências de execução.
O selo cobre também os candidatos: alteração, remoção da tag ou relabelagem não
ganha um recibo válido. Recapturar o SDK invalida as respostas anteriores daquele
input, e retirada/cancelamento conserva o encerramento conjunto. A preparação
declarativa não substitui o namespace que sustenta os probes. Não gera resultado
pedagógico, não executa referências e não modifica projeto ou progresso.

O leitor Core de identidades de imports aceita bindings de função apenas quando
o índice/escopo nativos correspondem a uma aresta deferred da projeção apropriada.
Não cria identidade a partir de nomes escritos. O escopo é indexado por ID, com
consulta constante; o namespace normal continua sem nomes locais nos globais.
Isso qualifica a peça Core, sem ainda ligá-la aos callbacks de acesso/método e à
composição de conceitos do grader. Esses callbacks são o próximo corte.

Focal [48829663727](https://github.com/informach/sistema-zero/actions/runs/48829663727)
APROVADO nos cinco jobs: 229 contratos, sete CPython de classes SDK, dois ciclos
RPC/SQLite e tipos Core/Members/runtime+runtime.test. São três novos contratos Core
de origem deferred e oito de transporte/proveniência no host. Cobrem pedido
alterado durante espera, SDK original diferente do compilador, origem inconclusiva,
ausência de inventário, adulteração/relabelagem, recaptura e revogação de sessão,
referências ou cancelamento. As curadorias desses testes usam transporte controlado;
não contabilizá-las como execução adicional no SDK real.

Native [48829663433](https://github.com/informach/sistema-zero/actions/runs/48829663433)
APROVADO nos três jobs: os 60 projetos/77 arquivos compilados sem execução,
conferência de identidades deferred em quatro formas de import nativas, cinco
testes do guard, controle histórico, tipos e regressões/reconciliação. Referências
protegidas [48829663453](https://github.com/informach/sistema-zero/actions/runs/48829663453)
APROVADAS nos três jobs: 77 testes de contratos, fence do SDK original, cinco
PostgreSQL e tipos Members.

Matriz [48830480040](https://github.com/informach/sistema-zero/actions/runs/48830480040)
APROVADA nos nove jobs, fonte `8df41e7d56`: 1268 funcionais/29 grupos, cinco
PostgreSQL, três inventário, dez externos de observador/navegador/ciclo e tipos dos
cinco pacotes+runtime.test. Inventário: 157 manifestos/1995 objetivos.
Perfil `78316556c3e07a529ae2be62955987fae6fb1eb6a463c2d45108e46625e09c3f`
gerado/conferido no GitHub 48829663396 e importado; sete bundles gerados idênticos.
Resumo em `output/host-methods-2a80/qualification-summary.json`. Nenhum processo
pesado local. Sem nova prova de imagem/SDK real, ativação de leitores ou deploy.

**Próximo corte:** compor identidades canônicas de acessos/métodos por binding e
escopo com esses candidatos/capturas, incluindo aliases em corpos de função. Depois
preparar os conceitos no grader canônico, qualificar execução no programa original
e retirar a recusa privada de estrutura apenas quando completa. Continuam
pendentes leitores/migração, compatibilidade, latência integral, reconciliação do
staging e corte público único. Sem integração de saída deste motor parcial.

#### Identidades de acessos e métodos por escopo — 11/12

Fonte executável `da50315746`, perfil importado em `8dd5147e19`, ajuste somente de
QA em `d51e93cb3a`. `prepareStudioPythonObjectAnalysis` compartilha a mesma análise
entre chamadas, acessos e bindings; o helper anterior de chamadas apenas delega
ao mesmo motor. Métodos SDK usam dono/canônico e sítio AST declarado, sem afirmar
instância viva. Leituras de módulo conservam apenas o último lookup real; um valor
opaco do SDK perde a identidade do prefixo ao descer para outro atributo.

Os leitores Core de identidades de acesso/import podem consumir a análise privada,
conferindo revisão e SDK contra o namespace. Um acesso inconclusivo explícito não
consulta um nome global como alternativa. O comparador de papéis recebe identidades
locais canônicas por callback explícito e mantém o binding léxico do receptor nos
tokens. Sem esse callback, conserva apenas a identidade estrutural local anterior,
sem presumir SDK pelo nome. Falhas técnicas do callback não são ignoradas.

O host oferece `resolveObjectIdentities` para IDs nativos de acesso/binding. A
resposta é selada sob as mesmas fontes/capturas e a tag declarativa; o leitor exige
um único payload de candidatos e proíbe misturá-lo com probes/papéis executáveis.
Retorna candidatos de método e, quando existente, lookup de dicionário separado.
SDK expandido, adulteração ou IDs inexistentes não liberam evidência válida.

Native [48841402040](https://github.com/informach/sistema-zero/actions/runs/48841402040)
APROVADO nos três jobs: 68 projetos/85 arquivos compilados sem execução, com
38 candidatos esperados, 24 inconclusivos e seis recusas técnicas. Além dos casos
anteriores, os pares local/global renomeiam função/receptor e trocam `forward` por
`fd`; ambos mapeiam o papel correto. Duas funções com objetos reordenados mantêm
dependências distintas e selecionam `correta`, sem usar o nome ou a posição para
escolher. O acesso opaco `math.sqrt.extra` não herda identidade de `math.sqrt`.

O primeiro controle de receptor tinha uma única função e esperava exceção. A regra
existente permite a única função compatível como alvo de probe mesmo com algoritmo
diferente: isso não é aprovação. A contraprova passou a usar duas funções e objetos
em ordem invertida, comprovando a relação de dependências. Somente QA foi alterada
em `d51e93cb3a`; não foi necessário alterar essa regra do motor para fazer o teste
passar. Permanecem obrigatórias execução/observações antes de um resultado de aula.

Focal [48839411234](https://github.com/informach/sistema-zero/actions/runs/48839411234)
APROVADO nos cinco jobs: 234 contratos, sete CPython de classes SDK, dois ciclos
RPC/SQLite e tipos Core/Members/runtime+runtime.test. Os cinco testes novos cobrem
contextos de revisão/SDK, recusa de alternativa por nome, candidatos de acesso/
binding selados, seletores inexistentes, adulteração e espera. Transporte do host
controlado; inventário SDK dos projetos nativos explícito. Não são nova prova em
imagem/SDK real. Referências protegidas 48839411270 APROVADAS nos três jobs.

Matriz [48840700999](https://github.com/informach/sistema-zero/actions/runs/48840700999)
APROVADA nos nove jobs, fonte `8dd5147e19`: 1273 funcionais/29 grupos, cinco
PostgreSQL, três inventário, dez externos de observador/navegador/ciclo e tipos dos
cinco pacotes+runtime.test. Inventário: 157 manifestos/1995 objetivos. O ajuste de QA
posterior não alterou código executável; native final cobre esse ajuste e seus tipos.
Perfil `139c12d6527fb23b54d62c0a6a08a4e3474ba4414fc8410ce695645a504cc529`
gerado/conferido remotamente 48839411262 e importado; sete bundles gerados idênticos.
Resumo em `output/access-d51e/qualification-summary.json`. Nenhum processo pesado
local, ativação pública, integração de saída ou deploy deste motor parcial.

**Próximo corte:** fornecer essas identidades/capturas aos callbacks da composição
privada de papéis/objetivos, conservar o namespace dos probes e a invalidação por
recaptura, e compor conceitos no grader canônico. Depois qualificar programa/SDK
originais e leitores/migração, medir latência integral, conferir compatibilidade e
reconciliar staging antes do corte público único. A recusa privada de estrutura
permanece enquanto essa composição estiver incompleta.

#### Composição privada de papéis por escopo — 11/12

Fonte executável `960af0cc0e`; contraprova histórica e percurso de missão em
`9b0b40466e`/`01a22e9467` (somente QA). O host prepara o namespace declarativo e
uma análise de objetos por revisão/captura antes de comparar papéis que tenham
imports/acessos nativos. Os callbacks de acesso e import recebem essa análise;
a identidade local conserva a relação com seu binding léxico. Sem origens nativas
explícitas, o host não infere tipos ou aliases de método pela grafia.

O preparo declarativo compartilha análise entre lotes de até 1024 seletores. O
cache é privado à sessão autorizada e vinculado ao recibo SDK atual; expansão da
curadoria e encerramento removem suas entradas. Cada uso continua conferindo as
fontes, autorização e captura vivas. Os namespaces normais dos probes continuam
separados; a resposta final de execução não recebe a tag/payload declarativos.

Quatro contratos novos usam duas funções de mesma forma, com nomes diferentes,
ordem invertida e métodos `forward`/`fd`, `back`/`backward`. Conferem tanto a entrada
por caminhos usada pelas missões quanto a composição direta, selos finais,
SDK original, reutilização sem novas admissões SDK, ausência de reescrita/execução,
limite de três capturas, retirada, falta de origens e invalidação após recaptura de
uma referência. Fatos de compilação e transporte deste fixture são controlados;
não representam nova prova em imagem/SDK reais nem medição de latência.

A contraprova executa apenas o caso selecionado contra o host fixo `33e0388193`,
exige a falha de identificação e restaura/verifica a fonte candidata antes dos
contratos positivos. Executa exclusivamente no GitHub.

Focal final [48848423702](https://github.com/informach/sistema-zero/actions/runs/48848423702)
APROVADO nos cinco jobs: 238 contratos (5/27/64/103/21/18), sete CPython de
curadoria de classes, dois ciclos RPC/SQLite e tipos Core/Members/runtime+
runtime.test. A contraprova histórica foi confirmada e a candidata restaurada;
o teste positivo final também passou pela entrada de caminhos das missões.

Matriz [48847813322](https://github.com/informach/sistema-zero/actions/runs/48847813322)
APROVADA nos nove jobs: 1277 funcionais/29 grupos, cinco PostgreSQL, três
inventário, dez externos de observador/navegador/ciclo e tipos dos cinco pacotes+
runtime.test. Inventário: 157 manifestos/1995 objetivos. Matriz executada em
`960af0cc0e`; o código executável não mudou nos dois commits posteriores de QA.
O percurso e a contraprova adicionados depois estão cobertos pelo focal final.

Referências finais [48848423904](https://github.com/informach/sistema-zero/actions/runs/48848423904)
APROVADAS nos três jobs: 84 contratos, cinco PostgreSQL, fence do SDK original e
tipos Members. Nenhum processo pesado foi executado localmente.
Perfil de runtime permanece o qualificado `139c12d6527fb23b54d62c0a6a08a4e3474ba4414fc8410ce695645a504cc529`;
este incremento altera o host, sem geração local de bundles.
Resumo verificável em `output/scoped-host-960/qualification-summary.json`.

**Próximo corte:** conceitos pedagógicos no grader canônico, incluindo chamadas
SDK, laços e função com papel resolvido. Identificar um alvo não aprova a lógica:
execução/observações e saúde do programa original continuam necessárias. Manter a
recusa privada de estrutura até a composição completa; depois qualificar imagem/
SDK, leitores/migração, compatibilidade e latência integral, reconciliar staging
atual e fazer o corte público único. Sem integração de saída ou deploy deste lote.

#### Conceitos Python no grader canônico — implementação e qualificação

Fonte inicial `75b5d2acec`, contratos mistos em `49b907b4ea`, tipagem Core em
`1b5fb3561b`, perfil remoto/contraprova em `80efe87edc`, tipagem/captura do host
em `576375454f`, otimização de conceitos puros em `1cc44e6e11`. O mesmo
`PythonProjectCheckerService` admite conceitos no contexto privado autorizado.
Prepara a análise uma vez, compõe conceitos e seletores e exige execução saudável
no SDK original antes de qualquer aprovação. Sem referências privadas, o contrato
público explícito continua até a migração/corte dos leitores; uma falha privada não
entra nesse caminho. Ainda não ativar esta composição nos destinos públicos.

O Core planeja os papéis dos critérios em lote e depois avalia presença estática:
laços/condicionais pelos fatos nativos, variáveis/funções pelo binding mapeado,
chamadas por declaração própria ou identidade do SDK. Métodos também conservam
o sítio declarado de construção do receptor; chamar o mesmo método em outro
objeto não basta. Aliases coerentes de função, import e método mantêm a origem.
Ausência de prova, sombra, mutação ou ambiguidade não geram alternativa nominal.
Os fatos e índices são copiados e limitados; símbolos/chamadas são indexados antes
de comparar critérios, sem consulta ao host para cada chamada.

O namespace devolve um preparo privado com consulta por ID admitido e atestação
das fontes, autorização e capturas exatas. As respostas declarativas continuam
distintas das provas de execução. Recapturar SDK de referência invalida o preparo;
alterar o DTO original dos critérios não altera o preparo já capturado. O grader
não pede uma segunda extração estrutural ao executor original: usa os fatos da
compilação privada e mantém a comprovação de compilação/saúde no executor original.
Laços/condicionais sem papel de arquivo ou nomes não abrem produtores SDK: o mesmo
planejador usa somente os fatos atestados. Um contrato exige zero admissões SDK
nesse caso. Isso comprova trabalho evitado, não a latência integral do aluno.

Escopo: as sete regras atuais da Tartaruga e as formas gerais dos cinco tipos de
conceito. Binding privado ainda exige papel de módulo; receptor exclusivamente
local sem esse contrato é recusado tecnicamente, sem procurar um global homônimo.
Não anunciar equivalência geral de algoritmos nem cobertura de objetos dinâmicos.
Conceito sintático não garante que o trecho executou ou cumpriu o resultado de uma
atividade; observações de comportamento continuam julgadas pelo mesmo grader.

Doze contratos novos do host: quatro pares de métodos, nomes livres, laço e variável;
operação errada/laço ausente; execução com erro; revogação; dois cenários mistos de
conceito/retorno; captura de critérios/recaptura SDK; critério sem referência e
conceitos puros sem produtores SDK.
O transporte desses contratos é controlado. Qualificação nativa contém 74 projetos
CPython sem executar seus programas/construtores e 12 casos novos de conceitos,
incluindo receptor/dono errado, import/alias, sombra e mutação. Inventário SDK dos
fixtures é explícito; não equivale a nova prova na imagem/SDK reais.

A primeira rodada encontrou `TS2345`: o descritor de papel alargava `kind` para
string. `1b5fb3561b` declara o tipo do objeto na origem, sem cast/supressão. O focal
histórico exige que o grader `77fc57c3b4` recuse o cenário selecionado e restaura a
candidata antes de executar os contratos positivos.
Os tipos Members também detectaram a coleção `projects` sem tipo e a leitura de
um opcional capturado durante await. `576375454f` tipa a coleção na origem e
captura a referência em constante antes da espera, sem supressões.

Native [48883338898](https://github.com/informach/sistema-zero/actions/runs/48883338898)
APROVADO nos três jobs: 74 projetos/91 arquivos, 40 candidatos esperados,
28 inconclusivos e seis recusas técnicas; 12 casos de conceitos, tipos Core/script
e regressões/reconciliação. A fonte Core não mudou depois desse aceite. JSON:
423288 bytes, SHA256 `777ef1a09c7dbfb7cfb3cc9d3be88e77264273b10d8bd25e5bcde7b48c88f541`.
ZIP: 124795 bytes, digest GitHub
`e9221d06e8ee30176ddc189035ea05ab2fa699bc675c86e0c17b6c6e8b81bd19`.

Focal final [48885214199](https://github.com/informach/sistema-zero/actions/runs/48885214199)
APROVADO nos cinco jobs: 250 contratos (5/27/64/115/21/18), sete CPython de classes
SDK, dois ciclos RPC/SQLite e tipos Core/Members/runtime+runtime.test. Ambas as
contraprovas históricas deste fluxo passaram e restauraram a candidata antes dos
contratos positivos. Referências [48885214153](https://github.com/informach/sistema-zero/actions/runs/48885214153)
APROVADAS nos três jobs: 96 contratos, cinco PostgreSQL, fence SDK e tipos Members.

Matriz final [48885244999](https://github.com/informach/sistema-zero/actions/runs/48885244999)
APROVADA nos nove jobs, fonte `1cc44e6e11`: 1289 funcionais/29 grupos, cinco
PostgreSQL, três inventário, dez externos de observador/navegador/ciclo e tipos dos
cinco pacotes+runtime.test. Inventário: 157 manifestos/1995 objetivos. As rodadas
anteriores rejeitadas por tipos não são usadas como aceite da candidata.

Perfil 48883339391 APROVADO, gerado em 48883049408 e importado:
`13206f6a04ddcc5117270e1edc268ee2d82d35114e341ac98f7032cc1bf3b1d2`;
sete bundles de execução idênticos. Nenhuma geração pesada local.
Dados/resumo em `output/concepts-1b5f/qualification-summary.json`.

Próximo: qualificar esta composição no programa/SDK originais, fechar papéis locais
necessários e ligar os leitores/critério migrado de todos os destinos/status.
Compatibilidade de abas/SDK, migração protegida, latência integral, reconciliação
do staging e corte único permanecem obrigatórios antes da publicação.

#### Prova dos conceitos na imagem e SDK reais — preparação e aceites

QA em `6847d7361d`, tipos antes do build em `6c3c19ed02`. O roteiro
`packages/studio-runtime/tests/python-namespace-benchmark.ts --verify-mission --concepts`
compõe, no grader canônico, os sete critérios Turtle atuais mais variável e condição,
retorno da função e saída de console. O modelo tem um entrypoint que lança
`MODEL_MUST_NOT_EXECUTE`; só as fontes do aluno podem executar. Helper/entrypoint,
função e receptor são renomeados, com `fd`/`forward` e `backward`/`back`.

Quatro cenários adicionais na mesma imagem: correto, método errado com retorno
correto, autorização revogada após a execução e sintaxe inválida antes de capturar
SDK. O caso de método errado deve reprovar somente esse conceito e a conclusão
agregada, mantendo os outros resultados corretos. Preservam-se os quatro cenários
anteriores de execução sem conceitos. As provas exigem encerramento do executor,
retirada das sessões e recibos vinculados à imagem/distribuição e revisões exatas.

O workflow confere os tipos dos testes antes de construir a imagem. Uma imagem
nova é necessária para o perfil atual; não se reclassifica a distribuição antiga
como se tivesse a identidade nova. A imagem e a distribuição completas ficam no
GitHub. Localmente, conferir somente recibos e metadados pequenos.

48899519439 foi rejeitada no primeiro caso Turtle: o fixture importava a biblioteca
sem declarar `python-turtle` no release/projeto. O intérprete instala o módulo via
essa extensão; a curadoria recusou o cabeçalho antes de executar o aluno. Os quatro
casos anteriores sem conceitos passaram na mesma imagem. `5d0e3ab631` habilita a
extensão no release e nos snapshots do teste, como nas aulas e na prova de SDK
existente; não altera critério nem aceita uma biblioteca indisponível.

`be2c92d93f` conserva o cabeçalho nativo recusado em diagnóstico privado, sem
reclassificar ou ignorar a falha. A porta Docker de QA copia esse diagnóstico antes
da retirada e registra os imports/revisão/pin solicitados. Perfil remoto gerado
48901135766 e importado em `261d78cf67`:
`b2fd359d9eb202aa251ba25a8766afa4d727ff292e8210f78d70f59010ab90d0`.
Sete bundles gerados idênticos; apenas o driver de diagnóstico/perfil mudaram.

48901379386 confirmou a correção do ambiente: quatro capturas SDK, compilação e
execução de dois probes concluídas, sem a recusa anterior de cabeçalho. Ainda foi
REJEITADA: o cenário positivo retornou `passed:false`. Os arquivos de processo
guardavam apenas status/contagem; não permitiam distinguir o conceito ou a
observação que reprovou. `3556cbb1be` persiste `execution-report.json` e
`grade-result.json` antes das asserções, sem alterar critérios nem a produção.

48902960255 foi REJEITADA no marcador de console, e os relatórios detalhados
identificaram a diferença: os nove conceitos passaram e os retornos foram 2/-1,
na instância confirmada de `calculo.py`. Só `output` falhou: console vazio na
janela de 250 ms. O marcador estava após a importação que executa animação Turtle;
o programa permanecia saudável/em execução e ainda não o havia emitido. A sonda
de função observou 1515 ms; a sonda de console terminou em 279 ms.

`af2ab508cf` posiciona o marcador de início antes dessa importação e exige uma
ocorrência por execução isolada. Não aumenta a janela, não relaxa a comparação e
não altera a produção. A intenção desse marcador é comprovar entrada no programa,
não término da animação. Os conceitos e retornos continuam idênticos.

Imagem 48904564353 REJEITADA no cenário `--concepts --wrong`, antes da execução:
`python-concepts.ts:238` recusou chamada desconhecida ao tentar provar ausência.
O cenário correto anterior passou nos 11 critérios, incluindo console e ocorrência
única do marcador por execução. Quatro cenários antigos também passaram. O fixture
contém `range(1)`; a projeção de membros de módulo não aplica fallback léxico para
builtins. Hipótese em reprodução menor `147f39e40f`, rodada nativa 48906475003:
builtin capturado e função própria conhecida devem permitir resultado falso para
o método ausente; sombra opaca e builtin não capturado continuam inconclusivos.
Não retirar a recusa geral de chamadas desconhecidas nem ignorar nomes específicos.

48906475003 foi rejeitada na preparação da reprodução: a tabela inicial de
builtins era validada antes de incluir seu provedor no contrato SDK do teste.
`dcd7e84076` corrige somente essa ordem. 48906912476 então reproduziu a falha
exata em `concept-builtin-wrong-operation`, na mesma linha do planejador de
conceitos; tipos e reconciliação passaram antes dessa recusa. Não é aceite.

Correção `8b9f8cb714`: `lookupGlobal` compartilha o loader/fallback já usado pelos
inicializadores, consultando globais do projeto e depois a tabela capturada do SDK.
O resolvedor de objetos usa essa entrada apenas para referência léxica sem binding;
`lookup`/membros continuam exatos. Não há lista nominal de builtins nem execução
para descobrir identidades. Sombras locais/globais continuam nas origens nativas;
chamadas desconhecidas e o guard de importação não foram removidos. Provas novas:
sete projetos nativos (builtin, alias capturado/local, função própria, sombra opaca,
nome não capturado e alias de `eval` recusado) e dois testes de namespace sobre
precedência, contexto, cópias e ausência de fallback em membros SDK. Total previsto:
81 projetos nativos/98 arquivos e 18 conceitos. Nativa 48907374401 APROVADA nos
três jobs, incluindo tipos, guard, regressões e reconciliação. JSON: 457202 bytes,
SHA256 `34e2fcb15531f013e51608818cc1531029ac10642ea40ffccc0bfeb8396cc5b4`.
Artefato 16586194148, 125651 bytes, digest
`39239859f2d82e0ad08a5bd43deffba4a19ff05a931d0a6b24d1efe2418ad479`.
Focal 48907374455 APROVADO nos cinco jobs: 252 contratos (5/27/66/115/21/18),
sete CPython SDK, dois RPC/SQLite e tipos Core/Members/runtime+runtime.test.

Perfil gerado em 48907374459 e importado em `8145782ad2`; conferência 48907657467
APROVADA. Novo fingerprint:
`cf3aa1f27195d5d4e0cd46b0f98ffe7dae7ce2b5e9336ebc1594c8b10a181ebe`;
SHA256 do arquivo `7306c8c987548dc6b1b0f80295e6e5aa15ffa04797f68682fc21b5f3e3d2eb48`.
Sete bundles idênticos. Matriz completa 48907681277 APROVADA nos nove jobs na fonte
`8145782ad2419c591fa103cdb947a0692cabf60f`: 1291 funcionais/29 grupos, cinco
PostgreSQL, três inventário e dez externos de observador/navegador/ciclo; tipos
Core/Studio/Members/Admin/runtime e runtime.test aprovados. Inventário permanece
157 manifestos/1995 objetivos. Imagem 48907720295 APROVADA; recibos conferidos abaixo.
Automática 48907374449
foi rejeitada no perfil anterior à importação; não é aceite. Automática duplicada
48907657536 foi cancelada para liberar a matriz completa, que cobre seus gates.

Baseline anterior à correção de builtins: matriz 48901573697 APROVADA nos nove jobs
em `261d78cf67`, com 1289 funcionais/29 grupos,
cinco PostgreSQL, três inventário, dez externos de observador/navegador/ciclo e
tipos dos cinco pacotes+runtime.test. Focal 48901135939 APROVADO nos cinco jobs:
250 contratos, sete CPython SDK, dois ciclos RPC/SQLite e tipos. O delta imediatamente
seguinte alterava somente o harness/artefatos. Essa evidência antecede `8b9f8cb714`;
a correção Core posterior tem matriz/imagem próprias acima e abaixo.
Contratos 48899429847 passaram (1289 funcionais/29 grupos, cinco PostgreSQL e
inventário); são anteriores ao diagnóstico adicional, não substituem o aceite
final. A primeira solicitação 48899428592 foi substituída pelo gate de tipos.
As portas de autoridade/HTTP/recibo de QA continuam controladas; a execução usa
CPython, SDK, curadoria, namespace, grader e executor reais. Não é prova de login,
SQL de produção ou latência percebida pelo aluno.

#### Aceite da composição privada na imagem real — fonte `8145782ad2`

[48907720295](https://github.com/informach/sistema-zero/actions/runs/48907720295)
APROVADA. Conferidos oito recibos privados na imagem
`sha256:b97504e2a8f29705034461e6736cdb3842b7ce701db17360ae3ca4d2d81992be`,
distribuição Python/SDK
`e79c0df28d51a191d0409e1c405845677dcca5fccc6b5b684d258f926f455a84`.
Perfil `cf3aa1f27195d5d4e0cd46b0f98ffe7dae7ce2b5e9336ebc1594c8b10a181ebe`.
O programa e o SDK do aluno permaneceram originais; o modelo não executou.

- Correto com conceitos: 11/11, incluindo funções/arquivos/receptor renomeados,
  aliases Turtle, retornos 2/-1 e saída do programa.
- Operação errada: somente `concept-0` falso; outros oito conceitos, função e
  console verdadeiros. Nenhuma recusa técnica substituiu o resultado pedagógico.
- Revogação depois de executar: nenhum veredito. Sintaxe inválida: nenhum veredito
  nem captura SDK. As quatro provas anteriores sem conceitos também passaram.
- Uma retirada de fontes por cenário; SDKs retirados, execuções encerradas e
  sandboxes destruídos antes dos recibos. Cenários de sintaxe não executam.
- Regressões reais: 51 missões (18 com seleção), 12 cenários/252 observações nos
  renderizadores pgzero/pygame/turtle, seis curadorias (Turtle, pgzero, raylib 2D/3D,
  stdlib e topologia), saúde/encerramento Python, cenas regionais e Three.

Artefato dos oito recibos: 16587328024, 5524 bytes, digest
`22ab8b3b1b97efd23d6a6c5f62ee65c3fec33b77dfa3dac7820b061deb366337`.
Imagem/distribuição completas permanecem no GitHub: artefato 16587363088,
512325265 bytes, digest
`9c926b36d476262af8c7349733a830e209b743d9efd3dbea807ec912862afcf0`.
Não foram baixadas nem executadas localmente. Recibos pequenos e índice SHA256:
`output/concepts-builtin-8b9/image/receipt-file-index.json`; resumo de qualificação:
`output/concepts-builtin-8b9/qualification-summary.json`.

**Próximo corte:** fechar os papéis locais necessários e os consumidores concretos
com referências privadas de cada destino/status; depois migração protegida,
compatibilidade de SDK/abas e medição da latência integral. A matriz 1291 e a imagem
qualificam esta composição privada, não o produto já integrado. Sem ativação de
leitores públicos, integração de saída ou deploy do motor parcial. Reconciliar as
outras frentes antes da promoção; manter um único caminho público após o corte.

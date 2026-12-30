# Mapas do Kids e Multiplayer Pro em staging

## Abertura e gravação

O mapa lê catálogo e progresso com uma decisão de leitura. Computação e os mapas de Matemática que antes antecipavam a licença usam agora `current_library` no início da partida. O Members compara a biblioteca indicada com a revisão, decide `start` com a autoridade atual, escolhe a fonte válida e grava a mesma origem de antes. Uma licença explícita inválida continua recusada. A ficha individual e os convites conservam o contrato anterior. Cada decisão continua aguardando a confirmação da auditoria no PostgreSQL.

Implantar primeiro Members e depois Kids. Para voltar, retornar o Kids antes do Members e considerar as abas que ainda estão abertas. Nenhuma migração de dados é necessária.

O build do Kids gera dois recursos por entrada de Computação, uma moldura por faixa e um arquivo por nível. São 7 molduras e 21 arquivos de nível. A ilustração do mapa e os materiais especiais continuam separados. Em desenvolvimento, a leitura direta dos arquivos permite editar sem refazer o build. A versão do formato fica no caminho dos pacotes. Uma mudança incompatível de formato exige outra versão.

## Conferência

- Em um perfil de teste habilitado, abrir os três níveis de Computação por link da trilha em contextos novos, repetir com cache e comparar com a navegação pela trilha. Conferir o tempo até o primeiro botão utilizável, a transferência, a ausência de recursos de outra faixa e a ausência de POST de tentativa na abertura.
- Comparar as janelas de `access.audit.writes`. Os campos `libraryReads`, `slowLibraryReads` e `peakLibraryReadMs` contam decisões de leitura de bibliotecas, inclusive em listagens. O limiar é 500 ms para o INSERT. Um lote pode conter mais de uma decisão. Os campos gerais contam INSERTs e incluem outros recursos. O evento sai na primeira gravação confirmada após um minuto. O log não identifica perfis.
- Repetir os testes de banco de `activity-attempts.test.ts`, incluindo acesso indevido, revogação, expiração e repetição da mesma operação. Conferir a geração em `pacotes-computacao.test.ts`.
- No Pro, executar `multiplayer-editor-lab-pro.spec.ts` e os testes de `multiplayerBuild`. As quatro telas compartilham uma compilação por revisão e compilador. Uma falha é entregue às telas em espera. Um pedido posterior pode tentar novamente. Revogar o adaptador encerra a prévia.
- Para os casos que dependem do compilador remoto, seguir [a validação do Worker e das salas](multiplayer/MP-44-50-PRO-PONTE-20261228.md). A compilação local do 2D não comprova a execução remota do 3D.
- Na conversão do Jogo 3D com cenário do Molda, testar a árvore original e a projeção para a sala. O carregador oficial em `src/converted/sz-ext/molda-cenarios.js` excede 256 mil caracteres e só fica fora do orçamento do autor quando o conteúdo confere com o inventário. A cópia editada ou movida continua sujeita ao teto. A mudança no inventário requer qualificar e publicar a imagem correspondente do compilador.

### Como medir os picos

A chamada com `withProgress=true` já tem a leitura inteira do mapa. Ela envia o registro ao banco imediatamente, sem esperar os 20 ms de agrupamento das listagens. Os campos `mapReads`, `slowMapReads` e `peakMapReadMs` em `access.audit.writes` medem somente essas gravações confirmadas. Uma leitura do mapa já está contada em `libraryReads`. Não somar os dois contadores. As leituras dos atalhos e os cartões da listagem continuam agrupados.

Para comparar, registrar a versão e separar o primeiro acesso por link direto, a recarga com cache e a navegação pela trilha. Medir até a primeira parada utilizável e conferir, separadamente, a resposta do documento e a hora em que chegou o módulo do desenho. A referência a esse módulo e os links da arte devem corresponder à faixa e ao nível abertos.

O tempo de INSERT inclui a espera pelo PostgreSQL. Uma demora no disco pode ultrapassar a janela de dois segundos da decisão. Verificar também `access.decision.expired_before_delivery` e `access.audit.unavailable`. Nenhuma das duas situações permite entregar o conteúdo com a decisão antiga.

### Prova local do artefato do Pro

Em 28/12, a projeção de cada um dos quatro motores Jogo 2D e 3D, simples e avançados, e de um quinto projeto Jogo 3D com cenário e rampa do Molda passou pelo Vite com a configuração confiável, pelo `pack-artifact.mjs` e pela entrega local de `serveCompiledFile`. Usar o endereço do artefato é importante. A transformação de um script externo com `defer` em script clássico embutido muda a ordem de execução.

No Chromium, para cada projeto, as quatro telas isoladas aceitaram a ponte com estados do simulador e o encerramento. O projeto de ensaio do Molda cria uma única cena no canvas. Reaproveitar o roteiro inteiro do parque antes do cenário desmontava o primeiro renderizador ao criar o segundo. Esta prova local não testa admissão na sala online nem substitui a qualificação do Worker.

### Endereços avulsos e endereços da trilha

Conferir também `/bibliotecas/<id>` sem passar pela trilha. No documento privado, a página avulsa identifica a ilustração pela própria leitura do acervo com progresso, sem bloquear o quadro inicial da página. Somente uma página completa e reconhecida de Computação antecipa os recursos daquela faixa e nível. O conteúdo e as ações continuam sob a conferência da sessão no cliente. Continuam válidos os links de treino com `?jogo=NN`. A navegação cliente, a pré-busca, a sessão de suporte e o catálogo incompleto não antecipam recursos pelo documento.

### Hidratação lenta

Em um contexto novo, acompanhar o primeiro botão utilizável do mapa e a hora de chegada dos scripts. O módulo da tela de erro do grupo privado vem junto com a proteção da sessão. Não deve haver busca tardia desse módulo bloqueando a montagem. Não fixar o nome do arquivo, que muda a cada build.

Repetir em um link avulso atrasando no navegador de teste um dos scripts iniciais em mais de cinco segundos. O documento antigo deve ser descartado. A nova consulta deve trazer o acervo e o progresso juntos (`withProgress=true`), sem ler tentativas à parte e sem iniciar uma partida. A expiração e a troca de perfil continuam impedindo o uso dos dados anteriores.

### Medições em staging em 28 de dezembro, UTC

Em cada série, abriram-se os três níveis de Computação da Faísca, três vezes cada, em contextos novos do Chromium com um perfil de homologação. A medida vai da navegação até o mapa visível. Conferiu-se também a presença de uma parada acionável, sem iniciar partidas. As séries do mesmo formato servem para comparar o carregamento. Nove observações não estimam a latência de cauda da plataforma.

| Link direto | Mediana inicial | Mediana no Kids `4ba0155fd2` | Maior tempo nessa série final |
| --- | ---: | ---: | ---: |
| Avulso | 4,09 s | 2,38 s | 2,99 s |
| Pela trilha | 4,08 s | 2,40 s | 2,90 s |

Entre 23h53 e 23h56, as 18 aberturas dessas séries, uma pelo clique na trilha e quatro de outras matérias chegaram às paradas. Em uma abertura do Intermediário, o navegador de teste fechou antes do retorno dos atalhos e dos simulados. Repetiu-se esse caso às 23h58, mantendo a página aberta. Ambos retornaram HTTP 200, mas o mapa levou 10,49 s. O Railway registrou 5,75 s para o JSON público de Computação e 5,41 s para os simulados. As solicitações se sobrepõem. Nenhuma dessas durações deve ser somada à outra nem atribuída integralmente à auditoria.

Nos três informes de auditoria emitidos durante as provas, 2 de 28 gravações de leitura de mapa demoraram pelo menos 500 ms. O maior tempo foi de 3,44 s nos mapas e 5,90 s no conjunto de 83 gravações. Os contadores são do serviço inteiro, por janelas, sem correlação com uma criança. Sete decisões venceram antes da entrega. Não houve erro de gravação nem HTTP 5xx no Kids e no Família no intervalo. A melhora da mediana ainda deixa picos a investigar.

Ao testar a lista de simulados, aguardar também `/api/bibliotecas/avaliacoes` e `/api/bibliotecas/vizinhas`. Uma leitura pode ser refeita uma vez por 503 transitório no BFF dentro do orçamento original de oito segundos. Verificar a saída da página, a recusa de acesso, a limitação de frequência e a presença de `Retry-After`. Nesses casos não repetir. Nenhuma nota, resposta ou início de partida usa essa recuperação.

### Passo assíncrono do Multiplayer

O relógio da sala espera o passo assíncrono anterior antes de agendar o próximo ponto da mesma grade. Se um cálculo passa poucos milissegundos do intervalo, o próximo disparo já pode acontecer ao concluir o cálculo. Períodos inteiros perdidos durante uma parada não viram uma fila. Parar a sala também impede que a conclusão de um passo pendente rearme o relógio.

Conferir `fixed-rate-ticker.test.ts` com tempo simulado e `room-tick-rate.test.ts` com PostgreSQL, Redis e os processos do kernel. A referência é 30 Hz com tolerância de 2%. Registrar também os comandos sem resposta e o tempo até o estado confirmado. Para medir o ritmo, separar a prova de compilações e testes de carga concorrentes. A varredura global de salas abandonadas deve usar banco próprio, pois outros testes gravam salas sem slots para validar o esquema.

### Recuperação de um arquivo público lento e atalho de simulados

Na revisão de 29 de dezembro (UTC), os dois JSON públicos de Computação continuam em paralelo e no mesmo nível. Quando um deles terminou e o outro permanece mais 1,5 s sem responder, o navegador pode fazer uma única leitura alternativa desse arquivo. O primeiro resultado válido encerra a espera. Não repetir depois que os cabeçalhos chegaram nem com economia de dados ligada. Sair da tela cancela as leituras. Não se aplica a progresso, tentativas, consultas da conta ou gravações.

Para reproduzir, abrir o Intermediário em um contexto novo do Chromium e atrasar somente a primeira resposta de `intermediario.json` em 7,44 s. Conferir que há um único pedido com `?reserva=1` e que a combinação continua sendo a moldura da Faísca e o jogo Intermediário. Na prova controlada com os arquivos de staging, o par local passou de 7,59 s a 2,25 s. A prova com a leitura alternativa no endereço público de staging terminou em 2,83 s. São tempos do par de arquivos, sem sessão nem montagem completa do mapa.

No primeiro documento avulso, o Kids pode solicitar `withAssessmentHint=true` junto com `withProgress=true`. A resposta indica apenas se há uma avaliação de casa na biblioteca já autorizada. O Members aproveita a seleção de variantes das revisões vigentes. Se a página for parcial ou houver recorte por composição e nenhuma avaliação visível, o indicador fica ausente e o Kids consulta as candidatas como antes. A ausência de permissão continua impedindo a leitura. A página dos simulados verifica o acesso e busca a lista atual ao abrir.

Subir primeiro o Members e depois o Kids. Com o indicador presente, conferir no documento avulso que o botão corresponde ao resultado da lista e que a montagem não pede `/api/bibliotecas/avaliacoes`. No caminho sem indicador, vale a verificação anterior das duas chamadas secundárias. Um Members anterior pode recusar o parâmetro com HTTP 400. Nesse caso a aba usa a leitura anterior sem o parâmetro. Não há migração nem mudança na confirmação das gravações.

### Entrada em Aprender

Em 29/12 às 00h44 UTC, a rota de Aprender devolveu o documento com HTTP 200 e mostrou a tela de erro durante a renderização. O Gateway registrou o cancelamento da consulta de trilhas com HTTP 499 após 1.471 ms. O resumo opcional do Início mantém 1.500 ms. Nas páginas Aprender e Desafios, que dependem da lista, o limite passa a cinco segundos para o mesmo GET. Nenhuma leitura extra é disparada por essa mudança. Validar o conteúdo renderizado, a ausência do aviso de erro e a disponibilidade das trilhas na sessão de teste.

### Primeiras paradas e auditoria em 30/12, UTC

Em Computação, o documento pode antecipar os nomes das paradas do nível atual. O servidor reutiliza somente os roteiros públicos dos 21 mapas. A edição do catálogo, o histórico e a sessão continuam sendo conferidos a cada abertura. Na ausência do roteiro, com outra ordem de jogos, com rascunhos ou no atalho de treino, conferir a montagem pelo quadro original. O progresso privado não entra no cache de roteiros.

Para reproduzir, reter a resposta de `moldura-faisca.json`, inclusive a reserva, em um navegador de teste. Conferir as seis paradas de jogo e as três missões de laboratório em cada nível. Liberar o arquivo e comparar os nomes acessíveis. Em staging, os três níveis passaram com o primeiro botão acionável antes da resposta. Para verificar o toque antecipado sem criar uma tentativa, usar o cenário local de `explorador-bibliotecas-browser.mjs` com o transporte simulado. Comparar também as estrelas e as rodadas dos 21 níveis em `tests/bibliotecas/primeiras-paradas.test.ts`.

No Members, a primeira leitura de mapa segue imediatamente ao banco. Quando o mesmo ator e perfil fazem outras leituras de mapa durante uma gravação, o lote seguinte sai na primeira confirmação ou falha, ao atingir quatro decisões ou ao terminar a janela de 2 ms. O contador `mapInserts` registra os INSERTs confirmados. Cada decisão conserva a própria linha. Uma falha não reenvia o lote e uma espera não estende a validade da autorização. As listagens e os outros perfis usam filas separadas.

Na prova local com PostgreSQL e três conexões, uma rajada de nove leituras simultâneas do mesmo perfil passou de nove para três INSERTs. Conferiram-se os nove identificadores. Em 12 amostras por versão, com 25 ms de espera induzida por transação, a mediana da rajada caiu de 92,2 para 31,9 ms. Sem a espera, passou de 4,02 para 2,76 ms e o máximo de 8,73 para 10,37 ms. Uma leitura isolada continua sujeita ao tempo do disco.

#### Medição em staging

Com o Kids `fab9c059520` e o Members `29b04446c7e`, abriram-se os três níveis da Faísca em Chromium nas larguras de 390 e 1.440 px. Mediu-se da navegação até dois quadros de renderização depois de aparecer um botão ou link nas paradas. A coluna com cache corresponde à segunda navegação, para outro nível no mesmo contexto. Cada endereço foi aberto diretamente, inclusive o da trilha. As duas séries finais somam 36 aberturas, nove em cada combinação. Nenhuma iniciou partida, apresentou erro HTTP ou carregou um pacote de Computação de outra faixa.

| Endereço | Mediana inicial | Máximo inicial | Mediana com cache | Máximo com cache |
| --- | ---: | ---: | ---: | ---: |
| Biblioteca | 2.579 ms | 3.246 ms | 1.305 ms | 1.623 ms |
| Etapa da trilha | 2.392 ms | 2.601 ms | 1.332 ms | 2.237 ms |

Em `e3b22a9b552`, na série de referência de 18 aberturas, as medianas iniciais foram 2.372 ms na biblioteca e 2.473 ms na etapa da trilha. Com cache, foram 1.561 e 1.468 ms. As amostras são pequenas e a fila de scripts variou. O benefício observado com o arquivo do jogo retido não garante redução da mediana de uma abertura sem cache.

Às 00h37 UTC, com o mesmo Members e o Kids intermediário `1e858b865ee`, uma leitura isolada aguardou 5.016 ms pelo INSERT. A autorização venceu e o navegador recuperou o acervo. O mapa levou 8.786 ms. Na janela de auditoria encerrada às 00h41min39s, 23 leituras de mapa corresponderam a 23 INSERTs e o pico foi 927 ms. Para repetir a análise, correlacionar as janelas de `access.audit.writes` e `access.decision.expired_before_delivery` com as respostas do documento, do acervo e dos níveis vizinhos, que podem se sobrepor.

#### Segunda medição em 30/12, UTC

Com o Kids `0fd2cd0ab14` e o Members `ec5a89e0be9`, repetiram-se os acessos por endereço nas mesmas larguras. Das 60 aberturas, 20 foram do Básico, 20 do Intermediário e 20 do Avançado. Cada uma recebeu somente a moldura da Faísca e o arquivo do nível solicitado. As 30 consultas dos atalhos de nível voltaram com 200. Não houve erro de página, estouro horizontal nem início de partida. A prova separada com a moldura retida confirmou seis jogos e três links de laboratório nos três níveis, com os mesmos nomes antes e depois da resposta.

| Endereço | Mediana inicial | Máximo inicial | Mediana com cache | Máximo com cache |
| --- | ---: | ---: | ---: | ---: |
| Biblioteca | 2.354 ms | 4.995 ms | 1.283 ms | 2.776 ms |
| Etapa da trilha | 2.380 ms | 4.068 ms | 1.233 ms | 5.434 ms |

Cada mediana inclui 15 aberturas. Durante parte da primeira série de 36, o computador de teste também executava verificações locais. Na repetição isolada de 24 aberturas, as medianas iniciais foram 2.154 e 2.172 ms. Com cache, 1.150 e 1.218 ms. A prioridade das rotas no agrupamento do Turbopack alterou a distribuição dos scripts, de 15 para 16 na mediana sem cache. O volume de JavaScript permaneceu próximo de 434 kB. As diferenças de rede e de carga impedem atribuir a variação de tempo apenas ao agrupamento.

Entre 01h35min10s e 01h35min26s, o Members registrou duas expirações antes da entrega. O pico de gravação de auditoria do mapa chegou a 2.483 ms. A resposta completa do documento da trilha levou 4.540 ms no Railway e houve três chamadas de registro de uso acima de dois segundos no mesmo intervalo. Para investigar, comparar o tempo até o primeiro byte com o fim do documento e a chegada dos scripts. O primeiro byte sozinho não indica se o mapa já pode ser usado.

#### Auditoria, scripts e CI em 30/12, a partir das 09h UTC

No Members `f2379c4b956`, a composição com o pool usa o INSERT parametrizado preparado pelo postgres.js. Em transações do chamador, a gravação continua no Drizzle da própria transação. A primeira leitura do mapa continua imediata. Enquanto há escrita de mapas em curso há pelo menos 25 ms para o mesmo ator e perfil, os próximos lotes comportam até 16 decisões em vez de quatro, sem aumentar a espera de 2 ms. A entrega depende da confirmação do banco e da validade da decisão original.

Prova isolada com PostgreSQL local e três conexões, 12 repetições por versão. Para comparar o agrupamento sozinho, manter o mesmo INSERT e simular 60 ms por transação. Abrir a primeira leitura, iniciar outras 23 após 31 ms e conferir os 24 IDs no banco. A mediana da rajada caiu de 188,5 para 100,5 ms e os commits passaram de sete para três. Essa prova não mede o disco do Railway. Entre 09h08 e 09h09 houve uma decisão com 1.847 ms de espera no conjunto da auditoria e o pico de INSERT específico de mapa chegou a 1.289 ms. Uma escrita isolada ainda pode esperar pelo WAL.

No Kids `777f14a7f58`, em 24 aberturas de Computação da Faísca, a mediana até os botões foi 2.199 ms a frio e 1.192 ms no nível seguinte. Os maiores tempos foram 2.527 e 1.551 ms. Foram 16 scripts na mediana inicial, como na rodada anterior. O limite de agrupamento vale por grupo do Turbopack, não pela soma de todos os módulos da página. Separar a fila no navegador (maior intervalo entre startTime e requestStart dos scripts, mediana de 928 ms) do tempo do servidor. Verificar também os seis botões e três links de laboratório com a moldura atrasada.

O CI de staging preserva as funções temporárias `qa-retencao-6ce6dc` e `kids-qa-perfis-temporarios`. Se o plano propuser exclusivamente sua exclusão, a conferência ocorre em modo de leitura e compara o plano com uma segunda consulta antes de seguir. O plano destrutivo nunca é aplicado. Qualquer mudança misturada a essas propostas exige conciliação separada.

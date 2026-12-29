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

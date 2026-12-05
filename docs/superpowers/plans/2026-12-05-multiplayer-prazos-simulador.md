# MP-32/34: prazo do simulador e entrada nativa

Continuação da implementação autorizada. O lote local de toque e recomeço foi qualificado na execução `47473052390`; ver o aceite final ao fim deste documento. Não aumentar limites, pular casos ou habilitar catálogo para contornar a falha.

## Evidência inicial

- `47460875090`, fonte `9d7368a416b6b964cb3a4d829839b8f99d79fceb`: tipos completos e 82 arquivos de regressão aprovados, 2.161 testes. Nos navegadores, os 21 casos anteriores passam; os três casos de toque e os três de cem recomeços falham.
- Ações nativas: `prepareGame2dAuthoringSession.flushInput` enviava todos os pedidos pelo canal contínuo. O SDK corretamente recusa ações discretas nesse canal. A prova com porta real e barreira de admissão mostra uma ação ausente na fonte anterior. O roteamento pelo classificador canônico corrige essa perda; aceite de navegador ainda pendente.
- Recomeços: Chromium encerrou no ciclo 36 e WebKit no ciclo 6 por `RUNTIME_BUDGET_EXCEEDED`. Não é evidência de estouro de fuel. O prazo atual inclui o caminho página → Worker → página, não apenas o passo do kernel. Firefox também encerrou sua execução antes de terminar os cem ciclos.
- Uma pausa artificial de 250 ms somente no chamador Bun não reproduziu uma falha: a resposta real do Worker chegou em 37 ms e foi consumida antes do timer. Esse experimento refuta atribuir a falha somente a uma pausa do chamador sem medir o navegador.
- Os testes não podem supor que outro corpo físico ficará imóvel ou que todo projeto tem palco 480 × 360. A prova correta compara poses nativas com o kernel usando o tamanho real do palco.

## Investigação e correção

1. [x] Reproduzir e conservar os resultados originais. Corrigir o teste das ações com uma barreira real, sem esperar por tempo arbitrário.
2. [x] Congelar uma instrumentação exclusiva de QA em `5a1d8ae83b882aa419af8ada996eb60e9b5adea6`: medir idade do RPC na página, espera na fila do Worker e duração do processamento/resposta. Nenhum orçamento foi alterado.
3. [x] Separar os tempos das três fronteiras no RPC que efetivamente falhar. Se o processamento exceder o prazo, perfilar kernel, projeção, validação, cópia e coleta de memória. Se a espera for externa ao kernel, identificar seu dono antes de alterar a supervisão.
4. [x] Criar um reprodutor pequeno com o kernel ou os canais reais que falhe na implementação anterior. Preservar a sequência, seeds, desempates, hashes e efeitos do replay como referência.
5. [x] Aplicar uma correção de causa por vez. Candidatos dependem da medição: eliminar trabalho repetido comprovado, reduzir alocações comprovadas ou separar supervisão de execução da interface. Não escolher uma dessas alternativas sem evidência. Caso haja supervisor separado, ele deve possuir e encerrar o Worker de cálculo no prazo, limitar sua fila e liberar ambos em todos os encerramentos. Não depender da coleta de lixo para terminar cálculo travado.
6. [x] Comparar antes/depois: distribuição dos tempos, memória, filas e replay. O contrato continua com 100 ms por passo e encerramento efetivo da instância em caso de travamento.
7. [x] Qualificar cem recomeços pela fábrica salva nos três navegadores, sem ampliar prazo nem repetir só a rodada que passou. Conferir quatro documentos, cinco instâncias WASM e revogação pelo próprio reset antes da limpeza manual. Verificar também o encerramento final e a recusa de mensagens antigas.
8. [x] Rodar tipos, geração e regressões afetadas sobre as fontes finais; revisar o diff, registrar resultados e somente então integrar. MP-30 a MP-38 continuam abertas pelas dependências do produto completo.

## Causa medida e desenho da correção

A fonte de diagnóstico `11705029255aff1e7f4a005680caae9447b5acad`, execução `47465994053`, capturou o pedido 290 no WebKit. Ele saiu da página e entrou no Worker no mesmo milissegundo (`1796436832238`); o Worker terminou em `1796436832301`, após 63 ms. A página disparou o timer em `1796436832380`, após 142 ms, 79 ms depois da resposta pronta. A fila interna do Worker foi zero. Portanto, nesse caso o timer da página encerrou uma execução que havia terminado dentro dos 100 ms. A pausa isolada de 250 ms na página não reproduziu isso, pois a ordem entre as tarefas de mensagem e timer varia; não usar esse experimento isolado como prova de ausência do defeito.

Esse diagnóstico mantém a revogação da aplicação no prazo original. Exclusivamente no runner, o encerramento físico foi adiado por até 500 ms para colher a resposta tardia; nenhuma resposta tardia foi aplicada à partida. Essa instrumentação não entra no produto nem conta como aceite de limite de execução.

A correção será uma supervisão fora da interface:

1. Um Worker supervisor confiável possui o Worker do kernel. Ele serializa uma fila limitada, inicia o prazo do pedido ao despachá-lo, valida a identidade da resposta e encerra o filho no estouro do prazo. O passo continua limitado a 100 ms; controles e preparação mantêm seus prazos próprios. Nenhuma física ou regra é duplicada.
2. A página acompanha a resposta do supervisor com uma guarda de transporte separada do prazo de execução. Seu atraso de pintura não pode fabricar um estouro do kernel. Mensagens fatais do supervisor revogam todas as participações imediatamente ao chegar.
3. O encerramento normal usa confirmação explícita: o supervisor encerra o filho antes de confirmar a parada; a página só então termina o supervisor. Descarte e falha de abertura aguardam essa limpeza. Falta de confirmação é falha de limpeza, não um resultado aprovado. Não depender de coleta de lixo para parar o kernel.
4. A composição passa a ter dois Workers do host por sala local, um supervisor e um calculador, com as mesmas cinco instâncias WASM. Testar e registrar essa contagem e zero sobreviventes; a prova histórica de um único Worker não se aplica automaticamente à composição nova.
5. Testes diretos com Worker injetado conservam sua supervisão externa antiga. O caminho normal sempre usa a implementação real registrada, sem flag que declare supervisão inexistente. A rede do programa da criança continua desabilitada; somente o anfitrião cria esses Workers.

O supervisor importa os limites pelo subpath puro `@sistemazero/core/multiplayer/limits`, acrescentado ao mapa de exports existente, sem mudar o arquivo dos limites nem o barril. Assim seu relógio não carrega os parsers e validadores do cálculo que precisa supervisionar. Essa é uma entrada de módulo compartilhada, dentro da correção de infraestrutura; não é mudança de valor, versão ou política comercial.

Antes do aceite: testar prazo, resposta antiga, fila cheia, erro do filho, descarte enquanto calcula, confirmação de parada e erro de abertura. Reexecutar cem recomeços reais e os três navegadores na composição normal, além das regressões e dos tipos afetados.

## Semântica de entrada preservada

Movimento é um estado contínuo substituível por tick, com perda permitida pelo contrato de rede. O adaptador preserva um pulso entre suas coletas; isso não promete execução de todo gesto completo ocorrido entre duas amostras da autoridade. Não introduzir duração artificial ou canal confiável paralelo para movimento. Ações discretas usam o canal confirmável.

A API pública de toque do Playwright oferece `tap`. A prova de direção mantida usa o [protocolo nativo de entrada do Chromium](https://chromedevtools.github.io/devtools-protocol/tot/Input/#method-dispatchTouchEvent); Firefox e WebKit conferem ponteiro mantido e ações de toque confiáveis. Relatar essa diferença explicitamente. Workers podem criar outros Workers conforme a [documentação da plataforma](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API), mas essa possibilidade técnica, sozinha, não prova que um supervisor adicional resolva a falha observada.

## Experimento de alocação, separado do aceite dos reinícios

O perfil local com kernel e quatro previsões reais concentrou 46,6% das amostras inclusivas em `copyRuleWireJson`; criar `TextEncoder` respondeu por 8,8% das amostras diretas. A medição do processamento do simulador teve 100 amostras após 30 ticks de aquecimento: P50 16,06 ms, P95 22,44 ms, máximo 31,61 ms. Isso não reproduz nem explica sozinho a falha intermitente do navegador.

O experimento foi medido e revertido: as dez execuções de cada versão preservaram o mesmo hash das 130 projeções por tick. A mediana entre execuções passou de 21,20 para 19,63 ms no P95 (7,4% menor), com vazão 6,94% maior e heap praticamente igual. O patch está guardado separadamente para uma qualificação própria; não compõe o candidato nativo atual nem é considerado uma correção do limite de tempo.

Cabe um experimento isolado no helper interno `packages/core/src/multiplayer/rule-wire.ts`, fora da restrição de não editar Core do lote de vínculo nativo: reutilizar somente o codificador UTF-8 sem estado. Não alterar formato, cálculo de orçamento, validação de símbolos/acessores, parser, exports ou qualquer direito. Matriz da oportunidade: impacto 2 × confiança 5 ÷ esforço 1 = 10. Preservar as 130 saídas canônicas por tick e por destinatário, seeds, ordem e números. Comparar três aquecimentos e dez execuções antes/depois, manter somente se a medição justificar. Reverter a fonte experimental antes de integrar o lote nativo, para que cada correção tenha seu próprio commit e sua própria conferência. Não registrar esse ganho como correção do prazo sem prova específica.

## Conferência da primeira supervisão

A fonte `c2a38e7e98a63a7c986b4eb8b0b25ff4a7936abc`, execução `47468760731`, aprova tipos completos de Core/Studio e Biome. Firefox aprova os 12 casos, inclusive cem recomeços; Chromium e WebKit aprovam 11 e reprovam o ciclo longo. Os dois casos de proteção passam nos três navegadores. Ainda não há aceite integral. Os mesmos arquivos de produto aprovam 103 arquivos, 2.336 testes e quatro geradores na execução `47468135227`; a falha de build dessa execução foi de dois imports nas fixtures, já corrigidos.

A investigação seguinte usa a fonte de QA `293af9d8df308a9f082be30b360940c175a81ecd`, execução `47469806625`, com tempos de despacho, chegada, processamento, resposta e timeout. A revogação permanece no prazo, e a espera adicional de até 500 ms para observar a resposta é exclusiva do diagnóstico. Não integrar esse mecanismo nem repetir somente uma rodada verde como substituição da causa.

## Fronteira de início e custo de cálculo

O diagnóstico `293af9d8d`, execução `47469806625`, mostrou duas causas distintas. No WebKit, o pedido 2716 começou imediatamente e terminou em 116 ms; o supervisor o recusou corretamente. No Chromium, o pedido 4164 esperou 72 ms entre despacho e recebimento e calculou em 38 ms; o prazo de despacho não distinguia essa espera do cálculo. Os passos anteriores custaram entre 15 e 28 ms no WebKit e entre 20 e 22 ms no Chromium.

O calculador agora confirma o início de cada tick antes de executar. O supervisor limita a espera dessa confirmação aos 2 s de transporte/controle e, só então, arma os 100 ms de execução. Uma segunda confirmação, resposta sem início e recibo ausente/inválido falham fechados. O calculador também informa sua duração medida; um resultado acima de 100 ms é recusado mesmo se chegar antes de o timer externo rodar. Assim atraso de entrega não vira tempo de cálculo, e atraso do timer não aceita um cálculo lento. O caso sem confirmação é encerrado como serviço indisponível. Não há handshake ou autorização fornecidos pela criança.

As provas novas reprovam a fonte anterior (seis falhas) e passam na correção: 12 testes e 49 verificações. A composição normal com os Workers reais também passou: 17 testes e 54 verificações. O protocolo adicional é privado entre os Workers do anfitrião; os consumidores diretos de teste ignoram a confirmação de início e não a confundem com uma resposta do pedido.

A otimização isolada do codificador UTF-8 foi reaplicada após o perfil e a medição comparativa: P95 mediano de 21,20 para 19,63 ms, vazão mediana de 62,88 para 67,24 ticks/s, três aquecimentos e dez execuções por versão. O codificador não tem estado de streaming, e reutilizá-lo não altera a contagem UTF-8. Uma nova execução das 130 projeções confirmou novamente SHA-256 `ef134cb94085892c8a731e8185b7d4b53eb0bc7d462bd68cd6da19ad140f735a`. Não se afirma que esse ganho resolve sozinho os cem recomeços. A confirmação depende da nova rodada dos navegadores com o limite real, sem instrumentação de espera adicional.

## Correção da fronteira prevista no contrato

A medição por fase da fonte `9dfda25f565cbaa82b3478daf34ffd49d9d6e13b`, execução `47471764409`, mostra no WebKit o pedido 2498: física da autoridade 1 ms, criação das visões 36 ms, previsão/validação dos destinatários 62 ms e projeção final 2 ms. O pedido inteiro custou 102 ms. Cada grupo que poderia conter uma chamada ao kernel ficou abaixo de 100 ms; somar todos os grupos não é medir uma chamada.

O contrato principal, seção de limites em `00-contratos-e-decisoes.md`, define **Chamada ao kernel: uma chamada em voo por sala; deadline externo de 100 ms**. A implementação anterior media um RPC que reúne a autoridade, quatro previsões, cópias, validações e preparação das quatro visões. A confirmação de início do RPC corrige a espera de entrega, mas mantém essa fronteira incorreta. Ela será substituída, sem conservar um segundo protocolo de confirmação sem uso.

Implementação:

1. A biblioteca do kernel oferece observação opcional, recebida somente do executor confiável, para cada chamada ABI. Medir memória/entrada, execução e cópia da saída antes do parser JSON; a validação de dados permanece intacta. Autoridade e previsão usam o mesmo observador. Preparação do artefato e descarte também conservam supervisão própria. O kernel Rust e seu hash não mudam.
2. O Worker do calculador fornece o observador e emite início/fim com sequência monotônica para o supervisor. Nenhum callback vem do projeto ou de sua configuração serializada. Não reescrever exports do WebAssembly nem usar uma flag que declare proteção inexistente.
3. O supervisor limita cada chamada ABI a 100 ms e recusa um recibo acima do limite mesmo se o timer atrasar. Sequência antiga, início concorrente, resposta do RPC durante chamada aberta e duração inválida falham fechados. Parada física precede notificação de estouro.
4. O pedido completo usa o prazo já existente de 2 s para trabalho do controlador, transporte e validação; preparar/abrir/recomeçar conserva 20 s. Esses prazos não renovam o timer do kernel nem permitem aceitar uma chamada lenta. O limite de 100 ms nunca abrangeu a soma das cinco instâncias no contrato aprovado.
5. Provas: um cálculo WASM não cooperativo é morto pelo supervisor; validação fora do kernel não é confundida com física travada; a fila continua limitada; descartar enquanto executa aguarda a parada física; hashes, seeds, física e orçamento de dados permanecem idênticos. Rodar novamente os cem recomeços nos três navegadores e tipos/regressões das bibliotecas alteradas antes de integrar.

A otimização medida do codificador permanece uma mudança independente. Ela não é a justificativa para mudar a fronteira do relógio e não modifica os limites.

## Aceite final do lote local

Os itens de investigação e correção acima ficam concluídos no escopo local após a correção da fronteira ABI, sem conservar a confirmação de início do RPC. Execução `47473052390`, fonte `ea8f24f50d0b3e6ccc139c7dc9d21158cc7782de`: 36 casos nos três navegadores sem retries, cem recomeços em cada um, WASM realmente travado, falha de carregamento, teclado/toque e isolamento. Tipos completos de Core/Sim/Client/Studio, Biome global, 129 arquivos com 2.521 testes e 521.481 verificações, sem falha ou skip, e quatro geradores aprovados. Os 37 blobs conferem. [Revisão e limites](../../qa/multiplayer/MP-32-supervisao-independente-20261205.md). As MPs inteiras e o CI geral conservam seus gates próprios.

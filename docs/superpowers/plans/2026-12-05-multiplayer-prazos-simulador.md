# MP-32/34: prazo do simulador e entrada nativa

Continuação da implementação autorizada. O lote de toque e recomeço ainda não foi aceito. Não aumentar limites, pular casos ou habilitar catálogo para contornar a falha.

## Evidência inicial

- `47460875090`, fonte `9d7368a416b6b964cb3a4d829839b8f99d79fceb`: tipos completos e 82 arquivos de regressão aprovados, 2.161 testes. Nos navegadores, os 21 casos anteriores passam; os três casos de toque e os três de cem recomeços falham.
- Ações nativas: `prepareGame2dAuthoringSession.flushInput` enviava todos os pedidos pelo canal contínuo. O SDK corretamente recusa ações discretas nesse canal. A prova com porta real e barreira de admissão mostra uma ação ausente na fonte anterior. O roteamento pelo classificador canônico corrige essa perda; aceite de navegador ainda pendente.
- Recomeços: Chromium encerrou no ciclo 36 e WebKit no ciclo 6 por `RUNTIME_BUDGET_EXCEEDED`. Não é evidência de estouro de fuel. O prazo atual inclui o caminho página → Worker → página, não apenas o passo do kernel. Firefox também encerrou sua execução antes de terminar os cem ciclos.
- Uma pausa artificial de 250 ms somente no chamador Bun não reproduziu uma falha: a resposta real do Worker chegou em 37 ms e foi consumida antes do timer. Esse experimento refuta atribuir a falha somente a uma pausa do chamador sem medir o navegador.
- Os testes não podem supor que outro corpo físico ficará imóvel ou que todo projeto tem palco 480 × 360. A prova correta compara poses nativas com o kernel usando o tamanho real do palco.

## Investigação e correção

1. [x] Reproduzir e conservar os resultados originais. Corrigir o teste das ações com uma barreira real, sem esperar por tempo arbitrário.
2. [x] Congelar uma instrumentação exclusiva de QA em `5a1d8ae83b882aa419af8ada996eb60e9b5adea6`: medir idade do RPC na página, espera na fila do Worker e duração do processamento/resposta. Nenhum orçamento foi alterado.
3. [ ] Separar os tempos das três fronteiras no RPC que efetivamente falhar. Se o processamento exceder o prazo, perfilar kernel, projeção, validação, cópia e coleta de memória. Se a espera for externa ao kernel, identificar seu dono antes de alterar a supervisão.
4. [ ] Criar um reprodutor pequeno com o kernel ou os canais reais que falhe na implementação anterior. Preservar a sequência, seeds, desempates, hashes e efeitos do replay como referência.
5. [ ] Aplicar uma correção de causa por vez. Candidatos dependem da medição: eliminar trabalho repetido comprovado, reduzir alocações comprovadas ou separar supervisão de execução da interface. Não escolher uma dessas alternativas sem evidência. Caso haja supervisor separado, ele deve possuir e encerrar o Worker de cálculo no prazo, limitar sua fila e liberar ambos em todos os encerramentos. Não depender da coleta de lixo para terminar cálculo travado.
6. [ ] Comparar antes/depois: distribuição dos tempos, memória, filas e replay. O contrato continua com 100 ms por passo e encerramento efetivo da instância em caso de travamento.
7. [ ] Qualificar cem recomeços pela fábrica salva nos três navegadores, sem ampliar prazo nem repetir só a rodada que passou. Conferir quatro documentos, cinco instâncias WASM e revogação pelo próprio reset antes da limpeza manual. Verificar também o encerramento final e a recusa de mensagens antigas.
8. [ ] Rodar tipos, geração e regressões afetadas sobre as fontes finais; revisar o diff, registrar resultados e somente então integrar. MP-30 a MP-38 continuam abertas pelas dependências do produto completo.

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

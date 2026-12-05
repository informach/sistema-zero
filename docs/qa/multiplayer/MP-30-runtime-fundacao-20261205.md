# MP-22/30: fundação protegida da execução Python

Estado: componente de C qualificado; C/D e MP-22/30 continuam abertos. Nenhuma permissão de rede, instalação de complemento nem liberação do runtime foi acrescentada.

## Composição implementada

O dono da execução agora pode preparar a partida antes do motor, instalar o namespace apenas depois de receber um controlador nativo real e revogar tudo ao terminar. O executor continua recusando a instalação quando faltam referências, checkpoint, ponto seguro do laço e descarte reais. Os instaladores dos motores ainda não entregam esse controlador. Portanto, o caminho Python completo permanece indisponível.

Os callbacks passam por checkpoint não reentrante depois da preparação do módulo ou de um ponto seguro explícito do laço do motor. Um construtor que desenha não pode disparar o evento de início antes de a variável da criança ser atribuída. Erro, saída e descarte revogam o backend sem substituir o arquivo e a linha do erro original. As observações pedagógicas existentes foram preservadas.

O backend pausa a entrega de eventos sem congelar a leitura confirmada nem perder a fila limitada. O despachante ocioso agenda uma nova tarefa, verifica a fase de novo e não entra no Python diretamente pelo listener JavaScript. Ambos ainda precisam ser conectados ao dono real do Worker na etapa seguinte.

A leitura de metadados transitórios compara os seis campos da identidade atual, o motor e a dimensão; reutiliza a captura de regras, contexto, projeção privada e hashes do SDK comum. Metadados não autorizam porta, publicação nem assinatura. Os registros de captura e o resultado são congelados e sem protótipo para não executar um `then` herdado na resolução assíncrona. Um controle negativo demonstrou a leitura indevida antes da correção.

## Provas e limites

[Qualificação final](https://github.com/informach/sistema-zero/actions/runs/47485780748), fonte `eda045aea62f289c4af71ebca37075dde0abf895`:

- Tipos completos de Core, simulador, cliente e Estúdio; formatação global de 21.500 arquivos.
- 93 arquivos isolados, 621 testes, 86.835 asserções, zero falhas. Três casos desktop pré-existentes não executados: pygame, Pygame Zero e Raylib 2D com imagens Vila/Cabana. Eles não contam como motores homologados.
- CPython 3.14.2 real executou o namespace e 15 cenários do dono do interpretador. Nesses 15, Pyodide e o controlador nativo são dublês explícitos; não comprovam a ligação no navegador.
- Chromium, Firefox e WebKit: 12 testes reais da prévia JavaScript por navegador, 36 ao todo, zero retries. Preservação do caminho existente; não é aceite do SDK Python em Pyodide. Os cem ciclos não foram repetidos nesta qualificação da fundação.
- Geradores oficiais e conferências executados no runner. Só o bootstrap Game2D mudou, por empacotar o cliente comum; o patch oficial foi aplicado. O texto do interpretador será consumido pela construção oficial do runtime, não pelo gerador de exemplos Python.

Os blobs de todas as fontes de execução foram comparados com a fonte qualificada. O recibo JSON adjacente registra os hashes, incluindo a saída do gerador oficial. A suíte canônica completa ainda precisa passar na integração.

## Próximo aceite

Faltam registro real de objetos e poses dos motores, transporte transitório no Frame/Worker, ciclo de vida e input/pausa, ligação do despachante ocioso, geração da distribuição Pyodide, aprovações explícitas e execução completa nos navegadores. Não há fallback, `sz` importável, controlador vazio nem alteração de documento para guardar tokens.

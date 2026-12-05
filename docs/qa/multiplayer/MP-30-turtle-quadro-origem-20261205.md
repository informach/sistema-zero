# MP-30: quadro real da origem Turtle

Estado: componente local revisado e qualificado. Não encerra C3/D, o controlador Python ou qualquer MP inteira.

## Componente

`TurtleNativeReferences.present(reference)` publica o quadro pendente e o metadado do ator real antes de o dono pedir a adoção ao Frame. Isso permite capturar a tartaruga com `tracer(0)`, mesmo sem um `update()` do programa. O método continua sem criar ou vincular um jogador; a referência só pode ser marcada como vinculada depois da confirmação do Frame.

O caminho lê o armazenamento verdadeiro da tela pelos descritores já capturados. Não chama getters da tartaruga, `_queue`, `_flush` ou `_update` sobrescritos pelo programa, e não despacha eventos de entrada. Os callbacks continuam na fila normal do motor. Recipientes de fila substituídos por subclasses autorais são recusados sem chamar seus métodos.

A fila e o flush anteriores foram extraídos uma vez para funções sobre o estado real. Os métodos normais delegam à mesma implementação. Permanecem os limites de bytes, pontos, texto e operações, o protocolo gráfico, a pausa, a coleta de eventos e a distribuição. Não foi criado um segundo transporte, uma tela provisória, um autor fictício ou outra física.

## Provas

- Trinta casos no CPython 3.14.2 para identidade, pose, forma, captura anterior ao autor e publicação do quadro nativo. Três casos novos verificam `tracer(0)`, ausência de getters/eventos e recusa de recipientes autorais. Reprovam contra a fonte anterior, que ainda não oferecia `present`.
- Os dois casos Bun de referências e geometria passaram. As quatro suítes CPython existentes do backend também passaram pelo wrapper Bun. São provas locais com transporte de registro, não pixels de navegador.
- Comparação independente do programa individual antes e depois: 800 pontos, preenchimento, arco, carimbos, atualização, limpeza e encerramento produziram os mesmos 16 pedidos e 280.937 bytes. SHA-256 `18df2e826ef04be1c31cc88c33f0757392c7a48eb408c8f27a80806f865814d5`. A comparação ocorreu no mesmo Windows/CPython, sem alegação de ganho de desempenho ou resultado em outro sistema operacional.

A fonte congelada `ecffcaf13bd5a14cdf3127d62dc5999ef40da501` está na qualificação [47513796459](https://github.com/informach/sistema-zero/actions/runs/47513796459): geração oficial, regressões Turtle, contratos, imagem real do sandbox, distribuição Python e missões/health no contêiner sem rede. A rodada terminou com sucesso: 96 testes Bun, zero falhas ou pulos, 33 casos de missão e quatro de health no Pyodide real, geradores e contratos oficiais e Biome em 22.683 arquivos. Os quatro blobs de código foram comparados com a árvore qualificada antes do commit. Não foi repetido o typecheck completo, pois o único arquivo TypeScript alterado ajusta a contagem literal do subprocesso; as APIs TypeScript não mudaram.

## Limite

A publicação do quadro ainda não está ligada a um controlador instalado pelo interpretador ou ao bootstrap Worker/Frame. A guarda da extensão permanece fechada. A prova no Pyodide desta rodada verifica a preservação do motor individual e das missões, não um SDK Multiplayer instalado. Nenhum runtime foi publicado, e nenhum banco compartilhado foi acessado.

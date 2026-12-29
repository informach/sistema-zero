# MP-34: documento clássico e apresentação nativa

O componente de preparação do documento está conferido. A MP-34 e as MP-30 a MP-38 continuam abertas. A prévia completa, com quatro programas salvos ligados às suas participações reais, ainda precisa de aceite.

## Comportamento

A própria fábrica registrada por `PreviewIframe` descarrega edições e grava o projeto antes de pedir a preparação Multiplayer. A preparação recebe uma cópia normalizada pelo leitor canônico, incluindo formato 3. Trocar projeto, permissão ou geração de escrita revoga o pedido; uma execução recebida depois da revogação é encerrada.

A receita usa `buildJavaScriptClassicDocument`, com os mesmos controles de CSP, integridade, fontes, imagens, metadados, sons e arquivos extras. O bootstrap oficial é um script clássico bloqueante antes dos scripts autorais. A API pedagógica existe já no cabeçalho; o registrador privado sai antes do programa. Funções globais e manipuladores HTML continuam funcionando. O pacote gerado tem 444.706 caracteres, sem imports externos, dentro do limite de 450.000.

A apresentação nativa lê dimensões já preparadas sem criar um palco no cabeçalho. Uma fase privada do motor prepara poses antes da simulação da criança e desenha réplicas depois dela, uma vez por quadro físico. Ela usa o scheduler existente, não registra um bloco de quadro da criança. Sozinha, não avança os ticks da simulação individual. A pausa da criança mantém a apresentação disponível. Descartes e erros cancelam a fase; liberar uma inscrição antiga não apaga a substituta.

A criação implícita do palco aguarda o corpo e o fim da análise do documento. Depois usa o caminho normal do motor para adotar o canvas existente. A ponte conserva as posições canônicas e recalcula apenas sua projeção quando o palco muda de tamanho.

## Achados corrigidos

1. O primeiro estado chegava no cabeçalho e `stageWidth()` criava um canvas desconectado. A execução `47408293339`, SHA `6ec5a71ceead8bd4eff5c06a0f9bfb67dd9e3f3c`, reproduz no Chromium `connected=false` e `sameCanvas=false`, com o SDK já disponível. A correção usa métricas privadas opcionais e a fase oficial de apresentação.
2. O loop da ponte era registrado antes do programa. O `clear()` autoral apagava suas réplicas. A nova fase desenha depois dos callbacks autorais. Os pixels das quatro entidades confirmadas são conferidos antes e depois do redimensionamento.
3. Esperar só a existência de `body` era insuficiente. O Chromium podia apresentar enquanto o parser ainda não tinha encontrado o canvas autoral, criando dois canvases. A execução `47412103680` registra esse defeito. A prova focada foi ampliada para `readyState=loading`, falhou antes da correção e passou depois; a criação implícita agora aguarda o término do parsing.
4. A fábrica usava o saneador legado, que recusava o formato 3. O teste com o leitor real reproduziu `migration-required` dentro da fábrica. Agora o caminho usa `prepareEditableStudioProject` e constrói o documento a partir daquela cópia normalizada.
5. Faltavam metadados das imagens. Com compilador, kernel e Worker reais, o teste recebeu a imagem e perdeu animação/caixa de colisão no script de assets. Agora as funções canônicas montam todos os manifestos desse caminho. O mesmo teste confere a cópia original intacta, a revogação síncrona e a continuidade da sala depois de encerrar a execução.

Nas primeiras provas de navegador, o teste também confundia coordenadas lógicas com pixels do backing store. As amostras passaram a considerar a escala real do canvas; o tamanho lógico é lido pela API do motor. A comparação continua exigindo a cor e a posição previstas. Um argumento obrigatório ausente no teste foi corrigido após o typecheck.

## Aceite congelado

- SHA: `ea7116af308244827f2fb7df0d10a254cfcc4499`.
- Execução aprovada: https://github.com/informach/sistema-zero/actions/runs/47414184806
- Tipos completos do Estúdio: aprovados.
- Nove arquivos focados, um processo por arquivo: 135 testes e 846 asserções, sem falhas. Incluem a prévia montada, gravação, revogação por geração de escrita, script preparado, composição nativa com kernel e o orçamento do pacote inicial.
- Regressão dos motores Jogo 2D: 3.337 testes em 120 arquivos, 60.603 asserções, sem falhas. O filtro do Bun cobre também o Jogo 2D Avançado. Os 31 casos focados da porta nativa estão incluídos neste total.
- Navegadores: seis casos da receita clássica e 12 da porta nativa, todos aprovados em Chromium, Firefox e WebKit. Conferem canvas conectado, API no cabeçalho, globais, clique real, pixels confirmados, redimensionamento, ordem de desenho, pausa e os cem reinícios nativos por navegador.
- Nove verificações oficiais de arquivos gerados e Biome: aprovadas.
- Motor individual: SHA-256 `8a9bccb260de8ffc03200e48c182cd2060c0540fcfbd0df5826d4df1e4162987`, idêntico ao anterior. Doze receitas comuns foram executadas contra os montadores anterior e atual e produziram exatamente os mesmos bytes, incluindo módulos, fontes, assets, armazenamento e inspeção.
- Geração oficial: patch SHA-256 `dff124e51a081491f41f02bccb578b32645d9bb59926bc9e3b9eb8a596bd27cd`, somente `packages/studio/src/modes/pro/runtimeDeclarations.generated.json`. Hash, contrato e escopo conferidos antes da aplicação. Os 31 caminhos de produto e saída gerada foram comparados aos blobs congelados mais o patch oficial, sem diferença. Esta documentação foi acrescentada depois da conferência das fontes.

## Próximo aceite

A prova da receita clássica usa estado inicial real do kernel e o documento real em um iframe opaco. Ela ainda não abre a ponte de transporte do jogo nem a sala online. A prova da fábrica usa Worker e compilador reais; o inventário do motor é a fixture local do teste. As provas da prévia montada cobrem gravação e revogação antes da entrega da execução.

Faltam o percurso positivo da prévia montada para quatro participações, os 31 nomes autorais no programa executado, teclado/toque, privado, reinício autoral e troca de contexto pela janela real. A revisão desse percurso deve conferir também a ordem estável entre réplicas nativas e sintéticas e os canais de captura/observação.

Pro, materiais regionais, demais motores, módulo Python e recibos de publicação continuam nas etapas correspondentes. A implementação recusa os dois primeiros explicitamente neste caminho. As dependências de servidor, reconexão, fim do direito e homologação continuam abertas. Nenhuma ativação no catálogo, migração, banco compartilhado ou deploy neste lote.

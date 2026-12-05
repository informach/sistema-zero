# MP-30: bootstrap nativo Turtle entre anfitrião, Frame e Pyodide

Estado: componente fechado, revisado e qualificado para integração. Os SHAs incorporados estão no repasse de encerramento. Este recibo descreve o fechamento do componente, sem encerrar a MP-30 ou qualquer MP-31 à MP-38. Não houve ativação de catálogo, publicação de runtime, banco compartilhado, merge em staging/main ou deploy.

## Contrato entregue

O anfitrião fornece uma capacidade privada, capturada pela geração do controlador, separada do documento e do snapshot. Somente depois do hello autenticado e dos metadados íntegros do artefato a sessão prepara uma participação concreta. A identidade inclui projeto, revisão e manifesto. Um runtime antigo é recusado antes de chamar a fábrica de participação. A feature `python-multiplayer-turtle-v1` informa suporte concreto do código; não concede vaga, assinatura ou aprovação comercial.

A sessão transfere uma terceira porta externa da sala, separada das portas de controle e recursos. Frame valida motor Turtle, complemento na versão exata, regras/declarações, identidade e apresentação limitada. Conserva o estado confirmado e o renderizador real. O supervisor só recebe sua fábrica privada e só transfere as duas portas internas ao Worker depois do boot do Pyodide. O bootstrap protegido de recursos permanece com uma única porta de recursos.

No interpretador o namespace já qualificado é instalado antes do programa, com o dono concreto. O caminho usa o controlador e a adoção nativa anteriores, não um segundo simulador ou um desenho genérico. O vínculo leva a forma real da tartaruga, e a posição do kernel volta ao objeto Python antes dos callbacks. A pausa chega à entrega dos callbacks e aos controles. O aviso de término da fonte revoga o Worker antes da resposta gráfica continuar o programa.

A apresentação manual antiga é recusada quando há dono nativo. Se uma preparação termina depois de Parar, ela fecha a capacidade recebida sem transferir ou anexar a porta. Mudança da capacidade capturada, abort, erro e descarte liberam recursos. Metadados avulsos, getters e um motor/complemento diferentes não preparam uma partida.

## Revisão e arquivos gerados

A revisão conferiu cancelamento entre awaits, identidade após captura, encerramento de portas ainda não transferidas, participação devolvida tarde, troca da capacidade por geração, exclusão do segundo dono de apresentação e ordem de revogação antes da resposta gráfica. Os testes de sessão usam um transporte/participação de teste explícito; a prova do navegador usa os canais e executores reais.

O novo enum de suporte Python participa dos bytes do carregador de cenários. A primeira conferência encontrou o gerado antigo. Foram usados somente os geradores oficiais de `scene3d-runtime` e do perfil de validação, incluindo o playtest Python. A conferência Linux posterior passou sem regenerar nada. A imagem deve ser reconstruída antes de qualquer publicação futura.

## Evidências

- [47536924585](https://github.com/informach/sistema-zero/actions/runs/47536924585), fonte `64405bd68`: tipos completos Core/Estúdio/runtime/cliente, formatação, testes nativos, build e regressões individuais aprovados; workflow reprovou por artefato 3D gerado antigo. Não é um CI verde.
- [47538561382](https://github.com/informach/sistema-zero/actions/runs/47538561382), fonte `13dd2c629`: os três jobs de produto `native`, `types` e `runtime` passaram. Grupo nativo registra 42 processos Bun, 613 testes, zero falhas, com o kernel qualificado e as conferências oficiais. Tipos completos dos quatro pacotes e Biome global aprovados. O job de navegador falhou antes de executar o produto por caminho do CLI no roteiro QA; a árvore final foi conferida nos ensaios seguintes.
- Essa imagem executou 33 missões individuais e os quatro controles de saúde do Pyodide sem rede, com os resultados esperados, incluindo recusas negativas. A distribuição oficial tem 129 arquivos e SHA `3bd761a7d37fad0100ad5ae598563517ba9970db0611d44bafc096f0edf00163`.
- [47540227425](https://github.com/informach/sistema-zero/actions/runs/47540227425), fonte `f711cebc9`: prova Chromium com Pyodide real aprovada, zero retries, 5,0 segundos no caso e 13,7 segundos no runner. Receita oficial de 129 arquivos, mesmo SHA da imagem/ensaios individuais acima; a release explícita de QA tem SHA `c4a8be08fe99c54da5fd44bae38d18df0f6bc415e38d2cb4b9be3e8557809071`. A configuração permanece própria e não foi adicionada ao gate canônico. O typecheck completo do Estúdio nessa fonte final passou; o job depois reprovou apenas a configuração auxiliar de tipos fora do pacote. [47540451267](https://github.com/informach/sistema-zero/actions/runs/47540451267), fonte `af567088c`, aprovou a configuração explícita do Playwright e o Biome global, com os mesmos 27 blobs finais. A rodada `47540227425` permanece globalmente reprovada; os resultados por passo e o ensaio complementar são o recibo desta composição, não um CI canônico verde.

A prova do navegador usa um único Frame físico Pyodide e quatro participantes reais no kernel local, com cinco instâncias WASM. O programa Python, compilado pelo compilador real, cria quatro `turtle.Turtle`, cada uma com cor que não existe na paleta genérica do anfitrião. O teste exige os quatro desenhos pelos pixels, consulta `sz.my_player` e `sz.player_count`, comprova que controles de outro jogador são recusados, move só a própria tartaruga com teclado real e compara o `xcor` retornado por um callback Python à posição confirmada. Parar deve remover o iframe e encerrar todos os Workers observados.

## Tentativas de QA e limites

A tentativa `47538794056` rejeitou a configuração da bancada porque ela não declarava o campo `runtime.features` fornecido pelo servidor. A bancada foi corrigida com schema fechado. A tentativa `47539201925` chegou a quatro vínculos reais, recusa de controle alheio e poses Python corretas, mas a câmera com zoom 2 cortava o quarto desenho no quadro de teste. O quadro passou a ter largura suficiente. A tentativa `47539714092` passou nos pixels e no movimento, mas a bancada leu a posição antes do seu passo assíncrono de confirmação terminar. Agora há confirmação explícita da bancada antes da comparação, sem alterar o produto, sua tolerância ou o kernel.

A rodada `47540084221` foi cancelada ainda no preparo ao conferir que a bancada usava a receita padrão menor do construtor. O ensaio final usa `PYTHON_RELEASE_BUILD_OPTIONS`, a mesma receita oficial de publicação, não o artefato menor de 126 arquivos. A aprovação explícita usada pelo servidor de provas é exclusiva de QA e não ativa o catálogo. A configuração auxiliar de tipos de `47539812436` procurava `vite/client` a partir do `.cache` da raiz; o ensaio auxiliar seguinte fica sob o pacote real do Estúdio, sem suprimir tipos. Essa falha de orquestração não é classificada como aprovação.

Este componente não prova quatro Frames reais, três navegadores, modos Código/Ponte/Blocos pela UI, toque, privado genérico, cem ciclos, a entrada do editor por revisão salva, publicação ou autoridade do servidor. O teste fica numa configuração Playwright própria; sua inclusão no gate canônico ainda pertence à integração. A opção privada do componente de prévia está disponível ao anfitrião, mas nenhum consumidor do editor foi ativado por este lote. Os demais motores Python continuam recusados sem porta concreta.

Os 27 blobs finais foram comparados exatamente com `f711cebc9603e2173d819f2659dc47c2f22e3b42` antes do commit. O [recibo legível por ferramenta](MP-30-turtle-bootstrap-pyodide-20261205.evidencias.json) conserva os hashes, os ensaios e os limites. As fontes de execução são as mesmas dos jobs nativos e da imagem em `13dd2c629`; só os arquivos da bancada foram corrigidos depois. Nenhum workflow de QA é incorporado como código de produto.

## Continuidade

Conectar o anfitrião real do editor à revisão salva e à capacidade transitória, com revogação por troca de projeto/revisão/escopo. Fechar os aceites restantes de Turtle e depois das portas dos demais motores. Aprovar e publicar a distribuição apenas pelo processo próprio. Ver `REPASSE-MP30-MP38-20261205.md`, o plano SDK Python e a matriz global antes de marcar tarefas inteiras.

# MP-10: prontidão atômica do processo nativo de teste

Data: 30/11/2026. Correção da infraestrutura de teste, encontrada durante a regressão de MP-13. Nenhum código produtivo do Worker, dado de cliente ou serviço externo foi alterado.

A suíte completa encontrou `SyntaxError: Unexpected end of JSON input` em um ensaio de autoria, durante a preparação do runtime nativo. O produtor escrevia `ready.json` diretamente; o consumidor esperava a existência do arquivo e o interpretava como JSON. Existir não garante que a escrita tenha terminado.

O mecanismo foi reproduzido no sistema de arquivos real: depois de abrir/criar o destino, antes de publicar seus bytes, a existência era verdadeira e o parser recusava o conteúdo vazio. O teste de regressão usa Node nativo e um writer real com barreira entre criação e escrita, sem sleep para tentar acertar a corrida. Com a publicação direta, o teste falhou porque o sinal estava visível enquanto seu JSON ainda estava incompleto.

O produtor agora escreve `ready.json.pending`, fecha a escrita e renomeia para `ready.json` no mesmo diretório. O marcador final só aparece completo. O writer controlado existe apenas na infraestrutura de teste. Não há retry de parser, aumento de timeout ou retorno de sucesso falso. O descarte do rig conhece o arquivo pendente e só limpa depois de confirmar a retirada do processo proprietário.

Após a correção, o teste nativo passou com quatro asserções e confirmou o encerramento do processo. A suíte completa de Multiplayer passou com 124 testes, zero falhas, 588 asserções, 20 arquivos, no conjunto de trabalho que inclui a leitura financeira em revisão. A releitura isolada do ensaio original, antes da correção, havia passado: isso não foi contado como correção da corrida.

Recibos locais: `.cache/mp13-native-readiness-red.log`, `.cache/mp13-native-readiness-green.log`, `.cache/mp13-proof-reader-multiplayer-all.log`, `.cache/mp13-proof-reader-multiplayer-reviewed.log` e `.cache/mp13-ready-marker-reproduction.ts`.

O projeto completo de tipos dos testes Multiplayer passou depois de incluir os arquivos novos. Biome conferiu os cinco arquivos de código/teste sem mudanças, avisos ou erros; `git diff --check` passou.

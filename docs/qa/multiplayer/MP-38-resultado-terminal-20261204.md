# MP-38: resultado estável no Mundo 3D

## Achado e correção

A regra da fixture `chegada` emitia `result` enquanto um avatar tocasse a chegada. O teste anterior parava no tick do vencedor, escondendo duas falhas: o tick seguinte tentava encerrar de novo a rodada, e duas chegadas simultâneas tentavam encerrá-la duas vezes dentro da mesma repetição. O kernel recusava a regra e a sala falhava com `RUNTIME_BUDGET_EXCEEDED`.

Ambas as regressões foram executadas antes da correção e falharam. A condição agora consulta a primitiva existente `round-finished`, tanto antes da ação quanto dentro da repetição. Na chegada simultânea, a ordem canônica dos jogadores define um único vencedor. A sala continua avançando os ticks e mostrando o mesmo resultado por mais sessenta ticks.

Não foram alterados Rust, WASM, física, orçamento, tratamento de erros ou semântica de encerramento do kernel. O defeito estava na regra escrita na fixture; uma tentativa inválida de repetir `result` não passou a ser aceita pelo kernel. O achado relatado pela MP-39 continua separado, sem alteração na worktree externa.

## Verificação

- Regra antiga: os dois casos novos falham com o kernel qualificado.
- Regra corrigida: ambos passam, 23 asserções.
- Arquivo completo `world3dKernel.test.ts`: 24 casos, 870 asserções, nenhuma falha, 38,68 segundos. Inclui os três modos, híbrido, privacidade, revisão antiga, terreno, rede ruim, respawn e conciliação nas quatro janelas.
- Compilador Mundo 3D: seis casos, 26 asserções, nenhuma falha.
- Biome dos dois arquivos alterados e `git diff --check`: sem erros.

Logs locais: `.cache/mp38-post-result-red.log`, `.cache/mp38-simultaneous-result-red.log`, `.cache/mp38-result-guard-green.log`, `.cache/mp38-post-result-full.log` e `.cache/mp38-post-result-compiler.log`.

Os quatro grupos globais de tipos do CI `47251263358` passaram no checkpoint anterior `3f6f6a71c`. Essa evidência não inclui estes dois testes alterados. O CI integral ainda estava rodando ao registrar esta revisão. Não houve deploy ou escrita em banco compartilhado. A MP-38 permanece aberta para o aceite online e as dependências registradas no plano.

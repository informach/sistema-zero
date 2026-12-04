# MP-36: abertura do módulo no navegador

## Falha comprovada

O CI `47236861252`, SHA `34eb7d579`, reprovou o grupo Chromium 2. No Jogo 3D, a abertura não avançava o tick; os ciclos registraram `PresentationError: O projeto ainda não tem uma cena 3D viva`. Os demais adaptadores do grupo passaram. Os logs e traces foram obtidos do artefato `studio-playwright-chromium-2`.

A janela do navegador inseria um módulo e retornava de `run()` antes de sua execução. A sala esperava apenas um timer de zero milissegundos após criar as quatro janelas. Isso não é uma garantia de execução de módulo. O Bun usa uma fábrica síncrona e por isso não reproduzia a demora do carregador.

## Correção e prova

- `Game3dWindow.run` admite execução assíncrona e a sala aguarda sua conclusão em cada janela antes de devolver a partida.
- O iframe aguarda os eventos load/error do módulo real, tanto no runtime quanto no projeto. O módulo do projeto que termina sem cena é recusado.
- O recomeço no ensaio aguarda o evento oficial restart do runtime, com a cena vigente viva. Saiu a repetição de timers que podia terminar sem verificar a cena.
- O teste novo injeta latência controlada no carregamento do projeto. Reprovou no código anterior por devolver quatro cenas ainda não criadas. Passa com a espera correta.
- Outra negativa prova que falha assíncrona do segundo projeto limpa as cenas já criadas e devolve os listeners ao patamar original de cada janela, sem confundir listeners do runtime com os da ponte.

Rodada local: os 38 testes existentes de ponte/kernel passaram; os dois novos passaram após ajustar a expectativa da fixture para o número original de listeners. A primeira expectativa incorreta pedia zero, incluindo handlers do próprio motor que sobrevivem enquanto existe o documento. Não houve alteração de physics, kernel, watchdog, tempo limite do CI ou runtime do motor.

Navegador no runner remoto e tipos globais ainda pendentes para este SHA. Não é aceite integral da MP-36, cujo restante continua no plano normativo.

# MP-32: revisão da preparação do kernel

Estado: correção e regressões locais conferidas. A confirmação do caso observado no WebKit de macOS depende da nova rodada do CI. A MP-32 continua aberta pelas integrações de servidor, host e SDK e pela adequação Família/Kids.

## Achado

O CI `47230019373`, em `bf03b101f`, reprovou o caso de entrada na janela segura nos três ensaios do WebKit. O trace do artefato `studio-playwright-webkit` mostra o supervisor encerrando o Worker com `RUNTIME_BUDGET_EXCEEDED`. A última observação tem tick 18, jogadores 1/2/3 e a visão do terceiro ainda sem previsão. O teste esperava a visão privada da própria vaga, sem encontrá-la após o encerramento.

O controlador já cria a previsão tardia fora da operação de tick, mas a criação executa no mesmo Worker e `instantiateKernelArtifact` compilava o mesmo binário em toda instanciação. Essa preparação concorre com as respostas sujeitas ao watchdog. O caso isolado passou no Windows antes da mudança, portanto não se apresenta esta máquina como reprodução determinística da falha de macOS.

## Mudança

`prepareKernelArtifact` captura os bytes antes da primeira espera, calcula seu SHA-256 e compartilha a preparação concorrente do mesmo artefato. Há somente uma entrada de cache, substituída quando o conteúdo muda. Módulos com imports de capacidades do host continuam recusados; falhas de compilação são propagadas e retiram somente a entrada correspondente.

Somente o código compilado é reutilizado. `instantiateKernelArtifact` continua criando uma instância e uma memória próprias, conferindo todas as funções, versão, dimensões e memória fixa da ABI. Não são guardados instâncias, previsões, snapshots ou dados privados nesse cache. Uma troca de artefato pode exigir compilação nova; não há promessa de cache ilimitado.

O watchdog continua em 100 ms. Não foram alterados testes, timeout, retries ou condição de sucesso do navegador. Não houve mudança do kernel Rust, da física ou dos bytes WASM qualificados.

## Provas

- O arquivo com cinco testes novos reprovou antes da implementação por ausência da preparação compartilhada. Os casos conferem identidade do módulo em concorrência, independência real das memórias, captura do input, limite de uma entrada e recusa de imports. Com os testes existentes de ABI/captura: 11 aprovados, 30 asserções.
- Pacote do kernel completo: 55 aprovados, zero falhas, 46.087 asserções em oito arquivos. Tipos globais do pacote aprovados.
- Cliente completo: 12 aprovados, 3.425 asserções; tipos globais aprovados.
- Simulador, um arquivo por processo: controlador 18, revisão 9, painel 6, paridade 6, cliente Worker 16 e transporte 10. Todos aprovados. Os cenários incluem cem recomeços, vinte criações/descartes, os três modos, híbrido, privacidade e rede ruim. O teste do Worker continua provando o encerramento no prazo externo.
- Entrada tardia no WebKit local: cinco repetições aprovadas, processos de teste separados. Isso não substitui o caso de macOS no CI.
- Pacote inicial do Estúdio: teste aprovado, 53 asserções, mantendo os limites existentes.
- As nove conferências oficiais de geração passaram, incluindo o portátil de Molda Cenários. Nenhuma geração adicional foi necessária pela preparação compartilhada.
- Kernel qualificado preservado: SHA-256 `c10a1c5186323f3a1cd22d8810d0d3872519254af9347916c6f775a8361c56c6`, fonte `8e4d1b8af36d6bad2686e83370b231b53e7eb9be9a6bd0921e41ed4b5c431893`, 4.750.685 bytes.
- Biome integral: saída zero em 22.016 arquivos, 443 avisos e 615 informações preexistentes. Sem supressão desses diagnósticos. O plano conserva 64 tarefas e 173 links verificados, sem erro.

## Revisão

A captura ocorre antes do hash; uma mutação externa não altera a chave ou o módulo preparado. Pedidos concorrentes compartilham o mesmo promise, e uma rejeição antiga não apaga uma entrada mais nova. O cache não completa identidade, autoriza execução, altera direitos ou compartilha memória de partidas. Os testes escrevem numa memória e conferem que a outra permanece intacta, sem mock de WebAssembly ou API criada apenas para testes.

Os resultados locais permitem enviar a mudança para a próxima qualificação. O aceite da falha de macOS e o aceite global ainda dependem do CI no novo SHA. Nenhum deploy ou banco compartilhado foi acessado.

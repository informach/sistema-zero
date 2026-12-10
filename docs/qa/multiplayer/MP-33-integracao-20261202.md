# MP-33 e trecho da MP-34: revisão da integração

Data: 02/12/2026. Frente principal: `feat/multiplayer-completo-20261129`, sobre `762cc0547`. Os oito commits da entrega externa foram incorporados sem conflito. A worktree externa foi somente lida.

| Entrega | Frente principal |
| --- | --- |
| `84baaab11` | `28388a693` |
| `2d5665217` | `14fdfbff2` |
| `96f021a69` | `6455a9986` |
| `39a581b32` | `16ca3ef05` |
| `5e653cd08` | `5e99735ac` |
| `1122f0b47` | `48041aad3` |
| `a2c309b34` | `8d4e5c172` |
| `83ac874e0` | `737193056` |

## Correções

| Caso | Comportamento encontrado | Correção |
| --- | --- | --- |
| Seleção vazia ou desconhecida | O harness aprovava uma execução sem cenários e ignorava nomes não encontrados | Seleção exige cenários existentes no modo; falta ou nome desconhecido reprova `checks-complete` |
| Movimento entre ticks | Pressionar e soltar antes da coleta substituía o movimento pela parada | Um pulso ocupa um tick e a parada fica para o seguinte |
| Pausa com pulso pendente | A primeira correção do pulso ainda podia mover depois de pausar antes do tick | Pausa cancela o pulso, conservando a parada |
| Preparação de assinaturas | Falha na segunda assinatura deixava a primeira ativa e o adaptador indisponível para nova tentativa | Assinaturas são adquiridas individualmente e desfeitas no erro |
| Observador com erro | Exceção de um observador interrompia descarte/listeners do motor | Observadores têm tratamento individual; descarte é marcado antes da notificação |
| Falha de attach | A preparação acontecia fora do tratamento de erro e deixava quatro janelas preparadas | Preparação abortada fecha a partida e libera suas janelas; cenário recebe reprovação estruturada |
| Identificador herdado | `toString` passava na validação do identificador de motor | Catálogo exige propriedade própria |
| Caminho com sinal de igual | `--out=relatorio=a.json` perdia a segunda parte do nome | Separação ocorre apenas no primeiro sinal de igual |
| Runner sem modos | A lista vazia produzia aprovação pelo `every` vazio | Aprovação exige pelo menos uma evidência |
| Par público/privado incoerente | Os dois parsers validavam seus objetos separadamente | Tick, revisão e época precisam corresponder; entidades privadas pertencem ao destinatário |
| Replay da reconexão | O número de ticks dependia da duração da compilação da previsão | A reconexão avança quatro ticks fixos e a preparação restante aguarda sem alterar o replay; conserva o teto anterior de seis segundos |
| Encerrar durante avanço | `close()` descartava a sala antes de um avanço pendente terminar e este rejeitava com `DISPOSED` | Avanços e encerramento compartilham uma fila; fechamento é idempotente e a página ignora callbacks da partida já encerrada |
| Segunda reprodução | Falhas só no replay eram descartadas quando os hashes coincidiam | As reprovações da segunda execução entram no relatório e também reprovam o determinismo |

Os casos comportamentais foram exercitados antes e depois das correções. Recibos: `.cache/mp33-review-red.log`, `.cache/mp33-cycle-pause-red.log`, `.cache/mp33-runner-red.log`, `.cache/mp33-state-red.log`, `.cache/mp33-reconnect-red.log`, `.cache/mp33-live-close-red.log`, `.cache/mp33-replay-checks-red.log` e `.cache/mp33-review-green.log`. A nova suíte tem 16 casos. O último usa uma assinatura esquecida somente na segunda reprodução e demonstrou a aprovação indevida anterior, sem alterar os hashes.

## Amostra histórica sem réplicas

A ocorrência relatada pela sessão externa ainda não teve causa confirmada. Não foi tratada como corrigida por simplesmente repetir os ciclos até passarem. O harness agora inclui a validação das próprias amostras nos checks exportados: número positivo e estável de entidades, quatro contagens de réplicas correspondentes, listeners estáveis e cinco instâncias do kernel. Uma amostra inválida reprova o relatório e conserva o número do ciclo e as contagens na mensagem.

Um teste negativo do novo verificador usa uma amostra com oito entidades e zero réplicas nas quatro janelas e exige reprovação. Isso prova a detecção; não reproduz a causa do incidente anterior.

## Contratos e fronteiras

`ConfirmedEffect` permanece um alias do `KernelEffect` canônico. O contrato de apresentação e os dez aliases de bridge ficam no Estúdio, dono indicado no §7.1 do plano. Não houve mudança de contrato do Core, física, kernel, financeiro ou direitos.

O harness local conhece o Jogo 2D. Os bridges e observações dos demais motores serão integrados com seus adaptadores reais; não há registros fictícios de suporte. `scope: local` continua obrigatório. Resultados locais não geram `adapter-support.json` assinado nem liberam o catálogo.

O teste de navegador permanece no grupo Chromium que barra o merge e passa a integrar também Firefox e WebKit. Os três usam o kernel qualificado preparado no CI pela MP-32. A identificação do navegador no relatório vem do projeto de teste; Firefox/WebKit não são rotulados como Chromium. Medidas CDP são exclusivas do Chromium e ficam indisponíveis nos outros dois, sem simular números.

## Paridade entre ambientes

A primeira comparação da integração encontrou dez divergências, todas na reconexão. Não eram evidência de outro kernel: o harness avançava mais ticks enquanto a previsão compilava em cada máquina. Um teste que acrescenta 80 ms à quinta criação de previsão, mantendo a implementação real, reproduziu a diferença. Com o replay fixo, os 114 hashes de kernel e apresentação coincidem entre Bun, Chromium, Firefox e WebKit.

O relatório `MP-33-integracao-paridade.json`, o runner `MP-33-integracao-runner.json` e os três `MP-33-integracao-<engine>-evidencias.json` preservam a comparação. É paridade local com o kernel; servidor real e recibo assinado continuam pendentes.

## Gargalos da regressão global

Duas guardas antigas percorriam milhares de fontes com leitura serial. `loadWorkspaceState.test.ts` excedeu cinco segundos também isoladamente; passou em 844 ms após usar até 16 leituras concorrentes. `publicTheme.test.ts` excedeu o prazo no grupo completo, embora passasse sozinho. A mesma limitação de concorrência foi aplicada sem alterar seleção de arquivos, predicados, asserções ou prazos.

Dois testes de componentes falharam em processos agrupados: o arquivo completo da prévia passou com 50 testes e o de importação também passou sozinho. Os testes de componentes passam a ter um processo por arquivo, pois usam documento, stores, mocks e timers compartilhados no Bun. A descoberta mantém 1.043 arquivos, agora em 278 processos. Não se atribui a falha a uma variável específica sem prova; nenhum código de produto desses componentes foi alterado.

A falha de prévia também produzia um dump muito grande do Happy DOM. Duas comparações de identidade/nulidade passaram a comparar booleanos equivalentes, preservando as asserções e limitando a mensagem. A execução com esse dump foi interrompida, assim como uma inspeção auxiliar de processos que ficou em loop. Nenhum processo de outra sessão foi encerrado.

## Verificação

- Base integrada, antes das correções: contrato 4, bridge 9, adaptador 1, harness 8 e ciclos 1, todos aprovados. Recibo `.cache/mp33-baseline.log`.
- Casos da revisão após as correções: 16 aprovados, 40 asserções; `.cache/mp33-review-green.log`.
- Navegador: 12 casos aprovados nos três motores em `.cache/mp33-browser-final.log`. Após as correções de replay e fechamento, os grupos afetados foram repetidos: três aprovações em `.cache/mp33-browser-replay-final.log` e três em `.cache/mp33-browser-live-final.log`. Cem recomeços e dez encerramentos em cada navegador, sem reaproveitar a checagem de um engine para outro. O kernel e os runtimes são reais; não é teste em dispositivo físico.
- Runner documentado aprovado nos três modos: `.cache/mp33-runner-current.log`. Tipos globais do Estúdio aprovados no código final: `.cache/mp33-studio-types-final5.log`. Conferências `check:pro-engine-copies`, `check:pro-runtime-declarations` e `check:validation-profile` aprovadas sem alterar gerados.
- Suíte completa do Estúdio: **13.198 passaram, sete pulados, zero falhas**, 442.572 asserções, 1.043 arquivos e 278 processos. Recibo `.cache/mp33-studio-full-accepted3.log`, saída zero. A descoberta conserva todos os arquivos; não houve exclusão de casos nem aumento de prazos.

## Continuidade

A sessão externa pode avançar no bridge/adaptador local da MP-35 em branch própria a partir de `83ac874e0`, sem alterar o contrato e o harness comuns enquanto esta revisão está em andamento. A integração desses arquivos e de qualquer correção de API fica nesta frente.

A entrega local da MP-35 foi recebida ao encerrar esta conferência. Seu achado de reenvio contínuo do movimento também precisa ser aplicado ao Jogo 2D; fica registrado para a revisão conjunta seguinte, junto da extração da base e da generalização do runner. Este checkpoint não declara essa correção já implementada. O próximo escopo independente proposto à sessão externa é a ponte local da MP-36.

MP-33 e MP-34 continuam parciais. Faltam servidor e confirmação durável (MP-18), ponte/SDK/prévias reais (MP-21/22), os demais motores, os alvos Pro/export e a homologação assinada. Mudança de fase, respawn e proteção contra movimento local de sprites compartilhados ainda exigem o aceite completo da MP-34. A correção do pulso não homologa todos os controles de toque e gamepad.

Nada foi enviado ao remoto, publicado ou gravado em banco. O total de tarefas integralmente aceitas continua em 10 de 64.

# MP-32: revisão e integração local em 02/12/2026

Branch principal: `feat/multiplayer-completo-20261129`, sobre `579e132b7`. A entrega externa foi incorporada sem conflitos: `3791e86e4`, `a42f93fd4`, `7c2bb0977`, `4e6dcea9c`, `e72958d0c`, `1446efcae` e `731ce71b9` correspondem a `7819c4ac2`, `0dbacc5fb`, `01a2e9494`, `0e7394f2c`, `005f2663a`, `d80f4b7c0` e `55d86f842` nesta frente.

Escopo: controlador e transporte locais, Worker supervisionado, painel isolado, testes e preparo do kernel no CI. Nada foi enviado ao remoto, publicado ou gravado em banco. A MP-32 inteira continua aberta.

## Achados corrigidos na integração

Cada caso comportamental novo foi reproduzido antes da correção. Os recibos locais preservam o ciclo de falha e aprovação.

| Caso | Falha reproduzida | Correção |
| --- | --- | --- |
| Participação reutilizada | Uma visão antiga lia e assinava o novo ocupante da mesma vaga | A capacidade fica vinculada ao objeto da participação, além da geração da rodada |
| Saída antiga | `leave()` de uma visão anterior ao reset retirava um jogador da rodada nova | Saída da visão passa pela mesma conferência de participação |
| Saída enfileirada | A participação era válida ao pedir a saída, mas outra pessoa ocupava a vaga quando a fila executava | Conferência ocorre dentro da operação serializada que altera a vaga |
| Duplicatas de controle | A fila de 64 chegava a 65 entradas | Duplicatas físicas também respeitam o teto |
| Reenvio sem limite | Mil reenvios do mesmo pedido geravam 1.001 mensagens | Um pedido lógico aguarda uma vez no transporte/backlog; uma repetição posterior pode alcançar a deduplicação finita do kernel |
| Corpo de reenvio | O mesmo identificador podia mudar de ação enquanto estava pendente | Ação, entidade e valores ficam imutáveis; a revisão observada pode ser atualizada explicitamente, como nos replays oficiais |
| Pausa durante lote | Depois de pausar no tick 2, o lote ainda avançava até o 31 | Lote para no fim do tick corrente |
| Relógio retomado | Parar e retomar com um passo pendente sobrepunha pedidos | O passo efetivamente pendente conserva a trava entre voltas do relógio |
| Exceção síncrona | Um passo que lançava antes de devolver Promise deixava o relógio ligado e preso | O mesmo fluxo assíncrono trata lançamento síncrono e rejeição |
| Preparação incompleta | Falha ao preparar as vagas deixava o cliente/Worker aberto sob uma tela fechada | Preparação desfeita cancela a assinatura e descarta o cliente |
| Leitor de tela | O contador atualizado a 30 Hz ficava dentro da região de anúncio | Contador fica fora do status; turnos, resultado e mudanças relevantes continuam anunciados |
| Toque curto | Um toque nativo no WebKit terminava antes do próximo tick e não movia o personagem | O gesto conserva um pulso; cancelamento e perda de foco limpam entradas pendentes |
| Duplicatas de estado | A fila de 256 KiB aceitava 307.395 bytes ao duplicar um pacote | A conferência final contabiliza cópias físicas e esvazia explicitamente a conexão que exceder o limite |
| Prazo do Worker | Um tick podia esperar 200 ms e um lote de cinco, 600 ms | Cada pedido avança um tick, com supervisão externa de 100 ms; pausa/reset invalidam os ticks ainda não enviados |
| Contraste dos estados | Texto de falha e de pausa no tema claro ficava abaixo de 4,5:1 | O texto usa o token de primeiro plano; o fundo conserva o tom do estado |
| Assinatura com erro | Um observador lançava depois de o timer ser retirado e o pedido ficava sem resposta | Cada observador tem tratamento de erro próprio; os demais e a resolução do pedido continuam |

O teste de várias ações por frame continua exercitando mais de 32 comandos físicos, agora por duplicação de ações distintas. Não se depende mais de alocar cópias ilimitadas do mesmo pedido para provar o limite de frame. Reenvios automáticos continuam chegando ao kernel quando falta resposta, e a previsão/autoridade continuam usando o WASM real. Isso não acrescenta deduplicação durável: a memória finita de resultados do simulador e o cache do kernel não substituem a MP-18.

A checagem global de tipos encontrou uma biblioteca `webworker` declarada no novo entrypoint e mesclada à biblioteca DOM de todo o Estúdio. Isso conflitava com as assinaturas de streams e de IndexedDB fora do simulador. A referência foi retirada, seguindo o padrão dos outros Workers do pacote, sem mudar leitores ou testes de armazenamento. O JavaScript produzido pelo transpiler antes/depois foi comparado e é idêntico. A checagem global passou após a correção e foi repetida no código final.

## Kernel e CI

O verificador comum `scripts/multiplayer/qualified-kernel.ts` confere as fontes atuais pelo `kernelSourceHash()` oficial, o build reproduzível com Rust 1.100.1, o hash real, o `compatibility.lock.json` e a ABI. É usado pelos testes do simulador, pelo navegador via CLI Bun e pelos produtores/consumidores do artefato no CI. O navegador também confere que os bytes lidos não mudaram depois da qualificação. Antes, seu verificador local não conferia o hash das fontes atuais.

Artefato conferido: 4.750.685 bytes, SHA-256 `c10a1c5186323f3a1cd22d8810d0d3872519254af9347916c6f775a8361c56c6`; hash das fontes `8e4d1b8af36d6bad2686e83370b231b53e7eb9be9a6bd0921e41ed4b5c431893`. Não houve alteração do kernel ou do lock nesta revisão.

O novo job `multiplayer-kernel` constrói duas vezes quando não há cache adequado e sempre reconfere o artefato antes de distribuí-lo. A chave inclui os inputs do build e o lock. Os três shards Chromium e os jobs Firefox/WebKit recebem o mesmo artefato da revisão corrente e o reconferem, sem repetir a compilação em cada shard. O job de fundação mantém sua qualificação independente. Download ausente ou inválido falha; a falha do produtor não pode aprovar o deploy por um caminho alternativo.

Só os dois arquivos necessários são publicados no artefato: WASM e relatório. A publicação permite reexecução do produtor e conserva o artefato por sete dias para reexecuções dos consumidores. Não há segredo, código de cliente nem acesso de banco nesse pacote. A alteração é local ao workflow; não foi feito push nem executado um CI remoto nesta revisão.

Doze testes dos contratos de workflow e da qualificação passaram, com 34 asserções. Incluem fonte antiga, build não reproduzível, compilador diferente, hash divergente, lock divergente e um WASM de hash coerente mas ABI inválida. Recibo: `.cache/mp32-ci-kernel-final.log`.

## Navegadores

Configuração dedicada com Chromium, Firefox e WebKit. A rodada final passou com **26 testes, um pulado e zero falhas**, em 3,8 minutos, incluindo o estado de falha nos dois temas. O único caso pulado é o toque no Firefox, porque o Playwright não disponibiliza esse contexto. Toque nativo automatizado foi verificado em Chromium e WebKit; não é prova em aparelho físico.

Em cada navegador passaram teclado, liberação de tecla fora do painel, ingresso no ponto seguro, isolamento das cartas, Axe nos dois temas, cem recomeços e dez encerramentos. São trezentos recomeços e trinta encerramentos no conjunto. A contagem de Workers, as instâncias e as filas foram conferidas durante os ciclos. Métricas de memória indisponíveis ficam `null`; as medições da página não comprovam a memória WASM dos Workers.

Na primeira adaptação do teste para três navegadores, o botão do direcional ficava fora do viewport menor e o CDP tocava fora da área visível. O teste agora rola o botão para a tela antes de obter coordenadas. O toque curto ignorado no WebKit foi uma falha distinta do produto, reproduzida e corrigida no painel.

Recibos históricos: `.cache/mp32-browser-final.log`, `.cache/mp32-browser-deadline-final.log` e `.cache/mp32-webkit-diagnostico.log`. A rodada intermediária encontrou dois casos WebKit reprovados; ambos passaram em três repetições direcionadas, sem afrouxar o prazo. O estado de falha expôs o problema de contraste. A auditoria estática agora pausa a simulação antes de bloquear a página com Axe. A seleção principal de Playwright também inclui o simulador nos três engines, com a limitação de toque acima.

Recibo final: `.cache/mp32-browser-final-accepted.log`. Depois, a instrumentação do teste de falha preservou as duas assinaturas tipadas de `Worker.postMessage` usando um Proxy; os três casos foram repetidos e passaram em `.cache/mp32-error-contrast-final.log`. O Worker e o kernel continuam reais; o teste injeta apenas o evento de falha do Worker e confere a reação da interface.

Evidências versionadas: `MP-32-integracao-{chromium,firefox,webkit}-{claro,escuro}.png` e `MP-32-integracao-{chromium,firefox,webkit}-ciclos.json`. Cada JSON guarda seis amostras de salas abertas/reabertas, sempre com um Worker; a ausência de Worker durante cada encerramento foi conferida pelas asserções do teste, não por essas seis amostras. No Chromium, a medida disponível da página passou de 16.978.513 para 17.262.513 bytes. Nos outros dois navegadores, a medida indisponível está `null`.

## Verificação conjunta

- Instalação congelada sem scripts aprovada; o lock conserva somente os dois vínculos de workspace da entrega.
- As cinco suítes externas passaram na base integrada: transporte 9, paridade 6, controlador 18, Worker/relógio 5, painel 4. Isso não substitui a repetição no código corrigido.
- No código corrigido, passaram os nove casos de revisão, dez de transporte, seis de painel e os 18 do controlador. O teste original de descarte e os cenários de paridade permanecem no runner completo.
- Os seis arquivos do simulador também passaram separadamente, com o kernel real. O runner agora os isola por arquivo, pois a medida de RSS é do processo e não deve incluir os heaps dos demais 250 arquivos de extensões. A descoberta conserva os mesmos 1.037 arquivos, em 189 processos em vez de 183; nenhum teste ou prazo foi retirado.
- O gerador oficial e `check:validation-profile` passaram. O perfil já havia sido regenerado em `579e132b7`; esta entrega não produz diferença nos arquivos gerados. Não alterar o fingerprint artificialmente nem regravar releases congeladas.
- Suíte completa do Estúdio: **13.159 passaram, sete pulados, zero falhas**, 442.009 asserções e 1.037 arquivos. A execução em 183 processos já estava iniciada quando a separação dos seis arquivos foi incorporada ao runner; esses arquivos passaram também separadamente, conforme acima. Recibo: `.cache/mp32-studio-full-final.log`, saída zero. A descoberta final seleciona os mesmos 1.037 arquivos em 189 processos.
- A primeira rodada completa encontrou uma falha transitória no tempo de um caso do compilador e duas falhas reais de paridade na correção inicial de reenvios. O caso do compilador passou isolado sem mudar o prazo; as duas falhas de paridade exigiram conservar a revisão atualizável e o reenvio posterior já consumido. Os replays oficiais não foram alterados. A segunda rodada completa, descrita acima, passou. Não se atribui a causa do timeout transitório a uma biblioteca sem prova.
- Checagem global final de tipos do Estúdio aprovada, saída zero: `node --max-old-space-size=8192 packages/studio/node_modules/typescript/bin/tsc -p packages/studio/tsconfig.json --noEmit --incremental --tsBuildInfoFile .cache/mp32-studio.tsbuildinfo`. Recibo: `.cache/mp32-studio-types-final4.log`. A rodada anterior encontrou somente a assinatura reduzida na instrumentação do teste de `postMessage`, corrigida com Proxy sem cast de função.
- Biome aprovado nos 24 arquivos TS/TSX/MJS/JSON alterados ou novos; `git diff --check` limpo. Nenhum arquivo de kernel, Core, Members, direito ou financeiro foi alterado neste lote.

## Fronteiras de aceite

Faltam a ligação às prévias e à ponte real (MP-21/22), os adaptadores/viewport de cada motor e a troca de motor (MP-33 e seguintes). O mapa esquemático não homologa uma tela de jogo. Salas hospedadas, direitos, vagas reais, convidados e confirmação durável continuam nas tarefas próprias. A assinatura do controlador é `createLocalRoom(config): Promise<LocalRoomController>`, pois a instanciação é assíncrona.

A matriz mantém a MP-32 aberta. O total de tarefas integralmente aceitas permanece em 10 de 64.

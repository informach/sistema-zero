# MP-37: revisão de integração local, 03/12/2026

Estado: revisão e integração local concluídas, com correções e evidências verificadas. A MP-37 inteira permanece aberta para suas dependências online.

## Lista de trabalho

- [x] Conferir e incorporar os dez commits recebidos, sem conflito.
- [x] Revisar motor, ponte, base comum, ciclo de vida, recursos e decisões de integração.
- [x] Reproduzir os achados e corrigir a origem, com regressões.
- [x] Registrar o motor no runner comum e conferir observação nativa e casos negativos.
- [x] Conferir o acervo completo do Estúdio, tipos globais e o escopo das últimas alterações.
- [x] Conferir geração, perfil de validação, orçamento do runtime e do editor.
- [x] Encerrar a conferência dos três navegadores, incluindo cem ciclos em cada um.
- [x] Conferir recibos e fontes, atualizar o plano e comitar a integração local.

## Escopo e incorporação

Entrega externa: branch `feat/multiplayer-game3d-advanced-mp37`, base `a53dbf383`, HEAD `23ed806b5`. Os dez commits foram incorporados em ordem até `652da9ae4`, na branch privada `feat/multiplayer-completo-20261129`, preservando MP-11 a MP-13. O [relatório externo](MP-37.md) conserva a verificação original; este documento registra o aceite da integração.

Correções e evidências comitadas em `1c187719402b84d4747938f911f6a1311ee0fca0`. A aplicação desse commit sobre o HEAD externo `23ed806b5` foi conferida com um índice Git isolado, sem tocar na worktree externa. A [delegação da MP-38](MP-38-delegacao.md) usa essa base e esse commit.

Não há alteração no Core, em pagamentos, direitos, servidor, SDK, catálogo ou infraestrutura. Não houve push, merge, deploy ou acesso a banco compartilhado.

## Achados confirmados e correções

| Área | Problema reproduzido | Correção |
| --- | --- | --- |
| Motor | A fila de estados executava receitas depois do descarte; o teste produziu dezessete execuções onde deveriam existir duas. `runProject` também executava depois do descarte. | O estado terminal cancela a fila e interrompe ganchos e novas receitas. |
| Motor | A transição emitia `restart` depois de `dispose`. | A renovação respeita o estado terminal; descarte é o último aviso. |
| Motor | Uma camada antiga consultava os moldes da cena seguinte por `moldBox`. | A consulta exige a camada vigente. |
| Base comum | Um tiro ainda não enviado atravessava a pausa. | A pausa cancela os comandos pendentes e conserva a parada contínua. |
| Apresentação | Os dois motores 3D esgotavam a camada de 300 objetos com um estado admitido de 512 colisores. | Orçamento compartilhado de apresentação v1 compatível com o kernel. |
| Base comum | Novas réplicas eram criadas antes de retirar as antigas. A troca de geração com o mesmo ID também podia exceder o orçamento. | Retirar todas as referências ausentes ou de geração encerrada antes de criar as novas. |
| Bancada | Um updater adiado do React consultava uma sala já descartada e desmontava o painel no Firefox/WebKit. | Capturar os dados antes do updater; aplicar somente se a sala ainda é a vigente. |
| Bancada | A sondagem via `menu` podia mandar jogar antes de o módulo do projeto iniciar e depois receber o menu verdadeiro. | Aguardar o aviso oficial de criação de cena, depois acompanhar o fim do carregamento. |

As reproduções anteriores às correções estão nos logs locais `mp37-review-red`, `mp37-terminal-red`, `mp37-terminal-events-red`, `mp37-capacity-red`, `mp37-reconcile-capacity-red` e `mp37-generation-capacity-red`, em `.cache/`. As traces de Firefox e WebKit registram a exceção de leitura depois do descarte. Cada correção tem conferência correspondente aprovada.

### Capacidade e gerações

O limite leve compartilhado é 768: 128 raízes, até 128 marcadores e 512 formas de collider. O teste de compatibilidade cruza esse número com `MULTIPLAYER_LIMITS_V1`. Os limites dos objetos da criança, o orçamento de modelos e os limites da simulação não mudam. A configuração não importa os validadores do Core para o editor.

O primeiro cenário usa a fixture canônica de 512 colisores, sem sua mão lógica de cartas: as regras são validadas e o estado vem de uma instância WASM qualificada. A observação confere as peças reais nas duas cenas. O segundo usa 128 entidades e 488 colisores; a troca distribui os tamanhos entre IDs que voltam com outra geração. A conciliação anterior esgotava as duas cenas; a versão final passa.

Os pacotes subsequentes de substituição são fixtures estruturais do receptor. Eles não são apresentados como prova de transições de regras do kernel. A primeira carga vem do kernel real; a parte de substituição verifica especificamente a conciliação e o descarte dos handles antigos.

### Início e encerramento da bancada

O updater de React recebe um snapshot pronto, sem consultas ao kernel, à sala ou à cena dentro da função adiada. Uma continuação de step verifica a identidade da sala antes de ler seus dados.

A primeira tentativa de aguardar o evento DOM `load` não forneceu confirmação nessa bancada. O fluxo final usa `onLifecycle('scene')`, que já pertence ao contrato oficial do motor. A sala aguarda `window.run()`; a janela Bun continua síncrona e a do navegador retorna uma promessa. O início não aguarda os modelos: atrasos ou falha do GLB continuam mudando somente a apresentação. O observador de início solta seu timer e sua assinatura ao começar a jogar ou descartar.

O teste de falha assíncrona do módulo reprovou o chamador antigo, que resolvia a abertura indevidamente. Agora a abertura rejeita e libera a cena e o renderer. O arquivo de capacidade/aquisição tem cinco testes, além dos treze testes da base comum aprovados na conferência focada.

A coleta de diagnóstico possui limite próprio de dois segundos e registra o erro de leitura se o painel desaparecer. A falha original continua sendo reportada. Nenhuma exigência de pixels, controles, acessibilidade ou número de ciclos foi reduzida.

## Integração e decisões

`createGame3dAdvancedAdapter` usa `createReplicaAdapter`, sem segunda conciliação. Os quatro motores passaram pelo runner oficial nos três modos: doze combinações, incluindo híbrido, geração, privacidade, pausa, reset e replay. Os sete testes negativos do harness também passaram.

O [recibo do harness](MP-37-integracao-harness.json) contém as checagens e os hashes de kernel, regras, runtime e adaptador. A conferência posterior recalculou os hashes e encontrou correspondência exata nos doze recibos. Os hashes de estado e apresentação dos cenários comuns permaneceram iguais antes e depois da última correção de geração.

A observação nativa dos dois motores 3D usa o mesmo leitor de posição, quaternion, tamanho e visibilidade dos objetos Three. Fixtures que adulteram Z ou quaternion reprovam. Os casos negativos de motor não registrado passaram a usar `world-3d`.

O comportamento individual de reiniciar foi preservado: o descritor didático não ganha `restartMethod`. Quem hospeda usa a API oficial. Uma réplica sem molde disponível apresenta a forma autorizada das regras; não amplia o orçamento de modelos nem altera a colisão.

## Verificação transversal

- Tipos globais do Estúdio e do Core: aprovados. A última alteração da bancada e os testes novos também passaram por typecheck de escopo, herdando as mesmas opções do Estúdio.
- Acervo completo: 1.062 arquivos, 328 processos, sete testes pulados. A cobertura consolidada final tem **13.406 aprovações**, incluindo os três casos acrescentados depois da primeira consolidação de 13.403.
- Os vinte testes afetados do adaptador/kernel passaram novamente depois da aquisição assíncrona; os dezoito testes de capacidade/base comum passaram após a correção de geração.
- As seis conferências de geração do Estúdio e o perfil de validação aprovaram. O perfil permaneceu `82310d3213859c94bc71f1d4b3ce508488ee48ad2692fcd0cfe3da9c90b4fe50`; o gerador não produziu diferença nesta integração.
- O orçamento de abertura do editor passou com os limites originais: 53 asserções. A dependência pesada do Core foi retirada da configuração de apresentação.

### Consolidação e ocorrências

Não se declara uma única execução global com saída zero. O runner oficial descobriu o acervo e definiu o agrupamento; as retomadas conservam a mesma descoberta, isolamento e comando `bun test`.

1. Os primeiros 168 grupos passaram. `ClassicDock.test.tsx` consultava o número antes do commit do React; passou a aguardar a leitura na tela. O arquivo inteiro, com 24 testes, foi repetido.
2. Os grupos 169 a 239 passaram na retomada. O grupo 240 executou 253 arquivos e encontrou somente os dois tetos crus do runtime, corrigidos com medição abaixo.
3. Depois do ajuste de capacidade, o grupo 240 inteiro foi repetido: 5.731 aprovações e um timeout de 20 s no typecheck interno do Jogo 2D durante concorrência com builds. Esse arquivo inteiro passou isolado: seis testes em 7,13 s, sem aumentar timeout.
4. Os grupos 241 a 283 passaram. O teste de desfazer do Python ainda esperava apenas 10 ms; passou a usar a barreira pública de eventos já existente no projeto. Seus dez testes e todo o trecho 284 a 328 passaram na retomada final.
5. O arquivo de capacidade foi ampliado de dois para cinco casos. A conferência focada final e os doze recibos dos runners verificam as últimas mudanças da base. As áreas não afetadas conservam as aprovações anteriores.

A primeira rodada combinada de quatro arquivos também teve um timeout de cinco segundos no teste de modelos atrasados. Isolado, ele executou em 1,938 s; o runner oficial já isola cada arquivo de adaptadores. O limite não foi aumentado.

### Orçamento dos runtimes

As guardas acrescentam 176 caracteres às duas variantes do Jogo 3D Avançado. As medidas finais são 233.100 e 225.418 caracteres. Gzip completo: 67.866 bytes no Windows e 65.306 no Linux; sem cenário: 65.630 e 63.174. Só os dois tetos crus foram ajustados, para 233.200 e 225.500, com justificativa junto aos números. Os tetos gzip e os dos demais motores foram preservados.

O [recibo do payload](MP-37-integracao-payload.json) registra também as quatro variantes do Jogo 3D. Os mesmos bytes foram comprimidos em Bun 1.3.11 no Windows e em `oven/bun:1.3.11`, sem rede e com montagem somente leitura; os hashes coincidem. Isso mede os compressores, não a execução dos jogos no Linux. Os oito casos da catraca passaram.

## Navegadores

As seis verificações funcionais finais passaram: partida, encerramento e Axe nos dois temas, em Chromium, Firefox e WebKit. Os três ensaios finais de cem ciclos também passaram, em um único worker e sem suítes pesadas concorrentes desta frente: nove casos de navegador aprovados no total. Cada encerramento deixou zero iframes; os contadores de réplicas, listeners e recursos respeitaram as asserções em todas as cem amostras. A medição de heap pelo CDP pertence apenas ao Chromium e não representa a memória total da GPU ou do processo.

Recibos finais: [Chromium](MP-37-integracao-chromium-ciclos.json), [Firefox](MP-37-integracao-firefox-ciclos.json) e [WebKit](MP-37-integracao-webkit-ciclos.json). As capturas nos dois temas e os recibos de pixels estão nesta pasta, com o mesmo prefixo por navegador. O [recibo geral](MP-37-integracao-recibo.json) vincula a conferência às fontes normalizadas em LF.

O painel foi inspecionado visualmente: quatro cartões com espaçamento, nomes, números, símbolos e cores, controles legíveis e aviso de teste local. Os cenários de 128 entidades e de 512 colisores observam cena e transformações no Bun; desempenho em carga e amostra física de dispositivos continuam pertencendo à MP-57.

### Comparação de recursos gráficos

A primeira rodada final de cem ciclos passou em Chromium e Firefox. No WebKit, o contador da quarta tela passou de sete para oito geometrias e de quatro para quatorze texturas, voltando depois aos valores anteriores. A inspeção do orçamento automático e do compositor confirmou a causa da comparação desigual: o modo leve descarta o pós-processamento, enquanto uma sala nova pode conservar os efeitos de cinema. O compositor possui sua própria geometria e seus render targets; a diferença não era crescimento acumulado das réplicas.

O ensaio de recursos passou a desativar bloom e vinheta pela API pública `setEffects` antes da medição inicial e a cada nova sala. Não há alteração no runtime para o teste, nem tolerância adicional nos contadores. Os testes funcionais e de pixels conservam os efeitos automáticos originais. O recibo identifica `postProcessing: false`; esse ensaio mede a estabilidade da apresentação Multiplayer sob a mesma configuração de efeitos, e não qualifica o custo do compositor em todos os dispositivos.

## Limites do aceite

### Complemento da conferência durante a MP-38

O arquivo `game3dRuntimeBridge.test.ts` foi repetido isoladamente na branch externa `feat/multiplayer-world3d-mp38-revisao`, HEAD `00938df42`, com Bun 1.3.11: 27 aprovações e uma falha. A expectativa de 150 plataformas ainda calculava o teto anterior de 300 objetos, embora o runtime já usasse 768. A falha é reproduzível sem a bateria interrompida e não pode ser atribuída à falta de memória.

A aprovação anterior desse arquivo na consolidação antecedia a mudança do teto; faltou repeti-lo sobre esse ajuste. O teste agora calcula a capacidade pela constante pública, exige a recusa da próxima réplica e conserva as conferências do orçamento e dos cliques da criança. Nenhum limite do runtime foi alterado. Na branch de integração, o arquivo inteiro passou novamente: 28 testes, zero falhas e 188 asserções, em 11,10 s. Os logs locais são `mp38-game3d-bridge-isolated.log` e `mp38-game3d-bridge-fixed.log`. Este complemento não constitui aceite da MP-38.

Esta é uma integração local. Não libera o motor no catálogo, não gera `adapter-support.json` assinado e não substitui a homologação online. Permanecem MP-18/21/22 para servidor, autoridade e rewind no servidor, prévia/SDK, reconexão e fim do direito. Pro/export, publicação retida e amostra de dispositivos dependem das etapas próprias. A caixa global da MP-37 e o total de quatorze tarefas inteiramente aceitas permanecem inalterados.

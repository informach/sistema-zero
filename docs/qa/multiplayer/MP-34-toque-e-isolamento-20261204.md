# MP-34: controles nativos e isolamento do documento

O escopo funcional deste lote foi qualificado em `756265233d0cb59df43c39493cf0277b0737fb4e`, [execução `47464392343`](https://github.com/informach/sistema-zero/actions/runs/47464392343). Os cinco jobs passaram. O aceite dos cem recomeços continua pendente; nenhuma MP inteira foi encerrada e este relatório não autoriza publicação ou ativação de catálogo.

## Comportamento

O bootstrap fornece direcional e dois botões com os tokens Kids, alvos de 48 px e nomes acessíveis. Eles pertencem à execução e só aparecem em dispositivo com toque quando há um personagem próprio com controles habilitados. Pausa, perda de foco, invalidação do vínculo e descarte soltam as entradas. Direções de teclado e de ponteiro se combinam no mesmo adaptador, sem fabricar eventos de teclado.

A revisão corrigiu duas causas reais:

- `flushInput` enviava ações de botão pelo canal de movimento. O SDK corretamente as recusava. O classificador canônico agora separa movimento contínuo de ação confirmável. Uma barreira na porta real prova a perda na fonte anterior e a chegada na corrigida.
- Um palco implícito dependia do primeiro quadro de animação para ser reconhecido pela capacidade nativa. Um iframe fora da tela podia conservar o sprite na posição de criação. A leitura do palco agora adota o canvas existente depois de terminar o HTML, sem depender da pintura. Durante o carregamento, continua aguardando o canvas autoral. O reprodutor falha antes da correção; os 32 testes da capacidade nativa passam depois.

Também foram corrigidas suposições da bancada: tamanho do palco vem do próprio motor, e corpos de outros jogadores são comparados com o kernel, pois colisões podem movê-los. As tentativas de tomar controles ou câmera de outro jogador, ler o campo do servidor e acessar o documento pai continuam recusadas.

## Verificação

- Seis casos de navegador, dois por motor, em Chromium, Firefox e WebKit, sem repetição automática. Todos executam a fábrica real do projeto salvo, quatro documentos opacos, SDK, Worker e kernel qualificado.
- Toques confiáveis confirmam a ação uma vez nas quatro visões. A direção mantida e a soltura são conferidas contra as poses do kernel. Chromium usa toque mantido pelo protocolo nativo; Firefox e WebKit usam ponteiro de mouse mantido e toque real nos botões de ação. Não se afirma que a API de teste forneceu um dedo mantido nesses dois motores.
- O canal de movimento é substituível por tick. Preservar um pulso no adaptador não garante execução de todo gesto completo ocorrido entre duas amostras da autoridade. Ações discretas usam confirmação; não foi acrescentada duração artificial de movimento.
- Tipos completos do Estúdio e Biome global aprovados. Regressões: 82 arquivos, 2.163 testes, 465.878 verificações, zero falhas e zero pulados, um arquivo por processo.
- Bootstrap, cópias de motores e perfil de validação conferem pelos geradores oficiais. Bootstrap: 448.583 caracteres, dentro do teto existente de 450.000.
- O motor individual mantém SHA-256 `8a9bccb260de8ffc03200e48c182cd2060c0540fcfbd0df5826d4df1e4162987`. Não houve mudança em sua física, em Core ou em seu orçamento.
- Os 14 blobs de implementação, fixtures e testes foram comparados com o candidato qualificado. A conferência visual das capturas confirmou direcional à esquerda e ações à direita, com espaço e contraste nos controles.

## Limites e resultados anteriores

`47460875090` aprovou os 21 casos anteriores de navegador e reprovou os seis novos de toque e cem recomeços. Tipos e regressões dessa rodada passaram. `47461506278` expôs uma suposição incorreta de corpo imóvel; `47462086494` expôs a tipagem estreita do global da bancada e o tamanho de palco fixo; `47463199002` aprovou tipos e regressões e expôs a dependência de pintura do palco. Esses resultados permanecem reprovados, não são reclassificados como verdes.

Os cem recomeços ainda encontraram encerramentos por prazo. Os controles dessa rodada não foram pulados nem tiveram orçamento ampliado. A investigação está no [plano de prazo do simulador](../../superpowers/plans/2026-12-05-multiplayer-prazos-simulador.md). O CI geral `47461039624` usa a fonte anterior `9d7368a4`, contém os casos antigos reprovados e não qualifica este candidato. Os demais motores, Python, servidor, publicação, inventário aprovado e liberação no produto continuam sendo dependências reais das MP-30 a MP-38.

## Complemento de 05/12/2026

O aceite inicial acima permanece histórico. Os cem recomeços e o lote completo da prévia nativa foram posteriormente [qualificados com supervisão ABI](MP-32-supervisao-independente-20261205.md): 36 casos nos três navegadores, tipos completos, 2.521 regressões e geradores aprovados na execução `47473052390`. A fronteira do prazo foi corrigida conforme o contrato de chamada ao kernel, com dois Workers do anfitrião e as mesmas cinco instâncias WASM. As MP-30 a MP-38 continuam abertas pelas demais dependências.

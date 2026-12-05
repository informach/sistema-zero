# MP-32/34: supervisão do kernel e prévia nativa

Estado: lote local revisado e qualificado na execução [47473052390](https://github.com/informach/sistema-zero/actions/runs/47473052390), fonte `ea8f24f50d0b3e6ccc139c7dc9d21158cc7782de`. Não encerra MP-30 a MP-38 e não libera catálogo ou publicação.

## Problema e comportamento corrigido

Cem recomeços pela fábrica salva podiam encerrar uma sala saudável. Havia duas fronteiras incorretas: o timer da interface incluía seu atraso de entrega, e o RPC supervisionado somava autoridade, quatro previsões, validação e cópia das visões. O contrato aprovado define 100 ms por **chamada ao kernel**, na tabela de limites do subplano 00.

As medições distinguiram as causas:

- Um pedido terminou no calculador em 63 ms e foi encerrado pelo timer da página aos 142 ms, 79 ms depois da resposta pronta. Execução de diagnóstico `47465994053`, fonte `11705029255aff1e7f4a005680caae9447b5acad`.
- Outro esperou 72 ms para chegar e calculou em 38 ms. No WebKit, houve processamento agregado de 116 ms. Execução `47469806625`, fonte `293af9d8df308a9f082be30b360940c175a81ecd`.
- A medição por fase isolou um pedido de 102 ms: física da autoridade 1 ms, montagem dos destinatários 36 ms, previsão/validação 62 ms e projeção final 2 ms. Somar esses grupos não mede uma chamada ABI. Execução `47471764409`, fonte `9dfda25f565cbaa82b3478daf34ffd49d9d6e13b`.

O caminho normal agora usa um Worker supervisor que possui o calculador. A autoridade e as previsões recebem do executor um observador de chamadas ABI. Ele marca o início e o fim de memória/entrada, chamada e cópia da saída, antes do parser JSON. O projeto nunca fornece esse observador e não recebe portas ou instâncias.

O supervisor mantém um prazo externo de 100 ms por chamada ABI e recusa recibo acima de 100 ms mesmo se seu timer atrasar. O pedido completo conserva uma guarda separada de 2 s para controlador/validação, 20 s para preparação e 22 s para transporte da página. Nenhum desses prazos renova a chamada do kernel. A fila tem 256 pedidos pendentes, além do ativo. IDs antigos, chamadas sobrepostas, duração inválida e resposta de RPC durante chamada aberta falham fechados.

O encerramento físico do calculador precede a notificação fatal. No descarte normal, a página aguarda a confirmação de parada do filho e só então termina o supervisor. Falta de confirmação é erro de limpeza explícito. A composição tem dois Workers do anfitrião e as mesmas cinco instâncias WASM; não depende de coleta de lixo para interromper cálculo travado. Rust, hash, física e regras não mudaram.

## Entrada e apresentação

O [lote de toque](MP-34-toque-e-isolamento-20261204.md) fornece direcional e ações Kids, alvos de 48 px, nomes acessíveis e soltura na pausa, perda de foco, troca do vínculo e descarte. Ações discretas seguem o canal confirmável canônico. O palco implícito é reconhecido sem depender da pintura de um iframe fora da tela. Ambas as falhas têm reprodutor negativo.

A prova usa a fábrica real da PreviewIframe, fontes preservadas, gravação confirmada pelo armazenamento da bancada, quatro documentos opacos e kernel qualificado. É integração dos componentes do editor; não é prova de admissão online, banco da conta ou publicação. Chromium usa toque nativo mantido; Firefox e WebKit usam ponteiro mantido e toque confiável nas ações.

## Provas da correção

- A implementação anterior reprovou cinco casos da nova fronteira. A corrigida passou 15 testes e 58 verificações do supervisor, com fila, duas guardas, chamada travada, recibo lento, ordem, parada e respostas antigas.
- Três testes e 148 verificações do observador passaram com o kernel real. Autoridade, estado privado, checkpoint/restore e previsão preservam os mesmos bytes e replay da execução sem observação.
- Os 17 testes e 54 verificações do cliente passaram, incluindo a composição normal com Workers reais e parada aguardada.
- O teste de navegador trava um export WASM real, sem imports, usando o mesmo `runKernelInvocation` de produção. Não depende de uma flag que declare proteção inexistente.
- A otimização independente do codificador UTF-8 teve três aquecimentos e dez execuções por versão: P95 mediano de 21,20 para 19,63 ms e vazão de 62,88 para 67,24 ticks/s. Uma nova execução confirmou o mesmo hash das 130 projeções: `ef134cb94085892c8a731e8185b7d4b53eb0bc7d462bd68cd6da19ad140f735a`. A ordem, os desempates, os números e as seeds permanecem iguais. [Recibo de medição](MP-32-prazos-e-perfil-20261205.json).
- Bootstrap oficial: 448.594 caracteres, dentro do teto anterior de 450.000, sem imports externos. O motor individual conserva seu hash histórico.

A qualificação final inclui os 36 casos nos três navegadores, sem retries, cem recomeços da mesma fábrica salva, revogação pelo próprio reset, zero documentos ao encerrar, tipos completos de Core/Sim/Client/Studio, regressões afetadas e geradores oficiais. Todos os cinco jobs passaram: **36 casos de navegador**, incluindo cem recomeços em Chromium (5,2 min), Firefox (4,4 min) e WebKit (5,7 min); **129 arquivos, 2.521 testes, 521.481 verificações, zero falhas e zero skips**. Tipos completos das quatro bibliotecas e Biome global em 21.491 arquivos aprovados. As quatro conferências de geração passaram. Os 37 blobs de implementação e teste foram comparados com a fonte qualificada, sem diferença.

## Resultados anteriores e limites

A primeira supervisão aprovou 103 arquivos e 2.336 testes, mas a execução `47468135227` inteira reprovou por dois imports de fixture, corrigidos em seguida. A execução `47468760731` aprovou tipos e 34 casos de navegador, mas reprovou os ciclos longos de Chromium/WebKit. A confirmação de início do RPC em `47471049323` aprovou tipos, 120 arquivos, 2.460 testes e 34 casos de navegador; manteve a fronteira agregada incorreta e foi substituída pela observação ABI. Esses resultados continuam reprovados no conjunto.

Somente as fontes de diagnóstico conservaram o calculador por até 500 ms depois da revogação original para colher uma resposta tardia. Nenhuma resposta tardia foi aplicada. A implementação não contém essa espera e a evidência não conta como aprovação de prazo.

O CI geral antigo `47461039624` reprovou nos casos antigos do navegador e em dez fixtures SQL do Auth/P1-02. Ele não qualifica este candidato. Os módulos Python, autoria nativa nos demais motores, servidor, publicação, inventário aprovado e homologação continuam pendentes nas MP-30 a MP-38.

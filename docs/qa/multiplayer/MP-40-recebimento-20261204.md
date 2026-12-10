# MP-40: recebimento para revisão de integração

Entrega recebida em 04/12/2026: branch local `feat/multiplayer-pgzero-mp40`, base `46fb84d3f`, último commit `58e9ee246`. O inventário Git confirma 13 commits e 35 arquivos, incluindo documentação e fixtures. Nenhum merge, push ou deploy desta entrega foi feito pela frente principal neste recebimento.

**Sem aceite integrado.** A MP-40 permanece aberta. O relatório da outra frente distingue corretamente os testes executados das verificações ainda não executadas. A leitura inicial do relatório e do inventário não é uma revisão completa do código.

Pendências da revisão principal:

- Ler a implementação e os 11 achados corrigidos; conferir os testes contra os defeitos anteriores e a coesão com MP-39 e a base comum.
- Rodar os tipos e repetir os cem ciclos do Bun depois da revisão.
- Executar o Chromium escrito, com Pyodide real, inclusive os cem ciclos e os dois temas. O caminho pelo quadro isolado ainda não tinha sido executado na entrega.
- Conferir fonte gerada, canais por motor, isolamento da tela, captura, leitura de pixel e cancelamento da execução antiga.
- Tratar o fechamento da porta e a ligação da prévia, botões de turbo/câmera, runner e CI, sem introduzir autorização provisória.
- Manter Python fornecido, servidor, distribuição, Firefox/WebKit e aceite online como dependências abertas.

O problema da tecla “ç” no Turtle foi reproduzido pela frente principal: a camada enviava mensagens que o validador da sessão recusava. O ajuste reaproveita o validador canônico antes de emitir uma pressão e conserva a soltura por tecla física. O programa local continua recebendo Unicode. A prova de renderizador e fronteira de mensagens falha antes e passa depois; o [ensaio no quadro real](MP-39-teclas-portugues-20261204.md) também passou, incluindo os cem ciclos. Essa correção não equivale a aprovar a MP-40.

A tarefa independente seguinte está em [MP-41: delegação](MP-41-delegacao-20261204.md). A base herdada da MP-40 continua sujeita à revisão principal; a nova frente deve identificar separadamente seus próprios commits.

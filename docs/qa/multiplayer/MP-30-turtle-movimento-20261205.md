# MP-30: movimento local de uma tartaruga vinculada

Estado: componente qualificado; não libera o runtime nem conclui a MP-30.

## Comportamento

O dono da execução pode marcar uma referência como vinculada somente depois de o renderizador real confirmar sua adoção. Uma referência de outra tela, descartada, com a aparência substituída ou de outro registro não pode ser marcada. O total de vínculos é limitado pela configuração explícita do dono. A marcação é idempotente para a mesma referência; a limpeza funciona mesmo se a aparência já tiver sido removida.

Depois disso, as APIs públicas de movimento do Turtle recusam o movimento local e dizem à criança para usar uma ação do Multiplayer. A recusa acontece antes de mudar pose, caneta ou histórico. A pose confirmada do kernel continua podendo ser aplicada diretamente pelo dono. A trava é didática; não é uma fronteira de segurança contra introspecção Python. A autoridade da partida continua no kernel e no servidor.

O backend aceita a função do dono por uma opção nova e interna. Sem ela, jogos individuais seguem a geometria original. O gerador oficial injeta a verificação em seis entradas: deslocamento, giro, teleporte, reset, desfazer e círculo. Para círculo, conserva assinatura e documentação do método fixado e delega a geometria à implementação original; a verificação ocorre antes da alteração de velocidade e tracer. Nenhum arquivo gerado foi editado à mão.

## Verificação local

- CPython 3.14.2, sem otimização: treze testes do componente com o Turtle distribuído de verdade e um transporte gráfico gravador.
- Treze chamadas públicas verificadas, incluindo forward/backward/goto/setx/sety/left/right/setheading/home/teleport/reset/undo/circle. Nenhuma mudou pose, linha, histórico, velocidade, tracer ou transporte antes da recusa.
- Cinquenta e quatro testes anteriores dos três scripts do Turtle passaram: 7 de fidelidade, 31 de formas compostas e 16 de formas do Pinta. Esses são testes de geometria/backend, não prova de pixels.
- O teste de movimento foi executado contra o motor anterior: ele reprova pela ausência da recusa esperada. Restaurado o gerado correto, o wrapper Bun e os treze casos passam.
- O gerador foi repetido e produziu os mesmos bytes.

[Qualificação Linux e tipos](https://github.com/informach/sistema-zero/actions/runs/47490087557), fonte `6e8178839c8f19b6d044d4901d433d6071d789e5`: sucesso. A geração oficial produziu os mesmos bytes em Linux e Windows. Os dez arquivos de testes do renderer/protocolo/Turtle e os três arquivos da fundação do Multiplayer somaram 78 testes Bun e 344 asserções, sem falhas ou omissões. Os tipos completos de Core e Estúdio, os checks oficiais de geração e a formatação global passaram. Os seis blobs foram comparados com a fonte qualificada antes da integração. O recibo JSON adjacente registra os hashes. Esta rodada não executou o caminho Pyodide no navegador.

## Fronteiras que continuam abertas

A instalação do controlador, a confirmação real do vínculo, a adoção dos itens no renderizador, o transporte Frame/Worker e a prova Pyodide não foram feitos neste componente. A instalação continua recusada sem controlador real. Não há claim automático no interpretador nem uma implementação vazia de ready. A interface gráfica e os demais motores não foram liberados por esta mudança.

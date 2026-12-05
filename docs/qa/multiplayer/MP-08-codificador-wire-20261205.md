# Codificador UTF-8 do contrato de regras

A otimização reutiliza um único `TextEncoder` sem estado de streaming no cálculo do orçamento JSON. Não muda a cópia, a validação, a contagem de bytes, os números, a ordem, os desempates ou as seeds. Não é uma correção do relógio da sala.

O perfil real atribuiu 8,8% das amostras diretas à criação de `TextEncoder`. Com três aquecimentos e dez execuções medidas por versão, o P95 mediano passou de 21,20 para 19,63 ms (7,4% menor), e a vazão de 62,88 para 67,24 ticks/s (6,9% maior). O heap mediano variou de 401,69 para 402,14 MB. As 130 projeções por execução conservaram SHA-256 `ef134cb94085892c8a731e8185b7d4b53eb0bc7d462bd68cd6da19ad140f735a`; a repetição final confirmou o mesmo hash.

O cenário usa controlador real, quatro previsões e confirmações coalescidas do kernel qualificado. A [medição preservada](MP-32-prazos-e-perfil-20261205.json) contém as vinte execuções medidas e os parâmetros. Os 129 arquivos afetados, 2.521 testes, tipos completos de Core/Sim/Client/Studio e geradores passaram na [qualificação final](https://github.com/informach/sistema-zero/actions/runs/47473052390), fonte `ea8f24f50d0b3e6ccc139c7dc9d21158cc7782de`. A correção de supervisão tem [relatório separado](MP-32-supervisao-independente-20261205.md).

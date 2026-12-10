# MP-06: núcleo 3D em qualificação

Registro histórico intermediário. O [aceite final](MP-06.md) substitui o estado pendente abaixo.

Estado: implementação e revisão local feitas; a qualificação integrada final está rodando. MP-06 permanece aberto até confirmar builds reproduzíveis e os replays nos cinco hosts. MP-05 está concluído e integrado à staging local.

## Código implementado

- Uma `SimulationSession` e uma ABI para 2D/3D. Regras, RNG, estado, projeção e checkpoint continuam compartilhados; o despacho dimensional escolhe somente o mundo físico/controlador.
- Rapier 3D com box, sphere, capsule, convex e heightfield, quaternion unitário e poses locais por colisor. O formato intermediário usa `colliders:{id,assetId,position,rotation}[]`, até 16 por template, em lugar de referências sem pose. Esse contrato ainda não foi publicado como formato externo.
- Controladores de plataforma, voo, movimento no chão e veículo. Direção é normalizada nos eixos utilizados; velocidade é limitada antes da integração. Veículo orienta seu corpo e salto no ar não repete impulso.
- `compileCollisionMap` compila AABBs do mesher em chunks estáticos limitados, reutiliza geometria, reserva a cota dos demais objetos e produz hash estável. Alterar geometria muda o hash. Fonte executável, getter, número inválido e overflow de IDs são recusados.
- Reserva conservadora de 1 MiB para geometria serializada, separada do restante do checkpoint. O cálculo considera capacidade máxima de cada template. O snapshot real continua limitado a 2 MiB. Isso bloqueia o caso conhecido de geometrias repetidas demais; não substitui limites de solver nem a homologação da publicação em MP-27/58.
- Alturas, escalas e orientações inválidas são recusadas antes de usar o mundo; heightfield não é aceito em corpo dinâmico. Assets têm índice por ID, sem varredura linear repetida por colisor.
- O runner Python descarta o store após qualquer trap, sem tentar entrar novamente no `RefCell` Rust. A qualificação 3D executa tanto corrida quanto mapa de blocos, cada um por 10.000 ticks e com recuperação em instâncias novas.

## Evidência preparatória

O Rust passou em 15 testes, incluindo restauração 3D completa por 10.000 ticks e o mapa de 512 colisores. O WASM passou nos replays de corrida simples e corrida com rampa, salto, plataforma móvel, projéteis e objetivo único, além dos testes de mapa, geometria convexa inválida e quatro controladores. São evidências intermediárias; os recibos finais precisam corresponder às fontes finais.

Na suíte completa do Core passaram 4.634 testes e 268.249 asserções. As provas do compilador de mapa cobrem ordem de entrada, hash, poses, teto de 512, reserva de capacidade, getter, escala, campo extra e overflow.

O primeiro orçamento técnico de cinco milhões de unidades de fuel interrompeu o mapa de 512 colisores. A medição separada usou um teto diagnóstico de vinte milhões e percorreu 10.000 ticks: pico de 6.216.238 unidades, P95 de 0,93 ms, memória fixa de 32 MiB e crescimento recusado. O orçamento comum foi calibrado para dez milhões e precisa passar na qualificação final com esse valor. Nenhuma contagem de jogadores ou salas foi alterada. O teste de esgotamento de fuel continua obrigatório.

## Gate pendente

Confirmar os builds limpos, paridade 2D novamente e os dois cenários 3D em Bun, Chromium, Firefox, WebKit e CPython/Wasmtime. Só então marcar MP-06, registrar hashes e integrar os commits. Previsão, rewind e protocolo de turnos privados permanecem em MP-07; UI Kids e adaptadores continuam nas tarefas correspondentes do plano.

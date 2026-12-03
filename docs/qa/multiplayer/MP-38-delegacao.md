# Mensagem para a outra sessão: MP-38

Implemente a parte local da **MP-38, Mundo 3D**, em branch e worktree próprias, a partir da entrega final da MP-37 (`feat/multiplayer-game3d-advanced-mp37`; confira o HEAD real antes de começar). A frente principal ainda revisará e integrará a MP-37. Não incorporar as alterações financeiras em andamento nem editar a worktree da frente principal.

Leia a MP-38 do subplano 05 e os contratos comuns. Use a base e o contrato existentes para entregar APIs oficiais do motor, ponte e adaptador fino. Preserve a API didática e o comportamento individual. Não declare suporte apenas mudando `managedProjectRun` no descritor.

Separe o mundo publicado imutável dos deltas temporários da partida. Uma nova sala precisa começar no mundo publicado, sem mutações da anterior. Compile mapa, chunks e colliders dentro dos limites e conserve o hash do terreno. A partida compartilha entidades, objetivos e deltas limitados, sem retransmitir o mundo todo nem modificar o projeto do autor. Câmera, seleção e ferramenta pessoal ficam separadas do estado comum.

Entregue provas locais com o kernel qualificado e compilador real: três modos e híbrido, chunk atrasado, reset de sessão, descarte e nova carga, limite de colliders, modelos e cem ciclos. Faça revisão, regressões do motor, conferências de exemplos/código gerado e Chromium/WebGL, incluindo os dois temas Kids e acessibilidade. Execute ciclos e navegador isoladamente das suítes pesadas.

Não altere servidor, SDK, Core/contrato compartilhado, harness e runner comuns, catálogo, CI ou infraestrutura. Se uma dependência exigir esses arquivos, registre o contrato e a prova que faltam para a frente principal; não invente fallback. Reconexão online, publicação, permissões e homologação continuam dependendo das etapas correspondentes.

Não faça push, merge, deploy ou acesso a banco. Não marque a MP-38 inteira concluída. Entregue commits locais, relatório `MP-38.md`, evidências, revisão e pendências; altere apenas a linha Estado da MP-38 no subplano. Matriz e plano principal ficam com a integração.

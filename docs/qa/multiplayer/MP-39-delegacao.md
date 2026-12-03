# Mensagem para a outra sessão: MP-39

Implemente a parte local da **MP-39, Turtle**, em branch e worktree próprias a partir de `21e93a098`, HEAD da sua entrega revisada da MP-38. A frente principal está revisando e integrando a MP-38; eventuais correções comuns serão enviadas depois. Não edite a worktree principal nem incorpore alterações financeiras.

Leia as regras do repositório, a MP-39 em `docs/superpowers/plans/2026-11-29-multiplayer-completo/06-adaptadores-python.md`, os contratos comuns, `adapter-runtime-contract.ts`, `replicaAdapter.ts` e o runtime real em `packages/studio/src/runtime/python/turtle/`.

Entregue APIs oficiais de apresentação no Turtle, ponte tipada e adaptador fino `createPythonTurtleAdapter` sobre a base comum. Cada tartaruga compartilhada tem entidade, dono e geração; objetos Python e referências do canvas são locais. Preserve os desenhos e programas individuais. A posição confirmada, os turnos e o resultado vêm do kernel; velocidade de animação ou `forward`/`goto` locais não podem alterar a partida compartilhada sem uma ação autorizada ou um diagnóstico.

O desenho da sessão precisa ser limitado e reconstruível, sem duplicar segmentos na reaplicação do estado ou no retorno de uma participação. Use identidade de operação e geração quando o contrato existente permitir; não invente comandos de rede, efeito do kernel ou stream irrestrito de pixels. Defina e teste o limite do log/checkpoint e o comportamento quando ele acaba, incluindo desenho longo, `clear`, `reset`, fechamento, erro do interpretador e callbacks da sessão antiga. Interface e câmera permanecem locais.

Use o interpretador real e o compilador/kernel qualificados para provar cooperação, turnos, competição e o híbrido. Faça testes negativos de dono, geração, duplicação, privacidade e orçamento, regressões do Turtle, geração/conferência das fontes Python e uma bancada de navegador com os dois temas Kids e acessibilidade. Uma importação bem-sucedida ou uma ponte inteiramente simulada não substitui a execução real. Threads de transporte não chamam GUI; os eventos são consumidos no ciclo principal e as filas têm limite.

Não implemente SDK ou módulo `sz` provisório para contornar a MP-22. Não altere Core, contratos compartilhados, servidor, SDK, harness/runner comuns, catálogo, CI ou infraestrutura. Se faltar uma operação ou contrato para reconstruir o desenho corretamente, registre a necessidade e a prova correspondente para a frente principal, preservando o comportamento seguro; não declare essa parte concluída.

Execute um processo de teste por vez e confira a memória antes de baterias pesadas. Navegador e cem ciclos rodam separadamente. Suíte e tipos globais, Firefox/WebKit, registro no runner, publicação e aceite integrado ficam com a frente principal. A execução nativa pertence à MP-49; a prova no browser não a substitui.

Não faça push, merge, deploy ou acesso a banco. Entregue commits locais, `docs/qa/multiplayer/MP-39.md`, evidências, revisões, achados corrigidos e pendências. No acompanhamento, altere somente a linha Estado da MP-39 no subplano. Não marque a MP-39 inteira concluída nem altere a matriz ou o plano principal.

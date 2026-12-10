# Mensagem para a outra sessão: MP-38

Implemente a parte local da **MP-38, Mundo 3D**, em branch e worktree próprias. Use como base o HEAD final da MP-37, `23ed806b5`, e aplique primeiro o commit de revisão `1c187719402b84d4747938f911f6a1311ee0fca0`. A aplicação desse commit nessa base foi conferida com um índice Git isolado. Não incorpore as alterações financeiras da frente principal nem edite a worktree dela.

Leia as regras do repositório, a MP-38 em `docs/superpowers/plans/2026-11-29-multiplayer-completo/05-adaptadores-javascript.md`, os contratos comuns e `docs/qa/multiplayer/MP-37-integracao-20261203.md`.

Entregue APIs oficiais do motor, ponte e adaptador fino `createWorld3dAdapter` sobre a base comum existente. Preserve a API didática e o comportamento dos jogos individuais. O Mundo 3D precisa de contexto gerenciado real, ciclo de vida explícito e descarte comprovado; não declare suporte apenas mudando `managedProjectRun` no descritor. Aguarde o início real do projeto por uma notificação oficial, sem depender do menu anterior à execução do módulo.

Separe o mundo publicado imutável dos deltas temporários de cada partida. Uma nova sala começa no mundo publicado, sem alterações herdadas da sala anterior. Compile mapa, chunks e colliders dentro dos limites e conserve o hash do terreno. Compartilhe entidades, objetivos e deltas limitados, sem retransmitir o mundo inteiro nem modificar o projeto do autor. Separe câmera, seleção e ferramenta pessoal do estado comum. Mundos fora do orçamento precisam de diagnóstico localizado e sugestão de simplificação.

Use o kernel qualificado e o compilador real nos três modos e no híbrido. Não pule testes se o WASM estiver ausente: construa e qualifique pelo fluxo oficial. Cubra reset de sala, troca de revisão conservando a sala antiga, chunk atrasado, limite de colliders, troca de gerações, modelos atrasados ou recusados, pausa, descarte e nova carga. Reutilize o orçamento de apresentação e a remoção de gerações antigas antes da alocação das novas.

Faça revisão das alterações e regressões do motor, conferências de exemplos e código gerado, cem ciclos de recursos e Chromium com WebGL real. Use os dois temas e a identidade Kids, com acessibilidade. Rode navegador e ciclos isoladamente das suítes pesadas. Compare recursos gráficos sob a mesma configuração; o compositor automático tem custo próprio. Registre o que cada prova mede. Suíte global, tipos globais, Firefox/WebKit e aceite integrado ficam com a frente principal.

Não altere Core, contratos compartilhados, harness/runner comuns, servidor, SDK, catálogo, CI ou infraestrutura. Se uma implementação exigir mudar esses contratos, registre o ponto exato e a prova necessária para a integração, sem criar fallback, protocolo paralelo ou servidor fictício. Reconexão online, publicação, direitos e homologação dependem das etapas correspondentes e não devem ser declarados concluídos por simulação local.

Não faça push, merge, deploy ou acesso a banco. Entregue commits locais, relatório `docs/qa/multiplayer/MP-38.md`, evidências, achados corrigidos e pendências. Altere apenas a linha Estado da MP-38 no subplano, além dos arquivos da implementação e do QA. Não marque a tarefa inteira concluída; matriz e plano principal ficam com a frente principal.

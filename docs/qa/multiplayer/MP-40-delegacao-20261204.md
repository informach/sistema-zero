# Tarefa da outra sessão: MP-40 local, Pygame Zero

Continue pela parte local da **MP-40**, em worktree e branch próprias, a partir do commit local aprovado `46fb84d3f6753fb3de34defd87c128fde00f860f`. Não parta automaticamente do remoto. Esta base já incorpora a MP-39 local com a revisão da frente principal. A frente principal mantém a conclusão das MP-30 à MP-38.

Leia o plano principal, o subplano `06-adaptadores-python.md` e a adequação `11-adequacao-familia-kids-escola.md`. A entrega é a ponte/APIs oficiais do Pygame Zero e o adaptador fino sobre a base comum existente, com provas locais reais. Ela não equivale ao aceite integral da MP-40.

## Escopo

- Criar `createPythonPgzeroAdapter(bridge:PythonPgzeroBridge):Adapter`, a ponte correspondente e testes. A apresentação usa estado/efeitos do kernel qualificado, nunca uma segunda física Python.
- Dar ao renderer Pgzero uma camada de apresentação de quem hospeda, separada do desenho e dos Actors locais da criança. Tamanho de imagem atrasada ou ausente não altera collider, posição ou regra.
- Separar FPS de `update/draw` local do tick autoritativo. Teclado e toque enviam intenção limitada, no máximo 30/s. Soltar com modificadores, perder foco, parar e reiniciar não deixam teclas presas.
- Tratar handle/geração, ownership, animação, recursos atrasados, respawn, efeito único, privado próprio, pausa, restart e descarte. Não interceptar indiscriminadamente todos os objetos Python.
- Preservar jogos individuais e seus hooks. Camada compartilhada não conta como quadro do programa da criança nem entra na capa/miniatura com dados privados de participantes.
- Nos testes, dirigir a ponte em passos explícitos com compilador real, kernel qualificado e sala local. A base agora oferece `PlayerView.subscribeConfirmations(listener,onClose)` com o pacote completo: a lista de 50 efeitos da vista do painel é apenas resumo, não transporte.
- A MP-39 local já foi incorporada e pode servir de referência. Se o canal/registro definitivo do Pgzero depender da MP-22 ou de outra mudança compartilhada ainda não aceita, preparar e verificar as APIs diretas do motor. Não inventar um `sz`, SDK, handshake, endpoint ou fallback provisório para fazê-lo parecer integrado. Registrar precisamente o trecho que depende da frente principal.

## Fronteiras

- Não alterar Core, kernel Rust, contrato comum dos adaptadores, runner/harness comum, catálogo, direitos, financeiro, Auth/Members ou infraestrutura. Ajustes compartilhados estritamente necessários devem ser descritos e alinhados com a frente principal antes de conflitar com ela.
- Não registrar o motor como homologado, liberar o complemento, marcar MP-40 completa ou editar matriz/plano principal. No subplano, mudar somente a linha de estado da MP-40.
- Não fazer push, merge, deploy ou acessar banco. Gerar somente pelos scripts oficiais e registrar qualquer saída desatualizada da base antes de alterá-la.
- Manter o visual Kids e não usar cor como único identificador. Nenhum dado de criança real em fixtures.

## Verificação e entrega

Um processo pesado por vez. Não rodar global de tipos, build, navegador ou ciclos com menos de 4 GiB livres. Guardar logs e continuar somente o que não pressiona a memória, sem fechar programas da dona.

Conferir os três modos e híbrido, FPS diferentes com o mesmo estado do kernel, imagens atrasadas, colisão declarada, privado, foco, pausa e callback de execução antiga. Rodar regressões Pgzero, `check:pgzero-games`, `check:python-text-sources` e os geradores oficiais afetados. Chromium com runtime Python real, acessibilidade nos dois temas e cem ciclos, cada bateria sozinha. Tipos do escopo e Biome; suítes/tipos globais e Firefox/WebKit ficam na integração.

Fazer revisão técnica e corrigir os achados com testes que reprovem antes. Entregar commits pequenos em ordem, árvore limpa, relatório `docs/qa/multiplayer/MP-40.md`, evidências e limites das provas. Não apresentar como confirmação durável online o encaminhamento local de uma ação. Os dois achados do kernel relatados na MP-39 ficam com a frente principal.

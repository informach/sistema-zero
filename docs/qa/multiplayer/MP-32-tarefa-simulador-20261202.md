# Tarefa da sessão externa: simulador local da MP-32

## Base e coordenação

Implementar o núcleo local e o painel isolado do simulador da MP-32 em branch/worktree própria, partindo de `6a52e4447af9e56a0471166ba3bad056c651b755`, na branch local `feat/multiplayer-completo-20261129`. Essa base já inclui as entregas anteriores da MP-30/31 e os três commits da superfície Python. Não editar a worktree da frente principal nem incorporar arquivos pendentes dela.

Ler as regras aplicáveis do repositório e os contratos do plano em `docs/superpowers/plans/2026-11-29-multiplayer-completo/00-contratos-e-decisoes.md`, a MP-32 no subplano `04-editor-publicacao-e-mural.md` e o QA da MP-07. Seguir os contratos existentes; registrar incompatibilidades concretas antes de propor alterações fora do escopo.

## Resultado esperado

Entregar `createLocalRoom(config)` com controlador tipado para entrada de até quatro jogadores, entradas e ações por jogador, avanço determinístico, perfis de rede, pausa, reset e descarte. Respeitar a semântica de `join(slot)`, `injectNetwork(profile)`, `step`, `reset` e `dispose` prevista no plano. Definir claramente unidades, relógios, limites de filas e comportamento terminal.

Usar a simulação WASM real de `@sistemazero/multiplayer-sim/session`, a projeção por destinatário de `@sistemazero/multiplayer-sim/recipient` e a previsão existente de `@sistemazero/multiplayer-client/prediction`, onde aplicável. Não reimplementar física, regras ou previsão em TypeScript. Não usar um kernel falso para comprovar o funcionamento. Conferir o hash do artefato pelos mecanismos oficiais; numa worktree nova, produzir ou obter o WASM conforme o fluxo documentado, sem pular o teste por ausência do arquivo.

Implementar transporte virtual determinístico com atraso, jitter, perda, duplicatas e reordenação nos limites reais do protocolo. Separar rede simulada do relógio do kernel, conservar a ordem exigida pelo transporte e distinguir controles descartáveis de ações confirmadas. Não inventar confirmação durável de servidor.

O controlador confiável pode possuir a autoridade local; cada visão de jogador recebe somente sua projeção pública e seus dados privados. Não expor frames autoritativos, checkpoints ou segredos dos demais jogadores ao consumidor de uma visão. Simulação local dispensa assinatura, internet, convites e slots de hospedagem. Não abrir sockets nem chamar serviços de produção.

## Painel e fronteiras

Concentrar arquivos em `packages/studio/src/official-extensions/multiplayer/simulator/`, separando controlador/transporte TS de componentes TSX. Criar painel acessível com a identidade Kids, identificação dos quatro jogadores, foco alternável, controles de teste, pausa/reset e indicação clara de teste local. Usar um fixture de navegador que monte o componente real; ele deve observar projeções reais do controlador. Não apresentar um painel de estados como homologação dos dez motores.

Não alterar Core, compilador, persistência, catálogo/codec Python, ponte do tutor, SDK, runtime distribuído, publicação, financeiro ou infraestrutura. Não integrar ainda nos arquivos compartilhados das prévias do Estúdio, nem liberar o complemento contornando a MP-22. A integração com a ponte real e com as apresentações dos motores fica explicitamente pendente das MP-21/22 e dos adaptadores. Usar contratos tipados estreitos para essa conexão futura, sem implementar uma segunda ponte provisória.

## Verificação e entrega

- Comparar os mesmos replays contra uma instância direta do kernel real: cooperação, turnos, ação e cenário híbrido, incluindo 2D e 3D. Comparar hashes e resultados confirmados; isso comprova paridade com o kernel, não com um servidor remoto ainda não implementado.
- Cobrir quinto jogador recusado, entrada inválida, isolamento de estado privado, duplicatas, atrasos, reset com mensagens pendentes, callbacks antigos, pausa/retomada e descarte idempotente. Verificar limites de filas e ausência de efeitos duplicados.
- Exercitar o painel em navegador real, com teclado e toque quando aplicável. Rodar cem ciclos de reset/descarte e medir recursos e filas sem depender somente de screenshot ou de um contador de teste.
- Rodar testes direcionados por arquivo, tipos do código afetado e Biome. Se executar Python, usar CPython 3.14.2. Suíte completa do Estúdio e tipos globais serão repetidos na integração.
- Fazer revisão final, corrigir achados e entregar commits locais pequenos, lista de arquivos, comandos/resultados, evidências do navegador e pendências. Não fazer push, merge, deploy ou acessar banco remoto.
- Criar `docs/qa/multiplayer/MP-32.md`; atualizar somente a seção MP-32 do subplano 04, identificando o escopo local entregue. Não editar matriz 09 ou plano principal. Não marcar a MP-32 inteira concluída: a integração real com MP-21/22 e os aceites correspondentes continuam obrigatórios.

## Recebimento

Os sete commits foram incorporados à frente principal em 02/12/2026. A [revisão e a conferência conjunta](MP-32-integracao-20261202.md) ficam sob responsabilidade desta frente. A reserva externa deste escopo foi atendida; a MP-32 continua parcial pelas dependências descritas acima. A worktree externa não foi modificada nem apagada.

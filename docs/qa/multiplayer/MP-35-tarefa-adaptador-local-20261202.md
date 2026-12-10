# MP-35: ponte e adaptador locais do Jogo 2D Avançado

Entrega independente para a sessão externa enquanto a frente principal revisa a MP-33. Criar branch `feat/multiplayer-game2d-advanced-mp35` em worktree própria a partir de `83ac874e0`. Essa base é a entrega externa da MP-33; a revisão dela e a integração dos ajustes ficam na frente principal.

## Ler antes de implementar

- Plano principal e contratos em `docs/superpowers/plans/2026-11-29-multiplayer-completo/`.
- `00-contratos-e-decisoes.md`, especialmente §7 e §7.1.
- MP-35 no subplano `05-adaptadores-javascript.md`.
- `docs/qa/multiplayer/MP-33.md` e o código do adaptador/bridge do Jogo 2D.

## Escopo

Implementar bridge e adaptador do runtime real do Jogo 2D Avançado, com arquivos próprios em `packages/studio/src/official-extensions/multiplayer/adapters/` e testes/fixtures específicos do motor.

- Vincular entidades e gerações, propriedade, unidades/eixos, apresentação prevista/confirmada e entrada.
- Usar os parâmetros canônicos de plataforma em `campaignPhysics`, sem duplicar constantes ou implementar outra física compartilhada.
- Tratar salto, plataforma móvel, coleta concorrente, colisão, respawn, efeitos, pausa, reinício e descarte. Não duplicar placar ou deixar teclas presas.
- Usar o kernel qualificado e a sala local da MP-32 nos testes diretos. Cobrir cooperação, turnos, ação e o híbrido conforme as regras disponíveis; não alterar essas regras só para conseguir aprovação.
- Exercitar o runtime real em navegador, incluindo entrada, apresentação e cem ciclos. Preservar jogos individuais. Usar a identidade Kids e identificação por número, símbolo e cor.

O contrato e o harness comuns da MP-33 estão em revisão na frente principal. Não os alterar nem copiar o harness para manter uma segunda versão. Avançar no bridge, no adaptador e nos testes diretos, registrando as necessidades para a ligação ao runner comum na integração. Uma falha encontrada no contrato deve ser descrita; não contorná-la com cast ou permissividade.

## Fronteiras

Não criar servidor, SDK, ponte de prévia ou autorização provisórios. Não liberar o motor no catálogo, gerar homologação assinada ou declarar suporte online. MP-18/21/22 continuam obrigatórias. Pro/export ficam nas tarefas próprias.

Não modificar financeiro, direitos, infraestrutura, CI, matriz ou plano principal. Se fontes portáteis realmente precisarem mudar, executar os geradores e conferências oficiais do plano; arquivos compartilhados/gerados devem ficar em commit separado. Não editar gerados manualmente ou alterar contratos do Core para acomodar o adaptador.

## Verificação e entrega

Rodar testes direcionados e regressões afetadas, tipos do escopo e Biome. Fazer revisão e corrigir achados. Informar comandos, resultados, arquivos e limitações reais. Criar `docs/qa/multiplayer/MP-35.md`, atualizar somente o estado da MP-35 no subplano 05 e entregar commits locais pequenos.

Suíte completa, tipos globais, revisão e integração final ficam com a frente principal. Não fazer push, merge, deploy ou acessar banco remoto. Não marcar a MP-35 inteira concluída com evidências apenas locais.

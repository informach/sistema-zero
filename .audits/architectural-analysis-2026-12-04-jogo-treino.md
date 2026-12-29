# Auditoria arquitetural — Jogo de Treino — 04/12/2026

Escopo, achados, correções, evidências e limites estão no relatório canônico
[`docs/qa/2026-12-04-jogo-de-treino.md`](../docs/qa/2026-12-04-jogo-de-treino.md).

## Estrutura examinada

- Entrada: `training-game/index.ts` e manifesto; registro oficial e desbloqueios no host.
- Vocabulário: catálogo → blocos/paleta → IR/codec → parser e gerador JavaScript. Um catálogo,
  sem novo tradutor paralelo. Ganchos genéricos de áreas preservam as áreas antigas.
- Execução: `runtime.ts`, `runtimeMechanics.ts`, `runtimePieces.ts`, arte e estilos montados
  no mesmo runtime compacto, com descarte no contexto de projeto existente.
- Autoria: `authoring.ts`, `assembler.ts`, `lockIcon.ts`, `gapBlock.ts`, painel de cartões e
  limites da Ponte. Histórico de metadados integrado ao Blockly; sem pilha concorrente.
- Consumidores: capacidade do Estúdio separada de paleta; player e ruleRef dependem das frentes
  de bibliotecas. Evento de rodada não é credencial nem resultado verificado no servidor.

## Código morto e duplicação

Removidos `TRAINING_NAME_BLOCK`, seu ramo de codec e `isTrainingBlockType` sem consumidores.
Nenhum bloco registrado ou formato salvo foi removido. APIs públicas, métodos acessíveis por
`window.SZTreino` e registros dinâmicos não foram classificados como mortos por falta de import.

Não foi identificado motivo para segundo motor, novo serviço ou migração de banco nesta revisão.
O tipo genérico de áreas ainda se origina no módulo de áreas da primeira extensão; é um ponto
de organização de baixo risco, sem ciclo observado, e não justifica refatorar consumidores não
afetados. Evitou-se replicar arte oficial: um gerador copia os bytes canônicos com hash verificável.

## Riscos tratados

Ordem semântica na reconstrução; metadados perdidos; colisões de protótipo; loops de sorteio;
domínios numéricos e visuais; propriedade de animação/timers; foco e leitura; autoria nos cartões.
As regressões usam Blockly e runtime reais. A prova em navegadores usa o artefato compacto,
não uma implementação simulada do jogo.

## Limites arquiteturais explícitos

Ponte guiada em leitura; player/vínculos/conferência server-side pertencem a outras frentes;
16 peças atuais não implementam todas as representações da proposta. Nenhuma promessa clínica,
de acesso universal ou de currículo completo deriva da existência do motor.

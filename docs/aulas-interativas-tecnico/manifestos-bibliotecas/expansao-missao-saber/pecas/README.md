# Missão Saber — desafios de peças

Este lote contém os 15 desafios de peças da revisão
`informach/informach-apps@e26917c48774e10cd3587b060056de831790f597`, adaptados ao editor e ao player
de bibliotecas do Sistema Zero. A importação cria rascunhos para revisão editorial; os arquivos
não publicam atividades para os alunos.

Os 15 desafios têm [classificação editorial de dificuldade e BNCC](../CLASSIFICACAO-COMPLETA.md).
Os vínculos consideram as ações exigidas da criança: cálculos de área e volume executados pelo
motor para conferir encaixes não são automaticamente habilidades curriculares trabalhadas.

## Importação e edição

- Biblioteca completa: `bibliotecas/missao-saber-pecas.json`.
- Atividades avulsas: os 15 arquivos em `atividades/`.
- A origem `informach.missao-saber.pecas` e as chaves `pecas.<id>` preservam a identidade ao
  importar de novo. Cada atividade inclui variantes para família e profissional, orientações de
  mediação, faixa sugerida e marcações de habilidade.
- No editor, escolha **Montar figuras e sólidos**, selecione o desafio e ajuste a explicação ou a
  posição inicial. A referência da equipe fica em uma seção separada. Se a posição inicial já
  resolver o desafio, o editor avisa para espalhar as peças. O rascunho continua salvável;
  a validação privada recusa a prévia pronta, a aprovação e a publicação até haver trabalho para
  a criança. Revisões antigas continuam legíveis pelo contrato existente.

| Geometria | Desafios |
| --- | --- |
| Quadradinhos | Katamino 5×3, 5×4 e 5×6; quatro Ts no quadrado; cruz de pentominós; pentominós 8×8 e 6×10 |
| Cubinhos | Cubo 2×2×2, cubo Soma e Slothouber |
| Plano com giros | Tangram, T de quatro peças, cruz grega e quatro Ts na caixa |
| Sólidos | Pirâmide de duas peças |

## Como a criança usa

A criança pode escolher uma peça no desenho ou na lista e mover, girar ou virar com os botões.
As setas, R/E, F, Page Up/Page Down e X/Y oferecem o mesmo caminho pelo teclado, conforme a
geometria. O arrasto também funciona com mouse ou toque. Montagens espaciais têm vistas de cima,
frente, lado e perspectiva; elevar e tombar são ações explícitas.

**Salvar** conserva posições, orientações e espelhamento na tentativa da revisão aberta.
**Conferir** envia essa montagem ao servidor, que decide o resultado. A criança pode continuar
editando depois de uma tentativa que ainda precisa de ajustes. Recomeçar pede uma ação própria
e volta à posição inicial.

## Contrato de correção

- `pieces-v1` preserva a ordem dos oito giros/reflexões planos e dos 24 giros próprios espaciais.
- A malha confere cada célula: todas as peças devem caber no alvo, sem sobreposição e sem faltar
  uma célula.
- O plano livre usa interseção de polígonos e áreas, incluindo alvos que são união de partes.
  A folga de contato também é limitada pela área, evitando que figuras pequenas desapareçam na
  tolerância. O modo **caber** admite espaço vazio; **cobrir** exige preencher o alvo.
- Sólidos convexos conferem contenção, eixos de separação e volume. Faces que se tocam são
  permitidas; volumes sobrepostos ou montagens incompletas não passam.
- Qualquer montagem geometricamente válida pode passar. A referência não é comparada como uma
  sequência obrigatória de poses. A solução, a estratégia e o catálogo editorial não entram no
  bundle do player.
- Coordenadas, quantidades de vértices, chaves e orientações têm limites. Peças estrangeiras,
  propriedades de resultado declarado, geometrias degeneradas e partes sobrepostas são recusadas.

## Origem e verificação

`packages/core/src/activity-pieces/provenance.json` registra os hashes dos nove arquivos da fonte.
As formas, os objetivos, as estratégias e as referências dos 15 desafios foram preservados; as
cores usam a identidade do Sistema Zero. O pagamento e as classificações da aplicação de origem
não concedem autorização no Sistema Zero.

```bash
bun --no-env-file scripts/missao-saber/generate-pieces.ts
bun --no-env-file scripts/missao-saber/generate-pieces.ts --check
bun test packages/core/tests/activity-pieces.test.ts packages/core/tests/activity-pieces-geometry.test.ts
cd packages/member-shell && bun test tests/activity-pieces-fields.test.tsx
cd ../admin && bun test tests/activity-pieces-editor.test.tsx
```

As provas cobrem as 15 referências, soluções alternativas, poses salvas, entradas inválidas,
falsos positivos geométricos, alcance das soluções de malha pelos controles, renderização das
15 mesas, teclado, toque, edição e a separação do conteúdo privado. Os testes de toque usam o DOM
com uma matriz SVG controlada; a validação completa de navegadores continua pertencendo ao CI.

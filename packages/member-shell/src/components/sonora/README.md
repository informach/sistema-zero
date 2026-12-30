# Sonora no Kids e no Família

O editor é compartilhado por Criar, aulas e bibliotecas. A regra de faixa está em
`packages/core/src/activity-games/sonora.ts`. O Família monta o Realizador com a identidade visual
do Família, conta adulta e armazenamento separado. A cópia de uma pista transfere as notas e
durações entre partes da mesma música. Timbre, efeitos e controles de mixagem valem para o projeto.

| Faixa | Trabalho |
| --- | --- |
| Faísca | Melodia, Ritmo e Efeitos em 8 casas. Notas curtinhas ou compridas. |
| Explorador | As mesmas três pistas em 12 casas. Duração curta, média ou longa. |
| Construtor | Juntar, uma parte de 16 passos. |
| Inventor | Arranjo com até duas partes. |
| Arquiteto | Arranjo com baixo e até três partes. |
| Visionário | Mixagem, até quatro partes, volume, pan, mudo, solo e balanço. |
| Realizador e Família | A mesma mixagem em até oito partes. |

## Edição e reprodução

- Na sequência, escolher uma casa e tocar no palco troca apenas aquele som. Tocar outra vez
  na casa solta a seleção. Sem seleção, o próximo toque ocupa a primeira casa livre da pista.
  Tirar deixa uma pausa. As três casas de um mesmo número podem soar juntas.
- Na grade, arrastar a borda ou usar os botões de duração altera Melodia e Baixo.
  Uma nota termina no limite da parte ou antes da próxima de mesma altura. Batidas e efeitos
  continuam sendo disparos. O arraste só altera o histórico ao soltar.
- O fone isola a escuta temporariamente. A mixagem salva inclui Mudo e Solo. O WAV de uma pista
  exporta a pista isolada no relógio comum, incluindo pausas. O Estúdio continua recebendo
  a música e os efeitos pelo fluxo existente.

## Compatibilidade

As sequências anteriores continuam em `seq` até a primeira edição das casas. A nova sequência
usa `partes[0].camadas` e `seq` vazio. Cada posição é 8 vezes o passo mais o índice do som.
A duração opcional registra canal, posição e valor. Na sequência, 1, 2 e 3 indicam articulação
curta, média e longa. A Faísca usa 1 e 3. Na grade, o valor mede passos. Sem duração explícita
o motor conserva a amostra original. A avaliação conta ataques em passos distintos, inclusive
quando a nota se estende por várias casas.

Ao publicar, atualizar primeiro o avaliador no Members e depois os editores no Kids e Família.
Rodar as provas de Sonora no core e no member-shell, `tests/sonora-browser.mjs` no community-kids
e `tests/ferramenta-original-browser.mjs` no familia.

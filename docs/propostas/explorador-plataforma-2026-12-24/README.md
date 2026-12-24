# Explorador (7–8 anos): plataforma e galerias, proposta (24/12/2026)

Canvas: https://claude.ai/artifact/D4LynS8T4XhUbqWrAtQAgj (126 pranchas, 15 páginas). Só proposta: nada do app mudou.

- `gen/lib.mjs`: peças comuns (menu, botões, cartões, cores) e o mapa das imagens do canvas.
- `gen/p<N>-*.mjs`: as telas, com a nota da equipe de cada uma. `gen/gal.mjs`: peças das quatro galerias.
- `gen/artes*.mjs`: as figuras SVG. `assets/`: figuras geradas e cópias de imagens que já estão no repositório.
- `node gen/monta.mjs [página ou prancha]`: gera `project/*.dc.html`, mede e fotografa em `shots/`. Precisa de `project/support.js`, o `artifact-type/dc-runtime.js` do próprio canvas (não vai para o git). Sem filtro na última vez, para as alturas ficarem completas.
- `node gen/canvas.mjs`: gera `project/canvas.json` (páginas, fileiras e post-its).

Os cursos, as aulas e as partes citadas são os da trilha publicada em `docs/aulas-interativas/explorador/criacao-de-jogos`. Divisões da trilha, nomes de crianças e recados são exemplo. O desenho da menina marca o lugar do personagem 3D.

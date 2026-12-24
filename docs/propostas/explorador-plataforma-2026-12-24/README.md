# Explorador (7–8 anos): plataforma e galerias, proposta (24/12/2026)

Canvas: https://claude.ai/artifact/D4LynS8T4XhUbqWrAtQAgj (130 pranchas, 16 páginas). Só proposta: nada do app mudou.

- `gen/lib.mjs`: peças comuns (menu, botões, cartões, cores) e o mapa das imagens do canvas.
- `gen/p<N>-*.mjs`: as telas, com a nota da equipe de cada uma. `gen/gal.mjs`: peças das quatro galerias.
- `gen/artes*.mjs`: as figuras SVG. `assets/`: figuras geradas e cópias de imagens que já estão no repositório.
- `node gen/monta.mjs [página ou prancha]`: gera `project/*.dc.html`, mede e fotografa em `shots/`. Precisa de `project/support.js`, o `artifact-type/dc-runtime.js` do próprio canvas (não vai para o git). Sem filtro na última vez, para as alturas ficarem completas.
- `node gen/canvas.mjs`: gera `project/canvas.json` (páginas, fileiras e post-its).

Os cursos, as aulas e as partes citadas são os da trilha publicada em `docs/aulas-interativas/explorador/criacao-de-jogos`. Nomes de crianças, números e recados são exemplo. O desenho da menina marca o lugar do personagem 3D.

## Revisão de 24/12/2026: a proposta parte das telas de hoje

- **Fica como está:** o caminho da trilha, a lista, a janela do curso, o baú, as bibliotecas (mapa, lista, jogo) e o simulado. As pranchas dessas telas usam a foto do app (`assets/real-*.webp`, só a interface, sem dados de ninguém) ou repetem o desenho dele (`gen/p2-aprender.mjs`, com os nós `assets/no-*.webp`).
- **Aula:** o arranjo de hoje com quatro detalhes (barra com um pedaço por parte, "Para seguir" sem porcentagem e com Ouvir, um só botão de ajuda, letras maiores). O resto do interior não muda por faixa.
- **Unidades:** existem no banco (`members.editorial_track_units`) e no Admin; no Explorador há uma só. A divisão em três da primeira versão saiu.
- **Saiu por não existir no sistema:** próximo passo guardado em cada criação, "Até logo", versões do jogo, "Ver mexer", a festa de liga.
- **Retomar a aula (`gen/p14-retomar.mjs`):** a tela no lugar de "Recuperando seu progresso…" (`packages/member-shell/src/components/lesson-resume.tsx`), para as sete faixas, com espera, demora (8 s) e falha. Vale no Kids e no Família. O CSS da animação entra pelo `helmet` (`doc` em `lib.mjs`): estilo no corpo da prancha não vale no canvas.

# Faísca (5–6 anos): tudo no mesmo padrão

Proposta visual de 24/12/2026, aguardando avaliação. Nada mudou no app.
Canvas: https://claude.ai/artifact/3F4CDBMWSVBqWLsPH3jEkz (206 telas, 12 páginas).

## O que ela propõe

- **Uma peça para cada função** (página 1 do canvas). Seguir é amarelo, terminar é verde, tentar de novo é azul,
  a outra escolha é branca, chamar um adulto é marinho e vermelho só tira ou para.
- **Os cantos que ficaram sem o desenho da Faísca:** Meu espaço, personagem, quarto, certificados, bibliotecas,
  atividades, aula, ajuda, recados, Mural, menu, avisos, entrada e as janelas das quatro ferramentas.
- **Zappy animado** (gravado das animações oficiais em Edi SVG) e **família em flat 2D**.
- O caminho da trilha, as ilhas dos mapas, o miolo dos jogos e dos editores são os de hoje.

## Como refazer

1. `node gen/icones.mjs`: ícones usados.
2. `node gen/flat.mjs` e `node gen/zappy-animado.mjs <quadros>` + `python gen/zappy-animado.py <quadros> assets`: artes.
3. `node gen/monta.mjs [página ou prancha]`: monta em `project/`, mede a altura, acusa estouro e fotografa em `shots/`.
   Precisa do `project/support.js` (o `artifact-type/dc-runtime.js` do canvas).
4. `node gen/canvas.mjs`: posições, títulos e notas.

`gen/blobs.json` liga cada arte ao arquivo que subiu para o canvas. As artes que não estão em `assets/` vêm da
proposta do Explorador (`../explorador-plataforma-2026-12-24/assets`). Os três `inventario-*.md` são a varredura
das telas e dos botões de hoje que originou a proposta.

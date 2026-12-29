# A moldura dos editores do Família: prova no navegador (17/12/2026, lote D)

Canvas "Pensa do Família · proposta" (https://claude.ai/artifact/PpDtmtNf68vjEs42yn9FBu), critérios
6 e 7 do lote D. Pensa, Pinta, Molda e Estúdio com a moldura comum (`@sistemazero/ui/editor-frame`),
conferidos em Chromium com o CSS de verdade, nos playgrounds de cada pacote.

| Ferramenta | Endereço do playground |
| --- | --- |
| Pensa | `cd packages/pensa && bun run dev` → `http://localhost:5201/?familia=1&shell=0` |
| Pinta | `cd packages/pinta && bun run dev` → `http://127.0.0.1:5199/?familia=1` |
| Molda | `cd packages/molda && bun run dev` → `http://127.0.0.1:5198/?familia=1&modelo=1` |
| Estúdio | `cd packages/studio && bun run dev` → `http://127.0.0.1:5173/editor/familia-demo?familia=1` |

`prova.mjs` (Playwright; argumentos: nome, endereço, pasta das fotos) confere em 320, 390, 768,
1024 e 1440 px:

- nada de rolagem lateral;
- todo alvo do cabeçalho, da barra e do rodapé com 44 × 44 px no mínimo;
- nenhum alvo fora da tela sem um pai que role;
- todo controle com nome e nenhuma letra abaixo de 12 px;
- a letra ampliada (raiz em 200%) em 390 e 1024: as mesmas regras;
- o teclado em 390 e 1440: Enter abre "Ferramentas do Família", a seta anda, Esc fecha e o foco
  volta à seta; o lápis "Mudar o nome" com Enter põe o foco num campo; 25 Tabs pela moldura, todos
  com anel de foco.

O Pensa tem o cabeçalho próprio (`pz-ad-*`): roda com
`PARTES='.pz-ad-top,.pz-ad-bar,.pz-ad-foot' SR='.pz-sr-only'`. Ele mede em px, então a raiz em
200% não muda nada nele; o zoom do navegador é coberto pelas larguras estreitas.

Resultado em 17/12/2026: os quatro sem nenhuma falha (`FALHAS []`) e sem erro na página. O que a
prova pegou e foi corrigido: o lápis com 40 px de largura; com a letra ampliada, a direita do
cabeçalho saindo da tela e o corpo do editor passando por cima do rodapé (ui); as pílulas só de
ícone e as abas Modelar/Pintar/Animar cortadas a 320 px (Molda); "Quadro"/"Lista" com 40 px e o
"Mudar o nome" sem o foco no campo (Pensa). As fotos em `fotos/` são as da última rodada (256
cores). O Kids e as aulas não recebem `frame` e ficam como eram (testes de cada pacote).

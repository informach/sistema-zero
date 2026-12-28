# O computador das atividades nas sete faixas, proposta (28/12/2026)

Canvas: https://claude.ai/artifact/Bicp8skSzsHj5BtrhRYgKx (307 pranchas, 9 páginas). Só proposta: nada do app mudou, e nada
entra no app antes do sim dela.

O que ela pediu: refazer o desenho das atividades do computador simulado (mecânica `simulador`: Arquivos, Navegador, Texto,
Desenho, Slides, Planilha, Mensagens, Lixeira, Ajustes, laboratórios de Matemática e de Educação financeira, correção e
prévia no Admin) com o design system, a identidade de cada faixa e uma experiência que sirva à idade.

## Como está organizado

- Página 0: o mapa para a equipe. Páginas 1 a 7: uma por faixa, da Faísca ao Realizador. Página 8: o Admin.
- Em cada faixa, na ordem em que a criança encontra: a ilha no mapa das três bibliotecas, o computador e os arquivos, a
  pesquisa e as fontes, criar (texto, desenho, slides, planilha), Matemática, Educação financeira, exemplo, dica, quase e
  certo, quando algo não vem, tablet e celular, e a atividade dentro da aula.
- A prancha mostra só a tela, com o texto que a criança lê. A explicação para a equipe fica no post-it embaixo dela.

## O que vale na implementação

- **Uma moldura só:** o computador é o palco dentro da moldura dos jogos das bibliotecas (alto, balão do Zappy com Ouvir, palco e
  pé). O pedido, a ajuda e o ampliar não se repetem dentro dele. Conferir é verde.
- **Peças `kz-*` e régua da faixa**, sem CSS próprio (`simulador.css`, `sv-*`). As cores dos programas são fixas.
- **Os comandos são os do item escolhido**, numa linha só. Alvo de 44 px ou mais em todas as faixas.
- **Escadinha:** Faísca e Explorador abrem um programa e fazem uma ação por vez. A Faísca escolhe por figura, com nomes de
  brincadeira (Caixa, Procurar, Pintar, Descobrir, Lojinha, Cofrinho e História). Do Construtor em diante entram os passos da missão, a
  calculadora ao lado da compra e a pergunta final. No Arquiteto chegam a lista com detalhes e os atalhos de teclado; no
  Visionário, as versões; no Realizador, os documentos do trabalho.
- **O mapa ganha uma ilha com três paradas**, no lugar da janela com a lista de botões.
- **Os passos, o pedido e o estado da internet contam a mesma história** em cada tela.
- **Conteúdo:** no código só o Construtor tem missões (23 modelos). As missões das outras seis faixas, nas pranchas, são exemplo do
  jeito e da dificuldade de cada idade, e precisam ser escritas no modelo da atividade.

## Gerar de novo

- `gen/pc.mjs`: o computador (janela, barra, itens, comandos). `gen/t1` a `gen/t8`: as telas, com a nota de cada uma.
  `gen/mapa-lab.mjs`: a ilha. As peças do design system vêm de `faixas-no-padrao-2026-12-24/gen`,
  `padrao-plataforma-2026-12-24/gen` e `faisca-uniformizacao-2026-12-24/gen`.
- `node gen/monta.mjs [--f faisca,inventor] [Tela…]`: monta em `out/`, mede (corte, sobreposição, alvo) e fotografa em `shots/`.
  Precisa do `project/support.js` da proposta da Faísca, que não vai para o git (ou `DC_SUPPORT=<arquivo>`).
- `python gen/folha.py Tela1,Tela2 saida.png faixas|- colunas`: junta fotos numa folha.
- `node gen/canvas.mjs`: gera `out/canvas/project/` (pranchas e `canvas.json`). `gen/blobs.json` liga cada arte ao arquivo já
  enviado ao canvas.

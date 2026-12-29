# Digitação e Oficina de Ideias nas sete faixas, proposta (29/12/2026)

Canvas: https://claude.ai/artifact/SapaNXj3eqfq5xy4DNP2Y7 (314 pranchas, 8 páginas). Só proposta: nada do app mudou, e nada
entra no app antes do sim dela.

O que ela pediu: os dois programas com o design system e a identidade da plataforma, com boa experiência, em todas as faixas e
nos três lugares: dentro do Meu Computador, no bloco da aula e na biblioteca. E mais duas regras, no mesmo dia:

- Quando termina na aula, a atividade continua inteira na tela, **sem janela por cima**, com a opção de **Fazer de novo**.
- **Tudo na plataforma é padronizado:** a criança não sente diferença entre o que funciona de um jeito e o que funciona de outro.

## Como está organizado

- Página 0: o mapa para a equipe (os três lugares, a escadinha das idades, como termina na aula e as oito melhorias).
- Páginas 1 a 7: uma por faixa. As fileiras: chegar; Digitação na biblioteca, na aula e no Meu Computador; Oficina na
  biblioteca, na aula e no Meu Computador. Cada uma com começo, meio, quase, certo, dica, fim, tablet e celular.
- A prancha mostra só a tela, com o texto que a criança lê. A explicação para a equipe fica no post-it embaixo dela.

## O que vale na implementação

- **Uma atividade só nos três lugares** (`packages/ui/src/kids/computador/programa.tsx`): o que muda é o que está em volta. O
  pedido fica no balão do Zappy, com um Ouvir. Embaixo da atividade ficam Dica e Recomeçar (e Desfazer na Oficina, do Construtor em diante) de um
  lado e uma ação principal do outro. O retorno aparece no balão.
- **Na aula, a atividade fica dentro do cartão do bloco** (`.sz-lesson-block`), como o Estúdio e as outras: uma aula pode ter vários
  blocos. Só no Expandir ela ocupa a tela toda, sem cartão.
- **Na aula, os controles também ficam no cartão:** Dica, Recomeçar (Fazer de novo no fim), Desfazer e Conferir são da atividade.
  O pé da aula tem só o que é da aula, nas sete faixas: Anterior, o que falta, a ajuda e Próxima parte, que acende quando todos os
  blocos da parte terminam. No app, `MissaoNaAula` (`member-shell/src/components/simulador/na-aula.tsx`) leva esses botões para o
  pé da aula com `createPortal`: é isso que sai, e vale para todo programa do computador.
- **Nada muda no padrão da aula** (`faixas-no-padrao-2026-12-24`, `gen/t7-aula.mjs`): o alto com as partes, as duas alças, a tarja verde
  "Faça você", Expandir e Reduzir, os botões da atividade numa fileira só, no centro, e o pé são os de sempre.
- **O fim, como em `faisca-game-lesson.tsx`:** o que a pessoa fez fica na tela, Recomeçar vira Fazer de novo e o próximo passo
  acende (Próxima rodada, Próxima frase ou Próxima parte). Saem a janela "Rodada completa!" e o "Concluir rodada".
- **Digitação:** não tem Conferir, porque a última letra certa termina a rodada. Amarelo é a tecla da vez. O ritmo para sozinho
  quando a pessoa para. Do Construtor em diante, o fim mostra as teclas para treinar mais. No Visionário a tecla só acende
  quando a pessoa demora. O ritmo só informa: não vale estrela nem libera nada (Guia de Perfis).
- **Oficina de Ideias:** "O combinado" fica à vista e só recebe os vistos depois de Conferir. O mapa tem três paradas no Básico, uma por pedido, e o desafio final, como no aplicativo. No
  Visionário a primeira rodada começa com 100 copos, porque com 60 copos a R$ 5 ela já abre resolvida.
- **Meu Computador:** Digitação e Oficina de Ideias entram na mesa e continuam em "Programas".
- **Palavra nunca parte no meio**, e alvo de 44 px ou mais (o submenu da plataforma fica como já é).

## Gerar de novo

- `gen/base.mjs`, `gen/teclado.mjs` e `gen/oficina.mjs`: as peças. `gen/t1` a `gen/t3` e `gen/t8`: as telas. `gen/mapa-nosso.mjs`: os
  mapas. `gen/bib-digitacao.json`: as frases reais das bibliotecas. O resto vem das propostas `faixas-no-padrao-2026-12-24`,
  `padrao-plataforma-2026-12-24`, `faisca-uniformizacao-2026-12-24` e `computador-das-atividades-2026-12-28`.
- `node gen/monta.mjs [--f faisca,inventor] [Tela…]`: monta em `out/`, mede (corte, sobreposição, alvo) e fotografa em `shots/`.
  Precisa do `project/support.js` da proposta da Faísca, que não vai para o git (ou `DC_SUPPORT=<arquivo>`).
- `node gen/palavras.mjs [faixas]`: acha palavra partida no meio.
- `python gen/folha.py Tela1,Tela2 saida.png faixas|- colunas`: junta fotos numa folha. `python gen/mini.py`: as miniaturas da página 0.
- `node gen/canvas.mjs`: gera `out/canvas/project/` (pranchas e `canvas.json`). `gen/blobs.json` liga cada arte ao arquivo já
  enviado ao canvas.

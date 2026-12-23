# Toca que eu pulo

Trilha **Criação de Jogos · Faísca**, item 3. O item 1 é o curso do Pinta "Meu primeiro
desenho no Pinta", que entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | Toca no gato, e ele pula e faz um som |
| A ideia | Toque e resposta: nada acontece até alguém tocar. |
| Blocos novos | Ao tocar, Som, Carinha |
| Referência | EI03CO08, EI03CO09 |
| Como observar (do guia) | Mostra o que ela fez (o toque) e o que aconteceu (o pulo) |
| Longe da tela | Brinquem de estátua: a criança só se mexe quando alguém toca no ombro dela. |
| BNCC (marcações do curso) | EI03CO08, EI03CO09 |
| Competências socioemocionais | Reconhecer o que sente |
| Palco | 2D |

## As quatro partes

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. Estátua! | `criacao-de-jogos-faisca-a02-p01` | Toque na bandeira verde. Depois, toque no gato e veja o que acontece. |
| 2. Tocou, pulou | `criacao-de-jogos-faisca-a02-p02` | Ligar o toque no gato ao pulo. |
| 3. Tocou, fez um som | `criacao-de-jogos-faisca-a02-p03` | Juntar um som à resposta do gato. |
| 4. A resposta é sua | `criacao-de-jogos-faisca-a02-p04` | Escolher um som ou uma carinha para o gato e enviar o jogo. |

O projeto é o mesmo nas partes 2, 3 e 4. Cada parte termina com um resultado no palco. O bloco "Conheça a aula" entra na parte 1 (tema jogo).

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`: a aula, com o jogo para experimentar, o projeto inicial, o gabarito de cada
  parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no
  modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_cara, sz_cv_pular, sz_cv_som, sz_frame_cv_tocar).
- `toca-que-eu-pulo-inicio.szproject.json` e `toca-que-eu-pulo.szproject.json`: o projeto inicial e um final possível.
- [Roteiro](../roteiros/toca-que-eu-pulo.md) e [storyboard](../producao-flat2d/toca-que-eu-pulo.storyboard.md) dos quatro vídeos.

## Para publicar

- Produzir os quatro vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts`
  com `--trilha docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças da faixa num tablet de verdade.

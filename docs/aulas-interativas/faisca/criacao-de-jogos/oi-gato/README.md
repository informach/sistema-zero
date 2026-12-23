# Oi, Gato!

Trilha **Criação de Jogos · Faísca**, item 2. O item 1 é o curso do Pinta "Meu primeiro
desenho no Pinta", que entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | Faz o gato andar e, depois, pular quando toca na bandeira |
| A ideia | Ordem: uma coisa acontece primeiro e a outra acontece depois. |
| Blocos novos | Começar, Andar, Pular |
| Referência | EI03CO02, EF01CO02 |
| Como observar (do guia) | Aponta o que o gato faz primeiro e o que faz depois |
| Longe da tela | Na hora de se vestir, pergunte o que vem primeiro e o que vem depois. |
| BNCC (marcações do curso) | EI03CO02, EF01CO02 |
| Competências socioemocionais | Rever uma decisão |
| Palco | 2D |

## As quatro partes

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. Primeiro e depois | `criacao-de-jogos-faisca-a01-p01` | Toque na bandeira verde e olhe o gato. O que ele faz primeiro? |
| 2. O gato anda | `criacao-de-jogos-faisca-a01-p02` | Pôr o Andar embaixo da bandeira e ver o gato andar. |
| 3. E depois, pula | `criacao-de-jogos-faisca-a01-p03` | Pôr o Pular depois do Andar. |
| 4. O gato do seu jeito | `criacao-de-jogos-faisca-a01-p04` | Escolher quantas casas o gato anda e enviar o jogo. |

O projeto é o mesmo nas partes 2, 3 e 4. Cada parte termina com um resultado no palco. O bloco "Conheça a aula" entra na parte 1 (tema video) e na parte 2 (tema estudio).

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`: a aula, com o jogo para experimentar, o projeto inicial, o gabarito de cada
  parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no
  modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_pular, sz_frame_cv_comecar).
- `oi-gato-inicio.szproject.json` e `oi-gato.szproject.json`: o projeto inicial e um final possível.
- [Roteiro](../roteiros/oi-gato.md) e [storyboard](../producao-flat2d/oi-gato.storyboard.md) dos quatro vídeos.

## Para publicar

- Produzir os quatro vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts`
  com `--trilha docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças da faixa num tablet de verdade.

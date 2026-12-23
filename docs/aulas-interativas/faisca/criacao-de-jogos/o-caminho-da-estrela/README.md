# O caminho da estrela

Trilha **Criação de Jogos · Faísca**, item 4. O item 1 é o curso do Pinta "Meu primeiro
desenho no Pinta", que entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | Leva o gato até a estrela e tenta outro caminho |
| A ideia | Caminho: uma casa de cada vez. Mais de um caminho pode chegar ao mesmo lugar. |
| Blocos novos | as setas do Andar |
| Referência | EI03CO04, EI03CO05, EF01CO03 |
| Como observar (do guia) | Mostra com o dedo onde o gato parou e o que falta para chegar |
| Longe da tela | No chão com quadrados, um dá as ordens (para o lado, para a frente) e o outro anda. |
| BNCC (marcações do curso) | EI03CO04, EI03CO05, EF01CO03 |
| Competências socioemocionais | Persistir diante do erro, Rever uma decisão |
| Palco | 2D |

## As quatro partes

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. Um passo de cada vez | `criacao-de-jogos-faisca-a03-p01` | Toque na bandeira verde e siga o caminho do gato com o dedo. |
| 2. Uma casa de cada vez | `criacao-de-jogos-faisca-a03-p02` | Pôr blocos Andar até o gato ficar embaixo da estrela. |
| 3. A seta que sobe | `criacao-de-jogos-faisca-a03-p03` | Mudar a seta de um Andar para o gato subir até a estrela. |
| 4. Outro caminho | `criacao-de-jogos-faisca-a03-p04` | Trocar as setas para tentar outro caminho e enviar o jogo. |

O projeto é o mesmo nas partes 2, 3 e 4. Cada parte termina com um resultado no palco. O bloco "Conheça a aula" entra na parte 2 (tema botoes).

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`: a aula, com o jogo para experimentar, o projeto inicial, o gabarito de cada
  parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no
  modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_cara, sz_cv_som, sz_frame_cv_comecar, sz_frame_cv_encostar).
- `o-caminho-da-estrela-inicio.szproject.json` e `o-caminho-da-estrela.szproject.json`: o projeto inicial e um final possível.
- [Roteiro](../roteiros/o-caminho-da-estrela.md) e [storyboard](../producao-flat2d/o-caminho-da-estrela.storyboard.md) dos quatro vídeos.

## Para publicar

- Produzir os quatro vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts`
  com `--trilha docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças da faixa num tablet de verdade.

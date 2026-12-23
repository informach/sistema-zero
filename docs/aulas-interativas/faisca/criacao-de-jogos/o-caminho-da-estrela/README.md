# O caminho da estrela

Trilha **Criação de Jogos · Faísca**, item 4. O item 1 é o curso do Pinta "Meu primeiro
desenho no Pinta", que entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | Monta o caminho e programa o que acontece na chegada |
| A ideia | O número escolhe a distância. A seta escolhe a direção. Encostar dispara a reação. |
| Blocos novos | a seta do Andar e o evento Encostar |
| Referência | EI03CO04, EI03CO05, EF01CO03 |
| Como observar (do guia) | Mostra com o dedo onde o gato parou e o que falta para chegar |
| Longe da tela | No chão com quadrados, um dá as ordens (para o lado, para a frente) e o outro anda. |
| BNCC (marcações do curso) | EI03CO04, EI03CO05, EF01CO03 |
| Competências socioemocionais | Persistir diante do erro, Rever uma decisão |
| Palco | 2D |

## Duas aulas em cinco partes

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. Um passo de cada vez | `criacao-de-jogos-faisca-a03-p01` | Toque na bandeira verde e siga o caminho do gato com o dedo. |
| 2. Duas casas para a direita | `criacao-de-jogos-faisca-a03-p02` | Montar o Começar e usar um Andar com o número 2 para parar embaixo da estrela. |
| 3. Uma casa para cima | `criacao-de-jogos-faisca-a03-p03` | Acrescentar um Andar de uma casa para cima e testar o caminho completo. |
| 4. O som da estrela | `criacao-de-jogos-faisca-a03-p04` | Criar o grupo Encostar e fazer o gato tocar um som quando chegar à estrela. |
| 5. O sorriso do gato | `criacao-de-jogos-faisca-a03-p05` | Acrescentar uma carinha na chegada, testar o jogo e enviar o projeto. |

Aula 1 · O caminho do gato (partes 1 a 3). Aula 2 · A festa da chegada (partes 4 e 5). A primeira aula começa com a mesa vazia. As outras continuam o mesmo projeto; se a criança não tiver o dela, ele já vem como a aula anterior terminou. Só a última parte pede envio. Cada parte termina com um resultado no palco. O bloco "Conheça a aula" entra na parte 2 (tema botoes).

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`, `aula-2.manifesto.json`: as aulas, com o jogo para experimentar, o projeto inicial, o gabarito de cada
  parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no
  modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_cara, sz_cv_som, sz_frame_cv_comecar, sz_frame_cv_encostar).
- `o-caminho-da-estrela-inicio.szproject.json` e `o-caminho-da-estrela.szproject.json`: o projeto inicial e um final possível.
- [Roteiro](../roteiros/o-caminho-da-estrela.md) e [storyboard](../producao-flat2d/o-caminho-da-estrela.storyboard.md) dos 5 vídeos.

## Para publicar

- Produzir os 5 vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts`
  com `--trilha docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças da faixa num tablet de verdade.

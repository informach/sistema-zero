# Pega três estrelas!

Trilha **Criação de Jogos · Faísca**, item 7. O item 1 é o curso do Pinta "Meu primeiro
desenho no Pinta", que entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | Faz o gato ganhar três estrelas e comemorar |
| A ideia | O combinado do jogo: encostou, ganhou. Juntou três, acabou. |
| Blocos novos | Ganhar estrela (Encostar, Juntar e Fim já vêm prontos) |
| Referência | EI03CO04; Matemática: contagem |
| Como observar (do guia) | Conta as estrelas e diz qual é o combinado do jogo |
| Longe da tela | Escondam três objetos. Achou, guarda na caixa. Com três, tem festa! |
| BNCC (marcações do curso) | EI03CO04, EI03ET07 |
| Competências socioemocionais | Esperar a vez e combinar regras, Persistir diante do erro |
| Palco | 2D |

## As quatro partes

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. O combinado do jogo | `criacao-de-jogos-faisca-a06-p01` | Toque na bandeira verde e conte as estrelas que o gato ganha. |
| 2. Encostou, ganhou | `criacao-de-jogos-faisca-a06-p02` | Pôr o Ganhar estrela no bloco Encostar. |
| 3. Um som para cada estrela | `criacao-de-jogos-faisca-a06-p03` | Pôr um som no bloco Encostar. |
| 4. O lugar do seu jogo | `criacao-de-jogos-faisca-a06-p04` | Escolher outro lugar, conferir que o combinado continua e enviar o jogo. |

O projeto é o mesmo nas partes 2, 3 e 4. Cada parte termina com um resultado no palco.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`: a aula, com o jogo para experimentar, o projeto inicial, o gabarito de cada
  parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no
  modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_cara, sz_cv_estrela, sz_cv_fim, sz_cv_pular, sz_cv_repetir, sz_cv_som, sz_frame_cv_comecar, sz_frame_cv_encostar, sz_frame_cv_juntar).
- `pega-tres-estrelas-inicio.szproject.json` e `pega-tres-estrelas.szproject.json`: o projeto inicial e um final possível.
- [Roteiro](../roteiros/pega-tres-estrelas.md) e [storyboard](../producao-flat2d/pega-tres-estrelas.storyboard.md) dos quatro vídeos.

## Para publicar

- Produzir os quatro vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts`
  com `--trilha docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças da faixa num tablet de verdade.

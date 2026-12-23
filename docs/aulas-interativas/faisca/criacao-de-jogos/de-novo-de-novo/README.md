# De novo, de novo!

Trilha **Criação de Jogos · Faísca**, item 5. O item 1 é o curso do Pinta "Meu primeiro
desenho no Pinta", que entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | Faz o sapo repetir o pulo e escolhe quantas vezes |
| A ideia | Repetição: o que está dentro do bloco acontece de novo. |
| Blocos novos | Repetir, Tocar (nota) |
| Referência | EI03CO01 |
| Como observar (do guia) | Mostra o que se repete e muda quantas vezes |
| Longe da tela | Inventem uma dança de um gesto só. A criança diz quantas vezes todos fazem. |
| BNCC (marcações do curso) | EI03CO01 |
| Competências socioemocionais | Persistir diante do erro |
| Palco | 2D |

## As quatro partes

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. Faz de novo | `criacao-de-jogos-faisca-a04-p01` | Toque na bandeira verde e conte os pulos do sapo. |
| 2. Dentro do Repetir | `criacao-de-jogos-faisca-a04-p02` | Pôr o Pular dentro do Repetir. |
| 3. Mais vezes | `criacao-de-jogos-faisca-a04-p03` | Mudar quantas vezes o sapo pula. |
| 4. A música da dança | `criacao-de-jogos-faisca-a04-p04` | Escolher quantas vezes repetir, pôr um sino e enviar o jogo. |

O projeto é o mesmo nas partes 2, 3 e 4. Cada parte termina com um resultado no palco.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`: a aula, com o jogo para experimentar, o projeto inicial, o gabarito de cada
  parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no
  modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_nota, sz_cv_pular, sz_cv_repetir, sz_frame_cv_comecar).
- `de-novo-de-novo-inicio.szproject.json` e `de-novo-de-novo.szproject.json`: o projeto inicial e um final possível.
- [Roteiro](../roteiros/de-novo-de-novo.md) e [storyboard](../producao-flat2d/de-novo-de-novo.storyboard.md) dos quatro vídeos.

## Para publicar

- Produzir os quatro vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts`
  com `--trilha docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças da faixa num tablet de verdade.

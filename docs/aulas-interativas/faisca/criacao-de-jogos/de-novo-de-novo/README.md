# De novo, de novo!

Trilha **Criação de Jogos · Faísca**, item 5. O item 1 é o curso do Pinta "Meu primeiro
desenho no Pinta", que entra na trilha à mão, antes dos 7.

| | |
| --- | --- |
| O que a criança faz | Faz o sapo repetir o pulo, escolhe quantas vezes e põe um sino na dança |
| A ideia | Repetição: o que está dentro do bloco acontece de novo. O que está fora acontece uma vez só. |
| Blocos novos | Repetir, Tocar (nota) |
| Referência | EI03CO01 |
| Como observar (do guia) | Mostra o que se repete e muda quantas vezes |
| Longe da tela | Inventem uma dança de um gesto só. A criança diz quantas vezes todos fazem. |
| BNCC (marcações do curso) | EI03CO01 |
| Competências socioemocionais | Persistir diante do erro |
| Palco | 2D |

## Duas aulas em cinco partes

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. Faz de novo | `criacao-de-jogos-faisca-a04-p01` | Toque na bandeira verde e conte os pulos do sapo. |
| 2. Dentro do Repetir | `criacao-de-jogos-faisca-a04-p02` | Montar o Começar e o Repetir, com o Pular dentro. |
| 3. Mais vezes | `criacao-de-jogos-faisca-a04-p03` | Mudar quantas vezes o sapo pula. |
| 4. O sino no fim | `criacao-de-jogos-faisca-a04-p04` | Pôr um sino embaixo do Repetir e ouvir quando ele toca. |
| 5. A música da dança | `criacao-de-jogos-faisca-a04-p05` | Escolher o lugar do sino, dentro ou fora do Repetir, e enviar o jogo. |

Aula 1 · O sapo pula de novo (partes 1 a 3). Aula 2 · A música da dança (partes 4 e 5). A primeira aula começa com a mesa vazia. As outras continuam o mesmo projeto; se a criança não tiver o dela, ele já vem como a aula anterior terminou. Só a última parte pede envio. Cada parte termina com um resultado no palco.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`, `aula-2.manifesto.json`: as aulas, com o jogo para experimentar, o projeto inicial, o gabarito de cada
  parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no
  modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_nota, sz_cv_pular, sz_cv_repetir, sz_frame_cv_comecar).
- `de-novo-de-novo-inicio.szproject.json` e `de-novo-de-novo.szproject.json`: o projeto inicial e um final possível.
- [Roteiro](../roteiros/de-novo-de-novo.md) e [storyboard](../producao-flat2d/de-novo-de-novo.storyboard.md) dos 5 vídeos.

## Para publicar

- Produzir os 5 vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts`
  com `--trilha docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças da faixa num tablet de verdade.

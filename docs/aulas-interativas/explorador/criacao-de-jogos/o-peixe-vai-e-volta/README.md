# O peixe vai e volta

Trilha **Criação de Jogos · Explorador**, item 3 de 8. Serve a quem começa hoje e a quem veio da Faísca.

| | |
| --- | --- |
| O que a criança faz | Monta um grupo de passos que se repete e uma música que toca uma vez |
| A ideia | O que está dentro do Repetir acontece de novo. O que está fora acontece uma vez. |
| Blocos novos | Repetir, Virar, Tocar (nota), Trocar pose |
| Novo para quem veio da Faísca | Um grupo de quatro passos na ordem certa dentro do Repetir, a virada do personagem e a troca de pose. |
| Desafio extra (opcional) | O peixe troca de pose enquanto nada. |
| Referência | Guia do Explorador: repetição contada, grupos iguais, animação com poses |
| Como observar | a criança mostra com o dedo o que está dentro e o que está fora do Repetir |
| Longe da tela | Inventem uma dança de quatro passos. Repitam três vezes e batam uma palma só no final. |
| BNCC (marcações do curso) | EF02CO02, EF02MA10, EF03MA07, EF15AR26 |
| Competências socioemocionais | Persistir diante do erro, Rever uma decisão |
| Palco | 2D |

## Aula 1 · De novo e de novo

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. De novo e uma vez só | `criacao-de-jogos-explorador-a03-p01` | Toque na bandeira verde. Quantas vezes o peixe vai e volta? E a música, quantas vezes toca? |
| 2. O bloco que repete | `criacao-de-jogos-explorador-a03-p02` | Pôr um Andar dentro do Repetir e contar as casas. |
| 3. Antes de rodar: quantas casas? | quiz ilustrado | Prever: O peixe vai fazer este programa. Até onde ele nada? |
| 4. Vai e volta | `criacao-de-jogos-explorador-a03-p03` | Levar a volta para dentro do Repetir. |

## Aula 2 · O nado e a música

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. A virada | `criacao-de-jogos-explorador-a03-p04` | Pôr um Virar depois de cada Andar. |
| 2. A música do final | `criacao-de-jogos-explorador-a03-p05` | Tocar duas notas depois que o Repetir termina. |
| 3. O nado do seu jeito | `criacao-de-jogos-explorador-a03-p06` | Mudar o tamanho do nado ou a música e enviar. |

A mesa começa vazia: só os personagens e o cenário vêm prontos. A segunda aula continua o mesmo projeto; se a criança não tiver o dela, ele vem como a primeira terminou. Só a última parte pede o envio do jogo. No quiz, a pergunta mostra o programa em blocos, cada resposta é uma figura do palco e a cena roda depois da resposta. O Ouvir lê tudo.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json` e `aula-2.manifesto.json`: as aulas, com o jogo para experimentar, o projeto inicial, o gabarito de cada parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_desenho, sz_cv_nota, sz_cv_repetir, sz_cv_virar, sz_frame_cv_comecar).
- `o-peixe-vai-e-volta-inicio.szproject.json` e `o-peixe-vai-e-volta.szproject.json`: o projeto inicial e um final possível, com o desafio extra.
- [Roteiro](../roteiros/o-peixe-vai-e-volta.md) e [storyboard](../producao-flat2d/o-peixe-vai-e-volta.storyboard.md) dos 6 vídeos.

## Para publicar

- Produzir os 6 vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts` com `--trilha docs/aulas-interativas/explorador/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças de 7 e 8 anos num tablet de verdade.

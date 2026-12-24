# O robô explorador

Trilha **Criação de Jogos · Explorador**, item 1 de 8. Serve a quem começa hoje e a quem veio da Faísca.

| | |
| --- | --- |
| O que a criança faz | Monta um caminho com três ordens e leva o robô até o foguete |
| A ideia | Um programa é uma lista de ordens. O robô faz uma por vez, de cima para baixo. |
| Blocos novos | Começar, Andar (seta e número), Som |
| Novo para quem veio da Faísca | Primeiros passos. A novidade é planejar um desvio, prever onde o robô para e consertar o caminho. |
| Desafio extra (opcional) | O robô comemora com um pulo. |
| Referência | Guia do Explorador: sequência, posição e direção, previsão e depuração guiada |
| Como observar | antes de rodar, a criança aponta onde acha que o robô vai parar |
| Longe da tela | Um adulto vira robô e só anda quando ouve uma ordem. A criança o leva até a porta desviando de uma cadeira. |
| BNCC (marcações do curso) | EF02CO02, EF02MA12, EF03MA12 |
| Competências socioemocionais | Persistir diante do erro, Rever uma decisão |
| Palco | 2D |

## Aula 1 · O robô explorador

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. O caminho mais esperto | `criacao-de-jogos-explorador-a01-p01` | Toque em Rodar. Por onde o robô passa para não acordar o cachorro? |
| 2. A primeira ordem | `criacao-de-jogos-explorador-a01-p02` | Pôr o Começar e o Andar e fazer o robô subir uma casa. |
| 3. Antes de rodar: onde o robô para? | quiz ilustrado | Prever: O robô vai fazer este programa. Onde ele para? |
| 4. Por cima do cachorro | `criacao-de-jogos-explorador-a01-p03` | Pôr outro Andar e escolher quantas casas faltam para ficar em cima do foguete. |
| 5. A chegada | `criacao-de-jogos-explorador-a01-p04` | Descer até o foguete e fazer um som na chegada. |
| 6. O caminho do seu jeito | `criacao-de-jogos-explorador-a01-p05` | Mudar o foguete de lugar, consertar o caminho e enviar. |

A mesa começa vazia: só os personagens e o cenário vêm prontos. Só a última parte pede o envio do jogo. No quiz, a pergunta mostra o programa em blocos, cada resposta é uma figura do palco e a cena roda depois da resposta. O Ouvir lê tudo. O bloco "Conheça a aula" aparece com os vídeos 1 (jogo), 2 (estudio), 3 (botoes).

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json`: a aula, com o jogo para experimentar, o projeto inicial, o gabarito de cada parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_pular, sz_cv_som, sz_frame_cv_comecar).
- `o-robo-explorador-inicio.szproject.json` e `o-robo-explorador.szproject.json`: o projeto inicial e um final possível, com o desafio extra.
- [Roteiro](../roteiros/o-robo-explorador.md) e [storyboard](../producao-flat2d/o-robo-explorador.storyboard.md) dos 5 vídeos.

## Para publicar

- Produzir os 5 vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts` com `--trilha docs/aulas-interativas/explorador/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças de 7 e 8 anos num tablet de verdade.

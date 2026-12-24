# Meu jogo de explorador

Trilha **Criação de Jogos · Explorador**, item 8 de 8. Serve a quem começa hoje e a quem veio da Faísca.

| | |
| --- | --- |
| O que a criança faz | Desenha o personagem e monta um jogo de alcançar a estrela |
| A ideia | Um jogo tem personagem, uma regra e um final. Para melhorar, mude uma coisa e teste. |
| Blocos novos | Crescer; os outros já apareceram na trilha e são explicados de novo |
| Novo para quem veio da Faísca | O próprio desenho dentro do jogo e a melhoria com uma mudança e um teste. |
| Desafio extra (opcional) | A estrela muda de tamanho quando foge. |
| Referência | Guia do Explorador: jogo curto com uma regra e um encerramento, depuração guiada |
| Como observar | a criança explica a regra do jogo para outra pessoa antes de mostrar |
| Longe da tela | Mostrem o jogo a alguém sem explicar nada. Depois, perguntem o que a pessoa entendeu da regra. |
| BNCC (marcações do curso) | EF03CO03, EF03CO08, EF15AR04, EF15AR26 |
| Competências socioemocionais | Rever uma decisão, Reconhecer o que sente |
| Palco | 2D |

## Aula 1 · O seu personagem

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. O jogo que falta | `criacao-de-jogos-explorador-a08-p01` | Toque na bandeira verde e vá tocando no robô. O que a estrela faz quando ele chega? |
| 2. O seu personagem | `criacao-de-jogos-explorador-a08-p02` | Desenhar no Pinta o personagem que vai entrar no jogo. |
| 3. O desenho entra no jogo | `criacao-de-jogos-explorador-a08-p03` | Fazer o seu personagem andar uma casa a cada toque. |

## Aula 2 · A regra e o final

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. A estrela foge | `criacao-de-jogos-explorador-a08-p04` | Ganhar uma estrela no encontro e fazer a estrela fugir. |
| 2. O final do jogo | `criacao-de-jogos-explorador-a08-p05` | Comemorar e terminar o jogo com três estrelas. |
| 3. Uma mudança, um teste | `criacao-de-jogos-explorador-a08-p06` | Melhorar o jogo com uma mudança, testar e enviar. |

A mesa começa vazia: só os personagens e o cenário vêm prontos. A segunda aula continua o mesmo projeto; se a criança não tiver o dela, ele vem como a primeira terminou. Só a última parte pede o envio do jogo.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json` e `aula-2.manifesto.json`: as aulas, com o jogo para experimentar, o projeto inicial, o gabarito de cada parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_cara, sz_cv_estrela, sz_cv_fim, sz_cv_som, sz_cv_tamanho, sz_frame_cv_encostar, sz_frame_cv_juntar, sz_frame_cv_tocar).
- `meu-jogo-de-explorador-inicio.szproject.json` e `meu-jogo-de-explorador.szproject.json`: o projeto inicial e um final possível, com o desafio extra.
- [Roteiro](../roteiros/meu-jogo-de-explorador.md) e [storyboard](../producao-flat2d/meu-jogo-de-explorador.storyboard.md) dos 6 vídeos.

## Para publicar

- Produzir os 6 vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts` com `--trilha docs/aulas-interativas/explorador/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças de 7 e 8 anos num tablet de verdade.

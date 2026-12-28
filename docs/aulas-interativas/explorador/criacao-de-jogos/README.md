# Criação de Jogos do Explorador

Criar jogos curtos com uma regra e um final, para 7 e 8 anos. São 8 cursos, 15 aulas, 51 vídeos e 6 quizzes ilustrados.

A trilha serve a quem começa hoje, sem saber nada, e a quem veio da [Faísca](../../faisca/criacao-de-jogos/README.md):

- **Do zero.** A mesa começa vazia, cada bloco é apresentado na primeira vez e todas as ideias da Faísca aparecem aqui.
- **Com novidade.** Os cursos 1 e 2 são primeiros passos. Do 3 em diante, todo curso ensina algo que a Faísca não ensinou.
- **Com desafio extra.** Cada curso tem um desafio opcional para quem já tem prática. Ele nunca segura a aula.
- **Com Ouvir.** A pergunta, os recados, os objetivos e o envio têm o botão Ouvir. Segurar um bloco também diz o que ele faz.

| Ordem | Curso | O que a criança faz | Blocos novos | Novo depois da Faísca | Aulas | Vídeos |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | [O robô explorador](o-robo-explorador/README.md) | Monta um caminho com três ordens e leva o robô até o foguete | Começar, Andar (seta e número), Som | Primeiros passos. A novidade é planejar um desvio, prever onde o robô para e consertar o caminho. | 1 | 5 |
| 2 | [Cadê o pássaro?](cade-o-passaro/README.md) | Monta dois programas de toque e um esconde-esconde | Ao tocar, Pular, Aparecer (sumir), Esperar, Carinha | Primeiros passos, com dois blocos que a Faísca não usa: Aparecer e Esperar. | 2 | 6 |
| 3 | [O peixe vai e volta](o-peixe-vai-e-volta/README.md) | Monta um grupo de passos que se repete e uma música que toca uma vez | Repetir, Virar, Tocar (nota), Trocar pose | Um grupo de quatro passos na ordem certa dentro do Repetir, a virada do personagem e a troca de pose. | 2 | 6 |
| 4 | [Guarda-estrelas](guarda-estrelas/README.md) | Monta um placar que ganha, perde e termina em três | Mais estrelas, Menos estrelas, Começar com, Juntar, Fim | Na Faísca o placar só subia. Aqui ele também desce, começa com um valor escolhido e pode voltar ao começo. | 2 | 7 |
| 5 | [Decola, foguete!](decola-foguete/README.md) | Programa um foguete que só sobe com a luz acesa | Acender, Ao acender, Se, Repetir até | As duas primeiras decisões do programa: Se e Repetir até. | 2 | 7 |
| 6 | [O resgate do sapo](o-resgate-do-sapo/README.md) | Monta uma história em que um personagem chama o outro e a cena muda | Enviar, Receber, Ir até, Encostar, Mudar cena, Na cena | Mensagens entre personagens e um jogo com dois lugares. | 2 | 8 |
| 7 | [O foguete na mesa 3D](o-foguete-na-mesa-3d/README.md) | Monta um voo na mesa 3D que sobe, atravessa e pousa | as setas de subir e descer, frente e trás; Ganhar estrela | A altura. Na mesa da Faísca, os personagens andavam só no chão. | 2 | 6 |
| 8 | [Meu jogo de explorador](meu-jogo-de-explorador/README.md) | Desenha o personagem e monta um jogo de alcançar a estrela | Crescer; os outros já apareceram na trilha e são explicados de novo | O próprio desenho dentro do jogo e a melhoria com uma mudança e um teste. | 2 | 6 |

- Na pasta de cada curso: os manifestos das aulas, os módulos, os blocos liberados e o projeto do Estúdio, no começo e pronto.
- [roteiros/](roteiros/): o que a Helena fala e o que aparece na tela, parte por parte.
- [producao-flat2d/](producao-flat2d/README.md): storyboards, câmera e o que falta para gravar.
- [vozes/](vozes/): as falas para o ElevenLabs, uma lista por pessoa.
- [trilha.json](trilha.json): a ordem dos cursos no Admin.
- [Alinhamento](producao-flat2d/ALINHAMENTO.md) com o Guia de Perfis e a BNCC, e a [revisão](producao-flat2d/REVIEW.md) que deu forma à trilha.

## Importação do desenho

Na primeira aula de **Meu jogo de explorador**, crie o bloco do Pinta e confirme o modelo didático completo da folha vetorial em branco antes da primeira importação. O modelo usa o nome `meu-heroi`, com 64 × 64 e uma animação vazia. Use a importação com preservação para manter o arquivo privado verificado pelo Admin. A referência parcial do manifesto não substitui essa confirmação.

A criança envia o desenho na segunda parte. No fechamento, ela testa o personagem no Estúdio e precisa fazê-lo andar ao toque. Na segunda aula, ela continua o mesmo jogo e entrega o projeto.

Os arquivos saem de `docs/aulas-interativas-tecnico/qa/gerar-faixa-explorador-cena-viva.ts`. Mude a fonte e rode o gerador.

[Voltar para o Explorador](../README.md)

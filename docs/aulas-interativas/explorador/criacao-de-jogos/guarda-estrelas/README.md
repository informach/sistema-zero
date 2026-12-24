# Guarda-estrelas

Trilha **Criação de Jogos · Explorador**, item 4 de 8. Serve a quem começa hoje e a quem veio da Faísca.

| | |
| --- | --- |
| O que a criança faz | Monta um placar que ganha, perde e termina em três |
| A ideia | O placar guarda um número. Cada regra do jogo muda esse número. |
| Blocos novos | Mais estrelas, Menos estrelas, Começar com, Juntar, Fim |
| Novo para quem veio da Faísca | Na Faísca o placar só subia. Aqui ele também desce, começa com um valor escolhido e pode voltar ao começo. |
| Desafio extra (opcional) | O toque no gato devolve o placar do começo. |
| Referência | Guia do Explorador: pontos, regra e resultado, reinício |
| Como observar | antes do toque, a criança diz com quantas estrelas o placar vai ficar |
| Longe da tela | Joguem com três tampinhas: cada acerto ganha uma, cada erro devolve uma. Combinem antes com quantas começar. |
| BNCC (marcações do curso) | EF02MA06, EF03MA06, EF03CO01, EF15LP05 |
| Competências socioemocionais | Rever uma decisão, Considerar o outro |
| Palco | 2D |

## Aula 1 · O placar sobe e desce

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. O número que sobe e desce | `criacao-de-jogos-explorador-a04-p01` | Toque na bandeira verde. Toque na estrela e no pássaro. Consegue encher o placar? |
| 2. Mais uma estrela | `criacao-de-jogos-explorador-a04-p02` | Fazer o placar subir quando alguém toca na estrela. |
| 3. O pássaro pega uma | `criacao-de-jogos-explorador-a04-p03` | Fazer o placar descer quando alguém toca no pássaro. |

## Aula 2 · O começo e a meta

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. O placar do começo | `criacao-de-jogos-explorador-a04-p04` | Escolher com quantas estrelas o jogo começa. |
| 2. Antes de tocar: quantas estrelas? | quiz ilustrado | Prever: Você toca na estrela uma vez. Como fica o placar? |
| 3. A festa das três | `criacao-de-jogos-explorador-a04-p05` | Fazer a festa começar quando o placar chega a três. |
| 4. Três e acabou | `criacao-de-jogos-explorador-a04-p06` | Terminar o jogo depois da festa. |
| 5. As suas regras | `criacao-de-jogos-explorador-a04-p07` | Mudar uma regra do placar e enviar. |

A mesa começa vazia: só os personagens e o cenário vêm prontos. A segunda aula continua o mesmo projeto; se a criança não tiver o dela, ele vem como a primeira terminou. Só a última parte pede o envio do jogo. No quiz, a pergunta mostra o programa em blocos, cada resposta é uma figura do palco e a cena roda depois da resposta. O Ouvir lê tudo.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json` e `aula-2.manifesto.json`: as aulas, com o jogo para experimentar, o projeto inicial, o gabarito de cada parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_acrescentar_estrelas, sz_cv_fim, sz_cv_iniciar_estrelas, sz_cv_reiniciar_estrelas, sz_cv_retirar_estrelas, sz_cv_som, sz_frame_cv_comecar, sz_frame_cv_juntar, sz_frame_cv_tocar).
- `guarda-estrelas-inicio.szproject.json` e `guarda-estrelas.szproject.json`: o projeto inicial e um final possível, com o desafio extra.
- [Roteiro](../roteiros/guarda-estrelas.md) e [storyboard](../producao-flat2d/guarda-estrelas.storyboard.md) dos 7 vídeos.

## Para publicar

- Produzir os 7 vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts` com `--trilha docs/aulas-interativas/explorador/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças de 7 e 8 anos num tablet de verdade.

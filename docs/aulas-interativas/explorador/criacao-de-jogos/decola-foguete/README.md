# Decola, foguete!

Trilha **Criação de Jogos · Explorador**, item 5 de 8. Serve a quem começa hoje e a quem veio da Faísca.

| | |
| --- | --- |
| O que a criança faz | Programa um foguete que só sobe com a luz acesa |
| A ideia | O programa pode fazer uma pergunta. Se a resposta é sim, ele faz o que está dentro. |
| Blocos novos | Acender, Ao acender, Se, Repetir até |
| Novo para quem veio da Faísca | As duas primeiras decisões do programa: Se e Repetir até. |
| Desafio extra (opcional) | No escuro, o foguete avisa com um som. |
| Referência | Guia do Explorador: condição simples com figura, repetição com condição |
| Como observar | a criança diz o que acontece nos dois casos: com a luz acesa e com a luz apagada |
| Longe da tela | Brinquem de guarda: a pessoa só passa se estiver com uma coisa azul. Troquem a pergunta a cada rodada. |
| BNCC (marcações do curso) | EF03CO01, EF03CO02, EF15AR26 |
| Competências socioemocionais | Esperar a vez e combinar regras, Persistir diante do erro |
| Palco | 2D |

## Aula 1 · A luz acende

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. Só se for sim | `criacao-de-jogos-explorador-a05-p01` | Toque na bandeira verde. Toque no foguete. Depois, toque na lâmpada e no foguete de novo. |
| 2. Começa no escuro | `criacao-de-jogos-explorador-a05-p02` | Apagar a luz quando o jogo começa. |
| 3. O toque que acende | `criacao-de-jogos-explorador-a05-p03` | Acender a luz com um toque na lâmpada. |
| 4. O pássaro percebe | `criacao-de-jogos-explorador-a05-p04` | Fazer o pássaro mudar de carinha quando a luz acende. |

## Aula 2 · O foguete decide

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. A pergunta do foguete | `criacao-de-jogos-explorador-a05-p05` | Usar o Se para o foguete subir só com a luz acesa. |
| 2. Antes de tocar: ele sobe? | quiz ilustrado | Prever: A luz está apagada e você toca no foguete. O que ele faz? |
| 3. Pula até a luz acender | `criacao-de-jogos-explorador-a05-p06` | Usar o Repetir até para o pássaro pular enquanto está escuro. |
| 4. A decolagem do seu jeito | `criacao-de-jogos-explorador-a05-p07` | Mudar uma coisa na decolagem e enviar. |

A mesa começa vazia: só os personagens e o cenário vêm prontos. A segunda aula continua o mesmo projeto; se a criança não tiver o dela, ele vem como a primeira terminou. Só a última parte pede o envio do jogo. No quiz, a pergunta mostra o programa em blocos, cada resposta é uma figura do palco e a cena roda depois da resposta. O Ouvir lê tudo.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json` e `aula-2.manifesto.json`: as aulas, com o jogo para experimentar, o projeto inicial, o gabarito de cada parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_cara, sz_cv_luz, sz_cv_pular, sz_cv_repetir_ate, sz_cv_se, sz_cv_som, sz_frame_cv_acender, sz_frame_cv_comecar, sz_frame_cv_tocar).
- `decola-foguete-inicio.szproject.json` e `decola-foguete.szproject.json`: o projeto inicial e um final possível, com o desafio extra.
- [Roteiro](../roteiros/decola-foguete.md) e [storyboard](../producao-flat2d/decola-foguete.storyboard.md) dos 7 vídeos.

## Para publicar

- Produzir os 7 vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts` com `--trilha docs/aulas-interativas/explorador/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças de 7 e 8 anos num tablet de verdade.

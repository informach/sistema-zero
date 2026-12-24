# Cadê o pássaro?

Trilha **Criação de Jogos · Explorador**, item 2 de 8. Serve a quem começa hoje e a quem veio da Faísca.

| | |
| --- | --- |
| O que a criança faz | Monta dois programas de toque e um esconde-esconde |
| A ideia | Cada personagem tem o seu programa. O toque em um não mexe no outro. |
| Blocos novos | Ao tocar, Pular, Aparecer (sumir), Esperar, Carinha |
| Novo para quem veio da Faísca | Primeiros passos, com dois blocos que a Faísca não usa: Aparecer e Esperar. |
| Desafio extra (opcional) | O pássaro aparece em outro lugar. |
| Referência | Guia do Explorador: evento e comando, dois controles com respostas diferentes |
| Como observar | a criança escolhe o personagem antes de pôr o bloco e diz quem vai responder |
| Longe da tela | Combinem dois sinais: uma palma faz um pular, duas palmas fazem o outro rodar. Quem bate a palma tenta confundir. |
| BNCC (marcações do curso) | EF02CO02, EF03CO06, EF15AR26 |
| Competências socioemocionais | Esperar a vez e combinar regras, Reconhecer o que sente |
| Palco | 2D |

## Aula 1 · Cada um responde do seu jeito

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. Cada um do seu jeito | `criacao-de-jogos-explorador-a02-p01` | Toque na bandeira verde. O pássaro sumiu! Quando ele voltar, toque nele e no cachorro. |
| 2. O cachorro responde | `criacao-de-jogos-explorador-a02-p02` | Fazer o cachorro soltar um som quando alguém toca nele. |
| 3. O pássaro também responde | `criacao-de-jogos-explorador-a02-p03` | Dar ao pássaro um programa só dele. |
| 4. Antes de rodar: quem responde? | quiz ilustrado | Prever: Você toca no cachorro. O que acontece? |

## Aula 2 · O esconde-esconde

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. O pássaro some | `criacao-de-jogos-explorador-a02-p04` | Fazer o pássaro sumir quando o jogo começa. |
| 2. E aparece de novo | `criacao-de-jogos-explorador-a02-p05` | Pôr o Esperar e outro Aparecer para o pássaro voltar. |
| 3. O susto do seu jeito | `criacao-de-jogos-explorador-a02-p06` | Escolher a carinha do pássaro e quanto tempo ele some. Depois, enviar. |

A mesa começa vazia: só os personagens e o cenário vêm prontos. A segunda aula continua o mesmo projeto; se a criança não tiver o dela, ele vem como a primeira terminou. Só a última parte pede o envio do jogo. No quiz, a pergunta mostra o programa em blocos, cada resposta é uma figura do palco e a cena roda depois da resposta. O Ouvir lê tudo.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json` e `aula-2.manifesto.json`: as aulas, com o jogo para experimentar, o projeto inicial, o gabarito de cada parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_andar, sz_cv_cara, sz_cv_esperar, sz_cv_mostrar, sz_cv_pular, sz_cv_som, sz_frame_cv_comecar, sz_frame_cv_tocar).
- `cade-o-passaro-inicio.szproject.json` e `cade-o-passaro.szproject.json`: o projeto inicial e um final possível, com o desafio extra.
- [Roteiro](../roteiros/cade-o-passaro.md) e [storyboard](../producao-flat2d/cade-o-passaro.storyboard.md) dos 6 vídeos.

## Para publicar

- Produzir os 6 vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts` com `--trilha docs/aulas-interativas/explorador/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças de 7 e 8 anos num tablet de verdade.

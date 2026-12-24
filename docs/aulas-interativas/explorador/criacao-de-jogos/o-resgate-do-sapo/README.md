# O resgate do sapo

Trilha **Criação de Jogos · Explorador**, item 6 de 8. Serve a quem começa hoje e a quem veio da Faísca.

| | |
| --- | --- |
| O que a criança faz | Monta uma história em que um personagem chama o outro e a cena muda |
| A ideia | Um personagem pode avisar o outro. Uma história grande é feita de pedaços pequenos. |
| Blocos novos | Enviar, Receber, Ir até, Encostar, Mudar cena, Na cena |
| Novo para quem veio da Faísca | Mensagens entre personagens e um jogo com dois lugares. |
| Desafio extra (opcional) | O robô também comemora na floresta. |
| Referência | Guia do Explorador: decomposição, dois personagens que combinam ações |
| Como observar | a criança conta a história em ordem: chamar, ir, encontrar, comemorar |
| Longe da tela | Desenhem a história em quatro quadradinhos: chamar, ir, encontrar e comemorar. Contem apontando. |
| BNCC (marcações do curso) | EF03CO03, EF03CO08, EF15LP13, EF12LP05 |
| Competências socioemocionais | Pedir ajuda, Considerar o outro |
| Palco | 2D |

## Aula 1 · O coração que chama

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. O recado que chama | `criacao-de-jogos-explorador-a06-p01` | Toque na bandeira verde e, depois, no sapo. O que o robô faz? Para onde os dois vão? |
| 2. O sapo pede ajuda | `criacao-de-jogos-explorador-a06-p02` | Fazer o sapo soltar um som e enviar um coração. |
| 3. O robô recebe o coração | `criacao-de-jogos-explorador-a06-p03` | Fazer o robô responder com um som quando o coração chega. |
| 4. Antes de montar: quem vai andar? | quiz ilustrado | Prever: Você toca no sapo. Quem sai do lugar? |
| 5. O robô vai até o sapo | `criacao-de-jogos-explorador-a06-p04` | Fazer o robô ir até o sapo depois de receber o coração. |

## Aula 2 · A volta para a floresta

| Parte | Vídeo | O que a criança faz |
| --- | --- | --- |
| 1. O encontro | `criacao-de-jogos-explorador-a06-p05` | Tocar um som quando o robô encosta no sapo. |
| 2. Outro lugar | `criacao-de-jogos-explorador-a06-p06` | Mudar para a floresta quando o robô encosta no sapo. |
| 3. A festa na floresta | `criacao-de-jogos-explorador-a06-p07` | Fazer o sapo comemorar quando a floresta aparece. |
| 4. O final do seu jeito | `criacao-de-jogos-explorador-a06-p08` | Mudar um pedaço da história e enviar. |

A mesa começa vazia: só os personagens e o cenário vêm prontos. A segunda aula continua o mesmo projeto; se a criança não tiver o dela, ele vem como a primeira terminou. Só a última parte pede o envio do jogo. No quiz, a pergunta mostra o programa em blocos, cada resposta é uma figura do palco e a cena roda depois da resposta. O Ouvir lê tudo.

## O que está pronto

- `modulos.md`: o cadastro do curso e do módulo.
- `aula-1.manifesto.json` e `aula-2.manifesto.json`: as aulas, com o jogo para experimentar, o projeto inicial, o gabarito de cada parte e o que o Estúdio confere em Verificar projeto. Importar em "Importar roteiro com partes", no modo "Atualizar pelo manifesto".
- `blocos.json`: os blocos que o curso libera (sz_cv_cara, sz_cv_enviar_sinal, sz_cv_ir_ate, sz_cv_mudar_cena, sz_cv_pular, sz_cv_som, sz_frame_cv_cena, sz_frame_cv_encostar, sz_frame_cv_sinal, sz_frame_cv_tocar).
- `o-resgate-do-sapo-inicio.szproject.json` e `o-resgate-do-sapo.szproject.json`: o projeto inicial e um final possível, com o desafio extra.
- [Roteiro](../roteiros/o-resgate-do-sapo.md) e [storyboard](../producao-flat2d/o-resgate-do-sapo.storyboard.md) dos 8 vídeos.

## Para publicar

- Produzir os 8 vídeos em flat 2D e trocar no Admin (`docs/operations/cursos-passo-a-passo.md`).
- As marcações do curso e o lugar na trilha, em cada ambiente: `bun scripts/cursos/trilha-por-faixa.ts` com `--trilha docs/aulas-interativas/explorador/criacao-de-jogos/trilha.json` (passos `marcar` e `trilha`).
- O ensaio com crianças de 7 e 8 anos num tablet de verdade.

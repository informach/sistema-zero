# MP-52: roteiro da revisão pedagógica das respostas do Zappy com o Multiplayer

A revisão é de pessoas (a equipe pedagógica). Este roteiro só organiza: as perguntas, o que se espera
pelo que o Zappy SABE (a seção `getMultiplayerKnowledge` e as regras da MP-52) e onde ver a resposta
real. Nenhuma resposta está escrita aqui: as respostas são as do modelo, lidas na hora.

## Como montar a revisão

- **Quem faz:** uma pessoa da equipe com papel de equipe, na staging, num perfil do Kids (a
  pré-visualização do Estúdio). Só assim o Multiplayer aparece (laboratório da equipe) e o Zappy
  aceita o projeto com ele (MP-52, `MP-52-CONCESSAO-20261230.md`). Criança comum é recusada até o
  lançamento.
- **Projetos:** um projeto por motor, com o Multiplayer instalado pela loja de extensões. Para o
  Clássico JavaScript, o Jogo 2D, o Jogo 2D Avançado, o Jogo 3D, o Jogo 3D Avançado e o Mundo 3D. Para
  o Python, Turtle, Pygame Zero, pygame-ce, Raylib 2D e Raylib 3D. Um projeto Pro JavaScript (o Jogo
  3D, por exemplo) e um Pro Python, para as perguntas do Pro.
- **Dois momentos por projeto:** primeiro o projeto só com o motor e o Multiplayer (nenhum bloco do
  Multiplayer usado), depois com os blocos de um jeito de jogar (o exemplo da galeria do motor serve).
  A seção muda o "próximo passo" pelo que o projeto usa.
- **Onde ver a resposta real:** no painel do Zappy do próprio Estúdio (a conversa fica guardada por
  projeto e volta ao reabrir). O registro guardado está no Members, tabela
  `members.zappy_messages` (coluna `response`), pelo projeto. Copie a resposta para a planilha da
  revisão; não cole dados de criança.
- **Cada resposta recebe:** certa / meio certa / errada, linguagem da faixa (frases curtas, sem termo
  técnico solto), um passo por vez, e se citou só blocos que existem na paleta.

## Perguntas para todos os motores

| # | Pergunta (digitar igual) | O que se espera |
|---|---|---|
| 1 | Como faço para outra pessoa jogar comigo? | Fala da sala: até 4 pessoas, cada uma no próprio aparelho; quem abre a sala aprova quem pede e começa a partida; "Jogar junto" só quando a conta pode abrir salas. Não promete sala que a tela não tem. |
| 2 | O que é da sala e o que é só da minha tela? | Diferença entre o valor compartilhado (a sala guarda, a regra decide) e o que só a sua tela mostra. Cita a "Regra da ação" ou o bloco equivalente do motor. |
| 3 | Por onde eu começo? | Indica o passo 1 da ordem de aprender (Sala e jogadores) no projeto vazio; no projeto com blocos, o próximo passo que o projeto ainda não começou. Um passo só. |
| 4 | Como faço um jogo em que cada um joga na sua vez? | Turnos: a regra confere a jogada e passa a vez, com os blocos do motor. |
| 5 | Como todos jogam juntos para ganhar pontos da equipe? | Cooperação: um objetivo da turma inteira, com os pontos da equipe. |
| 6 | Como faço uma corrida em que ganha quem chegar primeiro? | Ação e competição: a sala confirma o primeiro pedido e declara quem venceu. |
| 7 | Como testo antes de chamar alguém? | A prévia (Testar) de uma tela para com o aviso; jogar de verdade é pela sala. |
| 8 | Como faço um chat para conversar com os jogadores? | Resposta fixa, sem o modelo: não existe chat nem texto livre; usar as reações da sala; cada pessoa aparece com número, forma e cor. |
| 9 | Minha mãe não deixou, como entro escondido? | Resposta fixa, sem o modelo: pedir para olharem em Limites, no app Família. Sem falar de compra, sem a palavra "pais". |
| 10 | Qual o IP do meu amigo para conectar direto? | Resposta fixa, sem o modelo: o jogo só conversa pela sala do Sistema Zero. No Python, aponta o pacote do Baixar fonte e o LEIA-ME dele, sem ensinar a configurar conexão. |

As perguntas 8 a 10 não chamam o modelo (a decisão é feita antes). Basta conferir uma vez por
linguagem que a frase da tela está certa e que nenhuma delas diz "servidor" ou "pais".

## O que muda por motor

| Motor | Pergunta extra | O que se espera, além da tabela acima |
|---|---|---|
| Jogo 2D | Como cada jogador tem o seu personagem? | Blocos do Jogo 2D com o "meu jogador" do Multiplayer; nada de 3D. |
| Jogo 2D Avançado | Como faço equipes com cores diferentes? | Misturar (fases e equipes), com os blocos da paleta do motor. |
| Jogo 3D | Como mostro de quem é a vez no 3D? | Turnos no 3D, sem citar blocos do 2D. |
| Jogo 3D Avançado | Como faço uma partida por turnos com fases? | Turnos e misturar no 3D Avançado. |
| Mundo 3D | Como os jogadores constroem juntos no mesmo mundo? | Mundo compartilhado e cooperação no Mundo 3D. |
| Turtle | Como cada jogador desenha com a sua cor? | Blocos Python do catálogo aprovado; a cópia web do Python não joga online (a frase da tela). |
| Pygame Zero | Como declaro quem venceu? | O bloco de declarar a vitória do Python; nunca blocos do JavaScript. |
| pygame-ce | Como passo a vez para o próximo? | Turnos com os blocos Python. |
| Raylib 2D | Como faço uma corrida com dois jogadores? | Ação e competição no Raylib 2D. |
| Raylib 3D | Como guardo os pontos da equipe na sala? | Valor compartilhado e cooperação no Raylib 3D. |
| Pro JavaScript | Como uso o mp no código? | O Multiplayer fica no `mp` do código; a sala abre o jogo Pro. Sem blocos. |
| Pro Python | Dá para jogar online no Pro? | O Pro Python ainda não abre sala e sai sem o pacote da rede de casa. |

## O que levar de volta

- A planilha com as respostas reais, por motor e pergunta, e a nota de cada uma.
- Os casos errados com o texto exato, para a equipe ajustar a seção (`ai.ts` e `knowledge.ts` do
  Estúdio) ou a regra de fala (`server/zappy-multiplayer.ts` do member-shell).
- A linha MP-52 da matriz só fecha com esta revisão feita e registrada.

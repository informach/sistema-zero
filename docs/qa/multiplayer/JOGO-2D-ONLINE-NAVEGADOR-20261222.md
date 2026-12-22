# Jogo 2D: sala online com duas pessoas no editor de verdade (22/12/2026)

Primeiro motor com a partida online provada no navegador, de ponta a ponta (ordem de 07/12:
"um motor por vez de ponta a ponta"). Pedido dela em 22/12: "siga com o Playwright online do Jogo 2D".

## O que o ensaio prova

`packages/studio/e2e/multiplayer-editor-online.spec.ts`, em duas janelas do Chromium com o editor real
do Estúdio (o playground de produção, o mesmo da suíte do Estúdio) e o projeto Jogo 2D do laboratório:

1. a pessoa `a` abre a sala online do projeto guardado na conta e recebe o código;
2. a pessoa `b` entra com o código na outra janela; as duas veem "Na sala: 2 de 4";
3. as duas ficam prontas; só `a` (quem abriu) tem "Começar a partida";
4. as duas telas abrem o jogo que o SERVIDOR conferiu e compilou; cada tela é um jogador diferente
   da mesma partida (`mp.myPlayer()` diferentes, `mp.playerCount() = 2`, cada uma vê a outra conectada);
5. a seta para a direita em cada janela move o personagem daquela pessoa pelo kernel do servidor;
6. `b` sai pela tela e a partida de `a` vê o lugar de `b` vago; depois `a` sai e a tela some.

## O que é de verdade e o que é de mentira

- De verdade: o editor, a seção "Sala online da equipe", o host do navegador, a execução online,
  as rotas do BFF (`member-shell/src/routes/multiplayer.ts`), a borda (`api-gateway` com o
  `gateway.config.ts` real, bilhete de upgrade e origem conferida), o serviço de salas (Postgres e
  Redis descartáveis em Docker, kernel certificado, compilação do projeto salvo no servidor).
- De mentira (`packages/multiplayer/tests/e2e/online-stack.ts`): a sessão do app (as duas pessoas
  da equipe do ensaio), o Members (o bilhete da cópia guardada, fonte `legacy`) e o R2. A cópia
  guardada é o mesmo projeto que o editor importa (`labProject`), selada com o id que o editor deu.
- O adaptador do editor para as rotas (`playground/multiplayerOnline.ts`) repete o do app
  (`member-shell/src/lib/multiplayer-online.ts`), porque o Estúdio não importa o `member-shell`.

## CI

- Job novo `multiplayer-online-browser` em `.github/workflows/ci.yml` (Ubuntu, 20 min, depende do
  kernel desta revisão). Ainda NÃO entra no `needs` do `deploy-staging`: recomendação é incluir
  depois de três rodadas verdes.
- Ref `qa/multiplayer-online-navegador-20261222`, commit `ab0d4211fa`, CI completo `51012230892`:
  job `multiplayer-online-browser` verde na primeira tentativa (`1 passed`, caso em 11,8 s).
  O resto do CI reprovou por causa do ensaio: o adaptador do playground importava um VALOR do
  índice do Estúdio e puxou o editor para a lista inicial (`js-session-python-payload`: 11 147 bytes
  contra o teto de 5 120; e o teto da lista inicial). Corrigido com a recusa local no adaptador.
- Ref `qa/multiplayer-online-navegador-20261222b`, commit `b5d5e79116`, CI completo `51020290386`:
  todo verde, inclusive `multiplayer-online-browser`.

## O que falta para o Jogo 2D fechar de ponta a ponta

- O mesmo ensaio em Firefox e WebKit (hoje só Chromium).
- O caminho do app de verdade (login da equipe no Kids da staging, projeto salvo pela nuvem):
  é o teste da sala com 2 pessoas na staging, com ela.
- Volta do navegador (queda e reconexão) no navegador, ainda só provada em processos.

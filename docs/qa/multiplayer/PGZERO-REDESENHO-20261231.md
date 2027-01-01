# Pygame Zero na partida: o laço redesenha com o que a sala confirma (MP-40, 31/12/2026)

Conserto do problema 2 do [aceite da sala pela tela](SALA-PELA-TELA-20261231.md): no Pygame Zero
com o Multiplayer, o que a criança desenha na pose do Actor ligado ficava parado na tela da outra
pessoa (medido no run 52957831471).

- **Onde:** worktree `D:/sz-pgzero-redesenho-20261231`, branch
  `fix/multiplayer-pgzero-redesenho-20261231`, a partir da origin/staging `8b7b4ba663`, com a
  origin/staging juntada por merge (SHA final na seção do CI).
- **Nada foi implantado.** Nenhum push na `staging`, nenhuma PR, nenhum deploy (nem do
  studio-runtime), nenhuma variável, nenhuma migration.

## A causa

O laço do Pygame Zero (`pgzero/py/pgzero/game.py`) faz como o Pygame Zero 1.2.1: só chama o
`draw()` quando algo pode ter mudado (`update` definido, evento com tratador, relógio que disparou,
tela nova). A otimização é do Pygame Zero original e ficou.

Na partida, a pose confirmada entra no `rect` do Actor ligado pela porta nativa
(`multiplayer/pgzero_native.py`, `apply_pose`, chamada pelo `synchronize` do controlador no ponto
seguro de cada quadro), sem pedir quadro. A camada da partida mostra a imagem do Actor na pose
certa, mas o que o próprio jogo desenha na pose dele (o círculo da cor da vaga do exemplo de
referência da MP-51, a marca do aceite) só era redesenhado quando a tela recebia um evento. O
mesmo valia para o que a sala muda e o programa lê no `draw` (o "Total" e o "Sua vez!" do exemplo
de turnos, o placar das equipes): a tela de quem não apertava nada ficava com o valor antigo.

## O conserto

A sala passa a ser uma mudança como um evento da janela, só na partida:

1. `pgzero/py/pgzero/_sz.py`: `request_redraw()` marca e `take_redraw()` consome (zerado no
   `configure`). `game.py` consome o pedido a cada quadro, depois do `update`, junto das outras
   razões de desenhar.
2. `multiplayer/pgzero_native.py`: pedem o quadro o **vínculo novo** (o Actor sai do desenho da
   criança) e a **pose confirmada que mexe o Actor** (ângulo, lugar ou tamanho do `rect`). A mesma
   pose de novo não pede: sem mudança, o laço continua parado. A comparação só olha números exatos
   (um valor plantado pelo autor no `__dict__` nunca roda o `__ne__` dele). O pedido é capturado do
   `_sz` antes do código do autor.
3. `multiplayer/backend.ts`: a sessão guarda, só para o dono da execução, que a sala **mudou o que
   as consultas leem** (jogadores, vez, fim, valores compartilhados, equipes, rodada e vencedor do
   snapshot confirmado; o tick e a revisão sozinhos não) ou **entregou eventos** aos callbacks do
   programa no `poll` (`takeChange()`). `turtleWorkerOwner.ts` expõe isso como `native.changed()`.
4. `interpreter.py`: no ponto seguro de cada quadro (`_checkpoint`), depois dos eventos, pergunta
   `native.changed()` e pede o quadro ao Pygame Zero. Só o `install_pgzero` liga isso; Turtle,
   pygame-ce e Raylib desenham a cada quadro e não mudam.

O `poll` que o programa lê e o `authoring.py` ficaram como estavam: o `autoria.py` do pacote local
é cópia exata dele (`packages/multiplayer-python/scripts/gerar.ts --check`). A primeira versão
(ref `-a`, run 53006137609) levava um campo `changed` no `poll` e reprovou o pacote local e o
`ci-demais` por isso; a versão `-b` tirou o aviso do `poll`.

Fora da partida (sem a porta nativa), nada muda: `_multiplayer_redraw` fica `None` e ninguém pede
o quadro.

## Provas

Testes novos reprovam com o código de antes e passam com o conserto (CPython 3.14.2, aqui; os
mesmos arquivos no CI):

| Teste | Antes | Depois |
| --- | --- | --- |
| `multiplayer/__tests__/pgzero_native_test.py`, "a game without update redraws when the room moves the bound actor" (o laço real, sem `update`, o controlador e a porta reais; o Worker é dublê) | quadros enviados `[True, False, True, True, True, True]` (a tela nunca mais redesenha) | `[True, False, False, True, True, False]`: a pose nova é desenhada no quadro seguinte; a mesma pose não pede quadro |
| `pgzero_native_test.py`, "a repeated pose does not ask for a new frame" | `take_redraw` não existia | o vínculo e o giro pedem; a pose repetida não |
| `multiplayer/__tests__/pgzero_installer_test.py`, "a program without update draws again when the room changes what it reads" (o interpretador, o Pygame Zero e o controlador reais) | `[True, False, True, True, True, True]` | `[True, False, True, False, True, True]` |
| `pgzero/__tests__/module_test.py`, "without update draw runs only on a change and on a room request" | sem o pedido | o pedido vira um quadro; sem ele, a tela fica |
| `multiplayer/__tests__/interpreter_owner_test.py`, "what the room changes asks the engine for a frame" | sem o aviso | um quadro por aviso; aviso que não é booleano encerra a partida |
| `multiplayer/backend.test.ts`, "the owner learns once that the room changed what Python reads, never for a tick alone" (SDK e kernel qualificado reais) | sem `takeChange` | o valor novo avisa uma vez; o mesmo valor não; eventos entregues avisam; o `poll` continua só com `events` e `connected` |
| `scripts/tests/python-pgzero-worker-owner.test.ts`, "o dono diz uma vez ao Pygame Zero que a sala mudou o que o programa lê" | sem `native.changed` | avisa uma vez depois da confirmação; nada antes de a sala e o quadro confirmarem nem depois do fim |

**No navegador** (CI, job `multiplayer-exemplos`, Chromium, Firefox e WebKit, com o Python da
release de QA montado da própria branch): `e2e-runtime/python-multiplayer-reference-examples.spec.ts`
ganhou o `circuloNaPose`. Nos exemplos de referência do Pygame Zero (programa sem `update`, o
círculo da cor da vaga desenhado em `personagem.pos`), depois de o exemplo ser jogado, cada outra
tela tem o círculo do Jogador 1 na pose que a sala confirmou para ela (o pixel da tela do jogo, não
da camada), e não onde ele começou. Telas em que outro círculo cobre o do Jogador 1 não contam; pelo
menos uma precisa contar.

**Aceite na staging:** o programa do Pygame Zero do `e2e-staging/sala-pela-tela.spec.ts` perdeu o
`update` vazio. Esse aceite só passa depois da release Python nova na staging (abaixo).

## CI

| Ref | SHA | Run | Resultado |
| --- | --- | --- | --- |
| `-a` | `3949ba70e5` | [53006137609](https://github.com/informach/sistema-zero/actions/runs/53006137609) | cancelado depois de o `ci-demais` e o pacote local reprovarem no `gerar.ts --check` (o `autoria.py` do pacote local é cópia do `authoring.py`, que a versão `-a` mudava) |
| `-b` | `7726a8c722` | [53007840674](https://github.com/informach/sistema-zero/actions/runs/53007840674) | o `ci-estudio` reprovou só nas duas contagens de testes Python dos executores (`pgzeroInstaller.test.ts` esperava 8 e o arquivo tem 9; `pgzeroNative.test.ts`, 16 e 18), corrigidas na `-c`. `multiplayer-exemplos` verde nos três navegadores, com os quatro exemplos do Pygame Zero (Pescaria Juntos, Baú de Moedas, Bandeira do Castelo e Feira da Vila) passando pelo `circuloNaPose` |
| `-c` | o SHA final | o run do CI completo no SHA final (no relatório da entrega) | |

A prova do navegador não foi rodada com o código de antes: o "antes" no navegador é o aceite da
staging (run 52957831471, a marca parada na outra tela); o "antes" dos testes de unidade está na
tabela acima.

## O que a staging e a produção vão precisar

O conserto mora todo na **distribuição Python** do Estúdio (`build-python-runtime.ts` empacota o
`pgzero/py`, o `interpreter.py` e o `worker.mjs` com o `backend.ts` e o `turtleWorkerOwner.ts`). Os
apps não mudam o comportamento com isso: o editor carrega a distribuição que o studio-runtime serve.
Um `wrangler deploy` do Worker sozinho **não** entrega o conserto: o Worker serve a distribuição
pelo SHA aprovado (`STUDIO_PYTHON_DISTRIBUTIONS_SHA256`) e pelo catálogo do Members.

Para a staging (e depois a produção), a release Python nova, pelo roteiro de
`docs/plans/evidencias/2026-12-22-python-multiplayer/README.md`:

1. Entrada nova em `scripts/release/objectives-python-releases.json` (`releaseId` novo, com
   `multiplayer`, `multiplayerPgzero`, `multiplayerPygame`, `multiplayerRaylib2d`,
   `multiplayerRaylib3d` e o `beforePolicySha256` do estado ativo). Nenhuma marca nova de recurso:
   a distribuição continua declarando `python-multiplayer-pgzero-v1`.
2. Imagem (`studio-runtime-image.yml`), qualificação de jogo (`objectives-gameplay-diagnostics.yml`),
   candidato e preparação (`objectives-python-promotion-prepare.yml`): o descritor de staging, o
   catálogo novo do Members e o `STUDIO_PYTHON_DISTRIBUTIONS_SHA256` do `wrangler.jsonc`.
3. CI completo verde com esses arquivos na staging; Members implantado com o arquivo da política.
4. Worker: `deploy-qualified-runtime.yml` com `target=staging` (sobe a distribuição ao R2 e troca o
   seletor).
5. Members de staging: `STUDIO_AUTHORING_POLICY_SHA256` e `STUDIO_RUNTIME_HOSTS_JSON` novos.
6. Repetir o aceite da sala pela tela do Pygame Zero (`qa/aceite-staging-sala-tela-mp40-*`).

Projeto Python criado numa release anterior continua na release dele até abrir na nova, como em
toda release. Na produção, o mesmo roteiro com o ambiente `production`, depois do aceite na
staging. O Multiplayer continua só para a equipe.

## Decisões tomadas pela recomendação

1. **Redesenhar só quando a sala muda algo, não a cada quadro na partida.** O pacote local pede um
   quadro 30 vezes por segundo no Pygame Zero (`motores/pgzero.py`); no navegador, o pedido segue
   o Pygame Zero (desenhar quando algo muda), e a tela mostra o mesmo que o pacote local.
2. **O aviso do estado sai do dono da execução, não do `poll`.** Mudar o `poll` mudaria o
   `authoring.py`, que o pacote local copia byte a byte: seria uma versão nova do pacote local
   (manifesto do lançamento, MP-53) para um aviso que só o Pygame Zero do navegador usa.
3. **O que conta como mudança do estado é o que as consultas do `sz` leem.** O progresso das metas
   não está na lista porque o programa não o lê; a meta cumprida chega como evento, e evento
   entregue pede o quadro.
4. **A prova do navegador entrou no ensaio dos exemplos de referência** (o laboratório de quatro
   telas com o exemplo do Pygame Zero, que não tem `update`), em vez de um ensaio novo: é o programa
   de referência que tinha o defeito, e o job já roda no CI completo nos três navegadores.
5. **A linha MP-40 da matriz continua `[ ]`**: o conserto está provado no CI, mas a staging só o
   recebe com a release Python nova, e o aceite pela tela precisa rodar de novo depois dela.

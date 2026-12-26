# MP-24: a prova real na staging depois das correções duráveis (26/12/2026)

Segue o roteiro "Nova prova real" do recibo [`DURAVEL-MP23-MP24-20261225.md`](DURAVEL-MP23-MP24-20261225.md):
uma sala aberta com a conta de teste; durante ela, um redeploy e um restart do serviço `multiplayer`
da staging. Só a staging e só o serviço `multiplayer`; nenhuma variável mudada e nenhuma produção.

- **Onde:** worktree `D:/sz-mp24-prova-real-20261226`, branch
  `feat/multiplayer-mp24-prova-real-20261226`, a partir da origin/staging `f12c813130` (lote E).
- **Script:** [`scripts/multiplayer/prova-staging-sala.ts`](../../../scripts/multiplayer/prova-staging-sala.ts),
  agora com várias convidadas (`--convidada` repetido) e a aprovação do responsável pela borda
  quando a convidada é de outra família (`--borda` e a variável `MP_PROVA_RESPONSAVEL_TOKEN`, nunca
  impressa).
- **Registros** em [`evidence/mp24-prova-real-20261226/`](evidence/mp24-prova-real-20261226/):
  - `0-fumaca-tres-jogadoras.jsonl`: ensaio de 1,2 min, antes da prova;
  - `1-redeploy-sala-da-equipe.jsonl`: a sessão do redeploy;
  - `2-restart-sala-da-equipe.jsonl`: a sessão do restart.

**Resultado: o critério falhou.** Nas duas ações a drenagem e a retomada funcionaram sem nenhum
`…failed` e sem nenhum 4503, mas a retomada **fechou a sala** (`room.recovery_closed
reason="access-ended"`) em vez de reabri-la. A causa é a sala da prévia da equipe, explicada abaixo.

## A trava `EXTENSION_LOCKED` (antes da prova)

A criança de teste "Teste Anfitria" pediu a sala do projeto dela, que tem a extensão Multiplayer
importada, pelo BFF do Kids: `POST /api/multiplayer/salas` → **403
`{"error":{"code":"EXTENSION_LOCKED"}}`**. Isso foi no Members do deploy `47f4ae1f`
(`ef6f3d176d`, que contém `f41a180764`).

As frases que acompanham o código:
- a da tela da sala (`playTogetherCopy`, `problem.EXTENSION_LOCKED`) é a mesma do Core (`child`):
  "Este jogo usa ferramentas que você ainda vai ganhar nas aventuras. Ele continua guardado e vai
  abrir quando você ganhar essas ferramentas.";
- a da importação no editor é parecida: "Este projeto usa ferramentas que você ainda vai ganhar nas
  aventuras: {names}. Ele ficou salvo…".

Consequência para a prova: nenhuma criança de teste abre sala com esse projeto, porque nenhum curso
dá os blocos da extensão Multiplayer, que ainda não foi lançada. A anfitriã passou a ser o perfil
Kids da conta admin de teste (a prévia da equipe, `privileged`, catálogo inteiro), com o mesmo
projeto importado (`01MARRY7PY5ESJYNP6BC7JVHN2`). As duas crianças entraram como convidadas de outra
família: cada uma pediu com apelido público, que o responsável gravou com
`PATCH /auth/profiles/:id {publicNickname}`. O pedido nasceu `guardian_pending`; o responsável
aprovou pela borda (`POST /multiplayer/v1/guardian/admissions/:id/approve`, sessão regular) e a
anfitriã aprovou depois.

## Antes de cada ação

- Os CIs da staging rodando não tinham o job `deploy-staging`: todos foram cancelados pelo push
  seguinte ou ainda estavam nos testes.
- Outra sessão estava implantando à mão, a cada push, `community`, `community-kids`, `admin`,
  `escola`, `palco`, `messaging`, `funnel`, `catalog`, `members` e `api-gateway`. Esperei até o
  caminho da prova (`multiplayer`, `api-gateway`, `community-kids`, `members`, `auth`,
  `redis-multiplayer`) ficar sem implantação BUILDING/DEPLOYING/QUEUED:
  - redeploy às 09:53, com tudo quieto;
  - restart às 10:24, com só `community` (fora do caminho) implantando.
- O multiplayer estava no deploy `a25b20bd-ffba-4755-9780-edb7cf0130f9` (`f12c813130`, de outra
  sessão às 08:57), com duas réplicas e `MP_MAX_ACTIVE_ROOMS=2`.

## Ritmo antes das ações (deploy `f12c813130`, sala `10753e32…`, 3 jogadoras)

8 minutos completos, todas `connected`, `infoStatus: running`:

| | Anfitriã | Convidada | Convidada 2 |
| --- | --- | --- | --- |
| Ticks/s | 29,6 | 29,6 | 29,6 |
| Estados por minuto | 882–916 | 883–912 | 880–916 |
| Controle até o estado confirmado, p50 (mediana dos minutos) | 289 ms | 282 ms | 290 ms |
| Maior p95 / máx. | 1.232 / 1.836 ms | 1.230 / 1.838 ms | 1.231 / 1.836 ms |
| Reação (transporte), p50 | 214 ms | 209 ms | 215 ms |

Nenhum controle ficou sem resposta.

## O redeploy (09:53 UTC)

**`railway redeploy --from-source` não pega a staging.** O comando do roteiro
(`railway redeploy --from-source -s <multiplayer> -e <staging> -p <projeto> -y`) puxa a ponta do
ramo configurado no serviço, que é a **`main`**. Ele criou o deploy `cc08fdde-4f2a-4859-aecc-6511e19ae1f2`
no commit `7615936275` (o merge do PR #351, de 13/12). Percebi pela lista de implantações e chamei na
hora o redeploy do MCP do Railway com `commitSha` = a ponta da origin/staging (`abc4a6e568`, que
contém `f12c813130`): deploy `f49454eb-d39b-4a93-8b41-5390bf0633e2`. Tentei cancelar o `cc08fdde`
pela API do Railway, mas a ação foi bloqueada pelo modo automático. O `cc08fdde` falhou sozinho no
build da imagem (`BUILD_IMAGE`, como os builds do mesmo `7615936275` no `escola` às 05:19 e 05:46) e
nunca ficou no ar. **O roteiro precisa trocar `--from-source` por um redeploy com o SHA da staging.**

**Roteiro corrigido (lote F, 26/12/2026; o passo 2 do recibo
[`DURAVEL-MP23-MP24-20261225.md`](DURAVEL-MP23-MP24-20261225.md) também):** o redeploy da prova é o
`redeploy` do MCP do Railway no serviço `multiplayer` do ambiente `staging` com `commitSha` = o SHA
completo (40 caracteres) de `git rev-parse origin/staging`, logo depois de `git fetch origin
staging`; antes de seguir, a lista de implantações tem de mostrar o deploy novo nesse commit. Nunca
`railway redeploy --from-source` no multiplayer da staging. A configuração do serviço no Railway
(o ramo dele) não muda.

Cronologia (`f49454eb`, `abc4a6e568`):

- **09:59:17 e 09:59:19:** as réplicas novas sobem (`418c97ea`, `4a9b8148`).
- **09:59:53.085 / .090:** SIGTERM nas antigas (`15985434` e `ebd266a9`, a dona).
- **09:59:54.024:** a borda fecha os três sockets com **4106** (a cerca).
- **09:59:54.025:** `room.transferred released=true`.
- **09:59:54.282:** **o par elegeu a sala pelo repasse**; a retomada fechou com
  `room.recovery_closed reason="access-ended"`.
- **09:59:54.283:** `node.drained transferred=0 released=0 closed=1`. No código da drenagem, `closed`
  é "o par elegeu e a retomada fechou a sala com motivo".

Nenhum `node.drain_handoff_failed`, nenhum `room.checkpoint_failed`, e o repasse chegou ao par em
cerca de 1,2 s.

**Clientes:** as três caíram no tick 15.596. Na admissão nova, às 09:59:55, o BFF respondeu 409
`STALE_GENERATION` (a sala já estava fechada) e o host acabou a sessão (`ended`). Nenhum socket novo
foi aberto, então não houve nenhum 4503: no log da borda só aparecem os três 4106 e as três
`/seats` recusadas.

## O restart (10:24 UTC)

Nova sala `8f5862a2…` com as mesmas três jogadoras (ritmo: tick 1.758 no primeiro minuto, controle
p50 de 281 a 294 ms). `restart-service` do multiplayer (MCP do Railway):

- **10:24:50.48–.49:** SIGTERM nas duas réplicas. A dona (`418c97ea`) solta a sala, sem par para o
  repasse: `room.transferred released=true`, `node.drained released=1`, como o roteiro espera.
- **10:24:53.6–.8:** os processos novos sobem (`8dd9701c`, `b6087b94`).
- **10:24:58.756:** a varredura da réplica nova retoma e fecha: `room.recovery_closed
  reason="access-ended"`.
- **Clientes:** 503 `SERVICE_UNAVAILABLE` nas admissões enquanto os processos subiam (três tentativas
  de cada uma), depois 409 `STALE_GENERATION`, e as sessões terminaram (`ended`). Nenhum 4503.
- **Depois das duas salas:** o Admin mostra `openRooms: 0` e só os nós novos, sem vaga presa.

## Causa provável do fechamento (código de `abc4a6e568`)

Na retomada, `RecoverRoomService.recoverRoom` reconfere os direitos antes de reabrir
(`rights.recheck` → `MembersHostingPolicy.authorizeContinuation`, `purpose: 'host'`, `edge: null`).
No Members, `MultiplayerHostingService.actorOf` monta, sem borda, um ator **com `privileged: false`**
("Reconferência de uma sala aberta: pela pessoa, sem prévia da equipe"). Para a sala da prévia da
equipe, a pergunta vira a de uma criança comum, e a resposta é negativa por um destes dois caminhos:

- `editorRights` → `executeWithWindow` do perfil sem plano: a conta da equipe não tem oferta, e a
  resposta é `editor_rights`;
- ou, passando dele, `child = kids && !privileged` → chave dos pais `multiplayerHost` desligada no
  perfil da equipe, e a resposta é `guardian`.

Qualquer negação que não seja `SERVICE_UNAVAILABLE` vira `access-ended` na sala
(`room-rights.service.ts`). Na abertura a mesma prévia passou porque a borda mandou a sessão
(`privileged: true`, `recheckAt: null`: "a prévia da equipe não reconfere"). Ou seja: **a sala da
equipe nunca sobrevive a uma retomada** (redeploy, restart ou queda), e hoje ela é a única que
consegue abrir uma sala com a extensão Multiplayer.

Não corrigi, porque é decisão de regra: a sala da equipe pode ser isenta da reconferência na
retomada, como já é na reconferência periódica (`recheckAt: null`), ou o Members pode reconhecer a
equipe pela condição da conta sem a borda. Fica para a frente do Multiplayer.

## O que a prova mostra e o que não mostra

- **Mostra** (lote E no ar):
  - no redeploy, o repasse planejado chega ao par em ~1,2 s, sem `drain_handoff_failed` e sem
    `checkpoint_failed`;
  - no restart, `released=1` e a varredura assume em ~8 s;
  - nenhum 4503 nos dois casos;
  - ritmo de 29,6 ticks/s e controle até o estado p50 ~285 ms com três jogadoras;
  - a trava `EXTENSION_LOCKED` responde 403 à criança;
  - vagas e nós limpos depois.
- **Não mostra:** a sala reaberta sem perder estado. As duas retomadas fecharam a sala da equipe por
  `access-ended`, então `transferred=1` (o critério do roteiro) e "a sala segue" não foram atingidos.
  Para provar, é preciso uma das duas coisas:
  1. corrigir a reconferência da sala da equipe na retomada;
  2. uma anfitriã que não seja da equipe e tenha a extensão conquistada (hoje nenhum curso a dá).

## Matriz

Nada muda: a MP-24 continua `[ ]`.

## Correção posterior à prova de 26/12, somente em staging

A decisão foi reconfirmar o papel no Auth. O Members só aplica a política de prévia
(versão 3) à sala nova que a equipe abre na própria sessão. Confere em paralelo o
papel ativo da conta e a condição do autor, inclusive a guarda quando há perfil
distinto. A regra do editor continua valendo. Na retomada o Multiplayer lê a
versão gravada no banco e o Members repete as consultas. Sem prova positiva, a
prévia não reabre. Salas antigas, convites e contas de estudante não recebem essa
permissão. O navegador não escolhe a política.

Com a sala aberta, a verificação se repete a cada cinco minutos. Uma negativa
confirmada encerra a sala. Em caso de indisponibilidade, o último resultado vale
no máximo quinze minutos desde a prova, respeitando qualquer fim anterior.

Os testes locais cobrem o contrato HTTP do Multiplayer com o Members, a troca de
processo com PostgreSQL, perda de papel, retirada de guarda e Auth indisponível.
Para repetir a prova de campo, abra uma **nova** prévia com a equipe e dois
convidados fictícios. Confira estado, placar e reconexão dos três participantes
após a troca de processo e depois do reinício. A evidência da execução original
acima continua sendo de duas salas fechadas.

O ensaio local com três jogadores identificou também uma falha na gravação da
renovação. A sala ainda está em `recovering` quando o Members responde. O banco
só aceitava a atualização em `lobby` e `running`. O dono da geração nova agora
pode gravar a prova nessa fase enquanto a posse e a janela de recuperação
estiverem válidas. A transição para a partida continua dependendo do diário.

Após o ajuste, os três clientes locais voltaram aos seus lugares em 5,93 s no
ensaio de queda depois da persistência e antes da confirmação da jogada. O
placar voltou igual para todos e reenviar a operação não duplicou a coleta.
O ensaio usou PostgreSQL, o motor, as conexões de jogo e a decisão do Members,
com respostas simuladas do Auth e do editor. O teste permanente em
`tests/db/room-recovery.test.ts` verifica a gravação pela nova instância e as
recusas por dono incorreto, geração antiga ou posse vencida.

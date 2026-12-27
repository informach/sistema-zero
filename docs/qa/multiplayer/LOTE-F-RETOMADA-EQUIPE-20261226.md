# Lote F: a sala da equipe na retomada, o cliente na geração nova e a queda no pacote local (26/12/2026)

Parte do que a prova real de 26/12 ([`MP-24-PROVA-REAL-20261226.md`](MP-24-PROVA-REAL-20261226.md))
deixou aberto.

- **Onde:** worktree `D:/sz-mp-lotef-20261226`, branch `fix/multiplayer-retomada-equipe-20261226`, a
  partir da origin/staging `f8a63395d8`, com a origin/staging juntada por merge (inclui o
  `74f8a75ca1`).
- Nada mudou no Railway: nenhum deploy, redeploy, restart ou variável.
- A MP-24 continua `[ ]` até a nova prova real.

## 1. A sala da equipe fechava em toda retomada

### Causa

A prova mostrou `room.recovery_closed reason="access-ended"` no redeploy e no restart. A causa é a
que o recibo da prova descreve:

- `RoomRecoveryService.recoverRoom` reconfere os direitos antes de reabrir;
- a pergunta ao Members vai sem a borda (`edge: null`);
- sem a borda, o `MultiplayerHostingService.actorOf` monta o ator com `privileged: false`;
- a sala da prévia da equipe era então reconferida como a de uma criança comum: a conta da equipe
  não tem plano (`editor_rights`) ou a chave `multiplayerHost` está desligada (`guardian`);
- qualquer negação vira `access-ended`.

Confirmei com um teste que falhava antes: a retomada de uma sala sem prazo nem reconferência, com o
Members negando a pergunta sem borda, fechava com `access-ended`.

### O que a outra sessão já pôs na staging (`74f8a75ca1`)

Enquanto este lote corria, outra sessão pôs na origin/staging o `74f8a75ca1` ("Multiplayer:
reconfirma a equipe ao retomar prévias em staging (MP-24)"), com outra regra: **o Members reconhece a
equipe na retomada**. Por ordem da coordenação, a minha correção do Multiplayer foi descartada antes do
merge, para não duplicar. A minha correção isentava da reconferência na retomada a sala aberta sem prazo
nem reconferência. A regra que ficou:

- na abertura pela equipe, em staging, o Members confere no Auth o papel atual da conta
  (`/auth/internal/staff-directory`) e a condição do autor;
- a sala nasce com `policyVersion` 3 (`TEAM_PREVIEW_HOSTING_POLICY_VERSION`), prazo de 15 min e
  reconferência a cada 5 min;
- na retomada, o Multiplayer lê o `policy_version` do banco (`OpenedRoom.teamPreview`) e pergunta com
  `teamPreview: true`;
- o Members repete as provas no Auth;
- se o Auth não confirmar, a prévia não reabre.

Revisei o `74f8a75ca1` contra os critérios do pedido:

| Critério | Coberto? | Onde |
| --- | --- | --- |
| A marca da classe vem do registro durável, nunca do cliente | Sim | `room-runtime.store.ts`: `teamPreview` só quando `rooms.policy_version` = 3, a versão que a resposta do Members gravou na abertura. O pedido do navegador não leva a marca. O Members recusa `teamPreview` com borda, com sessão ou sem a prova configurada (`multiplayer-hosting.test.ts`, "uma marca de prévia não vale…"). |
| Uma sala que não abriu como da equipe nunca ganha a isenção | Sim | `room-rights.service.ts`: a renovação cuja versão difere da sala é negada nos dois sentidos ("a renovação não pode mudar o tipo da sala", em `members-hosting-policy.test.ts`). O Members só trata como prévia a conta que o Auth confirma como equipe. `tests/db/room-recovery.test.ts` mostra a marca atravessando processos, sem promover a sala comum. |
| Criança comum segue reconferida, e o fim do direito na retomada ainda fecha a sala dela | Sim | O caminho comum não mudou. A pergunta sem borda e sem `teamPreview` segue como antes (`guardian` no teste do Members). Os testes antigos de `recover-room-rights.test.ts` seguem valendo: o prazo vencido e a revogação durante a queda fecham com `access-ended`, sem ler o diário. |
| Depois de uma retomada bem-sucedida, o cliente não fica preso em 409 `STALE_GENERATION` | **Não** | Acrescentado neste lote (abaixo). |

Achado da revisão, que deixei como está porque é escopo da regra e não destes critérios: o
reconhecimento da equipe só liga com `RAILWAY_ENVIRONMENT_NAME === 'staging'`. Fora da staging, a
prévia da equipe continua abrindo sem prazo nem reconferência (`policyVersion` 2). Na retomada, o
Members responde sem a borda como por uma criança comum, e a sala fecha como na prova. Se o
Multiplayer chegar à produção com prévias da equipe, a mesma prova falha lá.

### O que este lote acrescentou: o cliente segue a geração nova

Depois de uma retomada, a sala volta noutra geração. A reserva de quem já tem lugar aceita a geração
velha e responde com a nova (`SeatGrant.generation`), e a rota do BFF a devolve
(`member-shell/src/routes/multiplayer.ts`, `generation: current`). O problema estava no cliente:

- o adaptador do BFF (`member-shell/src/lib/multiplayer-online.ts`) jogava fora a geração da resposta;
- o Estúdio (`studio/.../editorHost/labOnline.ts`) continuava com a geração da entrada.

Consequências antes da correção:

- **Encerrar a sala:** `close` com a geração velha recebe 409 `STALE_GENERATION` (`RoomService.close`
  confere a geração exata). A anfitriã ficava presa na sala.
- **Código da sala:** o código mostrado (`sala.geração`) continuava com a geração velha. Quem
  entrasse por ele sem lugar recebia 409 `STALE_GENERATION`.

Correção:

- o adaptador devolve `generation` quando a resposta traz um inteiro válido;
- `StudioMultiplayerOnline.admit` devolve `StudioHostAdmission` (a admissão com a geração opcional);
- o `labOnline` guarda a geração em que a pessoa está. Admissão com geração maior atualiza o código,
  o estado da tela e o que `end()` manda. Resposta sem geração, ou com geração menor, não desfaz nada.

Testes (falhavam antes):

- `studio/.../editorHost/labOnline.test.ts`, "MP-24: depois da retomada a volta segue na geração nova;
  encerrar e o código usam a nova";
- `member-shell/tests/multiplayer-online-adapter.test.ts`, "MP-24: a admissão depois da retomada
  traz a geração nova da sala; valor estranho fica de fora".

A volta em si já funcionava: o `createHostSession` pede uma admissão nova a cada volta, e o 503
`SERVICE_UNAVAILABLE` durante a retomada é passageiro (tenta de novo). Na prova, o 409 veio porque a
sala já estava fechada.

## 2. A queda no pacote local Python (MP-49)

O lote E corrigiu no serviço a queda sem consentimento (`RoomAuthority.releaseMovement` no `onLeave`).
O pacote local tinha a mesma falha: quem caía seguia andando com a última velocidade até voltar ou
até o prazo de 60 s.

Correção:

- `sistemazero_multiplayer/sala.py`: `Sala.soltar_movimento(vaga)`, a mesma regra do
  `releaseMovement`:
  - a ação de movimento é a última na fila da vaga; senão, a última enquadrada; senão, a única das
    regras;
  - os valores vão zerados, com a sequência acima de tudo o que a vaga mandou;
  - a soltura substitui os controles da vaga na fila;
  - só vale com a rodada correndo ou pausada;
  - o último movimento é esquecido na saída e no recomeço, como no serviço.
- O canal de cada ação vem do `partida.json` (`apresentacao.channels`, calculado pelo Estúdio com o
  `multiplayerActionChannel`). A `Sala` exige `canais` e não reclassifica regra nenhuma.
- `servidor_da_sala.py`: `_cair(lugar, motivo)` desliga e solta o movimento nas quedas sem
  `mp.leave`:
  - conexão morta;
  - conexão lenta (`lenta`);
  - mensagem fora do protocolo ou de outra versão no meio da conexão.
  A saída consentida (`mp.leave`), o prazo vencido e o fechamento da sala não soltam.
- Paridade (`scripts/paridade.ts` e `testes/paridade_sala.py`): passo novo `soltar` (rodando, repetido
  e pausado). A sala online roda `releaseMovement` e o pacote roda `soltar_movimento`; os quadros, os
  hashes e as entregas têm de ser iguais.
- `testes/test_servidor.py`, "quem cai sem avisar para de andar e o lugar fica": a tartaruga anda,
  a conexão cai sem `mp.leave` e, meio segundo de partida depois, a altura não muda e a vaga segue
  guardada.

Os testes Python com o kernel (wasmtime) rodam só no CI (job `multiplayer-pacote-local`, Windows,
macOS e Linux). Esta máquina não tem o wasmtime. Localmente, conferi a `Sala` com um kernel falso
(script no scratchpad, fora do repositório): soltura com a sequência certa, por cima da fila, a vaga
que nunca mandou movimento, regras sem movimento e o lobby.

**Versão do pacote:** o `versao.json` é gerado (`gerar.ts`) do lançamento atual
`packages/multiplayer-sim/releases/1.0.0.json`. Ele não foi publicado nem sucedido, então, pelo guia
(`docs/operacao/multiplayer/pacote-local.md`), o `--gravar` atualiza o SHA-256 dos artefatos no
próprio manifesto 1.0.0. Cortar um 1.0.1 exigiria um manifesto novo em `multiplayer-sim/releases`
(com `previous` e evidência dos três sistemas), no pacote do kernel em que o lote C2 trabalha.
Não cortei. O `versao.json` regenerado não muda com este lote: o kernel dele é o `ede89f6d…`, que
o lote C2 trouxe pela staging. Os bytes novos do pacote ficaram no manifesto regravado, depois de
juntar a staging com o kernel `ede89f6d…`. O artefato `pacote-local` passou a ter SHA-256
`842bed0010fb9cd1fe34efad707de0c718e87ed24e48b114ce62fc8dce1099a9` e 5.290.056 bytes; o
`navegador` não mudou.

## 3. O roteiro da prova sem `--from-source`

No serviço `multiplayer` da staging, `railway redeploy --from-source` constrói a ponta do ramo
configurado, que é a `main`. O passo 2 do roteiro de
[`DURAVEL-MP23-MP24-20261225.md`](DURAVEL-MP23-MP24-20261225.md) e a nota em
[`MP-24-PROVA-REAL-20261226.md`](MP-24-PROVA-REAL-20261226.md) agora mandam fazer assim:

1. `git fetch origin staging`;
2. `git rev-parse origin/staging` (o SHA completo);
3. `redeploy` do MCP do Railway com `commitSha` = esse SHA;
4. conferir na lista de implantações que o deploy novo está nesse commit.

A configuração do serviço não mudou.

## Ordem de publicação

- O `74f8a75ca1` mudou o contrato Members↔Multiplayer (`teamPreview` no pedido, `policyVersion` 3 na
  resposta): **Members antes do Multiplayer**. O Members antigo recusaria o campo novo
  (`strictObject`), e a prévia retomada fecharia por indisponível.
- Este lote não muda contrato entre serviços. O Estúdio e o member-shell vão com os apps que os
  carregam (`community-kids`, `familia`, `escola`, `admin`), em qualquer ordem: a rota já devolvia
  `generation`.
- O pacote local vai com o Estúdio (o zip do "Baixar fonte").

## Provas

Local (Bun 1.3.11, um arquivo por vez):

- `studio/.../labOnline.test.ts`: com o `labOnline.ts` de `f8a63395d8`, o teste "MP-24…" **falha**
  (o estado fica `{generation: 1, code: '….1'}` depois da admissão na geração 2); com a correção,
  27 de 27 passam;
- `member-shell/tests/multiplayer-online-adapter.test.ts`: com o adaptador de `f8a63395d8`, o teste
  "MP-24…" **falha** (`generation` ausente); com a correção, 11 de 11 passam;
- `multiplayer-python/tests/pacote.test.ts`: 5 de 5;
- a `Sala` Python com kernel falso (script no scratchpad): ok;
- Biome nos arquivos TypeScript mexidos: limpo;
- `bun packages/multiplayer-python/scripts/gerar.ts` e
  `bun scripts/multiplayer/release-artifacts.ts --python <CPython 3.14.2> --gravar`, depois de juntar
  a staging com o kernel `ede89f6d…`.

CI completo (`ci.yml`) na ref `qa/multiplayer-lotef-20261226-a`, SHA
`cd0fdc796aa2322ffae509b9d80b27171b5f93dd`, run `52132141687`:

- os três `multiplayer-pacote-local` (Ubuntu, Windows e macOS) passaram:
  - `test_quem_cai_sem_avisar_para_de_andar_e_o_lugar_fica` ok;
  - as 9 paridades (com o passo `soltar`) ok;
- os quatro `typecheck`, `ci-pacotes`, `ci-demais` e `ci-sandbox` passaram;
- na primeira tentativa, o checkout do `multiplayer-kernel` e o do `ci-banco` foram cancelados depois
  de 20 a 45 min sem terminar (infraestrutura do runner). Os jobs que esperam o kernel caíram junto
  (sem o artefato `multiplayer-kernel-<sha>`: `studio-e2e-*`, `multiplayer-*-browser`,
  `multiplayer-dispositivos` e `multiplayer-online-modos`; `ci-estudio` e `ci-multiplayer` foram
  pulados);
- `community-kids-scenes` falha igual na origin/staging `8a5959826a` (run `52126491237`, os mesmos
  dois testes `livres-novas.spec.ts` "dino · experiencia-gravidade"), fora deste lote.

O commit deste recibo muda só este arquivo. O CI completo do SHA final roda na ref
`qa/multiplayer-lotef-20261226-b` (o resultado vai no relatório da entrega).

O teste Python do servidor não foi rodado contra o código antigo: precisa do wasmtime, que só o CI
tem. A regra da `Sala` foi conferida localmente com o kernel falso, e a paridade a compara com a
sala online.

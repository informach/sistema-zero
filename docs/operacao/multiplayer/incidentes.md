# Multiplayer: incidentes (MP-63)

Roteiro da operação para as salas de jogo do Estúdio (serviço `packages/multiplayer`, a borda em
`packages/api-gateway` e as telas do Kids, do Família, do Admin e da Escola). Hoje o Multiplayer
roda só no staging; a produção está parada (MP-62). Tudo o que está aqui foi conferido no código e
nos recibos de `docs/qa/multiplayer/`; o que depende da produção está marcado.

Documentos irmãos: [suporte](suporte.md), [rotação de chaves](rotacao-chaves.md),
[atualizações](atualizacoes.md), [exclusão](exclusao.md), [capacidade e custos](capacidade-e-custos.md),
[privacidade e retenção](privacidade-retencao.md) e [ameaças](ameacas.md).

## Quem responde

Registro por papel, nunca por nome. Quem ocupa cada papel fica no inventário interno da equipe, fora
do repositório.

| Papel | O que faz no incidente |
| --- | --- |
| Responsável pela operação da plataforma | Dono dos alertas e do plantão do Multiplayer: recebe os alertas de capacidade (70, 85 e 95%), os registros de falha e os chamados que o suporte sobe. Decide drenar, reimplantar, girar chave ou encerrar salas. |
| Equipe de moderação | Decide denúncias e encerra salas no Admin (Conteúdo › Multiplayer). |
| Direção do produto | Decide o que muda para as famílias (comunicação, desligar o Multiplayer para todos, prazos). |
| Suporte | Atende a família pelo [roteiro do suporte](suporte.md) e sobe o caso ao responsável pela operação da plataforma. |

Escalonamento: suporte → responsável pela operação da plataforma → direção do produto. Denúncia
com risco para uma criança vai direto à equipe de moderação e ao responsável pela operação da
plataforma, ao mesmo tempo.

## Primeiros minutos

1. **Qual sala.** O "código" da sala é o começo do id (8 caracteres hexadecimais), o mesmo que o
   Admin mostra em Conteúdo › Multiplayer › Salas e aceita na busca.
2. **Situação do serviço.** `GET /healthz` e `GET /readyz` do serviço `multiplayer` (pronto só com
   banco, relógio dentro de 2 s do banco e, com várias réplicas, o anúncio aceito no Redis). As
   métricas ficam em `GET /internal/v1/metrics` (com o `x-internal-token`; nunca copie o token em
   chamado ou registro).
3. **Registros.** Os registros do serviço são JSON por linha, já redigidos (sem token, bilhete,
   apelido, e-mail nem consulta de URL). Procure pelo `roomId` e pelos eventos `room.ended`
   (traz o motivo), `room.recovery_closed`, `room.recovery_failed`, `room.kernel_lost`,
   `room.journal_failed`, `node.drain_handoff_failed`, `capacity.alert` e
   `policy.members_unavailable`.
4. **Motivo do fim.** O índice no fim deste documento diz o que cada motivo significa, o que a
   operação faz e o que a pessoa viu na tela.

### correlationId

- **Na borda:** toda resposta leva `X-Request-Id`; o mesmo id está no registro da borda
  (`requestId`) e segue para o serviço no cabeçalho `x-request-id`.
- **No serviço (MP-63):** o registro feito durante o pedido leva o MESMO id no campo `requestId`,
  também no nó dono quando o pedido é repassado a ele (o repasse e os avisos entre os nós levam o
  cabeçalho). Só a forma da borda é aceita (1 a 128 caracteres, só letras, números, `_`, `.` e
  `-`); fora dela, o pedido segue sem id. Um id longo sem separador sai `[redigido]`, como todo
  valor com cara de segredo. O que o pedido deixou rodando depois de responder (o relógio da sala,
  um aviso que segue sozinho) não leva o id.
- **No banco do serviço:** cada evento da sala (`multiplayer.room_events`) tem `correlation_id`;
  o encerramento grava o evento `room-<motivo>`. A decisão da equipe
  (`multiplayer.moderation_decisions`) e a denúncia (`multiplayer.reports`) também têm o seu.
  Quando o evento é gravado durante um pedido da borda e o id dela é um UUID (o que a borda gera
  sozinha), o `correlation_id` É o `X-Request-Id`: o encerramento pela equipe, a decisão dela e o
  registro da borda ficam com o mesmo id. Sem id da borda (o relógio da sala, a varredura, a
  retomada, o aviso que fecha a sala depois de responder), o `correlation_id` é novo.

Para achar o mesmo pedido nos dois lados:

1. Do lado da pessoa ou do Admin: o `X-Request-Id` da resposta (ferramentas do navegador, aba
   Rede) ou o `requestId` do registro da borda, pela hora e pela rota.
2. No registro do serviço (Railway, serviço `multiplayer`, as duas réplicas): filtre por
   `requestId=<id>`. Aparecem o nó que recebeu e, se houve repasse, o nó dono.
3. No banco: `select room_id, kind, created_at from multiplayer.room_events where
   correlation_id = '<id>';` (e o mesmo em `moderation_decisions` e `reports`).
4. Sem resultado no banco: o evento não foi gravado durante o pedido (veja a lista acima); junte
   pela hora e pelo `roomId` do registro do serviço.

Consultas só de leitura, pelo console SQL do Postgres do ambiente (troque os valores de exemplo):

```sql
-- A sala pelo código que a família ou o Admin passou.
select id, status, generation, close_reason, closed_at, audience, origin_kind,
       author_profile_id, host_profile_id
  from multiplayer.rooms where id::text like '1a2b3c4d%';

-- O que aconteceu com ela, em ordem, com o correlationId de cada passo.
select kind, generation, correlation_id, created_at
  from multiplayer.room_events where room_id = '<id da sala>' order by created_at;

-- O caminho inverso: de um correlationId (ou do X-Request-Id da borda) para a sala.
select room_id, kind, created_at from multiplayer.room_events where correlation_id = '<id>';
select kind, room_id, reason, created_at
  from multiplayer.moderation_decisions where correlation_id = '<id>';
```

## Quem é quem numa sala

Antes de agir, saiba de quem é a sala e quem está nela. Encerrar a sala tira todo mundo; tirar uma
pessoa não fecha a sala.

| Papel | Onde está | O que significa |
| --- | --- | --- |
| Autor | `rooms.author_profile_id` + `rooms.audience` (`kids` ou `adult`) e `rooms.author_account_id` | Dono do jogo. A sala vale pelo direito DELE: se o direito acaba, a sala acaba. Até 3 salas ao mesmo tempo por autor (`author_room_slots`). |
| Anfitrião | `rooms.host_profile_id` e `host_room_leases` | Quem cuida da partida agora (começa, pausa, aprova pedidos). Uma sala por anfitrião. A vez de anfitrião pode passar para outra pessoa que joga. |
| Visitante | `room_participants` (`session_kind` `regular` ou `kids`) e o pedido em `admission_requests` (`guardian_via`: quem aprovou) | Entrou por convite ou pedido aprovado. Criança de outra família só aparece pelo apelido público. |
| Convidado patrocinado | `room_participants.session_kind = 'guest'` e `admission_requests.participant_audience = 'guest'` | Perfil criado por um responsável (a conta do lugar é a desse responsável). Nunca hospeda. |
| Aluno do crachá | `room_participants.session_kind = 'school'` e as colunas da turma na sala | Sala da turma: só entra quem é da mesma escola e turma. A escola cuida pelo app Escola. |

## Encerrar o escopo certo

| Quero | Onde | Efeito |
| --- | --- | --- |
| Encerrar uma sala | Admin › Conteúdo › Multiplayer › Salas, "Encerrar" com motivo (`/admin/conteudo/multiplayer`, papel de moderação) | `admin-closed`; a decisão fica em `moderation_decisions` e na Auditoria do Admin. |
| Encerrar a sala de uma denúncia | Admin › Conteúdo › Multiplayer › Denúncias (`/admin/conteudo/multiplayer/denuncias`), decisão "encerrar a sala" | Fecha a denúncia e a sala na mesma transação. |
| Tirar uma criança de uma sala | O responsável dela, no Família (cartão "Salas de jogo" da criança, "Tirar da sala"); quem hospeda também tira pelo painel da sala | A criança sai e fica bloqueada naquela sala. A sala segue para os outros. |
| Encerrar a sala de uma criança | O responsável, no Família ("Encerrar a sala") | `guardian-closed`. |
| Salas de uma turma | App Escola, aba "Salas de jogo" da turma; desligar em Combinados fecha todas | `school-closed` e `school-switched-off`. |
| Tudo de uma pessoa | Suspender a conta no Admin manda o aviso imediato (`account_status`); a exclusão segue [exclusão](exclusao.md) | As salas que ela abriu fecham; os lugares dela nas salas dos outros saem. |
| Um nó do serviço | `POST /internal/v1/drain` no nó (token interno) ou reimplantar | Com durabilidade, as salas passam para outro nó sem fechar; sem ela, seguem até `MP_DRAIN_GRACE_MS` e fecham com `node-drained`. |
| O Multiplayer inteiro | Decisão da direção do produto; o roteiro de parar novas salas e voltar versões é o da MP-62 (`release.md` e `rollback.md`, ainda não escritos) | Pendente da MP-62. |

Nunca apague linha de sala, lugar ou diário à mão: os gatilhos do banco recusam, e a retenção já
cuida dos prazos ([privacidade e retenção](privacidade-retencao.md)).

## Cenários

### Sala presa

- **Sinais:** a sala aparece aberta no Admin, mas ninguém consegue jogar; ou a família diz que não
  consegue abrir outra sala ("já tem três salas abertas" ou "você já está cuidando de uma sala").
- **Conferir:** `status` e `lease_until` da sala. `reserved` vencida fecha sozinha em até 30 s;
  `running` com a posse vencida entra na retomada (até 60 s) ou fecha com motivo. Sala vazia fecha
  em 120 s; lobby parado, em 300 s; sem anfitrião, em 60 s.
- **Agir:** espere os prazos acima. Se a sala segue aberta depois deles, encerre pelo Admin com o
  motivo "sala presa" e suba ao responsável pela operação da plataforma com o código e a hora:
  é defeito, não operação.
- **Não fazer:** mudar `status` no banco.

### Autor ausente

- **Sinais:** quem abriu o jogo não está na sala, ou a conta dele mudou (suspensa, excluída, perfil
  arquivado, guarda retirada).
- **Conferir:** a sala vale pelo direito do autor, não pela presença. Se o autor só saiu, a sala
  continua com quem hospeda. Se a conta dele mudou, o Auth manda o aviso imediato e a sala
  reconfere na hora; sem aviso, a reconferência periódica (5 min na criança, 1 h no adulto) decide.
- **Agir:** nada, se o direito continua. Se a conta mudou e a sala segue aberta depois de 15 s do
  aviso, procure `multiplayer.revocation_failed` no registro do Auth ou do Members e encerre a sala
  pelo Admin.

### O responsável revogou

- **Sinais:** o responsável desligou a chave de jogar online na aba Limites do Família, retirou a
  guarda, ou a criança chegou ao limite de tempo do dia.
- **Conferir:** o Members manda o aviso imediato (`parent_controls`, `guardian_changed`,
  `access_ended`). A sala fecha (se a criança é a autora) ou o lugar dela sai (se é visitante) em
  menos de 15 s (`mp_notice_close_ms`).
- **Agir:** nada além de conferir. Bilhete guardado por um aparelho antigo não volta (simulação da
  MP-63 em `packages/multiplayer/tests/integration/rotacao-e-incidente.test.ts`).
- **Não fazer:** religar a chave pelo responsável. Só ele decide.

### Direito divergente

- **Sinais:** a família pagou ou tem acesso, mas a sala não abre (`HOSTING_UNAVAILABLE`) ou fecha
  com `access-ended`.
- **Conferir:** quem decide é o Members (`/members/internal/multiplayer/hosting-decisions`), pelo
  direito do Estúdio Completo do AUTOR. Veja no Admin o acesso da conta e os registros
  `policy.members_unavailable` do serviço (Members fora do ar recusa, nunca libera).
- **Agir:** corrija a fonte do direito no Members (compra, curso, presente). A próxima sala já
  abre. Sala fechada não reabre: a família abre outra.
- **Não fazer:** reabrir direito financeiro vencido como solução operacional, nem mexer no banco do
  Multiplayer.

### Processo morto

- **Processo do kernel:** `room.kernel_lost` diz quem estava em voo. A sala culpada acaba
  (`kernel-failed`); a vizinha com diário durável volta no mesmo processo (`room.kernel_recovered`).
  Três quedas em 10 min acabam a sala. Muitos `kernel-failed` do mesmo jogo: suba ao responsável
  pela operação da plataforma com o código das salas (orçamento do jogo ou defeito do kernel).
- **Réplica do serviço:** a posse vence e outra réplica elege a sala (`room.recovered`, geração
  nova); quem joga volta sozinho com admissão nova. Sem durabilidade (sem armazenamento privado ou
  sem `MP_JOURNAL_KEYS`), a varredura fecha com `owner-lost`. Prova na staging:
  [`MP-24-PROVA-REAL-20261227.md`](../../qa/multiplayer/MP-24-PROVA-REAL-20261227.md).
- **Agir:** se o processo não volta, reimplante pelo mesmo commit (nunca um commit mais velho que o
  kernel das salas abertas; ver [atualizações](atualizacoes.md)).

### Memória do serviço subindo

- **Sinais:** a memória residente das réplicas do Multiplayer sobe sem parar, hora após hora, com o
  mesmo número de salas (o gráfico de memória do serviço no Railway).
- **Já aconteceu (MP-58, 29/12/2026):** o `S3Client` do Bun 1.3.11, que gravava os checkpoints no
  R2, vazava memória nativa (cerca de 100 MiB/h no ensaio de 8 salas em 2 nós; o heap do JS e o
  kernel parados). Corrigido: o `R2CheckpointStore` fala com o R2 por `fetch` com a assinatura do
  próprio serviço, e o crescimento caiu ao do ensaio sem R2. Prova e números:
  [`MP-58-R2-CHECKPOINT-20261229.md`](../../qa/multiplayer/MP-58-R2-CHECKPOINT-20261229.md).
- **Conferir:** se a réplica roda um commit anterior à correção, é o vazamento conhecido: implante o
  commit atual. Se roda o atual, suba ao responsável pela operação da plataforma com o gráfico e o
  número de salas por réplica; o diagnóstico é o soak do workflow `multiplayer-carga.yml` (refs com
  `-heap-` para o heap do JS e `-arquivo-` para tirar o R2 da conta).
- **Agir:** enquanto isso, reimplantar a réplica pelo mesmo commit devolve a memória; as salas abertas
  são retomadas por outra réplica (ver "Processo morto"). A falha de gravação no R2 aparece como
  `room.checkpoint_failed` com `name: R2RequestError` (o R2 recusou; o código S3 vem no erro) ou o
  erro de rede do `fetch`; o último checkpoint bom continua valendo.

### Redis indisponível

- **Sinais:** `readyz` 503 nas réplicas novas, recusa `registry-unavailable`, salas novas não
  abrem.
- **Efeito:** as salas já abertas seguem (o Redis só guarda o registro dos nós). Um nó sem registro
  não abre sala nem admite ninguém.
- **Agir:** traga o Redis de volta. Não reimplante o Multiplayer enquanto o Redis estiver fora: a
  réplica nova não fica pronta.

### Banco indisponível

- **Efeito:** nada novo acontece (criar, entrar, gravar o diário). A sala sem renovar a posse se
  cerca sozinha; 60 s sem gravar o diário fecham com `durability-lost`. Na volta do banco, a
  varredura retoma o que estiver no prazo e fecha o resto com `recovery-expired`.
- **Agir:** traga o banco de volta. Depois de restaurar um backup, siga
  [privacidade e retenção](privacidade-retencao.md#backups): o nó só fica pronto depois de trazer
  as lápides de volta.

### Shader ou arquivo do jogo falhando

- **Onde acontece:** o desenho do jogo roda no navegador de cada pessoa; o servidor só roda o
  kernel. Um shader que não compila ou um arquivo que não carrega quebra a tela de UMA pessoa, e a
  sala segue para as outras.
- **Conferir:** a frase que apareceu (o Estúdio mostra "O jogo da sala não abriu neste editor."),
  o motor do jogo e o navegador. O motor precisa estar na tabela de suporte
  (`bun run --cwd packages/studio check:adapter-support`). Do lado do servidor:
  `origin.saved_project_unavailable`, `origin.world_map_unavailable` (mapa do Mundo 3D) e
  `rooms.artifact_lease_unavailable` (jogo publicado).
- **Agir:** se o erro é de um motor ou navegador, suba ao responsável pela operação da plataforma
  com o motor, o navegador e a frase. Kernel alterado no navegador mostra a frase
  `kernel-tampered` ([pacote local](pacote-local.md#kernel-alterado)).
- **Não fazer:** pedir o projeto ou o código-fonte da criança.

### Aparelho perdido

- **Efeito:** o lugar vale pela sessão de quem o ocupa; o bilhete do socket dura 15 s e é de uso
  único.
- **Agir:** o responsável troca a senha da conta (derruba as sessões da conta e manda o aviso
  `session_ended`, que reconfere os lugares na hora) e, se quiser, desliga a chave de jogar online
  da criança na aba Limites (aviso `parent_controls`).
- **Prova:** o aparelho antigo não volta com o bilhete guardado
  (`packages/multiplayer/tests/integration/rotacao-e-incidente.test.ts`).

### Denúncia

- **Onde chega:** a criança denuncia de dentro da sala (três motivos); a denúncia aparece no Admin
  em Conteúdo › Multiplayer › Denúncias, com o chip no menu.
- **Agir:** a equipe de moderação decide ("resolver" ou "encerrar a sala"), sempre com motivo.
  Enquanto a denúncia está aberta, a sala e os nomes ficam guardados; a decisão fica registrada.
- **Risco para a criança:** encerre a sala na hora e avise o responsável pela operação da
  plataforma e a direção do produto. O contato é sempre com o responsável da criança, nunca com a
  criança e nunca entre famílias.
- Retenção e anonimização: [privacidade e retenção](privacidade-retencao.md#denúncia-em-investigação).

## Simulação de incidente e rotação

A MP-63 roda, no CI, o roteiro deste documento e o de [rotação de chaves](rotacao-chaves.md) com a
sala jogando, no ambiente descartável do job `ci-multiplayer` (Postgres e Redis da execução, kernel
qualificado e o serviço de verdade):
`packages/multiplayer/tests/integration/rotacao-e-incidente.test.ts`. A repetição na staging
pertence à MP-62. Recibo: [`MP-63-RUNBOOKS-20261227.md`](../../qa/multiplayer/MP-63-RUNBOOKS-20261227.md).

## Índice dos motivos

Uma linha por motivo de encerramento ou recusa, das listas do Core
(`packages/core/src/multiplayer/errors.ts`, `room-close-reasons.ts`, `hosting-decision.ts`,
`invitation.ts`, `profile-revocation.ts`, `publication-withdrawal.ts`, `school-rooms.ts`,
`admin-rooms.ts`) e dos códigos de fechamento do socket
(`packages/multiplayer-client/src/room-protocol.ts`). O teste
`packages/multiplayer/tests/unit/runbooks.test.ts` reprova motivo sem linha, linha sem motivo e
frase de tela que não existe. "Core `CÓDIGO`" é o texto do contrato para a criança e para o
responsável; as frases entre aspas estão na tela citada.

<!-- indice-dos-motivos:inicio -->
| Motivo | O que a operação faz | O que a pessoa vê |
| --- | --- | --- |
| `erro:COMPOSITION_CONFLICT` | Projeto com mais de um motor principal. Nada a fazer no servidor; o Estúdio orienta a escolha. | Core `COMPOSITION_CONFLICT` |
| `erro:ADAPTER_UNSUPPORTED` | Motor ou versão fora do catálogo aprovado. Confira a tabela de suporte (`check:adapter-support`); combinação nova é entrega, não operação. | Core `ADAPTER_UNSUPPORTED` |
| `erro:RULES_INVALID` | As regras do jogo não passam no contrato. A dica volta para o Estúdio; sem defeito do servidor, nada a fazer. | Core `RULES_INVALID` |
| `erro:RULES_BUDGET_EXCEEDED` | O jogo pede trabalho demais por sala. A criança ajusta os blocos; não aumente limite em produção. | Core `RULES_BUDGET_EXCEEDED` |
| `erro:PROTOCOL_MISMATCH` | Versões diferentes entre a tela e a sala (ou sala de outro kernel na retomada). Confira se há implantação pela metade e siga [atualizações](atualizacoes.md). | Core `PROTOCOL_MISMATCH` |
| `erro:PREDICTION_RESYNC_REQUIRED` | Passageiro: a tela recebe o estado de novo. Muitos seguidos no mesmo jogo: suba com o código da sala. | Core `PREDICTION_RESYNC_REQUIRED` |
| `erro:PUBLICATION_HIDDEN` | A publicação saiu do Mural (moderação ou família). Confira no Hub; não reabra a sala. | Core `PUBLICATION_HIDDEN` |
| `erro:OWNERSHIP_UNRESOLVED` | O serviço não confirmou a cópia do jogo (Members, armazenamento ou studio-runtime fora). Veja `origin.*_unavailable` e a saúde das dependências. | Core `OWNERSHIP_UNRESOLVED` |
| `erro:HOSTING_UNAVAILABLE` | O direito do autor não deixa hospedar. Siga "Direito divergente" se a família discordar. | Core `HOSTING_UNAVAILABLE`; `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "O acesso ao Estúdio de quem fez este projeto acabou, por isso a sala não abre." |
| `erro:EXTENSION_LOCKED` | O autor ainda não ganhou a extensão nos cursos. É a regra do editor; nada a fazer. | Core `EXTENSION_LOCKED` |
| `erro:ACCESS_ENDED` | O prazo do acesso ou o tempo do dia acabou. Confira o direito no Members antes de responder. | Core `ACCESS_ENDED` |
| `erro:PARENT_PERMISSION_REQUIRED` | A chave de jogar online do responsável está desligada. Só ele religa. | Core `PARENT_PERMISSION_REQUIRED` |
| `erro:SPACE_FORBIDDEN` | A pessoa não pode entrar naquele espaço (outra família sem apelido, adulto de fora, bloqueio, lápide de exclusão). Confira o motivo em `error.reason` no registro. | Core `SPACE_FORBIDDEN` |
| `erro:INVITE_INVALID` | Convite vencido, revogado ou de sala sem anfitrião. Quem abriu a sala manda outro convite. | Core `INVITE_INVALID` |
| `erro:TICKET_INVALID` | Bilhete do socket ausente, vencido, já usado ou de outra chave (rotação). A tela pede admissão nova sozinha; muitos seguidos depois de girar o token: confira a borda e o serviço com o mesmo valor. | Core `TICKET_INVALID` |
| `erro:ADMISSION_PENDING` | O pedido espera aprovação (responsável ou quem hospeda) ou a rodada está começando. Nada a fazer. | Core `ADMISSION_PENDING` |
| `erro:PLAYER_LIMIT` | Quatro lugares ocupados ou reservados. Nada a fazer. | Core `PLAYER_LIMIT` |
| `erro:AUTHOR_ROOM_LIMIT` | O autor já tem três salas abertas. Se alguma estiver presa, siga "Sala presa". | Core `AUTHOR_ROOM_LIMIT` |
| `erro:HOST_ROOM_LIMIT` | A pessoa já hospeda uma sala. Se ela diz que não, siga "Sala presa". | Core `HOST_ROOM_LIMIT` |
| `erro:CAPACITY_REACHED` | Capacidade global ou do nó (70% do certificado). Veja o painel de capacidade e [capacidade e custos](capacidade-e-custos.md); nada fecha sala por capacidade. | Core `CAPACITY_REACHED` |
| `erro:RATE_LIMITED` | Orçamento de tentativas por pessoa, conta, sala ou IP. Muitos da mesma conta: possível abuso, veja os registros. | Core `RATE_LIMITED` |
| `erro:STALE_GENERATION` | A sala mudou de geração (retomada) ou fechou. A tela pede admissão nova; persistente: confira a sala no banco. | Core `STALE_GENERATION` |
| `erro:RECONNECT_EXPIRED` | Passou o prazo de volta. Nova entrada depende de admissão. Nada a fazer. | Core `RECONNECT_EXPIRED` |
| `erro:ROOM_OUTPUT_EXCEEDED` | O jogo projeta mandar às telas mais que 256 KiB/s com deltas (`projectRoomOutput`), e a sala não abre (recusa na publicação). A criança diminui o que se mexe junto; não suba o teto nem afrouxe a conta. | Core `ROOM_OUTPUT_EXCEEDED` |
| `erro:RUNTIME_BUDGET_EXCEEDED` | O kernel passou de memória, trabalho ou saída. Repetido no mesmo jogo: suba com o código das salas. | Core `RUNTIME_BUDGET_EXCEEDED` |
| `erro:RECOVERY_FAILED` | A retomada não conferiu checkpoint, diário ou regras. Veja `room.recovery_failed` e o armazenamento privado. | Core `RECOVERY_FAILED` |
| `erro:SERVICE_UNAVAILABLE` | Dependência fora do ar (banco, Redis, Members, armazenamento). Siga os cenários de indisponibilidade. | Core `SERVICE_UNAVAILABLE` |
| `sala:host-closed` | Quem hospeda encerrou. Nada a fazer. | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "Você encerrou a sala. Já pode abrir outra."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "Quem abriu a sala encerrou a partida." |
| `sala:host-left` | Quem hospedava saiu e ninguém pôde receber a vez em 60 s. Nada a fazer. | `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala fechou" |
| `sala:empty` | Ninguém na sala por 120 s. Nada a fazer. | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A sala foi encerrada." |
| `sala:lobby-idle` | A partida não começou em 300 s. Nada a fazer. | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A sala foi encerrada." |
| `sala:reservation-expired` | A sala reservada não abriu no processo em 30 s. Muitos seguidos: processo lento ou fora; veja a saúde do serviço. | Core `STALE_GENERATION` |
| `sala:access-ended` | O direito do autor acabou (prazo, revogação, tempo do dia). Siga "O responsável revogou" ou "Direito divergente". | Core `HOSTING_UNAVAILABLE`; `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "O acesso ao Estúdio de quem fez este projeto acabou, por isso a sala não abre." |
| `sala:publication-withdrawn` | A publicação saiu do Mural. Nada a reabrir. | Core `PUBLICATION_HIDDEN`; desfecho `withdrawn` (MP-45); `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "O jogo saiu do Mural, e a sala fechou para todo mundo."; `packages/familia/src/components/familia/multiplayer/sala-de-outra-pessoa.tsx`: "O jogo saiu do Mural, e a sala fechou para todo mundo." |
| `sala:lease-expired` | O processo perdeu a posse e se cercou; a sala volta em outro nó. Repetido: relógio ou banco lento, veja `room.lease_renew_failed`. | `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A conexão caiu. Estamos tentando de novo sozinhos." |
| `sala:lease-lost` | Outro processo tomou a posse (retomada ou repasse). Nada a fazer se a sala voltou. | `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A conexão caiu. Estamos tentando de novo sozinhos." |
| `sala:owner-lost` | Posse vencida sem retomada ligada. Confira o armazenamento privado e o `MP_JOURNAL_KEYS` do ambiente. | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A conexão com a sala caiu e não voltou. Entre de novo com o código."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:durability-lost` | 60 s sem gravar o diário: banco lento ou fora. Siga "Banco indisponível". | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A sala online parou. Seu projeto foi preservado."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:kernel-failed` | O kernel travou ou passou do orçamento. Siga "Processo morto". | Core `RUNTIME_BUDGET_EXCEEDED`; `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A sala online parou. Seu projeto foi preservado."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:create-failed` | A sala não abriu no processo depois da reserva. Veja `room.failed` e a saúde do serviço. | Core `SERVICE_UNAVAILABLE`; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:kernel-mismatch` | A sala foi reservada para outro kernel: implantação pela metade. Siga [atualizações](atualizacoes.md). | Core `PROTOCOL_MISMATCH`; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:rules-unavailable` | As regras conferidas não estavam neste processo. Veja `origin.*_unavailable`. | Core `OWNERSHIP_UNRESOLVED`; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:rules-invalid` | As regras não passaram no contrato na abertura. Defeito de compilação: suba com o código da sala. | Core `RULES_INVALID`; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:rules-mismatch` | As regras lidas não têm o hash da sala. Suba com o código da sala (cópia trocada no meio do caminho). | Core `RULES_INVALID`; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:artifact-unavailable` | A cópia do jogo não foi gravada no armazenamento privado. Confira o R2 privado e as credenciais. | Core `SERVICE_UNAVAILABLE`; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:disposed` | O processo descartou a sala ao sair. Fora de uma drenagem: suba ao responsável pela operação da plataforma. | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A sala foi encerrada."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:node-drained` | Drenagem sem durabilidade: a sala passou do prazo. Ligue a durabilidade antes de drenar. | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A sala foi encerrada."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:recovery-expired` | O prazo da retomada venceu ou só havia nó de outro kernel. Veja os nós de pé e o kernel deles. | Core `RECOVERY_FAILED`; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:recovery-failed` | Checkpoint, diário ou regras não conferiram. Veja `room.recovery_failed` e o armazenamento privado. | Core `RECOVERY_FAILED`; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:recovery-key-unknown` | A chave do diário saiu do anel antes de a sala acabar. Devolva a chave ao anel ([rotação de chaves](rotacao-chaves.md)). | Core `RECOVERY_FAILED`; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `sala:admin-closed` | A equipe encerrou pelo Admin; o motivo está em `moderation_decisions`. | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A sala foi encerrada."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A equipe do Sistema Zero encerrou esta sala." |
| `sala:guardian-closed` | O responsável encerrou pelo Família. Nada a fazer. Quem é da família do autor lê que o responsável encerrou; quem é de outra família lê só que a sala foi encerrada. | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A sala foi encerrada."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "Seu responsável encerrou esta sala."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "Esta sala foi encerrada." |
| `sala:school-closed` | A escola encerrou pela aba "Salas de jogo". Nada a fazer. | `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A escola encerrou esta sala." |
| `sala:school-switched-off` | A escola desligou as salas da turma em Combinados. Nada a fazer. | `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A escola encerrou esta sala." |
| `sala:account-purged` | A exclusão da conta ou do perfil fechou as salas da pessoa. Siga [exclusão](exclusao.md). | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A sala foi encerrada."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "Esta sala foi encerrada." |
| `hospedagem:editor_rights` | A regra do editor não libera o Estúdio Completo para o autor. Confira produto, faixa e curso no Members. | Core `HOSTING_UNAVAILABLE` |
| `hospedagem:session` | Sessão que não pode abrir sala ou que deixou de valer. Confira a conta no Auth. | Core `HOSTING_UNAVAILABLE`; Core `SPACE_FORBIDDEN` |
| `hospedagem:guardian` | A chave de jogar online do responsável está desligada. Só ele religa. | Core `PARENT_PERMISSION_REQUIRED` |
| `hospedagem:daily_limit` | Acabou o tempo do dia definido pelo responsável. Nada a fazer. | Core `ACCESS_ENDED` |
| `hospedagem:school` | Contexto da Escola fora da regra da família. Na escola vale a regra da turma. | Core `HOSTING_UNAVAILABLE`; Core `SPACE_FORBIDDEN` |
| `hospedagem:extension_locked` | O autor ainda não ganhou a extensão. Nada a fazer. | Core `EXTENSION_LOCKED` |
| `entrada:public_nickname_required` | Criança de outra família sem apelido público. O responsável dela escolhe o apelido no Família. | `packages/core/src/multiplayer/invitation.ts`: "você precisa de um apelido" |
| `entrada:other_family_adult` | Adulto de outra conta não pede para entrar. Nada a fazer. | `packages/core/src/multiplayer/invitation.ts`: "só crianças de outra família podem pedir" |
| `aviso:parent_controls` | O Members avisou que a chave do responsável mudou; a sala reconfere na hora. Siga "O responsável revogou". | Core `PARENT_PERMISSION_REQUIRED`; Core `ACCESS_ENDED` |
| `aviso:access_ended` | O direito do Estúdio terminou ou foi revogado. Siga "Direito divergente" se a família discordar. | Core `HOSTING_UNAVAILABLE`; Core `ACCESS_ENDED` |
| `aviso:account_status` | Conta suspensa ou bloqueada no Auth. As salas e os lugares dela saem. | Core `HOSTING_UNAVAILABLE`; Core `ACCESS_ENDED` |
| `aviso:account_removed` | A conta entrou em exclusão. Siga [exclusão](exclusao.md). | Core `HOSTING_UNAVAILABLE`; Core `ACCESS_ENDED` |
| `aviso:profile_archived` | Perfil arquivado (ou convidado apagado). O lugar dele sai. | Core `ACCESS_ENDED` |
| `aviso:guardian_changed` | A guarda mudou ou um vínculo de confiança foi desfeito. Os lugares aprovados só por ele saem. | Core `ACCESS_ENDED` |
| `aviso:session_ended` | Saiu da conta ou trocou a senha: as sessões caem e os lugares delas saem. Siga "Aparelho perdido". | Core `ACCESS_ENDED` |
| `retirada:hidden` | A moderação escondeu a publicação. As salas dela fecham. | Core `PUBLICATION_HIDDEN` |
| `retirada:rejected` | A moderação recusou a publicação. As salas dela fecham. | Core `PUBLICATION_HIDDEN` |
| `retirada:deleted` | A publicação foi apagada ou tirada do Mural pela família. As salas dela fecham. | Core `PUBLICATION_HIDDEN` |
| `escola:other-activity` | A escola encerrou ou tirou ("Hora de outra atividade"). Nada a fazer. | `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A escola encerrou esta sala."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A escola tirou você desta sala." |
| `escola:room-behavior` | A escola encerrou ou tirou por comportamento. A escola conversa com a turma; a plataforma não age. | `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A escola encerrou esta sala."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A escola tirou você desta sala." |
| `escola:other` | Outro motivo escrito pela escola (até 200 caracteres), visto só pela equipe da escola. | `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A escola encerrou esta sala."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A escola tirou você desta sala." |
| `escola:switched-off` | A escola desligou as salas de jogo em Combinados. Nada a fazer. | `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A escola encerrou esta sala." |
| `denuncia:unsafe-content` | Siga "Denúncia": a equipe de moderação decide no Admin. | `packages/member-shell/src/lib/sala-de-jogo.ts`: "Apareceu algo que me deixou desconfortável"; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "Obrigado por contar. Se quiser, saia da sala." |
| `denuncia:unexpected-player` | Siga "Denúncia": confira quem estava na sala e como entrou (quem aprovou). | `packages/member-shell/src/lib/sala-de-jogo.ts`: "Tem alguém aqui que eu não conheço"; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "Obrigado por contar. Se quiser, saia da sala." |
| `denuncia:other` | Siga "Denúncia": a equipe de moderação lê o contexto da sala no Admin e decide. | `packages/member-shell/src/lib/sala-de-jogo.ts`: "Outra coisa"; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "Obrigado por contar. Se quiser, saia da sala." |
| `socket:1009` | Quadro acima do teto, fechado pela borda. Repetido do mesmo jogo: suba com o código da sala. | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A conexão com a sala caiu e não voltou. Entre de novo com o código." |
| `socket:4101` | A mesma pessoa abriu a sala em outra janela; a antiga sai. Nada a fazer. | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "Você entrou nesta sala por outra janela, e esta saiu." |
| `socket:4102` | A sala recusou uma mensagem fora do protocolo. Repetido: versões diferentes, siga [atualizações](atualizacoes.md). | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A sala recusou uma mensagem desta tela. Entre de novo com o código." |
| `socket:4103` | Conexão lenta demais para acompanhar a sala (sala ou borda). A tela tenta voltar. Muitos: rede ou capacidade. | `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A conexão caiu. Estamos tentando de novo sozinhos." |
| `socket:4104` | A sala acabou (veja o motivo `sala:` no registro `room.ended`). | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A sala foi encerrada." |
| `socket:4105` | A sala falhou (kernel, diário ou retomada). Veja o motivo `sala:` no registro. | `packages/studio/src/official-extensions/multiplayer/simulator/panelCopy.ts`: "A sala online parou. Seu projeto foi preservado."; `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A sala parou de funcionar. Não foi nada que você fez." |
| `socket:4106` | Posse perdida (drenagem, retomada): não é fim. A tela pede admissão nova e volta na geração nova. | `packages/community-kids/src/components/kids/multiplayer/sala-de-jogo.tsx`: "A conexão caiu. Estamos tentando de novo sozinhos." |
| `socket:4429` | Mensagens demais por segundo, fechado pela borda. Muitos da mesma pessoa: possível abuso. | Core `RATE_LIMITED` |
| `socket:4503` | A borda não alcançou o serviço (fora do ar, sem rota, túnel recusado). Siga os cenários de indisponibilidade. | Core `SERVICE_UNAVAILABLE` |
<!-- indice-dos-motivos:fim -->

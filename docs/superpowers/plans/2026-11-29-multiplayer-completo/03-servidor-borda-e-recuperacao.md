# Multiplayer: implementação de salas, borda e recuperação

> **Revisão vigente:** aplicar a [adequação Família/Kids/Escola de 03/12/2026](11-adequacao-familia-kids-escola.md). Os critérios novos prevalecem sobre pressupostos anteriores; evidências históricas não qualificam automaticamente a composição remota nova.

> **Para execução por agentes:** aplicar `executing-plans`; testes de transporte usam sockets reais e pelo menos dois processos quando indicado.

**Objetivo:** manter partidas autoritativas com cotas atômicas, admissão privada e recuperação comprovada.

**Arquitetura:** serviço Multiplayer dedicado, gateway WSS explícito, Postgres como autoridade durável e Redis como presença/registro auxiliar.

**Tecnologias:** Bun, Elysia, Colyseus, Postgres, Redis, WASM e MessageChannel.

**Especificação:** [contratos](00-contratos-e-decisoes.md) e [plano principal](../2026-11-29-multiplayer-completo.md).

## Restrições globais

Três salas por autor e quatro pessoas por sala são invariantes de servidor e banco. Não usar contar/depois/inserir, endereço interno fornecido pelo cliente, retries invisíveis de escrita ou rota genérica de proxy. Tickets não pertencem a logs nem aos projetos.

## MP-17 · Reserva atômica de sala e vaga

**Estado em 24/12/2026 (resto do Passo 1, [recibo](../../../qa/multiplayer/PASSO1-RESTO-20261224.md)):** duas réplicas reais com o nó morto depois de cada etapa da reserva e os vinte concorrentes por duas bordas provados.

**Depende de:** MP-09 a MP-15. **Consome:** HostingPolicyService e PublicationBinding; **produz:** RoomService.create e `reserveSeat({roomId,actor,generation}):Promise<SeatGrant>`; `SeatGrant={playerSlot:number,reservationId:string,expiresAt:string}`.

**Arquivos:** criar `packages/multiplayer/src/application/rooms/{create-room,reserve-seat,close-room}.service.ts`, `domain/ports/{room,slot,idempotency}.port.ts`, rotas HTTPS e `tests/db/room-concurrency.test.ts`; modificar repositórios MP-09.

- [ ] Testar vinte criações concorrentes de pessoas distintas para o mesmo autor:

```ts
test('somente três salas ocupam slots de um autor', async () => {
  const results = await Promise.all(Array.from({ length: 20 }, (_, n) =>
    createAsAuthorizedHost(`host-${n}`, 'author-play', `request-${n}`)))
  expect(results.filter(r => r.status === 201)).toHaveLength(3)
  expect(await occupiedSlots('author-1')).toBe(3)
})
```

Helpers do teste usam o rig MP-09, hosts distintos e publicação com direito vigente; nenhuma contagem vem de mock.
- [ ] Rodar `test-env.ts -- bun test packages/multiplayer/tests/db/room-concurrency.test.ts`; implementar transação com lock de autor, host, slot e idempotência. Criar três slots por autor e adquirir via lock/constraint. Nova reserva usa a revisão ativa no recibo de autorização e rejeita pedido de revisão histórica arbitrária; retry idempotente conserva a sala/revisão já criada mesmo se houver r2. Timeout de chamada repete a mesma resposta pela chave idempotente, sem segunda sala.
- [ ] Integrar reserva Colyseus em saga com compensação: falha antes do processo dono libera reserva com geração conferida; falha depois da criação devolve sala já criada. Reservas e reconexões contam entre quatro lugares; testar cinco entradas concorrentes, host ausente, um host tentando duas salas e reenvio do mesmo POST.
- [ ] Repetir integração com duas réplicas e Postgres real; matar processo entre cada etapa de reserva. Exigir ausência de quinto jogador, quarto slot e vazamento de reserva após lease/compensação. Registrar MP-17 e comitar.

## MP-18 · Sala Colyseus ligada ao kernel autoritativo

**Estado em 24/12/2026 (resto do Passo 1, [recibo](../../../qa/multiplayer/PASSO1-RESTO-20261224.md)):** kernel travado mata o processo e a sala vizinha retoma num processo novo (mesma geração, conexões mantidas); cliente lento num socket real e cem ciclos sem sala no Colyseus provados.

**Depende de:** MP-05 a MP-08, MP-17. **Produz:** `AuthoritativeRoom` e `RoomRuntimeFactory.create(binding):Promise<RoomRuntime>`; `RoomRuntime` encapsula SimulationSession, relógio, comandos, snapshot e descarte.

**Arquivos:** criar `packages/multiplayer/src/infrastructure/colyseus/{server,authoritative-room,state,room-runtime-factory}.ts`, `infrastructure/simulation/{process-pool,kernel-process,ipc-protocol,watchdog}.ts`, `application/rooms/{handle-input,apply-command}.service.ts`, `tests/integration/authoritative-room.test.ts`, `src/composition-root.ts`, `src/index.ts`.

- [ ] Testar cliente tentando informar vitória/posição final:

```ts
test('o servidor decide a coleta e rejeita comando não autorizado', async () => {
  const game = await startNetworkFixture('collect-once')
  await game.player1.send('set-score', { value: 999 })
  await game.bothTryCollectSameEntity()
  expect(await game.confirmedTotalScore()).toBe(1)
})
```

Fixture abre duas conexões SDK reais e lê estado confirmado; score não é gerado pelo helper.
- [ ] Rodar o teste via guard; implementar sala com quatro vagas, tick fixo, validação de ação/dono/seq e kernel hashado da revisão. SDK não pode escolher regras, seed privada ou motor do servidor. Desabilitar endpoints públicos genéricos de matchmaking que contornem RoomService.
- [ ] Exigir minimumPlayers/prontidão antes de iniciar. Executar fases combinadas e novas admissões somente em safe-checkpoint declarado; reconexão conserva lugar e identidade. Não admitir observador como socket adicional: painéis de família/Admin usam API de supervisão sem estado privado completo.
- [ ] Publicar deltas por destinatário e ACKs deduplicados. Configurar 30 entradas/s, budgets de mensagem/entidades/CPU/egress e limpeza de timers/subscriptions. Rodar kernel em pool de subprocessos com afinidade, máximo oito salas/processo e uma chamada em voo por sala, supervisionada por deadline externo de 100 ms. IPC length-prefixed tem schema/seq/generation, buffers limitados e nenhuma credencial herdada. Não bloquear thread do Colyseus/gateway com WASM síncrono. Kernel travado causa kill e recuperação das salas afetadas com fence; retorno tardio não confirma ação. Código livre/renderizadores não são carregados no processo.
- [ ] Rodar coop, turnos privados e ação em duas salas simultâneas; testar cliente lento, payload grande e regras incompatíveis. Exigir descarte completo após cem ciclos de abrir/fechar. Registrar MP-18 e comitar.

## MP-19 · Convites, consentimentos, admissão e proteção de convivência

**Estado em 24/12/2026 (resto do Passo 1, [recibo](../../../qa/multiplayer/PASSO1-RESTO-20261224.md)):** prazos da sala vazia (120 s) e do lobby parado (300 s) provados.

**Depende de:** MP-14, MP-15, MP-17, MP-18. **Produz:** `InvitationService.issue/resolve/request/approve/revoke`, JoinDecision e ações de expulsão/denúncia.

**Arquivos:** criar `packages/multiplayer/src/application/invitations/{invitation,admission,moderation}.service.ts`, `domain/invitations/`, rotas e `tests/integration/private-admission.test.ts`.

- [ ] Testar convite encaminhado para adulto sem vínculo:

```ts
test('conhecer o convite não permite entrar em sala Kids', async () => {
  const invite = await issueKidsInvite()
  const result = await requestAdmission(unrelatedAdult, invite)
  expect(result.status).not.toBe('admitted')
  expect(await issuedSeatCount(unrelatedAdult.profileId)).toBe(0)
})
```

O teste usa identidades Auth e verifica banco de vagas/tickets, não somente mensagem de UI.
- [ ] Rodar integração; implementar convite de alta entropia guardado como hash, expiração/rotação, destinatário e espaço. Consulta inválida não enumera sala/autor. Aprovação do responsável/contato e do anfitrião é registrada com versão e escopo; ingresso só após verificações vigentes cumulativas.
- [ ] Implementar kick com bloqueio da identidade naquela sala, rotação do convite, mute de reações e denúncias limitadas. Reentrada não recupera vaga/token invalidado. Ao sair host, selecionar elegível por `(joinedAt,profileId)`, respeitar supervisão e lease único de host, transferir atomicamente sem mudar autor/cota. Sem elegível, bloquear admissão e fechar em sessenta segundos com aviso; sala vazia também respeita seu deadline. Não promover desconhecido nem conceder privilégio familiar ao novo host.
- [ ] Rodar abuso de códigos, request flooding, replay de aprovação, mistura de públicos e revogação institucional. Exigir que participante veja só alias e número/cor acessível, e que denúncia não compartilhe dados sensíveis com outro jogador. Registrar MP-19 e comitar.

## MP-20 · Upgrade WebSocket real no gateway

**Depende de:** MP-03, MP-17 a MP-19. **Produz:** `SocketTransport.upgrade(context,route):Promise<UpgradeResult>` e ingresso `/socket/:nodeBinding/:roomId`, separados de Forwarder HTTP.

**Arquivos:** criar `packages/api-gateway/src/domain/ws/socket-transport.port.ts`, `application/multiplayer/authorize-upgrade.ts`, `interfaces/ws/multiplayer.routes.ts`, `infrastructure/ws/multiplayer-tunnel.ts`, `tests/multiplayer-wss.test.ts`; modificar `domain/routing/route.ts`, `infrastructure/config/gateway-config.schema.ts`, composição e plugin HTTP para não capturar o upgrade.

- [ ] Testar passagem real pelo gateway e ticket usado duas vezes:

```ts
test('um segundo socket não reutiliza o ticket de upgrade', async () => {
  const admission = await admitThroughGateway()
  const first = await openGatewaySocket(admission)
  await expect(openGatewaySocket(admission)).rejects.toMatchObject({ code: 'TICKET_INVALID' })
  await first.close()
})
```

Helpers sobem gateway e processo dono em portas diferentes e usam API pública do SDK pinado. Não substituir por `fetch` ou simulação de handshake.
- [ ] Rodar o teste; implementar upgrade, origin allowlist, ticket curto/jti, binding de nó confiável, validação de geração e transporte bidirecional. Gateway verifica claims e assina prova interna; processo dono consome jti uma vez no banco, sem o gateway consumir o mesmo ticket antes. `urlBuilder` público adiciona ticket somente a WSS permitido; renovar ticket para nova tentativa. Erro público de autenticação é normalizado pelo SDK host, mesmo se o transporte já tiver feito upgrade. Nenhum cookie/header vindo do sandbox vira identidade de serviço.
- [ ] Configurar frame/body caps, ping/pong, idle timeout, backpressure 256 KiB, close codes sanitizados e cancelamento dos dois lados. Rate limit de admissão falha fechado se armazenamento de limitação estiver indisponível. Desligar retries HTTP nessa rota e não registrar query.
- [ ] Testar duas réplicas, Origin falso, SSRF por nodeBinding, ticket fora de sala, queda de upstream, proxy Railway e conexão mantida por trinta minutos. Rodar testes gateway existentes de auth, desktop, cancelamento e timeout. Registrar MP-20 e comitar.

## MP-21 · Host browser e ponte de capacidades

**Estado em 24/12/2026 (resto do Passo 1, [recibo](../../../qa/multiplayer/PASSO1-RESTO-20261224.md)):** suspensão e volta de aba no host; ponte online nos três navegadores (iframe hostil, seq antigo, mensagem grande, vinte voltas e rodadas sem socket nem timer sobrando, CSP do quadro online).

**Estado em 04/12/2026:** ponte limitada por execução e retransmissão pela casca canônica qualificadas nos três navegadores, com 36 casos e isolamento real do Firefox. Foram aceitos os lotes de [construção compartilhada das regras](../../../qa/multiplayer/MP-21-construtores-de-regra-20261204.md) e [consultas/eventos confirmados](../../../qa/multiplayer/MP-21-vista-autoral-confirmada-20261204.md). A [fachada autoral sobre a ponte real](../../../qa/multiplayer/MP-21-fachada-autoral-20261204.md) também foi construída e qualificada. A [preparação síncrona e a fonte própria do Worker](../../../qa/multiplayer/MP-21-preparacao-sincrona-20261204.md) foram qualificadas com a casca real nos três navegadores, sem ativar a prévia do produto. Isso não conclui a etapa: os vínculos autorais dos motores, o bootstrap efetivo da prévia, `createHostSession` e o transporte com admissão/reconexão reais continuam pendentes. Não há autorização temporária nem ativação de catálogo.

**Estado em 08/12/2026 (Etapa 6.4):** `createHostSession` com admissão e volta reais pela borda, a execução online com a mesma interface da sala local e a sala do laboratório da equipe a partir do projeto salvo na conta (cópia selada conferida e compilada no servidor; decisão de 08/12). Ver o [recibo da 6.4](../../../qa/multiplayer/ETAPA-6-4-host-online-20261208.md). Continuam abertos: suspensão e retorno de aba, o `e2e:security` com a ponte online, a publicação (MP-26/27) e os direitos de verdade.

**Depende de:** MP-07, MP-20. **Produz:** `createHostSession(config):Promise<HostSession>`; `HostSession={bridge:HostBridge,close():Promise<void>}`; HostBridge tem somente `sendInput`, `sendAction`, `subscribeState`, `leave`.

**Arquivos:** criar `packages/multiplayer-client/src/{host,transport,tickets}.ts`, `bridge/{protocol,host,sandbox}.ts`, `tests/bridge.test.ts`; modificar `packages/studio/src/components/preview/PreviewIframe.tsx`, `StudioProjectPlayer.tsx`, `preview/csp.ts`, `preview/permissionGuard.ts` e contexto de execução.

- [ ] Testar canal antigo após troca de projeto e mensagens de outro iframe:

```ts
test('reload invalida a capacidade de envio anterior', async () => {
  const page = await bridgeBrowserFixture()
  const old = await page.openExecution('project-a')
  await page.openExecution('project-b')
  expect(await old.trySendInput()).toEqual({ accepted: false })
  expect(await page.sentInputs('project-a')).toBe(0)
})
```

Fixture usa browser real e contagem no servidor de teste.
- [ ] Rodar suíte nova; implementar MessageChannel por execução com nonce/seq/schema, vínculo de janela emissora e handshake de origem, sem confiar em origem `null` isoladamente. Host possui ticket; sandbox recebe apenas número do jogador e capacidade limitada.
- [ ] Integrar SDK oficial, renovação/reconexão, suspensão/retorno de aba e dispose. CSP do iframe continua sem connect-src liberado para internet. O jogo não solicita URL, HTTP, token ou dispositivo. Limites da ponte são aplicados antes de alocar buffers grandes.
- [ ] Rodar `bun run --cwd packages/studio e2e:security` e teste de ponte com iframe hostil, seq antigo, mensagem grande e reload repetido. Exigir zero socket/timer abandonado. Registrar MP-21 e comitar.

## MP-22 · Ponte Python browser e módulo pedagógico

**Estado em 24/12/2026 (resto do Passo 1, [recibo](../../../qa/multiplayer/PASSO1-RESTO-20261224.md)):** executor antigo provado no servidor (Turtle online); segue com a dona a release Python.

**Depende de:** MP-21, MP-08. **Produz:** namespace `sz` fornecido no módulo principal, com API equivalente à autoral e eventos enfileirados no ciclo do interpretador. A MP-30 definiu esse nome e o compilador recusa imports e aliases; não criar um módulo importável paralelo.

**Arquivos:** `packages/studio/src/runtime/python/multiplayer/{authoring.py,backend.ts,protocol.ts,moduleSources.ts}`, controladores de referências nativas e provas de integração; modificar `runtime/python/{controller,frame,frameProtocol,frameMessages,protocol,interpreter}.ts` e `interpreter.py`. A admissão é uma capacidade transitória separada do snapshot persistido. `snapshot.ts`/`wireSnapshot.ts` conservam a recusa de dados de sala; não passam a armazenar porta, convite ou credencial.

**Estado em 05/12/2026:** [namespace e backend comum qualificados](../../../qa/multiplayer/MP-30-sdk-python-20261205.md); a instalação no interpretador, a admissão concreta, os vínculos nativos e a distribuição real continuam abertos. O [plano corrente do SDK](../2026-12-05-multiplayer-sdk-python.md) detalha a composição sem criar um runtime provisório.

- [ ] Testar chamada Python tentando usar sessão de outra execução:

```ts
test('mensagem de executor antigo não altera a nova partida', async () => {
  const run = await pythonBridgeFixture()
  await run.restartInterpreter()
  await run.replayOldAction()
  expect(await run.confirmedScore()).toBe(0)
})
```

Fixture executa Python real, reinicia frame e observa o estado no servidor.
- [ ] Rodar runner Studio; implementar mensagens tipadas e versão do protocolo em ambas as pontas, operação sem bloqueio da UI, cópia limitada de bytes e fila consumida no thread correto. Importar módulo não abre conexão sozinho e não dá `socket`/HTTP irrestrito ao Python.
- [ ] Separar retorno de ação confirmada e evento de apresentação, remover callbacks ao stop, preservar traceback com linha do autor sem token. Snapshots exportados guardam manifesto, nunca sessão/convite. Checar unidade/escala com kernel WASM do host JS, não segunda simulação Python no browser.
- [ ] Rodar teste com Turtle/Pgzero inicial, lint Python e `gen:python-text-sources` seguido de `check:python-text-sources`; teste de módulo indisponível quando complemento não instalado. Registrar MP-22 e comitar.

## MP-23 · Journal, checkpoint, retomada e fencing de processo

**Estado em 24/12/2026 (resto do Passo 1, [recibo](../../../qa/multiplayer/PASSO1-RESTO-20261224.md)):** vitória sem comando, prefixo de 5 s, `durability-lost` em 60 s, 10 s de falha com queda e a vez em tempo real na retomada; o checkpoint no R2 real fica para depois da MP-58.

**Depende de:** MP-18, MP-20. **Produz:** `recoverRoom(roomId,expectedGeneration):Promise<RecoveryResult>`; `RecoveryResult={status:'restored'|'closed',generation:number,cursor:number}`.

**Arquivos:** criar `packages/multiplayer/src/application/recovery/{checkpoint,recover-room,replay-journal}.service.ts`, `domain/ports/{checkpoint,checkpoint-blob-store}.port.ts`, `infrastructure/storage/r2-checkpoint-store.ts`, persistência, `tests/integration/process-recovery.test.ts`; modificar escrita de ACKs e efeitos da sala.

- [ ] Testar queda depois da persistência e antes do ACK:

```ts
test('uma jogada confirmável não duplica após perda do processo', async () => {
  const game = await durableTurnFixture()
  await game.submitAndKillBeforeAck({ operationId: 'op-17' })
  await game.recoverOnOtherNode()
  await game.resend({ operationId: 'op-17' })
  expect(await game.committedTurnCount()).toBe(1)
})
```

Fixture usa processos separados, journal SQL real e fault points controlados somente em composição de teste.
- [ ] Rodar integração; implementar checkpoint privado cifrado no R2 e metadados/cursor/checksum/hashes em Postgres. Objeto imutável é verificado antes de CAS SQL do ponteiro; só compactar journal após commit, limpar órfãos com atraso e preservar último checkpoint bom em falha de upload. Gravar comando confirmável e efeitos/dedupe antes do ACK; sorteio privado necessário ao replay faz parte do journal protegido. Movimento comum pode voltar até checkpoint de cinco segundos, conforme contrato.
- [ ] Persistir `room_input_batches` com o prefixo de inputs/relógio/RNG até cada efeito irreversível, na mesma transação do comando/efeito e cursor. Incluir pontuação automática por colisão/chegada; não publicar score confirmado antes desse commit. Testar jogador que se move após checkpoint, chega ao objetivo, recebe ACK e perde processo: replay precisa preservar exatamente sua vitória, mesmo sem comando explícito de coleta. Escritas são lotes, não uma transação por frame.
- [ ] Fazer flush regular do input journal a cada segundo e impor distância máxima de cinco segundos para o prefixo durável. Em falha de R2/DB, suspender ticks antes de superar essa janela e iniciar recuperação, sem suspender deadlines financeiros/turno. Testar upload falhando por dez segundos seguido de kill: rollback continua limitado, ou a sala já foi encerrada explicitamente, nunca perde movimento confirmado além do contrato.
- [ ] Implementar eleição por CAS com geração maior, impedir escrita/checkpoint/admissão pelo dono velho e reconstruir solver/RNG. Revalidar T, visibilidade, controles e revisão retida antes de reabrir. Tempo real de turno e direito não pausa; aplicar timeout pendente antes de entrada nova.
- [ ] Rodar perda de Redis, checkpoint truncado, versão incompatível, journal repetido, dois candidatos e processo zumbi. Exigir restauração em até sessenta segundos ou encerramento terminal com motivo; nenhuma sala duplicada e nenhum ACK durável perdido. Registrar MP-23 e comitar.

## MP-24 · Múltiplas réplicas, roteamento e drenagem de releases

**Depende de:** MP-20, MP-23. **Produz:** `NodeRegistry.resolve(binding):Promise<TrustedNodeRoute>`, `drainNode(nodeId):Promise<DrainReport>`; TrustedNodeRoute só existe dentro da infraestrutura.

**Estado em 10/12/2026 (Etapa 6.6):** registro assinado dos nós no Redis, roteamento da borda ao processo dono (banco e registro conferidos juntos), repasse das rotas do dono entre réplicas, drenagem com transferência pelo diário, geração nova descoberta pelo lugar e Railway com duas réplicas atrás do portão. Ver o [recibo da 6.6](../../../qa/multiplayer/ETAPA-6-6-replicas-20261210.md). O Colyseus continua com presença e driver locais (um matchmaker por processo): o roteamento é do registro próprio, não do `RedisPresence`/`RedisDriver` (decisão registrada no recibo). Falta a ativação no Railway.

**Arquivos:** criar `packages/multiplayer/src/infrastructure/presence/{redis,node-registry}.ts`, `application/operations/drain-node.service.ts`, `tests/integration/multi-node.test.ts`; modificar transporte gateway e configuração Colyseus RedisPresence/RedisDriver.

- [ ] Testar que uma sala reservada no nó B chega a B por outro gateway:

```ts
test('a conexão resolve o processo dono, não uma réplica aleatória', async () => {
  const room = await multiNodeFixture.createOn('node-b')
  const player = await multiNodeFixture.joinThrough('gateway-a', room)
  expect(await player.confirmedNodeGeneration()).toEqual(room.generation)
  expect(await multiNodeFixture.roomsWithId(room.roomId)).toBe(1)
})
```

Fixture usa dois nós e dois gateways reais; a resposta externa não expõe hostname interno.
- [ ] Rodar teste; implementar registro assinado/allowlist de nós internos, presença com TTL, binding opaco e reconexão após eleição. Não depender de sticky session por cookie para recuperar sala desconhecida em outra réplica.
- [ ] Drenar primeiro novas admissões/criações do nó, preservar salas saudáveis e artefatos antigos até finalizar ou transferir por checkpoint. Imagem da release suporta versões de salas retidas explicitamente; se não houver migração compatível, não converter estado em andamento. Health/readiness refletem banco/registro/versão prontos.
- [ ] Testar rollout N/N-1, nó reiniciando, Redis indisponível e desligamento forçado Railway. Exigir gateway sem rota fantasma após fence, capacidade livre reconstruída e nenhum vazamento de slot. Registrar MP-24 e comitar.

## MP-25 · Vencimento, revogação e encerramento distribuído

**Estado em 24/12/2026 (resto do Passo 1, [recibo](../../../qa/multiplayer/PASSO1-RESTO-20261224.md)):** publicação retirada fecha as salas (aviso novo do Hub, contrato no Core) e o aviso fecha o socket em menos de 15 s, com a medida `mp_notice_close_ms`.

**Depende de:** MP-13, MP-14, MP-18, MP-23, MP-24. **Produz:** `applyRightsEvent(event):Promise<void>`, `applyVisibilityEvent(event):Promise<void>` e scheduler de T/leases.

**Arquivos:** criar `packages/multiplayer/src/application/policy/{rights-events,visibility-events,deadline-scheduler}.service.ts`, rotas internas HMAC e `tests/integration/access-cutoff.test.ts`; modificar verificação de input/admissão/recuperação.

- [ ] Testar comando exatamente em T com relógio do servidor:

```ts
test('uma sala iniciada antes não estende o direito após T', async () => {
  const game = await cutoffFixture({ endsAt: '2027-01-01T12:00:00Z' })
  await game.setServerTime('2027-01-01T12:00:00Z')
  expect(await game.sendAction()).toMatchObject({ code: 'ACCESS_ENDED' })
  expect(await game.roomStatus()).toBe('closed')
})
```

Além do relógio controlado, executar caso real curto sem avanço artificial para validar timer do processo.
- [ ] Rodar suíte; agendar T, limitar tickets/leases e verificar deadline antes de cada comando, tick e reconexão. Receber evento com inbox/sourceVersion e rightsEpoch, sem permitir evento antigo reabrir sala encerrada. Revogação imprevista propaga em até quinze segundos; vencimento conhecido aplica em T.
- [ ] Integrar retirada de visibilidade, exclusão do autor, controle familiar, limite diário e perda de vínculo. Remover participante no caso individual; fechar todas as salas do autor quando sua publicação/hosting é revogado. Resultado não é confirmado depois do corte.
- [ ] Testar rede particionada, evento repetido, reinício na fronteira T, renovação anterior/posterior e relógio desalinhado detectado. Exigir fechamento verificável nos sockets e liberação segura dos slots, mantendo publicação/fontes. Registrar MP-25 e comitar.

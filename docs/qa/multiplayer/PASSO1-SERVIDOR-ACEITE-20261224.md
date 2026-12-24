# Passo 1 do Multiplayer: servidor online (MP-17 a MP-25), aceite de 24/12/2026

Levantamento item a item das caixas de
[`03-servidor-borda-e-recuperacao.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/03-servidor-borda-e-recuperacao.md),
com a [adequação Família/Kids/Escola](../../superpowers/plans/2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md)
e as decisões posteriores da dona. Cada prova foi conferida na árvore da origin/staging `0465a29083`
(o teste existe com esse nome hoje). Os testes do serviço rodam no job `ci-multiplayer`, passo
"Multiplayer (serviço de salas, banco e transporte reais)" (`scripts/multiplayer/test-foundation.ts`,
Postgres e Redis descartáveis, `MP_TEST_DATABASE_URL` definida: os `dbTest` rodam de verdade, nada
pula). Run de referência: `51603057324` (SHA `2bcb0cf308`, ancestral de `0465a29083` sem diferença
em `packages/multiplayer*`, `api-gateway` e `scripts/multiplayer`), `ci-multiplayer` verde com 526
aprovados, 0 falhas e 0 pulados. A borda (`api-gateway`) roda no `ci-pacotes` (run `51592194642`:
710 aprovados, 0 falhas no pacote). Os e2e da sala online rodam no job `multiplayer-online-browser`.

Classes: **a** provado; **b** feito, faltava a prova; **c** faltava implementar; **d** depende da
dona; **sd** superado por decisão.

Caminhos abreviados: `mp/` = `packages/multiplayer/tests/`, `gw/` = `packages/api-gateway/tests/`.

## MP-17 · Reserva atômica de sala e vaga

| Item | Prova | Situação |
| --- | --- | --- |
| Vinte criações concorrentes, só três salas do autor | `mp/db/room-concurrency.test.ts::vinte criações concorrentes de anfitriões distintos, por duas conexões, ocupam só três salas do autor` (20 `Promise.allSettled`, contagem no SQL) | a |
| Transação com locks de autor, anfitrião, slot e idempotência | `room.service.ts` (`withRoomTransaction`); `mp/db/room-interleavings.test.ts::10000 interleavings…` | a |
| Só a revisão ativa abre sala | `room-concurrency::só a revisão ativa abre sala, e sem fonte de publicação nenhuma sala abre` | a |
| Reenvio idempotente conserva a sala de r1 mesmo depois de r2 | `room-concurrency::o reenvio do mesmo pedido devolve a mesma sala…` cobre a mesma chave com outro pedido; faltava r1 → r2 → reenvio de r1 | b |
| Timeout repete a resposta pela chave | `room-concurrency` (duas chamadas simultâneas, mesma sala); `mp/unit/http-api.test.ts::a criação leva o sinal de quem pediu…` | a |
| Compensação: sem processo dono a reserva vence e devolve slot e vaga | `room-concurrency::sala reservada sem processo dono vence…`, `::a varredura fecha as salas abandonadas…`; `mp/db/room-owner.test.ts` | a |
| Reservas e reconexões contam entre os quatro lugares | `room-concurrency::quem volta conserva o lugar; a reserva vencida libera o lugar…` | a |
| Cinco entradas concorrentes | `room-concurrency::cinco entradas concorrentes ocupam os quatro lugares; o quinto recebe a recusa de lotação` | a |
| Anfitrião ausente; um anfitrião tentando duas salas; reenvio do mesmo POST | `room-concurrency::um anfitrião não abre duas salas, nem de autores diferentes`; `mp/db/invitations.test.ts::a vez de anfitrião passa…`; retry desligado na borda (`gw/multiplayer-wss.test.ts::rotas HTTP… sem nova tentativa…`) | a |
| Duas réplicas com Postgres real, processo morto entre cada etapa da reserva | Parcial: `mp/integration/multi-node.test.ts::desligamento forçado…` (SIGKILL com a sala já aberta); `room-interleavings` (10 000 cenários, abandono em qualquer etapa, invariantes no banco) | b |

## MP-18 · Sala Colyseus ligada ao kernel autoritativo

| Item | Prova | Situação |
| --- | --- | --- |
| O cliente não informa vitória; o servidor decide a coleta | `mp/integration/authoritative-room.test.ts::quatro jogadores, quinto recusado; o servidor decide a coleta e recusa o que o cliente inventa` (SDK real) | a |
| Quatro vagas, tick fixo, ação/dono/seq validados, kernel pelo hash | `authoritative-room::kernel diferente do qualificado e regras que não batem com o hash não abrem a sala`; `mp/unit/room-authority.test.ts::comando fora das regras, de outra vaga ou de época velha…` | a |
| SDK não escolhe regras, semente ou motor; matchmaking público desligado | `mp/unit/room-protocol-budget.test.ts::controle e ação no formato aceitam; vaga, época, semente ou regra do cliente não`; `/matchmake/joinOrCreate` recusado no teste da coleta | a |
| Mínimo de jogadores antes de começar | `room-authority::quatro vagas no máximo, mínimo de jogadores antes de começar` | a |
| Prontidão de todos antes de começar | código em `authoritative-room.ts` (`ADMISSION_PENDING`); nenhum teste começava com alguém não pronto | b |
| Fases e admissões só em checkpoint seguro; reconexão conserva lugar | `mp/integration/room-authority-review.test.ts::…entrada durante o começo entra pela janela segura`; `authoritative-room::reconexão dentro do prazo conserva lugar e época…` | a |
| Sem socket de observador; supervisão por API | quinto recusado (`PLAYER_LIMIT`); `mp/db/guardian-rooms.test.ts` | a |
| Deltas por destinatário, ACK deduplicado | `authoritative-room::três salas ao mesmo tempo, cooperação, turnos com cartas ocultas e ação 3D: o privado nunca vai a outro`; `room-authority::reenvio da mesma ação não duplica…` | a |
| 30 entradas/s e orçamentos de mensagem/CPU/saída | `room-protocol-budget.test.ts` (rajada e 30/s, 5 ações/s, 256 KiB/s de saída); `authoritative-room::mensagem acima do teto derruba só aquela conexão` | a |
| Pool de subprocessos, oito salas por processo, uma chamada em voo | `mp/integration/kernel-pool.test.ts::oito salas por processo; a nona abre outro processo, com afinidade`, `::uma chamada em voo por sala…` | a |
| Prazo externo de 100 ms | `kernel-pool::trabalho acima de 100 ms repetido…`, `::processo travado é morto…`, com a régua do [LIMITE-DO-PASSO](LIMITE-DO-PASSO-20261210.md) | sd (decisão 1) |
| IPC com tamanho na frente, sem credencial herdada | `kernel-pool::frame fora do formato…`, `::o processo nasce sem as variáveis do serviço`, `::resposta fora do pedido em voo derruba o processo` | a |
| Kernel travado: kill e **recuperação das salas afetadas** com cerca | o kill existe (`kernel-pool::processo travado é morto: a sala travada acaba por orçamento, a vizinha perde o processo`); a vizinha fecha com `kernel-failed` em vez de ser retomada | c |
| Coop, turnos privados e ação em salas simultâneas; payload grande; regras incompatíveis | `authoritative-room::três salas ao mesmo tempo…`, `::mensagem acima do teto…`, `::kernel diferente…` | a |
| Cliente lento num socket real | só a unidade (`room-protocol-budget::cliente lento…`) | b |
| Descarte completo depois de cem ciclos | `authoritative-room::cem ciclos de abrir, jogar e fechar sem sobrar sala, processo, lugar ou slot` (banco, pool e processos; não conferia as salas do Colyseus) | b |

## MP-19 · Convites, consentimentos, admissão e convivência

| Item | Prova | Situação |
| --- | --- | --- |
| Conhecer o convite não dá lugar; adulto sem vínculo não entra | `mp/db/invitations.test.ts::conhecer o convite não dá lugar…`; `mp/db/invitations-other-family.test.ts` (`other_family_adult`) | a |
| Convite de alta entropia em hash, expiração e rotação; sem enumeração | `invitations::só quem hospeda gera o convite, e gerar outro revoga…`, `::código inválido, desconhecido, vencido ou de sala fechada responde igual`, `::pedir com código inválido responde igual à consulta` | a |
| Aprovação do responsável e de quem hospeda, com versão e escopo | `invitations-other-family.test.ts` (9 testes); restrição `admission_approval_proof` | a |
| Expulsar com bloqueio e convite novo; reentrada não recupera a vaga | `invitations::expulsar: só quem hospeda tira, a pessoa sai, fica bloqueada nesta sala e o convite gira` | a |
| Silenciar reações | interruptor em `community-kids/.../sala-de-jogo.tsx`, sem teste | b |
| Denúncias limitadas, sem dados a outro jogador | `invitations::denunciar: só quem esteve na sala…`, `::denunciar: dez por dia…` | a |
| Troca de anfitrião por `(joinedAt, profileId)`, sem promover desconhecido | `invitations::a vez de anfitrião passa a quem está há mais tempo…`, `::…quem entrou como outra família nunca recebe a vez…`, `::5.4: o convidado gratuito nunca recebe a vez…`; desempate por `profileId` sem teste próprio | a / b |
| Sem elegível: admissão bloqueada e fechamento em 60 s | `invitations::sem anfitrião (5.5)…`; `process-recovery::5.5…` | a |
| Sala vazia e lobby parado respeitam o prazo | código (`emptyRoomMs` 120 s, `lobbyIdleMs` 300 s), sem teste | b |
| Força bruta de código | orçamento `invitation.code` (30 em 10 min por conta), sem teste | b |
| Inundação de pedidos, replay de aprovação, mistura de públicos, revogação institucional | `invitations::no máximo oito pedidos esperando por sala`; `mp/db/school-rooms.test.ts::aluno de OUTRA turma…`, `::desligar o combinado encerra…` | a |
| Participante vê só apelido e número (a família vê os nomes da família, adequação 11) | `mp/db/invitations-cancel-roster.test.ts::os lugares: a família vê nomes, quem é de fora vê apelidos, e sem lugar nada` | a |

## MP-20 · Upgrade WebSocket real na borda

| Item | Prova | Situação |
| --- | --- | --- |
| Segundo socket não reutiliza o bilhete (borda e dono reais) | `mp/integration/gateway-wss.test.ts::…um segundo socket não reutiliza o ticket de upgrade` | a |
| Upgrade, origens, bilhete curto/jti, binding confiável, geração, túnel | `gw/multiplayer-wss.test.ts`; `mp/unit/upgrade-ticket.test.ts`; `mp/db/upgrade-ticket-use.test.ts` | a |
| Tetos de quadro, códigos sanitizados, cancelamento dos dois lados | `gw/multiplayer-wss::quadro acima do teto…`, `::códigos de fechamento sanitizados…`, `::cancelamento dos dois lados…` | a |
| Ping/pong e prazo ocioso | só configuração (`sendPings`, `idleTimeout` 60 s) | b |
| Backpressure de 256 KiB | código (`multiplayer-tunnel.ts`, fechamento 4103), sem teste | b |
| Limitador fora do ar falha fechado; sem retry; query fora dos logs | `gw/multiplayer-wss::limitador fora do ar ou pendurado recusa com 503…`, `::rotas HTTP… sem nova tentativa…` | a |
| Duas réplicas, Origin falso, SSRF por nodeBinding, bilhete de outra sala, queda do dono | `mp/integration/gateway-wss::duas réplicas da borda…`, `::origem falsa não abre socket…`; `gw/multiplayer-wss::nodeBinding nunca vira endereço…`, `::bilhete… de outra sala ou de outro nó…`, `::processo dono fora do ar…` | a |
| Testes antigos da borda (auth, cancelamento, timeout) | suíte inteira do `api-gateway` no `ci-pacotes`; a parte "desktop" do Multiplayer saiu com a MP-16 | a |
| Proxy do Railway e conexão de 30 minutos | sem prova; exige a staging com conta | d |

## MP-21 · Host do navegador e ponte de capacidades

| Item | Prova | Situação |
| --- | --- | --- |
| Recarregar invalida a capacidade antiga | local: `studio/e2e/multiplayer-bridge.spec.ts::cem trocas encerram as capacidades antigas…`; online só em unidade (`editorHost/labOnline.test.ts::trocar de projeto ou de fontes revoga…`) | b (online) |
| MessageChannel por execução, nonce/seq/schema, origem `null` não basta; bilhete fica no host | `multiplayer-bridge.spec.ts::mesma origem null e nonce conhecido de um iframe irmão não bastam` e vizinhos; `multiplayer-client/tests/bridge-protocol.test.ts` | a |
| SDK oficial, renovação, reconexão, dispose | `multiplayer-client/tests/host.test.ts::a queda pede admissão NOVA…`, `::posse perdida… volta com admissão nova…`; e2e `multiplayer-editor-online.spec.ts` (borda cai 15 s e as duas voltam) | a |
| Suspensão e retorno de aba | nada tratava `visibilitychange`/`pageshow` no host | c |
| CSP sem `connect-src`; limites da ponte antes de alocar | `studio/src/preview/__tests__/csp.test.ts`; `bridge-protocol.test.ts::pedidos recusam… vetores acima do limite`; `bridge-endpoint.test.ts` | a |
| `e2e:security` | `preview-security.spec.ts` nos `studio-e2e-*` | a |
| Ponte online com iframe hostil, seq antigo, mensagem grande, reload repetido; zero socket/timer abandonado | só na ponte local e em unidade | b |

## MP-22 · Ponte Python no navegador

| Item | Prova | Situação |
| --- | --- | --- |
| Executor antigo não altera a nova partida | cliente: `studio/src/runtime/python/multiplayer/backend.test.ts::native operations… never accept a stale generation`; caso online com placar no servidor ausente | b |
| Mensagens tipadas e versionadas; fila limitada; importar não abre conexão; `sz` não importável | `nativeProtocol.test.ts`, `protocol.test.ts`, `backend.test.ts::a bounded event queue…`, `compiler/namespace-ownership.test.ts` | a |
| Confirmação separada da apresentação; callbacks removidos; traceback sem token; snapshot sem sessão | `backend.test.ts`, `module.test.ts::interpreter owner preserves lifetime, callbacks and author traces…`, `export/multiplayerWeb.test.ts` | a |
| Turtle e Pygame Zero online | `studio/e2e-runtime/python-turtle-online.spec.ts`, `python-pgzero-online.spec.ts` (job `multiplayer-online-browser`) | a |
| Lint Python dos módulos do Multiplayer | nenhum passo | b |
| `check:python-text-sources` | `ci-pacotes` | a |
| Módulo indisponível sem o complemento (execução) | instalação recusada (`python/extensions/multiplayer/extension.test.ts`); faltava a execução de `sz` sem o complemento | b |
| Publicar a release Python do produto com o Multiplayer | preparada em `scripts/release/objectives-python-releases.json` (`2026-12-24-multiplayer-raylib-1`); o estado ativo da staging vai até `2026-12-23-multiplayer-pygame-1` | d |

## MP-23 · Diário, checkpoint, retomada e cerca

| Item | Prova | Situação |
| --- | --- | --- |
| op-17 não duplica depois da queda antes do ACK | `mp/integration/process-recovery.test.ts::queda depois da persistência e antes do ACK: outro processo retoma no prazo, a jogada não some nem duplica` | a |
| Checkpoint cifrado no armazenamento privado, conferido antes do registro, último bom preservado | `mp/unit/room-journal.test.ts::objeto truncado, de outra chave…`, `::falha do armazenamento: nada é registrado…`; `mp/db/room-recovery.test.ts::6.5: a retenção compacta…`; o `R2CheckpointStore` (put/get/delete) só tinha teste da listagem | a / b |
| `room_input_batches` e vitória por chegada sem comando, preservada na retomada | implementado (`room-runtime.store.ts`); o teste usa coleta explícita | b |
| Prefixo durável de 5 s, parada dos ticks, `durability-lost`; falha de 10 s seguida de queda | código em `authoritative-room.ts` (`DURABLE_LAG_LIMIT_MS`), sem teste | b |
| Eleição por CAS, cerca do dono velho | `room-recovery::processo zumbi…`, `::dois candidatos ao mesmo tempo: um só vence…` | a |
| Revalidar T, visibilidade e revisão antes de reabrir; vez em tempo real não pausa | a retomada não conferia `access_end` antes de abrir | c |
| Redis fora, checkpoint truncado, versão incompatível, diário repetido, zumbi, 60 s | `multi-node::Redis indisponível…`; `process-recovery::checkpoint truncado…`; `room-journal::…versão incompatível…`; `room-recovery::diário repetido ou com buraco…`; prazo de 60 s medido no teste da op-17 | a |

## MP-24 · Várias réplicas, roteamento e drenagem

| Item | Prova | Situação |
| --- | --- | --- |
| Dois nós e duas bordas reais; a conexão resolve o dono | `mp/integration/multi-node.test.ts::a conexão resolve o processo dono, não uma réplica aleatória` (processos do SO) | a |
| Registro assinado, presença com prazo, binding opaco, sem sticky | `mp/unit/node-registry.test.ts::anúncio adulterado, de outra chave, vencido…` | a |
| Drenagem: admissões primeiro, versões retidas sem conversão, readiness | `node-registry::para as admissões antes de mexer nas salas…`, `::rollout N/N-1…`, `::sem anúncio aceito no prazo, o nó não está pronto…` | a |
| `RedisPresence`/`RedisDriver` | registro próprio assinado (decisão da 6.6) | sd (decisão 2) |
| Rollout N/N-1, nó reiniciando, Redis fora, desligamento forçado, sem slot vazado | `multi-node::Redis indisponível…`, `::drenagem e nó reiniciando…`, `::desligamento forçado: outro nó retoma, a borda não guarda rota velha e o slot não vaza` | a |
| Ativação no Railway | feita em 11/12 (recibo [6.6](ETAPA-6-6-replicas-20261210.md), `.railway/staging-services/multiplayer.json` com duas réplicas); falta o redeploy com sala aberta e a queda forçada na staging, com conta | d |

## MP-25 · Vencimento, revogação e encerramento

| Item | Prova | Situação |
| --- | --- | --- |
| Comando exatamente em T recusado e sala fechada | a sala conferia T só a cada 1 s no `#housekeeping`; comando entre T e T+1 s ainda passava | c |
| Caso real curto sem avanço artificial | nenhum | b |
| T agendado; conferência antes de comando, tick e reconexão; evento velho não reabre | reconexão: `mp/db/room-rights.test.ts::depois do prazo sem renovação, ninguém novo entra…`; ordem e repetição: `mp/model/rights-intervals.test.ts`; sala fechada é terminal (gatilho). O modelo de eventos virou "aviso → reconferência" | a / sd (decisão 4) |
| Revogação imprevista em até 15 s | aviso imediato: `mp/unit/rights-watch.test.ts::5.5c: o aviso imediato reconfere na hora…`; `mp/integration/revocation-contract.test.ts`; sem prova de ponta a ponta até o socket | b |
| Retirada de visibilidade fecha as salas da publicação | nada no serviço | c |
| Exclusão do autor | `mp/integration/privacy-purge.test.ts::excluir conta impede nova sala…` | a |
| Controle familiar, limite diário, perda de vínculo | `members/tests/unit/multiplayer-hosting.test.ts::a criança só hospeda com a chave "hospedar" ligada e antes do limite do dia`; `mp/unit/members-hosting-policy.test.ts`; `invitations-other-family::o vínculo de confiança…desfeito…o lugar sai` | a |
| Rede particionada; evento repetido; renovação antes/depois | `rights-watch::a reconferência sem resposta não fecha a sala…`; `mp/integration/room-lease.test.ts::banco da posse pendurado…`; `rights-watch::renovação move o fim…` | a |
| Reinício na fronteira de T | a retomada não conferia T (ver MP-23) | c |
| Relógio desalinhado detectado | nada | c |
| Fechamento verificável nos sockets e slots devolvidos, publicação mantida | nenhum teste de `access-ended` com sala viva | b |

## Decisões tomadas pela recomendação

1. **Prazo do passo (MP-18).** Vale a régua do [LIMITE-DO-PASSO](LIMITE-DO-PASSO-20261210.md) (100 ms medidos, queda com 3 estouros em 20, teto de 1 s, parede de 2 s) no lugar do "prazo externo de 100 ms" literal: um passo isolado acima de 100 ms não derruba a sala de quatro crianças.
2. **Presença do Colyseus (MP-24).** Fica o registro próprio assinado no Redis com repasse ao nó dono (6.6), sem `RedisPresence`/`RedisDriver`: o Colyseus é global por processo e o roteamento pelo banco + registro já prova "um dono por sala" em processos reais.
3. **"Vinte anfitriões para o mesmo autor" (MP-17).** Com "só o autor abre sala com o próprio jogo", isso não acontece no produto. O teste continua pela regra da equipe, que ainda permite, porque prova a trava do banco (três salas por autor), que vale também na troca de anfitrião.
4. **Eventos versionados (MP-25).** O serviço não consome uma fila de eventos com `sourceVersion`: o Members (fonte da verdade) avisa e a sala reconfere (5.5c). Evento velho não reabre nada porque o aviso só manda reconferir e a sala fechada é terminal no banco.
5. **Arquivos do plano.** As portas `domain/ports/{room,slot,idempotency}`, `application/policy/*` e `invitations/{admission,moderation}` não existem como arquivos: a regra mora em `room.service.ts`, `invitation.service.ts`, `rights-watch.ts` e `room-rights.service.ts` (registrado na 6.1). Prova-se o comportamento.
6. **"Outra pessoa hospeda e o autor ausente".** Superado por "só o autor abre a sala": outra pessoa só herda a vez de anfitriã numa sala já aberta (provado na MP-19).

## Situação ao fechar o levantamento

Os itens b e c são tratados nesta rodada, dos mais baratos para os mais caros. O resultado de cada
um entra na seção seguinte, com o teste e a run.

## O que esta rodada fechou

Branch `feat/multiplayer-matriz-passos1-3-20261224` (worktree `D:/sz-mp-mp58-20261224`). Testes
rodados aqui um arquivo por vez (sandbox desligado) e no CI completo (ver o fim do recibo).

| MP | Item | O que foi feito | Prova |
| --- | --- | --- | --- |
| MP-17 | Reenvio de r1 depois da r2 | teste | `mp/db/room-concurrency.test.ts::MP-17: o reenvio do pedido de r1 depois de publicada a r2 devolve a mesma sala, na r1` |
| MP-18 | Prontidão | teste | `mp/integration/authoritative-room.test.ts::MP-18: prontidão; o anfitrião não começa enquanto alguém na sala não disse que está pronto` |
| MP-19 | Força bruta de código | teste | `mp/unit/privacy-http.test.ts::MP-19: força bruta de código de convite…` (10/10 aqui) |
| MP-19 | Desempate por `profileId` | teste | `mp/db/invitations.test.ts::MP-19: no empate de chegada, a vez de anfitrião vai ao menor profileId` |
| MP-19 | Silenciar reações | teste | `community-kids/tests/game-room-reactions.test.tsx` (1/1 aqui) |
| MP-20 | Fila de envio de 256 KiB | teste com cliente TCP que não lê | `gw/multiplayer-wss.test.ts::cliente que não lê: a fila de envio passa de 256 KiB e a borda fecha os dois lados` |
| MP-20 | Ping e prazo ocioso | teste com cliente mudo | `gw/multiplayer-wss.test.ts::cliente mudo (sem pong nem bytes)…` (32/32 no arquivo aqui) |
| MP-22 | `sz` sem o complemento | teste no CPython 3.14.2 | `studio/src/runtime/python/multiplayer/__tests__/interpreter_owner_test.py::test_program_using_sz_without_the_complement_fails_clearly_and_opens_nothing` (20/20 aqui) |
| MP-22 | Lint Python | passo novo no job `studio-python-extensions`: Ruff 0.14.0 (`F`, `E9`) nos módulos do Multiplayer | `.github/workflows/ci.yml`, "Lint dos módulos Python do Multiplayer" |
| MP-23 | Revalidar antes de reabrir | **implementado**: a retomada fecha com `access-ended` se T passou e reconfere a regra do autor (revogação perdida com o processo) antes de ler o diário; grava o prazo novo | `src/application/recovery/recover-room.service.ts`; `mp/unit/recover-room-rights.test.ts` (4/4 aqui) |
| MP-25 | Comando exatamente em T | **implementado**: cada mensagem e cada passo conferem a vigia da sala e do lugar (antes, só a limpeza de 1 s) | `src/infrastructure/colyseus/authoritative-room.ts` (`#pastAccessEnd`); `mp/integration/access-cutoff.test.ts::comando exatamente em T…` |
| MP-25 | Caso real curto; sockets fechados, slot e vaga devolvidos | teste sem relógio de mentira | `mp/integration/access-cutoff.test.ts::caso real curto, sem relógio de mentira…` |
| MP-25 | Reinício na fronteira de T | coberto pela retomada acima | `mp/unit/recover-room-rights.test.ts::passou de T durante a queda…` |
| MP-25 | Relógio desalinhado | **implementado**: a cada 30 s o nó compara o relógio com o `clock_timestamp()` do banco; acima de 2 s registra `clock.skew_detected` e não fica pronto | `src/application/operations/clock-skew.ts`; `mp/unit/clock-skew.test.ts` (2/2 aqui) |

Para os testes da sala, o harness (`tests/helpers/rooms-app.ts`) e a composição aceitam a regra e o
relógio de parede dos direitos (`policy`, `wallClock`; só testes).

## O que falta (passo 1)

| MP | Item | Classe | Estimativa |
| --- | --- | --- | --- |
| MP-17 | Duas réplicas reais com o processo morto depois de cada etapa da reserva (criar, lugar, bilhete, consumo, abrir); os 20 concorrentes em duas réplicas | b | 8–10 h |
| MP-18 | Retomar as salas vizinhas quando o processo do kernel morre (hoje fecham com `kernel-failed`) | c | 8–12 h |
| MP-18 | Cliente lento num socket real da sala; descarte de cem ciclos conferindo as salas do Colyseus e os recursos ativos | b | 4–6 h |
| MP-19 | Prazos da sala vazia (120 s) e do lobby parado (300 s): exige relógio monotônico injetável na sala | b | 3 h |
| MP-20 | Proxy do Railway e conexão de 30 minutos na staging | d | conta de teste |
| MP-21 | Suspensão e retorno de aba no host (`visibilitychange`/`pageshow`) | c | 6 h |
| MP-21 | Ponte online no navegador: projeto trocado, iframe hostil, seq antigo, mensagem grande, recarregar 20 vezes, zero socket/timer sobrando, CSP do quadro online | b | 6 h |
| MP-22 | Executor antigo não muda o placar no servidor (Turtle online) | b | 4 h |
| MP-22 | Publicar a release Python com o Multiplayer | d | release |
| MP-23 | `R2CheckpointStore` real (VersityGW) na retomada | b | 3 h |
| MP-23 | Vitória por chegada sem comando preservada na retomada | b | 3 h |
| MP-23 | Prefixo durável de 5 s, `durability-lost` em 60 s, falha de 10 s seguida de queda | b | 4 h |
| MP-23 | A vez de turno em tempo real não pausa durante a retomada | c | 4–6 h |
| MP-24 | Redeploy com sala aberta e queda forçada na staging | d | conta de teste |
| MP-25 | Retirada de visibilidade e moderação fecham as salas da publicação (aviso novo no contrato do Core) | c | 6 h |
| MP-25 | Aviso de revogação até o socket fechado em 15 s, de ponta a ponta, com métrica | b | 3 h |

## CI completo (código dos três passos)

Ref `qa/multiplayer-matriz-20261224-d`, SHA `8f08db069b` (a branch com a origin/staging `d52d05f8ec`
juntada), run `51625082543`. Verdes: `ci-multiplayer` (o serviço de salas com Postgres e Redis reais,
com os testes novos de `access-cutoff`, prontidão, reenvio com r2, desempate e retomada),
`ci-banco` (Members e Auth no banco, com o teste de cobertura do pacote ajustado), `typecheck-0` e
`typecheck-3` (Multiplayer, Members, borda), `studio-python-extensions` (com o passo novo do lint
Python), `ci-sandbox`, `multiplayer-kernel`, os três `multiplayer-pacote-local-*`,
`studio-e2e-chromium-2/4`, `studio-e2e-firefox-*`, `studio-e2e-webkit-*` e os demais.

Falhas aceitas (o mesmo job falha na staging `100446c740`, run `51626673155`, que contém a
`d52d05f8ec` juntada aqui; nenhum arquivo dessas frentes foi mexido nesta branch):

| Job | Causa | Prova na staging |
| --- | --- | --- |
| `typecheck-1` | `@sistemazero/molda`: `exact` em `ByRoleOptions` nos testes da oficina | mesmo erro na run `51626673155` |
| `typecheck-2` | `@sistemazero/community-kids`: `faisca/demonstracoes/explorador.ts` (`maior`, `config.shapes` possivelmente indefinidos) | mesmo job vermelho na run `51626673155` |
| `multiplayer-online-browser` | o passo "Compilar o app Kids…" não compila pelo mesmo erro de tipos do Kids; o ensaio não chegou a rodar | mesmo job vermelho na run `51626673155` |
| `ci-pacotes` | `member-shell`: `studio-project-opening` e a correção de Computação | mesmas falhas na run `51626673155` |
| `ci-estudio` | `StudioProjectPlayer` ("Preparando o jogo"), dívida de parâmetros, runtime injetado e payload do Jogo 2D | mesmas sete falhas na run `51626673155` |
| `ci-demais` | "Testes dos cursos e guardas de vocabulário" (matemática e explorador) | mesmas falhas na run `51626673155` (e na `51603057324`) |
| `studio-e2e-chromium-1` | `pinta-terrain-scenes.flow.ts` ("Começar: criar o bosque pronto…") | mesma falha na run `51626673155` |
| `community-kids-e2e` | "Autorizações da criança na Minha família" / "Plataforma Kids por faixa" | job vermelho na run `51626673155` |
| `community-kids-scenes` | cancelado pelo prazo do job | cancelado igual na run `51626673155` |

O ensaio online no navegador (`multiplayer-online-browser`) com as mudanças desta branch fica para
quando a staging voltar a compilar o Kids: o corte em T só muda a sala quando o fim do direito
chega, e os ensaios abrem salas da equipe (sem prazo) e da família com o fim longo.

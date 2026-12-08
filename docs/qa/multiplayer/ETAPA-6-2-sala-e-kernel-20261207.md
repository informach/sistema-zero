# Etapa 6.2: sala Colyseus ligada ao kernel autoritativo (MP-18), 07/12/2026

Lote da nova ordem do plano (servidor online primeiro). Branch `feat/multiplayer-etapa6-servidor-20261207`, base `cb537dd03e` (6.1 integrada na staging local). Sem integrar e sem push na staging.

## O que funciona

**A sala.** Uma sala do Colyseus por reserva da 6.1 (`src/infrastructure/colyseus/`), com transporte Bun WebSockets nas versões do `compatibility.lock.json`. A autoridade (`src/application/rooms/room-authority.ts`) roda o kernel WASM qualificado.

**Como o cliente entra.**
- `POST /v1/rooms/:id/connect`, com a identidade da borda, troca a reserva de lugar pela reserva de socket do Colyseus. Só quem recebeu a reserva pode trocar.
- No socket, a sala consome a reserva no banco: uso único, prazo conferido, `reserved` → `connected`.
- A vaga vem do banco, nunca do cliente.

**O processo dono.**
- Abre a sala (`reserved` → `lobby`, mesma geração e mesmo processo).
- Renova `lease_until` a cada 3 s.
- Para de confirmar quando perde a posse: outra geração, outro dono ou sala fechada. Com o banco fora do ar, só confirma até o prazo da última renovação.
- A sala cercada não fecha nem altera a linha no banco.

**Kernel e regras.**
- O kernel vem pelo hash: só o qualificado e versionado no repositório (`committed-kernel.ts`, conferido no boot).
- Uma reserva com outro `kernelHash` recusa a sala (`PROTOCOL_MISMATCH`) e a fecha no banco (`kernel-mismatch`).
- As regras vêm só da fonte confiável (`RoomArtifactSource`), com o hash canônico conferido contra o gravado na reserva. Divergência: `RULES_INVALID`, `rules-mismatch`.
- Até a 6.4, a fonte de produção recusa tudo (`OWNERSHIP_UNRESOLVED`).

**Tick e relógio.**
- 30 Hz, sem recuperar ticks perdidos. Um tick que encontra a autoridade ocupada (recomeço do anfitrião) só pula.
- Prazos do kernel iguais aos da sala local (`watchdog.ts`, conferido contra `studio/.../roomDeadlines.ts`):
  - trabalho medido acima de 100 ms acaba a sala;
  - arranque com o prazo da preparação (20 s);
  - relógio de parede só para a chamada que nunca volta (2 s no passo).

**Processos do kernel** (`src/infrastructure/simulation/`).
- Até oito salas por processo, afinidade e uma chamada em voo por sala. A thread do Colyseus nunca roda WASM.
- Quadros com tamanho na frente, esquema, sequência, sala e geração; resposta fora do pedido em voo derruba o processo.
- Limites: 512 KiB por pedido, 4 MiB por resposta.
- Nenhuma variável do serviço no processo filho (`kernelProcessEnvironment()`). Código de aluno e renderizador nunca entram nele.
- Processo travado é morto: a sala travada acaba por orçamento e as vizinhas perdem o processo. Resposta tardia não existe.

**Comandos.**
- Comando com geração, dono e vaga conferidos.
- Comando de quem saiu é recusado. Como na sala local, a vaga vale até a saída ser aceita no kernel.
- Ação fora das regras: `RULES_INVALID`. Mensagem fora do protocolo: `PROTOCOL_MISMATCH`.
- Reenvio do mesmo `operationId` não duplica.

**Projeção e envio.**
- Projeção por destinatário (`createRecipientSnapshot`): o estado privado de uma vaga nunca vai a outra.
- O frame autoritativo bruto fica no processo do kernel.
- Envio no ritmo dos deltas (15 Hz). Efeito ou resultado próprio sai na hora.

**Pausa, recomeço e fim.**
- Pausa e recomeço pelo anfitrião.
- Pausada, a sala só não anda: o movimento guarda o último pedido e a ação espera na fila limitada (`maxPendingCommandsPerRoom`), sem derrubar ninguém. A mesma regra fixada na 4.1.
- O recomeço volta ao lobby com quem estava.

**Começo e entrada no meio.**
- Começar exige o mínimo de jogadores e todos prontos.
- Quem entra no meio espera a janela segura do kernel (`ADMISSION_PENDING`).
- Não existe socket de observador.

**Queda e volta.**
- Queda sem consentimento guarda lugar e época pelo prazo de reconexão.
- A volta passa de novo pela reserva da borda, que conserva lugar e época.
- Uma varredura tira do kernel quem não volta, ou quem pediu o lugar e nunca conectou.

**Orçamentos.**
- 30 controles por segundo (rajada de 10).
- 5 ações ou comandos por segundo (rajada de 5).
- 4 KiB por mensagem (acima disso, o transporte derruba só aquela conexão).
- Saída da sala: 256 KiB/s (rajada de 512 KiB).
- Cliente com a fila de envio acima de 256 KiB não recebe estado novo; lento por mais de 5 s, sai.

**Fim limpo.**
- Fim pedido por quem hospeda, sala vazia por 2 min, lobby parado por 5 min ou falha do kernel: o tick para, a rodada sai do kernel, todos saem, slot e vaga de anfitrião voltam.
- O desligamento do serviço fecha cada sala no banco.

**Matchmaking.** O matchmaking público do Colyseus fica sem nenhum método e sem CORS aberto. A sala só nasce pelo `RoomGateway`, com o runtime montado e um segredo de criação de uso único.

**Protocolo.** O protocolo da sala mora em `@sistemazero/multiplayer-client/room-protocol`, o mesmo para o servidor e o anfitrião do navegador (MP-21). Nenhum campo de vaga, época, semente, regra ou kernel vem do cliente.

## Paridade com a sala local

`tests/integration/local-room-parity.test.ts`: a mesma sequência de controles, ações, saída e volta de jogador na sala local do Estúdio (`createLocalRoom`, rede ideal) e na autoridade do servidor (pelo processo real do kernel), por 150 ticks em três cenários:

- cooperação 2D;
- turnos com cartas ocultas;
- ação competitiva 3D com rebobinar.

Nos três, o frame entregue ao kernel e o estado público e privado de cada vaga são iguais tick a tick. A comparação é feita no teste, sem o serviço importar o Estúdio.

Uma diferença que existia foi achada pelo teste e alinhada: a sala do servidor recusava o controle de quem tinha pedido para sair antes de a saída valer no kernel. A sala local aceita até o tick da saída; agora as duas fazem igual.

## Defeito achado no CI e corrigido pela causa

Fechar a sala no meio de um tick recusava o descarte da rodada como chamada em voo. O pool liberava a vaga, mas a sessão continuava no processo do kernel. Depois de oito sobras, o processo lotava e a partida seguinte não abria.

O teste dos cem ciclos achou na rodada 47950904422, perto do ciclo 90. Nas rodadas anteriores tinha passado, porque a colisão depende do momento do fechamento.

O teste novo do pool (`descartar com um passo em voo…`) reproduz de forma determinística: reprovou com `CAPACITY_REACHED` antes da correção (commit da correção: `43d8931a57`). Agora o descarte espera o passo em voo e só então tira a sessão.

## Provas

**Locais** (um arquivo por processo, Bun 1.3.11, sem banco):

| Arquivo | Resultado |
| --- | --- |
| `tests/unit/room-authority.test.ts` | 8 de 8 |
| `tests/integration/kernel-pool.test.ts` | 10 de 10 |
| `tests/integration/local-room-parity.test.ts` | 4 de 4 |
| `tests/unit/room-protocol-budget.test.ts` | 7 de 7 |
| `tests/unit/http-api.test.ts` | 10 de 10 |

**Com banco, Redis, Colyseus e kernel reais** (workflow só de QA, commit fora da branch):

- `tests/integration/authoritative-room.test.ts`:
  - quatro jogadores, quinto recusado;
  - o servidor decide a coleta;
  - recusas do que o cliente inventa;
  - reconexão dentro do prazo e saída de quem não volta;
  - pausa e retomada;
  - recomeço com a partida rodando;
  - posse tomada por outra geração;
  - reserva de uso único e só de quem recebeu;
  - kernel e regras divergentes;
  - fonte de produção recusando;
  - três salas simultâneas (cooperação, turnos com cartas ocultas, ação 3D);
  - mensagem acima do teto;
  - cem ciclos sem sobrar sala, processo, lugar ou slot.
- Rodadas:
  - `47948897013`: sala verde, tipos vermelhos;
  - `47949532350`: sala verde, tipos vermelhos;
  - `47950164313`: verde;
  - `47950904422`: cem ciclos vermelho, o defeito acima;
  - `47951656795`: verde, 78 de 78, tipos verdes.

**CI completo no código exato** `43d8931a57`: resultado na seção seguinte.

## CI completo

**Run `47952115639`** (ref `qa/multiplayer-etapa6-2-g`, `43d8931a57`): terminou como cancelada, sem prova do serviço de salas.
- O job `studio-e2e-firefox` estourou o limite de 20 min no passo com WebGL. É o problema que o lote 4.1 corrige com o job próprio `studio-e2e-firefox-webgl`, ainda fora desta base.
- O job `ci` falhou nos testes do `community-kids`, de outra frente, já na base. Essa falha pulou os passos seguintes, inclusive o do Multiplayer.

**Run `47957754146`** (ref `qa/multiplayer-etapa6-2-h`): o mesmo código mais um commit só de QA. Nele, o passo "Testes dos pacotes web e serviços" tem `continue-on-error`, para as falhas de outras frentes não pularem os passos do Multiplayer.
- **Verde:**
  - os quatro grupos de tipos;
  - os cinco jobs de e2e do Estúdio (Firefox inclusive);
  - Molda Cenários, Kids, kernel Multiplayer, Python, armazenamento, Arquipélago e desktop;
  - "Multiplayer (kernel, regras, cliente e paridade)";
  - **"Multiplayer (serviço de salas, banco e transporte reais)": 95 de 95, sem pular nenhum.**
- **Vermelho, fora deste lote** (o lote só mexe em `packages/multiplayer` e `packages/multiplayer-client`):
  - "Testes DB members (Postgres real)": Ajuda do Pinta, Pinta causal, adoção do Pinta, reconciliação do gravador, oportunidades de missão e leitor do Estúdio;
  - no passo dos pacotes (sem bloquear): `community-kids` e um teste de moderação do Hub no Admin.

## O que ficou aberto

- **Publicação resolvida de verdade:** 6.4. Até lá, a fonte de regras de produção recusa tudo e nenhuma sala abre fora dos testes.
- **Borda e WSS:** 6.3.
- **Journal e checkpoint duráveis:** 6.5. Hoje um processo do kernel morto acaba as salas dele, sem recuperação.
- **Várias réplicas e Redis em produção:** 6.6. Até lá, a sala roda no processo que criou a reserva (presença e driver locais do Colyseus).
- **Direitos de verdade:** a regra continua `ConstructionTeamPolicy`, só a equipe.
- **Cliente lento:** provado só no orçamento (teste unitário com a fila simulada). O socket do Bun não deixa forçar uma fila cheia num teste com o SDK.
- **Prazos do kernel, decisão para ela:** o plano escrito pede um "deadline externo de 100 ms" na sala online. Segui a decisão de 06/12 para a sala local: 100 ms de trabalho medido e o relógio de parede só para a chamada travada (2 s). O recibo do relógio dizia que "os 100 ms do servidor online não mudam"; o limite de 100 ms continua, contado como trabalho. Se ela quiser 100 ms de parede no servidor, é uma linha em `watchdog.ts`. O teste de paridade passa a acusar a diferença com a sala local.
- **Ordem dos testes:** os testes negativos do núcleo (pool e autoridade) foram escritos junto com o código, não antes. A correção do descarte em voo foi feita com o teste antes.

## O que a 6.3 (borda e WSS) reaproveita

- `POST /v1/rooms/:id/connect`, que já troca a reserva da borda pela reserva de socket. A borda só precisa repassar o upgrade do WebSocket ao serviço (`/:processId/:roomId?sessionId=…`) e a rota HTTP com a identidade.
- Todas as rotas do serviço já moram no mesmo servidor e na mesma porta do Colyseus.
- Os códigos de fechamento da sala (`ROOM_CLOSE_CODES`) e as recusas tipadas, para a borda e o cliente.

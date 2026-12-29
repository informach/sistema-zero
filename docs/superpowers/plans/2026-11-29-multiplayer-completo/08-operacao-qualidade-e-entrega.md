# Multiplayer: implementação da operação, qualidade e entrega

> **Revisão vigente:** aplicar a [adequação Família/Kids/Escola de 03/12/2026](11-adequacao-familia-kids-escola.md). Os critérios novos prevalecem sobre pressupostos anteriores; evidências históricas não qualificam automaticamente a composição remota nova.

> **Para execução por agentes:** aplicar `executing-plans`; somente evidência fresca do SHA qualificado permite marcar aceite. Nenhuma execução de teste deve usar dados reais de produção.

**Objetivo:** entregar a versão completa com capacidade conhecida, proteção de dados, CI obrigatório, migração e rollback exercitados.

**Arquitetura:** operação observa serviços, kernel e clientes por versão; controller canônico coordena releases; rollout começa com leitores compatíveis e só depois ativa escritores/políticas.

**Tecnologias:** Railway, Cloudflare, GitHub Actions, Postgres, Redis, Playwright, testes nativos e telemetria existente.

**Especificação:** [contratos](00-contratos-e-decisoes.md), [matriz final](09-matriz-de-cobertura.md) e [plano principal](../2026-11-29-multiplayer-completo.md).

## Restrições globais

Aplicam-se todas as restrições do plano principal. Não publicar fora do controller para contornar CI, não declarar capacidade com base em uma sala e não deixar registros QA nas métricas da dona. IDs de Railway vêm do provisionamento real verificado, nunca de UUID ilustrativo copiado para configuração.

## MP-54 · Métricas, custo e admissão por capacidade global

**Depende de:** MP-18, MP-24, MP-48. **Produz:** painel operacional, estimador medido e `CapacityPolicy.admit(node,load):CapacityDecision` com recusa explícita.

**Arquivos:** criar `packages/multiplayer/src/infrastructure/observability/{metrics,tracing,cost}.ts`, `application/operations/capacity-policy.ts`, testes; integrar telemetria gateway e Admin; criar `scripts/multiplayer/cost-report.ts`, `docs/operacao/multiplayer/capacidade-e-custos.md`.

- [ ] Criar teste de saturação sem expulsar salas saudáveis:

```ts
test('capacidade esgotada impede nova sala e conserva a existente', async () => {
  const f = await capacityFixture({ certifiedRooms: 3 })
  await f.fillCapacity()
  expect(await f.tryCreateAnother()).toMatchObject({ code: 'CAPACITY_REACHED' })
  expect(await f.healthyRooms()).toBe(3)
})
```

- [ ] Rodar teste; instrumentar histogramas de tick/ACK/criação/reconexão, contadores de negativas/causas e gauges de salas/jogadores/filas/memória. Não usar roomId/profileId como labels. Traces só amostrados, com IDs pseudônimos e redaction de token/query/PII.
- [ ] Medir hora-sala, CPU-s, GB-s, saída, Postgres/Redis, checkpoints, logs e artefatos separadamente. Report usar tarifa e câmbio informados no arquivo da análise com data/fonte, sem consultar financeiro por frame. Mostrar cenários de simultaneidade e custo de pico, não promessa de três salas reservadas por perfil.
- [ ] Definir capacidade ativa como no máximo 70% da maior carga sustentável certificada no MP-58, respeitando CPU/memória/egress e slots. Alertas de 70/85/95% de consumo de capacidade/orçamento têm destinatário operacional e ação: investigar, limitar novas salas e ampliar capacidade aprovada. Não encerrar salas por simples alerta de orçamento.
- [ ] Rodar medição sob carga, conferir custo contra métricas do provedor e ausência de cardinalidade crescente. Registrar MP-54 e comitar.

## MP-55 · Segurança, retenção, exclusão e proteção contra abuso

**Depende de:** MP-15, MP-16, MP-19, MP-23, MP-25. **Produz:** threat model, regras de retenção e fluxo de exclusão distribuída com fence.

**Arquivos:** criar `packages/multiplayer/src/application/privacy/{purge,retention}.service.ts`, `tests/integration/privacy-purge.test.ts`, `docs/operacao/multiplayer/{ameacas,privacidade-retencao}.md`; integrar `packages/members/src/application/admin/purge-user-data/purge-user-data.service.ts`, repositório de purge e `learning-owner-lock.ts`, eventos Auth/dispositivos e Hub.

- [x] Criar teste de exclusão concorrente com criação:

```ts
test('excluir conta impede nova sala e revoga dispositivos/convites', async () => {
  const f = await purgeRaceFixture()
  await Promise.allSettled([f.createRoom(), f.purgeAccount()])
  expect(await f.liveRooms()).toBe(0)
  expect(await f.validInvites()).toBe(0)
  expect(await f.validDeviceSessions()).toBe(0)
})
```

- [x] Rodar integração; usar lock/fence de conta antes de perfis, outbox de purge, revogação antes da remoção de identidade e segunda varredura após TTL. Tombstone impede ressurreição por evento atrasado/restauração de backup. Não apagar outras pessoas da família por confusão account/profile. [Recibo](../../../qa/multiplayer/MP-55-SEGURANCA-20261224.md).
- [x] Fixar defaults operacionais para revisão de privacidade: checkpoint de sala encerrada por até 24 h; journal e diagnóstico técnico por 7 dias; convite inválido removido em 24 h; registros minimizados de moderação/auditoria por 90 dias; agregado sem identificação por 13 meses. Denúncia sob investigação pode ter retenção justificada e auditada. Fontes/publicações seguem política própria; não são apagadas por hibernação. Backups devem ter janela documentada e reaplicar tombstones antes de restaurar tráfego. [Prazos e roteiro de backup](../../../operacao/multiplayer/privacidade-retencao.md).
- [x] Revisar riscos de adulto/child, IDOR, convite por força bruta, token em log, WS flood, zip/buffer bomb, schema enorme, JS/Python malicioso e supply chain. Fazer fuzz de frames/parser/ABI, rate limits por conta/IP/sala e redaction automatizada. Nenhuma contagem de QA mistura-se a métricas reais. [Ameaças](../../../operacao/multiplayer/ameacas.md).
- [ ] Rodar purge/abuso e revisão de privacidade vigente antes da abertura; registrar base e finalidade dos dados, responsáveis e prazos aprovados. Não afirmar conformidade jurídica só pelos testes. Registrar MP-55 e comitar. Base, finalidade, responsáveis e prazos registrados em 24/12/2026; a nova rodada no ambiente da abertura pertence à MP-62.

## MP-56 · Provas integradas de direitos, corridas e contratos

**Depende de:** MP-13, MP-17, MP-23, MP-25 a MP-28. **Produz:** suíte de integração SQL/serviços e modelos de estados.

**Arquivos:** criar `packages/multiplayer/tests/model/{room-state,rights-intervals,event-order}.test.ts`, `tests/integration/financial-lifecycle.test.ts`, `scripts/multiplayer/test-integration.ts`; integrar testes Payments/Members/Auth/Hub em runner protegido.

- [ ] Criar teste de propriedade com permutações reais de evento:

```ts
test('qualquer ordem/replay converge para a maior versão efetiva', async () => {
  for (const deliveryOrder of lifecyclePermutations) {
    const f = await freshLifecycleFixture()
    await f.deliver(deliveryOrder)
    expect(await f.snapshot()).toEqual(expectedEffectiveSnapshot)
    await f.dispose()
  }
})
```

`lifecyclePermutations` contém eventos V2 concretos de compra, renewal-stopped, renovação, revogação e restore, com duplicações; o oráculo é modelo puro independente da implementação de persistência.
- [ ] Rodar teste protegido; cobrir transação interrompida, outbox reentregue, renovação futura, compra empilhada, gap, fonte escolar explícita no aceite escolar futuro, licenças simultâneas e parent-only. Reproduzir seeds no relatório de falha. Não deduplicar todo evento de uma assinatura pelo aggregateId sozinho.
- [ ] Executar ao menos dez mil interleavings gerados para slot/vaga/fence/close/recovery e comparar invariantes após cada fase. Validar calendário, revogação imediata e restauração sem prazo adicional; referências de revisão/fontes não desaparecem.
- [ ] Rodar suites relevantes antigas dos quatro serviços e nova suite de contrato HTTP/HMAC. Exigir zero falha não explicada, nenhuma conexão a banco real e fixtures limpas. Registrar MP-56 e comitar.

## MP-57 · E2E real entre dispositivos, públicos e exportações

**Depende de:** MP-34 a MP-53. **Produz:** relatório completo por alvo, dispositivos e redes.

**Arquivos:** criar `packages/community-kids/e2e/multiplayer/`, `packages/familia/e2e/multiplayer/`, `scripts/multiplayer/test-browser-matrix.ts`, `docs/qa/multiplayer/dispositivos.md`; configurar projetos Playwright e E2E de native SDK.

- [ ] Criar teste que conecta contextos diferentes, não quatro abas com identidade compartilhada:

```ts
test('quatro identidades jogam e a quinta recebe sala cheia', async ({ browser }) => {
  const f = await isolatedPlayersFixture(browser, { players: 5 })
  await f.joinFirstFour()
  expect(await f.fifth.tryJoin()).toMatchObject({ code: 'PLAYER_LIMIT' })
  await f.playUntilAuthoritativeResult()
  expect(await f.resultHashes()).toHaveLength(1)
})
```

`resultHashes()` retorna o conjunto único dos quatro clientes, não o número de participantes.
- [ ] Rodar E2E; automatizar Chromium/Firefox/WebKit pinados pelo lock Playwright, headless e amostra headed, com host/guest/parent/school/adult. Cobrir 10×3 browser, cinco motores Pro×3, 10×3 web-export e 5×3×5 alvos nativos. Não contar dois projetos sob o mesmo token como duas pessoas.
- [ ] Executar amostra física em Windows, macOS, Android com 4 GB de RAM ou menos, iPhone/iPad representativos do piso suportado e redes Wi-Fi/móvel distintas. Registrar modelo, SO/browser exatos, FPS, memória, RTT/jitter, carregamento e resultado. Piso de suporte publicado precisa corresponder aos dispositivos realmente aprovados; caso falhe, corrigir consumo/controles ou registrar incompatibilidade visível antes de entrar, sem anunciar suporte inexistente.
- [ ] Testar teclado/toque/leitor de tela, suspensão/retorno, screen resize, rede bloqueada, convite expirado, pai retirando permissão e prazo diário. Revisão acompanhada da experiência infantil usa consentimento e dados minimizados.
- [ ] Rodar regressão de publicação/exportação/cursos e verificar limpeza das identidades/publicações QA. Guardar artefatos sem segredo, matriz e evidência MP-57; comitar.

## MP-58 · Carga, soak, caos e orçamento de recuperação

**Depende de:** MP-23, MP-24, MP-54, MP-56. **Produz:** limite sustentável por configuração e capacidade certificada para a release.

**Arquivos:** criar `packages/multiplayer/load/{clients,scenarios,chaos,report}.ts`, `scripts/multiplayer/test-load.ts`, `docs/qa/multiplayer/carga.md`.

- [x] Criar teste de runner que detecta degradação em vez de omitir jogador lento:

```ts
test('o relatório falha se o percentil excede o orçamento', () => {
  expect(evaluateLoadReport(overBudgetFixture()).passed).toBe(false)
  expect(evaluateLoadReport(withinBudgetFixture()).passed).toBe(true)
})
```

`evaluateLoadReport` calcula percentis de amostras brutas e inclui erros/timeouts no denominador. Feito em `packages/multiplayer/load/report.ts`, teste no `ci-multiplayer`.
- [x] Executar rampas 10/30/100 salas, quatro pessoas por sala, mix e cenários separados de coop 2D, turnos privados e ação 3D no limite de entidades. Usar dois ou mais processos, Postgres/Redis reais e gateway externo. Subir além de cem só se houver margem; reduzir carga certificada quando um orçamento falhar. Rodado no workflow `multiplayer-carga.yml` (rampas 4/8/10/20/30/100, os três cenários e o mix, dois nós, Postgres e Redis reais, bordas de verdade); a subida parou antes de 100 em todos os cenários porque o laço de eventos estourou no runner. [Recibo](../../../qa/multiplayer/MP-58-CARGA-20261224.md).
- [ ] Gate: p95 CPU/tick por sala ≤2 ms 2D e ≤5 ms 3D; p99 lag de event loop ≤20 ms; p95 admissão ≤2 s sem incluir aprovação humana; sem crescimento de memória após warmup em soak de oito horas; nenhum direito/cota violado. Certificar pelo menos trinta salas simultâneas com margem operacional de 30% no ambiente contratado para abertura, ou redimensionar e repetir antes da abertura. Limite final segue o menor gargalo, não só CPU média. Medido: CPU por tick dentro do orçamento no Xeon e no EPYC 9V45, fora no EPYC 7763 (2D 3 ms, 3D no teto de corpos 7,5 ms); admissão dentro; o laço de eventos é o gargalo de capacidade; soak de 5 h 30 (não 8 h, teto do job) mostrou a memória crescendo, corrigido (deduplicação limitada) e conferido em 1 h; 30 salas NÃO certificadas no runner (o mix sustenta 4 salas na máquina mais lenta e 8 a 10 nas mais rápidas; o 3D no teto de corpos passa do orçamento de CPU no EPYC 7763) e a certificação no ambiente da abertura continua pendente. [Recibo](../../../qa/multiplayer/MP-58-CARGA-20261224.md).
- [ ] Injetar kill -9, Redis perdido/recriado, R2 lento/upload incompleto, DB lento, rede dividida, ticket replay, processo zumbi, kernel travado, rollback N/N-1 e relógio desalinhado. Exigir recuperação ≤60 s ou encerramento claro, zero comando confirmado perdido, rollback especulativo ≤5 s e nenhum slot duplo. Medir tráfego e aplicar teto agregado de 256 KiB/s por sala, rajada 512 KiB, com recusa de publicação que projete excedê-lo e tratamento explícito de excesso durante execução. Todas as falhas injetadas passaram (volta ≤ 31 s, 0 ação confirmada perdida, nenhuma sala em dois nós, rollback especulativo ≤ 2 s, rollback N/N-1 com o código da staging); o teto de saída na execução segura; falta a recusa na publicação. [Recibo](../../../qa/multiplayer/MP-58-CARGA-20261224.md).
- [x] Repetir maior cenário sustentável e gerar JSON bruto, histogramas, custos e recomendação de capacidade. Resultado tem SHA de imagem/kernel/sdk/infra, duração e provedor. Registrar MP-58 e comitar. JSON bruto (com SHA, kernel, máquina, provedor e duração), histogramas e resumo nos artefatos das runs; custos e recomendação no recibo. A carga roda da fonte (sem imagem nem SDK publicado): o SHA do código cobre os dois. [Recibo](../../../qa/multiplayer/MP-58-CARGA-20261224.md).

## MP-59 · Provisionamento e configuração Railway/Cloudflare

**Depende de:** MP-20, MP-24, MP-27, MP-54. **Produz:** infraestrutura declarada, schema fail-fast e inventário de configuração por ambiente.

**Arquivos:** criar `.railway/services/multiplayer.json`, `packages/multiplayer/Dockerfile`, schema `src/infrastructure/config/env.ts`; modificar `.railway/{railway,variables}.ts`, `scripts/ci/railway-config.mjs`, configuração Gateway e Worker; criar `docs/operacao/multiplayer/infraestrutura.md` e testes de config.

- [ ] Criar teste de boot sem chave de ticket ou URL segura:

```ts
test('configuração incompleta não inicia serviço que aceitaria clientes', () => {
  expect(() => parseMultiplayerEnv({ ...validTestEnv, MP_TICKET_PRIVATE_KEY: '' })).toThrow()
  expect(() => parseMultiplayerEnv({ ...validTestEnv, MP_PUBLIC_WSS_ORIGIN: 'ws://public.example' })).toThrow()
})
```

- [ ] Rodar teste; provisionar serviço com ao menos duas réplicas na homologação, Postgres próprio/schema isolado e Redis protegido. Imagens sem ferramentas/credenciais de build desnecessárias; usuário não privilegiado quando suportado, health/readiness, shutdown e limites explícitos. Assets/WASM em storage autorizado por revisão, separando bucket público de capa e artefato executável.
- [ ] Cadastrar configuração por schema e secret store: `MP_DATABASE_URL`, `MP_REDIS_URL`, `MP_PUBLIC_WSS_ORIGIN`, `MP_ALLOWED_WEB_ORIGINS`, `MP_TICKET_PRIVATE_KEY`, `MP_TICKET_PUBLIC_KEYS`, `MP_INTERNAL_HMAC_KEY`, `MP_MEMBERS_BASE_URL`, `MP_RUNTIME_BASE_URL`, `MP_MAX_ACTIVE_ROOMS`, `MP_SIMULATION_PROCESS_COUNT`, `MP_NODE_ID`, `MP_RELEASE_SHA`, `MP_ARTIFACT_MANIFEST_URL`, `MP_ARTIFACT_VERIFY_KEY`, `MP_CHECKPOINT_R2_ENDPOINT`, `MP_CHECKPOINT_R2_BUCKET`, `MP_CHECKPOINT_R2_ACCESS_KEY_ID`, `MP_CHECKPOINT_R2_SECRET_ACCESS_KEY` e `MP_CHECKPOINT_ENCRYPTION_KEYS`. Derivar MP_NODE_ID por instância em boot. Capacidade e número de processos vêm do MP-58; chaves geradas criptograficamente com rotação kid e janela de validação limitada. Bucket de checkpoint privado tem credencial limitada, lifecycle e chave de cifra por versão, sem permissão para artefatos públicos.
- [ ] Configurar consumidores HMAC em allowlist, URLs internas fixas egress, segredo S2S do runtime, release manifest e origins para staging/produção separados. Nenhuma chave privada no client/bundle/arquivo de projeto; não reutilizar ticket key em ambiente distinto. Registrar IDs reais do provider no inventário depois do provisionamento, sem valores de segredo.
- [ ] Rodar `railway-config.test.ts`, dry-run do controller e smoke WSS através do domínio público, incluindo drenagem e verificação de SHA dentro do container. Registrar MP-59 e comitar.

## MP-60 · CI obrigatório e controller canônico

**Depende de:** MP-01, MP-53, MP-56 a MP-59. **Produz:** provas obrigatórias por SHA/attempt e release manifest cobrindo código, schema, kernel e SDKs.

**Arquivos:** modificar `.github/workflows/{ci,deploy-production}.yml`, `scripts/ci/{test-service-packages,production-release,kids-journey-rollout}.mjs`, `scripts/release/kids-journey-targets.mjs`; criar testes de qualificação e jobs multiplayer, sem renomear contratos de provas antigas para fazê-las passar.

- [ ] Criar teste do controller rejeitando a ausência de prova de kernel:

```ts
test('release com UI verde e paridade ausente não qualifica', () => {
  expect(qualifyProductionRelease(releaseFixture({ missingProof: 'multiplayer-kernel-parity' })))
    .toMatchObject({ allowed: false })
})
```

- [ ] Rodar testes do controller; adicionar provas `multiplayer-contracts`, `multiplayer-sql-rights`, `multiplayer-wss-recovery`, `multiplayer-kernel-parity`, `multiplayer-browser-matrix`, `multiplayer-native-matrix` e `multiplayer-artifact-integrity`. Contrato de carga identifica configuração e artefatos certificados; mudança de kernel/limites/infra invalida certificação antiga.
- [ ] Exigir mesma árvore/SHA e tentativa qualificada, com dependências do build e migrations. Não considerar job skipped como prova. Locks e gerados precisam limpos; scanners de segredo/SBOM são gates de artefato. Revisar a lista fechada de serviços-alvo para incluir Multiplayer e dependentes reais.
- [ ] Desabilitar deploy automático paralelo por gatilhos nativos nos serviços geridos pelo controller. Cloudflare runtime tem etapa coordenada com leitores antes dos novos manifestos, não publicação desconectada. Releases desktop usam proveniência/assinatura dos runners nativos.
- [ ] Rodar testes `railway-config`, `production-release`, `kids-journey-production` e simular falha de cada prova/serviço. Registrar MP-60 e comitar.

## MP-61 · Ensaio integral da migração e comunicação do legado

**Estado (27/12/2026):** ensaio integral feito no Postgres real do CI; runbook, plano com hash e critérios go/no-go em [`migracao.md`](../../../operacao/multiplayer/migracao.md); [recibo do ensaio](../../../qa/multiplayer/ensaio-legado.md). A migração real (a virada em produção) pertence à MP-62, parada.

**Decisões da dona (23/12 e 27/12/2026):** o legado são os jogos INDIVIDUAIS já publicados no Mural (hospedagem T + 12 meses); o Multiplayer nunca foi para produção e não há legado multiplayer. Não há pagantes reais (só a dona e a família dela, em teste; as crianças são testadoras convidadas): sem transição comercial, sem aviso e sem proposta; a regra entra direto. A comunicação ao responsável fica preparada em documento e nunca é enviada; só seria usada se houvesse clientes antes da abertura. Nada de ninguém é apagado. Como a regra não grava nada, a "migração" é a virada `observed` → `enforced`, e o plano protege a decisão (o retrato aprovado), não dados.

**Depende de:** MP-28, MP-55, MP-59, MP-60. **Produz:** runbook ensaiado, plano hashado e critérios go/no-go da migração real.

**Arquivos:** criar `scripts/multiplayer/rehearse-migration.ts`, `docs/qa/multiplayer/ensaio-legado.md`, `docs/operacao/multiplayer/migracao.md`; integrar verificadores MP-10/28. (Feito: o inventário da MP-10 não está na staging; o verificador integrado é a prévia da MP-28, cujas leituras foram extraídas para `packages/members/scripts/hosting-rule-sources.ts`.)

- [x] Criar teste da validação de plano alterado (`packages/members/tests/unit/hosting-rule-migration.test.ts`; reprovou sem o módulo e sem a comparação das impressões):

```ts
test('hash diferente exige novo plano, não aplica lote antigo', async () => {
  const f = await migrationPlanFixture()
  await f.changeOwnershipAfterPlan()
  expect(await f.apply()).toMatchObject({ applied: false, code: 'PLAN_STALE' })
})
```

- [x] Rodar teste e ensaiar cópia anonimizada/representativa com snapshots de antes/depois. Classificar fontes comerciais conhecidas, órfãos e ambíguos. Medir locks, duração, lag de outbox e necessidade de pausar somente escritas afetadas, não o Mural inteiro.
- [x] Preparar comunicação ao responsável, termos/política versionados e datas absolutas sem enviá-los por ferramenta durante este planejamento. (Preparada em `migracao.md`, nunca enviada; sem clientes, não há decisão comercial a registrar e a regra entra direto.) Ativação da transição legada só com decisão comercial registrada; novas publicações seguem política já informada no fluxo. Não comunicar perda imediata para compra antiga ainda vigente.
- [x] Executar abort/restart/rollback do lote, verificar igualdade de fontes/capas/URLs e compras, além de segunda passagem idempotente. Guardar recibos redigidos e plano sem credencial, limpar QA e registrar MP-61; comitar.

## MP-62 · Rollout completo e rollback ensaiado

**Depende de:** MP-57 a MP-61. **Produz:** implantação reversível de todos os componentes e abertura da matriz completa.

**Arquivos:** criar `docs/operacao/multiplayer/{release,rollback}.md`, `scripts/multiplayer/verify-deployment.ts`, testes do manifesto e rollback; consumir controller MP-60.

- [ ] Criar teste de verificador que recusa container com SHA divergente:

```ts
test('SUCCESS do provider não prova que o código esperado está rodando', () => {
  expect(verifyDeploymentManifest(expectedRelease, runningOldContainer))
    .toMatchObject({ verified: false })
})
```

- [ ] Rodar teste; executar a sequência em staging: migrations aditivas/readers Core/Auth/Members/Catalog/Payments, runtime que entende manifesto/revisão, gateway WSS e Multiplayer, hosts/apps/Admin e SDKs, depois writers/eventos/políticas. Validar consumidores antigos antes de emitir V2. Remover código antigo só numa release posterior após leitura comprovada e backlog drenado.
- [ ] Repetir pelo controller em produção quando houver autorização de execução da implantação, com configuração conferida e certificado de capacidade. Abrir grupos controlados para observar serviço, concluir verificação e abrir todos os motores homologados. Isso é rollout da entrega completa, sem transformar um grupo inicial no escopo final.
- [ ] Ensaiar rollback: parar novas salas/admissões, manter administração/saída, drenar ou recuperar salas em versão compatível, voltar hosts sem apagar fontes/migrations aditivas. Não rodar binário incapaz de ler manifesto já emitido; manter reader compatível em vez de rollback inseguro. Não reabrir direito financeiro expirado como solução operacional.
- [ ] Executar links antigos, quatro pessoas, quinto bloqueado, r1 retida com r2 ativa, pacote local do "Baixar fonte", T e hibernação individual. Verificar SHA por container e Worker, manifesto/locks/kernel/SDK, métricas e limpeza QA. Registrar MP-62 e comitar.

## MP-63 · Runbooks, suporte e manutenção do contrato

**Depende de:** MP-48, MP-52, MP-54, MP-55, MP-62. **Produz:** operação com responsáveis, diagnóstico e rotina de atualização.

**Arquivos:** criar `docs/operacao/multiplayer/{incidentes,suporte,rotacao-chaves,atualizacoes,exclusao}.md`; atualizar README dos novos pacotes e [documentação do produto](../../../estudio-evolucao/multiplayer/README.md) para distinguir implementado de proposto somente depois das evidências.

- [x] Criar teste de integridade de runbook/links/comandos:

```ts
test('todo motivo de encerramento tem orientação operacional e de usuário', () => {
  for (const reason of CLOSE_REASONS) {
    expect(runbookIndex[reason]?.operatorAction).toBeTruthy()
    expect(runbookIndex[reason]?.userCopy).toBeTruthy()
  }
})
```

`CLOSE_REASONS` vem de Core, não lista copiada que pode omitir erro novo. Feito em 27/12/2026: `ROOM_CLOSE_REASONS` novo no Core (o serviço tipa todo fechamento por ela) e `packages/multiplayer/tests/unit/runbooks.test.ts` sobre todas as listas de motivos do Core e os códigos do socket ([recibo](../../../qa/multiplayer/MP-63-RUNBOOKS-20261227.md)).
- [x] Rodar teste; documentar sala presa, autor ausente, pai revogou, direito pago divergente, processo morto, Redis/DB indisponível, shader/asset falhando, dispositivo perdido e denúncia. Suporte não pede token, senha, código-fonte privado ou contato direto entre criança e estranho. Feito em `docs/operacao/multiplayer/incidentes.md` e `suporte.md` (teste: antes 1 pass e 8 fail, depois 9 pass).
- [ ] Treinar operação para consultar correlationId, distinguir autor/host/visitante/patrocinador e encerrar escopo correto. Definir proprietário de alerta/on-call no inventário interno real e canais de escalonamento. Atualização de Colyseus/Rapier/Wasmtime repete locks, replay, native/browser e certidão de capacidade afetada. Em 27/12/2026: correlationId, papéis e escopos em `incidentes.md`, atualização em `atualizacoes.md` e chaves em `rotacao-chaves.md`; o dono do alerta e do plantão está registrado por papel (responsável pela operação da plataforma). Falta registrar no inventário interno real quem ocupa o papel e o canal (MP-62).
- [ ] Fazer simulação de incidente e rotação kid com salas vivas e dispositivos antigos; comprovar que token revogado não volta. Revisar linguagem sem travessão, privacidade e acessibilidade. Registrar MP-63 e comitar. Em 27/12/2026, no ambiente descartável do CI: `packages/multiplayer/tests/integration/rotacao-e-incidente.test.ts` (token interno e anel do diário girados com a sala jogando; revogação com a sala jogando; o bilhete do aparelho antigo não volta). A repetição na staging e no ambiente da abertura e a revisão de acessibilidade pertencem à MP-62.

## MP-64 · Aceite integrado da versão completa

**Depende de:** MP-01 a MP-63. **Produz:** relatório final rastreável e atualização da matriz sem lacunas.

**Arquivos:** criar `docs/qa/multiplayer/aceite-final.md`, `scripts/multiplayer/verify-acceptance.ts`; atualizar [matriz](09-matriz-de-cobertura.md) com links de evidência, sem remover requisito para fazer a contagem fechar.

- [ ] Criar teste do gate contra linha pendente:

```ts
test('uma combinação não homologada impede conclusão integral', () => {
  const matrix = acceptanceFixture({ missing: 'python-raylib-3d/competitive-action/native-python/linux-arm64' })
  expect(verifyAcceptance(matrix)).toMatchObject({ complete: false })
})
```

- [ ] Rodar teste; implementar verificador de tarefas, matrizes, SHAs, versões de schema/protocolo/kernel e evidências assinadas. Ausência, skip, screenshot isolado ou teste de mock não conta como prova de uma jornada completa. Exceção de segurança não vira observação para depois.
- [ ] Executar os casos de demonstração com quatro pessoas autorizadas: coop 2D, turno privado e ação 3D, browser/Python/pacote local, todos apoiados na matriz automatizada dos demais motores. Encerrar direito do autor e mostrar que fontes/URL continuam; mostrar doze meses individual com relógio controlado e teste de data real curto equivalente.
- [ ] Conferir operação, prazo/comunicação legada, Admin/responsável e Escola em seu aceite próprio e capacidade/custo. Não deixar QA no catálogo, Mural, resgates ou contagens reais. Registrar limitações deliberadas do produto sem chamá-las de erro pendente.
- [ ] Marcar conclusão apenas quando todas as evidências forem positivas e revisadas. Relatório final informa o que mudou, como usar, política efetiva, capacidade certificada, compatibilidade e recuperação. Comitar evidências; encerramento não substitui o rito de implantação do repositório.

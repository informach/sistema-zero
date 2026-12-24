# MP-55: segurança, retenção, exclusão e proteção contra abuso, 24/12/2026

Segue a MP-55 do subplano
[`08-operacao-qualidade-e-entrega.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/08-operacao-qualidade-e-entrega.md)
e a linha MP-55 da [matriz](../../superpowers/plans/2026-11-29-multiplayer-completo/09-matriz-de-cobertura.md).
Não invade a MP-54 (métricas e capacidade, outra frente), a MP-56 e seguintes. Sem app de desktop
nem certificado (MP-16 retirada): a "sessão de aparelho" do serviço é o lugar ocupado com a sessão
gravada e o bilhete de socket que só se troca por ele.

- **Onde:** worktree `D:/sz-mp-mp55-20261224`, branch `feat/multiplayer-mp55-seguranca-20261224`,
  base origin/staging `bdac6e7a47`, com a origin/staging juntada três vezes (`git merge`), a última
  em `f72743dc37` (traz a MP-54 e a MP-49).
- **Commits:** `4ce7fb9494` (contrato no Core), `942face979` (serviço, migrations e testes),
  `adfb87fe67` (Members), `bc12f8c8ae` (passo do fuzz no CI), `cd91feb88a` (documentos),
  `b3b37f9d19` (corrida do teste), `291c54747b` (tipos dos testes), `f2a5a99638` (orçamento
  desligado só no ensaio dos cem ciclos), as junções `98a4499b66`, `cc2544c669` (migrations
  regeneradas depois da 0027 da MP-54) e `c2024cbe8f`, e o deste fechamento.
- **Documentos:** [`docs/operacao/multiplayer/privacidade-retencao.md`](../../operacao/multiplayer/privacidade-retencao.md)
  (dados, finalidade, base, prazos, responsáveis, exclusão e backups) e
  [`docs/operacao/multiplayer/ameacas.md`](../../operacao/multiplayer/ameacas.md) (riscos, controles,
  provas e o que fica).
- **Migrations (multiplayer):** `0028_privacidade_lapide` (gerada: tabela `subject_purges`) e
  `0029_privacidade_cerca` (`--custom`: guarda da lápide, `assert_subjects_not_purged`, gatilhos
  `guard_purged_*` em salas, lugares, convites, pedidos, vínculos e bilhetes, e a guarda das salas
  refeita a partir da 0026). Nenhuma migration nova no Members.
- **Variáveis novas:** nenhuma. A exclusão usa o endereço e o token do aviso imediato que já
  existem: `MP_REVOCATION_TOKEN` no `multiplayer`, `MULTIPLAYER_REVOCATION_URL` e
  `MULTIPLAYER_REVOCATION_TOKEN` no `members` (declarados em `.railway/variables.ts` desde a 5.5c).
  ⚠️ Com elas no staging, a exclusão de conta no staging passa a exigir o serviço `multiplayer` no ar
  (sem o recibo dele, o Members responde 503 e o painel repete).

## O que funciona

### Exclusão com cerca (fence), lápide (tombstone) e segunda varredura

- **Contrato** `@sistemazero/core/multiplayer/subject-purge`: `POST /internal/v1/privacy/purge`
  `{ accountId | null, profileIds[], source }` → recibo. A falha SOBE (`SubjectPurgeUnavailable`).
- **Members:** a purga da conta pelo painel chama ANTES de apagar (sem recibo: 503
  `MULTIPLAYER_PURGE_UNAVAILABLE`, nada apagado) e a finalização depois do prazo chama de novo; os
  pares da remoção adulta V2 (só a conta) e da criança (só o perfil) chamam depois da purga deles e
  só devolvem o recibo com o do Multiplayer (o Auth repete o par; a purga do Members devolve o recibo
  gravado). Revogação antes da remoção de identidade: o Auth só apaga a identidade depois.
- **Serviço** (`application/privacy/purge.service.ts`): (1) lápide com a trava exclusiva
  `mp.purge:<id>` de cada pessoa, em ordem de id; (2) cópia da lápide no armazenamento privado;
  (3) revogação: salas abertas fechadas (`account-purged`) com aviso ao nó dono, lugares tirados nas
  salas dos outros, convites revogados, pedidos revogados (antes dos vínculos), vínculos de confiança
  desfeitos (pelo id nulo do sistema) com os pedidos que eles pularam de volta ao responsável e a
  reconferência das crianças que ficam; (4) apagamento. A lápide sem `first_swept_at` é a fila
  durável (outbox) da exclusão: a varredura de 1 min repete. A segunda varredura roda 25 h depois.
- **Cerca no banco:** os gatilhos tomam a trava compartilhada e recusam `subject_purged`. A criação
  em voo termina antes da lápide (e a revogação a fecha) ou começa depois e é recusada. A recusa vira
  `SPACE_FORBIDDEN` (403). A lápide não sai (DELETE, TRUNCATE e troca de instante recusados).
- **Conta × perfil:** a conta cobre o perfil adulto e as sessões da conta; criança só quando
  listada. Teste: excluir o adulto fecha a sala aberta da criança (a sessão da conta que saiu não
  segue), mas não apaga a sala, os pedidos nem a denúncia dela.
- **Backup restaurado:** o nó só fica pronto depois de trazer as lápides copiadas de volta
  (`source = 'restore'`); a varredura apaga o que o backup trouxe.

### Retenção

`PrivacyRetentionService` (a cada hora): convite inválido 24 h; eventos, bilhetes, chaves vencidas,
comandos e nomes da sala fechada 7 dias; decisões, registro da escola, denúncia resolvida, sala
fechada (com a cascata) e vínculo desfeito sem referência 90 dias. Denúncia aberta segura a sala.
O diário cifrado da sala fechada continua saindo em 24 h (`JournalRetentionService`, 6.5b).

### Abuso

- **Orçamentos por conta e por sala** no serviço (`RATE_LIMITED`), por cima dos limites da borda.
- **Redação automática** de todos os registros do serviço.
- **Fuzz** de mensagem da sala, quadro do kernel, esquemas do kernel, corpo HTTP, bilhete e prova do
  socket, contratos do aviso e da exclusão e artefato da ABI. Semente fixa; 300 voltas nas suítes e
  20 000 no passo novo "Multiplayer (fuzz longo dos analisadores de entrada)" do `ci-multiplayer`.
- **Revisão de riscos** em `ameacas.md`: adulto/criança, IDOR, convite por força bruta, token em
  registro, inundação do socket e do HTTP, bomba de corpo/buffer, regras enormes, JS/Python
  malicioso, cadeia de dependências, corrida da exclusão, ressurreição e contagens de teste.

## Comandos rodados aqui (Bun 1.3.11)

- `bun --no-env-file test` de UM arquivo por vez: `core/src/multiplayer/subject-purge.test.ts`
  (4), `multiplayer/tests/unit/privacy-http.test.ts` (9), `log-redaction.test.ts` (5),
  `abuse-fuzz.test.ts` (7; também com `MP_FUZZ_ITERATIONS=20000`, 18 s), `http-api.test.ts` (32),
  `rooms-http-routes.test.ts` (2), `members/tests/unit/multiplayer-subject-purge.test.ts` (8),
  `scripts/ci/ci-paralelo.test.ts` (7), `scripts/ci/staging-deploy-workflow.test.ts` (28): verdes.
  Os de banco (`tests/integration/privacy-purge.test.ts`, 7, e `tests/db/privacy-retention.test.ts`,
  1) pulam aqui sem `MP_TEST_DATABASE_URL` e rodam no CI.
- `tsc --noEmit -p tsconfig.json` do multiplayer: verde. O `tsconfig.test.json` inteiro estourou a
  memória do Node aqui (4 GB) e não foi repetido; os arquivos de teste novos e mexidos passaram num
  tsconfig só com eles. Os tipos do Members, do Core e do resto ficam com o CI (8 GB).
- Biome nos arquivos mexidos: sem erro.
- Migrations: `MP_DATABASE_URL=postgres://gerar@127.0.0.1:1/nada bunx drizzle-kit generate --name
  privacidade_lapide` e `... --custom --name privacidade_cerca`.

## CI do GitHub

- **Final, verde:** run [51582131364](https://github.com/informach/sistema-zero/actions/runs/51582131364)
  (`ci.yml` completo, `workflow_dispatch`) na ref `qa/multiplayer-mp55-20261224-c`, SHA
  `c2024cbe8fb6ccfc98c940e668598ac1271f0e53`: todos os jobs `success` (o `deploy-staging` pula fora
  da staging), inclusive `typecheck-0..3`, `ci-banco`, `ci-multiplayer` (as 7 provas de
  `privacy-purge`, a de `privacy-retention` e o passo novo do fuzz longo com 20 000 voltas),
  `multiplayer-online-browser`, `multiplayer-pacote-local-*` e o agregador `ci`. Depois desse SHA só
  mudou este recibo.
- **Runs superados:** `51564987347` (ref `-a`, cancelado): o typecheck reprovou o `as const` dos
  testes novos do Core e do Members, e o ensaio "cem ciclos" bateu no orçamento por conta
  (`RATE_LIMITED`); as provas de banco da MP-55 já passavam. `51571051931` (ref `-b`): tudo verde
  menos o `ci-demais`, pelo Biome em `packages/funnel/src/pages/index.astro`, a mesma reprovação do
  run `51569761620` da origin/staging em `29bff90d72`; a staging consertou em `f72743dc37`, que a
  ref `-c` juntou. Os "CI focado" das três refs foram cancelados; as refs `-a` e `-b` foram apagadas.

## Decisões tomadas pela recomendação

- **Prazos** (os do plano, adotados): checkpoint e diário da sala fechada 24 h; registro técnico 7
  dias; convite inválido 24 h; moderação e auditoria minimizadas 90 dias; agregado sem
  identificação 13 meses (o consumo por hora da MP-54, que o próprio `UsageLedger` apaga). A sala fechada inteira sai em 90 dias (antes ficava para
  sempre); os nomes dela, em 7.
- **Segunda varredura em 25 h:** depois do diário das salas que ainda estavam abertas (24 h) e de
  todos os prazos curtos (bilhete 30 s, JWT 15 min, retomada 60 s).
- **Mesmo token do aviso para a exclusão** (sem variável nova): quem o tem (Members e Auth) já é
  quem apaga contas. Rota interna, sem rota na borda.
- **Exclusão do Members falha fechada** quando o Multiplayer está configurado e não confirma; sem
  URL (produção hoje), nada é chamado.
- **Remoção adulta V2 só leva a conta.** As salas abertas com a conta da autora (crianças pelo
  aparelho do adulto) fecham; os dados das crianças ficam.
- **Vínculo desfeito pela exclusão** grava `revoked_by_account_id` = id nulo
  (`00000000-0000-0000-0000-000000000000`, o sistema).
- **Fica sem nome até a auditoria:** decisões da equipe e da escola, id de quem aprovou ou era
  responsável num pedido de outra pessoa e id de quem bloqueou. O registro da escola guarda o
  apelido do crachá até os 90 dias.
- **Sala com denúncia aberta** na exclusão: fica, só sem os nomes, até a decisão.
- **Orçamentos do serviço** (por processo): abrir sala 20/10 min por conta; lugar e conexão 120/min
  por conta e 240/min por sala; convite 30/h por conta e 20/h por sala; código 30/10 min por conta;
  denúncia 10/h por conta e 20/h por sala; moderação 60/min por conta e 120/min por sala. Por IP,
  só na borda (o HTTP chega ao serviço com o IP do BFF).
- **Redação:** nome de campo terminado em `token`, `secret`, `password`, `ticket`, `cookie`,
  `authorization`, `signature`, `proof`, `label`, `nickname`, `email`, `phone`, `code`, `ip`,
  `query`, `key`, `jti` (e `…Name` composto) nunca sai; valor com forma de JWT, segredo longo,
  e-mail ou URL com query também não. Ids e hashes ficam.
- **Janela dos backups:** a do provedor (mensal até 89 dias); restaurar exige reiniciar o serviço
  antes do tráfego.
- **Core:** um arquivo novo (`core/src/multiplayer/subject-purge.ts`) e o subpath no `package.json`.
  Necessário porque o Members não importa o pacote do Multiplayer.
- **Frases novas na tela:** nenhuma (as recusas usam os códigos que já existem: `SPACE_FORBIDDEN`,
  `RATE_LIMITED`).

## O que é de mentira nos testes

- O armazenamento privado do teste de banco é um mapa na memória com a regra do real (mesma chave,
  mesmos bytes); os de verdade (R2 e diretório) não mudaram.
- A regra de quem joga é a da construção (`ConstructionTeamPolicy`) e a fonte da publicação é a de
  teste (`RegisteredPublications`), como nos outros testes de banco do serviço. O banco e os
  gatilhos são reais.
- Os pares do Members (testes de unidade) usam o repositório e o Multiplayer de mentira; o contrato
  HTTP é testado contra `fetch` de mentira dos dois lados.
- O "backup restaurado" é um banco novo com a sala inserida à mão.

## Limites

- Os orçamentos do serviço são por processo: com N réplicas, o teto efetivo é até N vezes maior.
- Sem armazenamento privado, não existe a cópia da lápide fora do banco (documentado no roteiro de
  backup).
- Os registros do provedor seguem a janela dele; a redação vale para o que o serviço escreve.
- Os comandos (cifrados) de quem saiu numa sala de outra pessoa que ainda está aberta ficam até ela
  fechar (o diário dela é necessário à retomada); a segunda varredura e a retenção os tiram depois.
- Revisão de privacidade antes da abertura em produção: este documento e os testes são a base;
  rodar de novo a exclusão e o abuso no ambiente da abertura pertence à MP-62. Não se afirma
  conformidade jurídica só pelos testes.

# MP-47: Salas de jogo da criança no Família, 23/12/2026

Segue a proposta aprovada `docs/propostas/multiplayer-mp45-48-2026-12-23/` (pranchas
`Familia-Salas` e `Familia-Encerrar`, com os post-its de `notas.json`) e a MP-47 do subplano
[`07-produto-desktop-e-conteudo.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/07-produto-desktop-e-conteudo.md).

- **Onde:** branch `feat/multiplayer-familia-admin-20261223`, worktree `D:/sz-mp-mundo3d-20261223`.
- **Commits:** `28e44bab3f` (contratos no Core), `bd36abf8db` (serviço de salas), `9055bc96eb`
  (borda), `dc559f2fc4` (BFF), `b7a9bc4d19` (tela do Família), `c752b0216d` (recibo) e
  `2c9398b35f` (a sala em que a criança joga leva o apelido de quem a abriu, o autor, e não o de
  quem tem a vez de anfitrião agora).
- **Core (aprovado por ela):** arquivo novo `core/src/multiplayer/guardian-rooms.ts`, subpath
  `@sistemazero/core/multiplayer/guardian-rooms`. Nenhum outro contrato novo. O editor não importa.
- **Migration:** nenhuma. **Variável nova:** nenhuma. A tela continua atrás de
  `MULTIPLAYER_FAMILY_CONTROLS`, que segue desligada.

## O que funciona

- **Serviço de salas** (`application/supervision/guardian-rooms.service.ts`, rotas em
  `interfaces/http/supervision-api.ts`, montadas antes das rotas das salas):
  - `GET /v1/guardian/children/:profileId/rooms`: as salas abertas com os jogos da criança (até 3,
    os lugares de autor), com o projeto, o motor, a hora de abertura e quantas pessoas ocupam
    lugar agora; e as salas de outras pessoas em que ela joga, com o apelido público de quem abriu
    (da mesma família, o perfil, sem apelido) e como ela entrou (você aprovou, outro responsável
    aprovou, amigo de jogo, sala da família).
  - `POST …/rooms/:roomId/close`: encerra a sala da criança (`close_reason = guardian-closed`),
    pelo mesmo `closeLockedRoom` de sempre, e avisa a sala aberta (aqui ou no nó dono). Repetir
    responde o mesmo.
  - `POST …/rooms/:roomId/remove`: tira a criança da sala de outra pessoa: o lugar sai, os pedidos
    dela naquela sala deixam de valer e ela fica bloqueada ali (`room_blocks`, como a expulsão). Os
    outros continuam. Na sala dela, o caminho é encerrar (`RULES_INVALID`).
  - Quem age: só a conta adulta na própria sessão regular, responsável vigente da criança agora
    (Members `play-people`, o mesmo da 5.3b). Responsável de outra criança, ou ninguém, recebe
    `INVITE_INVALID` (o mesmo que nada existir). Criança, perfil dentro da conta, convidado e
    suporte recebem `SPACE_FORBIDDEN`. Members fora do ar: indisponível, nunca liberado.
  - As rotas entram no roteador do Colyseus por `SUPERVISION_HTTP_ROUTES`, somadas às das salas
    (`SERVED_HTTP_ROUTES`); a lista antiga não mudou.
- **Borda** (`api-gateway/src/infrastructure/config/multiplayer-supervision-routes.ts`): duas
  rotas JWT de conta ativa, token interno, sem nova tentativa, 4 KiB. Ficam fora da lista de quem
  joga (`multiplayer.supervision`). A `kids-access-policy` não abre `/multiplayer/*` e a do
  convidado só abre a sala: as duas recusam as rotas do responsável (teste).
- **BFF** (`member-shell/src/routes/multiplayer-guardian-rooms.ts`): a régua única
  `readParentSession` e o `x-sz-session` nas escritas; o corpo nunca leva identidade (encerrar e
  tirar seguem com `{}`).
- **Família** (`components/familia/multiplayer/salas-de-jogo.tsx`, `lib/salas-de-jogo.ts`): o
  cartão "Salas de jogo de Ana" logo depois de "Criar e jogar", com "Abertas por Ana (2 de 3)",
  "Ana está jogando", "Encerrar a sala" e "Tirar Ana da sala", e a mesma janela de confirmação
  para os dois. O nome do jogo vem dos jogos do Estúdio da criança (`studio-games`); sem ele,
  "Um jogo de Ana". Só monta com `MULTIPLAYER_FAMILY_CONTROLS=on`; sem o Multiplayer na borda
  (404), o cartão não aparece. A frase dos amigos de jogo agora diz "na hora".

## Diferenças conscientes da prancha

- **"ela" virou o nome.** A prancha diz "ela pode abrir outra sala depois" e "ela sai da sala na
  hora". A tela não sabe o pronome da criança, então repete o nome, como as outras frases do
  Família ("Ana pode abrir outra sala depois").
- **Frases que a prancha não mostra:** "Ana não tem nenhuma sala aberta agora.", "Ana não está
  jogando na sala de outra pessoa agora.", "Quem está na sala sai da partida agora." (uma pessoa),
  "A sala fecha agora." (ninguém), "outro responsável aprovou o pedido", "amigo de jogo", "sala da
  família", "Na sala de alguém da família" e os avisos "Pronto: …".
- **Sem pronome no cadastro.** Conferi o Auth (`schema.ts`) e o Members: nenhum dos dois guarda
  como tratar a pessoa (pronome ou gênero). O nome continua, como já estava aceito.

## Fechamento das pendências (23/12/2026, pedido dela: nenhuma pendência)

- **Nome do jogo.** A sala guarda o nome do projeto conferido na criação (`rooms.title`, até 60,
  limpo como o Estúdio guarda; ver a MP-48). O cartão usa o nome de agora, da lista de jogos do
  Estúdio (o responsável pode ter renomeado); sem ele, o nome guardado; sem os dois, "Um jogo de Ana".
- **Irmãos.** A aba Limites recebe os irmãos com o perfil (`irmaosComId`, da leitura da família que
  já existia). A sala de alguém da família diz o nome: "Na sala de Leo".
- **Tirar a criança anfitriã.** Liberado. O banco tira o lugar, revoga os pedidos e bloqueia; a sala
  aberta (`AuthoritativeRoom.remove`) passa a vez pelo mesmo caminho da saída de quem hospeda, também
  quando a criança estava caída esperando voltar (o único trecho novo na sala: 4 linhas). Provado no
  serviço (`tests/db/guardian-rooms.test.ts`) e na sala de verdade com o Colyseus
  (`tests/integration/guardian-remove-host.test.ts`: conectada e caída).
- **Ensaio no navegador.** `familia/e2e-multiplayer/supervisao.spec.ts`
  (`playwright.multiplayer-supervisao.config.ts`), no job `multiplayer-online-browser`, com o
  servidor `multiplayer/tests/e2e/supervision-stack.ts`: serviço de salas, borda e BFFs de verdade,
  gente jogando por socket, e as telas de verdade empacotadas numa página simples. Encerra a sala de
  Ana, tira Leo da sala de Tigre Azul 12, decide a denúncia e busca pelo nome no Admin; o banco
  confirma cada passo.

## Fica de fora (decisão de produto e contrato novo)

- **Aceite escolar da MP-47.** Li o plano (`11-adequacao-familia-kids-escola.md`, seção 11, e a MP-47
  do subplano 07): o painel da Escola é "somente em sua etapa e contrato próprios". Antes de abrir,
  o plano exige contrato, vagas e funções da escola, autoridade escolar separada da guarda, aparelhos
  escolares e isolamento por turma. Hoje o Multiplayer recusa a sessão da escola de propósito
  (Etapa 5, decisão 5). Para implementar falta:
  - **decisão de produto:** se o aluno joga online na escola, com quem (só a turma? a escola
    inteira?) e qual função da equipe escolar encerra e tira (professora da turma, coordenação);
  - **contrato novo no Core:** a visão e as ações da equipe escolar sobre as salas de uma turma
    (`core/multiplayer/school-rooms`, por exemplo), com o escopo da instituição e da turma, além
    dos dois contratos aprovados.
  Parei aqui, como pedido. O teste do plano ("staff não encerra sala de perfil de outra escola") só
  faz sentido com esse contrato.

## Testes

Aqui, um arquivo por vez (sandbox desligado):

| Arquivo | Resultado |
| --- | --- |
| `packages/core/src/multiplayer/guardian-rooms.test.ts` | 2 pass |
| `packages/multiplayer/tests/unit/supervision-api.test.ts` | 5 pass |
| `packages/multiplayer/tests/db/guardian-rooms.test.ts` | 8 skip aqui (sem banco); roda no CI (`ci-banco`) |
| `packages/api-gateway/tests/unit/multiplayer-supervision-routes.test.ts` | 3 pass |
| `packages/member-shell/tests/multiplayer-guardian-rooms-routes.test.ts` | 3 pass |
| `packages/familia/tests/salas-de-jogo.test.tsx` | 7 pass |
| `packages/familia/tests/child-limits.test.tsx` | 19 pass |
| `packages/familia/tests/multiplayer-responsavel.test.tsx` | 17 pass |
| `packages/multiplayer/tests/integration/guardian-remove-host.test.ts` | só no CI (`ci-multiplayer`, Colyseus e banco reais) |
| `packages/familia/e2e-multiplayer/supervisao.spec.ts` | só no CI (`multiplayer-online-browser`) |

Negativos cobertos: responsável de outra família não vê, não encerra nem tira (banco real);
responsável de verdade de outra criança apontando a sala dela, nada; a criança, o perfil dentro da
conta, a sessão sem sessão regular e o convidado não alcançam (serviço, borda e BFF); suporte e
crachá recusados no BFF; documento de outra sessão recusado (409); verbo desconhecido 404.

CI completo: ver o recibo da MP-48 (um run só para as duas, no SHA final da ref de QA).

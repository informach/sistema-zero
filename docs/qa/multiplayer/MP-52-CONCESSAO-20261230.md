# MP-52: a concessão dos blocos do Multiplayer ao Zappy (30/12/2026)

Segue a linha MP-52 da [matriz](../../superpowers/plans/2026-11-29-multiplayer-completo/09-matriz-de-cobertura.md)
e o que o [recibo de 24/12](MP-52-ZAPPY-20261224.md) deixou de fora: a trava `FORBIDDEN_EXTENSION`
do Zappy e a concessão dos blocos do Multiplayer no lançamento para as crianças.

- **Onde:** worktree `D:/sz-mp52-zappy-20261230`, branch `feat/multiplayer-mp52-zappy-20261230`,
  base origin/staging `9970e93257`, com a origin/staging `e69fa5ab8c` juntada por merge
  (`aca4922260`).
- **Commits:** `208fba5a3a` (os testes da rota, antes do código), `88ed7b0eb0` (o código),
  `b97436c10b` (CLAUDE.md do member-shell e do Kids), `aca4922260` (merge da staging) e o commit
  deste recibo (recibo, roteiro e matriz).
- **Core:** nenhuma mudança (o member-shell só lê `STUDIO_UNRELEASED_EXTENSION_IDS`).
  **Migration:** nenhuma. **Variável nova:** nenhuma. Nada foi implantado, nenhuma PR foi aberta e a
  staging não recebeu push. Nenhum teste chama provedor de IA.

## Como a trava decidia

`routes/studio-zappy.ts` (member-shell, a rota de mensagem do Zappy do Kids e do Família):

1. As ferramentas vinham só do `/gamification/me` (`learnerToolsForSession`), que o Members monta
   com as ferramentas do PERFIL. O Members nunca manda `catalog: 'all'` ali.
2. O tier saía de `studioTierFromTools(tools, blocos conquistados)`: `allowedExtensions` são as
   extensões dos blocos conquistados nos cursos (`extensionsForBlocks`), ou todas com `catalog: 'all'`.
3. No Clássico JavaScript, qualquer extensão instalada fora de `allowedExtensions` dava
   `FORBIDDEN_EXTENSION` (403). O Pro e o Python não passavam por essa trava.

Isso dava dois defeitos, provados pelos testes novos no código antigo:

- **A equipe era recusada.** O laboratório do Multiplayer só existe na pré-visualização do Estúdio
  da equipe (`studioToolsForSession` do Kids: a equipe num perfil, na staging, com o `teamPreview` do
  Members, recebe `catalog: 'all'`; `multiplayerLab` = catálogo inteiro e papel de equipe). Essa regra
  morava só nas páginas do Kids. O Zappy via as ferramentas do perfil, sem o Multiplayer, e recusava
  o projeto que a equipe abriu pelo laboratório. O recibo de 24/12 dizia que a seção chegava à
  equipe; o teste de lá usava ferramentas de equipe que o Members não manda.
- **A criança passaria sem o lançamento.** Os blocos do Multiplayer podem ser conquistados numa aula
  ou biblioteca (MP-30). Com um deles, o tier da criança já trazia o Multiplayer e o Zappy aceitava o
  projeto, no Clássico e no Pro, com a extensão ainda em `STUDIO_UNRELEASED_EXTENSION_IDS`.

## O que mudou

- `packages/member-shell/src/server/studio-team-preview.ts` (novo): a regra ÚNICA da prévia da
  equipe (`studioTeamPreviewTools`, a mesma condição de antes do Kids) e do laboratório
  (`studioTeamLab`: catálogo inteiro e papel de equipe), mais `unreleasedExtensionsRefused`: as
  extensões em construção do projeto quando a pessoa não está no laboratório.
- `packages/community-kids/src/server/studio-preview.ts`: só delega ao member-shell
  (`studioToolsForSession` e o `multiplayerLab` de `studioGalleryOptions`). Comportamento igual
  (o teste `tests/studio-preview.test.ts` do Kids passa sem mudança).
- `packages/member-shell/src/routes/studio-zappy.ts`:
  - no Kids, aplica a prévia da equipe às ferramentas antes do tier, como a página do Estúdio. A
    leitura no Members (`studioFreeOptions`) só acontece para a equipe num perfil, na staging; para a
    criança e para o Família nada muda nem é lido a mais;
  - antes da regra de sempre, recusa com `FORBIDDEN_EXTENSION` (403, sem reservar uso da IA) o projeto
    com extensão de `STUDIO_UNRELEASED_EXTENSION_IDS` quando a pessoa não está no laboratório: no
    Clássico e no Pro (`installedExtensions`) e no Python (`environment.extensions`);
  - a regra dos blocos conquistados do Clássico JavaScript não mudou e continua depois.
- **No lançamento:** o id `multiplayer` sai da lista do core e a recusa nova some sozinha, sem outra
  mudança no Zappy. Vale então a regra de cada caminho: no Clássico JavaScript, quem conquistou os
  blocos do Multiplayer conversa com o Zappy; quem não conquistou segue recusado, como em qualquer
  extensão.

### A equipe já usava o Zappy com o Multiplayer de outro jeito?

Não pelo Clássico JavaScript: a rota recusava. Pelo Pro, sim (o Pro não passava pela trava), e pelo
Python, quando o Members concedia a extensão na decisão do ambiente. Os dois continuam abertos para a
equipe no laboratório; fora dele, agora também recusam o projeto com o Multiplayer.

## Testes

- `packages/member-shell/tests/studio-zappy-multiplayer-concessao.test.ts` (8 casos, a rota inteira
  com o Members falso; a pergunta do chat passa da trava e é respondida pela segurança
  determinística, sem reservar uso da IA):
  - criança comum com um bloco do Multiplayer conquistado: `FORBIDDEN_EXTENSION` no Clássico e no Pro,
    sem perguntar ao Members sobre a prévia;
  - papel de equipe sem a prova do Members, ou com a prova fora da staging: `FORBIDDEN_EXTENSION`;
  - a equipe no laboratório (perfil, staging, `teamPreview`), com as ferramentas do perfil no
    `/gamification/me`: 200, sem ler o currículo do perfil;
  - com a lista das extensões em construção sem o Multiplayer (`unreleasedExtensionIds: []`, o
    lançamento): a criança com os blocos conversa no Clássico e no Pro;
  - no lançamento, sem os blocos do Multiplayer, o Clássico segue recusado, e outra extensão que a
    criança não ganhou (`game-3d`) segue recusada com ou sem o lançamento;
  - o projeto da criança sem o Multiplayer passa da trava como sempre.
- `packages/member-shell/tests/studio-team-preview.test.ts` (3 casos): o laboratório, a recusa da
  extensão em construção e a prévia da equipe (só staging, só equipe num perfil, leitura que falha
  não abre nada).

### Prova no código antigo

- **Local** (Windows, Bun 1.3.11): o teste da rota contra a rota de origem (`9970e93257`): 5 aprovados
  e 3 reprovados, os esperados: a criança no Clássico (esperado 403, veio 200), a criança no Pro
  (esperado 403, veio 200) e a equipe no laboratório (esperado 200, veio 403).
- **CI:** ref `qa/multiplayer-mp52-20261230-a` (`208fba5a3a`, só o teste novo), run
  [`52836561685`](https://github.com/informach/sistema-zero/actions/runs/52836561685): o `ci-pacotes` reprovou nos testes do member-shell com os MESMOS 3 casos (Clássico e Pro da criança, esperado 403 e veio 200; a equipe no laboratório, esperado 200 e veio 403) e nenhuma outra falha; o resto do run foi cancelado depois disso, para liberar a fila (a ref `-a` existe só para essa prova).

### Local com o código novo (Windows, Bun 1.3.11, um arquivo por vez)

- `member-shell`: `studio-zappy-multiplayer-concessao.test.ts` 8 aprovados (também depois do merge
  da staging), `studio-team-preview.test.ts` 3, `studio-zappy.test.ts` 97 e
  `studio-zappy-python.test.ts` 13.
- `community-kids`: `studio-preview.test.ts` 1.
- `check:validation-profile` ("Studio runtime validation profile verified.") e
  `check:pro-engine-copies` (saída 0), com a staging juntada. Biome nos arquivos mexidos.
- O passo "Alcance dos módulos críticos de Kids e Família" do `ci-demais` (pulado no CI pelo lint da
  staging): `report-test-reachability.test.ts` 4 aprovados e o relatório com "todos os módulos
  críticos declarados estão alcançados" no Kids e no Família (saída 0).

## CI completo

- **Código verificado:** `aca4922260` (ref `qa/multiplayer-mp52-20261230-b`, com a origin/staging
  `e69fa5ab8c`), run [`52837893860`](https://github.com/informach/sistema-zero/actions/runs/52837893860):
  54 jobs verdes, 5 vermelhos e o `deploy-staging` pulado (como em toda ref `qa/**`). Verdes, entre
  outros: os quatro `typecheck`, `ci-estudio`, `ci-pacotes` (o member-shell com 5259 aprovados e 0
  reprovados, os dois arquivos novos inclusos), `ci-banco`, `ci-multiplayer`, `multiplayer-kernel`,
  `ci-sandbox`, os e2e do Estúdio, os do Multiplayer (navegadores, exemplos e pacote local) e o
  `community-kids-e2e`.
- **Vermelhos iguais no mesmo SHA da staging:** o run
  [`52837769331`](https://github.com/informach/sistema-zero/actions/runs/52837769331) (ref
  `qa/runtime-falhas-20261230c`, de outra frente, cuja ponta é exatamente a origin/staging
  `e69fa5ab8c`) reprova igual. Os runs do CI da própria staging nesse SHA foram cancelados pelos
  pushes seguintes antes de rodar.
  - `ci-demais`: o `biome ci` reprova em `docs/aulas-interativas/oficinas.html` (12 erros: botão sem
    `type` e `forEach` que devolve valor), arquivo que chegou com a staging `e69fa5ab8c` e que esta
    branch não toca; o Biome local no mesmo arquivo reprova igual, e a staging `26dbd78512` ainda o
    tem igual. Com o lint vermelho, os passos seguintes do job foram pulados nas duas refs; o
    "Alcance dos módulos críticos de Kids e Família" rodei aqui (abaixo).
  - `community-kids-telas-1` e `community-kids-telas-2`: `jornada-browser.mjs`, "AulaVideoAntes: 2
    botões amarelos" em todas as faixas, igual.
  - `community-kids-scenes`: `lighthouse-walk.spec.ts` no celular de 320 e 360 px (2 reprovados),
    igual.
  - `ci` (o agregador) reprova por causa dos quatro acima.
- **O que a ref `-a` provou:** ver "Prova no código antigo".

## Serviços a publicar e o que a produção vai precisar

- **Publicar:** o Kids (`community-kids`, a rota do Zappy e as páginas do Estúdio) e o Família
  (`familia`, a mesma rota do Zappy pelo member-shell). Nenhum serviço de back-end muda.
- **Produção:** nenhuma variável, migration ou passo manual. Em produção a prévia da equipe não
  existe (`RAILWAY_ENVIRONMENT_NAME` diferente de `staging`), então ninguém tem o laboratório: todo
  projeto com o Multiplayer é recusado pelo Zappy até o lançamento. A chave das famílias
  (`MULTIPLAYER_FAMILY_CONTROLS`) é declarada só para a staging em `.railway/variables.ts`, então
  nenhuma criança tem o Multiplayer no editor de produção e nenhuma tela muda para as famílias.
- **No lançamento:** tirar `multiplayer` de `STUDIO_UNRELEASED_EXTENSION_IDS` (core) libera esta trava
  junto com as outras da lista. Os blocos chegam à criança pelos cursos (a concessão dos blocos é do
  conteúdo, fora desta entrega).

## Decisões tomadas pela recomendação

- **A mesma fonte nos dois lados:** em vez de uma segunda regra de "quem é da equipe" no Zappy, a
  prévia e o laboratório saíram do Kids para o member-shell e as duas pontas usam a mesma função. O
  papel sozinho não basta, como no editor: precisa do perfil, da staging e da prova do Members.
- **A prévia inteira, não só a extensão:** o Zappy da equipe passa a ver a paleta que o editor da
  prévia mostra (o catálogo inteiro), como diz a regra da rota ("o tutor oferece os MESMOS blocos que
  a paleta"). Sem isso a seção do Multiplayer chegaria sem os blocos dele.
- **A recusa da extensão em construção vale no Clássico, no Pro e no Python:** "nada visível para
  quem não é da equipe" vale para os três; a regra dos blocos conquistados continua só no Clássico
  JavaScript, como antes (nenhuma trava afrouxou, nenhuma outra extensão mudou).
- **A chave das famílias não abre o Zappy:** com `MULTIPLAYER_FAMILY_CONTROLS=on` e a chave do
  responsável, o editor da criança pode oferecer o Multiplayer (MP-45) para quem tem os blocos. Até o
  id sair da lista do core, o Zappy recusa esse projeto. Seguir a lista do core foi a regra pedida;
  abrir pela chave das famílias seria uma segunda fonte de lançamento.
- **A recusa é a de sempre:** `FORBIDDEN_EXTENSION` 403, sem frase nova na tela, antes de reservar uso
  da IA.
- **Prova do lançamento por injeção:** `createStudioZappyRoutes({ unreleasedExtensionIds })` só nos
  testes, para provar o lançamento sem mexer na lista real do core.
- **Revisão pedagógica:** fica com as pessoas. Ficou pronto o
  [roteiro](MP-52-ROTEIRO-REVISAO-PEDAGOGICA.md) por motor (as perguntas, o que se espera e onde ver
  a resposta real), sem respostas inventadas. A linha MP-52 da matriz segue `[ ]` por ela.

## Limites

- O Python não tem teste da rota com o Multiplayer no ambiente (o fixture do ambiente Python não
  declara extensões); a regra é a mesma função, testada à parte, e o caminho do Python só monta a
  lista dos ids do ambiente.

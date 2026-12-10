# Etapa 6.4b: a sala online com a fonte canônica do sujeito, 08/12/2026

Lote do plano do Multiplayer (servidor online primeiro). Branch
`feat/multiplayer-etapa6-fonte-canonica-20261208`, worktree `D:/sz-mp-servidor-20261207`, base
`4b6f3dca71` (staging local com a 6.4). Sem integrar, sem push na staging, sem PR, sem deploy.

## Por que

Desde 08/12/2026, 18:23, a staging guarda as criações no armazenamento canônico (Virada V7b, frente
Escola). A 6.4 lia só a cópia selada V1 e recusava `creationSource: canonical_subject` com
`SAVED_PROJECT_SOURCE_PENDING`. Na staging, a sala online recusava todo mundo.

## A revisão imutável do canônico

Levantado no código:

- O editor lê o projeto salvo pelo transporte canônico: `creationsCloudFor('canonical')` →
  `/api/criacoes/livres/studio/:id/baixar` → `nativeFreeDownload` (`routes/native-creations.ts`) →
  `createNativeFreeCreationsClient(...).download` → Members
  `/members/internal/free-creations/{learner|adult}/download` (`NativeFreeCreationsService.download`).
- O Members só responde com a fonte em `canonical`. Fora dela, recusa: `legacy` dá 409
  `CREATION_REOPEN_REQUIRED`, e a pausa dá 503 `CREATION_SOURCE_MIGRATING`.
- Com `studioReader=STUDIO_SEALED_STORAGE_READER`, a resposta é a mesma forma da baixa V1 selada:
  - `storageKey` do manifesto selado;
  - revisão e bytes;
  - partes seladas (`protocol`, `hash`, `bytes`, `nonce`, `gzipSha256`);
  - `studioSealReceipt` (`nonce`, `requirements`, `gzipSha256`, `jsonSha256`, `manifestBytes`);
  - o recibo da leitura da ferramenta (`readReceipt`), com a identidade atestada.
- As chaves são `subject-creations/v1/<tipo>/` + a chave física do selo
  (`canonicalCreationObjectKey`). O selo tem `nonce` aleatório e é imutável, como no V1.
- `signNativeCreationDownload` confere tudo antes de assinar:
  - o recibo da leitura contra a sessão e o pedido;
  - as chaves contra o sujeito atestado;
  - o recibo selado contra o leitor.

É a cópia equivalente à V1 selada: os mesmos bytes conferíveis (manifesto, partes e hashes), no
prefixo do sujeito.

## O que mudou

### BFF (`member-shell/src/routes/multiplayer.ts`)

1. A baixa V1 continua primeiro, como na 6.4.
2. A leitura canônica entra em dois casos:
   - a baixa V1 diz `canonical_subject`;
   - a baixa V1 responde 404 (o projeto criado depois da virada só existe na conta nova).
3. A leitura canônica (`canonicalCopy`):
   - só para a sessão que fala por si (`learningDeliveryActor`: a conta adulta ou o perfil).
     Suporte e crachá recebem 403;
   - usa o cliente privado do NativeFree, com o catálogo do sujeito (`adult` para a conta,
     `kids` para o perfil) e o leitor selado;
   - confere com `signNativeCreationDownload` e só então assina os endereços;
   - exige o recibo selado e partes seladas;
   - monta o mesmo `SavedProjectRoomRequest` da 6.4, com o `audience` do sujeito atestado (não o do
     app).
4. Falha fechada:
   - depois do aviso `canonical_subject`, o canônico que recusa (volta ao V1 no meio, pausa, fora do
     ar, resposta fora do contrato) dá 503 `SERVICE_UNAVAILABLE`. A cópia V1 congelada nunca abre;
   - depois do 404 do V1, o canônico que diz "fora do canônico" ou "ausente" mantém o 404. O
     canônico fora do ar dá 503;
   - cópia de outra pessoa ou ilegível: 409 `SAVED_PROJECT_UNREADABLE`. Sem selo: 409
     `SAVED_PROJECT_UNSEALED`;
   - projeto apagado na conta nova: 404.
5. A chave de idempotência continua presa à cópia (`creationKey`: revisão e `nonce` do selo).
6. `SAVED_PROJECT_SOURCE_PENDING` não sai mais. As regras continuam fora do BFF: nada passa pela
   rota de 4 KiB além do projeto.

### Serviço (`packages/multiplayer`)

O código não mudou. O `SavedProjectResolver` já aceitava a chave canônica do próprio sujeito (o
prefixo `subject-creations/v1/<tipo>/` pelo `audience`). Garantias, as mesmas da 6.4:

- leitura no servidor, só da cópia do perfil da borda, e só da equipe (`ConstructionTeamPolicy`);
- endereço na base configurada e no caminho exato da chave;
- bytes, manifesto e partes conferidos contra o recibo;
- compilação no servidor com os bytes conferidos.

Agora há testes para isso (abaixo).

### Core

Não mudou. A fonte canônica coube em `saved-project`: o projeto, a revisão, o `sourceHash` (o
`jsonSha256` do manifesto canônico), a conta, o perfil e o `audience` do sujeito.

### Members e Virada (para avisar a frente Escola)

- **Members:** nada mudou. Nenhuma rota nova.
- **member-shell, código da Virada V5** (`server/native-creation-download.ts`): a recusa "a
  referência do arquivo não corresponde ao item conferido" passou de `Error` para
  `NativeCreationReferenceError extends Error`, com a mesma mensagem e sem `code`.
  - Para os outros leitores (`nativeFreeDownload`), nada muda: o `failure()` continua dando 503
    `NATIVE_CREATION_UNAVAILABLE`.
  - A sala online usa a classe para separar a cópia que não confere (409) da leitura que expirou
    (503).
- A sala online passa a chamar `/members/internal/free-creations/{learner|adult}/download` (a rota
  já existe na borda para o consumidor `member-shell`, com limite de 300 por minuto por sujeito).

### Editor

Nada mudou e nada novo é pedido à pessoa. O adaptador do Estúdio manda só o projeto, como antes, e
a seção "Sala online da equipe" funciona com qualquer fonte.

## Provas

### Testes de um arquivo, aqui (sandbox desligado)

- `member-shell/tests/multiplayer-routes.test.ts`: 16 de 16.
  - Escrito antes da implementação. Reprovaram 4: o canônico abrindo (409 no lugar de 201), o
    projeto só na conta nova (404 no lugar de 201), a fonte incerta (409 no lugar de 503) e a
    sessão de suporte (409 no lugar de 403).
  - O teste antigo da recusa `SAVED_PROJECT_SOURCE_PENDING` foi trocado pelo da abertura canônica.
  - O sujeito padrão do teste agora está no V1: o canônico pede para reabrir pelo V1, como o Members
    faz fora de `canonical`.
- `member-shell/tests/native-creation-download.test.ts`: 5 de 5 (o assinador canônico não mudou de
  comportamento).
- `multiplayer/tests/unit/saved-project-origin.test.ts`: 15 de 15.
  - A cópia canônica da conta adulta e do perfil abre com a mesma origem da V1.
  - A de outra pessoa e a de outro tipo de sujeito são recusadas antes da rede.
  - Estes casos passaram de primeira: o serviço já aceitava o prefixo. São cobertura do que faltava
    provar, não correção.
- `multiplayer/tests/integration/online-host.test.ts`: carrega e se pula sem Postgres (roda no
  `ci-multiplayer`).

### Biome

Limpo nos arquivos mexidos.

### Ponta a ponta com a fonte canônica (`online-host.test.ts`, no `ci-multiplayer`)

"6.4b: com a fonte canônica, quatro pessoas jogam a revisão selada da conta nova, nunca a cópia V1
congelada":

- O BFF é o de verdade, com o cliente privado do NativeFree e o assinador de verdade. O Members é
  um dublê:
  - a baixa V1 avisa `canonical_subject`, com o bilhete de uma cópia V1 congelada, de outra versão
    e também legível no armazenamento;
  - o transporte canônico devolve a revisão 12 da conta nova, com o recibo da leitura.
- A borda, o Postgres, o kernel e a compilação do servidor são os de verdade.
- O que o teste confere:
  - a sala guarda a revisão 12, o `source_hash` do manifesto canônico, `audience: adult` e a autora;
  - o serviço leu só os endereços `subject-creations/v1/adult_account/`, e a cópia V1 nem foi
    tocada;
  - quatro pessoas da equipe entram, ficam prontas e começam;
  - todas recebem a versão da conta nova (os dois materiais);
  - as execuções online têm o mesmo hash de regras, o controle do jogador 2 é confirmado pelo
    servidor, e quem hospeda encerra.

### CI

- **CI focado** (`48182399879` e `48185210034`): cancelados. O diff para a staging passa de 10
  pacotes.
- **CI completo, 1ª rodada** (`48182399484`, ref `qa/multiplayer-etapa6-4b-a`, SHA
  `3e4b639c3ae454436f38555b338fd752f0476541`): uma falha do lote, nos tipos.
  - `typecheck-0`, `typecheck-2` e `typecheck-3`, e o `community-kids-e2e` (o `next build` também
    confere os tipos): o objeto do pedido canônico alargava o leitor selado para `string`, e o
    cliente do NativeFree aceita só os leitores conhecidos.
  - Correção no commit `4d8e5a776f`: o pedido tem o tipo explícito, com o leitor literal. Os dublês
    do gateway nos testes passaram a devolver `GatewayResponse<unknown>`, como os outros testes do
    member-shell.
  - Nessa rodada, o `ci-multiplayer` ficou verde, com o ponta a ponta da 6.4b passando (897 ms).
    Também verdes: `typecheck-1`, `multiplayer-kernel`, `ci-demais`, `ci-sandbox`,
    `virada-browser`, `arquipelago`, `molda-cenarios-e2e`, `studio-e2e-firefox-webgl` e os de
    plataforma.
  - A rodada foi cancelada depois do `ci-multiplayer`, com a correção já pronta.
- **CI completo, 2ª rodada** (`48185208358`, ref `qa/multiplayer-etapa6-4b-b`, SHA
  `4d8e5a776f460f425a08f541250260adfe833a49`): **verde inteiro na 1ª tentativa**, sem repetição.
  - `ci`, `ci-multiplayer` (o ponta a ponta da 6.4b passou em 942 ms), `ci-estudio`, `ci-pacotes`
    e `ci-banco`.
  - `typecheck-0` a `typecheck-3`, `multiplayer-kernel`, `ci-demais` e `ci-sandbox`.
  - Os e2e do Estúdio (Chromium 1 a 3, Firefox, Firefox WebGL e WebKit), `community-kids-e2e`,
    `molda-cenarios-e2e`, `virada-browser` e `arquipelago`.
  - `studio-python-extensions`, `members-image`, `desktop-windows` e `studio-storage-macos`.
  - `deploy-staging` pulado (não é a staging).
  - A falha conhecida das Bibliotecas no `community-kids` não apareceu nesta rodada, e o WebKit
    terminou dentro do prazo.
  - Este recibo entrou depois, num commit só de documentação.

## Em aberto

- **Revisão provada pelo serviço:** o mesmo risco residual aceito na 6.4, agora também no canônico.
  O serviço prova a cópia (`sourceHash`), não que a revisão é a última. A opção (a) da 6.4 (o
  Members assina perfil, projeto, revisão, nonce e hash) volta na MP-27 ou antes da Etapa 5.
- **`audience` da origem:** na fonte canônica, a origem vai com o espaço do sujeito atestado. A
  pessoa da equipe com conta adulta no app Kids abre a sala com `audience: adult`, enquanto na cópia
  V1 era `kids`, o do app. O serviço não usa o `audience` para direito (só a `ConstructionTeamPolicy`
  pelo papel e pelo autor). É o mesmo espaço em que o editor salvou.
- **Mudanças pequenas no caminho V1:**
  - com o V1 respondendo 404, o BFF agora pergunta ao canônico;
  - para um sujeito em `legacy`, o canônico pede para reabrir pelo V1, e o 404 continua;
  - se o canônico estiver fora do ar, a resposta vira 503 em vez de 404 (falha fechada).
- **Texto que sobrou:** `online.problem.SAVED_PROJECT_SOURCE_PENDING` em
  `studio/.../simulator/panelCopy.ts` não é mais emitido. Ficou no lugar para não mexer no Estúdio
  neste lote.
- **Prova no navegador (Playwright):** segue pendente, como na 6.4.

## Revisão independente (10/12/2026)

Branch `fix/multiplayer-6-4b-revisao-20261210`, worktree `D:/sz-mp-extensao-20261205`, base
`dfc825024e` (staging local). Só o member-shell mudou. Members, Virada e Core: nada.

Commit da correção e dos testes: `c75092e07d`. Testes de
`member-shell/tests/multiplayer-routes.test.ts` escritos antes da correção: 3 reprovaram, os
outros são cobertura do que já funcionava. Depois da correção: 21 de 21.

| Achado | Teste | O que mudou |
| --- | --- | --- |
| 1. Toda recusa do canônico fora da lista virava 503 `SERVICE_UNAVAILABLE` | "o canônico que recusa por um motivo da pessoa segue com o código certo nos dois caminhos" (reprovou: 503 no lugar de 409) | `CANONICAL_REFUSALS_AS_GIVEN`: 401 `UNAUTHORIZED`, 403 `FORBIDDEN`/`ACCESS_DENIED`, 410 `LEARNER_PROFILE_REMOVED`, 429 `TOO_MANY_REQUESTS` e 409 `STUDIO_STORAGE_PROTOCOL_REQUIRED` saem com o status e o código do Members, sem `retry-after`. É o que a baixa V1 já faz (`passthrough`). Só o resto (fora do ar, fora do contrato, leitura expirada) continua 503. |
| 2a. `CREATION_SOURCE_MIGRATING` depois do 404 do V1 virava 404 definitivo | "a pausa da virada no canônico fecha temporária nos dois caminhos" (reprovou: 404 no lugar de 503) | 503 `CREATION_SOURCE_MIGRATING` com o `retry-after` da virada, nos dois caminhos. Depois do aviso `canonical_subject` ele já era 503, mas com `SERVICE_UNAVAILABLE`: agora os dois caminhos usam o mesmo código. |
| 2b. Sessão sem ator e canônico 403/410 viravam 403 depois do 404 do V1 | o mesmo teste do achado 1 (os dois caminhos) e o do achado 3 | Decisão: **o 403/410 fica, sem voltar ao 404**. Explicação abaixo. |
| 3. Em `legacy`/`migrating`, a sessão de suporte abria a cópia V1 | "a sessão que não fala por si (suporte, crachá, sem ator) não abre sala por caminho nenhum" (reprovou: 201 no lugar de 403) | Confirmado: `legacyCopy` não chamava `learningDeliveryActor`. A borda só barra o suporte em **modo leitura** nos POST (`impersonation-write.stage.ts`). O modo escrita passava e criava a sala com a cópia V1. Agora o `rooms.POST` exige o ator da entrega logo depois da conferência da equipe e responde 403 `FORBIDDEN` antes de ler o V1 ou o canônico. O teste cobre suporte em leitura e em escrita, suporte na área da criança, crachá e sessão sem SID regular, nos quatro caminhos: `legacy`, `migrating`, `canonical_subject` e 404 no V1. O `canonicalCopy` recebe o ator e não o recalcula. |
| 4. Testes que faltavam | ver abaixo | Só testes. |

Por que o 403/410 fica depois do 404 do V1 (2b):

- **Sessão sem ator:** a recusa vem antes de qualquer leitura. Ela não diz nada sobre o projeto,
  então não vaza que ele existe. Também é a mesma resposta nos dois caminhos. Um 404 afirmaria
  "não existe" sem ter olhado a conta nova, onde o projeto pode estar.
- **Canônico 403/410:** a recusa é sobre o sujeito (acesso negado, perfil removido), não sobre o
  projeto. O 404 do V1 só se mantém quando o Members diz onde o projeto não está: fora do canônico
  (`CREATION_REOPEN_REQUIRED`) ou ausente nele (`CREATION_NOT_FOUND`). Fora disso, o 404 seria uma
  resposta definitiva falsa. O 410 sai como 410 (`LEARNER_PROFILE_REMOVED`), e não mais como
  403 `FORBIDDEN`.

Testes novos (item 4), que passaram de primeira:

- 404 no V1 com o canônico fora do ar (502, 500 desconhecido) ou fora do contrato: 503
  `SERVICE_UNAVAILABLE`.
- Perfil (`learner_profile`), depois do 404 do V1 e depois de `canonical_subject`:
  - a leitura vai a `/members/internal/free-creations/learner/download` com `catalogAudience: kids`;
  - a origem sai com `audience: kids`;
  - as chaves assinadas ficam em `subject-creations/v1/learner_profile/creations/<perfil>/`.
- Chave de idempotência no canônico:
  - a mesma cópia repete a chave;
  - outra revisão, outro selo ou outra chave do navegador dão outra chave;
  - a chave do navegador nunca vai crua para a borda.
- `SAVED_PROJECT_UNREADABLE` e `SAVED_PROJECT_UNSEALED` separados, nos dois caminhos:
  - `UNSEALED` só sai para a cópia no formato antigo (chave numerada, sem selo);
  - a chave selada sem recibo é `UNREADABLE`, tanto no V1 quanto no canônico. A conferência recusa
    essa cópia, que não está no "formato antigo".
- `StudioStorageDownloadError` pelo canônico: chave selada sem recibo, e recibo com formato
  diferente do resumo (`formatVersion` 4 contra `projectFormat` 3). Os dois dão
  `SAVED_PROJECT_UNREADABLE`. A chave de outro sujeito (`NativeCreationReferenceError`) também.
- Sessão de suporte no caminho do 404 do V1: 403, sem ler o V1, sem o canônico e sem a borda.
- O teste antigo "fonte canônica incerta" agora confere que o 503 `SERVICE_UNAVAILABLE` não leva
  `retry-after`. O caso da pausa passou para o teste próprio.

Efeito para o Estúdio: o painel não tem texto para `CREATION_SOURCE_MIGRATING`, `TOO_MANY_REQUESTS`,
`UNAUTHORIZED`, `ACCESS_DENIED`, `LEARNER_PROFILE_REMOVED` nem `STUDIO_STORAGE_PROTOCOL_REQUIRED`.
Ele mostra `online.problem.other` com o código. O texto fica para um lote do Estúdio.

Biome limpo nos arquivos mexidos.

CI da revisão:

- CI focado `48521184737`: cancelado.
- CI completo `48521202277`, ref `qa/multiplayer-6-4b-revisao-a`, SHA
  `c75092e07d1cf6b0213ba93e55ee2d9b359f46fc`. Quando este recibo entrou, já estavam verdes:
  `typecheck-1`, `multiplayer-kernel`, `ci-demais`, `virada-browser`, `arquipelago`,
  `molda-cenarios-e2e`, `studio-e2e-firefox-webgl`, `studio-python-extensions`, `members-image`,
  `desktop-windows` e `studio-storage-macos`. Seguiam rodando `typecheck-0`, `typecheck-2`,
  `typecheck-3`, `ci-pacotes` (member-shell) e `ci-multiplayer`. Nenhuma falha até aí.

## Barreiras nas outras rotas e texto do painel (10/12/2026)

Branch `fix/multiplayer-sala-online-barreiras-20261210`, a partir da staging local `075fadf9bd`.

- BFF: entrar, ver o jogo (`/jogo`) e encerrar (`/fim`) passam pelo mesmo ponto de decisão do criar,
  `deliverySession()`. Quem não é da equipe recebe 404. Suporte (leitura ou escrita), suporte na área
  da criança, crachá e sessão sem o SID regular recebem 403 `FORBIDDEN` antes de ler o corpo ou
  chamar a borda. Os 15 testes novos (3 rotas × 5 sessões) reprovaram antes da correção (201) e
  passam depois. O teste do criar usa a mesma lista de sessões.
- Estúdio: `panelCopy.ts` ganhou texto para os seis códigos da revisão e para mais quatro que o teste
  novo achou no BFF: `FORBIDDEN`, `INVALID_INPUT`, `UPSTREAM_INCOMPATIBLE` e `CREATION_NOT_FOUND`
  (repassado do 404 do V1). Saiu `SAVED_PROJECT_SOURCE_PENDING`, que ninguém emite.
  `panelCopy.test.ts` lê o BFF pelo caminho e exige texto nas duas línguas para todo código que ele
  escreve. Só `CREATION_REOPEN_REQUIRED` fica de fora, porque o BFF só o lê. Antes do texto, o teste
  reprovou com os 10 códigos.
- Testes de um arquivo verdes: `multiplayer-routes.test.ts` (36), `panelCopy.test.ts` (2),
  `panel.test.tsx` (6) e `OnlineRoomSection.test.tsx` (3). Biome limpo nos quatro arquivos.
- CI focado `48537404198`: cancelado. CI completo `48537415971`, ref `qa/multiplayer-barreiras-a`,
  SHA `060c8f07ad522fe73590f2ddd9072e086f87f7b2`: verde por inteiro (`typecheck-0` a `-3`,
  `ci-estudio`, `ci-pacotes` com o member-shell, `ci-multiplayer` e os e2e). Só `deploy-staging`
  ficou de fora, como em toda ref `qa/**`.

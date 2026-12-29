# Etapas 5.1 e 5.2: quem abre sala e as chaves dos pais (MP-11, MP-14, MP-17), 11/12/2026

Lotes da Etapa 5 do plano do Multiplayer (direitos), depois do servidor online
([Etapa 6](ETAPA-6-6-replicas-20261210.md)). O desenho está em
[`2026-12-11-multiplayer-etapa5-direitos.md`](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md).
Ela aprovou as mudanças no Core da Etapa 5 ("sim, siga", 11/12): a pergunta S2S de direitos e as
duas chaves dos pais. A MP-16 (aparelho `studio-play`) passou para a Etapa 8, junto com o desktop.

- **Onde:** branch `feat/multiplayer-etapa5-2-chaves-pais-20261211`, na worktree
  `D:/sz-mp-servidor-20261207`, em cima da origin/staging `8b757b93cf`.
- **Commits:**
  - `cfeb27a004` (recibo da drenagem, da 6.6);
  - `7001d5830e` (plano);
  - `a046f043aa` (5.1);
  - `16331723c4` (correção da revisão 1);
  - `b735d36428` (5.2);
  - `da33792c74` (correção da revisão 2);
  - `0a702a1a69` (falsos e testes de banco do CI).

## O que funciona

### 5.1: o autor abre sala pela regra do editor

- **Contrato no Core:** `@sistemazero/core/multiplayer/hosting-decision`. Uma pergunta privada do
  Multiplayer ao Members, `POST /members/internal/multiplayer/hosting-decisions`.
  - Ela não passa pela borda pública e tem token exclusivo: `MEMBERS_MULTIPLAYER_HOSTING_TOKEN` no
    Members e `MP_MEMBERS_HOSTING_TOKEN` no Multiplayer.
  - A identidade viaja no corpo, com os `x-auth-*` que a borda deu ao Multiplayer. Um `x-auth-*` ou
    um `authorization` neste pedido é recusado.
- **A regra é a do editor:** o `FreeStudioAccessService` com `creation`, na linguagem do manifesto
  que o servidor compilou. Por isso nenhuma matrícula antiga muda e o Multiplayer não vira compra à
  parte.
  - O editor continua chamando `execute`, que não lê o fim da cobertura: as respostas e as falhas
    dele são as de antes.
- **Recusas:**
  - conta inativa;
  - suporte;
  - computador;
  - perfil que não é o autor;
  - Escola, pelo crachá ou pelo app `escola`.

  Os motivos do editor (produto, faixa, curso) viram um só, `editor_rights`, porque o erro do editor
  não tem código. A sala só não abre; o editor mostra o motivo exato.
- **Duas datas na resposta:**
  - **`accessEnd`** é o fim da UNIÃO das fontes que dão o Estúdio Completo, o `coverage` do
    `executeQualified`.
    - Matrícula antiga: o fim mais tardio entre as que cobrem a ref, ou sem fim se alguma não vence.
    - Perfil do modelo novo: a união das licenças, seguindo a renovação que começa no fim da atual
      (`chainedEnd`).
  - **`recheckAt`** é a próxima reconferência:
    - adulto anfitrião: 1 h;
    - criança: 5 min;
    - prévia da equipe: não reconfere.
- **No Multiplayer:**
  - `MembersHostingPolicy` atrás de `MP_HOSTING_POLICY=members`; o padrão continua `construction`.
  - A sala guarda as duas datas em `access_end` e `rights_recheck_at` (migration 0009), e a sala
    retomada as herda.
  - A `RightsWatch` reconfere no `recheckAt` e na janela de 60 s antes do fim, sempre com pelo
    menos 15 s entre tentativas.
  - No fim do direito, sem renovação confirmada, a sala acaba. Uma pergunta em andamento não adia
    esse fim.
  - Na reconferência, "indisponível" tenta de novo e a sala segue até o fim; "negado" fecha a sala.
  - Depois do fim, ninguém novo entra nem recebe o jogo da sala.
  - O Members fora do ar é indisponível, nunca liberado.
- **Lugares:** o anfitrião autorizado e a equipe. Os outros entram com os convites (5.3).

### 5.2: as chaves dos pais

- **Chaves no Core:** `multiplayerParticipate` e `multiplayerHost` em `core/parent-controls`,
  desligadas no padrão. Sem linha guardada, a criança não joga online.
- **Members:**
  - as colunas `multiplayer_participate` e `multiplayer_host` (migration 0319, gerada pelo
    drizzle-kit, `boolean not null default false`);
  - a gravação passa pelo `parseParentControlsPatch` do Core, como as outras chaves.
- **Na decisão:**
  - `participate` não pede licença: participar não é comprar;
  - na criança, hospedar pede a chave "hospedar" e participar pede a chave "participar", as duas
    antes do limite do dia (o mesmo tempo da área da criança). Os motivos são `guardian` e
    `daily_limit`;
  - o fim do direito da criança é o menor entre a cobertura, o tempo que resta hoje e 15 min de
    prova. Com o Members fora do ar, a sala dela acaba sozinha;
  - o adulto não tem chave.
- **Família:** a seção "Jogar com outras pessoas" na aba Limites, com os dois `LimitSwitch`, atrás
  de `MULTIPLAYER_FAMILY_CONTROLS=on`, lida no servidor. Fica desligada até a 5.3, porque o texto
  promete convite e saída em até 5 minutos.

## Revisões independentes

| Revisão | Achado | Severidade | Situação |
| --- | --- | --- | --- |
| 1 (5.1) | O `nextChangeAt` do perfil do modelo novo é a janela de leitura (~2 s): a criança não entraria na própria sala | alta | corrigido em `16331723c4` (`accessEnd` = união da cobertura) |
| 1 | O `nextChangeAt` da conta antiga é o 1º vencimento de qualquer matrícula: um presente de curso fecharia a partida | média | corrigido em `16331723c4` |
| 1 | A reconferência sem sessão não vê a conta suspensa; um prazo nulo nunca é reconferido | baixa/média | o prazo nulo agora reconfere (teto de 1 h). A conta suspensa fica para a 5.5 |
| 2 (5.2) | A renovação antecipada no modelo novo não continuava a cobertura | média | corrigido em `da33792c74` (`chainedEnd`) |
| 2 | Criança com licença vitalícia: com o Members fora do ar, a chave e o limite ficavam sem prazo | média | corrigido em `da33792c74` (fim da criança limitado) |
| 2 | O contrato S2S é estrito nos dois lados | baixa | registrado: o Members e o Multiplayer saem na mesma onda; um lado sozinho só deixa salas sem abrir |
| 2 | Salas de antes da 0009 | baixa | sem efeito: nunca houve sala na regra do editor, e as da construção têm `access_end` nulo |
| 2 | A flag só esconde a tela e o texto promete a conferência por lugar | baixa | registrado: a flag só liga depois da 5.3 |

Também foi conferido e está certo:
- o editor responde e falha como antes;
- os outros chamadores do `executeQualified` (as ferramentas livres, o Hub) só ganham o campo
  `coverage`;
- as migrations 0319 do Members e 0009 do Multiplayer têm `when` acima do anterior, `prevId`
  encadeado e SQL aditivo com default.

## Testes

- **Locais, um arquivo por processo, com Bun 1.3.11:**
  - Core: `hosting-decision` 4/4 e `parent-controls` 8/8.
  - Members:
    - `multiplayer-hosting` 14/14;
    - `multiplayer-hosting-coverage` 6/6, com a renovação encadeada, o buraco entre licenças, a
      alocação mais curta, a compra de outro produto e as fontes sobrepostas;
    - `studio-free-runtime` 28/28 e `studio-unlocks` 25/25;
    - `profile-scoped-access` 2/2, `access-check-clube` 9/9 e `family-tier-regression` 41/41;
    - `live-parent-controls` 3/3 e `school-e6` 18/18.
  - Multiplayer: `rights-watch` 8/8, `members-hosting-policy` 8/8, `http-api` 16/16 e
    `room-origin` 6/6.
  - Família: `child-limits` 14/14.
  - member-shell: `studio-python-publish` 97/97.
  - Tipos do Multiplayer limpos (código e testes).
- **Banco real, no CI:**
  - `multiplayer/tests/db/room-rights.test.ts`: o prazo nasce com a sala e chega à sala aberta; a
    renovação só pela dona e nunca no passado; depois do prazo, ninguém novo entra;
  - o teste de banco dos controles dos pais, com a 0319.
- **CI completo:**
  - `48749370104` (`da33792c74`) reprovou por falsos antigos do `FreeStudioAccessService` e por
    dois testes de banco. Os três foram corrigidos em `0a702a1a69`.
  - No mesmo CI, o e2e do Kids com escola caiu por rede externa (ETIMEDOUT num endereço do Google),
    depois de K1 a K7 passarem.
  - `48757638106` (`0a702a1a69`): **verde**, com 31 tarefas aprovadas e 1 pulada (a publicação, que não roda em ref de QA).

## Pendências

- **5.3:**
  - a conferência `participate` por lugar e a reconferência por lugar;
  - os convites e a moderação;
  - ligar `MULTIPLAYER_FAMILY_CONTROLS` na staging.
- **5.5:**
  - a prova da sessão e da conta no Auth na reconferência (conta suspensa);
  - o aviso imediato do Members ao Multiplayer quando uma chave muda;
  - tirar a trava `TEAM_ROLES` das rotas `/multiplayer/*`.
- **Na ativação na staging:** criar `MEMBERS_MULTIPLAYER_HOSTING_TOKEN` (32+ caracteres, exclusivo)
  e, no Multiplayer:
  - `MP_MEMBERS_HOSTING_TOKEN`: a referência ao token do Members;
  - `MP_MEMBERS_URL`: o endereço privado do Members;
  - `MP_HOSTING_POLICY=members`.

  Isso só depois de as declarações estarem na origin.

## Integração e ativação na staging (11/12/2026)

- **Integração:**
  - O merge `b69d4d98a5` (origin/staging `3e9f118f8c` mais o lote) foi enviado direto para a staging.
  - O CI dessa staging (`48764564070`) caiu só no e2e do Molda Cenários: o `packages.microsoft.com`
    respondeu 403 na instalação do navegador, um problema de infraestrutura do runner.
  - Não houve nova execução, porque já havia uma staging mais nova na fila: `b4998a4700`, da
    Faísca, que contém o lote. O CI dela (`48767178001`) ficou verde, 32 de 32, e publicou Members,
    Multiplayer, borda e apps em `b4998a4700`.
- **Variáveis:**
  - no Members, `MEMBERS_MULTIPLAYER_HOSTING_TOKEN` (48 caracteres, gerado e posto pela CLI
    `--stdin`, fora da transcrição);
  - no Multiplayer, `MP_MEMBERS_URL=http://${{members.RAILWAY_PRIVATE_DOMAIN}}:3004`,
    `MP_MEMBERS_HOSTING_TOKEN=${{members.MEMBERS_MULTIPLAYER_HOSTING_TOKEN}}` e
    `MP_HOSTING_POLICY=members`.
- **O deploy extra da `main` de novo:** mudar uma variável do serviço Multiplayer, que tem origem
  sem branch, fez o Railway publicar a cabeça da `main` (`16a89d7913`). Essa publicação falhou
  ("couldn't locate the dockerfile").
  - O serviço anterior seguiu no ar, mas sem as variáveis novas.
  - O commit da staging foi republicado pelo mesmo `serviceInstanceDeployV2` do CI (deploy
    `2eff670a`, SUCCESS), com as duas réplicas em `app.started`.
  - Mudança de variável nesses serviços (multiplayer, escola, institutions, ai) pede sempre a
    republicação do SHA da staging depois.
- **Prova de dentro do contêiner do Multiplayer**, pela rede privada:
  - a pergunta com o token certo e um autor inventado respondeu `200 {"allowed":false,"reason":"editor_rights"}`;
  - a mesma pergunta com um token errado respondeu `401`.
- **Na staging hoje:** a trava `TEAM_ROLES` da borda continua (só a equipe chega às rotas
  `/multiplayer/*`). A prévia da equipe abre sala sem prazo, como no editor. A seção da Família fica
  escondida até a 5.3.

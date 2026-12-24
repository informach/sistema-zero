# MP-28: regra de hospedagem sem transição, prévia e ligação na staging (24/12/2026)

Branch `feat/multiplayer-mp26-28-20261224`, código validado até `d788b04bfb`; CI completo no SHA final da branch
(ref `qa/multiplayer-mp26-28-20261224-c`; o commit deste recibo só acrescenta documentos).
Rodadas anteriores: run `51485805875` (ref sem sufixo, tipos reprovados e corrigidos em `e62c2711b7`
e `ad0a091a17`) e run `51491003032` (ref `-b`: tipos, `ci-pacotes`, `ci-banco`, `ci-multiplayer`
e `ci-demais` verdes; `ci-estudio` reprovou o código `PUBLICATION_CHANGED` sem texto no painel,
corrigido em `d788b04bfb`).

Decisão da dona (23/12/2026): não há pagantes reais nem legado a migrar; o Multiplayer nunca foi
para produção. Esta MP é só a prévia somente leitura e a ligação da regra na staging. Sem aviso,
sem transição, sem proposta comercial.

## Prévia (dry-run)

`bun --no-env-file scripts/multiplayer/preview-hosting-rule.ts` (o corpo mora em
`packages/members/scripts/preview-hosting-rule.ts`, para resolver as dependências do Members), com:

| Variável | O quê |
| --- | --- |
| `MP_PREVIEW_HUB_DATABASE_URL` | Leitura do schema `hub` (os posts de vitrine com jogo) |
| `MP_PREVIEW_MEMBERS_DATABASE_URL` | Leitura do schema `members` (matrículas, registro dos perfis, licenças) |
| `MP_PREVIEW_OUTPUT_DIRECTORY` | Onde gravar `previa-regra-hospedagem-<carimbo>.json` e `.md` (criação exclusiva) |
| `MP_PREVIEW_NOW` (opcional) | O instante da prévia; padrão: agora |

- As duas conexões abrem com `default_transaction_read_only`: o próprio Postgres recusa qualquer
  escrita. Nada é apagado, ninguém é avisado, nenhuma regra é ligada pelo comando.
- Roda a MESMA `HostedPlayService` do `/jogar`, com a regra ligada, sobre cada jogo do Mural, e lista
  por conta e por jogo: no ar, no ar na cauda (até T + 12 meses), adormeceria, ambíguo (sem fonte ou
  sem dono comprovado: sem prazo inventado) e fora do Mural, com as fontes, T e T + 12 meses. O JSON
  tem SHA-256 estável (mesma entrada, mesmo hash).
- Substitui o inventário da MP-10, que não está na staging (ficou na branch antiga com o financeiro
  V2, conforme a Etapa 5): a prova do dono aqui é o post visível do Hub mais o registro dos perfis.
- Prova: `packages/members/tests/unit/hosting-rule-preview.test.ts` (2 aprovados, 0 falhas).

## Nada é apagado

Jogo adormecido devolve 403 `STUDIO_PLAY_DORMANT` no `/jogar` e nos outros caminhos que executam.
Publicação, revisões, capa, post e endereço não mudam (nenhum caminho da regra escreve). Renovar
(uma fonte nova cobrindo o autor) devolve o jogo igual, no mesmo link e no mesmo hash
(`hosted-play.test.ts`: "renovar depois de adormecer acorda o mesmo jogo"; Members: "renovar acorda o
mesmo jogo, no mesmo endereço").

## Ligação na staging

`hostedPlayRuleMode` (Core) só liga a regra com as DUAS condições: o Railway chama o ambiente
exatamente de `staging` (`RAILWAY_ENVIRONMENT_NAME`, que o próprio Railway põe) E a chave
`MULTIPLAYER_HOSTED_PLAY_RULE` vale exatamente `enforced`. Members e BFF (Família e Kids) usam a
mesma função. Sem a chave, com `observed`, em produção (MP-62, parada) e no computador local, a
regra fica OBSERVADA: a resposta diz o que aconteceria e nada muda para quem joga.

A chave está declarada em `.railway/variables.ts` (staging do `members`, `community` e
`community-kids`) e foi criada no painel com `observed`. Assim o código entra na staging sem mudar
o que os jogos fazem, como manda o subplano: a dona vê a prévia antes de ligar.

### Prévia dentro do Members de staging

A imagem do Members inclui o comando e sua implementação. Abra a sessão interna do serviço
em staging e confirme que `MULTIPLAYER_HOSTED_PLAY_RULE` continua em `observed`. Use as
conexões autorizadas para leitura dos esquemas `hub` e `members` nas variáveis
`MP_PREVIEW_HUB_DATABASE_URL` e `MP_PREVIEW_MEMBERS_DATABASE_URL`. Se o usuário do serviço
já tiver leitura nos dois esquemas do mesmo banco, as duas podem apontar para a mesma conexão.
Não é preciso expor o Postgres publicamente.

Na raiz da aplicação, execute o comando abaixo. O diretório privado recebe os relatórios
com identificadores de contas e jogos. Compartilhe somente os totais para a decisão.

```sh
MP_PREVIEW_OUTPUT_DIRECTORY="$(mktemp -d)" bun --no-env-file scripts/multiplayer/preview-hosting-rule.ts
```

A prévia não ativa a regra. Uma eventual mudança para `enforced` depende da avaliação
do resultado pela responsável e da decisão explícita para os três serviços de staging.

### Resultado da prévia na staging e ligação (24/12/2026)

Rodada às ~09h dentro do Members da staging (`railway ssh`, conexões só leitura pelo
`DATABASE_URL` do próprio serviço), com o código da origin/staging `c9ac7a4d74` publicado:

| Situação | Jogos |
| --- | --- |
| No ar | 12 |
| No ar, na cauda dos 12 meses | 0 |
| Adormeceria | 0 |
| Ambíguo (sem fonte ou dono não comprovado; continua no ar) | 9 |
| Fora do Mural | 0 |

21 jogos do Mural, de 5 contas. SHA-256 do relatório:
`5002e3f0d023f5e90e46fc71016b484608bed2feb89168d85bf99f0d24708596`. Os identificadores ficaram só
no relatório dentro do serviço; aqui, só os totais.

A dona viu a prévia e decidiu ligar ("sim"): `MULTIPLAYER_HOSTED_PLAY_RULE=enforced` no `members`,
`community` e `community-kids` da staging, valendo a partir do deploy seguinte. Produção segue
parada (MP-62).

## Decisões tomadas pela recomendação

1. A regra só liga na staging com a chave `MULTIPLAYER_HOSTED_PLAY_RULE=enforced` (criada como `observed`), para a dona ver a prévia antes; fora da staging, sempre observada. (O agente tinha ligado só pelo nome do ambiente; mudei na integração, porque o plano pede a prévia antes de ligar e o banco da staging não tem acesso público para rodá-la antes.)
2. A prévia é um script que lê os bancos (em vez de uma rota nova), com sessão somente leitura.
3. "Ambíguo" agrupa sem fonte e sem dono comprovado; continua no ar.

## O que ficou de mentira nos ensaios

- A prévia só rodou sobre dados sintéticos (o teste). Não houve Postgres local nesta máquina; o
  carregamento do comando foi conferido (ele falha só na conexão, como esperado).

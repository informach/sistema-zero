# Virada da regra de hospedagem dos jogos publicados no Mural (MP-61)

Runbook da migração real e critérios de go/no-go. Ensaiado na MP-61 (27/12/2026); recibo do ensaio
em [`docs/qa/multiplayer/ensaio-legado.md`](../../qa/multiplayer/ensaio-legado.md).

## O que é esta migração

O "legado" aqui são os **jogos individuais já publicados no Mural**. A regra de hospedagem
(MP-26 a MP-28) diz: o jogo publicado fica no ar enquanto uma fonte do autor (matrícula do Estúdio
Completo ou licença do perfil) vale e por mais 12 meses de calendário depois do fim dela (T + 12
meses). Depois disso ele adormece: fonte, capa, publicação e endereço ficam guardados e voltam
iguais (mesmo hash, mesma URL) quando uma fonte nova cobre o autor. O Multiplayer nunca foi para
produção: não há sala, publicação nem direito multiplayer a migrar.

A regra **não grava nada**. A `HostedPlayService` do Members decide a cada pedido, com as fontes de
agora. Por isso a migração é só a **virada** de `observed` (a resposta diz o que aconteceria e o
jogo continua aberto) para `enforced` (o jogo que passou de T + 12 meses responde
`STUDIO_PLAY_DORMANT`). Não há backfill, não há linha nova, não há outbox, nada é apagado.

O cuidado da migração é a decisão: a dona aprova um retrato (prévia e plano com hash) e a virada só
acontece enquanto esse retrato continua verdadeiro.

| Peça | Onde |
| --- | --- |
| Regra e prévia (MP-28) | `packages/members/src/application/studio/{hosted-play.service,hosting-rule-preview}.ts`; comando `scripts/multiplayer/preview-hosting-rule.ts` |
| Plano, conferência por lote e liberação da virada (MP-61) | `packages/members/src/application/studio/hosting-rule-migration.ts`; comando `scripts/multiplayer/hosting-rule-migration.ts` (`plano` e `conferir`) |
| Leituras somente leitura (Hub e Members) | `packages/members/scripts/hosting-rule-sources.ts` |
| Ensaio integral | `scripts/multiplayer/rehearse-migration.ts`; prova no CI: `packages/members/tests/db/hosting-rule-migration-rehearsal.test.ts` (passo "Testes DB members", job `ci-banco`) |
| Onde a regra liga | `hostedPlayRuleMode` (Core): só com `RAILWAY_ENVIRONMENT_NAME=staging` e `MULTIPLAYER_HOSTED_PLAY_RULE=enforced` |

## Situação em 27/12/2026

- **Staging:** a regra está ligada (`enforced`) desde 24/12/2026, depois da prévia mostrada à dona
  (21 jogos de 5 contas: 12 no ar, 9 ambíguos, nenhum adormeceria).
- **Produção:** parada por decisão da dona (MP-62). O código mantém a regra observada em produção
  mesmo com a variável ligada. Liberar a produção é uma mudança de código da MP-62.
- **Clientes:** não há pagantes reais (só a dona e a família dela, em teste; as crianças são
  testadoras convidadas). Não há transição comercial nem aviso: a regra entra direto. A comunicação
  ao responsável está preparada abaixo e não foi enviada.

## Plano

Um plano é a prévia da MP-28 cortada em lotes (padrão 25 jogos), com:

- por jogo: público, estado com a regra ligada (`no-ar`, `no-ar-na-cauda`, `adormeceria`,
  `ambiguo`, `fora-do-mural`), a classe e a impressão digital (SHA-256 do dono, das fontes, do
  estado, de T e de T + 12 meses que a prévia viu);
- as classes: **fonte conhecida** (dono comprovado e alguma fonte, existe T), **órfão** (dono não
  comprovado: perfil fora do registro ou conta do post divergente), **ambíguo** (dono comprovado e
  nenhuma fonte até hoje) e **fora do Mural** (post não visível). Órfão e ambíguo não têm T, nunca
  recebem prazo inventado e continuam no ar; vão para revisão humana;
- o hash do plano (SHA-256 do corpo canônico). Mesma leitura e mesmo tamanho de lote dão o mesmo
  hash.

Conferir um lote relê agora os jogos dele (pelas mesmas leituras e a mesma conta da prévia) e
compara as impressões. Igual: grava o recibo do lote (ou renova o horário dele). Diferente em
qualquer jogo (dono, fonte, estado no Mural ou T + 12 meses que passou): `PLAN_STALE`, o recibo
antigo do lote é tirado e é preciso um plano novo. A virada só está liberada com **todos os lotes
do mesmo plano conferidos há menos de uma hora**.

Os recibos ficam no livro do operador (arquivos `<pasta>/<hash do plano>/lote-NNNN.json`), fora
do banco. A prévia, o plano e os recibos têm identificadores de contas e jogos: ficam na pasta
privada dentro do serviço. Para fora, só totais e hashes (ver a
[privacidade e retenção](privacidade-retencao.md)).

## Passo a passo da migração real

Valem para o ambiente que vai virar. Hoje só a staging pode virar; a produção espera a MP-62.

1. **Ensaio no CI do SHA a promover.** O job `ci-banco` do CI completo roda o ensaio integral
   (`hosting-rule-migration-rehearsal.test.ts`) com o Postgres real e descartável. Verde e com as
   medições dentro dos critérios abaixo. Para repetir num Postgres local:

   ```sh
   MP_REHEARSAL_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/postgres \
   MP_REHEARSAL_OUTPUT_DIRECTORY=./.cache/mp61 \
     bun --no-env-file scripts/multiplayer/rehearse-migration.ts
   ```

   O comando só aceita Postgres de loopback, cria um banco `mp61_ensaio_*`, aplica o histórico real
   do Members e do Hub, semeia a cópia representativa e apaga o banco no fim.

2. **Conferir a variável antes.** `MULTIPLAYER_HOSTED_PLAY_RULE` existe nos três serviços do
   ambiente (`members`, `community`, `community-kids`) e vale `observed`.

3. **Prévia e plano**, dentro do serviço `members` do ambiente (sessão interna do Railway), com a
   conexão do próprio serviço. As conexões abrem com `default_transaction_read_only`: o Postgres
   recusa qualquer escrita.

   ```sh
   D="$(mktemp -d)"
   MP_PREVIEW_HUB_DATABASE_URL="$DATABASE_URL" MP_PREVIEW_MEMBERS_DATABASE_URL="$DATABASE_URL" \
   MP_PREVIEW_OUTPUT_DIRECTORY="$D" \
     bun --no-env-file scripts/multiplayer/hosting-rule-migration.ts plano
   ```

   O terminal mostra o hash do plano, o hash da prévia e os totais por classe.

4. **Aprovação.** A dona vê os totais (por estado e por classe) e aprova o plano **pelo hash**. A
   aprovação é registrada no recibo da virada (data, hash do plano, hash da prévia, totais). Cada
   jogo que adormeceria tem T e T + 12 meses no plano; os órfãos e ambíguos são revistos e ficam no
   ar.

5. **Conferência final**, no máximo uma hora antes da virada:

   ```sh
   MP_PREVIEW_HUB_DATABASE_URL="$DATABASE_URL" MP_PREVIEW_MEMBERS_DATABASE_URL="$DATABASE_URL" \
   MP_MIGRATION_PLAN_FILE="$(ls "$D"/plano-regra-hospedagem-*.json)" \
   MP_MIGRATION_LEDGER_DIRECTORY="$D/livro" \
     bun --no-env-file scripts/multiplayer/hosting-rule-migration.ts conferir
   ```

   Cada lote imprime uma linha (`conferido`, `jaConferido`, recibo e duração); a última diz se a
   virada está liberada. Código 1 = algum lote saiu `PLAN_STALE`: volte ao passo 3 e aprove o plano
   novo. Repetir a conferência não muda nada (segunda passagem idempotente) e só renova o horário
   dos recibos.

6. **Virada.** Com `viradaLiberada.ready = true`: `MULTIPLAYER_HOSTED_PLAY_RULE=enforced` nos três
   serviços do ambiente e um deploy de cada. Não é preciso pausar o Mural nem nenhuma escrita (ver
   o ensaio): a regra decide a cada pedido com as fontes de agora, e a conferência só lê.

7. **Conferência depois da virada.** Rodar a prévia de novo (passo 3, só `plano`): os jogos
   `adormeceria` são os mesmos do plano aprovado (mesmo número, mesmos jogos). O plano não soma o
   pacote da Família do adulto (o script não fala com o Auth): um jogo de adulto listado como
   "adormeceria" pode continuar abrindo no `/jogar` por causa do pacote. É o lado seguro; anote no
   recibo. Abrir um jogo de
   cada estado: o adormecido responde `STUDIO_PLAY_DORMANT` e continua com capa e endereço no Mural;
   os outros abrem. Os registros do Members não mostram aumento de `HOSTED_PLAY_UNAVAILABLE`.

8. **Recibo da virada** em `docs/qa/multiplayer/`, sem credencial e sem identificadores: data, SHA
   do código, hash do plano e da prévia, totais e o resultado do passo 7.

### Voltar atrás

- **Um lote, antes da virada:** apagar o recibo dele no livro (`lote-NNNN.json`); a virada deixa de
  estar liberada até conferir de novo. Conferir de novo o mesmo plano dá o mesmo recibo.
- **A virada:** `MULTIPLAYER_HOSTED_PLAY_RULE=observed` nos três serviços e um deploy de cada. Como
  a regra não escreve, não há dado a restaurar: no ensaio, a resposta com a regra desligada depois
  da volta foi idêntica à de antes, e as fotos de todas as tabelas do `hub` e do `members` ficaram
  iguais.
- **Um jogo adormecido por engano:** a fonte do autor é o que decide; corrigir a fonte (por exemplo,
  a matrícula do Estúdio Completo) acorda o mesmo jogo no mesmo endereço, sem mexer no jogo.

## Critérios de go/no-go

**Go** só com todos:

1. O ensaio do CI completo do SHA a promover passou, com: fotos de todas as tabelas iguais antes e
   depois; zero trava mais forte que leitura (`AccessShareLock`) nas conexões da virada; zero sessão
   esperando trava; escritas do Mural feitas durante a conferência sem espera; outboxes do mesmo
   tamanho; adormecidos com a regra ligada iguais ao plano; volta atrás idêntica; `PLAN_STALE` no
   dono mudado depois do plano; segunda passagem idempotente.
2. O plano foi aprovado pela dona pelo hash, e a prévia dele é a do mesmo ambiente.
3. A conferência final de todos os lotes desse plano saiu sem `PLAN_STALE` há menos de uma hora
   (`viradaLiberada.ready = true`).
4. Nenhum órfão ou ambíguo aparece como `adormeceria` (o código garante; conferir nos totais).
5. A variável existe e está `observed` nos três serviços, e o caminho de volta (passo "Voltar
   atrás") está à mão.
6. **Produção:** a MP-62 liberou `hostedPlayRuleMode` em produção e a dona pediu a virada lá.
7. **Clientes:** se houver cliente pagante antes da abertura, a comunicação abaixo foi aprovada,
   recebeu as datas absolutas e foi enviada antes da data de ativação. Hoje não há: o critério não
   se aplica.

**No-go** (não virar, ou voltar atrás se já virou):

- qualquer `PLAN_STALE` na conferência final;
- ensaio reprovado ou não rodado no SHA a promover;
- depois da virada, algum jogo adormecido fora do plano aprovado, ou aumento de
  `HOSTED_PLAY_UNAVAILABLE` (Hub ou registro fora do ar);
- produção sem a liberação da MP-62 (estado de hoje: **no-go em produção**).

## Comunicação ao responsável (preparada, não enviada)

Decisão da dona (23/12/2026 e 27/12/2026): não há pagantes reais, então nada é enviado e a regra
entra direto. O texto abaixo fica pronto **só para o caso de haver clientes antes da abertura**. As
datas entre colchetes são absolutas e definidas na abertura. Nenhuma ferramenta enviou ou agendou
este texto.

Versões em vigor quando o texto for usado:

| Documento | Versão | Onde |
| --- | --- | --- |
| Política de hospedagem dos jogos publicados | 1 (rascunho de 27/12/2026, a publicar na abertura) | seção abaixo |
| Política de hospedagem no código | `HOSTING_POLICY_VERSION = 7` | `packages/core/src/multiplayer/hosting-policy.ts` |
| Plano aprovado da virada | hash do plano do passo 4 | recibo da virada |

### Texto da mensagem

> **Assunto:** Os jogos publicados no Mural e o tempo que eles ficam no ar
>
> Olá, [nome do responsável].
>
> A partir de [data da ativação], os jogos publicados no Mural dos Criadores pela sua conta seguem
> uma regra de hospedagem.
>
> Enquanto o Estúdio Completo estiver valendo para quem criou o jogo, ele fica no ar. Quando o
> Estúdio Completo acabar, o jogo continua no ar por mais 12 meses. Depois disso, ele fica guardado:
> nada é apagado. A fonte, a capa e o endereço continuam com vocês, e o jogo volta igual, no mesmo
> endereço, quando o Estúdio Completo voltar a valer.
>
> Quem tem o Estúdio Completo valendo hoje não perde nada: os 12 meses só começam a contar quando
> ele acabar.
>
> Na sua conta hoje: [número] jogos no ar. [Se houver: [número] jogos ficam no ar até [data
> absoluta de T + 12 meses], se o Estúdio Completo não for renovado antes.]
>
> A regra completa está na Política de hospedagem dos jogos publicados, versão 1, de [data de
> publicação]: [endereço da política].
>
> Qualquer dúvida, é só responder esta mensagem.

### Política de hospedagem dos jogos publicados (versão 1, rascunho)

1. O jogo individual publicado no Mural fica no ar enquanto uma fonte do Estúdio Completo de quem o
   criou estiver valendo (matrícula, assinatura ou licença do perfil).
2. Quando a última fonte acaba (data T), o jogo continua no ar até T + 12 meses de calendário.
3. Depois de T + 12 meses o jogo fica guardado: não abre para jogar, mas a fonte, a capa, a
   publicação e o endereço não são apagados.
4. Uma fonte nova que cubra quem criou o jogo traz o jogo de volta igual, no mesmo endereço.
5. Jogo sem fonte comprovada ou sem dono comprovado não recebe prazo: continua como está até a
   equipe revisar.
6. Esta política não muda o prazo de nenhuma compra já feita: a contagem só começa no fim dela.

## Depende da MP-62

- Liberar `hostedPlayRuleMode` em produção (hoje observada sempre) e a variável nos três serviços
  de produção.
- Levar à produção as imagens do Members com os comandos `preview-hosting-rule.ts` e
  `hosting-rule-migration.ts` (o Dockerfile do Members já copia os dois).
- Rodar os passos 3 a 8 em produção, com a decisão da dona.

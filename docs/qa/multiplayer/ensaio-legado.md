# MP-61: ensaio integral da virada da regra de hospedagem (27/12/2026)

- **Onde:** worktree `D:/sz-mp61-20261227`, branch `feat/multiplayer-mp61-ensaio-20261227`, a
  partir da origin/staging `30bd0702bf`, com a origin/staging juntada em `81af2bcec4`.
- **Plano:** MP-61 em
  [`08-operacao-qualidade-e-entrega.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/08-operacao-qualidade-e-entrega.md).
- **Runbook e go/no-go:** [`docs/operacao/multiplayer/migracao.md`](../../operacao/multiplayer/migracao.md).
- **Nada foi feito na staging nem na produção.** Nenhum Railway, nenhum banco remoto, nenhuma
  mensagem enviada. O ensaio rodou só no Postgres descartável do CI.

## Decisões da dona que mudam o texto do plano

- O "legado" são os **jogos individuais já publicados no Mural** (hospedagem T + 12 meses). O
  Multiplayer nunca foi para produção: não há legado multiplayer.
- **Não há pagantes reais** (só a dona e a família dela, em teste; as crianças são testadoras
  convidadas). Sem transição comercial e sem aviso: a regra entra direto. A comunicação ao
  responsável ficou preparada no runbook e não foi enviada; só seria usada se houvesse clientes
  antes da abertura. Nada de ninguém é apagado.
- **Produção parada** (MP-62).

## Levantamento (antes de escrever)

| O que o plano pede | O que já existia | O que a MP-61 fez |
| --- | --- | --- |
| Verificadores MP-10/28 | O inventário da MP-10 não está na staging (ficou na branch do financeiro V2). A MP-28 tem a prévia somente leitura (`hosting-rule-preview.ts` + `scripts/preview-hosting-rule.ts`), que roda a mesma `HostedPlayService` do `/jogar`. | As leituras da prévia viraram `packages/members/scripts/hosting-rule-sources.ts`, usadas pela prévia, pelo plano e pelo ensaio (nada duplicado). |
| Plano hashado e lote recusado com plano velho | A prévia tem SHA-256 estável, mas nada aplicava lote. A regra não grava nada (decide a cada pedido). | `hosting-rule-migration.ts`: plano em lotes com a impressão digital de cada jogo; conferir um lote relê e devolve `PLAN_STALE` se algo mudou; a virada só fica liberada com todos os lotes do mesmo plano conferidos na última hora. |
| `studioHosting` e T + 12 meses | `resolveHostedPlayRule` (Core) e `hostedPlayRuleMode` (só a staging liga). | Reusados sem mudança. Nenhuma mudança no Core. |
| Migration de banco | Não se aplica: a virada não escreve. | Nenhuma migration nova. |

## Teste do plano alterado

`packages/members/tests/unit/hosting-rule-migration.test.ts`, com o teste do plano
(`'hash diferente exige novo plano, não aplica lote antigo'`, `migrationPlanFixture`,
`changeOwnershipAfterPlan`, `apply` → `{ applied: false, code: 'PLAN_STALE' }`) e mais cinco:
mudança depois do recibo, classes, segunda passagem e liberação da virada (inclusive conferência
velha), voltar atrás um lote, plano adulterado e lote inexistente.

- **Antes (vermelho):** sem o módulo, `Cannot find module ... hosting-rule-migration` (0 aprovados,
  1 falha). Contraprova semântica: com a comparação das impressões desligada, os dois testes de
  `PLAN_STALE` reprovam (4 aprovados, 2 falhas).
- **Depois (verde):** 6 aprovados, 0 falhas, 29 asserções (local, Bun 1.3.11). O teste da prévia da
  MP-28 continua verde (2 aprovados) depois da extração das leituras.

## O ensaio

`packages/members/tests/db/hosting-rule-migration-rehearsal.test.ts` chama o mesmo ensaio do
comando `scripts/multiplayer/rehearse-migration.ts`. No CI completo (job `ci-banco`, passo "Testes
DB members", com `ACCESS_RIGHTS_TEST_REQUIRED=1`, então não pula calado) ele cria um banco novo
`mp61_ensaio_*`, aplica o histórico real do Members e do Hub, semeia a cópia, ensaia e apaga o
banco. 5 aprovados, 0 falhas.

### A cópia (representativa e anonimizada)

Gerada, com ids derivados de rótulos (`rehearsalId`), sem nenhum dado real. Núcleo com a forma da
prévia da staging de 24/12/2026 (12 no ar e 9 ambíguos) mais os casos que a staging ainda não tem,
e 200 jogos a mais para medir duração e travas:

| Caso no núcleo (27 jogos) | Jogos |
| --- | --- |
| No ar: família com o Estúdio sem fim (2 crianças, um post antigo sem conta), adulto sem fim, família com fim em 6 meses | 12 |
| Na cauda (a fonte acabou há 3 meses) | 2 |
| Adormeceria (acabou há 14 meses) | 2 |
| Ambíguo: dono comprovado sem fonte (criança e adulto) | 6 |
| Órfão: perfil fora do registro (2) e conta do post divergente do registro (1) | 3 |
| Fora do Mural (oculto e pendente) | 2 |

Total: 227 jogos em 47 contas, 45 compras (matrículas do Estúdio Completo), capas e endereços em
todos os posts.

### Resultado (run `52168922523`, SHA `81af2bcec4`, instante do ensaio fixado em 2027-03-01T12:00Z)

| Medida | Resultado |
| --- | --- |
| Plano | `5cc32f369a3e89a60b22822356e35d0b458a09b63f82928cf19a300c57972f55`, da prévia `0163a2303658f987248bc850b6666351a57284029fac5b72dff6860f530db7e0`; 23 lotes de 10; replanejar deu o mesmo hash |
| Estados com a regra ligada | 212 no ar, 2 na cauda, 2 adormeceriam, 9 ambíguos, 2 fora do Mural |
| Classes | 216 fonte conhecida, 3 órfãos, 6 ambíguos, 2 fora do Mural |
| Duração por lote (10 jogos) | 66,6 e 79,3 ms na primeira passagem; recomeço dos 23 lotes em 1.570 ms; segunda passagem em 1.510 ms |
| Travas das conexões da virada | até 26 travas de leitura (`AccessShareLock`, tabelas e índices); **0** mais fortes (1.136 amostras) |
| Sessões esperando trava | **0** durante toda a conferência |
| Escritas do Mural ao mesmo tempo | 1.727 (post novo no Hub e jogadas nos mesmos jogos que a conferência lia): p50 0,5 ms, p99 5,2 ms, máximo 21,2 ms |
| Outboxes (7 tabelas `*outbox*`/`*_events` do Hub e do Members) | 0 linhas antes e 0 depois: a virada não gera evento, não há atraso de outbox a medir |
| Pausar escritas | **Nenhuma** pausa necessária, nem do Mural nem das escritas afetadas: a conferência só lê, e a escrita afetada (mudança de dono ou de fonte) é pega pelo `PLAN_STALE` |
| Interrupção | o processo morreu no lote 2, depois de reler e antes do recibo: nenhum recibo do lote 2 |
| Recomeço | 2 lotes reconhecidos como já conferidos (relidos), 21 conferidos |
| Segunda passagem | 23 de 23 já conferidos, mesmos recibos (idempotente) |
| Virada (`enforced`) | 2 adormecidos, exatamente os 2 do plano (`STUDIO_PLAY_DORMANT`); desligada (`observed`), 225 de 225 visíveis abrem |
| Voltar atrás um lote | recibo tirado, virada bloqueada sem ele, conferir de novo deu o mesmo recibo |
| Voltar atrás a virada | com a regra desligada, as 225 respostas iguais às de antes |
| Plano vencido | dono de um jogo mudado depois do plano: `PLAN_STALE` (1 jogo), virada bloqueada, plano novo com outro hash (4 órfãos); desfeita a mudança, o lote volta a conferir |
| Fotos antes e depois | 360 tabelas dos esquemas `hub` e `members` (linhas e md5 do conteúdo) iguais: `100f14167daa37571fa0e731cd4b83f0c0180d510fb7f5dd9f5d46a25418a74c` |
| Fontes, capas e endereços | 227 jogos: `a7cb14abe3dcd21629893c7f233b7f98ba27987e019738e7a97fe52932332dd7` antes e depois |
| Compras | 45 matrículas: `a6ce5f771352204c2eaf6245ff02991b4d8022efc238030fd09b38c842bed775` antes e depois |
| Duração total do ensaio | 9,1 s (fora a criação e a migração do banco) |

Leitura: com 7 ms por jogo, a staging de hoje (21 jogos) confere em menos de 1 s; 10 mil jogos
levariam perto de 70 s, sem travar nada além de leitura.

### Limpeza

O banco `mp61_ensaio_*` é apagado no fim (`drop database ... with (force)`), a pasta do livro é
apagada, e os posts e jogadas que o ensaio escreveu no Mural são desfeitos antes da foto final
(a foto prova que nada sobrou).

## O que ficou de mentira no ensaio

- A cópia é gerada: tem a forma da staging, não os dados dela. A prévia real da staging (21 jogos,
  5 contas) foi rodada na MP-28; o plano e a conferência sobre a staging ficam para a dona rodar
  (comando no relatório desta entrega e no runbook).
- O Auth não entra: o pacote da Família do adulto não soma fontes no plano nem na conferência
  (igual à prévia da MP-28). No `/jogar`, com o Auth, um adulto pode ter mais fontes que o plano
  mostra. O erro só vai para o lado seguro: o plano pode listar como "adormeceria" um jogo de
  adulto que o `/jogar` mantém no ar, nunca o contrário (o passo 7 do runbook trata isso).
- As outboxes estavam vazias na cópia: o ensaio prova que a virada não escreve em nenhuma, não o
  atraso de uma outbox cheia (que não se aplica, porque nada é enfileirado).
- A virada foi exercitada pela `HostedPlayService` com `enforced`/`observed`, não por deploy com a
  variável: o deploy é o passo 6 do runbook, no ambiente.

## Depende da MP-62

Liberar `hostedPlayRuleMode` em produção, levar as imagens com os comandos, rodar os passos 3 a 8
do runbook em produção com a decisão da dona e registrar o recibo da virada.

## Decisões tomadas pela recomendação

1. A "migração" é a virada `observed` → `enforced`, sem gravar nada no banco: a regra já decide a
   cada pedido, e criar tabela ou backfill seria inventar estado que ninguém lê. O plano com hash
   protege a decisão (o retrato aprovado).
2. Os recibos dos lotes ficam em arquivos do operador, fora do banco, para que plano e conferência
   rodem com conexões somente leitura também em produção.
3. A virada só fica liberada com todos os lotes conferidos há menos de uma hora; repetir a
   conferência renova o horário sem mudar o recibo.
4. "Órfão" é o jogo sem dono comprovado (perfil fora do registro ou conta divergente); "ambíguo" é
   o dono comprovado sem fonte. Os dois continuam no ar e vão para revisão humana.
5. O ensaio usa a variável de banco dos direitos (`ACCESS_RIGHTS_TEST_DATABASE_URL`), obrigatória no
   passo do CI, para não pular calado; cria e apaga o próprio banco.
6. A comunicação preparada leva a "Política de hospedagem dos jogos publicados, versão 1" como
   rascunho no runbook, presa à `HOSTING_POLICY_VERSION = 7` do código e ao hash do plano aprovado.

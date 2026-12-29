# Etapa 5.5c: aviso imediato do Members e do Auth às salas (MP-25), 21/12/2026

Este lote faz parte da Etapa 5 do Multiplayer (direitos), seção 5.5 de
[`2026-12-11-multiplayer-etapa5-direitos.md`](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md).
Vem depois da 5.5b ([`ETAPA-5-5b-reconferencia-com-prova-20261221.md`](ETAPA-5-5b-reconferencia-com-prova-20261221.md)).

- **Onde:** branch `feat/multiplayer-etapa5-5c-aviso-20261221` e worktree `D:/sz-mp-servidor-20261207`.
- **Commits:** `ad8adb98a4` (o lote) e o commit deste recibo (correções da revisão).
- **Core, aprovado por ela em 21/12:** `core/multiplayer/profile-revocation` (contrato e o envio que
  nunca trava quem grava).

## O que funciona

- **Quem avisa**, sempre depois de a mudança estar gravada, sem esperar nem falhar a ação:
  - Members: chaves dos pais (`ParentControlsService.save`) e matrícula revogada ou vencida pelo
    webhook ou pelo Admin (`onToolOwnershipInvalidated`);
  - Auth: conta suspensa ou bloqueada (`UpdateUserService`), perfil arquivado
    (`ArchiveProfileService`) e guarda retirada (`GuardianService.revokeCompanion`, pela criança e
    pela conta de quem perdeu a guarda).
- **O Multiplayer** recebe em `POST /internal/v1/revocations`, com o token próprio
  `MP_REVOCATION_TOKEN` (o token interno entre os nós não serve; sem o token, a rota não existe):
  - acha as salas abertas ou voltando da conta ou com lugar dessas pessoas (pela sessão gravada);
  - grava "reconferir agora" no prazo guardado delas (a sala que volta em outro nó reconfere ao
    abrir);
  - manda o nó dono de cada sala viva reconferir na hora, de 8 em 8 salas; o repasse que falha
    (nó antigo, token divergente) fica no registro e não conta como avisado.
- **A sala** (`recheckNow` → `RightsWatch.demand`) reconfere os direitos do autor e os lugares
  citados; aviso durante uma pergunta em andamento repete logo depois dela. O aviso não tira
  ninguém: a regra de sempre decide. Sala da equipe (sem prazo nem reconferência) não reconfere.
- **Falha do aviso** só fica no registro (`multiplayer.revocation_failed`); a reconferência
  periódica continua valendo (5 min na criança, 1 h no adulto).
- **Lote 5.5d (mesmo dia):** o Auth também avisa ao sair da conta (`LogoutService`, pela conta;
  a sessão de suporte não) e quando a conta entra em exclusão pelo Admin
  (`DeleteUserService.prepare`, pela conta e pelos perfis).
- **Ainda sem aviso**, cobertos pela reconferência periódica: o fim de assinatura do comércio da
  Família (o comando só traz o pedido, sem a conta) e a remoção adulta V2 (operação longa).

## Ativação na staging (depois do código no ar)

Um token novo (gerado aqui, nunca impresso), enviado com `railway variable set --stdin`:
`MP_REVOCATION_TOKEN` no multiplayer; `MULTIPLAYER_REVOCATION_TOKEN` (o mesmo valor) e
`MULTIPLAYER_REVOCATION_URL` (o endereço privado do multiplayer) no members e no auth. Variável
num serviço sem branch publica a cabeça da `main`: republicar o SHA da staging depois.

## Revisão independente

| Achado | Severidade | Situação |
| --- | --- | --- |
| Aviso perdido para os direitos da sala durante a retomada (a retomada não reconferia ao abrir) | média | o aviso grava "reconferir agora" no prazo guardado, inclusive em `recovering` |
| Repasse a outro nó contava como avisado sem olhar a resposta | baixa | resposta não-2xx vira falha registrada |
| Aviso sequencial em muitas salas | baixa | de 8 em 8 |
| Teste do alcance com uma sala só | baixa | segunda sala sem relação, autor por perfil, sala sem dono vivo |
| Rajada de avisos fura o intervalo de 15 s | baixa | aceito: origem confiável e volume limitado |
| `account_removed` e `session_ended` no contrato sem remetente | baixa | registrado acima (reconferência periódica) |

## Testes

- Multiplayer: `tests/unit/rights-watch.test.ts` (aviso imediato, aviso em voo, sala da equipe),
  `tests/unit/http-api.test.ts` (token próprio, corpo estrito, operação entre os nós),
  `tests/db/invitations.test.ts` (banco real: alcance por conta, perfil autor, lugar, conta dona
  da sessão, sala sem relação, sala sem dono vivo, saída e sala fechada).
- Members: `tests/unit/parent-controls-multiplayer-notice.test.ts`.
- Auth: `tests/unit/admin-users.test.ts` e `tests/unit/multiplayer-revocation-notice.test.ts`.
- `scripts/ci/railway-config.test.ts`: as variáveis declaradas.

## Correção depois da ativação (22/12)

A prova de dentro do Railway (do members para o multiplayer, com o token do ambiente) deu 404: a
rota do aviso e a operação entre os nós ficaram fora de `ROOMS_HTTP_ROUTES`, a tabela do roteador
do servidor, e o teste da API (que chama a API direto) não pegava isso. Conserto `fd28263230` +
`3fb76f9e09`: as duas rotas na tabela, o teste da tabela pela constante do contrato, o token nos
testes de integração e um teste que manda o aviso pelo servidor de verdade.

O fim de assinatura do comércio da Família não ganhou aviso: ele não corta o acesso na hora, só
marca o fim no fim do período pago, que a sala já recebe como prazo na reconferência periódica.

## CI

- 5.5c: CI completo `50902435452` (segunda tentativa das partes com prazo estourado do banco do
  Members e do e2e do Estúdio verde; o e2e do Pensa é de outra frente). Integrado em `b1f2118cc3`.
- 5.5d: CI focado `50936460915` verde.
- Rotas: CI completo `50951400759` verde sobre `3fb76f9e09`.
- Integração da 5.5d + rotas + 6.5b na origin/staging: `189d2581a0` (22/12).

## Ativação na staging (22/12)

- Token novo gerado e guardado fora da conversa; variáveis criadas com `--skip-deploys`:
  `MP_REVOCATION_TOKEN` (multiplayer), `MULTIPLAYER_REVOCATION_TOKEN` e
  `MULTIPLAYER_REVOCATION_URL=http://multiplayer.railway.internal:3019` (members e auth).
- `railway redeploy` (a mesma versão, sem buscar código) nos três serviços: SUCCESS em `fb5b690283`.
- A primeira prova (de dentro do members, contra o endereço privado) deu 404: as rotas do aviso
  estavam fora de `ROOMS_HTTP_ROUTES`. Corrigido (ver "Correção depois da ativação").
- CI completo da staging `189d2581a0` (run 50958230484) verde; deploy automático SUCCESS em
  `189d2581a0` no multiplayer, no members e no auth.
- Prova repetida de dentro do members (`railway ssh`, `bun` com `fetch` no endereço privado, conta
  inexistente, `reason: account_status`):

  | Pedido | Resposta |
  | --- | --- |
  | com o token | `200 {"rooms":0}` |
  | sem token | `401 {"error":{"code":"UNAUTHENTICATED"}}` |
  | token errado | `401 {"error":{"code":"UNAUTHENTICATED"}}` |

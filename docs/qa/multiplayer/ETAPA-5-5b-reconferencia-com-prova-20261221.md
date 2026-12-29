# Etapa 5.5b: a reconferência prova a condição do autor e a sessão de cada lugar (MP-25), 21/12/2026

Este lote faz parte da Etapa 5 do Multiplayer (direitos). O desenho está em
[`2026-12-11-multiplayer-etapa5-direitos.md`](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md),
seção 5.5.

- **Onde:** branch `feat/multiplayer-etapa5-5b-prova-de-sessao-20261221` e worktree `D:/sz-mp-servidor-20261207`.
- **Commits:** `e6d6e71e83` (primeira versão), `d12acad0ef` (desenho final, depois da revisão e da
  decisão dela) e o commit deste recibo (correções da segunda revisão).
- **Core, aprovado por ela em 21/12:** o campo `session` no `core/multiplayer/hosting-decision` e o
  contrato novo `core/multiplayer/subject-standing` (rota interna nova no Auth).

## O problema

A reconferência de uma sala aberta perguntava ao Members só pela matrícula, pela chave dos pais e
pelo limite do dia. Ela não conferia conta suspensa ou excluída, sessão encerrada nem guarda
retirada: uma conta suspensa no meio da partida continuava hospedando ou jogando até a sala acabar.

## O que funciona

- **A sala** (reconferência do autor) confere no Auth, sem sessão, a condição do autor pela rota nova
  `/auth/internal/multiplayer/subject-standing`:
  - adulto: conta ativa, sem exclusão em preparo ou feita;
  - criança: a conta do responsável ativa, o perfil ativo e pronto, a custódia da família e a guarda
    vigente do responsável sobre o perfil.

  Sair da conta ou outra criança entrar no mesmo tablet não fecham a sala dos outros.
- **Cada lugar** (reconferência de quem entrou por pedido aprovado) vale pela sessão de quem o ocupa:
  - a borda já injeta a sessão própria (`x-auth-regular-session-id` do adulto,
    `x-auth-kids-session-id` do estudante); o Multiplayer grava, a cada reserva, a sessão e a conta
    dona dela (`room_participants.session_*`, migration 0014);
  - o Members a prova no Auth (`own-regular-session` no adulto, `learner-storage` na criança, pela
    conta dona da sessão, o que cobre a criança com dois responsáveis);
  - saiu da conta, conta suspensa ou excluída, guarda ou aparelho retirados: só essa pessoa sai.
- **O adulto participante** passa a reconferir a cada 1 h (antes, só na entrada).
- **Negação isolada** do Auth é perguntada de novo depois de 500 ms (a renovação da sessão tem um
  instante em que o refresh antigo já foi usado e o novo ainda não existe). Cada pergunta tem 1 s,
  e tudo cabe nos 3 s em que o Multiplayer espera o Members.
- **Auth fora do ar** não vira liberado nem negado: a sala segue até o prazo que já tem.
- **Publicação:** `session` ausente é um Multiplayer anterior na mesma onda (segue como antes);
  `null` nega. Lugares de antes da 0014 não têm sessão gravada e saem na reconferência seguinte;
  hoje só a equipe usa o Multiplayer, então isso não atinge ninguém de fora.

## Revisões independentes

| Achado | Severidade | Situação |
| --- | --- | --- |
| A sala dependia da sessão do autor (sair da conta fecharia para todos) | média/alta | refeito: a sala confere a condição do autor, sem sessão (decisão dela) |
| O adulto participante só era conferido na entrada | média | reconfere a cada 1 h |
| Criança com dois responsáveis: a conta guardada não acompanhava a sessão | média | a sessão é gravada e provada com a conta dona dela |
| Negação momentânea do Auth fechava | baixa | pergunta de novo depois de 500 ms |
| Duas perguntas mais a espera podiam passar dos 3 s do Multiplayer | baixa | 1 s por pergunta |
| Testes: perfil arquivado sem antes afirmar ativo; sem teste HTTP da rota nova | baixa | corrigidos |
| O lugar do próprio autor não é conferido pela sessão | média | **pendente para a 5.5c**: já era isento antes; o aviso imediato do Auth tira a pessoa na hora |
| Adulto tirado volta com o token ainda válido (até 15 min) e ganha mais 1 h | baixa | **pendente para a 5.5c**: o aviso imediato cobre; a entrada do adulto não prova a sessão no Auth |
| Adulto que entra no perfil de um filho na mesma família de refresh pode sair na reconferência | baixa | a conferir com o Auth na 5.5c |

## Testes

- Members `tests/unit/multiplayer-hosting.test.ts` (18): sala pela condição do autor; negação
  confirmada e isolada; lugar pela sessão e pela conta dona; tipos e contas trocados; Auth fora do
  ar; adulto participante com reconferência de 1 h.
- Members `tests/unit/multiplayer-session-proof.test.ts` (3): rota, token, resposta de outro pedido.
- Auth `tests/unit/subject-standing-routes.test.ts`: token, identidade forjada, corpo estrito.
- Auth `tests/db/family-identity.test.ts` (banco real): criança ativa com guarda, adulto, outra
  família, perfil arquivado, conta suspensa, conta inexistente.
- Multiplayer `tests/unit/http-api.test.ts` (22) e `members-hosting-policy.test.ts` (19); `tests/db/invitations.test.ts`
  (banco real): sessão e conta gravadas por lugar, troca pela mais recente, apagar sem sessão.

## CI

- CI completo `50897330894` sobre `85d6262eb1`: tudo verde menos o e2e do Pensa "quadro da Faísca"
  (community-kids, de outra frente, que falha igual na staging).
- Integrado na origin/staging em `ffe290227b` (21/12); publicado na staging `fb5b690283`.

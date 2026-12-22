# Etapa 5.5e: condição da conta na entrada e avisos que faltavam (MP-25), 22/12/2026

Este lote faz parte da Etapa 5 do Multiplayer (direitos), seção 5.5 de
[`2026-12-11-multiplayer-etapa5-direitos.md`](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md).
Vem depois da 5.5c e da 5.5d ([`ETAPA-5-5c-aviso-imediato-20261221.md`](ETAPA-5-5c-aviso-imediato-20261221.md))
e fecha dois pendentes da revisão da 5.5b
([`ETAPA-5-5b-reconferencia-com-prova-20261221.md`](ETAPA-5-5b-reconferencia-com-prova-20261221.md)).

- **Onde:** branch `feat/multiplayer-etapa5-5e-entrada-e-avisos-20261222` e worktree
  `D:/sz-mp-servidor-20261207`.
- **Commits:** `6f879b0a29` (o lote) e `8214907c72` (correções da revisão).
- **Core:** sem mudança. Usa a rota `subject-standing` e o aviso `profile-revocation`, já aprovados.

## O que funciona

- **Condição da conta na abertura e na entrada.** O token da borda continua válido até 15 min
  depois de a conta ser suspensa, bloqueada ou entrar em remoção. Antes, quem a reconferência
  tirava voltava por ele e ainda ganhava mais 1 h. Agora o Members pergunta ao Auth
  (`subject-standing`) a condição da conta:
  - em toda abertura e entrada fora da sessão de estudo, ou seja, do adulto e da prévia da equipe;
  - sempre pela conta adulta de quem pede;
  - em paralelo com a regra do editor, para as duas caberem no prazo de 3 s do Multiplayer.

  A sessão de estudo da criança dispensa a pergunta: a borda já a confere no Auth a cada pedido,
  sem cache. Se o Auth estiver fora do ar, o Members responde com erro, o Multiplayer responde
  "indisponível" e ninguém é liberado.
- **Aviso na remoção adulta V2.** A confirmação grava a conta como `blocked` e avisa as salas
  (`account_removed`), sempre depois de gravar. Se a regra do responsável único barra a
  confirmação, ou se a gravação falha, o aviso não sai. Uma repetição idempotente avisa de novo,
  o que custa só uma reconferência a mais.
- **Aviso na senha trocada ou redefinida.** São quatro rotas, e todas derrubam todas as sessões da
  conta: troca logada, redefinição por link, redefinição por código e senha definida pelo Admin.
  Agora as quatro avisam com `session_ended`, e o lugar com sessão derrubada cai na hora. Antes,
  podia durar até 1 h.
- **Não precisam de aviso (ainda):** o fim de assinatura e a saída antecipada do comércio da
  Família. Os dois mexem só nas fontes do modelo novo de direitos (`access_grant_sources`), que
  ainda roda em sombra; o direito do editor, que decide a sala, vem das matrículas antigas. Quando
  o modelo novo passar a decidir o editor, `FulfillPurchasedComponentsService.endSubscription` e
  `endLicenseEarly` passam a avisar pela conta da compra.

## Revisão independente

| Achado | Severidade | Situação |
| --- | --- | --- |
| A prévia da equipe num projeto infantil da própria conta não passava pela pergunta, e o token dela não é conferido na borda: um admin suspenso abriria uma sala que nunca reconfere | baixa | corrigido: a pergunta vale fora da sessão de estudo, pela conta adulta |
| Senha trocada ou redefinida derrubava as sessões sem avisar (anterior ao lote) | baixa | corrigido nas quatro rotas |
| A pergunta corria antes da regra do editor e somava prazos (1 s + 2 s) contra os 3 s do Multiplayer | baixa | corrigido: as duas correm juntas |

A revisão também confirmou que a rota `subject-standing`:

- responde `active` para conta de equipe e para adulto comum;
- responde `inactive` logo depois da confirmação V2.

## Pendente

- O adulto que troca para o perfil de um filho no mesmo aparelho pode sair da sala na
  reconferência, porque a sessão regular dele deixa de ser a sessão viva. Isso é aceitável: ele
  saiu daquela sessão.

## Testes (um arquivo por vez, aqui)

- `packages/members/tests/unit/multiplayer-hosting.test.ts`: 19 passam. O teste novo cobre a
  abertura e a entrada do adulto, a conta fora de condição, o Auth fora do ar, a criança sem
  pergunta e a prévia da equipe pela conta adulta.
- `packages/auth/tests/adult-removal-sole-guardian-service.test.ts`: 3 passam. O aviso da V2 sai
  só depois de gravar.
- `packages/auth/tests/unit/multiplayer-revocation-notice.test.ts`: 4 passam. A troca de senha
  avisa; a senha errada não avisa.

## CI

- CI focado `50970047297` verde sobre `8214907c72` (ref `qa/multiplayer-etapa5-5e2-20261222`); o
  banco do members estourou o prazo de um gancho em "os registros da aula" (instável, de outra
  área) e passou na repetição do job.
- O CI completo roda no push da staging com este recibo.

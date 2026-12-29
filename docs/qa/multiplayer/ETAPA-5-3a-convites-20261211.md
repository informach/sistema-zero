# Etapa 5.3a: convites fechados e pedidos de entrada (MP-19, parte 1), 11/12/2026

Este lote é a primeira parte da MP-19, na Etapa 5 do Multiplayer (direitos). O desenho está em
[`2026-12-11-multiplayer-etapa5-direitos.md`](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md),
na seção "Divisão da 5.3".

- **Onde:** branch `feat/multiplayer-etapa5-3-convites-20261211` e worktree `D:/sz-mp-servidor-20261207`.
- **Commits:**
  - `3be4e015e6`: o lote;
  - `27c99a2219`: os achados da revisão independente;
  - `70556d07a5` e `e93ecb1f7d`: o ajuste do teste de banco e a retirada da MP-16 no plano.

Ela aprovou em 11/12 o contrato do convite no Core.

## O que funciona

- **Contrato no Core:** `@sistemazero/core/multiplayer/invitation`.
  - O código é gerado só no servidor: 32 bytes em base64url, guardado apenas como hash SHA-256.
  - O convite vence em 24 h sem uso e não passa de 7 dias desde a criação.
  - O pedido espera no máximo 10 min.
  - Cada sala tem no máximo 8 pedidos esperando ao mesmo tempo.
  - O pedido só mostra a sala depois de aprovado.
- **`InvitationService`:**
  - Só quem hospeda gera e decide.
    - Gerar outro convite revoga o anterior e derruba os pedidos que esperavam por ele.
    - A decisão confere se o convite do pedido ainda vale.
    - A aprovação grava quem aprovou, a versão e um hash com sala, geração, convite, pedido e
      pessoa.
  - Código inválido, desconhecido, vencido, girado ou de sala fechada recebe a mesma resposta
    (`INVITE_INVALID`), tanto na consulta quanto no pedido.
  - Quem não hospeda recebe o mesmo que uma sala inexistente.
  - Pede só quem é da mesma conta da sala (a família). As outras famílias e os convidados ficam
    para a 5.3b.
  - O nome que quem hospeda vê é o nome de exibição da sessão, o mesmo do Mural (migration 0010,
    `display_label`). Nunca vem do corpo do pedido.
- **No lugar:**
  - O `admitted` vai à `HostingPolicy`.
  - O anfitrião e a equipe entram como antes, até a 5.5.
  - Quem tem pedido aprovado entra pela decisão `participate` de agora: chave dos pais e limite do
    dia. Desligar a chave depois de aprovado barra o lugar.
- **Borda:** seis rotas novas, só da equipe enquanto durar a trava. O perfil infantil continua sem
  alcançar nenhuma rota do Multiplayer, o que muda na 5.5.

## Revisão independente

Não houve achado alto. Os travamentos foram conferidos: o pedido e a decisão travam a sala, e o
convite é conferido de novo depois do lock. Achados corrigidos em `27c99a2219`:

- **Média:** o giro do convite não alcançava os pedidos pendentes. Agora alcança, e a aprovação
  guarda o convite e a geração.
- **Baixa:** verbo com maiúscula virava recusa. Agora só `approve` e `deny` exatos decidem.
- **Baixa:** a equipe aprovada perdia a entrada direta. Agora tenta a entrada direta primeiro.
- **Baixa:** 403 contra 404 revelava se a sala existia. Agora a resposta é uniforme.

Fica para a 5.3c: o prazo da decisão `participate` não é guardado por lugar. Por isso
`MULTIPLAYER_FAMILY_CONTROLS` continua desligada.

## Testes

- **Locais:**
  - Core: `invitation` 4/4;
  - Multiplayer: `http-api` 18/18 e `members-hosting-policy` 11/11, com tipos limpos;
  - Borda: rotas e perfil infantil 2/2.
- **Banco real (CI), `tests/db/invitations.test.ts`:**
  - conhecer o convite não dá lugar;
  - só quem hospeda gera, e gerar outro revoga;
  - código inválido, vencido ou de sala fechada responde igual;
  - a família pede, quem hospeda vê o nome e aprova, e a criança entra;
  - a chave dos pais barra o pedido e o lugar;
  - pedido recusado não entra, e pedido esquecido vence;
  - o giro derruba os pendentes;
  - pedir com código inválido responde igual;
  - o máximo de 8 esperando.
- **CI completo:** o `48825540373` (`e93ecb1f7d`) ficou **verde**, com 31 tarefas e 1 pulada (a
  publicação). Antes, o `48814773645` tinha reprovado só no teste de banco: a sala do teste era de
  uma publicação de outra conta.

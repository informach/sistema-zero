# Etapa 5.3c (parte 2): denunciar a sala e passar a vez de anfitrião (MP-19), 21/12/2026

Este lote faz parte da Etapa 5 do Multiplayer (direitos). O desenho está em
[`2026-12-11-multiplayer-etapa5-direitos.md`](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md).
A parte 1 (expulsar e reconferir cada lugar) está em
[`ETAPA-5-3c-expulsar-e-lugar-20261212.md`](ETAPA-5-3c-expulsar-e-lugar-20261212.md).

- **Onde:** branch `feat/multiplayer-etapa5-3-telas-lab-20261211` e worktree `D:/sz-mp-servidor-20261207`.
- **Commits:**
  - `a61c592869`: a denúncia;
  - `c9611d1cd8`: a troca de anfitrião;
  - `a7d59fc33c`: as correções da revisão.

## O que funciona

- **Denunciar a sala:**
  - Denuncia quem hospeda ou quem já teve lugar na sala, com um dos três motivos prontos: conteúdo
    impróprio, jogador inesperado ou outro. Não há texto livre nem dado de outra pessoa; a equipe revê
    pela sala e pela hora.
  - Quem nunca esteve na sala recebe o mesmo que uma sala inexistente.
  - Cada pessoa tem no máximo 3 denúncias abertas por sala (contam até a equipe fechar, sem janela de
    tempo) e 10 por dia. A conta e a gravação correm sob uma trava por pessoa, então pedidos juntos não
    passam do limite.
  - BFF `salas/[roomId]/denuncia` no Kids e na Família, borda só para a equipe enquanto durar a trava.
- **Passar a vez de anfitrião:**
  - Quando quem hospeda sai de vez, ou cai e não volta no prazo, a vez passa a quem está conectado há
    mais tempo. Só conta quem a sala tem conectado agora; ficam de fora quem foi expulso e quem já
    hospeda outra sala.
  - O autor, o slot e a cota de salas do autor não mudam. A vaga de anfitrião acompanha a sala.
  - Se quem recebeu a vez saiu enquanto a troca rodava, a vez segue adiante.
  - Sem ninguém conectado para assumir, a sala não recebe gente nova e fecha em 60 s. Nesse prazo
    voltam quem hospedava e quem tinha caído (e este pode receber a vez).
  - Erro do banco na troca não conta o prazo: a sala tenta de novo a cada segundo.
  - Na sala retomada em outro nó, a vez também passa quando quem hospedava não volta.
  - Quem herdou a vez continua sendo reconferido (chave dos pais, limite do dia) e entra de novo pelo
    pedido aprovado. Só o autor tem passe livre, e ninguém o expulsa.

## Revisão independente

| Achado | Severidade | Correção |
| --- | --- | --- |
| Duas saídas quase juntas: a vez ia para quem já tinha saído, e a sala ficava sem anfitrião e sem fechar | média | a troca recebe quem a sala tem conectado agora; se quem recebeu saiu, a vez segue |
| Falha passageira do banco na troca fechava a sala em 60 s, mesmo com candidato | média | erro não conta o prazo; nova tentativa a cada segundo |
| Na sala retomada, a vez nunca passava | média/baixa | a retomada já conta o anfitrião como visto |
| Sem anfitrião, a volta de quem tinha caído era recusada | baixa/média | quem ainda ocupa um lugar no jogo volta e pode receber a vez |
| Contar e depois gravar a denúncia, sem trava | baixa/média | trava por pessoa na mesma transação |
| As 3 abertas por sala só olhavam as últimas 24 h | baixa | contagem própria, sem janela |
| Quem herdou a vez saía da reconferência e podia expulsar o autor | média (vale quando abrir para famílias) | reconferência mantida; passe livre e proteção só para o autor |
| Os testes não exercitavam o bloqueio, quem já hospeda nem a parte em memória | baixa | testes de banco e de sala novos |

**Fica registrado para a 5.5:** com a sala sem anfitrião, a reserva por HTTP ainda é emitida para
gente nova, que depois é recusada na conexão (o estado "sem anfitrião" vive só na memória da sala).
Hoje só a equipe alcança as rotas. Antes de abrir para famílias, a sala grava esse estado e a reserva
passa a recusar.

## Testes

- **Locais, um arquivo por processo:**
  - Multiplayer: `members-hosting-policy` 18/18, `http-api` 21/21, com tipos limpos (código e testes);
  - member-shell: `multiplayer-routes` 42/42;
  - borda: rotas e perfil infantil 2/2.
- **Banco real (CI), `tests/db/invitations.test.ts`:**
  - denúncia: só quem esteve na sala, motivo pronto, 3 abertas por sala mesmo depois de um dia,
    liberada depois de fechadas;
  - 10 por dia, com cinco pedidos simultâneos e só um aceito;
  - troca: pula o bloqueado ainda "conectado" e quem já hospeda outra sala; só quem está presente
    conta; quem herdou não expulsa o autor; quem hospeda com lugar não perde a vez.
- **Sala real (CI), `tests/integration/room-review.test.ts`:**
  - duas saídas quase juntas;
  - falha passageira do banco na troca;
  - sem ninguém conectado, quem caiu volta e recebe a vez.
- **CI completo:** o `49032990105` (`c9611d1cd8`, antes da revisão) ficou verde. O CI da correção é o
  `50835775042` (`a7d59fc33c`).

## Fica para depois

- **Reações prontas:** o catálogo (emojis e frases) vai na proposta das telas, para aprovação.
- **5.3b:** outra família.
- **5.4:** convidados.
- **5.5:** a prova da sessão, o aviso imediato do Members, a saída da trava da equipe e do perfil
  infantil na borda, e a tela do laboratório.

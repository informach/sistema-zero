# Exclusão definitiva do perfil da criança: plano (06/12/2026)

Hoje nenhum fluxo apaga os dados de uma criança:

- o Auth só arquiva o perfil, e só o legado (sem guarda);
- a exclusão do adulto V2 preserva as crianças de propósito;
- a limpeza antiga de conta recusa contas com perfil infantil.

Foi isso que travou a F2b, que apagaria as tentativas da criança na exclusão.

## Decisões dela (06/12/2026)

1. **Quem pede:** só o responsável PRINCIPAL da criança, com login recente (até 15 minutos), no
   Família. O segundo responsável vê que só o principal pode pedir.
2. **Prazo para desistir:** 7 dias.
   - Na confirmação, o perfil é bloqueado na hora: a criança não entra mais e as sessões caem.
   - Os dados só são apagados depois dos 7 dias.
   - Até lá a família cancela no Família.
3. **O que some:** tudo da criança.
   - Progresso, tentativas, criações e conquistas.
   - Jogos publicados, comentários e reações.
   - Progresso no Arquipélago.
   - Relatos ao atendimento.
   - Fica só o registro mínimo de que a exclusão aconteceu: o id, as datas e os recibos dos
     serviços, sem conteúdo.

## Arquitetura: o molde da exclusão do adulto V2

- **Auth: operação, cerca e propósito.**
  - O responsável principal confirma com login recente.
  - O Auth cria a operação (`learner_removal_operations`) e bloqueia o perfil.
  - Também revoga as sessões, os aparelhos e os códigos de estudo.
  - O propósito confirmado é lido de volta pelos pares, com janela de 2 s, como no
    `adult-removal-purpose`.
- **Auth: o trabalhador.**
  - Depois dos 7 dias, se ninguém cancelou, chama os pares em ordem.
  - Cada par apaga o que é dele e devolve um recibo com hash.
  - Usa o mesmo lease e a mesma espera do adulto.
- **Pares:**
  - `members`: lições, tentativas, criações, gamificação e live.
  - `hub`: publicações, comentários e reações.
  - `arquipelago-api`: o jogador.
  - `institutions`: a matrícula da escola, ou recusa enquanto houver vínculo escolar ativo.
  - `helpdesk`: os relatos da criança.
  - Cada par grava o recibo e é idempotente pela operação.
- **Cerca no members:** `canonical_learner_profiles.deleted_at`. A coluna já existe, os
  escritores já a recusam (`learning-storage-context.ts`), e ninguém a grava hoje.
- **R2:** cada par põe os arquivos nas filas que já existem.
  - Tentativas: `activity_attempt_objects.retireOwner`, da F2a.
  - Criações: a fila canônica de retirada das criações.
  - Hub: as limpezas do Estúdio.
  - Os trabalhadores do cron de 5 minutos já drenam essas filas.
- **Finalização no Auth:** com os recibos de todos os pares, apaga guarda, autoridades,
  convites, consentimentos, declarações e o perfil (as tabelas em cascata seguem). Grava o
  recibo final.
- **Janela de 2 s:** a criança com muitos dados é apagada em lotes retomáveis. O par grava o
  progresso, responde "pendente", e o trabalhador repete.

## Lotes

| Lote | O quê | Onde | Banco |
|---|---|---|---|
| 1 ✅ | Contratos: pedido, confirmação, propósito, pedido e recibo dos pares, finalização com a lista de pares ligados | core `account-removal/learner-*.ts` | nenhum |
| 2 ✅ | Operação no Auth: confirmar (principal, login recente, `manage_consents`), cancelar em 7 dias, bloquear o perfil, revogar sessões, ler o propósito | Auth | migration nova |
| 3 ✅ (criações e oficinas ao vivo retidas) | Par do members: cerca `deleted_at`, tentativas (F2b) com `retireOwner`, fatos de lição `learner_profile`, criações (fila canônica), gamificação, live, recibo | members | migration nova (recibos) |
| 4 ✅ | Trabalhador e finalização no Auth, com os pares ligados por variável | Auth | — |
| 5 ✅ | Tela no Família: excluir definitivamente, o aviso dos 7 dias, cancelar, o estado | Família, member-shell, gateway | — |
| 6 | Par do hub | hub | migration |
| 7 | Pares do arquipelago-api, institutions e helpdesk | cada um | migrations |

- **Liberação em produção:** a finalização só apaga o perfil no Auth quando TODOS os pares
  ligados devolvem recibo. Enquanto faltar par, a operação fica em revisão e o perfil fica
  bloqueado e arquivado.
- **Base:** os lotes 2 em diante saem da origin DEPOIS da publicação da staging local da
  Escola, para não colidirem nas migrations do Auth e do members.

## Estado (06/12/2026, noite)

- **Lotes 1 a 5 feitos.**
  - O lote 1 está na origin (`f5ae7379be`).
  - Os lotes 2 a 5 estão na branch `feat/familia-exclusao-20261206`, sobre a staging local da
    Escola, com Auth 0057 e members 0287. Sobem depois da publicação da Escola.
- **Tela:**
  - Na aba Perfil da criança, o cartão "Excluir o perfil definitivamente" aparece só ao principal
    com `manage_consents`.
  - Na página da família, "Exclusões marcadas" lista o que foi pedido, com o botão de desistir.
    O perfil arquivado some da lista de filhos.
- **Para ligar na staging:**
  - `LEARNER_REMOVAL_ENABLED=true` no Auth (com `LEARNER_REMOVAL_PEERS=members`);
  - as migrations aplicadas.
  - A finalização SÓ apaga o perfil quando nada ficou retido. Hoje as criações e as oficinas ao
    vivo ficam retidas, e a operação vai à revisão. Logo, ligar agora bloqueia e apaga o progresso,
    mas o perfil fica arquivado esperando a equipe.
- **Faltam:**
  - criações (função da frente Escola);
  - oficinas ao vivo;
  - os pares hub, arquipelago-api, institutions e helpdesk;
  - lotes retomáveis para a criança com muitos dados.

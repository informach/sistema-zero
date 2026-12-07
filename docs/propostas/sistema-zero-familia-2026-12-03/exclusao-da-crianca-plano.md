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

## Lote 6: o par Hub

- **Rota:** `POST /hub/internal/learner-removal/peer`, chamada direto pelo Auth com o token interno.
  Recusa `authorization` e `x-auth-*`.
- **Propósito:** relido no Auth antes da transação. O `requestedBy` da confirmação vai ao
  repositório.
- **Trava:** `hub-learning-subject:learner_profile:<P>`, o mesmo protocolo dos escritores.
- **Perfil-padrão legado com o UUID de quem pediu** (ou com vínculo adulto no mesmo UUID):
  - só sai o que tem vínculo da criança;
  - o resto entra em `retained` (`ambiguous_*`), e a operação vai à revisão;
  - nada vai à fila dos anexos.
- **Guardado sem apagar:** denúncias, `general_moderation_decisions` e `moderation_actions`, com
  as contagens em `held`. Não bloqueia a finalização.
- **Anexos:** `hub.learner_attachment_cleanups` (um prefixo `hub/<P>/` por criança).
  - O member-shell (`creation-cleanup`) pede, apaga o prefixo no R2 UGC e confirma a mesma
    tentativa.
  - Rotas `/hub/internal/learner-attachment-cleanups/{claim,complete,fail}`, só HMAC
    `member-shell`.
- **Arquivos dos jogos publicados:** vão para `studio_artifact_cleanups`. As reservas vão para
  `studio_reservation_cleanups`.

## Decisões de 06/12/2026 (lote 7)

- **Relato da criança ao atendimento:** todo relato nasce como caso de segurança e fica guardado
  como denúncia, contado em `held`. Não segura a exclusão.
- **Registros da escola:** não há par das escolas. O Auth recusa o pedido com vínculo escolar
  ativo; depois, a criança com histórico escolar vai à revisão da equipe, que confere com a escola.

## Lotes

| Lote | O quê | Onde | Banco |
|---|---|---|---|
| 1 ✅ | Contratos: pedido, confirmação, propósito, pedido e recibo dos pares, finalização com a lista de pares ligados | core `account-removal/learner-*.ts` | nenhum |
| 2 ✅ | Operação no Auth: confirmar (principal, login recente, `manage_consents`), cancelar em 7 dias, bloquear o perfil, revogar sessões, ler o propósito | Auth | migration nova |
| 3 ✅ (oficinas ao vivo desde a política v2; criações e narrações apagadas desde a v4) | Par do members: cerca `deleted_at`, tentativas (F2b) com `retireOwner`, fatos de lição `learner_profile`, criações (fila canônica), gamificação, live, recibo | members | migration nova (recibos) |
| 4 ✅ | Trabalhador e finalização no Auth, com os pares ligados por variável | Auth | — |
| 5 ✅ | Tela no Família: excluir definitivamente, o aviso dos 7 dias, cancelar, o estado | Família, member-shell, gateway | — |
| 6 ✅ | Par do hub: posts, jogos publicados (com os comentários de outros neles), comentários, reações, leituras, recursos, mural da escola, anexos (prefixo `hub/<perfil>/` numa fila que o member-shell apaga); denúncias e decisões de moderação guardadas sem apagar e contadas em `held` | hub, member-shell, gateway | migration nova (recibos e fila) |
| 7 ✅ (helpdesk e jogo; escolas pela revisão) | Pares do arquipelago-api, institutions e helpdesk | cada um | migrations (helpdesk 0029, arquipelago 0031) |

- **Liberação em produção:** a finalização só apaga o perfil no Auth quando TODOS os pares
  ligados devolvem recibo. Enquanto faltar par, a operação fica em revisão e o perfil fica
  bloqueado e arquivado.
- **Base:** os lotes 2 em diante saem da origin DEPOIS da publicação da staging local da
  Escola, para não colidirem nas migrations do Auth e do members.

## Estado (06/12/2026, noite)

- **Lotes 1 a 7 feitos.**
  - O lote 1 está na origin (`f5ae7379be`).
  - Os lotes 2 a 7 estão na branch `feat/familia-exclusao-20261206`, sobre a staging local da
    Escola. Migrations: Auth 0057, members 0287 e 0288, hub 0039 e 0040, helpdesk 0029 e arquipelago
    0031. Sobem depois da publicação da Escola.
- **Tela:**
  - Na aba Perfil da criança, o cartão "Excluir o perfil definitivamente" aparece só ao principal
    com `manage_consents`.
  - Na página da família, "Exclusões marcadas" lista o que foi pedido, com o botão de desistir.
    O perfil arquivado some da lista de filhos.
- **Para ligar na staging:**
  - `LEARNER_REMOVAL_ENABLED=true` no Auth, com a URL e o token dos quatro pares (members, hub,
    helpdesk e arquipelago). Sem algum deles, o Auth não sobe;
  - `AUTH_BASE_URL` e `AUTH_INTERNAL_TOKEN` no hub, no helpdesk e no arquipelago-api;
  - as migrations aplicadas.
  - A finalização SÓ apaga o perfil quando nada ficou retido. As criações e as narrações saem
    desde a política `members-learner-v4` (função da virada, members 0289/0290). Ainda vão à
    revisão: o Pensa canônico (sem escritor hoje), os recados antigos fora do modo `legacy` e a
    pasta de criações compartilhada com um adulto (`shared_creation_folder`).
  - Com a fonte das criações pausada, o par Members responde 503 sem recibo até ela voltar.
- **Revisão independente (06/12/2026, noite):** corrigidos
  - o par Members, que deixava recados, conversas, ajuda, tempo de uso, controles e mais para trás
    sem declarar. Agora cada tabela do members com coluna de pessoa está classificada em
    `learner-removal-coverage.ts`, e um teste reprova tabela nova sem classificação;
  - a finalização no Auth, que travava por FK em todo perfil criado pelo fluxo da família;
  - a lista de pares configurável, que deixava finalizar sem todos (agora fixa no core);
  - a revisão por histórico escolar, que só acontecia depois de os pares apagarem;
  - o perfil legado com o UUID de quem pediu no par Members (agora nada sai e vai à revisão).
  Ficam anotados, de baixa gravidade: no hub, as reservas finalizadas viram `retired` mas a linha
    fica e as filas de arquivos guardam o `author_id` depois de entregues. Os anexos de OUTRAS
    pessoas nos jogos da criança passaram a sair também do R2 (fila por chave exata, hub 0040).
- **Faltam:**
  - ~~os escritores V1 das criações conferirem a cerca por perfil~~: fechado pela custom 0291 da
    virada (lote V1). Perfil com `learner_profile_erasure_fences` ou `deleted_at` não insere nem
    muda linhas V1 (PZ005, que vira 410 `LEARNER_PROFILE_REMOVED`); o DELETE do apagamento passa,
    e o UPDATE que só solta a linha também (retirada do Pinta e do Estúdio);
  - lotes retomáveis para a criança com muitos dados.

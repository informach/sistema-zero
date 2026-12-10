# Remoção adulta V2: o que ainda trava um adulto real (07/12/2026)

Levantamento do código em `f4db62ae7d`, antes da política v6. A remoção adulta só finaliza quando
os recibos dos pares `members` e `hub` têm zero em todas as categorias `requires_resolution` de
`packages/core/src/account-removal/peer-destination.ts`; a recusa está em
`adult-removal-finalization.repository.ts` (`qualifyAdultRemovalPeerDestination`).

## Feito em 07/12/2026

- Confirmação recusada com a V2 desligada (`ADULT_REMOVAL_PAUSED`).
- Responsável único ativo de uma criança não é removido (`ADULT_REMOVAL_SOLE_GUARDIAN`).
- Política members v6: as criações do adulto (V1 e canônicas: `creations`,
  `creation_inventory_floors`, `studio_sealed_*`, `pinta_causal_*`, `learning_creations`,
  `learning_studio_sealed_objects`, `learning_pinta_causal_*`, `learning_molda_objects`,
  `numbered_creation_intents`, `studio_builder_jobs`) saem pelo apagamento de um sujeito.
- Também na v6: os projetos do Pensa do próprio adulto saem (`deleteData`, com a retirada dos
  arquivos agendada em `pensa_deletion_jobs`), e os registros de uso da IA dele
  (`studio_ai_runs`, só métricas) saem. O total diário da conta (`ai_usage_daily`) fica como
  comprovante da cobrança; os usos das crianças pagos pela conta e os projetos de outros ficam. A
  trava de uso da IA (`ai-usage:<conta>`) vem logo depois da trava da conta, na mesma ordem da
  purga da conta antiga.

- Destinos aprovados pela direção (07/12/2026), na política members v6: os nove `ambiguous_lesson_*`
  e `ambiguous_certificates_issued` ficam como `ambiguous_preserved` (na dúvida, não se apaga o que
  pode ser da criança de UUID igual) e não travam; `creation_history_adult_decisions` e
  `creation_history_unclassified_decisions` ficam como `staff_record`; as avaliações de curso do
  sujeito adulto saem, e `ambiguous_course_ratings` passa a contar só o sujeito adulto (a da criança
  de UUID igual não trava mais). Continuam travando: `teacher_threads` e
  `conversation_history_unqualified` (recados antigos não importados).

- Members v7 (08/12/2026), para a fonte de recados em `legacy`, que é o caso da staging:
  - as conversas do próprio adulto com a professora (`audience='adult'`) saem direto;
  - as de público Kids com o mesmo UUID ficam guardadas sem travar
    (`ambiguous_legacy_teacher_threads`);
  - antes, o members respondia 503 e a conta ficava bloqueada.

  No modo `canonical` nada muda: o recado não importado nem classificado continua travando até a
  importação.

- Teste de ponta a ponta na staging (08/12/2026), com uma conta de teste: tópicos, comentário, um
  tópico com resposta de outro adulto e uma avaliação de curso. Resultado do par Hub v4 conferido
  pelo outro adulto:
  - o tópico sem resposta sumiu (404);
  - o tópico com resposta ficou como "Conteúdo removido", sem autor;
  - a resposta do outro adulto ficou;
  - o comentário da conta removida sumiu.

  O par members recusou com a fonte em `legacy`, o que levou à v7, e a V2 foi desligada de novo
  até ela publicar.

  Com a v7 no ar (02c8d813c4), a V2 foi ligada de novo na staging (`ADULT_REMOVAL_V2_ENABLED=true`)
  e a mesma operação finalizou sozinha: Members `members-adult-namespace-v7` e Hub
  `hub-adult-namespace-v4`, os dois qualificados. O Members apagou a avaliação de curso, o XP e a
  concessão da jornada de criador. Ficaram, como previsto, a intenção de apagar recados e a geração
  de criações (a fila apaga o objeto). O Auth apagou a conta e as sessões. O outro adulto da família
  de teste ficou intacto.

  Famílias legadas na staging (08/12/2026): 18 dos 20 perfis já estavam no modelo de responsável.
  Os 2 restantes eram contas de QA bloqueadas por uma exclusão antiga que travou no meio. Por decisão
  dela, elas foram desbloqueadas pelo Admin e convertidas (runId
  `6bb12a7a-2629-472c-b88b-72eef67fdecf`, 2 `preserved`). A exclusão das duas crianças foi pedida
  no Família e espera o prazo de 7 dias (até 15/12/2026). Os adultos saem pela V2 depois disso,
  porque o responsável único é recusado antes.

  Esse teste achou um defeito no Família: a confirmação de login recente (`/api/familia/confirmar`)
  respondia 503 sempre, porque a rota exigia um `refreshToken` que o Auth não devolve. Nenhuma ação
  com login recente funcionava. Corrigido em 4ae84a8f0d.

  Ficaram de fora:
  - o Pensa do adulto, que só abre depois da formação avançada;
  - a criança com dois responsáveis, porque a staging não tem política de responsabilidade inicial
    publicada e o Família não deixa criar criança.

- Hub v4 (decisão da direção, 07/12/2026, `adult-removal-native-erasure.ts`): os tópicos do adulto
  saem, ou ficam no lugar como "Conteúdo removido" (sem texto, sem capa, autor
  `00000000-0000-0000-0000-000000000000`) quando outra pessoa respondeu; o mesmo nos comentários com
  resposta; os jogos publicados saem com os arquivos na fila; os anexos saem com a chave exata na
  fila `attachment_object_cleanups`; as reservas são aposentadas (só as do autor adulto). Denúncias,
  recursos e moderação ficam como `staff_record`; os antigos sem classificação, como
  `ambiguous_preserved`. O conflito de vínculo continua travando.

## Grupo (a): já zero para um responsável comum

- `learning_conversations`: apagadas (`conversation-adult-erasure.repository.ts`). Ressalvas: a
  contagem não exige `creator_account_snapshot_id = A`, e o apagamento exige; a fonte de conversas
  fora do modo `canonical` faz a purga inteira responder 503.
- `legacy_broadcast_unredacted_contacts`: nome e e-mail apagados na mesma transação.
- `legacy_broadcast_author_unknown`: só conta recados com `author_id = A` (zero para pais; acima de
  zero para a equipe).

## Grupo (b): dado só do adulto, ainda retido (falta apagar)

- (Hub: resolvido na v4, acima.)

## Grupo (c): envolve criança ou outra pessoa (precisa de destino próprio)

- `teacher_threads` e `conversation_history_unqualified` (a mesma contagem): recados antigos com a
  professora, não importados nem classificados; podem falar da criança.
- Os nove `ambiguous_lesson_*`, `ambiguous_certificates_issued` e `ambiguous_course_ratings`. Este
  último conta toda linha com `user_id = A`, sem filtrar `subject_kind` (parece defeito: a avaliação
  do perfil de UUID igual também barra), e o escritor em uso continua gravando nele.
- `creation_history_adult_decisions` e `creation_history_unclassified_decisions`: decisões da
  equipe na virada; pedem registro anonimizado.
- Hub: `native_reports`, `native_appeals`, `general_moderation_decisions`,
  `general_moderation_outbox`, `general_moderation_legacy_decisions` (moderação e terceiros) e
  `hub_subject_binding_conflicts` (conflito de integridade, revisão manual).

## Escritores ainda sem cerca durante a purga (Reviews046, 002)

**Cercados em 07/12/2026 (primeiro lote):** `lockLearningOwner` recusa o sujeito adulto declarado
depois do recibo (`isAdultNamespaceClosed`), o que cobre `learning.repository`, quiz e entregas do
Estúdio (os registros carregam `subjectKind`) e o prêmio da gamificação de curso adulto; a
avaliação de curso do sujeito adulto passa por `fenceAdultAccountWrite` (trava da conta + namespace
aberto); a criação de projeto do Pensa adulto confere o namespace depois da trava de uso da IA.
**Lote 2:** o certificado de curso adulto do próprio adulto passa por `fenceAdultAccountWrite`; a
reserva de uso da IA adulta confere o namespace depois da trava da conta e de uso da IA; o
construtor do Estúdio já estava cercado (`assertCreationSubjectOpen`), e o Estúdio selado e o Pinta
passam pelo armazenamento novo e pela virada. Faltam: avatar/quarto/Morada (a conferir se o adulto
tem), `teacher-thread.repository` (escritor antigo, desligado fora do modo `legacy`) e, no Hub,
`showcase-delivery` e `studio-event`.

**Lote 3 (Hub):** a publicação do Estúdio sem autoridade de aula, com o público adulto declarado e
autor igual à conta, toma a trava do sujeito adulto (a mesma da purga) e recusa depois do recibo
(`assertLearningSubjectOpen`).

Risco comum: a requisição espera a trava da purga e grava depois do recibo; a repetição devolve o
recibo antigo e o dado que voltou não aparece.

- Members: os escritores antigos com `lockLearningOwner` (`learning.repository`, quiz, submissão,
  desbloqueio do Estúdio, parte da gamificação, avatar, moedas e inventário do Arquipélago) só
  conferem `account_deletion_fences`, não o recibo adulto; avatar, quarto e Morada sem trava;
  certificados, avaliação de curso e maestria sem cerca; Pensa, IA, Estúdio selado, Pinta e
  `teacher-thread.repository` olham só a cerca da conta inteira ou nenhuma.
- Já cercados: `creations.repository` (`isAdultNamespaceClosed`), o armazenamento novo, o perfil
  adulto, as concessões da Jornada e as conversas novas.
- Hub: o caminho em uso passa por `withGeneralHubOperation` (cercado); a publicação sem autoridade
  (`thread.repository.ts`), `showcase-delivery` e `studio-event` não têm cerca; o PUT já assinado
  no R2 que chega tarde não tem intenção nem limpeza.

## O que o Reviews046 003 pede para ser resolvido

Política de execução qualificada com destino definido para o que fica; a preservação comprovada do
`learner_profile` não bloqueia; retenção adulta aprovada ou anônima com regra explícita; resíduo não
resolvido nunca produz `finalized`; nada de aceitar `retained > 0` às cegas.

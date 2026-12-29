# Materialização do aprendiz com geração original Auth

Dependência prioritária de G3. Desenho para checkpoint antes de editar Core/Auth/SQL compartilhado; sem DDL proposta neste recorte.

## Fatos e inventário

Staging consultado em03/12/2026,11:43UTC, SHA `d7b33ee025dc7004732e1d87f43a9e424829dd4c`, somente RR READONLY, schema/contagens: `.tmp/materialization-generation-staging-inventory.json`. Auth tem0 `profile_creation_intents`,0 attempts e15 admissões legadas completed. Members tem0 `learner_materialization_operations` e7 `canonical_learner_profiles`;222 ainda não aplicada em staging. Esses7 não são prova de geração e não serão adotados/backfilled automaticamente. Produção não foi consultada/alterada nesta unidade.

Fluxo real: `FamilyProfileCreationRepository.prepare` cria profile + intent + attempt + fila `profile_admissions` na mesma TX; `FamilyAdmissionRepository.claim` reconstrói comandos; `FamilyAdmissionService.processNext` autoriza, reserva capacidade, chama materialização, reconfirma reserva e completa. Não há segunda outbox: a fila existente é o mecanismo durável. `initializeLearner` Members mantém ledger de operação e registry/earned na mesma TX.

O criador A é `profileCreationIntents.userId`, e o comando usa `attempt.materializationOperationId`. `profiles.createdAt` e `intent.createdAt` são gravados com o mesmo `now` na TX de criação. Intent→profile e attempt→intent têm FK RESTRICT. O replay de prepare não regrava essas origens. O comando V1 não carrega birth; seu ledger Members armazena apenas requestHash/perfil/primeira política, portanto não se pode enriquecer um recibo V1 aplicado por mera leitura de UUID atual.

## V2 aditivo proposto

Manter schemas V1 publicados intactos. Novo leaf Core `profile-admission/materialization-v2` e endpoint privado `/members/internal/kids-journey/materializations/v2` com propósito literal próprio. Comando estrito: operação persistida, attemptId, learner/custódia originais, A, `authProfileCreatedAtUTC6`, vínculo da criação (`requestId`, `requestHash`, `createdAtUTC6`) e `sourceHash` versionado do payload inteiro exceto o próprio hash. Nenhum SID/JWT/papel, nome ou nascimento civil.

Auth lê `to_char(profile.created_at at time zone 'UTC', ...US...)` em SQL; jamais passa por DateJS. Na mesma leitura correlaciona o intent/attempt original e exige igualdade SQL exata entre profile.created_at e intent.created_at, além de P/A/família/autoridade/custódia. O birth vem do profile; a igualdade com a aceitação original impede job antigo de adotar birth novo de UUID reutilizado. Uma divergência não vira indisponibilidade/Cnull nem novo job: fica impedida antes de dispatch, com o estado existente `needs_action`/`PROFILE_CUSTODY_CHANGED` e sem cancelar reserva de outra geração. O caminho de poison row precisa avançar a fila e conservar evidência, sem rollback infinito do claim.

`commands(...)` e `withJob` usam o mesmo projector com strings UTC6 e hash; versões/leases mutáveis não entram no hash imutável. O gateway valida protocolo/eco/geração/sourceHash/requestHash. `complete` compara esses campos com o job e com o mesmo intent/profile atual antes de marcar ready. A fonte factual é o comando durável do produtor Auth; não usa CurrentActor/Study, pois a admissão ainda está pending.

Members valida hashes e replay, toma as travas existentes da operação/sujeito e grava a âncora222 **na mesma TX** de ledger/registry/earned. Extrair apenas a primitiva SQL da âncora para uso dos dois wrappers: o wrapper CurrentActor nominal continua exigindo contexto atual; o wrapper de materialização aceita apenas V2 Auth durável validado. Não construir LearningCreationContext/Study falso. Âncora divergente/tombstone é conflito; estado canônico preexistente sem âncora não é adotado. V2 novo funciona com alvo vazio; replay exige mesmo comando/geração/ledger e retorna a primeira política aceita sem duplicar materialização. Falha no meio reverte âncora+operação+earned. A atomicidade dos quatro efeitos é a do resultado COMPLETE. not_ready/initializing mantém registry, âncora e operação pending como preparação durável sem earned, para retry da mesma geração; não declara aprendizagem pronta.

Como staging tem0 operaçõesV1 aplicadas, não há migração/backfill a fazer ali. V1 não será convertido para hashV2. Se o preflight de outro ambiente encontrar V1 aplicado, o corte fica bloqueado até uma qualificação forward específica com prova da aceitação original; não resolver por `onConflictDoNothing` ou UPDATE do requestHash. No rollout, Members recebe V2 antes do produtor Auth; o escritor canônico V1 deve recusar efeitos novos (retry/not_ready explícito). A admissão financeira legada separada não deve ser confundida com V1 canônico, e seu guard contra alvo canônico permanece.

## Arquivos/callers previstos

- Core: leaf V2 novo e export de subpath, preservando bytes dos schemasV1.
- Auth: `family-admission.repository.ts` (UTC6/claim/withJob/complete/projector), `domain/profile/family-admission.ts`, ports de admission/materialization, gateway Members e seus testes. `FamilyAdmissionService` só tipos/protocolo e mesma fila/ordem de efeitos. `family-profile-creation.repository.ts` apenas se necessária prova adicional do vínculo original; nenhuma mudança de autorização parental ou mutação de perfil por esta fonte.
- Members: service/port `initializeLearnerV2`, rota privada/token/no-store e exclusão de headers humanos, `kids-journey.repository.ts` na região materialize, primitiva privada compartilhada de `creation-subject-generation.ts`. Nenhuma alteração de222/223/schema.
- Testes Core/hashes, SQL Auth/Members, transporte e probe de admissão real. Ajustes pequenos nos callers/fakes que hoje produzem V1; nenhum fallback de V2 para V1.

## Provas obrigatórias

UTC6 não nulo termina em microssegundos não representáveis por DateJS e chega idêntico ao ledger/âncora/ACK; request/sourceHash adulterado recusa. Mesmo comando após resposta perdida retorna ACK correlacionado1x; operação com geração/P/A/família/criação diferente recusa. Job original + profile birth alterado não pode adotar a nova geração; poison não impede outro job. Tombstone/âncora divergente e legado canônico sem geração não são reabertos. Falha após INSERT da âncora reverte todos os efeitos; corrida/retry sob as mesmas travas não duplica earned. Novo perfil real fica ready com âncora já presente e lê me imediatamente, sem primeira escrita em avatar. Produtor não exige Study nem chama HTTP sob lock. Inventário7 antigo permanece intocado.

## Checkpoint implementado, congelado para revisão Root

Manifesto exato: `.tmp/learner-materialization-v2-manifest.json`; repasse: `.tmp/learner-materialization-v2-handoff.md`. Sem DDL. O método V1 interno ficou estritamente readonly sobre recibo concluído e hash original; ausência/pending não cria nem reconcilia estado. O endpoint V1 canônico responde202 sem efeitos. O inicializador financeiro legado separado mantém sua ordem de guards e recusa alvo canônico. Os schemas Core V1 mantiveram SHA idêntico.

O projector Auth exige P/A/custódia/família e igualdade UTC6 profile↔intent. Claim com divergência persiste needs_action sem cancelar/alocar e continua para a próxima criança; complete repete o vínculo. A fila existente continua única, sem SID/JWT no comando durável. Members grava registry, âncora222, operação e earned na mesma TX com timeout restante antes de cada SQL, clock monotônico e guard final; ACK V2 preserva a primeira versão pedagógica.

RED SQL controlado0/1 removeu somente a correlação com a geração original e mostrou o job divergente sendo selecionado. O arquivo foi restaurado byte a byte/SHA no finally. GREEN: Core/transportes28/66; Auth criação65/312; canônica Members19/80; regressões adicionais geração+persona13 casos; Auth→Members real1/7 e persona real1/23. A prova real confirma a âncora UTC6 antes de ready e leitura de avatar sem gravar configuração. G3 me ainda não está cortado; não atribuir a essa prova um aceite do me nativo.

Os sete registros antigos de staging continuam sem adoção. Produção/outros ambientes e implantação permanecem com Root. Não houve ativação operacional, nova política, fonte comercial ou conclusão de G3/ranking. Root deve acrescentar os dois arquivos SQL novos às listas explícitas do CI e revisar o rollout Members antes do produtor Auth V2.

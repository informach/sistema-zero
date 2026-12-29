# G3 — coorte factual, ranking e liga

Levantamento somente leitura sobre o checkout compartilhado, após o inventário `.tmp/g3-native-cut-inventory.md`. Nenhum produto, schema, SQL, configuração ou ambiente foi alterado nesta investigação.

## Decisão a preservar

`docs/implantacao/fase-1/direitos-acesso.md:17–20,171` mantém a regra V1 e compara direitos positivos em sombra. Corrigir identidade/origem financeira não autoriza trocar a participação no ranking por uma concessão positiva, criar SKU ou fabricar matrícula. O Arquipélago é a exceção já aprovada. Novas regras/progressões adultas da F2 não fazem parte desta correção; preservar o comportamento adulto existente com namespace factual.

Persistência de aprendizagem continua em **P + A histórico + geração**. A sessão atual é B. **C** é a origem financeira factual atual: para família, `family_accounts.legacy_owner_user_id`; no legado privado qualificado, o dono factual; no adulto, a própria conta. C conhecido/null não é C indisponível/unqualified. A remoção de A não encerra P; a origem familiar pode referir C histórico sem transformar C em autorizador ou exigir que faça login.

## Gaps confirmados

1. `gamification.repository.ts:1292–1365` confere a matrícula do viewer pelo argumento accountId, mas a coorte continua filtrada por `gamification_profiles.account_id` em1328. `listRanking:1367–1577` e `rankProfiles:1585–1637` repetem esse filtro. Trocar somente o argumento do viewer por C deixa a própria linha P/A fora da coorte: com XP positivo, pode resultar **position1/total0**. Pares cujo A perdeu matrícula, mas C atual possui matrícula, também desaparecem; o inverso admite indevidamente quem só tem a matrícula antiga de A.
2. `GetRankingLeaderboardService:73–100` e `GetLeagueService:95–109` recebem contas resolvidas pelos headers. Rotas ainda ativas em `members.routes.ts:818–838` usam `resolveUserId/resolveAccountId`, sem o contexto nominal atual dos cinco hunks G3. `NativeOwnGamificationService:67–77` mantém uma recusa503 explícita quando ranking é solicitado; esse hold é correto, mas precisa da coorte qualificada para o corte utilizável.
3. `GetLeagueService:64–84` cria membership lazy. `listLeagueCohort:1778–1814` filtra `league_membership.account_id`, que também é origem histórica, como se fosse C. Membership não é leitura inerte e não pode ser gravada antes da conferência completa. A escrita atual tem unique por perfil/audiência/semana e ON CONFLICT DO NOTHING; a nova unidade deve ler/devolver o vencedor persistido sob lock, sem retornar um tier calculado que perdeu a disputa.
4. Consumidor adicional fora da tabela inicial: `get-public-profile.service.ts:90` chama getRanking com `profile.accountId=A`. Está composto em `composition-root.ts:1141/1727`, com rota ativa `members.routes.ts:885–892` e cliente `member-shell/src/server/clients.ts:937`. O Admin também chama o mesmo motor por `admin.routes.ts:186` → `ListRankingService:44`; não deve ter uma coorte diferente. `rankProfiles` permanece no serviço antigo de children-stats, mas seu cron antigo não está mais composto: `composition-root.ts:705` já monta SendCurrentParentReportsService. Não gastar uma correção de rota financeira morta como se fosse o gate atual.
5. O cursor atual liga audiência + viewerUserId, XP e snapshot MVCC (`domain/ports/ranking-cursor.port.ts:3–12`; `ranking-cursor.codec.ts:12–18,47–53`). Não liga a geração do viewer. O novo percurso precisa recusar cursor de outra identidade/geração sem reinterpretá-lo como a geração nova.
6. Hidratação de ranking/liga usa `getProfileIdentities(ids)` por UUID (`GetRankingLeaderboardService:157–190`; `GetLeagueService:172`). A rota Auth atual `/profiles/batch` projeta identidade ativa sem expectativa de geração. Não basta corrigir C e depois juntar nome/opt-in de uma geração recriada. A foto/Jornada dos pares também precisa permanecer vinculada aos mesmos sujeitos qualificados. Opt-in de perfil público controla link/identificador; não confundir com a chave Members ranking, que remove participação.

## Reuso factual: extrair Pensa sem inventar participante

Já existe a observação adequada em `Auth/infrastructure/persistence/drizzle/pensa-participant-facts.repository.ts:85–178`:

- adulto: lifecycle atual + geração e financialOrigin adult_self;
- criança: lifecycle P/A/UTC6, vínculo original quando existe, registrationKind, família atual e origem financeira;
- retorno explícito not_current (ausente/origem/geração divergentes), known C (incluindo null) ou unqualified;
- primitivas já extraídas: `learner-legacy-origin-facts.ts:14,31,49`, `readLearnerProfileLifecycleFacts`, `readLearnerProfileRegistrationFacts` e `readLearningAccountLifecycleFacts`.

Plano mínimo de extração:

1. Criar `Auth/infrastructure/persistence/drizzle/subject-financial-facts.reader.ts`. Mover **literalmente** o corpo de observe para `readSubjectFinancialFactsOn(tx, target, beforeSql)`, onde target contém identidade e geração; não recebe SID, papel ou propósito Pensa. Manter exatamente as decisões/falhas/consultas, sem inferir namespace por UUID. O wrapper Pensa chama essa função e continua emitindo o mesmo contrato/hash/resultado. Seus testes de protocolo e SQL são regressão obrigatória da extração.
2. Criar um leaf Core de propósito `ranking_cohort_facts_v1` e um produtor Auth próprio, somente S2S Members. Pedido: operationId, lista ordenada/sem repetição de targets explícitos `{identity,generationCreatedAt}`, janela original. Resposta: eco, hash, checkedAt/validUntil e **uma observação por target**, sem omitir unqualified. Não chamar o endpoint Pensa nem fabricar aceite de participação. Batch pode seguir o limite técnico50 do lifecycle já existente; isso não limita a população do placar.
3. Wrapper Auth usa uma RR readonly por batch e budget original antes de todas as consultas, reutilizando a função acima. Se for necessário enriquecer identidade pública, acrescentar uma projeção mínima correlacionada por kind/P/A/geração/detailsVersion; não incluir email/nome de responsáveis nem ampliar o endpoint antigo de UUIDs. É uma leitura factual, não uma licença ou autorização para impersonar o par.

`DrizzleProfileCohortRepository:18–38` é apenas enumeração P/A com upperBound, inclusive pending/inativos; o próprio contrato diz que não é autorização nem snapshot duradouro. Pode ajudar inventário, mas **não prova C, matrícula ou participação**. `CurrentLearningActorContext.financialOrigin` continua correto para o viewer próprio; não basta para autorizar toda a população.

## Unidade implementável da coorte

Proponho uma porta/facade `CurrentGamificationCohort` compartilhada por getRanking, listRanking, rankProfiles, perfil público e liga. Ela não cria conta, licença ou grant e não devolve uma lista substituta inventada.

### 1. Captura local curta

Enumerar **todos os candidatos relevantes no Members antes do filtro por matrícula de A**, com kind, P, A, geração qualificada, versão/hash dos fatos e critério de participação. Paginação completa; sem LIMIT100 transformado em população. Para ranking, candidatos são os perfis da audiência com XP>0 e não privilegiados; para liga, são os memberships reais da semana/tier, inclusive zero XP. A mesma UUID em adult/kids permanece separada pela audiência/kind, com origem e geração verificadas.

A ausência de âncora ou registros órfãos não permite criar uma geração por conta própria. Em particular, league_membership e seus campos de origem precisam entrar na qualificação/inventário quando esse consumidor for ligado. Uma tabela global de geração não deve ser usada para adotar uma membership antiga sem prova. A coorte legada pendente precisa de classificação operacional antes do corte, não de503 permanente, concessão manual ou relógio atual como birth.

### 2. Auth fora de transação/locks Members

Resolver todos os batches factuais com **a mesma janela original**, até o menor prazo do viewer/JWT/fontes, sem renovar2s a cada página. Pode haver concorrência limitada entre RPCs; não realizar HTTP dentro de TX Members. Cada resposta precisa conter a lista completa correspondente, eco/hash e tuplas exatas.

- lifecycle factual terminal/not_current: tratar explicitamente conforme a identidade observada, sem readotar geração nova;
- C known/null: ausência de matrícula V1 pode ser demonstrada; não consultar A/B como fallback;
- qualquer C unqualified, fonte ausente, timeout ou página faltante entre os candidatos participantes: cálculo indisponível/hold. Não ranquear uma população parcial e não inserir viewer para compensar.

Não há promessa de transação distribuída entre Auth e Members: são fatos com leases curtos e uma fotografia SQL local. Para ultrapassar o prazo/volume, retornar indisponível e refazer uma operação nova; não reutilizar provas vencidas ou somar batches parciais.

### 3. Revalidação local e cálculo/efeito

Abrir uma nova transação curta Members após os RPCs. Reler o conjunto/fingerprint completo dos candidatos visível nessa fotografia e verificar kind/P/A/geração e os fatos que alteram participação. Se divergir da captura, recusar e refazer; nunca inventar um delta local de coorte sem Auth. Alterações concorrentes posteriores à fotografia seguem a semântica MVCC já existente.

Usar os resultados factuais como VALUES/CTE **interno tipado**, junto aos registros reais: o vínculo persistido continua A, e o filtro `accountsWithEntitlement` passa a testar C. Reutilizar `activeAudienceAccessPredicate`, `accountHasFullPlan`, `countsAsOtherEntitlement` e `shownInRanking` de `gamification.repository.ts:145–228`; não substituir a regra negativa por um grant positivo. O viewer com matrícula pode ler o board mesmo antes de pontuar; sua participação/posição continua ausente com XP0.

Para ranking, manter RR readonly, competição1224, XP>0, o replay por snapshot/xmin do ledger e a paginação+1. Não pôr XP variável no fingerprint de identidade, mas conferir novamente o conjunto de candidatos/critério XP>0 antes do cálculo. Cursor novo deve ligar kind/id/A/geração do viewer. Cada página requalifica os fatos comerciais atuais, como a implementação V1 já relê expiração; o snapshot antigo conserva XP, não concede uma licença passada.

Para liga, usar a mesma fonte de coorte e o engine existente `domain/gamification/league.ts`. Resolver/reler membership, somar XP, decidir tier e gravar/devolver o vencedor na mesma TX nativa, sob locks próprios e janela até o efeito/retorno. Preservar league_membership.account_id=A histórico; C vem da fonte, não sobrescrever a coluna. Reusar a primitiva de escrita com unique; não criar motor/cron ou duplicar as tabelas.

## Regras V1 que não podem se perder

- Ranking: XP>0; quem ainda não pontuou não recebe posição sintética.
- Liga: membership real pode ter XP0 e ausência de gamification_profile; SUM sem eventos pode ser0 factual. Não usar a enumeração XP>0 do ranking para excluir esses participantes.
- Ranking opt-out remove a criança do placar e da liga corrente. `listLeagueCohort:1806–1809` conserva a coorte de semana já fechada quando a chave muda depois. Não aplicar a chave atual retrospectivamente.
- Fechamento lazy usa matrícula/familyTier com o `now` atual na régua existente; não reconstruir um C histórico diferente sem decisão comercial nova.
- Empates1224, semana SP, massa mínima5 e promoção/rebaixamento atuais continuam iguais. Fonte incerta não vira posição1, total0 ou semana amistosa fabricada.
- Só instituição/plano pelo código e matrículas neutras continuam sujeitos à regra negativa existente. Não adicionar SKU/grant nem inferir globalCommunity/ranking só por haver Jornada/biblioteca positiva.

## Demais consumidores G3

Os cinco hunks próprios já usam CurrentActor e o store nativo; `native-own-mission-facts.ts:24–76` lê licença V1 de C e mantém P/A para progresso. `AccessCheckService.executeQualified` já pode ser reutilizado dentro da TX com matrículas efetivamente lidas de C. Known/null é tratado explicitamente ali; não substituir por A/B.

- `GetChallengeService:48–60` pode preservar tema público, mas `entered` é fato privado do sujeito atual: leitura nativa/geração, sem flag de criança derivada de UUID adulto.
- `RecordStudioRemixService:51–76` ainda usa AccessCheck de conta genérica e self-remix por authorId==userId. Precisa da fonte factual Hub com namespace/origem/geração do autor do play e do aceite de criação/remix real. Só comparar UUID é incorreto para adulto/filho coincidentes; dono desconhecido não vira “outro”. Reusar licença V1/continuidade do FreeToolAccessService e a premiação transacional existente, sem fake Study.
- `RecordStudioActivityDayService:48–68` aceita POST sem prova de save e usa conta genérica. O mínimo é derivar o marco de um commit/recibo de criação nativo efetivamente aceito (`NativeFreeCreationsService:117–125`/repository.commit), mantendo a régua diária/idempotência do ledger. Não basta uma nova fachada autenticada para o mesmo POST vazio.
- `GetStudioUnlocksService:65–107` une currículo atual/congelado e pode congelar grants no GET; rota ativa `members.routes.ts:664–672`. Reutilizar essa união, mas sob contexto/bindings/geração e TX nativos, separando read de freeze. Paleta curricular não concede produto: não tomar a licença de aula como licença do editor livre nem exigir novo SKU para conservar conquistas.

## Positivos existentes e sombra

`AccessRightsRepository.evidence` + `AccessDecisionService.decide` + `licenseCoverage` já existem. O primeiro lê fonte/alocação/vigência reais; o segundo exige ator factual e auditoria. **Não chamar decide para pares fabricando VerifiedActor**. `AccessShadowService` já compara ferramentas e cursos sem mudar a decisão V1. Core ResourceRef não tem um grant de ranking isolado; não inventá-lo para corrigir C. Qualquer ampliação de comparação social usa a superfície/recurso comercial real e continua observação até aprovação do corte.

## Provas mínimas do próximo checkpoint

1. A removido, B atual, C distinto; C com/sem matrícula e Cnull conhecido; qualquer candidato unqualified impede contador parcial.
2. Pares com A/C divergentes, adultoUUID=P e geração recriada; candidato/opt-out mudando entre captura, Auth e SQL; não retornar posição1/total0.
3. Mais de um batch/página e página vazia só quando factual; coorte completa e fonte lenta expira sem renovar.
4. Ranking XP0 sem posição versus membership real XP0 na liga; empates/massa mínima; opt-out corrente não reescreve semana fechada.
5. Duas leituras concorrentes criam uma membership e devolvem o mesmo vencedor; rollback quando janela vence durante a escrita.
6. Perfil público/Admin/`me?ranking=true` usam o mesmo motor, e nomes/fotos/links pertencem às mesmas gerações qualificadas.
7. Extração Pensa sem alteração observável dos contratos/decisões; sombra positiva sem efeito na régua V1.

## Nota sobre a unidade anterior

O congelamento de jogos permanece registrado em `.tmp/weekly-parent-report-games-manifest.json`. Após esse freeze, Root corrigiu apenas as fixtures Hub (tupla/guard do índice no RR e resposta HTTP conforme DTO, sem casts), com focal17/136. A divergência dos dois testes em relação aos hashes originais é conhecida e deve ser preservada. Não houve nova edição desses arquivos por este levantamento.

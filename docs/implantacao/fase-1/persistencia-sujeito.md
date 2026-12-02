# Persistência por sujeito — P1-02

LearningStorageContext explicita adulto ou perfil infantil. Para criança, exige
o scope resolvido no Auth, com ator atual, proveniência histórica e janela. O
contexto é capturado/validado antes do primeiro await e não aceita uma negativa
como prova. Não é autorização comercial, cobrança ou consentimento.

## Unidade de trabalho

withLearningStorageRead e withLearningStorageWrite centralizam lifecycle e prazo.
A leitura é readonly/repeatable read. A escrita mantém locks e efeitos locais na
mesma transação; não chama HTTP sob locks. O timeout SQL usa o prazo restante,
não um intervalo reiniciado depois da espera. A conferência depois do SQL
desfaz também a classificação se a janela vencer. Recuo/invalidade do relógio
falham fechados. Alterar o contexto original durante a espera não muda o
snapshot capturado ou estende o prazo.

Adulto usa cerca do accountId. Criança usa cerca do profileId e snapshot real do
criador, compartilhando lockCanonicalLearnerProfile com a materialização. O
helper foi renomeado para refletir seu domínio, sem alterar a migration186.
Registra classificação sob declaração atual do produtor, sem fake account e sem
ignorar exclusão por flag. Cerca do login histórico não encerra a criança; cerca
infantil terminal não encerra adulto com UUID igual. Erros de ciclo de vida agora
pertencem ao domínio learning, compartilhado com recursos nativos.

## Preferências sem colisão

0187_perpetual_energizer, gerada oficialmente, cria somente learning_preferences
com chave `(subject_kind, subject_id)`. Não cria outro userId/storageId nem usa
família ou guardião na chave. A paleta e o comportamento visual continuam os
mesmos; adulto e criança podem escolher cores diferentes mesmo com UUID igual.
DrizzleLearningPreferencesRepository aceita contexto tipado e não consulta a
tabela antiga como fallback. Entrada inválida não vira reset silencioso.

A tabela profile_preferences antiga permanece apenas para os runtimes que ainda
a utilizam. Não há cópia de dados de teste nem adapter de compatibilidade. O
preflight de01:36UTC confirmou produção vazia; verificar novamente antes do
cutover. Se houver dado produtivo, a troca exige migração qualificada, sem
presumir namespace pelo UUID ou apagar escolhas silenciosamente. Remover código
e tabela antigos exige retirar os writers de todos os ambientes e confirmar a
janela operacional; não incluir DROP numa cadeia aplicada antes dessa retirada.

A purga legada já recusa escopo canônico antes dos efeitos. Para a tabela nova,
apaga somente subject_kind=adult_account com o accountId exato, sem OR pelo
criador. Remoção adultaV2 e exclusão infantil continuam procedimentos separados.

## Provas e pendências

Novos testes SQL12/40: namespace com UUID igual, login cercado, criança encerrada,
mudança de delegador, origem incompatível, prova vencida, mutação durante espera,
rollback depois de locks e INSERT, timeout real e purga. Remover a conferência
pós-escrita reproduziu persistência fora do prazo (RED0/1); restaurar produziu
rollback completo (GREEN1/3). Os scopes usados nesse teste são fixtures do
contrato Auth; não apresentar como E2E entre serviços.

Regressão focada SQL68/286 inclui os12 casos, materialização14/60 e capacidade
42/186. Jornada/purga legadas49/256 passaram. Após mover os erros para learning,
materialização+namespace26/100 passaram novamente. Core7/10 aprovado. Checks
Biome, drizzle-kit check e segurança de índices passaram. Extração de
transientSqlFailure preserva a lógica de capacidade anterior. Revisão
independente sem achado material; nenhum review vazio criado.

Preflight de02:05UTC em01/12/2026 foi somente leitura: tabela nova ausente nos
dois ambientes, Members staging8ad/prodd726, classificação canônica186 ainda
ausente em ambos. Nenhuma escrita remota, backfill ou mudança de chave ativa.
Migrações publicadas até187 permanecem imutáveis. Gate de reconciliação do journal
Members em produção permanece obrigatório antes de promover a fase.

## Resolução por requisição e corte das preferências

createLearningStorageRequest captura os headers autenticados e exige a credencial
interna configurada inclusive em desenvolvimento. O contexto student determina o
namespace infantil antes de comparar UUIDs. Perfil, autorizador atual e SID são
conferidos pelo produtor Auth; a preferência própria do responsável pertence ao
namespace adulto, sem torná-lo um aluno adulto. Contextos de suporte ainda não
qualificados são recusados, sem atribuir uma ação à criança.

Chamadas concorrentes na mesma requisição compartilham a consulta em andamento.
Não há cache global entre requisições. Uma operação longa renova a conferência
vencida antes da próxima persistência, sempre fora dos locks SQL. Ator e origem
histórica permanecem fixos; mudança de proveniência, revogação, erro ou relógio
inconsistente encerram aquela requisição. A janela é conferida também depois da
resposta, impedindo que fila/latência transformem uma prova vencida em contexto
válido. A persistência continua responsável pelo prazo até o efeito SQL final.

LearningPreferencesService e learningPreferencesRoutes estão preparados, SEM DI
ou registro na aplicação pública. GET/PUT conservam a URL e o corpo `{ palette }`,
rejeitam campos extras e usam `private, no-store`. O teste HTTP demonstra a
separação adulto/criança com UUID igual; ele usa stub de contrato para o Auth e
repositório em memória, não substitui a prova SQL nem comprova integração remota.
Unidade/HTTP do resolvedor31/74 e transporte25/35 passaram (conjunto56/109).
Revisão independente somente leitura sem novo achado; nenhum round vazio criado.

As rotas GET/PUT de preferências já usam LearningPreferencesService e o repositório
nativo; o action-check lê a cor pelo mesmo repositório (etapa 2, área E0).

## Etapa 2 A1+A2: consumidor → sujeito → prova (atualizada por área)

O sujeito de cada requisição de aula vem de `createLearnerSubjectFactory`
(`interfaces/http/learner-subject.ts`), sobre `createLearningStorageRequest`, uma vez por
requisição e fora de lock. Aluno Kids = `learner_profile` atestado pelo Auth; adulto em
curso adulto = `adult_account`. Não há fallback para o adulto, o pagador ou o curso atual.
Suporte (impersonação) recebe 403 "Esta sessão de suporte não abre aulas da criança.".
A equipe com a prévia (`isPrivilegedActor`) lê sem gravar fato nem trancar seção.

| Consumidor | Sujeito / porta | Prova | Área |
|---|---|---|---|
| action-check (`{revision, operationId}`) | `LearnerSectionProgressionService.checkAction` + `DrizzleLearningPlatformActionRepository` | SQL storage-context 274/0 (expiração no INSERT, replay); HTTP platform-action 11/0; BFF; componente RED/GREEN | E0 |
| settle de seção em navegação, ajuda, save, attempt, warm | `LessonSectionGate` → nativo `assertSection/assertBlock` | suíte HTTP Members 2925/0 | E0 |
| visão da aula, conclusão (settle), ebook, carryover, art-slots, showcase, entrega própria, certificado GET | `LessonSectionGate` (nativo `readAccessible/read/assertBlock/blockAvailable`) | suíte HTTP Members 2925/0 | E0 |
| relatório admin e verificação de projeto | leitura legada sem gravar (o `read` legado não persiste mais) | idem | E0 (project-check sai em E4) |

Ramo transitório: a rota interna showcase-eligibility ainda usa o caminho legado de
leitura (sem gravação) até a área E5; o `LessonSectionGate` concentra esse ramo e sai
em E8. Os writers das demais fontes (atividades, conclusão, quiz, entregas, bindings)
continuam legados até as áreas E1–E7: 409 em fato tardio sem binding é esperado até a
recaptura do último commit.

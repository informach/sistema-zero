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
Migrações publicadas até186 permanecem imutáveis. Gate de reconciliação do journal
Members em produção permanece obrigatório antes de promover a fase.

O novo repositório ainda NÃO está na DI ou nas rotas públicas. Próximo: resolvedor
por requisição e integração de preferências após confirmar o produtor Auth
implantado; converter os demais writers/readers, Jornada/coorte/jobs/conversas,
ferramentas e Hub e concluir remoçãoV2/UX. P1-02 permanece aberta.

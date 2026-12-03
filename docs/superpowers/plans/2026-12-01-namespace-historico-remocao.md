# Namespace histórico na remoção adulta

**Objetivo:** corrigir046001 sem classificar histórico infantil pelo catálogo
atual e sem autorizar o protocolo destrutivo enquanto046002/003 estiverem abertos.
**Especificação:** reviews-046/issue_001.md; ADR007; proposta comercial exige
preservar criança/histórico mesmo após a saída de um responsável.
**Execução:** coordenação inline, executing-plans e verification-before-completion.
**Stack:** TypeScript, Drizzle/PostgreSQL, Bun1.3.11; sem migration ou nova dependência.

## Decisão e limites

Excluir por audience atual é incorreto; reclassificar todo legado pelo catálogo
repete o erro. Adota-se identificação histórica já existente e preservação
explícita da ambiguidade. Não inventar subjectKind para registros antigos.
Não inferir namespace pela conta criadora, por coincidência UUID ou pelo público
atual de um curso/espaço. Recibos novos usam versão2 da política; não alterar
recibos duráveis anteriores. Eles não passam a estar homologados por esta mudança.

## Unidade1: Members

Arquivos: adult-removal-peer.repository.ts e tests/db/adult-removal-peer.test.ts.
Usar learning_lesson_subjects(subject_id,lesson_id,subject_kind) para as nove
famílias de fatos por aula; somente binding adult_account explícito autoriza
DELETE. Preservar learner_profile mesmo com UUID igual e após curso Kids→adult.
Sem binding, contar como ambiguous_<tabela> e manter linhas intactas. Certificado
só sai com subjectKindadult e conta de proveniência coerente; null/contradição
vai para ambiguidade. Avaliação de curso sem namespace histórico é ambígua.
Bindings adultos permanecem como metadados de classificação, contados à parte.

- [x] Acrescentar SQL RED com troca das audiências dos cursos, UUID igual,
  binding infantil/adulto, progresso sem binding e certificados com/sem sujeito.
- [x] Substituir subqueries do catálogo por binding histórico; separar passos
  de retenção ambígua; manter fatos explicitamente segmentados por audience.
- [x] Provar exclusão adulta histórica, criança intacta, legado ambíguo contado
  e replay imutável no banco descartável da suíte access-rights.

## Unidade2: Hub

Arquivos: adult-removal-peer.repository.ts e tests/db/adult-removal-peer.test.ts.
Reações/leitura/silenciamentos/tópicos/comentários/moderation_seen não têm
namespace histórico de sujeito: preservar e contar como ambiguous_<tabela>,
sem juntar ao catálogo atual. Appeals.spaceAudience é snapshot histórico
próprio e continua autorizando exclusão apenasadult. Não retirar esse filtro.

- [x] Acrescentar SQL RED que troca as audiências dos espaços antes da purga:
  interações do UUID igual permanecem e appeals seguem seu snapshot original.
- [x] Remover classificação por espaços/canais/tópicos atuais e explicitar as
  retenções ambíguas no recibo da políticav2.
- [x] Provar retorno imutável/replay, ausência de efeitos sem confirmação e
  transação atômica. Banco loopback criado e removido com nome validado próprio.

## Aceite do recorte

- [x] Revisão independente e Biome dirigido; SQL dos dois serviços sem skips.
- [x] Registrar prova e novas políticas sem afirmar limpeza final ou completar
  P1-02.046002 cerca de escritores e046003 destinação/aceite de retenções seguem
  abertos; worker permanece false. Tipos/SQL remotos do novo SHA são obrigatórios.

Qualificação do recorte: SQL Members4/32 e Hub3/17, revisão final limpa;
base920636215 passou tipos46779668535 e SQL46779668447. O conjunto9d15a14da
passou novamente SQL46787310608 nos sete serviços. Prova de046001, sem
qualificar046002/003, purga remota ou conclusão da fase.

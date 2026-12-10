# Autoria tipada do Multiplayer: contrato de leitura

> Execução: `executing-plans`, em sequência, com revisão e provas por lote. Este é o primeiro lote da adequação das MP-09/10, sem alterar seus critérios de aceite integral.

**Objetivo:** representar autoria infantil e adulta sem interpretar conta criadora, responsável atual ou pagador como autor.

**Arquitetura:** expandir os contratos antes dos escritores. O vínculo histórico conserva sua forma e material de owner byte a byte; o vínculo v2 usa `LearningSubjectSchema`, referência explícita do artefato e evidência integral correlacionada. Integridade de recibo não concede guarda, aprendizagem, hospedagem ou admissão.

**Tecnologias:** TypeScript, Zod, JSON canônico existente, SHA-256 Web Crypto, Bun 1.3.11.

**Especificação:** [adequação Família/Kids/Escola](2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md), seções 3, 4, 7 e 9.

## Limites deste lote

- Reutilizar `LearningSubjectSchema`; namespaces diferentes continuam distintos mesmo com UUID igual.
- Não habilitar Escola por conversão de `institution`; registros históricos continuam legíveis.
- Preservar o owner original do artefato, sem recalculá-lo com o responsável atual.
- Conservar a evidência exata de cada revisão. Ler r1 não consulta a prova mutável de r2.
- Nenhum escritor operacional passa a produzir v2 neste lote. Storage, outbox, fontes atuais e leitores operacionais ainda precisam do lote seguinte antes do corte.
- Não modificar migrations, dados remotos, grants, preços ou deploy.

## Inventário conferido

O vínculo atual está em `core/src/multiplayer/publication-binding.ts`; o verificador Members recusa identidade `account` e consulta propriedade pelo par conta/perfil. Persistência, projeção, intervalos e refresh financeiro usam esse mesmo par. A cota ainda usa `authorProfileId`. Esses contratos não podem consumir v2 por substituição textual.

O Hub já declara `authorIdentity` explicitamente em sua prova, junto da reserva, contexto e snapshot. A referência de artefato vem do serviço de runtime com publicação, revisão, sourceHash e artifactHash. O ownerHash da busca precisa ser conservado. Auth fornece ciclo do perfil separado da conta criadora; o propósito de controles parentais comprova apenas `manage_consents` e não pode ser reutilizado como concessão financeira ou admissão.

A purga antiga de Members já recusa sujeitos infantis canônicos por `assertLegacyPurgeHasNoCanonicalLearners`. Portanto o novo desenho deve preservar essa cerca e acrescentar remoção por sujeito tipado, sem retirar a recusa atual.

## Tarefa 1: contrato v2, integridade e eventos compatíveis

**Arquivos:**
- Criar `packages/core/src/multiplayer/publication-binding-v2.ts`.
- Criar `packages/core/src/multiplayer/publication-binding-v2.test.ts`.
- Modificar `packages/core/src/multiplayer/index.ts` para exportar contratos.
- Modificar `packages/members/src/infrastructure/persistence/drizzle/studio-publication-binding.repository.ts` para validar o evento histórico produzido com o contrato compartilhado.

**Interfaces:**
- `PublicationBindingV2Schema`: `version: 2`, publicação/revisão, autor `LearningSubject`, audiência, espaço público/familiar, `artifactOwnerHash`, `ownershipVersion`.
- `PublicationBindingEvidenceV2Schema`: `version: 2`, autor tipado, prova Hub integral e referência de artefato `{publicationId, revision, ownerHash, sourceHash, artifactHash}`.
- `StoredPublicationBindingV2Schema`: vínculo, evidência, `receiptId` e `receiptHash`, com correlação exata entre todas as referências.
- `PublicationBindingReadSchema`: união estrita do formato histórico e v2, sem migração implícita.
- `PublicationBoundEventSchema`: união dos eventos v1 existentes e v2 com vínculo explícito e referência do recibo.
- `publicationBindingEvidenceV2Material(evidence): string`: JSON canônico com domínio e versão explícitos.
- `readStoredPublicationBindingV2(value: unknown): Promise<StoredPublicationBindingV2 | null>`: valida correlações e SHA-256; não valida autoridade atual.

- [x] Criar casos de leitura dos dois formatos, mesma UUID em namespaces distintos, adulto sem perfil e recusa de campos de autoridade ou dados privados.
- [x] Executar o arquivo isolado antes da implementação; a ausência do módulo deve reprovar.
- [x] Implementar schemas e verificação de integridade. Recusar divergências de publicação, revisão, autor, audiência, espaço e ownerHash; conservar os três hashes distintos.
- [x] Cobrir adulteração do corpo e do hash, r1 após r2, prova mutada depois da leitura, origem institucional histórica sem conversão e eventos fora da versão.
- [x] Validar o evento v1 antes da escrita na outbox, sem mudar seu JSON canônico.
- [x] Executar regressões dos vínculos, proveniência, política e tipos do Core; conferir formato e revisão do diff.
- [x] Registrar os resultados e comitar o lote. Não marcar MP-09/10 nem MP-30–38 concluídas.

Comandos, executados a partir dos respectivos pacotes, sem `.env`:

```powershell
bun --no-env-file test ./src/multiplayer/publication-binding-v2.test.ts
bun --no-env-file test ./src/multiplayer/publication-binding.test.ts ./src/multiplayer/publication-provenance.test.ts ./src/multiplayer/hosting-policy.test.ts
bun --no-env-file run typecheck
```

## Revisão de saída

O aceite deste lote exige: legado semanticamente idêntico, v2 sem perfil fictício, integridade conferida, nenhuma autoridade inferida de um hash e nenhuma ativação de escritor novo. O lote seguinte deve integrar persistência por sujeito, recibos imutáveis, evento transacional e suas provas SQL antes de qualquer escritor operacional v2. O cronograma integral e as dependências continuam no plano normativo, sem criar outro número de MP.

# Multiplayer: origem nativa da autoria

> Execução sequencial com `executing-plans`, `no-workarounds` e provas antes de marcar tarefas. Lote das dependências MP-09/10 do fechamento MP-30–38.

**Objetivo:** conferir a autoria com a identidade de aprendizagem já aceita na publicação, os fatos atuais de Auth e a revisão exata do runtime.

**Arquitetura:** o Hub lê sua tabela `learning_publication_subjects` na mesma transação da proveniência. Members consome essa fonte e o lifecycle já usado por `CurrentLearningActor`, sem transformar fatos de lifecycle em guarda ou licença. O vínculo histórico e sua rota continuam compatíveis; nenhuma escrita nativa é habilitada antes da persistência e dos consumidores.

**Tecnologias:** TypeScript, Zod, Elysia, Drizzle/Postgres, SHA-256 e Bun 1.3.11.

**Especificação:** [adequação Família/Kids/Escola](2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md), especialmente autoria, geração, prazos e leitores anteriores aos escritores.

## Contratos e limites

- Usar `LearningStorageIdentitySchema`, `LearningSubjectSchema` e o lifecycle canônico existente. Não criar outra sessão, autoridade parental ou fonte financeira.
- A conta criadora é origem imutável do perfil, não seu responsável atual. O adulto tem identidade própria e não recebe um perfil inventado.
- Sem linha nativa aceita no Hub, a resposta fica não resolvida. A coincidência entre UUIDs ou nomes não classifica legado.
- O vínculo da reserva e o da thread precisam concordar em sujeito, origem, geração e curso. Ausência ou divergência não produz vínculo.
- O hash de owner continua apontando para o artefato original. Não procurar por outro responsável quando o hash não encontra a revisão.
- O lifecycle é uma fonte factual. Seu propósito já é usado pelo `CurrentLearningActor`; reusar a porta não concede publicação, admissão, hospedagem ou supervisão.
- As fontes originais conservam suas janelas e hashes. Não renovar a janela no consumidor nem substituir uma fonte indisponível por `true`.

## 1. Origem durável e produtor Hub

**Arquivos:**
- Criar `packages/core/src/multiplayer/publication-author-origin.ts` e seu teste.
- Exportar os contratos em `packages/core/src/multiplayer/index.ts`.
- Estender `packages/hub/src/domain/ports/studio-reservation-repository.port.ts` com leitura nativa.
- Reusar a leitura comum em `packages/hub/src/infrastructure/persistence/drizzle/studio-publication-proof.repository.ts` e acrescentar a leitura da origem na mesma transação.
- Acrescentar rota privada assinada em `packages/hub/src/interfaces/http/routes/internal.routes.ts`, sem Gateway público.

**Interfaces produzidas:**
- `PublicationAuthorOriginSchema`: versão 1, identidade de armazenamento, data de geração do perfil ou null para adulto, curso ou null para criação livre e aceite UTC6.
- `NativeStudioPublicationProvenanceSchema`: versão 2, proveniência histórica explícita e origem nativa correlacionada.
- `NativeStudioPublicationProvenanceReplySchema`: available/not-found/unresolved, sem inferir origem ausente.
- `StudioPublicationProofRepository.readNativeProvenance(publicationId, audience)`.

- [x] Provar namespace, identidade, creator snapshot, geração, cronologia e campos privados no contrato puro.
- [x] Implementar leitura transacional com ambas as linhas de sujeito, sem consultar Auth ou Members dentro do Hub.
- [x] Provar ausência, divergência, perfil e adulto no SQL próprio e o HMAC/limite da rota.

## 2. Consumo e verificação de Members

**Arquivos:**
- Criar `packages/members/src/domain/ports/native-publication-proof.port.ts`.
- Criar `packages/members/src/infrastructure/gateways/native-studio-publication-proof.gateway.ts` e seu teste.
- Criar `packages/members/src/application/studio/native-publication-evidence.service.ts` e seu teste.
- Expandir a evidência v2 do Core para aceitar origem explícita; o produtor nativo exige essa origem. Recibos estruturais preparados antes da expansão não viram fonte nativa.

**Interfaces produzidas:**
- `NativeStudioPublicationProofPort.read(publicationId): Promise<unknown>`. A fronteira do serviço valida a entrada desconhecida; o gateway concreto retorna a proveniência nativa ou null, sem cast para simular fonte qualificada.
- `NativePublicationEvidenceService.verify(publicationId, revision)` retorna candidato de vínculo v2, evidência integral, digest e identidade/geração conferidas, além da cerca da janela original para a persistência.

- [x] Cobrir negativas: fonte ausente, namespace/generation divergente, lifecycle adulterado, indisponível ou expirado, revisão trocada e owner não encontrado.
- [x] Reusar `createLearningEventDeliveryLifecycleHttpGateway` e `captureLearningEventLifecycle`; conferir a origem histórica e o registro atual sem exigir conta criadora ativa para a criança.
- [x] Correlacionar a revisão e seus hashes antes de retornar evidência. Corpo capturado antes dos awaits; nenhuma entrada de cliente se torna origem por parsing.
- [ ] Conferir regressões dos contratos e transporte, tipos, geração e revisão do diff. Registrar quais provas SQL/integração realmente executaram.

## Saída e sequência obrigatória

Este lote entrega as fontes e a verificação, não uma permissão de execução. Depois: persistência e evento atômicos por sujeito, consumidores de benefícios/cotas e publicação/SDK reais conforme o plano principal. Nenhuma MP é encerrada apenas pela existência destes DTOs. Não há alteração de banco compartilhado, contrato comercial ou deploy neste lote.

Evidências e limites: [revisão da origem nativa](../../qa/multiplayer/MP-09-10-origem-nativa-20261204.md). A geração atual atestada pelo Auth também integra o digest da evidência nativa; o formato estrutural preparado antes permanece legível sem promoção automática.

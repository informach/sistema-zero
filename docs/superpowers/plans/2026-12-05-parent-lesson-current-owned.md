# Rascunhos adultos de aula com sessão atual — plano FAM115

> **Estado:** APROVADO pelo Root em 05/12/2026. Execução coordenada FAM115: Comércio/Core+Members; Aprendizagem/BFF e codecs; Root/Gateway, UI e inventário. Sem commit/push nesta etapa.

**Goal:** Recusar novas leituras, reservas e confirmações de `lesson-studio`, `lesson-pinta` e `lesson-molda` após revogação da sessão adulta, preservando os formatos e os trabalhos existentes.

**Architecture:** Fachada adulta privada sobre o motor SQL e armazenamento físico atuais. Reutilizar a autoridade nominal e curricular existentes; transportar a janela original até SQL e assinatura, sem converter a conta em perfil infantil. A ativação integral do armazenamento canônico de criações é uma entrega distinta.

**Tech Stack:** Bun, Elysia, PostgreSQL/Drizzle, Gateway HMAC, member-shell/Next, codecs existentes.

**Spec:** Solicitação de fechamento FAM115 e proposta Família; evidência desta unidade em `.tmp/parent-course-drafts-manifest.json`.

## Restrições

- Implementação aprovada exclusivamente para a fachada CurrentOwned adulta sobre o armazenamento legado. O corte canônico global não está autorizado.
- Somente o ramo adulto de ferramentas de aula; Kids legado, Jornada39, editores livres e políticas comerciais permanecem fora da alteração comportamental.
- Nenhum novo propósito Auth, identidade simulada, licença FREE ou migração presumida.
- Fonte atual fora de TX; nenhuma chamada HTTP/R2 sob trava. Prazo original máximo de 2s, minorado pelo JWT e pela fonte curricular.
- Prévia de equipe, suporte, Study e contexto parental Kids não se tornam uma escrita regular própria.
- Quatro compradores não provam ausência de criações, pendências, pisos ou vínculos históricos.

## Caminho real e inventário de reuso

Hoje o `LessonPlayer` do Família chama `lessonDraftCloudFor(viewerId, 'adult')`; `lesson-draft-transport.ts` usa `createCreationsCloud`, e os shims `/api/creations/[tool]/[itemId]/*` delegam a `createCreationsRoutes`. Upload/read/commit seguem os métodos legados de `MembersClient` com `audience=adult`. `getSession` adulto valida o JWT localmente; o Gateway introspecta Kids/desktop, mas não o SID regular nestas rotas. `resolveAdultLearnerId` confere IDs/contexto, não consulta a sessão. A correção de namespace não substitui essa autoridade.

| Peça existente | Reuso / limite relevante |
| --- | --- |
| `application/creations/lesson-creation-access.service.ts` | `CurrentLearningActorAuthority` + `LearningCreationContext` + `AuthorizedLessonCreationContext`; reserva reconfere aula, publicação, bloco e seção. Operações próprias não simulam licença de novo início. Ainda não está ligada ao transporte de rascunhos. |
| `infrastructure/gateways/current-learning-actor-http.gateway.ts` | Adulto consulta `/auth/internal/own-regular-session` e lifecycle, correlaciona SID/conta/geração/eco e conserva janela. Reusar configuração existente. |
| `infrastructure/persistence/drizzle/creations.repository.ts` | `CreationSqlStore` é o motor único de quota, baseRevision/CAS, partes, commit, pisos e exclusão. `learningCreationStore` seleciona tabelas/chaves legadas com contexto por sujeito. Não expor essa factory estrutural por HTTP. |
| `learning-creation-context.ts` no Drizzle | `assertLearningCreationProvenance` exige bindings persistidos; não classifica histórico em GET. Verifica todos os fatos do dono/audiência, inclusive ferramentas livres e pisos, não apenas o bloco pedido. |
| `learning-storage-context.ts` | Locks adulto `members-account → creation-quota`, lifecycle e orçamento de SQL. O ramo novo ainda precisa fechamento explícito de constraints + relógio DB ao final da TX; o helper atual não executa esse flush. |
| `lesson-draft-transport.ts` / `creations-cloud.ts` | Fila por ferramenta, CAS/recuperação, mesmo formato de retorno e `sessionFetch` existente. Nenhuma necessidade de mover o adulto para `kids`. |
| `routes/pinta-lesson-draft.ts`, `server/pinta-lesson-seal.ts`, `server/studio-sealed-proof.ts`, `server/creation-download.ts` | Reutilizar codecs/verificação/assinatura; separar bytes potencialmente demorados da nova confirmação atual. Não reutilizar recibo FREE para autorizar ferramenta de aula. |

## Por que não basta montar NativeLesson agora

`NativeLessonCreationsService` e `DrizzleLearningLessonCreationsRepository` estão preparados, sem HTTP/Gateway/BFF. O adapter chama `canonicalLessonCreationStore`, seleciona `learning_creations` e exige `creation_source_controls.mode='canonical'` global em `assertLessonCreationSource`. Não é uma opção local de uma conta ou de um curso.

O protocolo `core/creations/lesson-creation-intent.ts` muda a admissão: comando durável por operationId/hash, geração UTC6, publicação, bytes e SHA gzip, encoding, partes e limites. Os três encodings são `studio_parts`, `pinta_lesson_document` v8 e `molda_document`. O bilhete dura 600s e usa chaves com geração; Pinta distingue upload temporário de objeto selado. O transporte atual não fornece todos esses fatos na reserva, e o signer atual não compreende automaticamente o prefixo desse protocolo.

`lesson_creation_intents` e `learning_lesson_creation_objects` já existem. O adapter retorna `LessonCreationRetirementEffect`, e `lesson-creation-objects.ts` admite/reconfere objetos e marca prazo de aposentadoria. Isso não é um worker completo: o worker canônico existente trata outra fila/tipo de chave. A prova DB preparada declara que o runtime positivo depende do importador/corte completo. A fonte atual também não demonstrou purga/worker final desses novos objetos em operação.

Ativar esse caminho exige, conjuntamente: corte/importação/classificação global, transporte dos três encodings, assinaturas do novo prefixo, recuperação de ACK por intention e claim/DELETE/ACK/purga próprios. Não recomendar isso como correção curta que preserva Kids legado.

## Menor recorte recomendado: current-owned sobre o store atual

### 1. Fachada nominal adulta e adapter qualificado

**Criar:** `application/creations/current-owned-lesson-creations.service.ts` e `infrastructure/persistence/drizzle/current-owned-lesson-creations.repository.ts`.

**Reusar/modificar pontualmente:** `lesson-creation-access.service.ts`, `lesson-creation-context.ts`, `creations.repository.ts`, `learning-storage-context.ts`, `learning-lesson-context.ts`.

- [ ] Receber somente ator `adult_account` extraído da sessão verificada pelo BFF; fonte atual é a instância existente de `CurrentLearningActorAuthority`, não claims de papel do navegador.
- [ ] Capturar `AuthorizedLessonCreationContext` existente por operação/tool/block. `reserve` exige currículo atual; read/export/remove próprios seguem a política própria existente; confirmação Pinta continua revalidando o contexto curricular exigido pelo protocolo. Não fabricar histórico, `startedAt` ou matrícula.
- [ ] A factory privada exige o objeto nominal, deriva owner/namespace de sua identidade e usa o MESMO engine/tabelas legadas. Não permitir que o chamador escolha `userId`, account, público físico ou contexto JSON.
- [ ] O ramo qualificado preserva o guard nominal em toda SQL, não apenas a cópia do prazo. Dentro da TX: locks existentes, lifecycle/proveniência, publicação/bloco/versão quando a operação exige currículo, CAS, orçamento antes/depois de cada consulta e guard final. Extrair literalmente a checagem curricular de `assertLessonCreationSqlContext`, sem importar a exigência de modo canônico para este store legado.
- [ ] Ao fechar a TX, com orçamento restante: `SET CONSTRAINTS ALL IMMEDIATE`, nova checagem `clock_timestamp() < deadline`, guard nominal final, sem novas escritas depois. Reutilizar o padrão qualificado de `activity-measurements.repository.ts`. Checar novamente após a TX para resposta, sem confundir isso com rollback.
- [ ] Preservar isolamento por geração. Se o adapter precisar de `qualifyCreationSubjectGeneration`, fazê-lo com a fonte nominal real e sua regra contra histórico sem âncora; não criar âncora apenas porque um adulto conseguiu login. O inventário abaixo decide a classificação necessária.

### 2. Transporte privado e fechamento do desvio legado

**Criar:** `interfaces/http/routes/current-owned-lesson-creations.routes.ts`, DTO privado e composição leaf. **Montar:** hunks explícitos em `composition-root.ts` e `interfaces/http/server.ts`.

**Gateway:** nova folha de rotas para `/members/internal/lesson-creations/adult/{list,read,download,reserve,confirm,remove,pinta-seal-prepare,pinta-seal-confirm}`, HMAC somente `member-shell`, token interno, sem JWT/human headers/query, bodies limitados por operação, no-store antes de parse. Nomes finais a confirmar na reserva de implementação; não reutilizar a rota FREE.

- [ ] Inputs/replies estritos e limitados. Reutilizar `LearningDeliveryActor` e `LearningOwnReadReceipt`, sem novo propósito Auth. O envelope precisa correlacionar operação/tool/block/revisão/comando e resultado/keys por eco/hash; o recibo genérico de identidade sozinho não autoriza qualquer arquivo.
- [ ] Cada chamada resolve a fonte atual antes do pool/SQL. Denied, outage e expiry são distintos e não viram lista vazia ou sucesso parcial.
- [ ] Após o BFF estar ligado, a rota JWT antiga deve recusar operações `adult + lesson-*` com erro próprio, inclusive list/read/commit/Pinta-seal. Não deixar um cliente chamar diretamente o caminho antigo para evitar a fonte. Manter Kids legado e ferramentas livres.
- [ ] Rollout conjunto BFF/Members/Gateway e remoção das réplicas Members antigas antes de considerar o desvio fechado. Uma nova borda não altera o binário antigo em execução.

### 3. BFF, prazo de assinatura e três codecs

**Criar:** `server/current-owned-lesson-creations-client.ts` e schemas privados leaf. **Modificar:** dispatch adulto lesson-* em `routes/creations.ts`, `routes/pinta-lesson-draft.ts` e composição `index.ts`; shims públicos podem permanecer.

- [ ] O BFF deriva ator com `learningDeliveryActor(user)`, exige regular própria ativa, compara viewer e SID do documento, encaminha `request.signal` e timeout restante. Os headers do browser não escolhem o ator.
- [ ] O cliente privado captura relógio antes do RPC, valida eco/hash/identidade/janela e expõe resposta em objeto privado com `assertCurrent`, como o cliente nativo FREE, sem chamar um recurso de aula de FREE.
- [ ] Reservar no SQL com prazo original; só assinar PUT/GET depois de validar a resposta. Conferir identidade, tool, block, revisão, partes e keys exatas antes de qualquer assinatura e revalidar antes/depois de cada assinatura e da resposta final. Não devolver conjunto parcial de URLs.
- [ ] Manter Studio manifesto+partes e formatos atuais, Molda document e Pinta v8 selado. Não exigir a migração para encodings/tickets NativeLesson como efeito colateral desta fachada.
- [ ] Os bytes podem levar mais de 2s: reserva/PUT aceitos têm seu prazo de transporte; não manter Auth sob locks nem rearmar sua janela. Ler/verificar bytes fora da TX e capturar NOVA autoridade de confirmação antes do novo efeito SQL. SID revogado impede confirmar; uma reserva antiga não concede essa nova autorização.
- [ ] ACK perdido conserva o mesmo pending/revision/comando conforme CAS atual. Não prometer dedupe durável por operationId que o protocolo legado não tem; operação de correlação do RPC não vira ledger financeiro/de byte fictício.

### 4. Documento e UI

**Hunks a reservar com Root:** layout/página de aula Família, `lesson-player-client.tsx`, `lesson-draft-transport.ts` e testes de lifecycle.

- [ ] Emitir SID regular verificado no documento de curso/aula: os layouts parentais atuais que têm meta não cobrem `/cursos`. `sessionFetch` já existe no cloud, mas não cria a prova ausente.
- [ ] Isolar instância/epoch por viewer + SID + lesson; A→B→A e mesmo usuário com SID novo não podem reaproveitar callback/estado/ACK antigo. Fechar epoch em layout cleanup.
- [ ] Preservar o flush final para a origem capturada quando o documento/sessão ainda o permite; confirmação posterior requalifica no servidor. Sessão fechada não recebe novo presign nem confirmação.
- [ ] Erro atual encerra/explica a operação e preserva o rascunho local; não mostrar salvo/concluído quando o servidor recusou. Leituras próprias não devem desaparecer sob um cadeado comercial fabricado.

## Histórico, quota e GC: gate operacional explícito

Inventário somente leitura, ainda NÃO executado: `members.creations` e `creation_inventory_floors` para `audience=adult`, tools `lesson-studio|lesson-pinta|lesson-molda`, estados vivos/deletados/pending, account divergente e cobertura de `creation_subject_bindings`. Considerar também fatos de outras ferramentas do mesmo dono porque o verificador atual de proveniência os visita. Inspecionar âncoras de geração e recibos de revisão, sem ler projetos, nomes ou corpos. Separar linhas/pisos órfãos e chaves pendentes; compradores/entitlements não substituem esse inventário.

Se houver histórico, usar o fluxo existente de revisão e binding persistido, sem marcar legado como reserva nativa nova, sem inferir adulto por audiência/UUID. Se o escopo estiver vazio, registrar essa constatação e a exclusividade de writers no instante da admissão; GET não inicializa nem reconstrói passado. Se a proveniência não puder ser qualificada, hold explícito para aquele domínio/dono até revisão, sem afirmar que a fachada está operacionalmente liberada.

A fachada mantém as mesmas tabelas, keys, quotas, pisos e CAS, e portanto mantém a limpeza legada e a purga adulta existentes. Não começa a produzir `lesson_creation_objects_v1` nem exige um segundo worker. Confirmações incertas não apagam bytes; somente o resultado confirmado/reconciliado autoriza a limpeza já existente. Remoção atual exige guard nominal e lifecycle sob o lock do dono. A integração precisa provar retenção de pending/partes, rollback e ausência de ressurreição, sem alegar uma nova limpeza R2 executada.

## Provas e ordem dos checkpoints

1. **RED do caminho real:** Auth/Gateway/Members PG em GUIDs próprios, JWT regular válido, SID revogado após abrir a aula. Upload/list/download/commit e Pinta-seal devem recusar sem novo efeito/URL. Não substituir por headers inventados ou pelo wrapper legado de `buildApp`.
2. **Store:** espera por account/quota, atraso depois do UPDATE e deferred trigger que termina depois da última guarda; vencimento original deve fazer rollback de pending/ponteiro/quota/binding, não só retornar 503 após commit. Desvio de geração/owner/tool/curso e UUID adulto=perfil devem falhar fechados.
3. **Compatibilidade:** curso adulto normal e parental Kids; Studio/Molda/Pinta8, read/retomada/envio-em-dia, duas reservas concorrentes, commit repetido/ACK perdido, formato futuro, revogação curricular e exclusão. Kids legado e prévia somente leitura preservados.
4. **BFF sem R2 real:** signers/armazenamento locais instrumentados, prazo durante bytes versus durante presign, envelope trocado, ACK A→B→A/unmount/SID novo, nenhum URL parcial ou blob removido em resultado incerto.
5. **Gate de integração:** inventário/classificação conferidos, endpoint adulto legado fechado, réplicas antigas fora, provas reais separadas dos dublês, tipos/CI obrigatórios. Sem deploy, provedor, operação fiscal ou modificação remota neste plano.

**Decisão proposta:** aprovar a fachada nominal sobre o store legado para este fechamento. Reservar o transporte completo NativeLesson + corte canônico/GC como unidade própria; não descrevê-lo como pronto nem ativá-lo silenciosamente.

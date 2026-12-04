# Corte canônico das seis fontes de criações — extensão completa para revisão

Estado: somente proposta, sem implementação, ordinal ou ativação. A e B são preparados; não tornam o corte operacional verdadeiro.

## 1. Fronteira factual existente

`creation-source.repository.ts` implementa somente read/freeze. `CreationSourceOperationRecordSchema` aceita exclusivamente o registro V1 legacy0→frozen1; `readCreationSourceOperationRecord` valida seu hash e request de freeze. O CHECK `creation_source_operations_state_check` também só permite frozen1, e `creationSourceControls` tem FK `(operationId,mode,version)` para esse ledger. Portanto trocar o campo de controle para canonical não produz um estado válido, nem mesmo para coorte vazia.

`DrizzleCreationHistoryPlanRepository.capture` captura páginas reais (after/limit200/lookahead), com hashes completos SQL dos registros das seis tabelas, mas não sela uma enumeração global. `readCreationHistorySource`/`readCreationHistoryKeys` já compartilham a definição de chave física e digest, com precisão SQL e collation C. Classificação/heads/bindings são reais, mas não copiam arquivos nem provam fechamento de bytes. Nenhum desses fatos será substituído por contagens, audience, autor B, pagador C ou UUID coincidente.

## 2. Operação única de corte, incluindo o caso vazio

Proponho uma finalidade `creation_source_cut_v1`, com nonce e hash do comando imutável, operada por admin/superadmin OwnRegular atual. O serviço captura autoridade antes da rede/pool, conserva a janela original2s em cada comando e não grava SID como autorização de worker. Auditoria histórica de operador não vira permissão permanente.

Sequência: pausa dos produtores antigos e do trabalho externo → freeze real → captura integral congelada → classificação explícita → importação e recibos de bytes/aposentadoria → selagem global → ativação por CAS. Coorte vazia é o caso zero dessa mesma operação: primeira página vazia, endReached verdadeiro e anti-join final vazio, sem importações; não ganha caminho que pula drenagem ou validação global.

Não alterar shape/hash V1 de capture/freeze/classify. Adicionar registro de ativação versionado e seu parser fechado ao leitor de operações. O branch frozen continua usando literalmente V1. O novo branch canonical exige registro de ativação íntegro e o manifesto/imports/recibos correspondentes. Ampliar CHECK/type de source_operations somente por migration oficial futura; nunca inserir canonical com registro de freeze ou dispensar a FK existente.

## 3. Manifesto congelado completo

Criar um header de corte ligado à operação freeze/version e ao recibo operacional de drenagem. Sua paginação usa CAS de último cursor, sequência e hash encadeado; cada lote persiste no máximo200 chaves, sem lista global no corpo RPC. Ordem física é exatamente a do leitor existente. Cada item fixa chave completa, summaryHash/sourceHash, origem observada e head/decision/hash escolhidos. O cursor final registra endReached; ausência de próxima página não é presumida por total ou por lote curto.

Selar exige comparar a enumeração inteira com o conjunto atual das seis fontes: nenhum extra, faltante, SHA alterado, head trocado, binding divergente ou página perdida/duplicada. Usar anti-joins e hashes SQL sobre chaves/receipts indexados na TX final, reutilizando a definição SQL existente por extração literal, sem outra cópia do scanner. O último comando conserva o budget2s; se não completar,503/rollback, nunca ativação parcial. Aumentar TTL ou aceitar apenas o que coube no lote não são opções.

`retain_review`, múltiplas origens, classificação desconhecida, colisão de geração, recuperação de byte não provada e órfão sem disposição explícita permanecem pendências visíveis e bloqueiam selagem. Importar não amplia as escolhas do classificador atual: uma identidade nova não nasce de uma âncora ou da audiência do catálogo. A nova defesa central contra adoção de carteiras/fatos históricos também se aplica às gerações usadas pelo importador.

## 4. Importação não vazia e bytes

Cada importação usa um comando imutável: cutId + chave física completa + sourceHash/summaryHash + head/decisionId/hash + destino(kind,id,A,AuthUTC6) + plano de conversão e seu hash. Idempotência é por esse conjunto, não só UUID. Recomparar tudo sob locks antes de registrar a admissão e antes de promover metadados. Nenhuma linha da fonte é adotada automaticamente no primeiro GET/reserve.

O plano contém os registros originais e TODOS os objetos associados: confirmado, partes, pisos, heads, unidades causais, pending/tombstones e fila antiga, incluindo objetos órfãos. Para grupos causais/heads não basta copiar a linha principal: validar a closure e a classificação de cada referência; origem mista ou referência sem comprovação bloqueia o item inteiro. Curso/bloco removido não é descartado nem exige curso/matrícula falsos: o item próprio é recuperável pelo destino qualificado; contexto editorial fica como snapshot histórico.

O trabalho externo recebe uma admissão durável de cópia para chaves exatas e intervalo de bytes, distinta da lease do operador. Reutilizar o padrão de duas janelas: captura/presign2s original; trabalho de bytes limitado pelo aceite; confirmação com autoridade atual nova e o MESMO comando. Primeira versão pode exigir confirmação explícita do operador atual: não inventar sessão de aluno/colega nem novo produtor staff para job. Queda/ACK perdido consulta o ledger original antes de repetir; não muda o snapshot aceito.

Recibo de byte é medido pelo serviço privado, via GET/stream+gzip/hash+codec/closure reais e criação condicional imutável; HEAD/tamanho ou declaração do navegador não bastam. Reutilizar motores Pinta (incluindo documento8 completo), Studio manifesto/partes e Molda. Preservar formato antigo legível; futuro incompatível é pendência. Se houver transformação, guardar hashes fonte e destino separados, versão do conversor e mapping de referências; não afirmar que o hash antigo descreve o novo payload. Nada de copiar usando conta B/C como proprietário.

Promoção de índice/pisos/heads/unidades/objetos/receipt é uma TX. O importador tem origem nominal PRÓPRIA, vinculada ao frozen cut e a seus recibos: não usa contexto FREE nem finge reserva curricular nova. O store comum é reutilizado por primitivas transacionais, sem dual-write e sem flag de bypass. O ramo regular de aula continua fechado enquanto source!=canonical.

### A fila B precisa de proveniência histórica explícita

`learning_lesson_creation_objects` de B tem FK9 para aceite nativo; isso é correto para novos uploads e não autoriza criar um ticket600s fictício para uma obra antiga. C deverá acrescentar uma união de proveniência `native_intent | history_import`, com CHECK NULL-fechado de exclusividade e FK forte do ramo histórico ao recibo de importação/key/identidade/geração. Preservar integralmente o FK9 nativo. Mesma fila e worker, sem worker de importação paralelo nem envio de documentos/SID à fila.

Importados terão recibo histórico próprio; não serão apresentados como uploads novos do aluno. Reads/get/export devem reconhecer essa proveniência, manter sua geração e recusar divergência. A matriz positiva deve exercer get(record.storageRef), export e o reader de check/submission — carregar módulo não cobre esse ramo, como mostrou o import ausente já corrigido pela coordenação.

## 5. Drenagem e retirement reais

Freeze SQL não bloqueia um presign já preparado nem cancela PUT/DELETE externo em voo. O recibo de drenagem deve identificar exatamente todos os produtores/rotas/versões e workers antigos desabilitados, operações em voo encerradas e prazo final dos URLs admitidos. Quando não houver vencimentos duráveis individuais, a espera começa APÓS comprovar que nenhum produtor pode emitir URL nova; freezeAt+TTL sozinho não prova isso. ACK perdido de DELETE continua incerto até verificação/receipt; liberar lease não zera attempts.

Somente depois de verificar cópia e ausência de referência viva, aposentar o endereço antigo pela finalidade Root de limpeza, com chave/hash exatos, geração/sujeito e recibo durável; preservar child mesmo com A removido. Pending antigo não vira licença de upload nova: drenar e dar disposição terminal explícita. A fila B integra o worker/receipt existentes e seus locks, sem DELETE best-effort no BFF ou branch de aula.

Ativação exige zero resíduo **não resolvido**: todas as chaves, linhas e objetos da captura devem estar mapeados a importação íntegra ou destino terminal comprovado. Distinguir contagens de: importado, aposentado, retenção com finalidade/prazo próprios e requires_resolution. Retenção de auditoria/backups não é autorização permanente para conteúdo adulto; exige prazo/cleanup e inventário de remoção. Erasure/Auth não pode considerar conteúdo sensível resolvido só porque o modo virou canonical.

Não afrouxar219 para apagar legado genericamente. Se limpeza/redação de linhas congeladas for necessária, terá protocolo específico de intenção na MESMA TX, alvo/OLD hash/binding/import receipt qualificados e propósito/deadline atuais, à semelhança do corte de conversas. Migration custom nova via gerador oficial; nenhuma GUC, role atual por UUID ou exceção global frozen/canonical. Essa fronteira continua Root.

## 6. Locks e ativação final

Importação de item: autoridades fora da TX → contas relevantes ordenadas → perfil/quota/geração → source compartilhada/frozen exato → operação/item/head/objetos em ordem estável → índice/receipt. Coletar referências antes e recomparar após locks. Nenhuma RPC/stream R2 dentro da TX.

Captura/selagem/ativação global não toma quota depois de source exclusiva. Seguir o try-lock existente em vez de enfileirar exclusive atrás de writers com quota. Classificação/importação também tomam source compartilhada; assim a ativação exclusiva estabiliza heads/items/imports. Ela compara manifesto/anti-joins/receipts, source CAS(freezeId,version), grava ledger canonical versionado e muda o controle atomicamente, com guard original antes/depois de cada SQL e recibo final. Replay devolve o recibo anterior sem reimportar ou renovar autoridade.

Todos os writers canônicos, incluindo FREE/paleta/Studio preparados, devem observar a mesma fonte compartilhada/modo; hoje não basta que apenas lesson faça isso. Durante frozen, somente a origem nominal de importação aceita pode materializar os destinos do seu comando. Nenhum consumidor produtivo lê esses destinos como fonte ativa antes da ativação. C/D trocam writers/readers juntos; uma flag de UI ou autorização comercial não conclui a mudança física.

## 7. Reversão segura

Antes da ativação, erro/abort conserva frozen e o ledger: retry com mesmo comando/receipt, arquivos sem promoção seguem a finalidade de cleanup. Reabrir legacy não é automático; exigiria provar que não houve escrita nativa e restaurar TODA a closure/bytes originais/digests, inclusive objetos já aposentados, com procedimento revisado.

Depois da primeira escrita canonical, nunca voltar o controle para legacy nem restaurar backup sobre a fonte ativa. Recuperação permanece canônica. Proponho comando versionado de pausa das escritas canônicas (estado explícito, reads próprios qualificados continuam possíveis quando seguros), com ledger/CAS e parsers próprios; os writers antigos continuam negados por219. Sem flag avulsa. Retomada exige reconciliação de filas/receipts/versão e não refaz aceite antigo.

## 8. Caminhos e delta de persistência propostos

Novos arquivos:

- `core/src/creations/creation-source-cut.ts`: leaf de comandos/manifesto/prova/recibos versionados; sem alterar V1.
- `members/src/domain/creations/creation-source-cut.ts` e porta `domain/ports/creation-source-cut-repository.port.ts`: contratos/erros e autoridade administrativa factual existente; capacidade de promo��o permanece fora do checkpoint C1.
- `members/src/application/creations/creation-source-cut.service.ts`: captura/selagem/importação/ativação/status/abort por finalidade atual.
- `drizzle/creation-source-cut.schema.ts`: proposta de4tabelas isoladas antes de gerar: `creation_source_cuts` (header/CAS/freeze/drain/root), `creation_source_cut_items` (coorte/chave/source/head/disposição), `creation_source_imports` (comando/resultado/receipt atômicos), `creation_source_import_objects` (inventário e recibos medidos por objeto). Páginas reaproveitam as capturas existentes e header/cursor encadeados; sem ledger de corpo de documento.
- `drizzle/creation-source-cut.repository.ts` e `creation-history-import.repository.ts`: anti-joins/selagem e promoção transacional.
- `member-shell/src/server/creation-history-import-files.ts`: admissão/cópia/verificação de bytes usando os motores existentes, sob contrato privado; sem rota pública/assinatura do navegador.

Hunks necessários, para reserva por região antes de implementar:

- `creation-history-source.ts`: extrair literalmente definidores SQL/chave/ordem para range/anti-join; leitores V1 preservados.
- `creation-history-records.ts`, `creation-source-control.ts`, `creation-source.repository.ts`: parser fechado de operação nova e métodos de corte; freeze V1 continua byte a byte.
- schema de source_operations/check/type e FK do controle: incluir canonical/pausa por registro versionado verdadeiro; migrations futuras oficiais com ordinal a combinar. Não usar230 provisório por conta própria.
- proveniência de importação no inventário/filas, incluindo ramo histórico na fila B; gerações pela fonte central corrigida, não adoção automática.
- C: `learning-lesson-draft.reader.ts`, `learning-section-facts.reader.ts`, `learning-creation.reader.ts`, callers de submission/check e composições de aula/galeria. D: módulos contextuais privados/BFF e aliases/callers públicos do plano original.
- Root: retirement/recibos/policy/purga/R2 e gate operacional de produtores; inventário sem exclusão por creator A.

Provas antes de aceite: vazio pelo mesmo protocolo; coorte não vazia mista6fontes/6tools;2+ páginas; missing/changed/head/binding/µs/origem; A removido/B atual/C distinto e UUID igual; arquivos/partes/causal closure ausentes; transformação com hashes fonte/destino; retry e ACK perdido em cada etapa; claim/fail duas ordens versus promoção; prazo no INSERT final; get/export/check reais; retirada de curso/bloco sem perder obra; writers antigos/freeze nas duas ordens; resíduo qualquer impede ativar; replay não copia de novo; abort/pausa/retomada sem reabrir legacy. Auth+Members+Gateway+codecs reais, storage double explicitamente rotulado até prova R2 autorizada.

## 9. Checkpoint C1 implementado, ainda sem DDL

Manifesto detalhado em `.tmp/creation-source-cut-c1-manifest.md`. Contratos, quatro tabelas isoladas, captura V1 reutilizada, reconcilia��o revisionada, selagem integral, status e CAS preparados. Somente opera��es de manifesto t�m implementa��o; admiss�o/importa��o/ativa��o possuem contratos e FK para revis�o, sem writer. Source V1 e seu gate antigo permanecem intactos; n�o existe ativa��o vazia alternativa. SQL das tabelas novas exige revis�o e ordinal expl�cito antes de gera��o oficial. A classifica��o da cria��o n�o cria nem substitui a �ncora de gera��o de outros dom�nios.

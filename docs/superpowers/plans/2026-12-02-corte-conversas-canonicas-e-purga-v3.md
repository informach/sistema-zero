# Corte canônico das conversas e purga adulta v3

**Objetivo:** concluir P1-02 para conversas, inbox e envios, preservando a identidade infantil e o atendimento existente. O roteamento comercial novo é P1-14; `scopeKey` identifica armazenamento e não concede atendimento.

**Estado:** implementação e revisão de integração em curso. Ativação, runtime nativo e protocolo V3 têm provas dirigidas em PostgreSQL descartável; isso não aceita P1-02 inteira, não ativa workers/gates e não executa operação em dados operacionais. O inventário residual continua bloqueando a finalização quando exige resolução.

## 1. Ativação durável

- Reutilizar `conversation_source_controls/operations`: `legacy → frozen → canonical`, com operação própria e manifesto ordenado de capturas/hashes. O schema SQL já admite o estado; a união TypeScript do comando foi ampliada.
- Antes do efeito, obter Auth atual pela sessão regular própria. Conservar a mesma prova até o commit e no replay; não aceitar prova ou destinatário do corpo como autoridade.
- Capturar coordenadas de lock sem conteúdo; na escrita, contas ordenadas → SourceExclusive → recibos/backups. Reconferir identidades, heads, hashes da fonte e transformação, contagens, backups e cobertura integral encadeada.
- O relatório readonly continua com `activationAllowed=false`. Replay confirmado preserva o recibo original, inclusive após expiração/purga dos backups, sem restaurar dados.
- A classificação nova toma SourceShared antes de alterar a cabeça e recusa `canonical`; replay histórico não substitui revisão.

Arquivos: `conversation-source-activation.repository.ts`, `conversation-history-reconciliation.ts`, `conversation-history-context.ts`, domínio/portas de controle e API/composição histórica.

## 2. Runtime e consumidores

- `assertCanonicalConversationSource(tx)` obrigatório dentro da transação. Importação mantém o propósito separado `frozen`; não há opção de bypass.
- Retirar a cerca de preparação baseada na existência atual da cópia somente atrás desse gate. Uma remoção adulta legítima não transforma o histórico infantil de UUID igual em pendência de classificação.
- Reutilizar a primitiva transacional de postagem com `LearningStorageIdentity`, comando imutável, nonce e metadados. Submission, nota e evidência compartilham a mesma transação; nenhum StudySID de job é fabricado.
- Equipe usa Auth próprio atual e alvo canônico explícito; caixa global lê apenas o escopo operacional atual já autorizado. Não criar namespace por UUID, audiência ou conta pagadora.
- Converter juntos rotas do aprendiz/equipe, respostas, status, leitura individual/coletiva, badges, BFF/UI, ajuda de aula, submission, webhook e ciclo de broadcasts. Nenhum writer legado continua depois de `canonical` e não há fallback para a tabela antiga.
- Alvo adulto geral sem evidência factual é 404, sem criação de órfão. P1-14 recebe a porta canônica para sua política de destinatário, sem ciclo de dependência.

## 3. Protocolo de remoção v3 — preparar antes do DDL

A política `members-adult-namespace-v2` permanece histórica, com recibos e regras imutáveis. Novos efeitos usam v3, em registro explícito de política → inventário/destinos. Nenhuma chave pode ser omitida ou aceita por prefixo.

### Intento e travas

- Novo intento privado na **mesma transação** da purga e do recibo: operação, alvo adulto, hash do propósito Auth confirmado e identidade da transação PostgreSQL. Sem SID, credencial, lista de crianças ou lease renovada.
- Ordem: barreira existente dos recibos → conta/quota → SourceShared `canonical` → conversas/dados. O intento não autoriza outra transação, operação ou alvo e não vira permissão permanente após o commit.
- Replay do recibo existente retorna o efeito histórico; não registra novo intento nem recria conteúdo.
- A validade do propósito original atravessa os efeitos e a gravação final. Expiração desfaz intento, deletes e recibo.

### Legado classificado, sem enfraquecer 0194

- Não mudar temporariamente o modo da fonte, não usar GUC/flag e não desabilitar trigger.
- Uma migration oficial amplia o guard somente para DELETE no propósito privado verificado. Trigger por linha confere `OLD` contra a raiz de importação/cabeça canônica: `adult_account`, alvo igual e origem coerente. Ambiguidade nunca passa.
- O guard de statement não basta: mensagens e marcas de leitura também precisam comprovar o mesmo alvo pelo ID da conversa, inclusive em cascata. Outros escritores continuam recusados em `canonical`.
- A coordenação reservou **0212** para schema de intento/raiz e **0213**, se necessário, para os guards customizados, após 0211. Geração oficial pelo Drizzle; nunca editar journal/carimbo manualmente.

### Destinos reais

- Apagar cabeçalhos adultos qualificados e suas mensagens/leitores, nunca conteúdo por `authorId` global ou pelo criador de um perfil infantil.
- Broadcasts/participações/jobs são classificados por seu sujeito e finalidade. Destinatário infantil de UUID igual e trabalhos de crianças criadas por A permanecem; remoção do autor operacional não apaga mensagens já entregues às crianças.
- Limpar payload adulto dos backups por finalidade encerrada, mesmo antes do TTL. Preservar só metadados mínimos necessários; classificar conteúdo livre de decisões/comandos e criar tombstone explícito quando removido. Hash antigo não autoriza reconstruir o texto.
- Cabeças, importações e referências necessárias mantêm ligação verificável ao tombstone/purga. Replays e leitores reconhecem remoção terminal e nunca tratam texto redigido como recibo original íntegro.
- Capturas compartilhadas não podem perder fatos infantis porque continham um adulto. Qualificar/redigir os campos livres e preservar IDs, hashes e evidência da redação sem invalidar a proveniência infantil.
- O inventário inclui conversas, mensagens, leitores, participações/deliveries, decisões/backups/imports e jobs. Cada resíduo/ambiguidade tem resolução operacional concreta; `retained > 0` genérico ou contador escondido não finaliza o caso.

## 4. Provas e fechamento

- PostgreSQL real, bancos GUID: manifesto completo/parcial/adulterado, heads/bindings, autoridade vencida sob lock, replay após TTL e nonce divergente.
- Escritor antes da purga termina antes da limpeza; escritor posterior não recria dados. Reversões atômicas e ACK perdido não repetem efeito.
- UUID adulto = perfil, A removido e B atual: leitura/criação, notas, evidências e jobs infantis continuam. Namespace adulto é bloqueado; geral arbitrário é 404 sem órfão.
- Cada DELETE legado precisa de teste positivo e negativo para o alvo; outros usuários/crianças e intentos de outra transação não passam.
- API/UI exercitam todas as operações atuais, estados vazio/erro/retomada, paginação e leitura sem efeitos implícitos. Auth real e CI qualificam a integração; nenhum resultado isolado aceita P1-02 inteira.
- Finalização Auth/política 046003 é da coordenação. Haverá revisão independente do protocolo/SQL antes de qualquer liberação operacional.


## 5. Persistência v3: revisão antes de reservar migration

Desenho implementado em WIP e qualificado em bancos GUID. As migrations oficiais 0212/0213 criam intento/raiz e os guards; 0214 adiciona a UNIQUE de cinco coordenadas do intento; 0215 cria o ledger de artefatos com a FK forte para essas mesmas cinco coordenadas. A divisão 0214/0215 evita que o gerador emita a FK antes da UNIQUE referenciada. Nenhum journal, snapshot ou SQL gerado foi reescrito manualmente; 0213 é uma migration customizada criada pelo gerador oficial.

1. `conversation_adult_purge_intents`: chave `operation_id`, `target_account_id`, `purpose_hash`, `request_hash`, `transaction_id` obtida do PostgreSQL, `purpose_checked_at`, `purpose_valid_until` e `created_at`. Inserção, efeitos e recibo compartilham a transação. O intento vale só na transação e na janela originais. O serviço conserva `facts.checkedAt/validUntil` do propósito junto de `assertCurrent` na porta do repositório; replays não renovam nem criam intento.
2. Tombstone por raiz de conversa, com alvo adulto, operação, IDs de fonte/importação/classificação, hashes anteriores, contagens e recibo mínimo de importação. Não contém corpo, título, motivo livre, nome, credencial ou sessão. A raiz recebe qualificação integral sob as travas antes da remoção. Um cabeçalho nativo isolado não classifica automaticamente a cópia legada de UUID igual.
3. O guard de statement de 0194 continua recusando INSERT, UPDATE e TRUNCATE quando a fonte está pausada/canônica. DELETE no modo canônico exige o intento atual. Guards por linha conferem `OLD` contra a raiz classificada e a operação atual para `teacher_threads`, `teacher_messages` e `teacher_thread_staff_reads`; não basta existir algum intento na transação. A raiz de importação permanece até o último DELETE que dependa dela.
4. Apagar conteúdo nativo só para `adult_account` com origem igual ao alvo. Contar mensagens/leitores antes das cascatas. Participações, jobs e ratings/certificados nativos entram apenas por sujeito qualificado; perfil infantil cujo UUID coincide ou cujo criador é o adulto não é alvo. Broadcasts são infantis: remover o autor cancela pendências segundo o propósito confirmado, sem apagar recado já entregue à criança.
5. Backups da raiz adulta perdem `payload` por `erasure` na mesma transação, pelo contrato existente de `purge_operation_id`. `classification.reason` e `imports.command.reason` são texto livre e não constituem tombstone mínimo. Sua remoção/redação preserva prova por hashes e uma projeção explícita de raiz removida, respeitando FKs e sem recalcular hashes antigos para fingir outro registro original.
6. Importação, consulta histórica, reconciliação e ativação reconhecem a raiz removida. ACK histórico preserva a identidade da operação e jamais reimporta conteúdo; diagnóstico distingue remoção autorizada de corrupção. Uma raiz removida não autoriza nova ativação nem substitui verificação integral de itens infantis. Capturas de coortes mistas não são apagadas pelo UUID do adulto.

Arquivos implementados: `schema.ts`, migrations 0212–0215, `conversation-adult-erasure.repository.ts`, `conversation-adult-erasure-record.ts`, `adult-contact-erasure.ts`, `adult-removal-peer.repository.ts`, porta/serviço do par, leitores de importação/backup/reconciliação/caso histórico, registro de políticas Core e testes PostgreSQL exclusivos. V2 e seus recibos continuam conhecidos. O recibo V3 exige inventário exato; contagem genérica não resolve conteúdo adulto residual.

### Contato comprovado e autoria ambígua de broadcasts V1

`teacher_broadcast_recipients.account_id` qualifica somente a projeção de contato adulto (`account_name`/`account_email`). A purga redige esses dois campos e grava hashes original/redigido em `adult_namespace_purge_artifacts`, ligado a operação, alvo, TX, propósito e pedido. Não altera nome do filho, perfil, status, cabeçalho ou mensagens infantis. `teacher_broadcasts.author_id` isolado não qualifica um namespace: o contador `legacy_broadcast_author_unknown` permanece `requires_resolution`, inclusive quando seu UUID coincide com o alvo adulto.

O procedimento de inventário e a fronteira de uma classificação futura estão em [2026-12-02-resolucao-legado-conversas.md](2026-12-02-resolucao-legado-conversas.md). Não existe endpoint de classificação de autores V1 nessa entrega. Havendo resíduo real, a finalização permanece bloqueada até uma decisão verificável e seu executor específico serem revisados; não se remove o contador nem se altera o recibo histórico.

### Evidência dirigida atual

- `tests/db/conversation-adult-erasure.test.ts`: 6 casos/83 asserções; duas ordens de corrida, propósito expirado revertendo a TX, coorte mista, criador A removido e perfil com UUID A preservado para B, guards por `OLD`, redação e FK5. Log: `packages/members/.tmp/p102-conversations/purge-v3-final.log`.
- `tests/db/adult-removal-peer.test.ts`: 14 casos/85 asserções, incluindo replay V2 sem novo intento. Log: `packages/members/.tmp/p102-conversations/purge-v3-namespace-final.log`.
- `tests/proposta/p1-14.test.ts`: probe HTTP/SQL nativo, 1 caso/4 asserções. Fontes Auth desse probe são dublês de protocolo rotulados. Log: `packages/members/.tmp/p102-conversations/p1-14-native-probe.log`. A prova real Auth/guarda/Study/ativação é separada, mantida pela coordenação.
- `core/tests/adult-removal-destination.test.ts`: 4 casos/11 asserções. Ambiguidade positiva não se torna destinação qualificada.

As provas são locais, não substituem CI nem a revisão independente do protocolo e não autorizam corte operacional.

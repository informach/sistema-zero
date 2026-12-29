# Backup privado da migração de conversas — P1-02

> **For agentic workers:** usar executing-plans, revisar/corrigir a unidade antes
> de implementar o importador. Não delegar implementação.

**Goal:** manter uma cópia durável e verificável da fonte revisada antes de copiar
as conversas, com retenção limitada e sem restaurar dados expirados ou eliminados.

**Architecture:** backup de migração no próprio PostgreSQL, separado da captura e
da classificação. INSERT SELECT cria JSONB integral e seu hash SQL no mesmo
snapshot, sob versão frozen e lock da conversa. O recibo registra prova real do
administrador, sem devolver conteúdo privado. Um worker privado elimina o payload
expirado sem apagar o recibo; remoção V2 também deverá alcançar essas cópias.

**Tech Stack:** PostgreSQL16, Bun1.3.11, TypeScript, Drizzle/Zod.

**Spec:** ADR007/008, plano importacao-conversas/unidade3, guias
classificacao-conversas.md e pausa-fonte-conversas.md.

## Limites e decisões

- Backup de migração serve à conferência/rollback da cópia; não é backup externo
  para desastre do banco. Backup externo e recuperação permanecem gateP1-20.
- Nenhum backup operacional ou freeze real. Sem DI/rotas/UI antes da política de
  privacidade, V2 e integração. Produção readonly; Auth0044/Members0194 imutáveis.
- Ledger anterior só guardava referências/hash. Esta tabela guarda conteúdo
  privado integral, com acesso administrativo restrito, sem payload em logs ou
  recibos. Sem URLs públicas, dependência nova de R2 ou cópia financeira.
- Backup mantém formato teacher-conversations-v1 e fonte/conversa/hash. Revisão
  aprovada é referência histórica; nova classificação não edita o backup. O
  importador sempre exige a cabeça atual e sourcehash correspondente.
- Criar backup exige item capturado e cabeça atual classified, revisados pelo
  operador. Não inferir namespace pelo UUID, origem nullable, Kids ou guardião.
- Consultar HistoryIdentitySource real antes do SQL, com ator/seleção correlatos.
  Nova cópia exige identidade atual ativa e mesma origem/data de criação da
  classificação. Criança canônica deve existir e estar ativa; não materializar
  na cópia. Perfil terminal/conta em remoção não podem ganhar novo backup. Guardar
  hash e fatos mínimos de identidade da operação, além da referência histórica.
- Comando inclui id, planId, conversationId, subjectId original, hashes esperados,
  classificationId e expectedFreezeVersion. Retenção é explícita:1..30dias,
  sem default; justificativa20..2000. Janela operacional limitada, não alegação
  de obrigação legal. A operação real será decisão administrativa revisada.
- Contas antes de globalshared(frozen/versão), depois lock da mesma conversa da
  classificação e item. Fonte e cabeça devem permanecer iguais até o fim.
- JSONB/datas µs nunca passam por Date/JSON.stringify antes da cópia/hash.
  Backup e nonce atômicos; recibo existente exige mesmo operador/comando inteiro
  e payload/hash/referências/contagens consistentes. Replay não renova retenção.
- Expiração apaga somente payload e registra purgedAt real, preservando hash e
  recibo sem recriar conteúdo em repetição. Backup expirado/purgado não autoriza
  importação. Nova cópia, se necessária, é nova operação explícita e auditada.
- Estado purgado distingue retention e erasure. Retention exige purgedAt>=expiry;
  erasure permite eliminação antecipada, com operação V2 real correlacionada.
  Não expor método que aceite UUID arbitrário de exclusão ou restaure payload.
- Worker de retenção usa relógio do servidor e lotes limitados com SKIP LOCKED;
  não fabrica sessão infantil. Importador trava backup até o commit e revalida
  validade. V2 deverá eliminar cópias por conversas/namespace classificados,
  nunca userId cru que possa coincidir entre adulto e criança.
- Não ativar corte com V2, ambiguidades, retenção ou backup externo pendentes.
  Fonte antiga só é retirada fisicamente após reconciliação e troca de todos
  consumidores; não reabrir writer antigo depois de mensagens novas canônicas.

## Arquivos e passos

- [x] Criar domain/conversations/conversation-history-backup.ts, ports de backup
  e retenção, serviço backup-conversation-history.service.ts com HistoryIdentitySource
  própria e guard até resposta. Comando é seleção/revisão, nunca proof do browser.
- [x] Schema+CLI oficial: tabela de backups com payload nullable, hashes, comando,
  referências/cabeça revisada, frozenVersion, contagens, actor/SID/versão/prazo,
  createdAt/expiresAt/purgedAt/purgeReason/purgeOperationId. CHECK estado/retenção/FK em tabelas novas; índice
  de expiração só desta tabela. Nenhuma alteração em fonte ou migrations antigas.
- [x] Implementar repository com criação/cópia SQL e ACK verificável; compartilhar
  leitor qualificado do backup com importador futuro, sem GET materializante.
- [x] Implementar limpeza privada idempotente e limitada por relógio real; não
  ativá-la como cron antes da integração. A expiração não altera destino canônico.
- [x] Testar cópia integral/µs, hashes/contagens, modo aberto/versão incorreta,
  cabeça atual/revisão insuficiente, nonce/CAS, expiração/replay sem renovação,
  payload divergente, retenção e rollback com espera. Sem conteúdo nos DTOs/logs.
- [x] Conferir migration/snapshot/journal, review independente, corrigir achados,
  atualizar guias/checkpoint e publicar preparação. Tipos/SQL amplo/browser GitHub.

O importador e a reconciliação continuam a próxima unidade; este backup isolado
não encerra a P1-02 ou autoriza pausar/gravar dados operacionais.

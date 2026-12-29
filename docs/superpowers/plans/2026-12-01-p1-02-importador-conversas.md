# Importador transacional de conversas revisadas — P1-02

> **For agentic workers:** usar executing-plans, revisar/corrigir esta unidade
> antes da reconciliação/corte. Não delegar implementação.

**Goal:** copiar conversas antigas aprovadas preservando IDs, conteúdo, datas e
semântica de leitura, com recibo durável e rollback integral.

**Architecture:** fonte Auth real consultada antes do SQL fornece operador e fatos
atuais. Uma transação exige coorte íntegra, revisão global aprovada, identidade
canônica existente/ativa, fonte frozen na versão esperada e backup verificado
ainda retido. INSERT SELECT copia os três conjuntos para o modelo canônico;
hash do destino e recibo são registrados atomicamente. Replay não reimporta.

**Tech Stack:** PostgreSQL16, Bun1.3.11, TypeScript, Drizzle/Zod.

**Spec:** ADR007/008, importacao-conversas/unidade3 e guias
classificacao-conversas.md, pausa-fonte-conversas.md e backup-conversas.md.

## Restrições e decisões

- Produção readonly; Auth0044/Members0195 publicados imutáveis. Nova tabela só
  pelo CLI oficial; índices só nela. Sem importação real, DI, rota ou ativação.
- Comando estrito id/planId/conversationId/subjectId/classificationId/backupId,
  expectedPlanHash/expectedSourceHash/expectedFreezeVersion e reason20..2000.
  Operador/SID/role/fatos nunca vêm do navegador. Sem licença ou XP concedidos.
- Fonte/backup/revisão devem ter mesma conversa, sujeito e hash. Backup pode
  referenciar revisão anterior do mesmo conteúdo; a importação exige a cabeça
  global atual classified e a mesma versão frozen da cópia.
- Nova importação exige mesmos fatos de origem/data da revisão e, para criança,
  intenção nullable completa; alteração requer revisão explícita. Criança e
  adulto UUIDigual seguem separados. Estado do perfil coexistente não decide adulto.
- Criança canônica deve existir e estar ativa, sem materialização pela cópia.
  Não usar guardião/pagador como origem. Cerca do criador não exclui criança;
  conta adulta em remoção/perfil terminal/ator cercado não recebem nova cópia.
- Ordem: contas reais ordenadas; nonce; perfil/quota/linha canônica quando criança;
  shared global frozen; lock da conversa histórica; item; backup; chave nativa de
  contexto/linha de destino. Nenhum HTTP sob locks. Janela até último efeito.
- Trava da origem continua compartilhada até commit; triggers194 bloqueiam
  escritores antigos. Nenhum dual writer/fallback. Não ativar rotas canônicas
  antes de reconciliar toda a coorte e integrar os demais consumidores.
- IDs originais e timestamptz copiados por SQL, sem Date/JSON de conteúdo no JS.
  sequence = row_number por created_at/id. request de mensagem importada é NULL,
  preservando a separação dos nonces de novos comandos learner/staff.
- studentReadSequence é o maior sequence com created_at<=coalesce(watermark,
  epoch), incluindo todas as mensagens para preservar o corte temporal. Mesma
  conversão nas leituras staff individuais; não inventar leitores a partir do
  timestamp compartilhado teacherLastReadAt, que é preservado como snapshot.
- Ausência de watermark staff continua sequência0. Mensagem anterior a epoch
  exige revisão, pois esse caso não permite preservar o default antigo sem
  inventar leitores. Não alterar silenciosamente timestamps ou autoria NULL.
- Conversation preserva contexto, broadcastId sem FK antiga, workflow, campos
  denormalizados e datas; origem canônica vem da revisão. Mensagens preservam
  papel/ID/nome/texto/spoken/helpContext/datas, mesmo com autor NULL ou já removido.
- Destino ou IDs preexistentes sem recibo deste importador exigem reconciliação;
  não adotar nem sobrescrever para obter check verde. Respeitar UNIQUE nativo.
- Recibo imutável referencia backup/coorte/revisão e guarda namespace/origem,
  hashes fonte/destino, contagens, comando, prova real e timestamp. Sem FK para
  conversa canônica que precise ser eliminada por V2. FK para provas novas.
- Digest canônico versionado do resultado cobre a projeção imutável do recibo,
  incluindo baseline, referências e autoria/datas. Recomputar esse digest no ACK,
  sem comparar com destino mutável; não é assinatura contra administrador SQL.
- Nonce exige mesmo comando/operador. Replay conserva o efeito histórico, mesmo
  após sessões/fatos/destino mudarem; não recria dados removidos, não reverte
  mensagens novas e não exige backup antigo ainda retido para repetir o recibo.
  A reconciliação do destino atual é operação distinta e obrigatória antes do corte.
- Revalidar prazo Auth, estado/versão frozen e expiração do backup até o final.
  Erro desfaz thread/mensagens/leituras/recibo; perfil/backup/fontes preexistentes
  ficam intactos. Não fabricar progresso ou checkpoint para corrigir divergência.

## Arquivos e passos

- [x] Criar domain/conversations/conversation-history-import.ts, port e serviço
  import-conversation-history.service.ts com HistoryIdentitySource/guard final.
- [x] Extrair qualificação pura de identidade revisada para helper comum ao backup
  e importador; compartilhar lock de perfil existente com canonical-learner-profile
  sem permitir recriação. Comportamento de materialização anterior preservado.
- [x] Schema+CLI oficial para ledger de importação, com UNIQUE da conversa antiga,
  checks/refs/hash/ator. Separar helper puro SQL do documento/hash do destino.
- [x] Implementar repository: ACK verificado sem efeitos; novo fluxo com locks,
  checagens e INSERT SELECT; hash integral UTC do destino e recibo atômicos.
- [x] Testar µs/IDs/autoresNULL, empates de tempo, watermarks inclusive NULL e
  diferentes professores; adulto/criançaUUIDigual; backup expirando sob INSERT;
  colisão de contexto/ID, nonce/corpo/operador, replay após novas mensagens ou
  remoção, terminalidade e rollback. Nenhum texto/SID nos recibos/logs.
- [x] Conferir schema/migration/journal, revisão independente e correções com
  RED/GREEN; docs/checkpoint e publicação. Tipos/globais/browser no GitHub.

A reconciliação por item/coorte e o gate de ativação ficam na próxima unidade:
comparar conjunto, conteúdo/contagens/hash/órfãos e todos os casos pendentes. V2,
retirada física do legado e corte completo ainda condicionam o fechamento P1-02.

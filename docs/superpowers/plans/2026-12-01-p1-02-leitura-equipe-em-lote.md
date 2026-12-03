# Marcação de leitura da equipe em lote — P1-02

> **For agentic workers:** usar executing-plans; implementar nesta sessão,
> revisar/corrigir antes de publicar e continuar o plano principal.

**Goal:** permitir marcar recados observados em lote sem apagar o não lido de
mensagens novas, sem perder leituras individuais e sem operações parciais.

**Architecture:** serviço consulta Auth read real com sessão própria da equipe
global. Comando estrito seleciona até50 conversas por namespace e sequência
observada, escopo profile/vitrine explícitos. Uma transação trava contas/perfis/
conversas em ordem, reconfere lifecycle e faz upsert monotônico dos watermarks.

**Tech Stack:** Bun1.3.11, TypeScript, Drizzle/PostgreSQL16, Zod; sem DDL.

**Spec:** ADR007/008 e caixa-equipe-conversas.md; preservação do bulk read atual.

## Regras

- Apenas equipe global emitida por Auth TEAM_ROLE; não é grant institucional.
- Corpo não contém prova/autor/creator. audience e items1..50, cada item com
  subject kind/UUID, conversationId e throughSequence0..INTMAX. IDs duplicados
  são inválidos. Todos precisam corresponder ao namespace/vitrine/profile.
- Capturar pedido e ator antes de await; Auth antes de SQL. Janela até último
  efeito; falha desfaz todo o lote. Sem HTTP sob locks ou licença de estudo falsa.
- Ler referências sem bloqueio, adquirir contas reais ordenadas (staff e origens
  existentes), depois perfis/quota ordenados e conversas ordenadas. Revalidar
  existência/origem/terminalidade após locks. Nunca criar perfil ou conta.
- Adulto exige ausência de cerca própria; criança exige perfil ativo/origemigual,
  sem ser excluída pela cerca do criador ou de conta UUIDigual. Ator cercado nega.
- Histórico pendente continua bloqueando a operação durante preparação; extrair
  o mesmo guard global da caixa sem alterar sua semântica.
- throughSequence precisa existir na conversa ou ser0. Valor maior que a última
  mensagem é conflito. Atualizar somente a leitura do staff real até a sequência
  observada: novas mensagens permanecem não lidas. Timestamp vem da mensagem
  exata em SQL, ou criação da conversa se0, sem truncar µs por Date JS.
- GREATEST conserva watermark superior de operação concorrente. Repetir o estado
  é seguro e retorna changed=false; não inventar nonce/ACK durável de mensagens.
- Não alterar studentReadSequence, conversa, workflow, mensagens ou outros staff.
  Resultado lista apenas id/readSequence/changed. Máximo50 por chamada; UI futura
  renova autoridade por lote e informa progresso, sem declarar tudo concluído
  quando um lote falha. Novos recados fora do corte não são marcados por engano.

## Entregas e provas

- [x] Criar domain/conversations/system-team-conversation-read.ts, port,
  mark-system-team-conversations-read.service.ts e repository SQL dedicado.
- [x] Extrair assertConversationHistoryImported para helper de migração comum
  com inbox, mantendo comportamento/erros.
- [x] SQL real: namespace/UUIDigual, dois staffs, mensagem nova após observação,
  monotonicidade/concorrência, µs, destino/seq inválidos com rollback integral,
  cerca/terminal/sem materialização e expiração durante gravação. Serviço prova
  correlação, captura e prazo; Biome e regressão do armazenamento completo.
- [x] Revisão independente/correções, guias/checkpoint/execucao e publicação
  somente desta unidade. Tipos/globais/browser no GitHub; sem DI/rotas/cutover.

Evidências: foco11/34 e SQL262/1180, serviço2/11 e regressão23/90. Revisão
independente sem novo achado; Biome/diffcheck limpos. Tipos/globais/browser no
GitHub; nenhuma qualificação remota do novo commit presumida.

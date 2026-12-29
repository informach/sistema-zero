# Caixa de recados da equipe — P1-02

> **For agentic workers:** usar executing-plans, implementação nesta sessão,
> revisão independente antes de publicar; continuar a etapa principal.

**Goal:** preservar a caixa operacional da equipe no armazenamento por sujeito,
com filtros, contadores, cursor exato e alterações de workflow protegidas.

**Architecture:** reader exclusivo da equipe global do Sistema Zero recebe prova
Auth própria/read vigente. Escopo pessoal fixo, consultas bounded em RRreadonly,
namespace explícito e lifecycle local. Gestão individual usa o contexto staff já
existente, com comparação do estado observado sob lock da conversa.

**Tech Stack:** Bun1.3.11, TypeScript, PostgreSQL/Drizzle, Zod.

**Spec:** ADR007/008, conversas-por-sujeito/unidade2; filtros e caixa atuais.

## Restrições

- Sem DI/rota/cutover real ou DDL. Auth0044/Members0196 imutáveis.
- Somente prova Auth de sessão própria de equipe global (TEAM_ROLES), não
  identidade de criança, proprietário histórico, instituição ou gestão de turma.
- Reader aceita audience, sujeito opcional explícito, workflow/context/course,
  unreadOnly, limit1..100 e cursorUTC6µs/UUID. Scope fixo profile.
- Excluir broadcast sem resposta de aluno, como a caixa atual. Unread relativo
  ao staff real e mensagens student depois da sequência individual; nunca usar
  teacherLastReadAt como autorização de leitura ou leitura do aluno.
- Filtro por sujeito usa kind+UUID, sem OR com criador/pagador. Perfil canônico
  ativo/origem igual ou conta adulta sem cerca; não excluir criança por cerca A.
- Histórico antigo ainda sem recibo/classificação correspondente bloqueia caixa
  inteira, evitando uma falsa caixa vazia durante a migração.
- Contadores correspondem aos filtros antes do cursor, não só à página. Curso
  atual por leftjoin, sem reclassificar namespace. Preview<=140 sem carregar
  todo o histórico. UI futura trata conteúdo como UGC.
- Workflow individual exige manage e target qualificado. CAS por sequência e
  status observados evita encerrar silenciosamente uma nova resposta; nenhuma
  mutação de mensagens/watermarks. Falha/praso desfaz UPDATE.

## Entregas e provas

- [x] Criar contratos/port de system-team-conversation-inbox, helper de snapshot
  próprio da equipe e reader SQL com filtro/cursor/contagem/lifecycle.
- [x] Adicionar comando de workflow ao port/repositório staff, sob contexto atual
  existente. Preservar todos os métodos anteriores.
- [x] Provar PostgreSQL: filtros/namespace e UUIDigual, µs/cursor, unread de dois
  staffs, broadcast sem resposta, contagens/curso apagado, cercas/perfil terminal,
  histórico pendente, workflow CAS/novo turno/autoridade/rollback e leitura sem
  efeitos. Rodar arquivo inteiro, Biome/diffcheck e revisão independente.
- [x] Atualizar guia/checkpoint/execucao e publicar somente esta unidade; tipos,
  globais e browser no GitHub. Composição de rotas e corte continuam dependentes
  dos demais consumidores, produtores implantados, licença real e remoção V2.

Evidências: caixa10/34, SQL251/1146, serviço2/8, regressão21/79. Reviewfuncional
limpo;030resolvido para corrida de close/reopen do ensaio. Barreira local medida
pg_stat_activity, sem remover a guarda, matar clientes ou repetir DDL. Três
transições cobertas; novo caso1/6. Tipos/globais/browser no GitHub.

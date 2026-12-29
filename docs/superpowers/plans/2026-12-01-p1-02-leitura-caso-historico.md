# Leitura administrativa do caso histórico — P1-02

> **For agentic workers:** usar executing-plans, revisar e corrigir esta unidade
> antes de seguir no plano autorizado. Não delegar implementação.

**Goal:** permitir revisão real do conteúdo capturado e dos fatos de identidade,
sem classificar pelo GET ou alterar marcas de leitura.

**Architecture:** serviço captura ator/comando, consulta a fonte Auth real antes
do SQL e entrega a prova ao leitor Members. Leitor readonly em RR confere item,
coorte e hash atual, pagina mensagens com cursor UTC de seis dígitos e informa a
cabeça de revisão global. Fonte ausente/alterada não devolve conteúdo privado.

**Tech Stack:** Bun1.3.11, TypeScript, Zod, Drizzle/PostgreSQL.

**Spec:** ADR007/008, planos importacao-conversas e classificacao-conversas.

## Restrições

- Auth0044/Members0192 publicados são imutáveis. Sem DDL ou operação real.
- Administrador próprio atual, manage, conta/SID e seleção exatamente correlatos.
- Sem HTTP sob SQL/locks; manter janela até depois de projetar resposta.
- Sem nomes/e-mails do diretório, água de leitura, licença ou materialização.
- Conteúdo necessário à revisão é privado do operador; não expor rota pública
  antes do contrato de acesso e da UI. Não registrar payload em logs/evidências.
- Mensagens limitadas1..100, cronologia ASC e cursor `(created_at,id)` exato.
- Tipos/globais/browser no GitHub; SQL local somente banco descartável próprio.

## Arquivos e contrato

Criar `domain/conversations/conversation-history-case.ts`,
`domain/ports/conversation-history-case-reader.port.ts`,
`application/teacher-threads/get-conversation-history-case.service.ts` e
`infrastructure/persistence/drizzle/conversation-history-case.reader.ts`.
Modificar classification.repository.ts somente para compartilhar a projeção
verificada do recibo. Testes SQL no arquivo learning-storage-context.test.ts;
testes de borda do serviço em unit/get-conversation-history-case.service.test.ts.

- [x] Comando estrito: planId, conversationId, subjectId, expectedPlanHash,
  expectedSourceHash, limit1..100 e after opcional com createdAtUTC6/id.
- [x] Serviço usa somente ator autenticado+comando; fonte obtida por subjectId.
  Capturar antes de await, conferir resposta contra request e guard final.
- [x] Leitor correlaciona item, sujeito e hashes antes de retornar conteúdo.
  Ausência/alteração gera estado missing/changed sem thread/mensagens/fatosAuth.
- [x] Estado current retorna metadados originais explícitos, conteúdo paginado,
  counts e fatos mínimos Auth/hash, sem proof/SID. Não adicionar nomes de contas.
- [x] Cabeça global traz recibo verificado e motivo, inclusive de outra coorte;
  não altera decisão nem alega que o operador já revisou todas as páginas.
- [x] Paginação valida cursor contra a própria fonte/hash para não omitir por
  timestamp truncado ou reutilizar cursor de outra conversa.
- [x] SQL readonly conserva original source/hash e watermarks. Prazo/timeouts e
  falhas fechadas também após projeção. Nenhuma nova identidade ou mensagem.
- [x] Testar conteúdo real, UUID compartilhado, µs, múltiplas páginas, edição/
  exclusão, item/sujeito/hash incorretos, heads entre coortes, prazo/timeout e
  zero efeitos. Revisão independente, verificações focadas, docs e publicação.

Importador/backup/freeze/drain, consumidores e corte completo continuam abertos.

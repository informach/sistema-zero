# Classificação revisada de conversas — P1-02

> **For agentic workers:** executar com executing-plans, revisar/corrigir cada
> unidade e continuar a P1-02. Não delegar implementação sem autorização.

**Goal:** registrar decisões explícitas sobre namespace e origem de conversas
históricas, com fonte real, conflitos preservados e repetição segura.

**Architecture:** o serviço recebe somente ator autenticado e comando de revisão;
consulta o produtor privado Auth antes de abrir a transação Members. O repositório
correlaciona a fonte capturada, o hash dos fatos de identidade e a decisão humana.
Decisões são imutáveis; um ponteiro global por conversa aplica CAS entre revisões
e coortes. A classificação não importa conversas ou concede licença.

**Tech Stack:** Bun1.3.11, TypeScript, Zod, Drizzle/PostgreSQL.

**Spec:** ADR007/008 e planos importacao-conversas/fontes-identidade-historica.

## Decisões e restrições

- Comando estrito: UUID de operação, planId, conversationId, subjectId original,
  expectedPlanHash, expectedSourceHash, expectedIdentityHash, replaces nullable,
  reason20..2000 e decisão `classified` ou `needs_review`.
- `classified` exige escolha explícita adult_account/learner_profile e base
  `reviewed_personal_history`. O contexto legado pessoal usa scopeKey `profile`.
  Contexto institucional/oficina não comprovado permanece em revisão; não
  inventar execução ou atribuir contexto pessoal automaticamente.
- `needs_review` não possui namespace/origem e não materializa identidade. Serve
  para registrar prova insuficiente, conflito ou histórico possivelmente misto.
- A revisão precisa examinar o conteúdo histórico real e os fatos Auth; presença
  de perfil, vitrine, catálogo ou UUID igual não decidem propriedade. Preparar
  leitura administrativa do caso antes de expor a mutação em UI/rota pública.
- Origem infantil vem do perfil Auth e, se houver, deve concordar com o pedido
  original. Perfil arquivado, origem divergente ou identidade terminal não
  recebem classificação ativa. Guardião atual e pagador nunca substituem criador.
- Adulto exige conta real correspondente, ativa e sem marca de remoção. Origem
  adulta é a própria conta. accountId legado divergente exige revisão, não adoção.
- A identidade escolhida deve existir antes da conversa: comparar datas exatas
  SQL, sem truncar microssegundos via Date JS. Recusar contexto/workflow legado
  incompatível com o modelo canônico antes de aprovar importação.
- Não copiar payload de mensagens para o ledger de classificação. Guardar hashes,
  fatos mínimos Auth, razão e proveniência real do operador. As tabelas antigas e
  o backup durável antes do corte preservam a fonte; este ledger não é backup.
- Sem fontes HTTP sob locks. Conservar prova/janela até o fim do SQL e da projeção.
  Ator, versão, SID e fatos vêm da resposta real Auth, nunca do corpo do navegador.
- Produção somente leitura. Auth0044/Members0191 imutáveis. SQL novo só pelo CLI
  oficial, índices somente das novas tabelas. Não aplicar classificação real.

## Arquivos e entrega

Criar no Members `domain/conversations/conversation-history-classification.ts`,
`domain/ports/conversation-history-classification-repository.port.ts`,
`application/teacher-threads/classify-conversation-history.service.ts` e
`infrastructure/persistence/drizzle/conversation-history-classification.repository.ts`.
Compartilhar documento/hash SQL em `conversation-history-source.ts`; ampliar o
contexto administrativo com contas adicionais ordenadas para evitar inversão
com remoção e locks de perfil. Testes em learning-storage-context.test.ts e unidade
do serviço. Sem DI/rota pública antes do caso de revisão e corte conjunto.

### Ledger e CAS

- [x] Gerar duas tabelas: classificações imutáveis e cabeça global por conversationId.
  Classificação guarda sourceUserId, estado, kind/origem nullable, vitrine/escopo,
  hashes, fatos mínimos Auth, razão, replaces e snapshots reais do operador.
  CHECKs impedem namespace parcial; FK composta liga cabeça à classificação da
  mesma conversa/coorte, e classificação ao item capturado. Unicidade composta
  declarada como constraint na tabela nova evita FK antes de índice futuro.
- [x] `needs_review` mantém kind/origem/escopo NULL. Uma aprovação pessoal fixa
  scopeKey `profile`, criança sóKids e adulto com creatorSnapshot=sourceUserId.
- [x] Head global impede duas coortes de aprovarem independentemente o mesmo ID
  antigo. Substituição exige replaces igual à cabeça atual. Não reclassificar
  conversa já existente no destino canônico; usar reconciliação explícita.

### Operação e idempotência

- [x] Serviço consulta HistoryIdentitySource com ator próprio e subjectId selecionado;
  repositório reconfere esse ID contra o item capturado antes de qualquer efeito.
- [x] Capturar/fixar prova e comando antes de awaits. Contas do operador e possíveis
  origens Auth são travadas em ordem; depois nonce global, perfil/quota quando
  necessário, advisory da conversa antiga e item. Nenhum lock criado a partir de
  origem arbitrária do cliente.
- [x] Recibo existente exige mesmo operador e comando inteiro; retorna decisão
  histórica sem tocar cabeça, materializar perfil ou exigir fatos antigos ainda
  atuais. Autoridade administrativa atual continua obrigatória.
- [x] Novo efeito compara todos os hashes e CAS. Prova Auth não resolve conflitos
  de origem. Criança real pode ser materializada apenas nesta classificação
  administrativa explícita, nunca em GET, por presença de perfil ou por guardião.
  Respeitar identidade/earned existentes e cerca terminal, sem conceder curso.
- [x] Inserir decisão com INSERT SELECT cujo snapshot/hash da fonte é conferido
  dentro da mesma instrução SQL. Assim edição entre leitura e INSERT não aprova
  conteúdo diferente. A transação READ COMMITTED mantém ACK concorrente correto.
- [x] Decisão e cabeça são atômicas. Fonte alterada, CAS, colisão de nonce, prazo
  ou erro de evidência fazem rollback integral, inclusive eventual materialização.

### Provas e revisão

- [x] Testar escolha explícita com UUID compartilhado, origem A/guardião B,
  conflitos/pedido original e needs_review sem materialização.
- [x] Testar fonte, identidade ou coorte alteradas; perfil posterior ao histórico;
  origem faltante, terminalidade, cerca do criador versus ator e sem licença fictícia.
- [x] Testar nonce concorrente, nova sessão, corpo/operador diferentes, CAS entre
  coortes e replay de revisão substituída sem mudar cabeça.
- [x] Testar edição da fonte durante INSERT, expiração com rollback e ausência de
  fatos privados nos recibos. Conferir migration/snapshot/journal e revisar.

O importador consultará a cabeça global aprovada e revalidará a fonte sob freeze/
drain antes de copiar IDs/datas por SQL. Needs_review ou fonte alterada bloqueiam
reconciliação. A leitura do caso, UI, importador, jobs, V2 e demais consumidores
permanecem obrigatórios; este ledger isolado não encerra P1-02/021001.

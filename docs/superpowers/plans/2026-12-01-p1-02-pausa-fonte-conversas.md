# Pausa durável e drenagem da fonte de conversas — P1-02

> **For agentic workers:** usar executing-plans, testar SQL e revisar esta unidade
> antes de continuar o importador. Não delegar implementação.

**Goal:** impedir alterações na fonte antiga durante e após sua importação,
aguardando escritores já iniciados e conservando uma decisão administrativa.

**Architecture:** um controle persistido inicia explicitamente em legacy. Triggers
BEFORE STATEMENT das três tabelas antigas obtêm lock advisory compartilhado até
o fim da transação e conferem o controle com SELECT FOR SHARE. Freeze atual exige
admin/manage, lock exclusivo no mesmo recurso, CAS e recibo imutável. O estado
frozen recusa toda mutação da fonte; importador só operará sob esse controle.

**Tech Stack:** PostgreSQL16, Bun1.3.11, TypeScript, Drizzle/Zod.

**Spec:** ADR007/008 e plano importacao-conversas, unidade3/freeze-drain.

## Restrições e decisões

- Auth0044/Members0192 publicados imutáveis. Schema novo sóCLI oficial. Triggers
  em migration CUSTOM criada pelo CLI, conforme drizzle-safe-migrations; não
  editar schema migration/snapshot/journal gerados. Nada em produção.
- Duas tabelas novas: operação com ator/SID/versão/prazo/comando/hash e cabeça
  singleton com modo/versão/operação. CHECK/FK composta impedem cabeça parcial.
- Custom migration inicializa somente o controle operacional legacy/0/null;
  não captura, classifica ou muda nenhuma conversa histórica.
- Triggers em teacher_threads/messages/staff_reads: INSERT/UPDATE/DELETE/TRUNCATE,
  sem índices novos ativos. Função VOLATILE com busca qualificada. Rowlock na
  cabeça existente evita snapshot obsoleto em REPEATABLE READ após espera.
- Controle ausente falha fechado. Não inferir legacy quando tabela/linha faltar.
- Freeze só legacy→frozen, versão esperada0. Repetição do nonce exige comando e
  conta inteira; nova sessão mantém recibo. Não há thaw/canonical implementado
  antes de reconciliação/importador/reversa explícita, nem DI/rota de freeze.
- Operador/contas antes do lock global: escritores legados de purga/broadcast já
  obtêm suas contas antes de tocar a fonte. Não adquirir novas contas após global.
  Validar concorrência e janela até a última gravação. Timeout não muda estado.
- Recados respondem indisponibilidade temporária. Broadcast não converte pausa
  em destinatário failed; reverte savepoint/transação e preserva pending.
  Purga antiga bloqueada deve fazer rollback inteiro, sem apagar parcialmente.
- Não executar freeze operacional; a instalação mantém legacy. Backup, import,
  novas rotas, V2 e corte conjunto continuam abertos. Leitura segue disponível.

Fundamentação PostgreSQL16: [locks transacionais](https://www.postgresql.org/docs/16/functions-admin.html#FUNCTIONS-ADVISORY-LOCKS),
[triggers por instrução](https://www.postgresql.org/docs/16/sql-createtrigger.html),
[visibilidade VOLATILE](https://www.postgresql.org/docs/16/xfunc-volatility.html).
As provas SQL qualificam também o caso de snapshot anterior ao freeze.

## Arquivos e passos

- [x] Criar domain/conversations/conversation-source-control.ts e port
  conversation-source-control-repository.port.ts; comando freeze estrito e DTO
  sem SID. Serviço freeze-conversation-source.service.ts usa StaffAuthority real,
  captura request/comando antes de rede e guarda final, sem prova no navegador.
- [x] Schema/CLI normal para operation/control. CLI custom para inicialização e
  função/triggers. Conferir SQL e delta de snapshot: somente tabelas novas.
- [x] Repositório conversation-source-control.repository.ts com contexto admin,
  nonce completo, exclusivo global, CAS e guard. Helpers compartilhados de lock,
  leitura/erro em conversation-source-control.ts na infraestrutura.
- [x] Traduzir erro DB específico nos escritores reais: teacher-thread.repository,
  teacher-broadcast.repository e user-data-purge.repository. Não duplicar regra
  no navegador ou contornar trigger. Provar escritores reais no banco descartável
  com migrations oficiais; fixtures esparsas antigas não qualificam o freeze.
  Restauração do controle inicial após TRUNCATE integral pertence só à fixture.
- [x] Testar escrita inicial inalterada, todas as mutações/reflexos de FK,
  drenagem/novo escritor aguardando freeze, RR anterior, fonte ausente, nonce/CAS,
  janela/rollback, broadcast pending e purga inteira preservados. Testar upgrade
  populado e journal. Foco local sequencial; tipos/globais/browser GitHub.
- [x] Revisar/corrigir achados, atualizar evidências/checkpoint/guias e publicar.

O importador usará lock compartilhado depois das contas e conferirá modo/versão
frozen até o commit. Ativação canônica exige reconciliação e remoção V2 integrada;
nenhuma volta automática ao writer antigo após o primeiro dado importado.

# Importação auditada de conversas — P1-02

> **For agentic workers:** usar executing-plans; uma unidade revisada por vez,
> sem delegar implementação. Seguir até o corte do plano principal autorizado.

**Goal:** preservar conversas, mensagens, autoria, datas e marcas de leitura no
armazenamento canônico, com classificação comprovada e retomada auditável.

**Architecture:** conferência somente de leitura qualifica a fonte por hash SQL
exato; uma coorte durável congela referências/hashes para revisão. Classificação
administrativa explícita precisa de evidência de namespace e origem, inclusive
nos casos ambíguos. Importação transacional conserva os mesmos IDs, reconcilia
conteúdo e recusa fonte modificada ou destino divergente. Sem fallback/dual writer.

**Tech Stack:** Bun1.3.11, TypeScript, Drizzle/PostgreSQL, Zod.

**Spec:** ADR007/008 e `2026-12-01-p1-02-conversas-por-sujeito.md`, unidade3.

## Restrições

- Produção somente leitura. Implementar/ensaiar não autoriza classificação ou
  apply real. Nenhuma escolha automática por Kids, catálogo, UUID ou guardião.
- Não alterar Members migrations até0190, journals ou índices ativos. Novas
  tabelas eventualmente necessárias são geradas pelo CLI oficial.
- Conferência não classifica, materializa perfil ou aceita licença de estudo.
- Provas administrativas exigem sessão própria atual e papel admin/superadmin.
- Queries limitadas e com janela até o retorno. Testes focados sequenciais; tipos,
  globais e browser somente no GitHub. Bancos locais descartáveis próprios.

## 1. Conferência exata da fonte

Criar no Members `domain/conversations/conversation-history.ts`,
`domain/ports/conversation-history-reader.port.ts` e
`infrastructure/persistence/drizzle/conversation-history.reader.ts`.
Testar em `tests/db/learning-storage-context.test.ts`.

- [x] Paginar por UUID real com limite1..200 e limite superior capturado.
- [x] Em snapshot readonly, calcular SHA256 no PostgreSQL sobre JSONB integral
  da conversa, mensagens ordenadas por `(created_at,id)` e leituras da equipe.
  Fixar timezone UTC; não passar timestamps pela Date JS antes do hash.
- [x] Devolver somente referências, metadados de contagem e hash, sem texto,
  nomes ou contexto privado das mensagens. Origem nullable permanece nullable.
- [x] Provar hashes sensíveis a edição/µs/autoria/workflow/watermarks, paginação,
  ausência de materialização e expiração. Revisar e registrar evidências.

Evidências: SQL164/779, foco histórico/equipe12/67, revisão independente limpa.
Sem DDL ou ativação. As unidades2/3 continuam abertas.

O limite superior só delimita trabalho: páginas não equivalem a snapshot
persistente. Não usar essa prévia como coorte aprovada ou prova de classificação.

## 2. Coorte e classificação duráveis

- [x] Capturar no ledger as referências/hashes no mesmo snapshot, com autor e
  versão reais; coorte e revisão não são editadas silenciosamente.

Captura preparada:0191_clever_sentinels oficial, somente2tabelas+FKnova. Não
classifica ou copia payloads. SQL169/807, foco9/54, journal3/3, review limpo.
- [x] Registrar evidência de cada decisão por conversa: sujeito real, origem,
  escopo e referência/hash da prova, revisão e operador atual. Conferir perfil
  canônico existente para crianças, sem criar pelo GET ou preencher com guardião.
- [x] Casos de origem NULL ou UUID compartilhado exigem evidência explícita;
  ausência/conflito mantém item pendente e bloqueia importação/reconciliação.

Ledger preparado em50e7f3580, sem DI/aplicação real:0192 oficial, SQL181/860,
review com contexto vazio corrigido. Leitura do caso preparada em unidade própria,
SQL186/887 e serviço2/6, sem efeito de GET. A integração operacional da unidade2
e toda a unidade3 permanecem abertas.

## 3. Importação e reconciliação

- [x] Sob freeze/drain e locks da fonte/destino, conferir hash antes de copiar.
  Preservar IDs e timestamps por INSERT SELECT SQL; seq por `(created_at,id)`.
- [x] Converter watermark temporal histórico pela semântica original, conservar
  fonte auditável e não inventar distinção que o modelo antigo não registrava.
- [x] Operação e checkpoint atômicos por item; reenvio só aceita mesmo resultado.
  Erro/fonte alterada/destino existente divergente não sobrescrevem nada.

Preparação privada em196_wet_machine_man, SQL223/1060/foco16/77, review0291/1
resolvido. Backup/freeze em unidades próprias; sem DI/aplicação operacional. A
reconciliação e os ensaios integrados/remoção V2 abaixo continuam abertos.
- [ ] Comparar contagens, conteúdo, órfãos e coorte inteira antes de reconciliar;
  novos writers só depois do corte conjunto e confirmação do produtor Auth.
- [ ] Ensaiar interrupção/retomada, origem ausente, conflitos, microssegundos,
  IDs compartilhados e remoção V2/terminal infantil; corrigir review.

As unidades2/3 e demais consumidores continuam obrigatórios; a prévia isolada
não encerra P1-02,021001 ou autoriza deploy produtivo da cadeia Members.

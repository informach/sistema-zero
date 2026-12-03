# Reconciliação atual das coortes de conversas — P1-02

> **For agentic workers:** usar executing-plans, implementação nesta sessão e
> revisão independente antes de publicar. Continuar a etapa principal autorizada.

**Goal:** detectar importações incompletas ou divergentes sem alterar dados e
sem confundir uma captura parcial com a cobertura de toda a fonte.

**Architecture:** serviço exige autorização administrativa atual do Auth antes
do SQL. Reader usa snapshot repeatable-read readonly; verifica captura, revisão,
recibo, backup, identidade local e transformação esperada da fonte em SQL. O
resultado é diagnóstico datado, nunca licença de ativação ou recibo durável.

**Tech Stack:** Bun1.3.11, TypeScript, Drizzle/PostgreSQL16, Zod.

**Spec:** ADR007/008; importacao-conversas.md/unidade3; importador-conversas.md.

## Restrições

- Sem DI/rota/apply real. Migrations Auth0044/Members0196 imutáveis; sem DDL.
- Prova própria manage atual e admin/superadmin, correlação ator/SID/finalidade,
  cerca local e janela até retorno. Não aceitar autoridade no corpo.
- Consulta estrita planId/expectedPlanHash/expectedFreezeVersion. Máximo200 itens
  capturados; extras retornam no máximo201 referências, com sinal de truncamento.
- Nenhum texto, nome, SID, payload de backup ou fatos privados no relatório.
- Um snapshot cobre fonte, controle, revisões, recibos e destino. Leitura não
  bloqueia linhas nem marca mensagens lidas ou materializa perfis.
- Comparar fonte capturada e atual; revisão global precisa continuar aprovada
  e coincidir com o recibo. Validar recibo integral com helper compartilhado.
- Construir hash esperado da transformação fonte→destino independentemente do
  INSERT do importador: campos/µs/seq/NULL/watermarks/leitores individuais.
  Comparar hash esperado, baseline do recibo e destino atual, além das contagens.
- Backup disponível e frozen/version esperados condicionam cohortMatches.
  Perfil infantil existente/ativo/origem igual; conta adulta sem cerca. Não usar
  cerca do criador para excluir criança com outro responsável.
- Captura representa intervalo (after,upperBound]; detectar itens extras dentro
  dele e indicar hasMore depois dele. Captura vazia verifica cauda vazia atual.
  wholeSourceMatches exige inícioNULL, cauda vazia e todos itens correspondentes.
- activationAllowed permanece false: ativação exige manifesto completo durável,
  nova conferência sob locks, Auth atual, consumidores/V2 e corte conjunto.

## Entregas

- [x] Criar domain/conversations/conversation-history-reconciliation.ts, port e
  serviço reconcile-conversation-history.service.ts com StaffConversationAuthority.
- [x] Permitir leitura snapshot sem locks nos helpers backup/import-record,
  mantendo FORUPDATE como padrão nos fluxos de escrita existentes.
- [x] Criar conversation-history-expected-target.ts (SQL esperado) e
  conversation-history-reconciliation.reader.ts (snapshot/relatório).
- [x] Provar SQL: cópia fiel com NULL/µs/empates; sem importação/revisão; fonte
  alterada/ausente; destino adulterado mesmo com baseline adulterado e rehash;
  backup expirado; namespace terminal; fontes extras/cauda/coorte vazia;
  snapshot consistente; papel/cerca/prazo; GET sem efeitos ou conteúdo privado.
- [x] Rodar testes focados, regressão SQL deste arquivo, Biome/diffcheck, revisão
  independente e correções; atualizar guia/checkpoint/execucao e publicar staging.

Não fecha P1-02: manifesto/corte operacional, composição dos consumidores, jobs,
efeitos/licença, remoção V2, UX e retirada física do legado seguem necessários.

Evidências: SQL240/1106 (17novos/46), serviço2/9 e regressão16/62; Biome
escopado e diffcheck limpos. Revisão independente inicial e delta final sem novo
achado. Tipos/globais/browser permanecem no GitHub, sem qualificação presumida.

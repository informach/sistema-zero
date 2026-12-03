# Autorização e instante efetivo das bolsas — revisão051/001

Execução inline pela coordenação, com executing-plans. Especificação:
`.compozy/tasks/fase1-familias/reviews-051/issue_001.md`.

Objetivo: nenhuma operação usa autorização vencida durante espera SQL; nenhum
período já iniciado é devolvido ao orçamento por um instante antigo.

- [x] Reproduzir aprovação bloqueada até vencer a autorização em PostgreSQL
  descartável, usando pg_stat_activity e promessas controladas, sem sleeps.
- [x] Porta de escrita recebe ResolvedStaffAccessRightsAuthorization efêmera,
  separada do comando/hash/recibo. Serviço passa a prova original; replays rápidos
  conferem a mesma janela após leitura. Não renova prazo nem consulta Auth na TX.
- [x] operation usa withAccessRightsAdminContext na única TX. O helper expõe a
  janela validada ao callback, conservando todos os consumidores atuais. Mesmo
  relógio na DI e testes. Timeout SQL/guard final causam rollback integral.
- [x] Cada comando captura Date atual após as travas relevantes. Aprovação
  toma orçamento, operação/fonte/alocações antes de calcular período; revalida
  orçamento civil após esperar. Renovação revalida período após travas.
- [x] Revogação trava todos os orçamentos consumidos em ordem estável, depois
  operação/fonte, antes de classificar períodos futuros com um único instante.
  Não reembolsa período iniciado durante a espera. Não muda ledger/DDL/dinheiro.
- [x] Provar expiração, reentrada com prova nova e recibo idêntico, espera
  ainda válida atravessando início do período, rollback, hash/recibo estáveis.
- [x] Regressão dirigida do helper e bolsas; Biome/revisão/publicação. Tipos/SQL
  remotos antes de qualificar. Não é implementação nem aceite da P1-02.

RED SQL 0/1; GREEN SQL/probe/P1-03 46/450, HTTP/contratos 26/106.
Revisão independente estática sem achados. Biome/diff limpos. Publicação e
tipos/SQL remotos ainda necessários; este registro não antecipa os gates.

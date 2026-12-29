# Caso durável de remoção adulta — captura e cancelamento — P1-02

> **For agentic workers:** usar executing-plans; implementar, revisar/corrigir e continuar a etapa autorizada. Não expor execução V2 por este componente.

**Goal:** persistir um snapshot integral Auth para revisão/retenção do pedido adulto, com nonce completo e retomada sem repetir efeitos.

**Architecture:** novo ledger Auth de casos draft/cancelled. Captura própria superadmin regular atual e existente targetadult não protegido, versão/createdAt esperados. Escritas READ COMMITTED com locks ordenados de contas, usuário, sessão e nonce; fatos integrais em um único snapshot SQL O(N), sem reutilizar páginas de momentos distintos nem impor teto de200 ao caso. A leitura usa RR readonly. Um módulo SQL puro compartilha projeções com o preflight paginado, preservando seu protocolo. Scopehash exclui a sessão do operador; receipt hash inclui comando, fatos e aceitação administrativa real. Nenhuma suspensão ou remoção.

**Tech Stack:** Core/account-removal/case, Auth/PostgreSQL/Drizzle/Bun1.3.11, Elysia.

**Spec:** ADR007/008; preflight-remocao-adulta.md e continuidade-recuperacao-financeira.md. O rascunho não é propósito aprovado para executar purgas.

## Restrições

- Apenas sessão regular superadmin própria atual, sob locks de contas em ordem e sessão. Não permitir remoção de si ou targetadmin/superadmin; não aceitar role/prova/allowDeleted do browser.
- Captura completa de fatos Auth em uma única instrução SQL, com autoridade atual bloqueada; escrita somente no ledger novo. READ COMMITTED evita snapshot anterior à espera por locks e permite ACK concorrente histórico. Não tocar usuário, guarda, família, sessões, licenças ou perfis. Nenhum GET materializa.
- Payload retido por 720 horas absolutas, separado dos metadados de idempotência. Retenção interna limitada com SKIP LOCKED, sem rota pública ou cron novo, apaga somente payload expirado. ACK não renova prazo nem restaura payload; constraints rejeitam JSON null e motivo de expurgo SQL NULL.
- Comando estrito id/targetadult/expectedVersion/expectedCreatedAtSQLUTC6/reason. UUID+ator+comando completo formam nonce, replay histórico não reconsulta alvo nem renova captura, não recria identidade.
- Targetausente/versãodivergente/remoçãolegada preparadaouconcluída impedem nova captura. Fatos históricos de outra pessoa não são automaticamente adotados.
- Preservar full µs/NULL/origens/namespace; contas e perfis com UUIDigual continuam distintos. SQL integral é diferente de página mas usa as mesmas projeções factuais.
- Cancelar somente draft e pelo autor, com scopeHash/reason completos; repetir cancelamento igual dá ACK, outro conteúdo conflita, não reabrir. Read por superadmin atual devolve metadados mínimos sem SID/provas/snapshotpessoal.
- Migration oficial apenas uma tabela e seus índices/constraints, sem tocar versões Auth<=0044 e Members<=0197 publicadas. Novo índice só na tabela nova.
- Sem propósito confirmado, bloqueio de login, liberação de principal, encerramento de guarda, Gateway, peerpurge ou produção. Confirmação/fechamentoV2 serão unidades seguintes, não contornar cascata antiga.

## Entregas

- [x] Core: snapshot integral/capture/cancel/receipt schemas e canonização, compartilhando os fatos existentes sem alterar v1.
- [x] SQL puro das projeções para preflight e captura integral; repositório/serviço de caso e migração oficial do ledger.
- [x] APIs privadas/DI reais com boundary S2S estrito, próprias sessões e guardas; sem autoridade do navegador.
- [x] PostgreSQL real: caso>200 perfis sem truncar, nonce/ator/cancel/replay após alvo removido, proteção self/admin, versão/µs, nenhum efeito foraledger, janela/concorrência/rollback e vazio. Preflight v1/HTTP anteriores preservados.
- [x] Review independente inicial/delta limpos, SQL232/1188/HTTP139/556/Core8/44, Biome/diff e docs/checkpoint/execução. Correção dos doisTS de testeHTTP do preflight anterior, aguardando checks novos.
- [x] Publicação staging acc4f863e; quatro lanes de tipos46684401683/SQL46684401044/interfaces46684400778/SSH46684400838 verdes. CI global/corte conjunto permanecem obrigatórios. P1-02/021001/V2 operacional abertos.

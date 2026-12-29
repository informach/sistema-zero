# Confirmação durável e cerca Auth da remoção adulta — P1-02

> **For agentic workers:** usar executing-plans e revisar/corrigir a unidade inteira. Continuar a P1-02; não expor confirmação operacional antes do corte de todos os consumidores.

**Goal:** registrar uma confirmação administrativa real, idempotente e imutável, bloquear somente a identidade adulta e conservar integralmente os perfis e as outras guardas.

**Architecture:** operações confirmadas em tabela própria, única por operação/caso/alvo e sem FK ao usuário. Caso passa a confirmed na mesma transação. Confirmação exige snapshot integral atual idêntico ao capturado, payload vigente e próprio autor superadmin regular atual. O ledger constitui cerca adulta terminal para login/refresh/fontes atuais e a cascata legada. Não é purga externa nem finalização física; não compor serviço/rota/worker até qualificar os consumidores e seus propósitos.

**Tech Stack:** Core/account-removal, Auth/Elysia/Drizzle/PostgreSQL/Bun1.3.11.

**Spec:** ADR007/008, P1-02 do plano principal, casos-remocao-adulta.md. A direção já autorizou toda a fase e o desenho de identidade; as escolhas abaixo concretizam esse desenho.

## Decisões e fronteiras

- Estender o estado do caso para confirmed e manter a confirmação como registro imutável separado. Evita misturar prova de revisão com payload expirável; não duplicar snapshot pessoal inteiro nem usar flag browser nativeReady/allowDeleted.
- Comando estrito operationId/caseId/targetadult/expectedCaptureHash/expectedScopeHash/reason. Nonce UID+comando completo, sem vincular retry à SID histórica. Alvo explícito permite adquirir locks de contas em ordem antes de caso/nonce.
- Próprio autor superadmin regular atual, sem self/admin/superadmin; janela2s respeita sessão até depois do efeito. WritesRC/contas+usuários ordenados/SID/nonce/case; scope completo1SQL e hashes exatos. Caso cancelado/expirado/expurgado/mudado, versãoMAX, alvo ausente ou protocolo legado impedem confirmar.
- Na mesma TX: persistir propósito+aceitação real/recebimento, marcar caso confirmed e bloquear usuário adulto/version++. Não tocar perfil, custódia, guardas, família financeira, consentimentos, dispositivos de família, licenças ou conteúdos. Não promover guardião a financeiro. Confirmed não pode cancelar; ACK não reabre/restaura/renova nem toca alvo novamente.
- Limitar a janela inteira ao mínimo de2s, expiração da SID e TTL do caso, inclusive timeout SQL e guard posterior ao último efeito. RED0/1→GREEN1/4 comprovou o TTL vencendo depois do UPDATE.
- Operação persistida sobrevive à ausência da conta. Cerca não some por desbloqueio administrativo: activeAccountPredicate/assertAccountNotDeleting/cascata legada consultam ledger. Não reutilizar intenção/recibo legado cujo profileIds induz cascata infantil.
- Emissão de refresh/família confere usuário atual sob o mesmo advisory de conta e row SHARE antes de qualquer INSERT. Aggregate lido antes do bloqueio não autoriza credenciais novas; cerca ou recibo terminal/inatividade retorna false ao emissor existente. RED0/1→GREEN1/4 comprovado com tokenservice/JWT/SQL reais; preservar TTL, formatos e sessão Kids/desktop/impersonação.
- Payload do caso continua720h; metadados da confirmação copiam somente record auditável sem snapshot, verificando hashes/ator/target/versão/tempo. Leitura administrativa mínima sem SID/provas/justificativa/scope pessoal. Sem API pública/DI/cron/worker/peerreceipt inventado.
- Auth0045 publicada imutável. Nova migration oficial0046 cria tabela/índices/FKcurta só na tabela nova e altera apenas check do estado do caso. Nenhum índice em tabela publicada ou edição de SQL/snapshot/journal antigo.
- Finalização física Auth, encerramento das relações do adulto, liberação explícita de principal, receipts Members/Hub e limpeza pós-TTL são próximas dependências operacionais. Não declarar V2 ou P1-02 concluída pela confirmação.

## Entregas e provas

- [x] Core: command/record/receipt/canonização e estado confirmed/aceitação de confirmação, sem autoridade do navegador.
- [x] Auth: tabela/migration oficial, repositório confirm/read e validador de record; case reader/cancel/capture e cercas compartilhadas reconhecem operação real.
- [x] PostgreSQL real: confirmação atômica/nenhuma mutação infantil, bloqueio adulto durável/B continua, UUID adulto=perfil, snapshot mudado/refused/cancel/TTL, própria autoridade/SID real, nonce completo/conflitos/replay após ausência, concorrência confirm×confirm/cancel, rollback final/timeout/corrupção e staleaggregate aoemitirrefresh.
- [x] Revisão independente e correções034TTL/credenciais, SQL246/1267/HTTP139/556/Core12/62/Biome/diff/docs/checkpoints. Nenhuma confirmação composta no runtime, remoção física ou produção.
- [ ] Publish staging e checks GitHub do novoSHA. P1-02/021001/corte conjunto continuam abertos.

# G1/G2 — persona própria factual

Fonte funcional congelada para Root revisar. Manifesto exato: `.tmp/native-own-persona-manifest.json` (novos arquivos, hashes e hunks parciais).

Os dez handlers próprios avatar/foto/quarto/Morada usam `NativeOwnPersonaService` e `CurrentLearningActorAuthority`. Study é kids; conta regular é adult, inclusive na interface Kids. `audience` visual nunca seleciona outro namespace. Papel de equipe vem do Auth atual, sem chave virtual por claim antigo. Parent, suporte e ausência de SID próprio não viram conta adulta.

O store nativo reutiliza os mesmos DAOs e serviços legados dentro de `withLearningStorageRead/Write`, sem duplicar motor ou tabelas. Mantém contexto nominal, origem A, âncora UTC6 0222, lifecycle e orçamento original antes de cada SQL e no final. Fonte é lida antes de locks. Não consulta licença, Jornada ou C para persona básica. Compra conserva regras e `spendCoinsInTransaction`, agora com callback opcional de budget; marco compartilhado e posse ficam na mesma TX. CAS da Morada e seu conflito recuperável permanecem.

Provas distintas: **35 testes/210 asserts**: SQL11/50, HTTP23/137 e Auth→Members reais1/23. RED controlado0/1 fez adulto na vitrine Kids ler100 moedas infantis em vez0; SHA original foi restaurado exatamente antes de GREEN. Banco real demonstrou as duas ordens writer/cerca e rollback por expiração com INSERT/espera observados em `pg_blocking_pids`. Os mocks de HTTP estão identificados; não representam Auth/R2 real. Logs de tentativas de fixture falhas permanecem separados do RED comportamental.

Limites de corte obrigatórios:

- Histórico de persona sem âncora ou com origem divergente/null é409 de classificação. Não foi adotado por UUID/accountId nem reassociado a B/C. Root deve qualificar esse inventário antes do corte completo.
- `member-shell/src/routes/index.ts:1118` ainda usa audiência visual para namespace de foto e realiza PUT R2 antes da confirmação Members. Conta regular na Kids precisa namespace adulto factual antes do upload; o 403/allowlist posterior não desfaz PUT anterior. BFF arquivos ficou intocado, conforme reserva Root.
- Conflito histórico de reward entre audiências continua409/rollback, sem reatribuir ledger. Gamificação externa/G3, Arquipélago/peer-view, cron e relatórios não estão fechados aqui.
- UI esperada: adulto regular na Kids vê apenas sua própria persona adulta (ou defaults adultos), sem herdar foto, inventário, saldo ou XP da criança UUID igual. Study com queryadult recebe403. Não houve mudança visual.

Não houve DDL, alterações Auth, R2, schema, ambiente, commit, push, build/tsc/browser local ou operação remota. Root conserva a decisão de integração e ativação; nenhum aceite global/P1-02/046 é inferido.

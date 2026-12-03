# Encerramento dos vínculos Auth do adulto — P1-02

> **For agentic workers:** executar/revisar/corrigir toda a unidade, sem DI/rotas/worker até o corte conjunto. Continuar a P1-02; nenhuma chamada em produção.

**Goal:** concluir uma etapa Auth retomável da remoção adulta, liberando principal financeiro e encerrando somente relações/credenciais do adulto confirmado, com recibo durável e sem apagar identidade infantil.

**Architecture:** repositório específico detach com comando literal operationId/targetadult/expectedPurposeHash e ledger Auth0047 próprio. A autoridade vem exclusivamente da confirmação real validada no SQL, sem ator/SID de browser ou sessão antiga emprestada. Transação<=2s, conta/usuário→operação→famílias/relacionamentos, recibo completo atômico. Alvo permanece bloqueado, sem exclusão física ou peers falsos. Replay verifica comando/recibo antes de voltar a tocar relações/alvo.

**Tech Stack:** Core/account-removal, Auth/DDD/Drizzle/PostgreSQL/Bun1.3.11; testes SQL no banco descartável de família.

**Spec:** ADR007/008, confirmação e fonte de propósito adulto; P1-02 do plano principal. Integração dos consumidores e recibos Members/Hub são gates seguintes.

## Regras do domínio

- Confirmado real, targetadult e purposehash exatos; primeira execução exige usuário ainda presente, bloqueado, versão cercada e papel não protegido. Divergência exige revisão, sem inferir conclusão por ausência. Execução pode ocorrer após TTL do caso/perda do operador porque a aprovação é durável.
- Família active/principalA passa a recovery_pending/principalNULL pelo agregado; closed/principalA perde o principal conservando closed. Recovery_pending com principalnonnull ou overflow pede revisão. Não promover B nem criar permissão financeira. Legado/origens e IDs de família continuam intactos.
- Encerrar somente family_members.userIdA vigentes; fim de membership futura fica no startsAt (intervalo vazio), respeitando constraint. Retirar somente profile_guardians.userIdA pending/active e incrementar autorização; preservar todo guardian_authorities/declarations/evidência usada por B e todos os demais guardiões/perfis/custódias.
- Retirar convites pending emitidosA, destinados ao userA ou ao email atualA quando o destinatário ainda não tinha userId. Não retirar convites accepted nem guardas de B, nem mudar versões de evidência institucional de origem externa.
- Encerrar institution_links apenas subject_kind=account/subjectIdA. Profile com UUID igual continua separado. Fontes institucionais versionadas não são reescritas: a cerca terminal impede reativação do adulto e sinais ended ainda podem fechar tombstones. Corrigir o consumidor antigo que condiciona vínculo profile ao login do criador: existência/status do perfil é própria, sem trocar criador por B. Não ativar provedores institucionais/comerciais da fase2.
- Revogar refresh_families.userIdA, desktop_devices.userIdA, study_grants.accountUserIdA e study_codes.accountUserIdA. Não retirar study_devices pelo registrante históricoA nem tocar grants/sessõesB. Apagar apenas desafios efêmeros do adulto (OTP/reset/handoff impersonação/pairings aprovadosA), preservando auditoria e conteúdo.
- Nenhuma tabela de perfil, custódia, consentimento, autoridade/evidência, licença, financeiro externo ou aprendizagem é apagada/mutada. Nenhum OR creator-account em predicado de apagar criança. Nenhum User.deleteById antigo ou profileIds no comando.
- Recibo por operação inclui comando/hash, propósito mínimo verificado, contagens exatas, timestamps e hash de resultado. Não renova prazo, repete efeitos ou recria relações/alvo. AuthStep pronto não equivale a remoção física/V2 completo.
- Auth0047 gerada pelo comando oficial, só tabela nova/índices/FK curta sem UserFK; Auth<=0046 e Members<=0197 publicados imutáveis, sem índice novo em tabela antiga. Schema Members/Gateway/DI preservados para frenteP103.

## Entregas e provas

- [x] Core command/record/receipt/canonização, domínio da liberação de principal closed/active e testes de invariantes.
- [x] Ledger oficial/repositório/helper de contagens/contexto específico, autoridade persistida real e budget atéfim, sem DI mutadora.
- [x] Consumidor institucional preserva perfil independente do criador e impede reativar adulto cercado; testes reais de fonte e namespace.
- [x] SQL real: A confirmado/desvinculado/B continua em JWT/refresh/aparelhoA, perfilUUID=A, convite aceito/autoridade de B preservados, famílias active/closed/recovery, membership futura, credenciais sóA, hash/nonce/concorrência/rollback/timeout/ausência/replayapósdelete, sem efeitos laterais.
- [ ] Review independente e correções, regressões focadas/Biome/diff/docs/checkpoints, publicação/checks. P102/021001/finalização física/peers/consumidores/UX/corte/gatejournal continuam abertos.

Review independente concluído, um achado corrigido com RED/GREEN e prova de
concorrência real. Regressão SQL: 265/0/1388; unidades focadas: 41/0/159.
Verificação de snapshot/journal: uma tabela nova, zero alterações anteriores.
Publicação e qualificação remota pendentes; tipos/build globais somente no
GitHub, conforme instrução da direção.

# Cerca terminal no armazenamento de aprendizagem adulto

**Objetivo:** impedir a recriação de fatos pelo armazenamento nativo depois do
recibo da purga Members, preservando o aprendiz mesmo com UUID igual ao adulto.
**Especificação:** reviews-046/issue_002.md, ADR007 e plano P1-02; a proposta
comercial exige preservar criança e histórico após a saída de um responsável.
**Execução:** inline, executing-plans, no-workarounds e verification-before-completion.
**Stack:** TypeScript, Drizzle/PostgreSQL16 e Bun1.3.11. Sem migration ou dependência.

## Decisão

O recibo local já é durável, vinculado ao adulto e gravado na mesma transação dos
DELETEs. Ele passa a ser também cerca terminal do namespace adult_account.
Não usar account_deletion_fences para representar remoção apenas adulta: essa
cerca histórica representa exclusão da conta inteira e tem consumidores infantis.
Não inferir sujeito por UUID igual, criador, catálogo atual ou autor da sessão.

A purga segue operação → members-account:A → creation-quota:A, antes de ler
recibo/replay e antes de qualquer efeito. O escritor nativo adulto já trava
members-account:A → creation-quota:A. Assim, quem começou antes termina antes dos
DELETEs; quem chega depois vê o recibo e é recusado. A criança conserva sua
identidade learner_profile e seu próprio ciclo de vida, inclusive origemA e
UUIDigualA; esperar o lock de origem não autoriza aplicar a cerca adulta à criança.

O recibo não comprova destinação de retidos nem finalização do Auth. A guarda não
substitui autoridade Auth, licença ou a janela original de até2s. Não renovar
janela após esperar locks, não chamar dependências sob lock e não expor recibos
nas respostas públicas.

Complemento posterior da captura coletiva:
`2026-12-02-cerca-jornada-perfil-adultos.md` acrescenta a barreira ROW EXCLUSIVE
dos recibos entre operação e conta/quota, pareada com SHARE primeiro na captura.
O predicado adulto é compartilhado, sem mudar o isolamento infantil deste plano.

## Unidade de implementação e prova

Arquivos:

- `packages/members/src/infrastructure/persistence/drizzle/adult-removal-peer.repository.ts`:
  acrescentar os dois locks locais, mantendo replay e propósito antes dos efeitos.
- `packages/members/src/infrastructure/persistence/drizzle/learning-storage-context.ts`:
  no ramo adult_account, negar por recibo de qualquer operação desse adulto; no
  ramo learner_profile, conservar exclusivamente a identidade/cerca do perfil.
- `packages/members/tests/db/adult-removal-peer.test.ts`: usar os repositórios reais
  de preferências e remoção no banco descartável próprio da suíte.

- [x] Prova RED: após purga real, setPalette adulto não pode recriar a preferência;
  getPalette adulto também recusa; child de UUIDigual e criadorA continua comB.
- [x] Prova RED de concorrência: writer real bloqueado em linha mantém os locks;
  purga deve esperar o advisory lock. Observar pg_stat_activity/pg_locks, sem
  afirmar sincronização por sleep. Liberar bloqueadores em finally e drenar tudo.
- [x] Prova RED de ordem inversa: purga bloqueada numa linha já detém os locks;
  writer real tardio espera, depois recusa; replay devolve o mesmo recibo e não
  destrói o que a criança gravou. Falha de propósito deixa o writer disponível.
- [x] Implementar os locks e a guarda sem mudar schemas, contratos ou policies.
- [x] Rodar toda a suíte adult-removal-peer e regressão learning-storage-context
  no PostgreSQL local; registrar contagens e ausência de skips.
- [x] Revisar ordem de locks, rollback, colisão de UUID e isolamento de namespace;
  conferir Biome/diff. Review independente sem achado no delta.
- [ ] Qualificar tipos/SQL do novo SHA no GitHub.

Provas locais: RED3 falhas; GREEN8pass/0fail/51asserts no peer e regressão
274pass/0fail/1220asserts no armazenamento, sem skips. A prova adicional de
expiração durante espera recusa a operação sem gravar recibo/cerca e permite
nova gravação adulta, pois a purga não ocorreu. Janela original não é renovada.

## Limite de aceite

Esta unidade cobre todas as portas nativas que usam withLearningStorageWrite/Read
(preferências, aulas, certificados e conversas). Não cobre escritores legados
fora dessas portas, jobs de criação/R2 nem Hub. Não ativar ADULT_REMOVAL_V2_ENABLED,
não executar A→B ou limpeza remota e não encerrar046002/003, A7/A8/A1+A2 ou P1-02.
O corte dos consumidores precisa compor as portas nativas e cercar os demais
escritores classificados antes do aceite integrado.

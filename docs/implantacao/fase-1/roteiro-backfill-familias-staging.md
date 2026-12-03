# Roteiro do backfill familiar em staging (P1-02 A7)

Roteiro para a coordenação executar. Esta frente não acessa o Railway e não executou nada
aqui. O contrato da ferramenta, os estados e as provas estão em
[migração de identidade](migracao-identidade.md); este documento só ordena a operação em
staging. Produção fica fora: é outra execução, com outro `runId`, depois do aceite.

## 0. Pré-requisitos (parar se algum faltar)

1. SHA do Auth implantado em staging conferido no job de deploy do CI (não presumir pelo Git).
   O SHA precisa conter a `0034_cold_hydra`, e o journal aplicado precisa bater com a última
   migration do Auth desse SHA.
2. Backup do banco de staging com restauração ensaiada e registrada (horário, hash do dump).
3. Corte conjunto dos consumidores de aprendizagem A1+A2 qualificado. Nenhum writer antigo
   pode alcançar os perfis da coorte após a conversão; uma flag ou guarda HTTP não basta.
   Writers temporários estritamente legados só podem permanecer se sua recusa transacional
   de custódia/guarda canônica estiver comprovada. Não dispensar o corte por uma aceitação
   genérica de risco. A admissão nova segue seu contrato; o inventário identifica quais
   perfis posteriores à captura ainda precisam da segunda coorte (passo 5).
4. `ADULT_REMOVAL_V2_ENABLED` continua desligado durante o backfill; nenhuma remoção roda junto.
5. Sessão no ambiente `staging` do serviço Auth (`RAILWAY_ENVIRONMENT_NAME=staging`): a
   ferramenta recusa um alvo que não bata com o ambiente.

## 1. Inventário somente leitura

De `packages/auth`:

```bash
bun run db:backfill-family-identity --environment staging --dry-run
```

Guardar a linha JSON (`total`, `alreadyExplicit`, `legacyForEvaluation`,
`legacyOwnerUnavailable`, `observedAt`). `legacyOwnerUnavailable > 0` já antecipa itens que vão
sair `needs_review` com `owner_unavailable`: registrar o número antes de aplicar.

## 2. Aplicar em lotes de 50

Gerar UM `runId` (UUID v4) e anotá-lo no registro operacional antes do primeiro lote. Repetir o
MESMO comando até o estado sair de `running`:

```bash
bun run db:backfill-family-identity --environment staging --apply --run-id <UUID> --limit 50
```

- A primeira chamada congela a coorte (`cohortCount`, `cohortSha256`). As seguintes retomam.
- Mudar a seleção com o mesmo `runId` é conflito: não trocar `--profiles` no meio.
- Entre lotes, conferir `counts`. Cada lote processa até 50 itens com checkpoint próprio.

## 3. Critérios de parada

| Saída | Significado | Ação |
|---|---|---|
| código 0, `state: running` | lote concluído, ainda há pendentes | repetir o mesmo comando |
| código 0, `state: completed` | coorte inteira `preserved`/`already_canonical` | seguir para o passo 4 |
| código 2, `state: needs_review` | coorte terminou com itens para revisão | parar; passo 4 antes de qualquer outra execução |
| código 1 | falha técnica (o item atual sofreu rollback) | parar; investigar pelo `code` sanitizado; retomar com o mesmo `runId` só depois de corrigir a causa |

Parar também, mesmo com código 0, se `counts.needs_review` crescer mais do que o
`legacyOwnerUnavailable` do inventário explica: pode ser corrida com writer antigo ou família
inesperada. Antes de continuar, listar os motivos (somente leitura):

```sql
select reason, count(*) from auth.family_identity_backfill_items
 where run_id = '<UUID>' and state = 'needs_review' group by reason;
```

## 4. Reconciliação dos `needs_review`

Motivos possíveis: `owner_unavailable`, `owner_changed`, `profile_missing`, `family_conflict`.

- **`family_conflict`**: o perfil já tem outro principal ativo, guarda retirada ou prova vencida.
  A ferramenta não substitui nem reativa ninguém. Conferir caso a caso pela leitura da família
  e da guarda atuais; a correção é um procedimento verificado (convite aceito pelo responsável
  certo, transferência com as aprovações exigidas), nunca `UPDATE` em massa.
- **`owner_unavailable` / `owner_changed`**: conta legada removida, bloqueada ou trocada depois da
  captura. Não recriar adulto apagado. Registrar o caso para a regularização familiar (P1-20).
- **`profile_missing`**: perfil removido depois da captura. Não reconstruir; só registrar.

Resolver um caso pode exigir uma coorte nova delimitada (`--profiles`), com OUTRO `runId`.
O histórico da execução anterior fica como está.

## 5. Segunda coorte (perfis criados depois da captura)

Perfis criados depois do `capturedAt` não entram na primeira execução. No corte final, depois de
retirar os writers antigos:

1. Repetir o inventário (passo 1). `legacyForEvaluation` deve contar só os perfis novos.
2. Abrir outra execução com OUTRO `runId` e `all_existing` (os já canônicos saem
   `already_canonical` sem remigração).
3. Repetir os passos 2 a 4. Custódia nula restante no escopo bloqueia a troca dos guards.

## 6. O que registrar para a revisão

`runId`, SHA implantado, horário e saída do inventário, `cohortCount`/`cohortSha256`, cada saída
de lote (só o JSON sanitizado), contagem final por estado e por motivo, decisões de cada
`family_conflict` e o resultado da segunda coorte. Sem nomes, e-mails ou credenciais.

## Reversão

Interromper entre lotes conserva o checkpoint. Recuperação não apaga guardiões nem volta
custódia para nulo; respeita os dados canônicos já criados. Em falha grave, parar a execução,
manter o registro e restaurar pelo backup ensaiado só com decisão da coordenação.

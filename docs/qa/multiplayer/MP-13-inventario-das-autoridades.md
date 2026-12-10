# Inventário das autoridades de acesso

Ferramenta privada de diagnóstico para a qualificação histórica da MP-13. Não concede acesso, não executa migrations, não recupera originais e não habilita o consumidor financeiro.

## Execução

Fornecer a conexão explicitamente pelo ambiente privado `MEMBERS_ACCESS_AUDIT_DATABASE_URL`. Não é uma variável nova obrigatória do serviço no Railway. O script não usa `DATABASE_URL` como fallback e não aceita URL por argumento.

Na raiz da worktree:

```powershell
bun --no-env-file packages/members/scripts/audit-entitlement-access.ts --limit 100
```

Para uma conta, usar `--account` com seu UUID. Para continuar a mesma seleção, repetir o filtro e passar `--after` com o `nextAfterId` devolvido. O limite é inteiro de 1 a 500, padrão 100. `--apply`, flags repetidas/desconhecidas e valores inválidos são recusados.

Cada execução produz um único JSON validado, de até 4 MiB. Erro termina com exit code 1 e código seguro no stderr, sem relatório parcial, DSN, stack ou parâmetros SQL. A conexão é fechada em `finally`.

## Interpretação

- `physicalStatus` e `claimedSourceKind`/`claimedSourceId` descrevem o recibo gravado. Não provam a origem nem a permissão.
- `classification`, `licensedCurrent`/`licensedStatus` e `manualCurrent`/`manualStatus` vêm da conferência compartilhada da autoridade. As duas provas conservam sua independência.
- `currentStatus`, `authority` e `currentReason` vêm da janela comprovada no horário SQL da página. Ativo físico pode ser `review`; vencimento natural pode ser `inactive` antes do sweep.
- `sourceIdOmitted=true` indica origem maior que o teto de 4.096 bytes, omitida antes de materializar a página. A matrícula e sua decisão continuam visíveis; o identificador não é truncado silenciosamente.
- As contagens pertencem só às linhas devolvidas. `hasMore`/`nextAfterId` tratam a paginação, sem afirmar prontidão global.

Cada página usa uma transação `repeatable read read only`, conferida no próprio PostgreSQL, e um horário capturado por `clock_timestamp()`. Há timeout local de cinco segundos por statement. Páginas sucessivas têm snapshots distintos; inserções/alterações entre páginas exigem nova conferência antes do rollout. O relatório não inclui automaticamente fontes financeiras sem matrícula, nem substitui o levantamento dos produtores.

Uma linha em revisão exige localizar o original no produtor/recibo auditado e conferir sua ligação com a matrícula e a auditoria. Não criar original por cópia da matrícula atual, hash, status ativo ou maior prazo. Uma concessão administrativa nova tem sua própria autoridade e não reescreve o passado. Licenças escolares continuam dependendo da autoridade prevista na MP-14.

## Verificação local

O teste SQL usa banco exclusivo em servidor descartável validado, schema completo, compra original com UoW real e fronteira monetária controlada, concessão nativa original e metadados legados deliberadamente sem autoridade. Asserções incluem paginação, filtro, segredo ausente da saída, status físico separado, expiração natural, conexão da CLI e orçamento do JSON expandido.

- Seis testes SQL/CLI passam, 54 asserções (`.cache/mp13-authority-audit-reviewed-sql.log`).
- Catorze testes de argumentos passam, 23 asserções (`.cache/mp13-authority-audit-cli-unit.log`).
- Members completo: 3.082 passam, 874 casos de banco pulados, zero falhas, 27.375 asserções, 451 arquivos (`.cache/mp13-audit-full-members.log`). Tipos completos de Members/testes Multiplayer e Biome sem erros. O banco real está qualificado no ensaio específico acima, não nos casos pulados. A matriz negativa de argumentos foi corrigida após o typecheck apontar que `test.each` espalhava arrays em parâmetros; a versão com objetos foi repetida e passou nos catorze casos, sem alterar código produtivo.

Este recibo não qualifica dados históricos reais e não abre o consumidor. Não houve execução em staging/produção.

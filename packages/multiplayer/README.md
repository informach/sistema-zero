# Multiplayer

Serviço de partidas do Sistema Zero. O progresso está no [plano de implementação](../../docs/superpowers/plans/2026-11-29-multiplayer-completo.md).

## Qualificação de dependências

Usar Bun 1.3.11 e Docker Desktop com containers Linux. A construção usa Rust 1.100.1 e Rapier 0.36.1, com locks versionados. A toolchain é construída pelo Dockerfile pinado; não depende do linker C++ do Windows.

Na raiz do repositório:

```powershell
bun install --frozen-lockfile --ignore-scripts
bun run --cwd packages/multiplayer-sim verify:reproducibility
bun run --cwd packages/multiplayer qualify
bun --no-env-file test scripts/multiplayer packages/multiplayer/tests packages/multiplayer-sim/tests
```

São construções limpas em volume Linux temporário. Só o WASM e relatórios pequenos ficam em `.cache/multiplayer-sim`. O volume temporário é removido automaticamente com o container; o cache de crates tem volume próprio. Não copiar intermediários grandes para a unidade do Windows.

A qualificação abre uma porta efêmera em loopback, cria Redis exclusivo identificado por execução, usa as APIs públicas de reserva/SDK/reconexão e remove o container ao terminar. Não consulta contas, bancos ou serviços reais. O teste negativo confere a resposta HTTP 401 a uma tentativa real de upgrade sem credencial.

O artefato inicial identifica ABI e dimensões; a simulação de jogos será implementada nos MP-04 a MP-08. Esta qualificação não constitui liberação de salas para usuários.

## Banco de dados

`db:generate` e `db:migrate` usam exclusivamente `MP_DATABASE_URL`. O esquema e as migrations serão adicionados no MP-09. Não há fallback para o banco de outro serviço.

O runner `scripts/multiplayer/test-env.ts` exige URLs locais de teste, nome de banco `mp_test_<identificador>` e namespace correspondente. Ele substitui URLs herdadas por essas URLs verificadas e não repassa credenciais de serviços. Provas SQL exigirão também o provisionamento e o marcador de propriedade do rig MP-09.

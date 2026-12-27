# Multiplayer: atualizar Colyseus, Rapier, Wasmtime e o kernel (MP-63)

O que repetir quando uma dependência do Multiplayer muda. A regra é a da MP-53: o lançamento
(`packages/multiplayer-sim/releases/`) prende kernel, SDK do navegador, pacote local e locks
juntos; nada muda sozinho. Quem conduz é o responsável pela operação da plataforma
([incidentes](incidentes.md#quem-responde)). Lançamentos, compatibilidade N/N-1 e como cortar um
lançamento: [pacote local](pacote-local.md).

## Onde cada dependência está presa

| Dependência | Onde a versão está | Quem usa |
| --- | --- | --- |
| Colyseus (servidor, schema, transporte e Redis) | `packages/multiplayer/package.json` (versões exatas) e o registro da qualificação `packages/multiplayer/compatibility.lock.json` | Serviço de salas e borda |
| Colyseus SDK | `packages/multiplayer-client/package.json` e o mesmo `compatibility.lock.json` (`sdk`, `transport`) | Navegador (Estúdio, Kids) |
| Rapier (2D e 3D) | `packages/multiplayer-sim/native/Cargo.toml` (`=` exato) e `Cargo.lock` | Kernel (física) |
| Wasmtime | `packages/multiplayer-sim/python/requirements-parity.txt` (com hash) e o lançamento | Pacote local e paridade nativa |
| Kernel | `packages/multiplayer-sim/kernel/` (o `.wasm` com o hash no nome), `wasmHash` do `compatibility.lock.json` e `packages/multiplayer/src/infrastructure/simulation/committed-kernel.ts` | Servidor, navegador e pacote local |
| Bun | 1.3.11 no CI e no `compatibility.lock.json` | Tudo |

## O que repetir

Marque cada linha no recibo da atualização, com o run do CI.

| Mudou | Repetir |
| --- | --- |
| Colyseus (qualquer pacote) | A qualificação (`bun run --filter @sistemazero/multiplayer qualify`, grava o `compatibility.lock.json`), a suíte do serviço com banco e Redis reais (`bun --no-env-file scripts/multiplayer/test-foundation.ts`, a parte `ci-multiplayer`), os ensaios de navegador (`multiplayer-online-browser`, `multiplayer-dispositivos`, `multiplayer-online-modos`) e a medição de capacidade |
| Rapier | Kernel novo (abaixo): a física muda o hash; paridade 2D e 3D, replay e a certidão de capacidade |
| Wasmtime | `bun scripts/multiplayer/licencas-do-kernel.ts`, a paridade (`bun run --filter @sistemazero/multiplayer-sim test:parity`, 2D e 3D), a do pacote local e o pacote local nos três sistemas (job `multiplayer-pacote-local`) |
| Kernel (Rust, Rapier ou regra) | Todos os passos de "Kernel novo" |
| Bun | Todos os arquivos gerados que dependem da versão (conferências do `CLAUDE.md` da raiz) |

### Kernel novo

1. **Construção reproduzível:** o job `multiplayer-kernel` constrói duas vezes e reprova hash
   diferente; com mudança no Rust, ele guarda o candidato `multiplayer-kernel-candidato-<sha>`.
   Versione o `.wasm` em `packages/multiplayer-sim/kernel/`, o `wasmHash` e o
   `committed-kernel.ts`.
2. **Contratos, replay e paridade nativa e navegador:** a parte do CI que roda kernel, regras,
   cliente e paridade (`bun --no-env-file scripts/multiplayer/test-kernel-suites.ts`, no
   `ci-multiplayer`). Isoladas: `bun run --filter @sistemazero/multiplayer-sim test:contracts`
   (ligações geradas, formato das regras e os testes do Rust na imagem fixada) e
   `bun run --filter @sistemazero/multiplayer-sim test:parity` com `--dimension=2d` e
   `--dimension=3d` (o mesmo kernel em cinco hosts, Bun, Chromium, Firefox, WebKit e Python com Wasmtime, repetindo
   10 000 ticks gravados com o mesmo hash em cada tick).
3. **Paridade do pacote local:** `bun packages/multiplayer-python/scripts/paridade.ts` (a sala do
   "Baixar fonte" contra a do servidor).
4. **Sala online igual à local:** `packages/multiplayer/tests/integration/local-room-parity.test.ts`
   (roda na suíte do serviço).
5. **Lançamento novo** com o kernel anterior retido, como diz [pacote local](pacote-local.md#como-cortar-um-lançamento):
   `bun packages/multiplayer-python/scripts/gerar.ts` e
   `bun scripts/multiplayer/release-artifacts.ts --python <CPython 3.14.2> --gravar`.
6. **Arquivos gerados do Estúdio:** `bun run --cwd packages/studio check:pro-engine-copies`,
   `bun run --cwd packages/studio check:multiplayer-bootstrap`,
   `bun run --cwd packages/studio check:adapter-support` e
   `bun run --cwd packages/studio-runtime check:validation-profile`.
7. **Certidão de capacidade:** a carga (`bun scripts/multiplayer/test-load.ts`, só Linux, pelo
   workflow manual: `gh workflow run multiplayer-carga.yml --ref <branch>`) com o kernel novo. O
   teto de salas segue 70% do certificado gravado em `packages/multiplayer/src/application/operations/capacity-policy.ts`
   (`CERTIFIED_CAPACITY`; sem certificado, 21 salas). Certificado de outro kernel não vale.
8. **CI completo** (`gh workflow run ci.yml --ref <branch>`) antes de integrar.

## Implantar sem quebrar sala aberta

- **N e N-1 juntos:** a sala aberta só passa para um nó do mesmo kernel e dos mesmos formatos do
  diário; nó de outro kernel nunca a elege (`PROTOCOL_MISMATCH`, fecha com `recovery-expired` no
  prazo). Numa troca de kernel, as salas abertas no kernel antigo terminam no nó antigo ou fecham
  com motivo; as novas abrem no kernel novo.
- **Nunca volte a um binário que não lê o que já foi gravado** (manifesto, formato do diário,
  lançamento). O rollback seguro é da MP-62.
- **Ordem:** banco (migrations aditivas), serviço de salas, borda, apps e SDK. Variável nova entra
  primeiro em `.railway/variables.ts`.
- Depois de implantar: `readyz` nas réplicas, nenhum `room.recovery_failed` ou
  `node.drain_handoff_failed` novo, e uma sala de teste aberta e retomada (o roteiro da prova da
  MP-24: [`MP-24-PROVA-REAL-20261227.md`](../../qa/multiplayer/MP-24-PROVA-REAL-20261227.md)).

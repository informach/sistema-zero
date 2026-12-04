# Handoff — inventário Members V4 / Hub V3

Manifesto: `.tmp/removal-native-inventory-manifest.json`; SHA256 `a89ed0d781a9aa4d4fd0e1031fd96a1e6b9e1e6b7d29ee9492aad654e93a8194`.
Congelados: `.tmp/removal-native-inventory-frozen` (12 arquivos). Baseline HEAD observado: `a682edca0e846ea7ee980eddb44b0cc69b9bd501`.

## Entrega

- Core adiciona Members V4 e Hub V3. Members V2/V3 e Hub V2 continuam com inventário próprio, sem rewrite ou ampliação de categorias no replay.
- Members inventaria tabelas 0216–0218 e recibo mínimo 0221; 0219 permanece guarda intacta. Conteúdo/unidades/objetos e decisões privadas adultas ou não classificadas exigem resolução. Pisos/cabeças/bindings/metadata mínima de histórico/recibos externos são lápides. Criança é operacional, por namespace e sujeito, inclusive UUID igual.
- Hub inventaria 0031/0032: conteúdo adulto, reservas, decisões e outbox impedem finalização enquanto retidos. Bindings são mínimos. Contradição entre os dois bindings de thread exige resolução.
- Hub apaga somente interações nativas adultas: reactions/read_state/mutes_bans/general_moderation_seen sob trava de sujeito já existente. Criança e NULL legado permanecem separados.
- Plano/itens/cabeças históricos não são apagados pelo operador. Governança global da fonte fica fora do alvo. Nenhum arquivo de R2, worker, purga geral, schema, migration, conversa ou ambiente foi alterado.

## Provas

| Bateria | Resultado | Log em `.tmp/` |
|---|---|---|
| RED Members antes da implementação | 0/2, qualificação indevida e ausência de categoria infantil | `removal-native-inventory-members-red.log` |
| RED Hub antes da implementação | 0/2, ausência da política e dos efeitos tipados novos | `removal-native-inventory-hub-red.log` |
| SQL Members final | 5/32, zero falha | `removal-native-inventory-members-final.log` |
| SQL Hub final | 2/17, zero falha | `removal-native-inventory-hub-final.log` |
| SQL regressão Members | 14/85, zero falha | `removal-native-inventory-members-regression.log` |
| SQL regressão Hub | 4/20, zero falha | `removal-native-inventory-hub-regression.log` |
| Core final | 8/34, zero falha | `removal-native-inventory-core-final.log` |

Biome10 limpo; `git diff --check` exit0. Sem typecheck/build/suíte global/browser local. SQL serial em GUIDs descartáveis, encerrados. O primeiro seed da cabeça selada foi corrigido para usar `authorizeStudioTransaction` real exigido pela220; não se alterou guarda. As tentativas anteriores com Date raw/purpose faltante eram erros de fixture e não foram usadas como RED factual.

## Comandos e CI

Members: cwd `packages/members`, `ACCESS_RIGHTS_TEST_DATABASE_URL=<URL_DO_BANCO_DESCARTAVEL_LOCAL>`, `ACCESS_RIGHTS_TEST_REQUIRED=1`, `bun test tests/db/adult-removal-native-inventory.test.ts`; regressão `bun test tests/db/adult-removal-peer.test.ts`.

Hub: cwd `packages/hub`, `TEST_DATABASE_URL` local; o arquivo novo cria/remove seu próprio GUID; `bun test tests/db/adult-removal-native-inventory.test.ts`. A regressão antiga foi executada em banco GUID externo ao arquivo, criado/migrado/fechado/removido pelo wrapper, nunca no banco-base compartilhado.

Core: cwd `packages/core`, `bun test tests/adult-removal-destination.test.ts tests/adult-removal-peer.test.ts`.

Os dois workflows canônicos já usam `bun test tests/db` e as variáveis acima, portanto descobrem os novos arquivos sem edição de workflow.

## Limites e integração

Os propósitos SQL são fixtures internas declaradas; não substituem o probe Auth real. Não há aceite R2, remoto ou de corte. Schema0221 da coordenação é dependência de leitura; os arquivos existentes contêm WIP prévio da coordenação (V3/conversas) preservado, portanto integrar com esse conjunto, sem sobrepor HEAD antigo. Root fará revisão/ajustes/publicação; nenhum commit, push ou stage foi executado nesta unidade.

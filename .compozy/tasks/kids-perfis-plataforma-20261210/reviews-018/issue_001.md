---
status: pending
file: packages/api-gateway/src/infrastructure/config/env.ts
line: 124
severity: high
author: claude-code
provider_ref:
---

# Issue 001: Resolver a configuração padrão do Gateway fora do cwd

## Review Comment

A mudança publicada do lançamento de workspace para bun packages/api-gateway/src/index.ts conserva o cwd /app do Dockerfile. O default anterior GATEWAY_CONFIG_PATH='./gateway.config.ts' era resolvido pelo loader relativamente ao cwd; funcionava quando o workspace iniciava em /app/packages/api-gateway, mas passa a procurar /app/gateway.config.ts. O arquivo real está em /app/packages/api-gateway/gateway.config.ts. Sem override de ambiente, o novo processo falha antes de ficar saudável, bloqueando a publicação do Gateway e a integração Kids.

A frente principal coletou logs do deployment a0ae3d9e-2f4a-4815-80d3-1d36e8ab7da8, execução canônica48720507448@8f1dfa64f5: em 11/12/2026 06:17:23–28 UTC, Bun1.4.5 relata Cannot find module /app/gateway.config.ts a partir de load-gateway-config.ts. A presença de GATEWAY_CONFIG_PATH foi conferida como ausente pelo operador; o Gateway anterior4b66 permaneceu SUCCESS. O revisor não atribui indisponibilidade total ao serviço anterior nem confunde a falha de inicialização com a conciliação operacional, que efetivamente alterou apenas startCommand.

O revisor reproduziu o mecanismo em subprocessos com cwd na raiz do monorepo, sem arquivos .env nem credenciais reais: o caminho relativo anterior retorna exit1/Cannot find module; o default corrigido carrega a configuração real e 1048 rotas com exit0. Os testes sintéticos de entrega de SIGTERM conferiam o processo lançado e seu encerramento; não inicializavam os aplicativos reais e não cobriam essa dependência do cwd.

Resolva o default a partir da localização do módulo/pacote, preservando overrides relativos explicitamente escolhidos pelo operador e a precedência do JSON inline. A correção já publicada fba21ff898, integrada por eb1a1ed6a664a8305927136c0293db9033f7f898, faz isso com fileURLToPath(new URL('../../../gateway.config.ts', import.meta.url)). Os testes novos verificam subprocesso iniciado na raiz e preservação do override relativo. O revisor executou env.test.ts e config.test.ts: 91 passaram, zero falhas, 512 asserts. Não é necessário restaurar o wrapper de workspace nem relaxar guardas, rotas, credenciais ou migrações.

## Triage

- Decision: `ACCEPTED`
- Notes: Correção de fonte publicada e revalidada localmente. Manter pending até o novo Gateway no SHA corrigido iniciar e chegar a SUCCESS/saudável na implantação real. O boot real posterior e a qualificação canônica são gates separados do GREEN dirigido. Nenhuma fonte de produto alterada pelo revisor.

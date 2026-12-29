---
status: resolved
file: packages/community-kids/tests/learner-profile-browser.mjs
line: 133
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Harness visual não carregava as fontes Kids reais

## Review Comment

O CSS compartilhado depende das variáveis Baloo2/Nunito fornecidas por next/font no layout. A fixture standalone não tinha essas variáveis nem os arquivos de fonte: podia passar dimensões com tipografia de fallback. A rota pública de fontes não resolvia isso. O mesmo problema existia no harness parental usado nesta etapa.

## Triage

- Decision: `FIXED`
- Notes: Helper comum baixa as fontes reais, fixa assets locais por hash e declara as variáveis do layout. Os dois harnesses servem essas fontes e exigem carregamento/família computada antes das capturas. Fontes e hashes são artefato de evidência. Verificação HTTP leve obteve13assets/3093572bytes; Biome e sintaxe passaram. Leitura independente confirmou a correção; load ocorre antes de mkdtemp para não deixar diretório ao falhar a rede. Navegador/capturas só no GitHub, ainda sem qualificação deste SHA. Não há dispensa da inspeção visual posterior.

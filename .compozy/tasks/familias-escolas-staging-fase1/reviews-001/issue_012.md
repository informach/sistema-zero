---
status: resolved
file: .railway/railway.ts
line: 84
severity: high
author: codex
provider_ref:
---

# Issue 012: Institutions publica por fora do CI e das barreiras de implantação

## Triage

- Decision: `VALID`
- Notes: causa comprovada durante a validação final; correção limitada à raiz e às integrações necessárias.

O toggle real `serviceInstanceAutoDeployStatus.enabled` estava `true` no serviço Institutions de staging. O deployment `76205062-fa17-4716-9430-9877999f6c68` publicou o commit 611cd7b3c antes da aprovação global e da troca coordenada de Gateway/Auth. Os valores de `source.checkSuites` e a saúde HTTP não comprovam que esse toggle esteja desligado. O serviço foi criado nos lotes antigos; o problema é operacional e está no escopo da revisão de implantação.

## Correção

- Uma única mutação oficial, restrita ao projeto/ambiente/serviço de staging, desligou o toggle. ACK `{enabled:false}` e leitura posterior `false`; nenhuma publicação foi solicitada e produção não foi alterada.
- O workflow consulta os toggles reais antes de configurar e novamente antes de disparar a onda. O helper é exclusivamente de leitura; exige todos os IDs, prazo global de 60 s e `enabled===false`. Falha, resultado desconhecido ou valor ativo impedem prosseguir. Não desliga nada automaticamente durante o CI.
- Ao desligar o toggle, o Railway removeu `branch` e `checkSuites` da fonte de Institutions. A infraestrutura preserva a forma literal qualificada com `type:'github'` e `repo`, sem restaurar campos pelo helper. As outras fontes e a produção permanecem intactas.

## Provas

- Guarda: 15 testes/0 falhas/80 verificações; workflow:22/0/144, incluindo execução de shell e ordem; configuração/source:36/0/232.
- A nova guarda real, executada somente em leitura, conferiu **21 serviços** de staging com autodeploy desligado.
- Plano real de infraestrutura: CLI5.62.1/SDK3.11.0, ambiente staging, **zero alterações**; árvore `.railway` `cbc97f4ea41936975f58a5e08ecc33e4d78b9846`. Nenhum apply.
- Evidências operacionais em `D:/sistema-zero-review-fase1-20261129-evidencias/native-toggle-*.json` e `plan-native-off.json`; logs focados no diretório de testes da revisão.

Resolvido quanto ao toggle, ao código e às provas focadas. Aprovação do novo CI e implantação coordenada continuam gates separados.

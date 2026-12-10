---
status: pending
file: .github/workflows/ci.yml
line: 1402
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Distribuir a suíte Firefox dentro do orçamento do CI

## Review Comment

O job studio-e2e-firefox executa77casos com um worker no mesmo orçamento de20minutos que inclui checkout, instalação do browser e preparação do kernel. No CI11, o log começa às21:32:35, inicia os testes às21:35:09 e é cancelado às21:52:46;76casos registram sucesso antes do cancelamento. Não há testeFAIL nesse log. A falta de margem de execução impede concluir o gate obrigatório; não demonstra defeito do Firefox ou do produto.

Distribua os mesmos casos em dois shards mantendo o setup, limite20minutos por shard, filtro --grep-invert @webgl, retries, timeouts dos testes e asserções existentes. Preserve o nome obrigatório studio-e2e-firefox em um agregador separado, que dependa da matriz inteira e aceite exclusivamente result=success; failure, cancelled, skipped e resultado vazio devem bloquear. O deploy precisa continuar dependendo da matriz e do agregador, sem continue-on-error ou condição que converta falha em aprovação. Artefatos devem ter nomes distintos por shard.

Prova mínima: contratos do workflow e agregador, equivalência das listagens dos casos, e sucesso remoto dos dois shards mais agregador sem ampliar orçamento ou remover casos. A prova independente --list já confirmou77originais,39+38nos shards, interseção0, faltantes0 e extras0. Isso comprova cobertura de seleção, mas ainda não comprova duração remota ou estabilidade do último teste com WebDriver.

## Triage

- Decision: `ACCEPTED`
- Notes: Delta local revisto: matriz39+38 com20minutos por shard, nomes/artefatos exclusivos, agregador5minutos com nome obrigatório e deploy dependente de ambos. Teste de workflow independente23pass/0fail/166asserts, incluindo execução do shell real para success/failure/cancelled/skipped/vazio. Mantido pendente até qualificação remota posterior dos dois shards e agregador. A verificação trata de capacidade do CI, sem presumir regressão no produto.

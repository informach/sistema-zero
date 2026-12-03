---
status: resolved
file: scripts/proposta/baseline-visual/kids.tsx
severity: high
author: codex
provider_ref: spec_identidade_instituicoes
---

# Issue 001: Referência da main importava componente exclusivo da staging

## Review Comment

A fixture importava ChildLimits, ausente na main congelada6e5a593a. Isso misturava as bases e impedia a compilação das capturas. O revisor confirmou a ausência por git show; o workflow46383261555 reproduziu Could not resolve child-limits.

## Resolution

Usa ChildCard/AddChildCard reais daquela main, sem copiar implementação da staging. inspectBaseline agora verifica cada import relativo das duas fixtures contra os blobs do SHA congelado antes do navegador. A prova negativa recusa ChildLimits e a positiva aceita ChildCard. Regressão local14pass/0fail/68asserções, sem build local. Nova execução de navegador permanece pendente; não declarar capturas aprovadas pelo teste de integridade.

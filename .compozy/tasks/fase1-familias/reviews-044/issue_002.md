---
status: resolved
file: packages/community-kids/src/app/pais/familia/nova/family-profile-creation-client.tsx
severity: medium
author: codex
provider_ref: 0b69c2687-ui-review
---

# Polling precisa sobreviver a uma consulta indisponível

setTimeout é único; no catch só error muda, fora das dependências do efeito. Uma503 interrompe acompanhamento para sempre. Reagendar serialmente com abort/retomada manual e provar503 seguida de admissão.

Revisão independente somente leitura; root executa todos os ajustes. P1-02 aberta.

Corrigido pela root: acompanhamento serial cancelável com backoff2–30s após
erro, validação de contrato/perfil, descarte de resposta tardia e parada em
needs_action/admitted/cancelled. Botão de consulta manual reinicia o efeito
e aborta o anterior. Não repete POST nem cria nonce. RED reproduziu leitura
única após503; GREEN5/16 com paginação das fontes, revisão independente final
limpa. Não fecha044001/003/004 nem comprova browser/implantação reais.


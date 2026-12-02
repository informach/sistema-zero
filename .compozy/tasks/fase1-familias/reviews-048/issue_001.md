---
status: resolved
file: packages/community-kids/src/app/pais/_components/canonical-profile-details.ts
line: 48
severity: medium
author: codex
provider_ref: a7-positive-legacy-proof
---

# Erro404 não comprova perfil legado

O Auth também responde404 para quem não é principal; rota ausente pode devolver
o mesmo status. O BFF normalizava todos e o cliente oferecia PATCH legado para
perfil canônico, que o backend corretamente recusa. Não era bypass, mas o editor
oferecia uma gravação impossível.

Corrigido pela coordenação:200 estrito `{kind:'legacy_profile',profileId}` só
para perfil próprio ativo, custódia nula e sem qualquer histórico de guarda,
sob sessão parental atual. BFF e cliente conferem alvo.404 conhecido permanece
recusa, desconhecido vira503; nenhum erro abre editor antigo. PATCH conserva
suas próprias cercas. SQL parental13/79, BFF9/69 e revisão final limpa.

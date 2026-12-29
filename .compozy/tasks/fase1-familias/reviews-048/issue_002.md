---
status: resolved
file: packages/community-kids/src/app/pais/_components/child-limits.tsx
line: 27
severity: medium
author: codex
provider_ref: a7-consents-independent-read
---

# Leitura de limites não pode bloquear as autorizações

Enquanto o GET Members estava pendente, o retorno inicial de carregamento não
montava ChildConsents. O responsável não conseguia consultar/retirar uma decisão
Auth independente.

Corrigido: controles e autorizações são irmãos estáveis, com chave do perfil.
GET pendente/falha não impede a finalidade; resposta tardia não remonta o cartão
nem perde leitura/tentativa. Teste de interface cobre a chegada dos limites após
abrir a decisão; suíte conjunta20/80 passou e duas revisões finais estão limpas.
Prova nova de navegador permanece em qualificação remota.

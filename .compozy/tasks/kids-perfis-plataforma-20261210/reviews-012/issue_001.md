---
status: resolved
file: packages/studio/playground/initialQuery.ts
line: 1
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Retirar schemas da carga inicial para validar a faixa de demonstração

## Review Comment

O import de AgeBandSchema para interpretar somente o parâmetro de demonstração ?faixa inclui a entrada runtime de age-bands, identity e Zod na lista leve do playground. O perfil remoto canônico anterior em c31ccac6be registra445640bytes crus e137335gzip, acima dos limites existentes380000/120000. O chunk de entrada contém128módulos, incluindo22módulos Zod4.3.6 e os módulos Core de identidade/idade. Isso quebra o orçamento da entrada antes de abrir o editor e transmite schemas desnecessários nesse caminho.

Usar uma verificação pura das sete chaves canônicas já disponíveis no catálogo STUDIO_ESSENTIAL_PACKAGES, que LandingApp já importa, preservando AgeBand apenas como tipo. Exigir chave própria para recusar constructor/__proto__ e conservar null para ausência ou valor desconhecido. O escopo é o seletor de demonstração do playground, não a validação documental ou a autorização de idade no backend. Não aumentar tetos nem modificar contratos/Auth/editores para fazer o orçamento passar.

Confirmar a redução pelo mesmo perfil remoto depois da mudança e repetir o gate de orçamento real. A equivalência do critério e o diff de imports sustentam a correção proposta, mas não provam sozinhos o tamanho resultante ou o atendimento aos limites.

## Triage

- Decision: `VALID`
- Notes: Defeito anterior confirmado pelo artefato remoto e pela leitura dos imports. Delta remove runtimeAgeBandSchema e usa Object.hasOwn no catálogo congelado existente. Revisor e explorador não encontraram mudança de comportamento. Prova independente1018entradas/0divergências/7chaves; hash156afd78072bd5966d00aa0c24a7746c5696ce002b96d7e9c0ba0655f0f4aa25. Perfil remoto posterior48639330008@a95587cc7392e082bcf9c8958a97e6ca5a1bf8c7 conferido localmente em .cache/kids-studio-bundle-after/bundle-profile.json:372498raw/117247gzip/2arquivos, redução73142raw/20088gzip, zeroZod/zeroCoreidade-identidade na carga inicial. Mesmos limites de inicial/rota/editor/três modos passaram na validação independente do artefato. A equivalência foi repetida e conservou o hash. Probes em TEMP/sz-kids-studio-initial-query-equivalence.ts e TEMP/sz-kids-studio-bundle-artifacts-check.ts. Biome1arquivo passou. Nenhum build/typecheck local ou edição de fonte pelo revisor; sem alegação de latência/p95 ou CI global.

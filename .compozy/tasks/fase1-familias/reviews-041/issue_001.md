---
status: resolved
file: packages/core/src/commerce/family-order.ts
severity: high
author: codex
provider_ref: p105-320cfa2dc-fff917c90
---

# Vigência deve corresponder ao componente comprado

Componente anual aceitava endsAtNULL ou mensal, e o comando não correlacionava componentId ao componente recebido. Isso alterava o direito comprado. A coordenadora corrigiu a correlação e os períodos determinísticos com componentPeriod, preservando o período confirmado do ciclo recorrente e impedindo fimNULL. Oficina segue aguardando sua dependência, sem grant geral.

RED Core6pass/5fail; GREEN Core comercial/tempo39/173 e SQL de comércio6/27. Novo caso SQL recusa anualNULL/mensal sem fonte ou grant, aceita depois o anual correto. Revisão independente confirmou aquisição nova/agendada/renovada e ausência de novo bloqueio no recorte. Recibo do comando completo continua na issue003.

Fonte de aceite: proposta comercialv7, técnicav1.5 e recorte P1-05. Revisão inicial somente leitura; provas executadas pela coordenadora apenas onde explicitadas. Não é aceite de toda P1-05.


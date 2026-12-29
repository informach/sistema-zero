# Prévia coletiva de qualificação do legado — contrato proposto

Estado: desenho para decisão da coordenação. Não implementado, sem nova DDL e sem migração de clientes. A unidade atual só migra matrículas com destino, recurso, capacidade e período inequívocos; os demais casos retornam `needs_review`.

## Fatos que a prévia precisa conservar

No V1, `GetProfileAllowanceService` calcula o maior `snapshot.fulfillment.maxProfiles` entre matrículas ativas, soma `extraProfiles` e usa `DEFAULT_KIDS_MAX_PROFILES` quando cabível. Esse é um teto global de criação de perfis, não a quantidade de crianças autorizadas por recurso de cada matrícula. O acesso aos cursos/ferramentas das crianças já existentes é outra verificação.

Por isso, base de dois perfis com um extra e três crianças existentes não pode virar uma licença de Jornada que exclua a terceira. Também não se pode transformar o default atual de configuração em capacidade comprada histórica, nem copiar um preço, fim de assinatura ou jogo completo por ausência de classificação. A fonte V1 só com `expiresAt=NULL` pode representar assinatura ainda sem período comprovado: não prova acesso vitalício.

`family_members` não prova o destino de compras pessoais de um adulto. O produtor atual `checkout_scope` separa `legacyAccountIds`, originado somente de `family_accounts.legacy_owner_user_id`, dos perfis admitidos; não enumera todos os adultos como pagadores daquela família. A ponte D3, a matrícula original e a qualificação explícita continuam necessárias. Trocar guardião ou remover A não transfere o pagamento para B.

## Contrato mínimo da prévia

Operação somente de leitura da equipe, com sessão regular e ação `read` atestadas até a resposta. Entrada proposta: família explícita e cursor opaco de uma varredura completa; nenhuma capacidade, data ou recurso enviado pelo operador vale como fato.

```ts
type LegacyFamilyQualificationPreview = {
  familyId: string
  familyVersion: number
  inspectedAt: string
  complete: boolean
  nextCursor: string | null
  factsSha256: string
  entitlementVersions: readonly { entitlementId: string; version: number }[]
  profiles: readonly {
    profileId: string
    bridge: 'resolved' | 'needs_review'
    resources: readonly {
      resource: ResourceRef
      intervals: readonly { startsAt: string; endsAt: string | null }[]
      entitlementIds: readonly string[]
    }[]
  }[]
  counts: {
    profiles: number
    entitlements: number
    qualifiedSingle: number
    requiresCollective: number
    unresolved: number
  }
  causes: readonly { code: LegacyQualificationCause; entitlements: number; profiles: number }[]
  choices: readonly {
    kind: 'single_entitlement' | 'collective_family' | 'profile_coverage'
    state: 'qualified' | 'needs_review'
    entitlementIds: readonly string[]
    profileIds: readonly string[]
    reason: string
  }[]
}
```

O hash cobre apenas fatos e política de qualificação versionados; exclui relógio de autorização, sessão, token e atestado. O resultado é administrativo restrito: não inclui nome, e-mail, notas, justificativas ou dados bancários. `complete=false`, truncamento, fonte ilegível ou identidade pendente impedem aceite coletivo; não significam zero direitos.

Causas mínimas: `historical_owner_unresolved`, `family_bridge_unresolved`, `family_capacity_requires_qualification`, `allocation_exceeds_purchased_capacity`, `extra_requires_parent_pool`, `legacy_default_not_frozen`, `institution_origin`, `subscription_period_unknown`, `unbounded_period_unknown`, `snapshot_mismatch`, `fulfillment_mismatch`, `invalid_period` e `resource_requires_qualification`. As contagens são por família e por identificadores distintos; a mesma matrícula pode ter mais de uma causa, sem duplicar o total de matrículas.

Prévia e aplicação precisam conservar cada intervalo individual e suas lacunas. `max(endsAt)` não prova cobertura contínua. O vetor inclui todas as matrículas que contribuíram para cobertura ou capacidade, inclusive extras e sua base. Uma alteração em qualquer versão, na família ou nos perfis invalida o aceite da prévia para nova escrita; não reescreve recibos anteriores.

## Duas opções a decidir antes de nova DDL

1. **Qualificação coletiva por família.** Persistir o vetor imutável de matrículas/versões e o motivo de cada parcela; separar o pool de criação de perfis da cobertura por recurso. A fonte coletiva não pode permanecer positiva depois de uma matrícula relevante ser revogada ou alterada sem reprojeção. Escrita e leitura precisam cruzar o vetor inteiro de maneira atômica. É a alternativa mais próxima do cálculo agregado V1, mas exige tratar a capacidade e a cobertura como fatos diferentes.
2. **Cobertura por perfil/matrícula.** Persistir vínculo explícito um para muitos entre matrícula original e fontes/grants por criança, preservando recurso e períodos individuais; modelar o pool de criação separadamente. A coluna `legacyEntitlementVersion` da unidade atual só suporta a projeção inequívoca um para um, com `source.id=entitlement.id`; esta opção exige contrato e migração aditivos próprios, sem editar a0207 ou esconder a relação em IDs irrecuperáveis.

Nenhuma opção autoriza o operador a preencher manualmente um número ou período para fazer a comparação passar. Caso sem prova permanece identificado, com decisão explícita sobre quais fatos adicionais serão obtidos. O gate de corte exige equivalência por criança/recurso/ação/período nas coortes reais, não apenas contagem de fontes criadas.

## Arquivos previstos para a próxima unidade

- Contrato de prévia e qualificador puro em `packages/members/src/domain/access-rights/`.
- Reader RR restrito, cursores e contagens em `packages/members/src/infrastructure/persistence/drizzle/`.
- Caso de uso/rota da equipe em `AccessOperationsService` e `access-rights-admin.routes.ts`; produtor D3 permanece no Auth.
- Contrato de persistência do vetor ou vínculo um para muitos, após decisão, com geração oficial de migração nova.
- Provas SQL de base+extra/terceiro perfil, default antigo, intervalos com lacuna, remoção de A com B válido, B com duas famílias, renovação/revogação durante espera, replay e fonte desconhecida. Prova integrada Auth/Members antes do corte nativo.

A coordenação decide o desenho após comparar as regras V1 e a proposta. Esta prévia não aciona lote, backfill, concessão manual, cobrança ou chamada ao provedor.

---
status: resolved
file: packages/members/src/domain/profile-merge/members-merge-plan.ts
line: 255
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Declarar os quadros manuais Pensa no inventário da junção

## Review Comment

A integração acrescentou pensa_boards, com dono learner_profile por subject_id e subject_generation, e pensa_board_versions dependente por board_id. A cobertura de exclusão já reconhece pensa_boards como dados da criança, mas nenhuma lista MEMBERS_MERGE_* declara a nova tabela. DrizzleProfileMergeRepository só monta a prévia, contagens e aplicação a partir dessas listas. Assim, uma criança com quadros manuais recebe prévia/recibo que omitem esse acervo; os quadros ficam na origem sem que essa retenção seja informada. O teste de cobertura existente reproduz a lacuna: 120 passam e um falha, com missing=['pensa_boards']. Não foi demonstrada exclusão física automática neste fluxo.

Declare uma política explícita sem improvisar transferência de identidade. Se os quadros seguirem a retenção atual do Pensa na origem, inclua pensa_boards em MEMBERS_MERGE_KEPT_TABLES com owner='subject' e count='pensa', e pensa_board_versions em MEMBERS_MERGE_FOLLOWING_TABLES com parent='pensa_boards'. Preserve os documentos, revisões e geração originais. Se a decisão for transferir ou copiar quadros, isso exige adaptar também geração, histórico e reversão, pois trocar apenas subject_id não torna o quadro legível no destino.

Prova mínima: o teste de cobertura deve passar e uma fixture SQL de junção com quadro e duas revisões deve mostrar a retenção na prévia/recibo, mantendo o dono e o histórico após aplicar e reverter. O estudo próprio da equipe e as regras de licença não precisam de alteração.

## Triage

- Decision: `ACCEPTED`
- Notes: Corrigido e revalidado. pensa_boards consta em KEPT com owner='subject' e count='pensa'. A sugestão inicial de acrescentar as versões a FOLLOWING foi dispensada: essa lista não executa transferências, as versões já seguem o quadro pelo FK e a cobertura de exclusão vigente classifica tabelas com pessoa, sem exigir uma nova regra para cada dependente. O comentário do plano explicita a preservação por FK. O teste PostgreSQL real cria um quadro com duas revisões, exige kept.pensa=1 na prévia e no recibo e compara snapshots completos antes/depois de aplicar e reverter. Reexecução independente:1pass/0fail/5asserts; plano e cobertura:123pass/0fail/474asserts.

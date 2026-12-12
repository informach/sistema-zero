---
status: resolved
file: packages/hub/src/application/community-admin/community-admin.service.ts
line: 97
severity: high
author: claude-code
provider_ref:
---

# Issue 001: Fixar a identidade social também dos espaços Kids sem alias

## Review Comment

A imutabilidade inicialmente adicionada pelo lote só protege espaços com licenseSpaceId. Espaços Kids de origem e personalizados sem alias podem mudar kidsCohort ou audience pelo CRUD, preservando os canais e conteúdos no mesmo ID. A reprodução no serviço real aceitou a troca de minor para adult num espaço Kids sem alias. O gate passa então a interpretar o mesmo histórico como pertencente a outro grupo.

Tratar a identidade social efetiva de todos os espaços Kids existentes como imutável, inclusive o padrão legado null=minor e a faixa exata dos novos murais. Não converter histórico por uma edição administrativa comum. Preservar alterações nominais e configurações válidas que não mudam a população autorizada.

## Triage

- Decision: `VALID`
- Notes: Corrigido no serviço de atualização para todo espaço Kids existente, inclusive sem alias e com coorte legada null=minor; público também não muda depois da criação. A faixa exata é privada e não é aceita pelo DTO de escrita. Revalidação HTTP fresca com o serviço real: PATCH de coorte retorna 400, PATCH de público retorna 400; envio bruto de kidsBand é ignorado e o registro continua inventor/minor/kids. Script externo de reprodução: $env:TEMP/sz-l7-revalidate-issues001-002.ts, exit 0. Fonte não foi alterada pelo revisor.

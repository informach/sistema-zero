# Revisão arquitetural: autoridade administrativa em MP-13

Escopo: serviço de gestão de matrícula, porta transacional, composição Members, adaptador Drizzle, leitor versionado de evidência e seus consumidores de teste. Esta é uma revisão do lote, não uma auditoria completa do monorepo.

## Achado corrigido

`ManageEntitlementService` aceitava repositório e relógio globais e uma unidade transacional opcional. A composição de produção já passava o adaptador SQL, mas um novo chamador poderia omiti-lo e persistir sem a auditoria. A proteção SQL cobria fontes financeiras registradas; não tornava esse desenho seguro para todas as matrículas.

O construtor agora exige somente `EntitlementAdminUnitOfWork`. Toda operação usa repositório e horário entregues pelo escopo. A invalidação de cache continua depois do commit. A composição produtiva usa `DrizzleEntitlementAdminUnitOfWork`, que exige ator, bloqueia o proprietário, verifica a definição imutável e grava mudança e evidência na mesma transação.

Fixtures de aplicação usam um adaptador explicitamente localizado em `tests/fakes`. Ele não comprova autenticação, auditoria ou rollback SQL. Os testes do adaptador real continuam cobrindo essas propriedades. Não foi introduzido identificador de ator padrão nem fallback em produção.

## Separação de responsabilidades

- O leitor de domínio valida a evidência privada e seu vínculo com o snapshot real. A codificação do hash é compartilhada com o produtor; V1 e V2 continuam distintas e compatíveis.
- O serviço aplica a intenção ao agregado. O adaptador controla locks, persistência e atomicidade. O domínio depende da porta, sem importar Drizzle.
- A cobertura financeira depende de fatos confirmados de pagamentos. O registro administrativo não altera a versão financeira nem fabrica uma assinatura.
- A projeção de hospedagem tem operação local para participar da transação do recibo. Isso ainda não substitui a normalização completa da autoridade.

## Trabalho ainda necessário

MP-13 permanece aberto. É necessário interpretar as ações administrativas na linha do tempo, preservar lacunas, compor benefícios e fontes independentes e exigir evidência financeira fresca. O evento novo do Funil continua recusado com 503 até essa ligação estar concluída. A seleção atual de intervalos por versão máxima também precisa da cabeça explícita para fontes sem intervalos.

Nenhum export foi removido como supostamente morto por estar apenas em testes durante a implementação. Não houve alteração de dependências entre pacotes, implantação ou dado de produção.

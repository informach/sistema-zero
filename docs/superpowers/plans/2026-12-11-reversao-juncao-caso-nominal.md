# Reversão nominal de junções — plano de implementação

> Execução nesta sessão pela skill executing-plans, com verificação em cada etapa.

**Objetivo:** substituir a reversão por staffId por caso de disputa/recuperação
confirmado pela sessão própria atual da equipe, preservando a compensação técnica.

**Arquitetura:** contratos Core estritos; repositório Auth focado na conferência e
confirmação sob a transação compartilhada da governança; serviço de junções apenas
orquestra e acorda seu worker. Gateway/BFF/Admin preservam a identidade original.

**Stack:** Bun1.3.11, TypeScript, Zod, Elysia, Drizzle/PostgreSQL, Next/React.

**Desenho:** [Caso nominal](../../plans/2026-12-11-reversao-juncao-caso-nominal-design.md).

## Restrições

- Preparação privada; produção somente leitura. Não publicar F08/F17 parciais.
- SQL/builds/tipos/navegadores somente remotos; focais leves sem env locais.
- Sem casts, supressões, chamadas remotas sob lock ou identidade humana inventada.
- Gerar migração oficial e preservar a ordem pública/privada existente.
- Revalidar estado atual e clock físico/civil antes de SQL e depois do commit.

## Etapas

- [ ] Mapear/reutilizar sessão nominal e step-up, ordem das travas e disparo do worker.
- [ ] Adicionar RED HTTP/SQL: cabeçalho superadmin e staffId inexistente não autorizam.
- [ ] Criar contratos em core/profile-merge/staff-revert.ts e testes de correlação,
  validade, campos privados/inesperados e finalidade.
- [ ] Acrescentar tabela de casos ao schema Auth, FK com remoção do run, índices
  por operador/requestId e run; gerar migration0071 se ainda for o próximo número.
- [ ] Implementar profile-merge-staff.repository.ts: preparo repetível, snapshot
  conferido, sessão/papel atuais, impedimento pessoal e confirmação atômica.
- [ ] Substituir requestRevert(staffId,runId) no serviço/repositório pela operação
  nominal; retirar o caminho inseguro e conservar o kick/lease automático.
- [ ] Atualizar rotas Auth e testes reais; incluir preparo e confirmação com
  contratos declarados, corpo limitado e cache privado.
- [ ] Expor rotas JWT explícitas no Gateway com limites e sem gestão no Kids.
- [ ] Implementar BFF e tela Admin com step-up, conferência visível, comando
  idempotente e consulta após resposta perdida; usar componentes existentes.
- [ ] Qualificar PostgreSQL: revogação/papel, contexto pessoal, nonce/par errado,
  expiração, alteração concorrente, replay, lock e commit fora da janela.
- [ ] Qualificar interface nativa320–1280 e todas as baterias oficiais no SHA
  integrado. Registrar a migração, rollback aditivo, evidências e limites.
- [ ] Integrar ao fechamento F17 e ao rollout conjunto, sem perder o restante da
  revisão, a transição histórica F08 ou a qualificação geral de staging.

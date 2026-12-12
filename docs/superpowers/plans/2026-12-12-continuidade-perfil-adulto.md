# Continuidade do perfil adulto — plano de implementação

> Executar por etapas com `executing-plans`, verificando cada entrega antes de avançar.

**Objetivo:** estudar na Família com uma sessão regular própria sobre o mesmo perfil
confirmado, preservando identidade, histórico e autoria.

**Arquitetura:** autoridade Auth específica para a titularidade atual do perfil,
separada da licença comercial. Ator de entrega explícito e seleção no BFF; namespace
de armazenamento continua determinado pela identidade física original.

**Stack:** TypeScript, Zod, Elysia, Drizzle/PostgreSQL, Next.js, Bun e CI oficial.

**Especificação:** `docs/plans/2026-12-12-continuidade-perfil-adulto-design.md`.

## Restrições globais

- Autonomia aos 18; dependência financeira até os 24 completos; saída Kids aos 25.
- Nenhuma cópia de perfil, histórico ou autoria; nenhum JWT Kids para independentes.
- Sem RPC em transações/travas e sem renovação da janela original civil/monotônica.
- Identidade não concede licença; pertença financeira não comprova guarda infantil.
- Produção somente leitura. SQL, tipos, builds e navegador pesados somente no CI.

## 1. Autoridade de titularidade

Arquivos: Core `learning-identity/owned-profile.ts` e respectivo teste;
Auth `domain/ports/owned-learning-profile.port.ts`,
`infrastructure/persistence/drizzle/owned-learning-profile.repository.ts`,
`interfaces/http/routes/owned-learning-profile.routes.ts`, `composition-root.ts`,
`interfaces/http/server.ts`, `tests/db/family-continuity.test.ts`.

Interface: pedido privado `own_learning_profile` com conta, SID e perfil; resposta
negada ou resolvida com sessão própria, identidade original, versão da titularidade,
versão etária, nascimento técnico do perfil e janela comum de até dois segundos.

- [ ] Testar contrato: divergência de conta/perfil/SID, identidade histórica,
      janelas incompatíveis e resposta fora do pedido.
- [ ] Testar SQL: antes/depois da confirmação, titular e estranho, sessão regular
      e Kids, revogação, suspensão e correção para menor de idade.
- [ ] Implementar a projeção sobre fontes existentes, sem migração.
- [ ] Qualificar Core/Auth e PG16/18; conferir origem HTTP privada.

## 2. Ator e armazenamento

Arquivos: Core `learning-identity/delivery-actor.ts`, `current-actor.ts`, `index.ts`;
Members `resolve-learning-delivery-actor.service.ts`,
`resolve-learning-course-delivery-actor.service.ts`, `learning-own-identity.service.ts`,
gateway e composição da autoridade; consumidores de armazenamento afetados.

- [ ] Introduzir variante explícita própria; sessão regular comum conserva semântica.
- [ ] Separar o sujeito físico da forma de autenticação em leitores e efeitos.
- [ ] Provar troca de titularidade, perfil/conta trocados, expiração e isolamento
      dos namespaces adulto e perfil sem regravar origem.
- [ ] Executar tipos completos para alcançar todos os consumidores da união.

## 3. Licença e navegação

Arquivos: Members `learning-course-authorization.ts`, `learner-courses.service.ts`,
projeção de direitos de acesso e composição comercial; MemberShell
`learning-delivery-actor.ts`, `learning-delivery-session.ts`; Família
`continuity-study-access.tsx` e fronteira de sessão/seleção do BFF.

- [ ] Conferir a fonte efetiva da licença dos dois adultos da Base, sem alocação
      infantil e sem matrícula virtual; testar término e retirada do membro.
- [ ] Conectar curso, progresso, criações, ferramentas, histórico e certificados
      ao mesmo sujeito selecionado, mantendo curso/licença/permissão separados.
- [ ] Provar seleção explícita, mudança de conta entre abas e acesso após os 25.
- [ ] Qualificar SQL e navegador no mesmo SHA.

## 4. Integração e staging

- [ ] Atualizar a matriz da revisão geral com evidências e limitações reais.
- [ ] Integrar a base pública atual preservando migrações publicadas byte a byte.
- [ ] Passar os quatro gates exatos e publicar pelo CI oficial em staging.
- [ ] Conferir versões, migrações, fluxos, desempenho e infraestrutura efetivos.

Este plano é parte da revisão aberta e não substitui os demais achados da proposta.

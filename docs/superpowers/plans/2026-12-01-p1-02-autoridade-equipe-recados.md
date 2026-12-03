# Autoridade atual da equipe para recados — P1-02

> **For agentic workers:** usar executing-plans, com revisão de cada unidade.
> Este plano detalha o corte de conversas já aprovado; não abre nova etapa.

**Goal:** conferir a sessão própria e o papel atual da equipe antes de ler ou
responder a uma conversa, sem tomar a identidade da criança.

**Architecture:** o Auth atesta conta, SID, papel atual e finalidade em uma
janela de até dois segundos. O Members confere separadamente o destino e o
vínculo de atendimento da conversa. A prova global de equipe não concede
acesso indiscriminado às instituições nem substitui a autorização do recurso.

**Tech Stack:** Bun 1.3.11, TypeScript, Zod, Drizzle/PostgreSQL, Elysia.

**Spec:** ADR007, ADR008, plano integral da fase 1 e
`2026-12-01-p1-02-conversas-por-sujeito.md`, unidade 2.

## Decisão e limites

Usar somente o papel confiável no JWT deixaria a operação dependente de uma
permissão possivelmente antiga. Usar a sessão da criança confundiria autoria e
autoridade. A consulta privada ao Auth mantém a sessão real da equipe e confere
o papel persistido atual, seguindo o protocolo interno já usado para guarda e
estudo. Não alterar o fluxo público existente antes de converter seus leitores,
escritores, classificação e remoção conjuntamente.

- Sem migration, alterações em produção, nova fila ou flag privileged.
- Recusar sessão Kids, desktop e impersonação, mesmo que a conta tenha papel de
  equipe. Conferir conta ativa, intenção de remoção, senha definida, SID vigente,
  titular exato da sessão e papel TEAM_ROLES atual.
- Finalidades explícitas: read, reply e manage, vinculadas ao pedido. A decisão
  inclui a versão real da conta, sem fabricar uma versão de guarda ou StudySID.
- A janela começa antes da consulta e termina antes de devolver a decisão.
  Timeout real e relógio regressivo/vencido são indisponibilidade, nunca permissão.
- Endpoint apenas S2S com token configurado; recusar Bearer e x-auth-*; no-store.
- Testes locais focados e SQL isolado, sequenciais. Tipos/globais/browser no GitHub.

## 1. Produtor Auth e contrato compartilhado

Criar `packages/core/src/staff/conversation-authority.ts`, exportado pelo índice
existente; `packages/auth/src/domain/ports/staff-conversation-authority.port.ts`;
`packages/auth/src/domain/staff/staff-authority.errors.ts`;
`packages/auth/src/application/internal/read-staff-conversation-authority.service.ts`;
`packages/auth/src/infrastructure/persistence/drizzle/staff-conversation-authority.repository.ts`;
`packages/auth/src/interfaces/http/routes/staff-conversation-authority.routes.ts`.
Registrar no servidor e composition-root; acrescentar o código de erro 503.

- [x] Provar contrato estrito, UUID canônico, janela e papel válidos no Core.
- [x] Consultar usuário e família de sessão no mesmo snapshot SQL; derivar papel
  e versão do banco, limitando a validade à expiração real da sessão.
- [x] Provar em `packages/auth/tests/db/family-identity.test.ts` aceitação da
  equipe, recusa de cliente/rebaixamento/status/remoção/revogação/SID alheio e
  Kids/desktop/impersonação; negar pedido inválido e prazo vencido.
- [x] Provar endpoint privado com o repositório real; sem token/Bearer/x-auth-*
  recusados antes de usar a identidade do corpo. Conferir SQL e HTTP existentes.
- [x] Fazer revisão independente, corrigir achados e registrar evidências.
- [x] Publicar somente o delta revisado sobre a staging atualizada:7ac2fe3ec.

## 2. Consumidor e operação de conversa no Members

- [x] Gateway privado correlaciona exatamente pedido/decisão; falha, resposta
  trocada ou prazo vencido recusam. Sem autorização em cache ou renovação durante SQL.
- [x] Porta de armazenamento própria recebe a prova e um seletor explícito de
  sujeito/vitrine/escopo; não aceita contexto de estudo como autorização da equipe.
- [ ] Compor com autorização real do destino de atendimento no servidor antes
  da DI/rota pública. O seletor de armazenamento não fornece essa permissão.
- [x] Ler/responder/marcar leitura com autoria real, sequência/nonce e watermark
  da equipe separados do aluno; perfil terminal e migração incompleta recusam.
- [x] Testar trocas de sujeito/vitrine/escopo, ator cercado, concorrência e
  expiração com rollback; gateway recusa respostas inválidas. Review limpo,
  SQL160/753, gateway/HTTP29/118. Revogação real comprovada no produtor Auth.

## 3. Corte completo

Continuar os jobs, importador auditado, consumidores, UI/BFF e remoção previstos
no plano de conversas. A ativação exige as mesmas condições do plano principal:
Auth implantado com o contrato, licença real, dados qualificados e corte conjunto.
Nenhuma unidade isolada encerra P1-02,021001 ou a fase 1.

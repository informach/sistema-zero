# Fontes de identidade para revisão histórica — P1-02

> **For agentic workers:** executar com executing-plans e revisão independente.
> Unidade interna da classificação/importação já aprovada; sem nova etapa.

**Goal:** fornecer fatos mínimos reais do Auth para revisar a identidade e a
origem de registros históricos, preservando ambiguidades explícitas.

**Architecture:** endpoint privado com sessão administrativa própria atual e
consulta somente de leitura. Para cada UUID solicitado, devolver separadamente
o registro de conta, o de perfil e o pedido original de criação quando existirem.
Conservar ambos se adulto e criança compartilham UUID. Dados atuais ajudam a
revisão; não classificam automaticamente uma conversa histórica nem concedem
guarda, licença ou permissão de atendimento.

**Tech Stack:** Bun1.3.11, TypeScript, Zod, Drizzle/PostgreSQL, Elysia.

**Spec:** ADR007/008 e plano importacao-conversas, unidade2.

## Contrato e limites

- Pedido estrito com conta/SID próprios e1..200 UUIDs únicos, canônicos.
- Auth confere sessão regular atual, papel admin/superadmin, senha e estado de
  remoção. Compartilhar predicados SQL com o produtor de equipe já existente.
- Resposta correlaciona pedido/operador e inclui uma linha por UUID, inclusive
  ausências explícitas. Não interpreta presença de perfil como posse do histórico.
- Conta: ID, data de criação exata, status, versão e sinal de remoção. Perfil:
  ID, criador registrado, data de criação exata, status e versão cadastral. Pedido
  original: perfil, criador, UUID do pedido e data exata, quando houver.
- Não incluir nome, e-mail, nascimento, telefone, senha, segredo, pagador ou
  composição financeira. Se criadores divergirem, devolver os dois fatos e
  manter conflito para revisão; nunca escolher o guardião atual.
- Datas de fonte em UTC com6dígitos SQL, sem truncar por Date JS. Hash canônico
  dos fatos permite registrar precisamente a fonte examinada.
- Uma janela de até2s engloba a consulta e a resposta. Expiração/timeout/clock
  inválido recusam. Endpoint só S2S, token obrigatório, sem Bearer/x-auth-*, no-store.
- Sem migrations e sem novo consumidor público. Auth0044 e Members0191 permanecem
  imutáveis. Produção somente leitura; não classificar dados reais nesta preparação.

## Implementação e prova

- [x] Contrato em Core/learning-identity/history-inspection.ts, exportado no índice;
  testes de normalização, correlação, fontes coexistentes, ausências e privacidade.
- [x] Extrair consulta atual de sessão staff para helper SQL compartilhado;
  preservar as regras já qualificadas do produtor de equipe.
- [x] Reader/repositório Auth lê sessão e fontes no mesmo snapshot readonly,
  com timeout/prazo e dados mínimos. Serviço/rota privados têm DI real.
- [x] Provar com PostgreSQL real conta/perfil de mesmo UUID, criador A e guardião B,
  pedido original ausente/divergente, precisão temporal, conta ausente/removida,
  recusa de cliente/staff/Kids/suporte/revogação e falha de origem interna.
- [x] Rodar regressão Auth/Core apropriada, revisar, corrigir e registrar evidências:
  SQL195/928, foco10/63, HTTP135/524, Core18/45, revisão independente limpa.
- [x] Consumidor privado Members valida correlação, hash e janela e congela fatos:
  testes6/32 e regressão37/99, revisão independente limpa; sem DI.
- [ ] Compor somente depois de confirmar produtor implantado. Classificação usa
  evidência explícita e mantém casos insuficientes em revisão, sem alterar dados
  automaticamente.

Esta inspeção não congela o histórico do Auth nem substitui prova original que
não exista mais. O ledger de classificação deve registrar os fatos/hashes usados
e a decisão administrativa real, com conflitos preservados e sem inferências
por vitrine/UUID. Importador, corte conjunto, V2 e UX continuam obrigatórios.

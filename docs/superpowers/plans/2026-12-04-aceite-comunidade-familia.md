# Plano de implementação — aceite da comunidade Família

> Para a frente executora: usar a skill disponível `executing-plans`, uma unidade verificável por
> vez, com revisão da coordenação. Não iniciar nova worktree no C nem publicar autonomamente.

**Objetivo:** impedir participação sem aceite explícito das regras vigentes, como exige a proposta.

**Arquitetura:** Core guarda documento/contratos puros; Hub guarda recibo e protege o efeito na
mesma transação; BFF e Família transportam/apresentam o estado atual. Reusar identidade nominal,
orçamento SQL, roteamento e exclusão de conta existentes.

**Stack:** Bun1.3.11, TypeScript, Elysia, Drizzle/PostgreSQL, Next/React, estilos atuais do Família.

**Desenho:** [aceite da comunidade](../../plans/2026-12-04-aceite-comunidade-familia-design.md).

## Restrições globais

- PDF página40 e desenho acima são a fonte; sem consentimento implícito ou backfill fictício.
- Sem SID/JWT/nome/email na tabela. Não trocar papel/geração/identidade por UUID solto.
- Nenhum HTTP sob locks, relaxamento de janela, bypass de equipe ou novas dependências.
- Sem produção, comunicação real, migração manual ou push da subfrente.

## Unidade1 — documento, recibo e efeito protegido

Arquivos: novo `packages/core/src/community-agreements/index.ts`; novos serviço/porta/repositório
e rota de `community-agreements` no Hub; hunks em `general-thread.repository.ts`, reações,
composição/server/error-handler e exclusão de conta. A frente registra os nomes exatos dos
novos arquivos antes de editar. Gerar Hub0033 pelo fluxo oficial após reconferir ordinal.

Interface: documento `{version,documentHash,text}`; comando fechado
`{operationId,version,documentHash}`; identidade e janela vêm do servidor. Estado corrente
e recibo são respostas privadas. Recibo correlaciona operação, sujeito e geração reais.

- [ ] Registrar RED de postagem/reação sem aceite e preservar fonte do PDF.
- [ ] Implementar contrato e recibo imutável no fluxo normal; prova de repetição/conflito.
- [ ] Conferir receipt na mesma TX da participação, antes de qualquer efeito, com guarda final.
- [ ] Qualificar SQL real, revogação/prazo, concorrência, rollback e exclusão de conta.
- [ ] Revisar e congelar commit local; não publicar.

## Unidade2 — transporte e experiência da família

Arquivos: Gateway `gateway.config.ts` somente folhas necessárias; member-shell
`server/clients.ts` e `routes/hub.ts`; shims API do Família; componentes
`channel-look.tsx`/`space-view-client.tsx` e seus testes.

Interface: ler documento/estado e aceitar pela sessão própria. O cliente nunca fornece sujeito,
confirmação de acesso ou recibo como autoridade. Mutação recusada exige ler/aceitar versão atual.

- [ ] Registrar RED de primeira participação e versão divergente.
- [ ] Apresentar regras e concordância explícita, preservando denúncia e identidade visual.
- [ ] Provar resposta tardia/troca de sessão, fonte indisponível e ausência de falso aceite.
- [ ] Provar outros espaços/Mural e fluxos já existentes; não abrir anexos ou mensagens privadas.
- [ ] Rodar Biome/testes dirigidos; CI faz tipos/navegador e validação ampla.
- [ ] Entregar manifesto de arquivos/SHAs/provas/limites à coordenação, que revisa, integra e publica.

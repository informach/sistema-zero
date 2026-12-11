---
status: resolved
file: packages/community-kids/src/components/kids/kids-space-view-client.tsx
line: 287
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Conferir a faixa também na prateleira paralela do desafio

## Review Comment

loadChallengeShelf recebia a página de publicações e escrevia challengeThreads sem conferir audienceBand. A lista principal usa um hook que trata mudança de faixa, mas a prateleira do desafio usa um pedido separado. Na virada de aniversário, as duas respostas podem ter faixas diferentes; uma resposta atrasada da prateleira continuava elegível pelo mesmo canal.

A reprodução com o componente real montado em happy-dom exibiu simultaneamente o card Realizador da lista principal e o card Visionário da prateleira. O filtro correto de cada consulta no servidor não evita a mistura entre respostas de momentos distintos no navegador.

Conferir o contexto das duas respostas contra o contexto autoritativo do espaço antes de aplicá-las e descartar/recarregar a apresentação quando houver divergência. Cobrir ambas as ordens de resposta e também espaço antigo com lista nova.

## Triage

- Decision: `VALID`
- Notes: Corrigido pelo implementador: loadThreads e loadChallengeShelf comparam page.audienceBand com space.audienceBand antes de aplicar dados. A divergência limpa conversa, comentários e prateleira e recarrega o espaço. A reprodução inline anterior confirmou o defeito. Mediante autorização explícita do implementador, o revisor criou apenas o teste durável tests/kids-space-audience-race.test.tsx; nenhuma fonte de produto foi editada. Os quatro casos passaram após a correção: contexto inicial Realizador ou Visionário, combinado com feed ou prateleira respondendo primeiro. Suite dirigida Kids com paginação/corridas/portfólio/BFF: 14 pass, 0 fail, 34 expectativas.

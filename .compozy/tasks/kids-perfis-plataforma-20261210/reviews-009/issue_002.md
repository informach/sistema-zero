---
status: resolved
file: packages/community-kids/src/components/kids/mobile-nav.tsx
line: 193
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Preservar um caminho móvel para o Arquipélago adquirido

## Review Comment

MobileTabbar agora renderiza apenas visibleNavItems(platformNavItems(presentationBand), ...). platformNavItems remove /arquipelago em todas as sete faixas antes de visibleNavItems considerar arquipelagoLiberado. O desktop conserva um atalho secundário explícito em AppSidebar, mas no celular essa sidebar fica oculta e não existe atalho equivalente no menu do usuário, Início ou Meu espaço. Um aluno com o jogo liberado deixa de conseguir descobri-lo pela navegação móvel, embora a autorização e a rota continuem disponíveis.

A reprodução sobre as funções reais, para cada AGE_BANDS com arquipelagoLiberado=true, retorna uma lista sem /arquipelago nas sete faixas. Preservar os destinos principais simplificados e oferecer um atalho secundário acessível no celular, usando o mesmo veredito de acesso do jogo. Cobrir paridade de descoberta entre desktop e celular com acesso liberado e ausência do atalho quando não liberado.

## Triage

- Decision: `VALID`
- Notes: Corrigido pelo implementador: MobileTabbar conserva o item do jogo a partir de NAV_ITEMS quando arquipelagoLiberado é verdadeiro e mantém a mesma filtragem comercial. Revisor leu o delta e executou os dois testes de renderização em mobile-game-access.test.tsx: link presente nas sete faixas com liberação e ausente sem ela. Suite dirigida Kids27/27,97expectativas passou, incluindo contexto, apoios, navegação e acervo. Não houve alteração de fonte de produto pelo revisor.

---
provider: manual
pr:
round: 13
created_at: 2026-12-10T20:51:49Z
---

## Summary
- Total: 1
- Resolved: 1
- Unresolved: 0

## Escopo e prova

Revisão dirigida às duas falhas Members do CI7: cobertura de junção dos novos quadros manuais e expectativa de licença no GET adulto do Pensa. Rodadas001–012 deduplicadas. Explorador obrigatório acompanhou o fluxo de acesso adulto e confirmou o contrato de leitura. Nenhuma fonte de produto foi alterada pelo revisor.

O teste profile-merge-plan completo reproduziu120pass/1fail/363asserts; a repetição dirigida isolou missing=['pensa_boards']. A ausência no inventário é um achado novo de severidade média, descrito em issue_001.md. A retenção explícita é compatível com a política atual do Pensa, sem alegar perda física não demonstrada.

O500 de GET /adult/pensa/projects na fixture não é um novo defeito de produto: GET/DELETE foram deliberadamente separados da geração, e buildApp conecta o armazenamento Pensa a127.0.0.1:1/pensa_unconfigured_test para cenários que não exercitam persistência. O GET agora chega a essa fonte indisponível; o teste antigo esperava recusa por licença antes de consultar o acervo. O contrato publicado permite ler planos anteriores sem IA. Teste independente member-shell/tests/pensa-routes.test.ts -t 'adulto consulta planos anteriores':1pass/0fail/3asserts. Probe temporário com buildApp real, headers customer sem licença e POST de criação com requestId/message válidos retornou403 ACCESS_DENIED antes de persistir. Corrigir essa expectativa para POST, preservando os testes de leitura nativa/BFF. Não restaurar bloqueio do GET nem bypass por papel; o baseline publicado de estudo próprio da equipe permanece válido.

Sem build, navegador, typecheck ou banco pesado local. make lint segue indisponível neste ambiente Windows; a rodada não altera código e não registra achados de formatação. A validação global continua sob responsabilidade da frente principal.

## Revalidação da correção e das fixtures

O estado final contém somente a classificação KEPT de pensa_boards com owner subject/count pensa e comentário de que as versões seguem o FK. Não acrescenta pensa_board_versions à lista FOLLOWING nem à cobertura genérica de exclusão. Essa decisão preserva o contrato atual: os dependentes permanecem na origem, e o teste prova isso diretamente, sem inventar uma classificação de pessoa para a tabela de revisões.

Reexecução independente de profile-merge-plan e learner-removal-coverage:123pass/0fail/474asserts. Reexecução PostgreSQL no container descartável autorizado127.0.0.1:55434, banco novo criado e removido pela fixture:1pass/0fail/5asserts. O quadro mantém sujeito, geração e documento; as duas versões mantêm todos os campos após aplicar/reverter, e prévia/recibo declaram a retenção. Log TEMP/sz-kids-l9-review013-sql.log. Issue001 resolvido.

Explorador e revisor conferiram os deltas de fixtures antigas: admin-bff explicita a prévia de conteúdo, leitura pública exige identidade atual, o perfil Kids deixa de usar ranking/acervo legados, suporte permanece fora da contagem de uso e estudo próprio da equipe é contabilizado. Pensa testa geração por POST válido, mantendo a leitura sem IA. Reexecução independente de adult-realizador/public-profile/usage-time/privileged-access:34pass/0fail/140asserts. A fixture Molda conserva a resposta404 das preferências ausentes e exclui essa consulta adicional da fila de requisições da entrega, sem mudar a resposta do produto. Nenhum novo defeito ou afrouxamento de autorização identificado nesses deltas. A prova global e os demais gates permanecem na frente principal.

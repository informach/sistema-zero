# Recuperação da Jornada nativa na staging

Execução inline, sem subagentes. Decisões da Helena: corrigir sobre a lógica nova, publicar
manualmente na staging e integrar o mesmo ajuste nas stagings local/remota. Produção fora do escopo.

**Objetivo:** abrir Jornada e Estúdio com a identidade atual e o histórico preservado, sem depender
da qualificação do ranking e sem reativar leitores antigos.

**Arquitetura:** `gamification/me` entrega a Jornada qualificada mesmo quando o caller pede
ranking. Enquanto a coorte não estiver qualificada, somente a posição recebe
`rankingUnavailable: true`, sem número fictício. As rotas próprias de ranking mantêm suas guardas.
O leitor nativo continua qualificando identidade, geração e proveniência. Um operador real revisa
explicitamente os metadados históricos por domínio, com Auth atual, snapshots completos, hashes,
prazo original, travas e recibos imutáveis já previstos no modelo. GET nunca classifica ou adota.

**Tecnologias:** Bun/TypeScript, Elysia, Drizzle/PostgreSQL, Next.js; GitHub para todos os testes/builds.

## Restrições

- Partir do Members efetivamente publicado `61c448e…`; publicação manual não troca o banco ou o
  código das outras frentes. Integrar os hunks finais na árvore combinada, sem fingerprint sobreposto.
- Nenhum rollback, flag de legado, geração fictícia, SID inventado, prêmio/conclusão ou grant manual.
- Recusar UUID simultaneamente adulto/perfil, origem contraditória, perfil terminal, prazo vencido,
  snapshot alterado, replay divergente ou histórico que precisa de revisão humana específica.
- Âncora compartilhada não classifica outros domínios: cada domínio revisado mantém recibo próprio.
- Escritas de revisão preservam integralmente payloads, valores de XP/moedas e progresso.
- Nenhum processamento pesado local. Publicação manual depende das provas focais e do aceite real;
  não será apresentada como CI global verde nem conclusão da reestruturação.

## 1. Separar Jornada e ranking

- [x] Reproduzir RED remoto: a mesma Jornada válida responde200 sem ranking e503 ao pedi-lo.
- [x] Manter o leitor nativo e separar a indisponibilidade da posição; perfil exibe mensagem própria.
  Falhas de Auth, geração e origem continuam recusadas. Nenhum dado parcial de identidade é aceito.
- [x] GREEN remoto do contrato novo:2 testes; SQL real de histórico5 e leitores existentes28.
- [x] Concluir regressões HTTP afetadas e checagem de tipos na candidata final.

## 2. Regularização histórica qualificada

- [x] Criar `application/gamification/journey-history-review.service.ts`: comando estrito de
  preview/apply por sujeito/domínio; obter `HistoryIdentityInspection` e lifecycle factual Auth
  antes da transação. Reutilizar produtores/gateways existentes e o prazo mínimo das duas fontes.
- [x] Criar `infrastructure/persistence/drizzle/journey-history-review.repository.ts`: inventário
  versionado, verificação de origens, confirmação explícita, snapshot/hash esperado, contas/perfil/
  quota antes das travas de gamificação/catálogo; recibos `subject_domain_review_receipts` e
  `subject_domain_origins`, sem alterar registros de atividade. Geração vem do Auth UTC6.
- [x] Vincular a qualificação nativa aos recibos do próprio domínio. Uma revisão da Jornada não
  autoriza adoção de persona/criações antigas sem sua revisão correspondente.
- [x] Criar operador `packages/members/scripts/review-journey-history.ts`, entrada JSON sem segredo,
  preview readonly por padrão; apply exige comando revisado/hash/nonce e conta/SID reais.
- [x] Provar SQL real: conservação de valores/snapshot, replay, prazo/rollback, snapshot
  alterado e recusa de outro domínio. Contexto unitário cobre UUID duplo, geração/criador
  contraditórios e expiração; regressões HTTP mantêm recusas das autoridades atuais.

## 3. Prévia nominal da equipe

- [x] Conservar identidade adulta real e papel atual do Auth. Quando a apresentação é Kids, a conta
  adulta de equipe recebe metadados `kidsPreview` na mesma leitura qualificada, sem virar criança.
  Study segue Jornada real, mesmo com claim de papel da equipe. Suporte não recebe prévia.
- [x] Regressões da autoridade atual: equipe real, claim de equipe sem papel factual, Study
  sem prévia, identidade/sessão inválidas e falha da fonte. Não conceder licença ao perfil.

## 4. Publicar e integrar

- [x] GitHub: provas focais e regressões afetadas, sem baixar asserções/limites para passar.
- [x] Preview real dos sujeitos da conta relatada; revisar relatório antes de aplicar qualquer
  classificação. Aplicar apenas coorte inequívoca necessária aos testes; ambiguidades ficam registradas.
- [x] Publicação manual somente dos serviços alterados, SHA exato, predecessor saudável conferido,
  mutação única e observação de SUCCESS/retirada. Sem aguardar a onda global das outras frentes.
- [ ] Aceite em staging: Jornada, Estúdio, criação Python e salvar/reabrir, incluindo a revisão já
  existente, sem conceder conquistas no ensaio. Registrar o que foi de fato conferido.
- [x] Integrar código/documentação nas stagings local e remota preservando o trabalho das outras
  frentes. Deixar SHA/recibo manual explícitos para a implantação canônica posterior.

## Evidência e estado operacional

- A candidata parte da versão61c448e efetivamente ativa na staging; não agrega a onda incompleta.
- Run47646597213: prova RED do acoplamento ao ranking; run47647103420:2/2 GREEN.
- Run47648753008:2 testes de contrato,5 de contexto,5 SQL de revisão e28 SQL dos leitores passaram.
  O job de tipos apontou duas atribuições readonly nos testes, corrigidas na rodada seguinte.
  Esse run tinha diagnóstico privado no checkout sintético; a instrumentação foi retirada.
- Run47649661304 concluído com sucesso:66 testes focais sem falhas e typecheck Members.
  Fonte exata304507dd7da9191018396e3e94e0eb07200b3e3d. Não é CI global.
- A revisão factual readonly do Auth encontrou a conta da Helena e seus três perfis ativos,
  sem colisão adulto/perfil nem divergência de geração/criador. Isso não substitui o preview SQL.
- A integração local preserva as guardas de proveniência institucional C3b. O workflow isolado
  desta branch NÃO substitui o CI canônico na staging. Testes/builds só no GitHub/remoto.
- Publicação manual concluída no run47650086924, recibo STAGING_MANUAL_RELEASE_VERIFIED;
 16 revisões reais aplicadas após previews e8 consultas reais verificadas200. Aceite visual pendente.


## Encerramento operacional

Publicação manual concluída, Members e Kids SUCCESS; predecessores REMOVED.16 revisões de
histórico aplicadas após previews, sem mudar dados de atividade. Consultas reais da conta e
Study conferidas200. Código integrado em staging local e remota, preservando C3b e o CI padrão.
Evidências, falhas da árvore combinada e limites do aceite visual: [registro QA](../../qa/2026-12-06-jornada-staging.md).
O aceite visual Python segue pendente; ranking/coorte geral e gates das outras frentes não foram
marcados completos por esta recuperação. Produção permanece fora do escopo.

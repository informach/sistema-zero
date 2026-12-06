# Recuperação da Jornada nativa na staging

Execução inline, sem subagentes. Decisões da Helena: corrigir sobre a lógica nova, publicar
manualmente na staging e integrar o mesmo ajuste nas stagings local/remota. Produção fora do escopo.

**Objetivo:** abrir Jornada e Estúdio com a identidade atual e o histórico preservado, sem depender
da qualificação do ranking e sem reativar leitores antigos.

**Arquitetura:** os consumidores que precisam da Jornada pedem `gamification/me` sem ranking.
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

- [ ] Acrescentar prova que responde200 com Jornada válida sem ranking e503 para o ranking pendente.
- [ ] Alterar somente consumidores da Jornada (`community-kids` páginas/servidores e seus comentários
  de cache) para `getGamificationReadonly()`; posição indisponível permanece explícita no perfil.
- [ ] Rodar RED/GREEN remoto e regressão das permissões do Estúdio. Não afrouxar o endpoint de ranking.

## 2. Regularização histórica qualificada

- [ ] Criar `application/gamification/journey-history-review.service.ts`: comando estrito de
  preview/apply por sujeito/domínio; obter `HistoryIdentityInspection` e lifecycle factual Auth
  antes da transação. Reutilizar produtores/gateways existentes e o prazo mínimo das duas fontes.
- [ ] Criar `infrastructure/persistence/drizzle/journey-history-review.repository.ts`: inventário
  versionado, verificação de origens, confirmação explícita, snapshot/hash esperado, contas/perfil/
  quota antes das travas de gamificação/catálogo; recibos `subject_domain_review_receipts` e
  `subject_domain_origins`, sem alterar registros de atividade. Geração vem do Auth UTC6.
- [ ] Vincular a qualificação nativa aos recibos do próprio domínio. Uma revisão da Jornada não
  autoriza adoção de persona/criações antigas sem sua revisão correspondente.
- [ ] Criar operador `packages/members/scripts/review-journey-history.ts`, entrada JSON sem segredo,
  preview readonly por padrão; apply exige comando revisado/hash/nonce e conta/SID reais.
- [ ] Provar SQL real: positivo preserva valores/hashes; replay; origem divergente; UUID duplo;
  Auth indisponível; prazo/rollback; snapshot alterado; âncora de outro domínio não basta.

## 3. Prévia nominal da equipe

- [ ] Conservar identidade adulta real e papel atual do Auth. Quando a apresentação é Kids, a conta
  adulta de equipe recebe metadados `kidsPreview` na mesma leitura qualificada, sem virar criança.
  Study segue Jornada real, mesmo com claim de papel da equipe. Suporte não recebe prévia.
- [ ] Provar equipe, papel revogado, perfil, sessão expirada e identidade trocada.

## 4. Publicar e integrar

- [ ] GitHub: provas focais e regressões afetadas, sem baixar asserções/limites para passar.
- [ ] Preview real dos sujeitos da conta relatada; revisar relatório antes de aplicar qualquer
  classificação. Aplicar apenas coorte inequívoca necessária aos testes; ambiguidades ficam registradas.
- [ ] Publicação manual somente dos serviços alterados, SHA exato, predecessor saudável conferido,
  mutação única e observação de SUCCESS/retirada. Sem aguardar a onda global das outras frentes.
- [ ] Aceite em staging: Jornada, Estúdio, criação Python e salvar/reabrir, incluindo a revisão já
  existente, sem conceder conquistas no ensaio. Registrar o que foi de fato conferido.
- [ ] Integrar código/documentação nas stagings local e remota preservando o trabalho das outras
  frentes. Deixar SHA/recibo manual explícitos para a implantação canônica posterior.

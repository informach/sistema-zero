# Catálogo e cotações da fase 1

O catálogo já possui persistência e APIs para preparar revisões, publicar/retirar preços, emitir cotações e reservar uma cotação para um pedido. Isso não conclui P1-04/P1-05 nem libera vendas. Novas ofertas continuam em rascunho; `FAMILY_COMMERCE_ENABLED` começa desligado.

## Autoridade e imutabilidade

O rascunho usa o artefato exportado de `precificacao.py`, com seu hash, nunca um preço informado pela página. Simulação não pode se apresentar como revisão publicável da fonte. A revisão congela oferta/produto, preço e unidade, benefícios, prazo, termos/hash/URL, garantia e autor. A publicação guarda ator e referências de aprovação de preço/qualificação; essas referências auditáveis ainda precisam integrar a verificação das autoridades de conteúdo/operação antes da liberação final. Um UUID sozinho não comprova a execução desses aceites.

`family_price_revisions` conserva as revisões; `family_price_heads` seleciona a atual; `family_price_publications` registra publicação/retirada; `family_pricing_quotes` conserva cotações e sua reserva. Migrations 0014/0015 geradas pelo Drizzle, sem alterações em histórico aplicado. A 0015 acrescenta unicidade ao pedido em tabela criada nesta implementação, antes de qualquer uso produtivo.

Publicar preço não ativa a oferta. A ativação própria, o seed de preparação/inspeção, a verificação efetiva de qualificação/beneficiário e as telas continuam no plano. O editor antigo não ativa o modelo novo nem substitui sua revisão financeira. Ofertas anteriores não recebem o marcador `family_v2` por conversão.

## Cotação e reserva

Uma cotação fixa valores, componentes, revisão da oferta/preço, termos, meios de pagamento e vigência. O anual direto é avulso por 12 meses; mensal é recorrente em cartão. As bibliotecas possuem quantidade própria de licenças; cada licença familiar continua com cobertura de dois perfis, sem ampliar a capacidade do plano base. A unidade `additional_profile` identifica o perfil extra e evita apresentá-lo como outro contrato familiar.

Repetir a mesma solicitação mantém a cotação original. Outra seleção com a mesma chave conflita. Nova revisão não altera a cotação válida anterior; retirada explícita impede novas reservas. Disponibilidade da oferta e prazo da tabela limitam a validade. A reserva reavalia o relógio após adquirir as travas, inclusive se a espera atravessar a expiração.

Uma cotação pertence a um contexto de checkout e a, no máximo, um pedido; cada pedido pertence a uma única cotação. Travas por pedido/cotação e índice único no banco protegem as duas direções. O retry da mesma combinação retorna o recibo original, inclusive depois de desligar novas vendas. `FamilyQuoteClaim.claimedAt` é o instante da reserva no catálogo; não representa pagamento nem aceite humano dos termos. Esses registros pertencem ao checkout e ao financeiro.

As novas ofertas não usam cotação nem manifesto de entrega legados. Essa separação impede cobrar pelo preço novo e conceder o pacote antigo. Descontos, crédito, elegibilidade dos perfis/ferramentas, composição completa do snapshot comprado e entrega positiva continuam em P1-05/06/07; nesta etapa as cotações emitidas não aplicam desconto ou crédito.

## APIs e operação

- `POST /catalog/admin/family-prices/revisions`: prepara rascunho, com autor vindo da borda.
- `POST /catalog/admin/family-prices/revisions/:id/publish`: publica revisão com controle do head esperado.
- `POST /catalog/admin/family-prices/revisions/:id/withdraw`: retira revisão e guarda a razão.
- `POST /catalog/internal/family-prices/quotes`: cota seleção, sem valores monetários no comando.
- `POST /catalog/internal/family-prices/quotes/:id/claim`: reserva para o pedido/contexto informado pelo checkout interno.

Todas exigem token configurado, inclusive em desenvolvimento. Escrita administrativa exige gestão comercial ativa (`admin`/`superadmin`) e recusa impersonação. Chamadas de cotação/claim são internas; não aceitam headers de aluno como autoridade. Respostas usam `private, no-store`. Não há nova rota pública de checkout ou conexão com provedor de pagamento neste bloco.

`FAMILY_CHECKOUT_TERMS_VERSION` é obrigatório ao habilitar o comércio familiar, junto ao token interno. `FAMILY_QUOTE_TTL_SECONDS` aceita 1–3600, padrão 900. Os nomes foram declarados na governança Railway; nenhum valor de produção foi alterado. O CI passa a exigir a prova SQL de Catalog, além dos seis serviços anteriores.

Prova atual: 18 cenários SQL/HTTP reais, com 65 verificações, e regressão HTTP do catálogo de 67 cenários/185 verificações. A revisão independente identificou a associação indevida de duas cotações ao mesmo pedido: reprodução falhou como esperado e o cenário concorrente passou após a correção. Homologação global, aceites operacionais e os demais fluxos da fase 1 permanecem abertos.


A cotação também congela `FamilyOfferBenefits` por componente. A projeção vem da revisão persistida no Catalog; consumidores não consultam o catálogo corrente para reconstruir o que foi aceito. As capacidades de plano, extra e biblioteca são separadas e expressas por unidade de licença. A prova SQL verifica que duas unidades de biblioteca continuam declarando dois perfis por licença, sem ampliar a capacidade da base.


## Preparação administrativa do catálogo

A projeção `GET /catalog/admin/family-prices/source` retorna as treze condições da fonte empacotada, por produto, preço, período, unidade e benefícios, sem custos internos. A preparação `POST /catalog/admin/family-prices/prepare` exige o hash visto pela gestão, a operação e o ator autenticado da borda. Em uma transação, cria seis produtos e treze ofertas como rascunhos e grava recibo auditável. Mesma operação/comando devolve o mesmo recibo; outra preparação reaproveita cadastros reconhecidos sem mudar preços ou estados. Colisão de SKU/código desfaz toda a preparação. Nenhuma revisão de preço, oferta principal, ativação ou cobrança é criada por consequência.

A migration gerada `0016_large_korvac` conserva o recibo da preparação. Rotas de gestão são explícitas no Gateway, exigem JWT de admin/superadmin ativo e auditam mutações. Quote/claim internos aceitam somente HMAC do consumer funnel. No Catalog, o token interno continua obrigatório, o ator vem dos headers confiáveis e preço/ator extras do body não alteram a fonte nem a autoria. A normalização padrão do Elysia descarta campos extras antes do caso de uso.

### Interface do painel

A gestão precisa conferir cobertura e frequência antes de preparar as ofertas. Domínio: família, perfil adicional, biblioteca, Jornada e Arquipélago. A página `Catálogo → Famílias` usa o chassi atual do Admin: fundo `background`, superfície `card`, texto `foreground`, apoio `muted-foreground`, separadores `border` e ação `primary`, com tipografia `font-display` existente, espaçamento de quatro pixels e os componentes compartilhados. Não introduz outra identidade visual.

A tabela relaciona compra, preço/frequência e cobertura da licença; não apresenta indicadores financeiros fictícios. O estado de hipótese acompanha o contexto da preparação. O resumo distingue capacidade familiar, capacidade adicional e cobertura da biblioteca. A ação conserva a chave da operação após resposta perdida, confirma o recibo e informa quantos cadastros foram criados. Trocar a comunidade retira a tela e cancela suas requisições; nenhum rascunho/recibo migra para Adultos. O caminho de erro oferece retomada sem fingir catálogo vazio.

O navegador é verificado somente no GitHub, com o componente e CSS reais, fonte real projetada e fixtures de transporte, em 1440/1024/768/390/320px, preservação do tema único do Console diante da preferência escura do sistema, erro/repetição e troca de comunidade com resposta atrasada. Isso não substitui homologação integrada com conta real nem aceite visual humano. Publicação, qualificação efetiva, termo/beneficiário, elegibilidade e checkout seguem abertos; preparar o catálogo não encerra P1-04 nem libera vendas.


O ensaio de navegador em `8db63e62f` passou no GitHub (run `46354417603`) com cinco larguras. As capturas foram inspecionadas: no celular, a cobertura fica abaixo do nome da compra, sem coluna essencial escondida. O Console possui tema único desde setembro de 2026; a qualificação respeita esse contrato, sem apresentar um modo escuro inexistente. Este é um ensaio de componente com CSS real e transporte controlado, e não aceite visual humano ou prova de implantação integral da fase.


## Conclusão da P1-04 (frente própria, 01/12/2026)

A direção autorizou uma frente separada para concluir a P1-04 (ver `coordenacao-frentes.md`). O que esta etapa acrescentou sobre o trabalho parcial acima:

**Cotação completa.** Cada componente da `FamilyPricingQuote` congela unidade, quantidade, prazo, `autoRenew`, renovação, termos, garantia, meios de pagamento, benefícios e o hash da fonte de preços. A renovação é `automatic_cycle` só na assinatura mensal, com os mesmos termos aceitos e aviso de 30 dias para aumento. A compra antecipada usa `none` e só se renova por nova compra. O `PricingQuoteSnapshot` do contrato não mudou. Documento gravado com o contrato anterior responde como cotação expirada. Toda cotação vale no máximo uma hora, e nenhuma venda familiar foi ligada antes da mudança.

**Elegibilidade (`family-quote-eligibility-v1`).** O checkout interno informa a cobertura vigente da família:
- o plano vigente e o que ele inclui;
- os perfis admitidos;
- os perfis já cobertos por jogo, criação livre e cada biblioteca;
- o instante da leitura (`asOf`), que não pode ser mais velho que a validade da cotação.

O Catalog decide com essa cobertura e a grava na cotação. Os casos recusados são:
- Arquipélago ou criação livre avulsos quando o plano, na mesma cotação ou vigente, já os inclui (cenário 3);
- um segundo plano base, porque troca de plano é da P1-06;
- perfil extra sem plano, ou com prazo diferente do plano da mesma cotação;
- recurso que já cobre todos os perfis admitidos.

As unidades do mesmo recurso somam juntas, mesmo quando o mensal e o anual estão na mesma cotação. A quantidade não passa dos perfis sem cobertura: contam os admitidos (ou a capacidade do plano do carrinho) mais os perfis extras do carrinho. Perfil extra num plano vigente é recusado. Ele entra no mesmo contrato, com valor proporcional, pela mudança de plano da P1-06.

A reserva (`claim`) exige a cobertura medida de novo, reconfere as regras e grava essa cobertura (`claim_coverage`, migration 0018). Repetir a mesma cotação com cobertura medida de novo devolve a cotação original. A cotação não sabe qual é a família, então duas compras de plano abertas ao mesmo tempo e ainda não pagas não se enxergam aqui. Quem as serializa é o pedido da P1-05, que trava por família antes de cobrar.

Na P1-05 a cobertura passa a vir do `AccessDecision` da P1-03, nunca do navegador. A continuidade explícita (R34) e a escolha tardia dos perfis também ficam com a P1-05.

**Uma configuração só.** A fonte empacotada é validada por inteiro e recusa campo desconhecido. Parceria por faixa de famílias pagantes, Flex, Reserva, adicionais institucionais (mensal e 12 meses, com o anual igual a dez mensalidades), pacotes de oficinas e ingressos oficiais viram **tabelas preparadas**. São só leitura (`GET /catalog/admin/family-prices/prepared`): sem oferta, sem revisão e sem cotação. Cada tabela indica a etapa que pode publicá-la (P1-16, P2-04, P2-05 ou P2-12). A F1 não publica B2B.

As provas cobrem:
- as faixas do T26 (1/9/10/29/30/99/100 famílias, Flex com mínimo de 10, Reserva com 50/51/100/101/250);
- os pisos de cobrança da fonte (Flex cobra pelo menos 10 vagas, ou R$ 499; Reserva cobra pelo menos 50), sem recusar a contagem menor;
- o total progressivo que nunca decresce;
- a indicação, em cada tabela, de que o preço é mensal, total do prazo ou por compra;
- a mudança de parâmetro em memória, que altera tabela e cotação pelo mesmo valor (cenário 5 e T34).

**Aceites amarrados à revisão.** A tabela `family_price_approvals` (migrations geradas `0017` e `0019`) registra o aceite de preço e a qualificação da entrega. Cada aceite guarda o documento, o hash, o escopo (`homologation` ou `sale`), as **revisões exatas** aceitas, o autor e a revogação; a oferta e a fonte saem das revisões. Publicar uma revisão exige os dois aceites, ativos, distintos e cobrindo aquela revisão. Um aceite da revisão 1 não publica a revisão 2, mesmo na mesma oferta. Revogar não despublica; para parar a cotação, retira-se a revisão.

Limites conhecidos, registrados para a direção:
- qualquer administrador registra o aceite (a separação entre quem aceita e quem publica é decisão pendente);
- o hash do documento é declarado, e o Catalog não o confere;
- o escopo `sale` só será exigido na ativação final da P1-21.

**Leitura e operação.** `GET /catalog/admin/family-prices/state` mostra, por oferta, a revisão vigente, o histórico, as publicações e retiradas, os aceites e a contagem de cotações, sem dados de pedido. O Admin ganhou a seção "Revisões de preço" em `Catálogo → Famílias`, onde se pode:
- criar uma revisão a partir da fonte;
- registrar os aceites de homologação e publicar;
- retirar com motivo.

Também é possível descartar um rascunho e revogar um aceite. Rascunho feito com outra versão da tabela não pode ser publicado. Cada pedido guarda seu próprio identificador para retomar depois de resposta perdida, e corrigir um documento não duplica o outro aceite. Depois de uma falha, a tela relê o estado. O seed (`db:seed plan|status|apply`) inspeciona as 13 ofertas familiares contra a fonte, com o head de cada uma. O `apply` nunca cria nem altera esses cadastros.

**Cenários obrigatórios do plano.**

| Cenário | Prova |
|---|---|
| 1. Edição depois da cotação não altera o aceite | SQL: nova revisão publicada e edição da oferta no editor antigo; a cotação gravada e a reserva continuam iguais |
| 2. Biblioteca extra não aumenta perfis do plano | Unidade + SQL: duas licenças mantêm a capacidade do plano em 2 |
| 3. Plano direto não recompra jogo ou ferramentas | Unidade + SQL: recusa na mesma cotação e com plano vigente; nenhuma cotação gravada |
| 4. Anual novo é compra única; assinatura anual antiga não é convertida | SQL: o editor e a revisão recusam converter a oferta antiga; o anual novo sai `one_time`, sem renovação |
| 5. Parâmetros mudam tabela e cotação pelo mesmo valor | Unidade: a tabela simulada passa pelo motor de cotação; cotação e tabela variam pelo mesmo delta (R$ 29,00); tabelas preparadas |
| Probe `quoteDirectAnnual` | `tests/proposta/p1-04.test.ts`, pelas rotas reais (preparar, revisar, aceitar, publicar, cotar) e lendo a cotação persistida: `{97000, autoRenew:false, 2 perfis, jogo incluído}` |

**Limites que não são da P1-04.**
- **Ativação e venda:** ficam com a P1-05 (entrega V2 pela cotação) e a P1-21 (aceite `sale`, publicação dos preços aprovados).
- **Cobertura no checkout:** a vinda do `AccessDecision` é da P1-03/P1-05.
- **Preços:** continuam hipóteses até o aceite de produto e financeiro (G7).
- **Fulfillment:** o `fulfillment.ts` não ganhou `accessType` novo. Ofertas `family_v2` não usam o manifesto antigo, e a entrega vem dos benefícios congelados.
- **Gateway:** as rotas novas estão só em `family-pricing-routes.ts`; o `gateway.config.ts` não foi tocado.

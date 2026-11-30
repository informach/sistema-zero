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

# MP-12: contrato da compra e benefícios de hospedagem

Histórico do checkpoint. O [aceite final da MP-12](MP-12.md) registra a revisão, a decisão comercial e a homologação de 03/12/2026.

Data: 30/11/2026. Branch: `feat/multiplayer-completo-20261129`. Estado: checkpoint implementado, revisado e verificado localmente. MP-12 permanece aberto para a homologação financeira em sandbox e a seleção comercial de ofertas e licenças. Nenhum catálogo real foi alterado; não houve push ou deploy.

## Comportamento implementado

Core, Catálogo, Admin, Gateway, Funil e Members compartilham o benefício estruturado de hospedagem. A negativa explícita é diferente da ausência do campo. Ausência, formato inválido ou versão futura não concedem Multiplayer. O Admin permite herdar, excluir ou escolher cada capacidade sem ativação automática de ofertas existentes. O campo segue os componentes, fontes, espaçamento e controles de 44 px do Admin.

A cotação privada usada para cobrar congela a entrega completa junto com a cotação comercial. A rota exige credencial interna no Catálogo e HMAC do consumidor `funnel` na borda. A cotação pública não passa a expor a entrega privada. Produtos, componentes, limites de perfis e a negativa da oferta são preservados.

O novo contrato V2 do funil contém entrega, preço, desconto, termos, prazo e a regra de renovação antecipada. Leitores V1 continuam aceitando contratos históricos. Writers novos persistem o contrato aceito **antes** do RPC financeiro, com chave idempotente, hash do corpo exato, hash do contexto e identidade UUID v8 determinística. Não gravam token de cartão nem corpo de cobrança nesta tabela. Alterar a oferta depois não modifica uma tentativa já aceita.

As referências financeiras só podem ser vinculadas uma vez. O vínculo da fonte, o contexto da fatura e o histórico do lead são gravados na mesma transação. Um conflito reverte o conjunto. Os guards SQL também impedem reescrever o contrato comercial, o contato e o snapshot de uma fatura vinculada. O vínculo de criação de cobrança não é prova de pagamento e não concede acesso sozinho.

Members captura o contrato por fonte real, impede trocar sua conta proprietária e concede todos os itens, o visitante do Mural e o recibo de entrega na mesma transação. A consulta remota ao Catálogo ocorre antes dos locks locais. A reentrega usa o contrato registrado. O visitante permanente recebe negativa explícita para as duas capacidades de hospedagem. A exclusão da conta elimina o contrato e sua fence impede recriá-lo.

O relatório operacional é somente leitura, com conexões explícitas por proprietário, sem fallback para `DATABASE_URL`. A própria conexão recusa escrita. O relatório compara a oferta e todo o grafo de entrega, não só seu preço. Para legado, produz candidatos por produto e hash exato de todo o snapshot. Um mapa ativo exige revisão e referência de decisão. Origem institucional registrada no Members não comprova licença, matrícula ou autorização atual: o relatório indica a revisão institucional pendente de MP-14.

## Revisão e correções

1. A revisão encontrou a janela entre criar a cobrança e salvar sua definição. A reserva durável anterior ao RPC fecha essa janela local. A recuperação de uma resposta financeira perdida ainda depende da prova de fonte em MP-13.
2. O teste SQL reproduziu alteração indevida do contato da fatura. O guard da migration customizada 0029 passou a proteger o contexto completo e a impedir promoção de registro legado por reescrita.
3. A revisão de renovação encontrou uma confirmação silenciosa quando faltava comprador. Agora a entrega responde com falha repetível e conserva o webhook pendente. Um ciclo posterior pode reutilizar a entrega original mesmo se a primeira concessão falhou.
4. IDs sintéticos dos testes foram ajustados à unicidade real por cobrança. A implementação não passou a aceitar a reutilização de um pagamento para compras diferentes.

## Evidências locais

- Funil, unitários e integração: **941 passaram, 24 pulados, zero falhas**, 227.458 asserções, 80 arquivos. Os casos SQL que exigem outras variáveis não são contados como executados por esse comando.
- Contrato aceito e concessão, runner descartável PostgreSQL: **14 passaram, zero falhas**, 102 asserções. Cobrem commit antes do HTTP financeiro controlado, replay após edição, imutabilidade e rollback conjunto. Não são uma transação real com a Efí.
- Fundação, Catálogo, Core, Gateway e webhook de Members, runner descartável: **245 passaram, 10 pulados, zero falhas**, 807 asserções, 34 arquivos. Inclui CLI real somente leitura, erro SQL 25006 ao tentar escrever pela conexão de auditoria e autenticação das rotas reais.
- Campo do Admin em DOM: **3 passaram, zero falhas**, 15 asserções. O preview isolado com CSS e fontes reais também foi conferido em Chromium, desktop e 390 px, sem overflow ou erros. Não substitui o E2E do Admin autenticado inteiro.
- Regressão Members anterior nesta mesma implementação: **1.320 passaram, um pulado, zero falhas**, 7.720 asserções, 155 arquivos. O skip requer o ambiente específico do teste Python de acknowledgements.
- Typechecks completos Core, Catálogo, Gateway, Members, Admin e Multiplayer (servidor e testes) passaram. Members e Admin foram executados com `NODE_OPTIONS=--max-old-space-size=8192`, o orçamento já prescrito pelo CI. Os ensaios anteriores de 4 GB esgotavam memória também na base; não foram contados como sucesso.
- Astro: **zero erros, zero avisos e 12 hints**, 476 arquivos. O build de servidor do funil terminou com sucesso; os avisos de anotação PURE do Zod no Rollup permanecem visíveis.
- Drizzle: nova geração sem diferenças e hashes preservados; journals e snapshots conferidos em Multiplayer, Members, Hub e Funil. Migrações geradas não foram editadas manualmente; guards estão em migrations customizadas próprias. Histórico Members exercitado até 0185; Funil até 0029.
- Biome verificou os 79 arquivos TypeScript/TSX próprios, sem erros ou avisos após formatação. `git diff --check` limpo.

Código do checkpoint: `d35e2c236`. Recibos detalhados estão em `.cache/mp12-*-final.log`, `mp12-members-types-ci-budget.log`, `mp12-funnel-types-verified.log` e `mp12-members-regression-first.log`.

## Próximos contratos e limites

MP-13 precisa vincular o ID do contrato aceito à prova financeira confiável, resolver o comprador a partir do contexto original e usar o ID de assinatura confirmado pelo evento. O `payment.paid` atual ainda não transporta esse ID de contrato. Não inferir uma origem a partir do último pagamento ou de uma assinatura mutável do lead. Renovações V2 devem usar períodos confirmados na fonte, não datas inventadas pelo consumidor.

A versão por fonte precisa avançar na mesma transação dos fatos financeiros e da outbox. A versão da assinatura sozinha não basta: um pagamento de ciclo pode mudar sem alterar o agregado pai. Inbox, projeção de intervalos e evento de mudança de direitos precisam ser atômicos no consumidor. Cancelar renovação preserva o período pago; estorno e revogação efetiva têm instante explícito e não retiram licenças independentes.

Não há extensão pública, salas utilizáveis ou ativação dos novos direitos neste checkpoint. A homologação Efí, o plano comercial com dados selecionados e o mapa legado aprovado permanecem pendentes. MP-09, MP-11 e MP-12 continuam abertos na matriz. A integração na raiz compartilhada ainda exige resolver o pré-requisito Hub documentado em MP-11, preservando as outras sessões e sem importar o corte institucional Auth.

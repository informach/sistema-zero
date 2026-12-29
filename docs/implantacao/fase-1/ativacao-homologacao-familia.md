# Ativação controlada da família em staging

Em 15/12/2026 o responsável pela homologação autorizou estender o ensaio até a ativação de teste das quatro ofertas gerais no staging, com Pagamentos exclusivamente em sandbox. A ativação de venda da P1-21 permanece pendente. O seed, a edição comum e a publicação de preços continuam sem ativar ofertas.

## Operação

1. Confira no Admin de staging os dois planos e os dois adicionais da fonte `proposta-2026-12-03-v8`. Verifique os três documentos fixados na [versão de teste](https://github.com/informach/sistema-zero/tree/f6502ad603fad7e7c57634385f50810c5af0c5aa/docs/implantacao/fase-1/homologacao-familia-2026-12). Cada oferta precisa estar em rascunho com revisão 1 publicada, garantia de sete dias e os dois aceites ativos de homologação.
2. Em sessão administrativa própria, leia `GET /api/catalog/family-prices/state` no Admin. Confira o identificador da revisão vigente de cada oferta. A operação administrativa é `POST /api/catalog/family-prices/activate-staging` com o campo `scope` igual a `homologation` e `revisionIds` contendo os quatro UUIDs de revisão distintos. Não use identificadores de produtos ou ofertas. A borda audita o pedido. O Admin consulta o ambiente do provedor antes de encaminhar a ação.
3. Confira as quatro ofertas e os dois produtos ativos. Uma repetição com as mesmas revisões devolve `replay` sem alterar versões. Simule as duas periodicidades e as opções de adicionais com dados fictícios. Nunca use cartão ou dados pessoais reais. O Payments recusa iniciar com provedor real no ambiente de staging identificado no Railway.

O Catálogo só habilita a operação no serviço de staging do projeto designado, com a chave comercial ligada e os termos de teste exatos. Alterações de preço, termos, documentos, versões ou vínculo do produto exigem nova qualificação. Não altere registros diretamente. Para interromper o ensaio, desligue a chave comercial no Funnel e no Catálogo de staging. Para retirar um preço, use a retirada com motivo no Admin. Revogar um aceite isolado não retira o preço. A operação de teste não reativa uma oferta editada ou retirada.

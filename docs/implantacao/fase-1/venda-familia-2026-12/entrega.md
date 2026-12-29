# Qualificação técnica da entrega do Sistema Zero Família

Em 29 de dezembro de 2026 a conferência para venda em produção abrangeu a revisão inicial das [quatro ofertas](precos.md) do Família e a versão `familia-checkout-2026-12-v1` dos [termos](https://sistemazero.com.br/familia/termos-2026-12-v1.txt).

## Evidência de integração

Na [execução de integração com PostgreSQL](https://github.com/informach/sistema-zero/actions/runs/52477155603/job/162365074172), as etapas 12 e 29 passaram para a revisão `4e2fee5e1d682c1e2d19e98f854a15e2cad3b10d`, integrada em `ecd24efe34a8032264a4f9675fe3c2adbb11c3f7`. A [definição das suítes](https://github.com/informach/sistema-zero/blob/ecd24efe34a8032264a4f9675fe3c2adbb11c3f7/.github/workflows/ci.yml) especifica as bases descartáveis e as verificações obrigatórias.

- O Catálogo validou os preços e as cotações familiares. Uma execução independente de preços e cotações em PostgreSQL concluiu 42 testes e 211 asserções.
- O Funil e o serviço de alunos exercitaram o pedido familiar com persistência real em base de teste. O conjunto inclui a autorização pela conta, o ciclo do pedido, a pausa, os avisos anuais e a saída antecipada.

## Limites da autorização

Cada base concede capacidade para dois perfis infantis. A vaga adicional depende do pagamento da base. O acesso anual tem termo final. O estorno deve encerrar apenas os direitos que dependem da compra estornada. A ativação exige que as revisões, os valores e o documento de contratação coincidam com o registro comercial.

Esta evidência qualifica a lógica da entrega. Os testes não realizaram uma cobrança real, nem comprovam a liquidação pelo provedor de pagamentos. A primeira transação real precisa ser acompanhada do pagamento à liberação do acesso.

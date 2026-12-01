# MP-13: conferência da captura original

01/12/2026. Bloco 2 da primeira entrega preparado e revisado. Não está ligado à criação de comprador ou concessão; não habilita consumidor nem encerra MP-13.

`verifyPurchasedFinancialCapture` recebe fonte, consumidor, contrato e captura inicial do contexto confiável do chamador. Clona essas entradas, o recibo comercial e a observação antes de qualquer hash assíncrono. Confere a fonte atual, hash, dono, lease original, referência da oferta comercial inteira e intervalo contratado. Não usa a captura mais recente ou um contador para escolher dinheiro.

O resultado distingue captura paga comprovada dentro desse protocolo de um motivo finito de conferência. Pendência, captura ausente, identidade nativa ausente, valor incompatível, ledger não confirmado, data ausente/futura, advertência aberta/futura, período recorrente ausente, conjunto indisponível e dinheiro numérico inseguro não passam como pagamento apto à primeira entrega. Cabeçalho de assinatura cancelada não elimina um período realmente pago. Um período futuro preserva suas datas; o resultado não concede acesso no presente.

O cupom vale somente para a captura inicial conhecida; ciclos posteriores exigem o preço recorrente integral congelado. Crédito aplicado à primeira cobrança ainda exige sua própria prova de financiamento, por isso permanece em conferência neste estágio. Um ciclo posterior pago integralmente mantém sua base financeira independente. Isso não encerra a conferência de crédito na normalização de toda a fonte.

Na revisão, o teste de uma linha PAID sem ID nativo falhou antes da correção: ela era classificada como paga. Depois da correção, produz `CAPTURE_IDENTITY_UNAVAILABLE`. Não se afirmou ocorrência em produção. Leitura de um dado histórico não é homologação do provedor nem classificação automática de todo legado.

Verificação: 22 testes direcionados passaram, zero falhas, 38 asserções. Regressão Core/commerce e Funil: 1.039 passaram, 25 pulados, zero falhas em 91 arquivos. Tipos completos de Core passaram; Astro, 485 arquivos, zero erros/avisos e doze sugestões. Biome e whitespace passaram. Recibos `.cache/mp13-purchased-capture-{assessment-final,core-funnel-final,core-types-final,funnel-types,missing-identity-red}.log`.

O chamador ainda deve realizar a consulta real antes de Auth e uma nova depois, conferir o comprador original e usar a unidade financeira de Members com seu lease até o commit. A própria função não autentica rede, resolve conta, cria comprador, envia cobrança ou concede acesso. Essas ligações são os blocos seguintes. Sem deploy, migration, variável nova ou dados reais alterados.

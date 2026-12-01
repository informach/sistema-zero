# Visitante derivado do Mural

Pré-requisito do recibo de reconciliação e dos leitores efetivos. Preservar as regras reais encontradas em `permanentMuralVisitorGrant`, sem inventar uma compra para o produto sentinela.

## Regras conferidas

Na compra de prazo fixo que inclui o Mural completo como item, existe visita permanente do mesmo público. Na assinatura, essa regra existe somente para Kids. O visitante é gravado no instante original da concessão, junto do acesso pleno; a prioridade do acesso pleno faz a visita aparecer como continuidade depois do prazo. Não deslocar a concessão para um prazo futuro inventado.

O recibo do visitante usa fonte física `payment`. Na assinatura, seu idempotency key aponta explicitamente para a assinatura, mas o sourceId físico é a cobrança que originou a concessão. A projeção deve conservar essa origem e referenciar a cabeça financeira da assinatura, sem cadastrar outro contrato comercial nem tratar a cobrança como nova venda independente. Selecionar a cobrança pelo id já gravado no recibo, nunca por posição de array ou ordinal presumido.

Parar a renovação não apaga o bônus permanente. O estorno da cobrança de origem corta o bônus no instante confirmado; estorno de outra cobrança não o substitui. A auditoria própria do visitante pode suspender ou estender sua licença, independentemente da matrícula plena. Um conjunto financeiro indisponível não autoriza presumir a captura ausente ou dinheiro zero. Visita não fornece hospedagem, inclusive depois de extensão manual.

## Sequência e revisão

1. [x] Compartilhar a conferência de liquidação por captura, preservando a ordem e os motivos atuais do cálculo financeiro. Período de faturamento continua necessário para dinheiro de hospedagem, mas não deve ser convertido em prazo do bônus permanente.
2. [x] Implementar o cálculo puro da visita a partir da cobrança de origem, instante original do recibo, conjunto financeiro real e auditoria própria. Separar seu tipo da cobertura monetária. Ensaiar cancelamento, origem/outra cobrança, estorno sem data, revisão do provedor, período futuro, suspensão/restauração e manual independente.
3. [ ] Acrescentar vínculo de derivação explícito e imutável à proposta: público, fonte financeira pai, matrícula âncora e hash do snapshot original. Recibos comuns e hashes históricos sem o campo permanecem iguais. Avançar o normalizador de acesso para V2 e manter leitura íntegra de snapshots históricos V1 para reconciliação, sem aceitar um produtor antigo em novas escritas.
4. [ ] Validar a derivação contra o contrato cumprido, a matrícula plena original, a regra do público, o recibo sentinela exato e o idempotency key. Gerar migration customizada para as novas guards; não reescrever a 0201. Uma origem desconhecida não cria permissão financeira positiva.
5. [ ] Incluir o visitante recorrente na leitura limitada da fonte, mesmo com fonte física da cobrança. Gravar sua cabeça apontando para a fonte financeira pai. O armazenamento continua limitando conta, fonte, definições e períodos; não permitir que a exceção mova outra matrícula entre fontes.
6. [ ] Ensaiar com PostgreSQL e fluxos reais: Kids/adulto fixos, Kids recorrente, ausência da regra no adulto recorrente, fim do prazo pleno, cancelamento, estorno da origem/de outra cobrança, auditoria própria, conta excluída, origem trocada e concorrência. Só depois ativar a exigência de recibo para toda matrícula de uma fonte cumprida.

O componente não consulta catálogo atual para reconstruir o benefício. A âncora é um item da oferta congelada que inclui o Mural pleno, com dono e contrato reais. A política da visita é a vitalícia explicitamente registrada no recibo sentinela, sem tomar a carência comercial da assinatura como hospedagem ou como condição nova do bônus.

Revisão dos itens 1/2: 172 testes de domínio, 134 SQL e 3.011 testes completos de Members passaram. Tipos completos de Members e dos testes de Multiplayer passaram. A origem é procurada pelo id exato; uma cobrança posterior ou a parada da renovação não substituem esse recibo. O início respeita o maior entre pagamento real e instante registrado da concessão. As resoluções nativas conservam as regras existentes: marca manual só volta a pagamento mediante prova real; contestação/aviso de estorno só fecham com o estorno integral comprovado. Persistência/guards da derivação ainda pendentes.

# MP-13: recuperação da inicial comprovada

01/12/2026. Bloco 4 do plano de identidade inicial concluído e revisado. A conferência consolidada do bloco 5 ainda é obrigatória. Não encerra MP-13 nem habilita a recepção financeira de Members.

Quando falta a fonte inicial no Funil, o aviso agora é apenas um localizador. A recuperação consulta a fonte atual, exige o consumidor atestado na resposta e confere dono, fonte, contrato comercial original, intervalo e lease. Na assinatura, preenche a inicial com o ID comprovado no cabeçalho; registra o ciclo avisado separadamente quando é outro. Sem esse papel, responde 503 antes de preencher a inicial, criar comprador, conceder, enviar boas-vindas ou contabilizar cupom.

A revisão reproduziu o mesmo risco na compra avulsa: um aviso que citava outro contrato podia ocupar o vínculo imutável antes de a entrega recusá-lo. A consulta prévia também protege esse caso. Identidades já ligadas não são substituídas. O consumidor esperado é capturado do contexto antes das esperas, nunca escolhido pela resposta JSON.

Consultar para correlacionar não substitui as duas consultas da entrega. Na recuperação sem fonte conhecida são três leituras: correlação, conferência atual antes de Auth e nova conferência depois. Pagamento estornado entre as primeiras duas não cria comprador. No caminho já ligado, continuam as duas consultas da entrega, com o lease de cada prova preservado.

O teste positivo fora de ordem também reproduziu ausência de boas-vindas quando o primeiro acesso vinha do ciclo posterior. A notificação usa agora o comprador/contato congelados e o mecanismo existente de envio único, sem depender do espelho do lead. A posição da inicial, o preço cheio do ciclo posterior e o cupom só da inicial permanecem separados. Falha ao gravar a fatura posterior deixa a inicial correta e retoma sem promover o aviso ao papel dela.

Verificação:

- Matriz de recuperação/composição: 52 passaram, zero falhas, 385 asserções. Papel desconhecido, peer ausente/incorreto, contrato errado, prova vencida, avisos fora de ordem com e sem desconto, falha parcial, replay, cupom inicial, boas-vindas, estorno entre consultas e composição real da rota autenticada.
- Core/commerce e Funil completos: 1.089 passaram, 25 pulados, zero falhas, 228.215 asserções em 91 arquivos.
- PostgreSQL descartável do Funil: sete passaram, zero falhas, 57 asserções.
- Astro: 487 arquivos, zero erros/avisos e 12 sugestões. Biome dos cinco arquivos e whitespace passaram.

Os vermelhos de ordem inicial, vínculo da avulsa e boas-vindas foram observados antes da correção correspondente. Os testes de aplicação usam autoridade financeira controlada e os testes de composição usam a factory real; não constituem homologação bancária, Auth real ou primeira concessão transacional de Members. Recibos `.cache/mp13-{initial-capture-order-red,oneoff-correlation-poison-red,later-first-welcome-red,initial-order-composition-reviewed,initial-order-core-funnel-regression,initial-order-funnel-sql,initial-order-funnel-types}.log`. Sem migration nova neste bloco, publicação ou operação financeira real.

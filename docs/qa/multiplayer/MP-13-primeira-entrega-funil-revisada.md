# MP-13: revisão da primeira entrega no Funil

01/12/2026. Conclui o plano de identidade inicial e o bloco 3 do plano da primeira entrega. O consumidor financeiro público continua 503. Gateway/receiver de Members, primeira concessão transacional, cursos, fontes manuais/legadas, financiamento e homologação integrada continuam pendentes. MP-13 e a extensão completa não estão concluídos ou publicados.

O recibo comercial original permanece separado do contrato de entrega de Members. Webhook, confirmação imediata, polling e mini checkout usam a entrega qualificada. Fonte e inicial são conferidas antes de um vínculo desconhecido; conta vem do contato congelado e seu binding não muda; a leitura antes de Auth não é reaproveitada depois. O grant transporta apenas recibo original e referência atual, com identidade da entrega por evento financeiro. Os passos de inscrições/troca e a notificação continuam presentes.

A revisão cobriu bypass do polling, confiança indevida em aviso/captura sem papel inicial, corrupção do vínculo de compra avulsa e boas-vindas ausentes quando o primeiro acesso vinha de ciclo posterior. Os testes vermelhos foram observados e as correções revisadas. Estado sem prova, dinheiro revisto/estornado, lease vencido, fonte de outro contrato e consumidor incorreto não criam/concedem por fallback. O preço do ciclo posterior e o cupom inicial não dependem de qual aviso chegou antes.

Evidência consolidada final:

- Core/commerce, Payments e Funil juntos: **1.848 passaram, 407 pulados, zero falhas**, 230.999 asserções em 171 arquivos. Os pulados incluem suites SQL opt-in e não foram contabilizados como aprovados.
- PostgreSQL completo de Payments, com as migrations finais: **331 passaram, cinco pulados, zero falhas**, 1.846 asserções. PostgreSQL do contrato/faturas do Funil: **sete passaram, zero falhas**, 57 asserções. Bancos criados/removidos pelo harness descartável verificado.
- Matriz do Funil: **52 passaram**, incluindo a composição real da rota autenticada. Tipos completos Core/Payments e Astro passaram; Astro verificou 487 arquivos, zero erros/avisos e 12 sugestões. Biome/whitespace dos arquivos alterados passaram.

Recibo consolidado `.cache/mp13-initial-identity-consolidated.log`; demais logs e limites nos recibos da identidade inicial, produtores, projeção e recuperação. As fixtures não homologam Auth real, banco externo, consumo público ou o commit dos direitos de Members. Não usar esse checkpoint como autorização técnica para promover o lote incompleto. Próximo bloco: rota paga e recepção autenticada de Members, mantendo as credenciais/rotas existentes.

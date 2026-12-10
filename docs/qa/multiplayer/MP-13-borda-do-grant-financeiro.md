# MP-13: borda do grant financeiro

Checkpoint 2 do plano de recepção, em 01/12/2026. A rota paga existente aceita somente o consumidor HMAC `funnel`, re-assina os bytes com o consumidor real de Payments e injeta esse consumidor em contexto separado do corpo. Headers reservados fornecidos pelo chamador são removidos. O token interno existente de Members é injetado quando configurado, como nas outras rotas; sua ausência local não quebra o boot legado. A entrada financeira de Members ainda precisa exigir a credencial e recusar configuração incompleta.

O teto da rota é o contrato completo de 148 KiB. O teste de integração usa a aplicação real do Gateway e confere HMAC de entrada e de saída, delivery id, identidade financeira, token sobrescrito, caminho adulterado, consumidores indevidos e limite por bytes UTF-8, incluindo corpo exatamente no teto. A rota manual permanece restrita a indicações/instituições.

Revisão: 402 testes passaram, dois SQL/externos foram ignorados conforme suas condições existentes, zero falhas, 3.984 verificações, 52 arquivos. Tipos Gateway passaram; Biome passou nos três arquivos alterados. A primeira regressão revelou que a injeção de token vazio quebrava a configuração local; a correção conserva a opcionalidade local existente, sem token fictício e sem relaxar o HMAC. Nenhum deploy ou alteração de ambiente ocorreu. Bloco 4 e MP-13 seguem abertos.

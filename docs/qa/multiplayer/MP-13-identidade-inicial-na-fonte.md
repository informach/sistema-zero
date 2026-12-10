# MP-13: identidade inicial na fonte financeira

01/12/2026. Bloco 3 do plano de identidade inicial concluído e revisado. O binding do Funil ainda precisa usar esse fato antes de gravar sua inicial. Seu teste fora de ordem permanece vermelho nesse ponto; não encerrar a primeira entrega nem publicar o lote parcial.

O fato opcional `initialPaymentId` só aparece em fonte recorrente com vínculo local durável, cuja posse nativa é conferida antes do diagnóstico de capacidade. Não é inferido de posição, data, contador ou aviso. O filho pode estar PENDING e fora do conjunto de capturas pagas. Mesmo sob CAPTURE_LIMIT, o cabeçalho conserva a identidade conhecida e o conjunto pago continua indisponível, sem truncamento.

Ausência não acrescenta default e conserva a serialização/hash históricos. Null, ID inválido e identidade inicial em fonte avulsa são recusados. A conferência comercial retorna INITIAL_CAPTURE_UNAVAILABLE quando falta a autoridade; uma identidade declarada que diverge da original é conflito. Um ciclo posterior integralmente pago conserva sua base financeira própria, mesmo se a inicial está pendente; desconto continua exclusivo da inicial.

O guard customizado 0044 exige que a cabeça atual concorde com a referência real no pai. Escritor antigo não consegue gravar o vínculo e deixar a cabeça sem ele. A cabeça também não pode inventá-lo num pai sem vínculo. Não foram reescritos snapshots ou dados históricos.

A suíte completa reproduziu uma fila de trigger desnecessária em linhas antigas sem papel inicial, interferindo num teste que simula a migration de unicidade. A conferência do pai foi limitada ao vínculo conhecido, que o guard anterior proíbe remover; a conferência de snapshots permanece para todos. Testes negativos próprios confirmam que um snapshot não inventa papel na linha desconhecida. Nenhuma guarda foi desativada.

Verificação:

- Core/commerce: 64 passaram, zero falhas, 241 asserções. Inclui hashes antigos, ausência/null/avulsa, papel inicial pendente, ciclo posterior e identidade divergente.
- Fonte financeira e binding em PostgreSQL: 52 passaram, zero falhas, 342 asserções, antes da revisão de escopo do trigger. A matriz de criação/migration e binding após a revisão: 49 passaram, zero falhas, 360 asserções.
- PostgreSQL completo final: 331 passaram, cinco pulados, zero falhas, 1.846 asserções em 23 arquivos.
- Payments sem opt-in de banco: 759 passaram, 381 pulados, zero falhas, 2.784 asserções em 80 arquivos.
- Tipos completos de Core e Payments passaram; Astro conferiu 487 arquivos, zero erros/avisos e 12 sugestões. Biome dos sete arquivos TypeScript e whitespace passaram.

As fixtures do Funil declaram separadamente a identidade original conhecida na criação, sem derivá-la do aviso ou do ciclo capturado. Sua ligação fora de ordem ainda é o bloco 4, e a regressão atual registra explicitamente essa pendência. Recibos `.cache/mp13-initial-role-{qualification-red,core-reviewed,head-red,sql-reviewed,sql-migration-reviewed,sql-suite-reviewed,payments-regression,core-types,payments-types-final,funnel-types}.log`. Sem publicação ou efeito bancário real.

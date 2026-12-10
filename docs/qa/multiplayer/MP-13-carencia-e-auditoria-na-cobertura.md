# MP-13: carência e auditoria na cobertura

Checkpoint do cálculo de acesso, em 01/12/2026. A licença de curso agora atravessa a mesma interpretação validada da auditoria, conservando saída própria `licensed`, separada de `financial`. A carência original é aplicada antes do corte administrativo; revogar durante esses dias fecha o acesso no instante real, e restaurar não revive períodos comprados antes do bloqueio. A liberação manual auditada conserva sua própria janela mesmo com dinheiro ou política comercial em revisão.

A álgebra de períodos por captura foi extraída para compartilhar os cortes e a ordem entre Payments/Admin, sem duplicar esse algoritmo. O caminho financeiro anterior mantém seu formato e semântica. Só os três avisos nativos identificados continuam permitindo coexistência com outras capturas comprovadas; um código desconhecido não relaxa a incerteza. Os normalizadores verificam o vínculo da fonte e o histórico antes de chamar a álgebra, que não fornece autorização por si só.

Revisão: 141 testes de domínio passaram, zero falhas, 5.554 verificações em 13 arquivos. A matriz SQL de primeira entrega, inbox, fontes, Admin e execução passou em 68 testes, zero falhas, 335 verificações em dois arquivos. Tipos completos de Members e Biome passaram. Os seis casos novos cobrem corte na carência, restauração sem dinheiro antigo, extensão independente, união licenciada sem alterar a lacuna financeira, vínculo/auditoria inválidos e estorno combinado com suspensão.

Persistência e leitores ainda não usam essas novas saídas. O evento financeiro público continua em 503 e MP-13 permanece aberto. Nenhuma publicação ou alteração em ambientes externos.

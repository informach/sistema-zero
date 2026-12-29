# MP-13: domínio do visitante derivado

Checkpoint dos itens 1/2 do plano do visitante, em 01/12/2026. A conferência de liquidação de uma captura foi compartilhada sem mudar a ordem das recusas do cálculo monetário. Esse cálculo continua exigindo período confirmado para assinatura e conserva sua interface e seus motivos anteriores. O novo cálculo do bônus tem tipo próprio `derived-mural-visitor`, que não fornece cobertura de hospedagem.

O bônus usa a cobrança gravada no recibo original e não escolhe a primeira ou última captura do array. Compra fixa Kids/adulto e assinatura Kids preservam as regras existentes. Parada de renovação, fim do ciclo ou estorno de outra cobrança não apagam o bônus. O estorno comprovado da origem encerra a visita no instante real, inclusive quando ocorre depois do fim do período faturado. Ausência de data, dinheiro indisponível, origem ausente ou ledger não confirmado mantêm revisão. Um estorno anterior à concessão atrasada é zero conhecido, separado dessa incerteza.

O início é o maior entre pagamento real e concessão registrada. A auditoria própria corta o bônus; restaurar não revive a captura antiga, mas produz a janela manual solicitada. Essa janela continua representável quando a evidência monetária fica indisponível. Os três avisos nativos foram ensaiados com as resoluções permitidas pelo contrato existente, sem afrouxar contestação ou estorno para pagamento.

Verificação: 172 testes de domínio passaram, zero falhas, 5.679 verificações em 16 arquivos. Regressão SQL: 134 testes, zero falhas, 1.053 verificações em cinco arquivos. Members completo: 3.011 passaram, 844 ignorados, zero falhas, 27.089 verificações em 443 arquivos. Tipos completos de Members e dos testes de Multiplayer, Biome e `git diff --check` passaram.

Os onze casos novos incluem Kids/adulto fixos, Kids recorrente, vínculo de origem exato, cancelamento, outro ciclo estornado, período futuro, pagamento/concessão em instantes diferentes, desconhecimento e zero, fonte trocada, política inválida, adulto recorrente proibido, auditoria própria e os três avisos nativos. O dado calculado é uma cópia congelada e não autentica um corpo nem valida a oferta por si só.

O vínculo à matrícula âncora, a compatibilidade dos snapshots históricos e as guards transacionais ainda precisam ser ligados ao escritor. O visitante continua sem hospedagem. MP-13 permanece aberto; nenhuma publicação ou alteração em ambiente real.

# MP-13: cobertura de cursos no domínio

Checkpoint 1 do plano de cobertura dos acessos, em 01/12/2026. O domínio agora compõe a cobertura financeira por matrícula e a cobertura administrativa independente, conferindo uma única vez o escopo e o histórico da auditoria para as duas autoridades. Reutiliza os cálculos de capturas, lacunas, suspensão e intenção administrativa existentes; o formato retornado pela API financeira anterior permanece igual.

O resultado não depende de benefícios de hospedagem. Prova monetária indisponível mantém o financeiro em revisão, mas uma extensão manual com auditoria válida conserva apenas o prazo realmente solicitado. Restauração não revive dinheiro anterior à suspensão. Um histórico que começa já revogado não prova a ordem do dinheiro anterior, mas pode comprovar uma restauração explícita posterior. Datas futuras e lacunas permanecem nos intervalos; hash, conta/fonte/escopo trocados e ações futuras não fornecem nenhuma autoridade.

A fixture de domínio foi extraída para compartilhar os mesmos agregados e registros com hashes reais entre os testes antigos e novos. Não há mock de dinheiro normalizado substituindo os cálculos sob teste. A composição é pura e não concede acesso nem transforma o resultado em autorização por si só.

Revisão: 115 testes de domínio passaram, zero falhas, 5.467 verificações em nove arquivos. A regressão SQL da primeira concessão/inbox passou em 67 testes, zero falhas, 327 verificações em dois arquivos, com o receptor HTTP já composto. Tipos completos de Members e Biome passaram. A checagem de tipos também impediu uma mutação de campo readonly em teste; a alteração da entrada foi feita substituindo o registro, conservando sua imutabilidade declarada.

Persistência, projeção e uso pelos leitores ainda estão pendentes. Nenhum reader foi alterado, nenhum evento público habilitado e nenhum serviço publicado. MP-13 continua aberto.

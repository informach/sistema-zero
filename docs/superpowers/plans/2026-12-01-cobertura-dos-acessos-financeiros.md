# Cobertura dos acessos financeiros de cursos e ferramentas

Continuação dos blocos 5/6 da primeira entrega. A entrada paga e a primeira concessão estão compostas e revisadas. O evento público financeiro continua fechado até concluir a reconciliação dos acessos, autoridade histórica e crédito. Não publicar este lote parcial.

## Problema a resolver

As matrículas correntes guardam um status e um prazo, mas fatos financeiros podem conter vários períodos com lacunas. Um único prazo máximo não representa essa cobertura. A normalização atual de hospedagem já respeita as lacunas e a auditoria, porém ausência explícita de hospedagem produz intervalos vazios; esses intervalos não podem ser reutilizados para negar um curso comprado. Os dois direitos precisam compartilhar a evidência de cobertura sem confundir seus benefícios.

A consulta de matrículas ativas em `entitlement.repository.ts`, leitores SQL diretos e modelos de acesso precisam de levantamento conjunto. Não mudar globalmente `EntitlementAggregate.isActiveAt` para contornar esta tarefa. Preservar os snapshots originais e distinguir estado persistido, autoridade auditada e acesso efetivo. Um modelo de leitura efetivo não pode ser entregue inadvertidamente a um escritor de agregados.

## Sequência e revisões

1. [x] Compor no domínio a cobertura financeira por matrícula com a autoridade administrativa independente, reutilizando os normalizadores de capturas e de auditoria existentes. Nenhum benefício fictício de hospedagem. Falha ou ausência de prova monetária não apaga uma extensão manual auditada; auditoria inválida não fornece autoridade. Testar lacunas, suspensão/restauração, datas futuras, primeiro histórico revogado, dinheiro incerto e escopo trocado.
2. [x] Levantar os leitores de acesso, agregações administrativas e escritores reais. Definir um modelo persistido limitado, versionado e independente para a cobertura efetiva por matrícula, com dependências da cabeça financeira/contrato e da auditoria. Uma cabeça financeira registrada sem projeção correspondente não pode cair na leitura legada positiva. Financeiro e manual mantêm dependências próprias para uma alteração monetária não invalidar uma liberação manual real.
3. [x] Gerar migrations com Drizzle, acrescentar armazenamento e guards de identidade/versão/dependências. Não reescrever migrações antigas. Preservar autoridade de exclusão e impedir regressão/escrita antiga positiva. Conferir limites em bytes e quantidade antes de materializar históricos, usando orçamento existente e rollback conjunto.
4. [x] Compor a normalização de cursos e hospedagem na mesma unidade financeira e na reação administrativa. Reutilizar a conferência do contrato/linhas/histórico para os dois direitos. Renomear a operação interna se necessário; não introduzir uma via paralela de escrita ou um alias que esconda efeitos. Conservar a prova financeira original até o commit.
5. [ ] Aplicar a cobertura efetiva nos leitores locais relevantes, inclusive ferramentas e concessões que consultam SQL diretamente, com predicados/modelos de leitura compartilhados. Respeitar início futuro e lacunas por relógio, sem depender de job para fechar/reabrir o acesso. Rever métricas administrativas e distinguir o estado persistido da permissão corrente. Não inventar contrato ou prazo histórico no retorno.
6. [x] Tratar o visitante derivado do Mural pela regra explícita original: acesso depois do prazo comercial, sem hospedagem e sem promover esse benefício a uma compra independente. Conferir estorno, suspensão e extensão próprias desse recibo. Conservar presentes/manuais/licenças independentes.
7. [ ] Integrar a recuperação e o consumidor financeiro para zero, pendência e novas versões, sem criar conta a partir de falta de pagamento. Exigir autoridade original auditada nos caminhos históricos/manuais e impedir downgrade de uma compra nova para o grant legado. Só habilitar o evento público após revisar o consumidor completo e o financiamento com crédito previsto no bloco 7 principal.
8. [ ] Revisar com PostgreSQL/Redis e HTTP/HMAC reais, dois executores, queda/reentrega, fontes independentes, Admin concorrente, contas excluídas e falhas entre projeção/outbox/commit. Conferir custos e limites dos leitores. Atualizar os planos e o recibo; MP-13 só fecha após os demais aceites e a matriz integrada final.

## Autoridade e leitura

Guardar períodos financeiros e administrativos com suas provas distintas, sem converter dinheiro incerto em prazo e sem transformar o prazo resultante de uma matrícula em uma nova autorização manual. A leitura precisa conferir a atualidade dos ponteiros de que depende; cobertura ausente, adulterada ou antiga não fornece uma permissão. A implantação futura exige readers compatíveis antes dos escritores e uma retomada explícita das fontes já registradas, nunca um fallback positivo silencioso.

Visitante derivado concluído e revisado no plano específico de 01/12: normalizador V2, vínculo físico/pai explícito, guard SQL da âncora/origem, reação administrativa e 148 ensaios SQL passando. A exigência de reconciliação de todos os writers foi concluída no checkpoint seguinte; leitores, autoridade histórica e consumidor continuam pendentes.

Os itens 3/4 foram concluídos com o recibo de reconciliação e suas guards, após a revisão da matriz SQL e dos writers reais. Próximo: item 5, leitores efetivos e métricas, conservando a autoridade manual independente e negando fallback positivo quando uma fonte registrada não tiver projeção correspondente.

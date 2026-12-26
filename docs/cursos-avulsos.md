# Acesso aos cursos avulsos

Atualizado na preparação do Família em 25/12/2026. A operação retroativa de produção continua pendente. Ver [revisão e roteiro de promoção](familia-promocao.md).

## Decisão comercial de 24/12/2026 para Kids e Família

A assinatura familiar mensal ou anual inclui o catálogo do Kids e os cursos de responsáveis.
Cada pessoa usa seu perfil. As faixas etárias, as vagas do plano, as permissões de publicação
e os controles do responsável continuam valendo. Não há venda separada de curso infantil ou
biblioteca. A Escola continua fora desta oferta. A linha Pro independente não foi modificada.

O Família vende cursos individuais para adultos, com acesso por seis meses de
calendário. Esses cursos também são cadastrados no público Kids. A lista editorial
`FAMILY_STANDALONE_COURSES`, o SKU e o curso entregue precisam corresponder. Uma concessão manual da
oferta completa Kids dá direito às bibliotecas durante a vigência, inclusive para famílias
anteriores à entrega do catálogo digital. Vencimento ou revogação anterior encerra a cobertura.
Não gerar licenças avulsas para substituir a assinatura.

Em staging, os links comerciais antigos do Funil levam a `/kids/familia` ou à assinatura na conta.
O Catálogo recusa cotações de curso infantil e de biblioteca, inclusive a reserva de uma
cotação de biblioteca anterior. Uma repetição do mesmo pedido já reservado não cria cobrança.
Termos, recibos, presentes, histórico e eventos de pagamentos já iniciados permanecem separados.

### Antes de promover

- Verificar que a porta familiar, as duas condições de assinatura, os termos de cada oferta
  e os checkouts dos cursos de responsáveis estão ativos. Confirmar que o funil está com
  `FAMILY_COMMERCE_ENABLED` ligado antes de direcionar tráfego ao pacote.
- Testar links antigos, cotação direta com e sem cupom, recusa de nova reserva, pagamento
  de responsável, renovação e fim da cobertura no mapa. Conferir campanhas e mensagens.
- Não executar limpeza histórica por causa da retirada da vitrine. Conferir separadamente
  a operação de seis meses abaixo. Nenhuma alteração de produção foi autorizada nesta rodada.

## Duração das compras avulsas existentes e das que continuam à venda

- A vigência de cada curso avulso pago é o prazo contratado, limitado a **seis meses de calendário**. Uma compra anterior de 30 dias mantém 30 dias. Uma de 12 meses fica com seis. Um contrato vitalício exige a revisão indicada abaixo antes da redução. O teto vale para o item principal, com ou sem cupom. O prazo começa na liberação após a aprovação do pagamento. Uma renovação antecipada que já tenha início diferido respeita esse início.
- Some seis meses em UTC, preservando a hora e usando o último dia do mês se necessário. Por exemplo, 31/08/2027 às 15h UTC vence em 29/02/2028 às 15h UTC. No instante do vencimento a compra deixa de dar acesso. O prazo independe do primeiro login e da data da migração.
- A assinatura mensal ou anual dá acesso ao catálogo completo do plano enquanto estiver ativa, respeitados perfil e público. Ter os dois direitos mantém o acesso se qualquer um estiver válido. Cancelar uma assinatura não encerra uma compra ainda válida. O relógio da compra continua correndo durante a assinatura.
- Cortesias, presentes de campanha, licenças administrativas ou escolares, adicionais, ferramentas e benefícios permanentes têm regras próprias. Não transformar presentes em venda nem alterar a validade de itens independentes no mesmo pedido. Preservar progresso, certificados, projetos, tentativas, consentimentos e comprovantes.
- O prazo de venda fica em `@sistemazero/core/course/standalone`. O Catálogo confere criação, alteração e cotação. A migração `0021_course_term` corrige as ofertas comerciais. Os identificadores históricos que mencionam um ano ou trinta dias permanecem válidos como endereços. O prazo efetivo vem da política.
- O Members resolve a vigência por matrícula. A migração do Catálogo **não altera as matrículas existentes**. O ajuste retroativo tem de ser controlado e conferido separadamente. Manter o registro original da cobrança, a política congelada e a versão de termos aceita.

## Checklist da primeira promoção para produção

- [ ] Identificar o responsável, a revisão da entrega e o ponto de restauração. Inventariar por ambiente as ofertas, pedidos pendentes, pagamentos confirmados, reembolsos, assinaturas, cortesias e matrículas. Registrar quantidades agregadas, sem expor dados de alunos.
- [ ] Revisar os termos efetivamente aceitos e a comunicação aos compradores antes de reduzir prazo. Há versões anteriores que asseguravam expressamente a manutenção do acesso vitalício, inclusive no Desafio Kids. A decisão de produto não altera o aceite passado. Submeter esses casos à revisão jurídica e definir o tratamento e o aviso aplicáveis antes da execução.
- [ ] Em leitura, associar a matrícula de curso ao pagamento avulso, produto principal e oferta. Excluir outras origens, compras institucionais, assinaturas, brindes, revogações e estornos. Separar dados ambíguos para conferência. Calcular a diferença em relação ao prazo atual e quantas matrículas já venceriam. Conferir renovações empilhadas pela data de início de cada período.
- [ ] Conferir direitos já projetados em famílias e perfis. Reconciliar a projeção com a versão da fonte e seu novo vencimento pelo fluxo do Members. Uma mudança isolada de versão pode invalidar o vínculo. Não reativar matrícula encerrada nem sobrescrever outra concessão.
- [ ] Publicar Catálogo, Admin, Funil e Members de forma coordenada. Conferir preços, cupons, página de venda, checkout, termos versionados, confirmação, e-mails, data exibida, crédito do curso e renovação. Se a oferta ainda divergir do contrato, suspender a venda até a conciliação.
- [ ] Aplicar a correção histórica autorizada em lotes identificáveis com pré-condições, contagem esperada e controle de versão. Conservar recibo de antes e depois em local protegido. Reexecutar a prévia e verificar que não há novas alterações. Revisar cobranças em trânsito.
- [ ] Validar acesso imediatamente antes e no instante do término, mês curto, ano bissexto, recompra, cancelamento, assinatura ativa com curso vencido e o inverso. Conferir o acesso pelo aluno e pelo responsável. Registrar a conciliação e a comunicação efetuada.
- [ ] Em caso de divergência, interromper os lotes, restaurar somente as linhas do recibo que ainda coincidam com a versão aplicada e reconciliar as projeções. Reverter apenas o código não desfaz uma migração de dados.

Registrar as evidências da promoção em um recibo próprio. O recibo de homologação não autoriza nem comprova a execução em produção.

## Onde decidir cada coisa

- O catálogo de vendas individuais está em `core/course/family-standalone-courses`. A presença de um curso nessa lista permite apresentar sua oferta e sua capa pública. Para vender, o Catálogo ainda confere o produto, a entrega e o prazo com `hasStandaloneCourseTerm`.
- O Members calcula acesso com a matrícula e o vínculo vigente com a família. O término da assinatura preserva a matrícula individual que ainda está no prazo. A origem do registro em Kids apenas seleciona o serviço de leitura. Os identificadores antigos permanecem nos contratos existentes.
- O Aprender usa o acesso efetivo e o progresso. Em caso de falha parcial, mostra a fonte disponível. O tempo contratado e o preço aparecem na decisão de compra e na consulta da compra. Os cursos não têm aula demonstrativa.
- Cada novo curso avulso precisa de uma arte de divulgação JPEG de 1200 × 630 em `packages/familia/public/previas/cursos/<slug>.jpg`. O login permite a prévia pública só para cursos reconhecidos. Verificar o título e a imagem sem sessão, o retorno ao curso com sessão e o destino de uma conta sem acesso.

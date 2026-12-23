# Acesso aos cursos avulsos

Decisão de produto de 23/12/2026. Escopo de aplicação nesta rodada **somente staging**. A operação retroativa de produção continua pendente.

## Qual acesso vale

- Toda compra avulsa paga de um curso, anterior ou nova, dá **seis meses de calendário**. Vale também para cursos de responsáveis, Kids e adultos, com ou sem cupom. O prazo começa na liberação após a aprovação do pagamento. Uma renovação antecipada que já tenha início diferido respeita esse início.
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

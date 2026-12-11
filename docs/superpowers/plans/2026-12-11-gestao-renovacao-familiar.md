# Gestão da renovação pelos dois adultos

F47 da revisão integral. Fonte: proposta completa, capítulo7, «Compras e assinatura».
Ambos os adultos administram o pacote e cancelam a renovação, com confirmação e aviso aos dois.
Novo pagamento depende de aceite de quem contrata. Cartão, dados fiscais e compras pessoais
continuam restritos ao titular. A instrução do usuário autoriza corrigir as lacunas encontradas;
esta correção não altera os preços nem cria regras comerciais adicionais.

## Desenho

O Funil possui o contrato familiar aceito, seus componentes, cobranças e fontes entregues.
O Auth possui a sessão regular e a permissão financeira atual, independente da guarda.
O Payments continua sendo o único executor do cancelamento perante a operadora.

A conta recebe uma projeção familiar privada e paginada, sem usar «minhas assinaturas» do
comprador. A confirmação referencia um contrato mostrado, mantém uma operação idempotente
e registra a autoridade atual antes de criar a intenção durável. O ciclo retoma essa intenção
sem inventar um comprador nem repetir novas compras. Os dois adultos atuais recebem aviso
idempotente; falha no aviso permanece na fila, sem desfazer o cancelamento solicitado.

Alternativas descartadas: ampliar o filtro por e-mail em Payments exporia dados privados;
usar a guarda como autoridade financeira confundiria propósitos; cancelar diretamente no
provedor pelo BFF duplicaria o executor e perderia seus mecanismos de reconciliação.

## Restrições

- Sessão própria regular, SID documental, origem, corpo limitado e confirmação de identidade
  recente nas ações sensíveis; perfil infantil, suporte e desktop não administram cobrança.
- Autoridade financeira atual `manage_billing`; janela original de2s, sem HTTP sob locks.
- Somente o pedido familiar aceito e sua cobrança original autorizam o cancelamento interno.
  Nunca aceitar subscriptionId arbitrário enviado pelo navegador como prova de propriedade.
- Acesso preservado até o período pago; cancelar não estorna nem retira guarda ou autoria.
- Tabelas e migrations oficiais; nenhum backfill inventado, nenhum lançamento em produção.
- Consultas e RPC em lote, páginas limitadas e fila com lease/CAS entre réplicas.
- Estados desconhecidos permanecem indisponíveis/em conferência, sem declarar sucesso falso.

## Execução

1. [ ] Contratos Core para página familiar, comando confirmado e recibo mínimo, sem cartão,
   identificadores da operadora, e-mail ou metadata financeira. Testes de fronteira estrita.
2. [ ] Projeção factual em lote no Payments e cancelamento interno restrito ao Funil,
   vinculando consumidor, pedido e cobrança aos metadados originais da assinatura. Reutilizar
   CancelSubscriptionService e o registro CUSTOMER com o ator real; sem novo dialeto de recibo.
3. [ ] Store no Funil: página limitada de contratos válidos pelo snapshot/hash, intenção
   imutável, destinatários atuais, fila de efeito/avisos com lease/CAS e timeouts físicos.
4. [ ] Aplicação e DI: compor sessão + família/participantes atuais antes da transação;
   executar fora dos locks e reconciliar respostas perdidas pela mesma intenção.
5. [ ] Gateway, ações familiares e BFF compartilhado, aliases mínimos; tela da Conta com
   confirmação, período preservado, pendência honesta e reautenticação sem auto-confirmar.
6. [ ] Provas negativas de comprador versus segundo adulto, terceiro, guarda sem permissão
   financeira, SID trocado, autoridade vencida, contrato alheio, snapshot corrompido, concorrência,
   repetição, perda de resposta e falha de entrega. SQL/Postgres e navegador reais no runner.
7. [ ] Qualificação completa, migrations e implantação oficial de staging; conferir fontes,
   saúde, efeitos e desempenho, mantendo as flags comerciais conforme o aceite editorial real.

## Estado

Planejamento concluído; implementação ainda não iniciada. Nenhuma migration ou configuração
foi aplicada por este item. A revisão F08/F17 permanece em branch independente.

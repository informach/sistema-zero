# MP-13: armazenamento da identidade inicial

01/12/2026. Bloco 1 do plano de identidade inicial concluído e revisado. Ainda não liga produtores, projeção financeira ou recuperação do Funil. O teste de ciclo posterior chegando primeiro continua vermelho para a ligação seguinte; a correção completa ainda não foi entregue. MP-13 permanece aberto, sem publicação.

Payments agora dispõe de duas referências nullable explícitas: identidade nativa inicial, recebida na criação, e pagamento local correspondente. A primeira pode ser conservada antes de materializar o filho; a segunda só liga o filho que corresponde àquela identidade. Nenhuma delas prova liquidação ou período. O fluxo comum exige sua criação confirmada; o fluxo promocional conserva o protocolo existente da cobrança inicial com preço especial e exige a mesma identidade nativa nesse registro. Um registro sem essas autoridades não adota o primeiro filho encontrado.

O binding usa a unidade da fonte financeira, trava o pai e confere filho, consumidor, provedor, assinatura nativa, meio, moeda, valor original e contrato comercial. Não faz RPC. O filho pode continuar PENDING. Repetição não altera versão, ledger ou contador; dois executores não promovem filhos diferentes. Os índices únicos parciais também evitam scan completo a cada conferência do filho.

DDL aditivo `0042_initial_subscription_payment` e guard customizado `0043_initial_subscription_payment_guards`, gerados pelo script do projeto. Nenhum backfill cronológico ou por contador. A referência local tem FK; identidade nativa/local não podem ser apagadas ou trocadas. Guard SQL confere posse e conserva a identidade do filho vinculado, inclusive por SQL direto. A trava SHARE protege também contra mudança de campos que não são chave durante o vínculo; o guard diferido confere a gravação do filho.

A revisão reproduziu uma mudança indevida da identidade nativa do filho que ainda satisfazia a posse local. O guard foi corrigido para conservar os campos originais da identidade, além da relação de posse. Também foi incluída a identidade nativa anterior ao filho para não depender da memória do processo entre gravações. O caminho promocional foi conferido separadamente, sem inventar criação genérica para ele.

Verificação:

- Domínio: 15 testes passaram, zero falhas, 67 asserções.
- Matriz PostgreSQL do binding: seis passaram, zero falhas, 33 asserções. Mesma referência concorrente, filho concorrente incorreto, referência de outra fonte, remoção/troca de IDs, mudança nativa do filho, origem desconhecida, preço promocional e ausência de efeito monetário.
- PostgreSQL completo de Payments: 326 passaram, cinco pulados, zero falhas, 1.825 asserções em 23 arquivos. Uma rodada anterior excedeu os cinco segundos do hook de preparação de outro teste de outbox, antes de executá-lo; a execução completa seguinte passou em 82,21 segundos, sem alterar o teste, seu timeout ou desativar guardas.
- Payments completo sem banco opt-in: 756 passaram, 377 pulados, zero falhas, 2.759 asserções em 80 arquivos.
- Tipos completos de Payments passaram. Biome dos oito arquivos TypeScript e whitespace passaram.

Recibos `.cache/mp13-initial-binding-{domain-red,domain-final,sql-red,sql-authority-final,sql-suite-reviewed,regression-reviewed,payments-types-reviewed}.log`. A conexão com os dois criadores, sua recuperação durável, a projeção e a correção do aviso fora de ordem ainda são os próximos blocos. Sem alteração em staging/produção, dados de clientes ou provedor.

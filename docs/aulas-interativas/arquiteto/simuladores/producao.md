# Guia de produção do Arquiteto

Use os 67 manifestos em cursos com os cadernos de producao. O laboratório, quando previsto, encerra o Faça você. Em Matemática, o terceiro vídeo vem depois da prática.

## Computação

### 1 · O inventário da feira

- Monte a lista dos postos que precisam de reposição.
- Chegaram dois kits para o posto B. Atualize o saldo dele.
- **No computador** · O posto precisa ter pelo menos cinco kits. Se faltarem kits, ajuste o saldo para cinco. Caso contrário, preserve o saldo. Use uma decisão.
  - Programar: O posto precisa ter pelo menos cinco kits. Se faltarem kits, ajuste o saldo para cinco. Caso contrário, preserve o saldo. Use uma decisão.
  - Testar as entradas: Selecione cada entrada e use Rodar. Ao editar, repita os testes.
  - Aguarde o resultado antes do corte. Uma condição separa os postos que precisam de reposição. Os que têm sobra mantêm o estoque.
  - Antes do Faça você, mostre Fluxograma no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou testar uma regra no fluxograma. Se o mínimo fosse dois, eu testaria um, dois e três. O valor bem na fronteira revela se a comparação inclui o mínimo.
- **No computador** · Emita, em ordem, só os saldos abaixo de cinco. Cada entrada identifica uma lista. Percorra todas, incluindo a que começa no limite.
  - Programar: Emita, em ordem, só os saldos abaixo de cinco. Cada entrada identifica uma lista. Percorra todas, incluindo a que começa no limite.
  - Testar as entradas: Selecione cada entrada e use Rodar. Ao editar, repita os testes.
  - Aguarde o resultado antes do corte. O filtro não altera os saldos. Apenas separa os postos que precisam de reposição.
  - Antes do Faça você, mostre Fluxograma no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Na entrada eu leio uma lista. A seta me leva à pergunta sobre o primeiro item. A saída só recebe o que passar no filtro. Se não houver outro item, termino.

### 2 · Em busca do crachá

- Organize os códigos do menor para o maior.
- Ache o código 12 pela busca binária.
- **No computador** · Prazo de até dois dias e lucro de pelo menos setenta e cinco reais. A entrada 180 significa um dia e oitenta reais. Devolva um para aceitar ou zero para recusar.
  - Programar: Prazo de até dois dias e lucro de pelo menos setenta e cinco reais. A entrada 180 significa um dia e oitenta reais. Devolva um para aceitar ou zero para recusar.
  - Testar as entradas: Selecione cada entrada e use Rodar. Ao editar, repita os testes.
  - Aguarde o resultado antes do corte. O atraso muda a decisão, mesmo com o mesmo lucro.
  - Antes do Faça você, mostre Fluxograma no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Para verificar o pedido da feira, represento cada proposta por um número. A centena informa quantos dias são necessários e os dois últimos algarismos guardam o lucro em reais.

### 3 · O desenho que se repete

- Programe a função que desenha a árvore de luz.
- Some as quatro fileiras por recursão.
- **No computador** · Some de um até a entrada, incluindo a entrada. Para zero devolva zero. Use uma chamada com variação negativa e some ao voltar.
  - Programar: Some de um até a entrada, incluindo a entrada. Para zero devolva zero. Use uma chamada com variação negativa e some ao voltar.
  - Testar as entradas: Selecione cada entrada e use Rodar. Ao editar, repita os testes.
  - Aguarde o resultado antes do corte. Cada chamada reduz o problema. A pilha preserva os termos que ainda faltam.
  - Antes do Faça você, mostre Fluxograma no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Uma função chama outra cópia de si com um problema menor. Guardo o valor atual. Quando chego à parada, volto pela pilha e uso o que guardei.

### 4 · Uma pergunta ou um caminho?

- Programe o totem para levar cada visitante ao lugar certo.
- Ligue a Entrada ao Palco em dois trechos.
- **No computador** · Passe por B com a ligação de B até D interrompida. Compare os testes antes de concluir.
  - Teste 1: Passe por B com a ligação de B até D interrompida. Use Testar.
  - Teste 2: Mantenha a interrupção e passe por C. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. A falha continua em B até D. A rota por C liga a mesma origem ao mesmo destino sem usar esse trecho.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Veja o mapa. Sem interrupção, consigo chegar a D passando por B. Para investigar uma falha, mantenho o destino e mudo uma ligação de cada vez.
- **No computador** · Ligue A a B e C por rotas diferentes. Em B e C, a rota dois vai a D. Registre os dois caminhos até D, sem mudar o mapa.
  - Registrar a primeira versão: Ligue A a B e C por rotas diferentes. Em B e C, a rota dois vai a D. Registre os dois caminhos até D, sem mudar o mapa.
  - Comparar versões: Ligue A a B e C por rotas diferentes. Em B e C, a rota dois vai a D. Registre os dois caminhos até D, sem mudar o mapa.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Uma rota que não passe pela praça. Monte as ligações primeiro. Entre os testes, limpe só o caminho e alterne a saída de A.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou desenhar uma ligação e simular o caminho. Se a praça fechar, o mapa ainda precisa oferecer outra saída.

### 5 · A catraca por eventos

- Programe a catraca para que cada ingresso válido deixe passar uma pessoa só.
- Corrija a falha sem bloquear o ingresso válido.
- **No computador** · Em A, só validar libera B. Em B, validar mantém, passar leva a C e expirar fecha. De C tudo fecha. Registre a expiração e depois uma passagem válida.
  - Registrar a primeira versão: Em A, só validar libera B. Em B, validar mantém, passar leva a C e expirar fecha. De C tudo fecha. Registre a expiração e depois uma passagem válida.
  - Comparar versões: Em A, só validar libera B. Em B, validar mantém, passar leva a C e expirar fecha. De C tudo fecha. Registre a expiração e depois uma passagem válida.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. O efeito depende do que ocorreu antes. Cada linha é o estado antes da ação. Teste Validar e Expirar. Limpe o caminho e teste Validar e Passar.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · A mesma tentativa de passar pode ter dois resultados. Vou olhar o estado da catraca antes do evento e o estado logo depois.

### 6 · Dois balcões, um estoque

- Conte as quatro caixas em dois minutos e registre o total.
- Registre as duas retiradas sem perder uma atualização.
- **No computador** · Escolha duas retiradas que caibam em cinco peças. Registre a sequência zero, simultânea, e depois a um, com atualização entre as leituras.
  - Registrar a primeira versão: Escolha duas retiradas que caibam em cinco peças. Registre a sequência zero, simultânea, e depois a um, com atualização entre as leituras.
  - Comparar versões: Escolha duas retiradas que caibam em cinco peças. Registre a sequência zero, simultânea, e depois a um, com atualização entre as leituras.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Conferir se a segunda leitura inclui a primeira retirada. Mantenha as duas quantidades. Confira o saldo esperado e o saldo gravado por B.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Como autora, preparo a retirada. Como revisora, confiro se os dois atendentes usaram o mesmo saldo antigo. Vou mudar só a ordem de leitura.

### 7 · O mapa está no ar?

- Monte o caminho do pedido até o serviço.
- Mostre a mudança de hoje apesar da falha.
- **No computador** · Escolha Falta um pacote e organize por chegada. Compare os testes antes de concluir.
  - Teste 1: Escolha Falta um pacote e organize por chegada. Use Testar.
  - Teste 2: Mantenha a falha e use Numerar e pedir o que falta. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. A numeração revela a posição ausente. A recuperação depende também de receber a parte pedida.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Com os pacotes numerados, consigo notar até uma entrega repetida. Vou conferir a posição de cada pedaço antes de anunciar que chegou tudo.

### 8 · Um convite inesperado

- Decida o que fazer com essa mensagem.
- Decida o que fazer com o computador da feira.

### 9 · Do arquivo à mensagem

- Proteja a lista guardada no aparelho da feira.
- Envie o relatório com segurança.
- **No computador** · Registre como proteger uma ficha fictícia ao guardar, enviar e compartilhar. Salve a ficha no computador simulado.
  - Ao guardar: Escolha quem pode abrir o arquivo local.
  - Ao enviar: Como proteger o trajeto?
  - Ao receber: Como evitar envio ao público errado?
  - Salvar: Dê um nome e toque em Salvar. Proteção é um bom nome.
  - Responder: Releia o que você escreveu e responda embaixo.
  - Aguarde o resultado antes do corte. Cada fase tem um risco próprio.
  - Antes do Faça você, mostre Texto no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou separar o arquivo no computador, o envio e o que o destinatário pode fazer com a cópia. Uma proteção não substitui as outras.

### 10 · O preço da permissão

- Trace uma rota usando apenas o dado necessário.
- Leia a cláusula e decida o que fazer com os lembretes.
- **No computador** · No aplicativo aberto, libere apenas o microfone só durante o uso. Compare os testes antes de concluir.
  - Teste 1: No aplicativo aberto, libere apenas o microfone só durante o uso. Use Testar.
  - Teste 2: Feche o aplicativo simulado sem mudar os acessos. Use Testar.
  - Teste 3: Ainda fechado, altere o microfone para Sempre. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. A tarefa exige áudio enquanto você grava. O teste com o aplicativo fechado revela o acesso que sobraria.
  - Antes do Faça você, mostre Ajustes no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou abrir um gravador fictício com tudo negado. Quero gravar um aviso. Que acesso faz falta de verdade? A gente testa sem dar acesso a dados reais.

### 11 · O que os dados sustentam

- Confira se o resumo da IA está certo.
- Analise o vídeo antes de acreditar na promessa.
- **No computador** · Pergunte qual oficina preferem no clube de futebol. Use colunas. Compare os testes antes de concluir.
  - Teste 1: Pergunte qual oficina preferem no clube de futebol. Use colunas. Use Testar.
  - Teste 2: Mantenha a pergunta e as colunas. Ouça uma parte de cada sala. Use Testar.
  - Teste 3: Agora consulte todas as salas com a mesma pergunta e as colunas. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. No clube lidera teatro. No conjunto das salas lidera robótica. Um gráfico correto pode sustentar uma conclusão ampla demais.
  - Antes do Faça você, mostre Planilha no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Consultei a turma inteira sobre oficinas. Agora imagina que eu ouça só um clube. Vou manter a pergunta e o tipo de gráfico para isolar o efeito da amostra.
- **No computador** · Registre as primeiras quatro linhas e depois o censo, com intervalo de três minutos. Mantenha os tempos. Compare a média dos dois grupos.
  - Registrar a primeira versão: Registre as primeiras quatro linhas e depois o censo, com intervalo de três minutos. Mantenha os tempos. Compare a média dos dois grupos.
  - Comparar versões: Registre as primeiras quatro linhas e depois o censo, com intervalo de três minutos. Mantenha os tempos. Compare a média dos dois grupos.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. B limita a conclusão ao grupo observado. Confira quantos turnos a seleção inicial representa. As duas respostas são fictícias.
  - Antes do Faça você, mostre Planilha no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Duas respostas simuladas analisam os mesmos tempos da feira. Uma fala de todos. Outra declara quais registros usou. Vou conferir o alcance de cada frase.

### 12 · Um mural com autoria

- O boato chegou ao grupo dos inscritos. Corrija o aviso.
- Escolha a imagem da página pública da feira e o crédito dela.
- **No computador** · Pesquise entrada da feira. Cite as duas fontes que confirmam a mudança para hoje e confira o horário.
  - Pesquisar: No Navegador, pesquise entrada da feira.
  - Citar duas fontes: Cite os dois comunicados válidos para hoje, dia 18.
  - Responder: Releia o que você citou e conclua embaixo.
  - Aguarde o resultado antes do corte. O relato anterior podia estar certo quando saiu. Para corrigir o mural, inclua data, acesso, horário e as duas fontes.
  - Antes do Faça você, mostre Navegador no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · No navegador da missão, vou abrir uma notícia e procurar quem escreveu e quando. Até uma notícia verdadeira pode virar um aviso errado se a data ficar de fora.
- **No computador** · O aviso do dia 17 dizia norte. Preserve o original e salve uma correção com dia, horário, acesso e fonte. Observe o alcance da prévia.
  - Correção: Escreva dia, entrada e horário corrigidos.
  - Crédito: Dê crédito a quem confirmou a informação.
  - Salvar: Dê um nome e toque em Salvar. Correção da feira é um bom nome.
  - Responder: Releia o que você escreveu e responda embaixo.
  - Aguarde o resultado antes do corte. Uma correção precisa chegar ao público que recebeu a informação incorreta.
  - Antes do Faça você, mostre Texto no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Depois de cruzar as fontes, vou preservar a notícia antiga e escrever uma correção datada. A prévia permite comparar o alcance da mensagem antes de publicar na feira fictícia.

### 13 · Quem fica de fora?

- Decida qual bairro recebe o transporte primeiro.
- Monte uma inscrição que atenda os três perfis.
- **No computador** · Entre 2019 e 2024, a proporção de usuários de internet cresceu 18,2 pontos percentuais no Norte e 17,2 no Nordeste. Planeje como divulgar o aviso da feira.
  - Evidência: Qual região teve maior aumento, segundo o IBGE?
  - Alternativa: Planeje um formato para conexão limitada.
  - Salvar: Dê um nome e toque em Salvar. Plano de acesso é um bom nome.
  - Responder: Releia o que você escreveu e responda embaixo.
  - Aguarde o resultado antes do corte. Uma variação não informa sozinha a cobertura final.
  - Antes do Faça você, mostre Texto no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou retomar a correção da feira. Agora a pergunta é quem consegue receber esse aviso. O crescimento do uso de internet não prova que o acesso chegou a todas as pessoas.

### 14 · Tecnologia em debate

- Programe o painel de avisos do bairro.
- Decida a nova escala da fila e como acompanhá-la.
- **No computador** · Exiba a quantidade de pessoas que excede a capacidade de doze. Mostre zero quando todos couberem. Use uma decisão.
  - Programar: Exiba a quantidade de pessoas que excede a capacidade de doze. Mostre zero quando todos couberem. Use uma decisão.
  - Testar as entradas: Selecione cada entrada e use Rodar. Ao editar, repita os testes.
  - Aguarde o resultado antes do corte. A regra mede o excesso. Para decidir se a fila melhorou, ainda precisamos acompanhar o tempo de espera.
  - Antes do Faça você, mostre Fluxograma no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Uma regra para a fila precisa de um teste de fronteira. Se a placa diz acima de dez, dez ainda fica de fora. Vou seguir as setas com Um passo.
- **No computador** · O painel da feira consome cem watts. Compare oito horas ligado com quatro horas no pico. Registre quem ganha e uma limitação do plano.
  - Benefício: Quem se beneficia da mudança?
  - Impacto: Compare o consumo de energia.
  - Revisão: Quem ainda precisa de orientação?
  - Salvar: Dê um nome e toque em Salvar. Plano do painel é um bom nome.
  - Responder: Releia o que você escreveu e responda embaixo.
  - Aguarde o resultado antes do corte. Uma decisão pode reduzir custos e exigir outro canal para manter o atendimento.
  - Antes do Faça você, mostre Texto no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · No painel da feira, uma fila menor pode custar mais energia. Vou comparar quem economiza tempo e quem paga pelo equipamento ligado o dia inteiro.

### 15 · Resgate na Estação

- Entregue a bateria ao Palco.
- Crie uma fase possível que bloqueie entregas sem bateria.
- **No computador** · Escolha energia, recarga e custo de rota até sete. Registre. Aumente o custo e ajuste a recarga ou a energia para ainda conseguir chegar.
  - Registrar a primeira versão: Escolha energia, recarga e custo de rota até sete. Registre. Aumente o custo e ajuste a recarga ou a energia para ainda conseguir chegar.
  - Comparar versões: Escolha energia, recarga e custo de rota até sete. Registre. Aumente o custo e ajuste a recarga ou a energia para ainda conseguir chegar.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Comparar o custo maior com a energia disponível. A soma da energia com a recarga deve cobrir o novo trajeto. Explique qual parte do plano você preservou.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou partir do caminho do totem. Uma rota nova tem custo maior. Em vez de começar de novo, vou recuperar meu primeiro plano e mudar a recarga.

## Educação financeira

### 1 · Dinheiro, reserva e conta

- Marque um pedido para a mostra que deixe a reserva no caixa.
- Monte o saldo de hoje da conta.
- **No computador** · Selecione Hoje e reserve R$ 30. Compare os testes antes de concluir.
  - Teste 1: Selecione Hoje e reserve R$ 30. Use Testar.
  - Teste 2: Passe para Amanhã mantendo R$ 30 de reserva. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. O débito de amanhã deixa R$ 45. Com R$ 30 reservados, há R$ 15 livres.
  - Antes do Faça você, mostre Banco no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Neste extrato simulado, hoje vejo setenta reais. Se eu reservar dez, o saldo ainda é setenta, mas só sessenta ficam livres. Agora vou olhar também os agendamentos.

### 2 · Escolhas e organização

- Ligue cada fato ao papel dele na decisão.
- Monte o caixa do fim de abril.
- **No computador** · Separe R$ 30 para lazer, R$ 30 para transporte e R$ 20 para reserva. Compare os testes antes de concluir.
  - Teste 1: Separe R$ 30 para lazer, R$ 30 para transporte e R$ 20 para reserva. Use Testar.
  - Teste 2: Mude só o lazer para R$ 20. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. O ajuste de dez reais elimina a falta sem mexer no transporte nem na reserva. Não sobra margem para imprevistos.
  - Antes do Faça você, mostre Banco no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Tenho setenta reais. Com vinte para lazer, vinte para transporte e vinte de reserva, sobram dez. Se o transporte subir, que escolha ainda posso mudar?

### 3 · Comparar e planejar

- Coloque o total de cada pedido de 48 camisetas.
- Coloque o que falta no início e o saldo depois de 5 e de 6 depósitos.
- **No computador** · Loja Sol, três unidades. Compare os testes antes de concluir.
  - Teste 1: Loja Sol, três unidades. Use Testar.
  - Teste 2: Loja Lua, três unidades. Use Testar.
  - Teste 3: Loja Sol, quatro unidades. Use Testar.
  - Teste 4: Loja Lua, quatro unidades. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. O frete fixo já estava coberto no empate. Cada nova unidade custa R$ 2 a menos na Sol.
  - Antes do Faça você, mostre Mercado no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Com uma unidade, o frete da loja Sol pesa inteiro no produto. Com duas, posso dividir esse custo por dois. Vou comparar os totais de pedidos iguais.
- **No computador** · Abra a Oficina de Ideias. Combine fornecedor e equipe, teste a encomenda e confira prazo, caixa e lucro antes de entregar.
  - Atender ao pedido: Abra a Oficina de Ideias. Combine fornecedor e equipe, teste a encomenda e confira prazo, caixa e lucro antes de entregar.
  - Aguarde o resultado antes do corte. Uma encomenda viável cobre os gastos antes de receber e respeita o prazo e o lucro mínimo.
  - Antes do Faça você, mostre Oficina de Ideias no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Na fábrica de cadernos, multiplico o custo unitário pelo lote e somo as diárias. Uma equipe barata pode precisar de mais dias.

### 4 · Partes e mudanças de preço

- Mostre a parte do som em porcentagem e em reais, e o que vai para a iluminação.
- Coloque o preço depois do aumento, o desconto e o preço final.
- **No computador** · Aplique aumento e depois desconto de 20%. Compare os testes antes de concluir.
  - Teste 1: Aplique aumento e depois desconto de 20%. Use Testar.
  - Teste 2: Repita a mesma ordem com 30%. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. Com taxas de 10%, 20% e 30%, as perdas são R$ 1, R$ 4 e R$ 9. O desconto incide sobre o preço aumentado.
  - Antes do Faça você, mostre Mercado no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · No simulador vou aumentar cem reais em dez por cento e dar o mesmo percentual de desconto. Perdi um real. Se eu dobrar a taxa, será que a perda só dobra?

### 5 · O tempo e os juros

- Coloque o juro de um mês, os juros de meio ano e o montante.
- Coloque o saldo de cada plano depois de cada período.
- **No computador** · Escolha 2% ao mês em juros simples por seis meses. Compare os testes antes de concluir.
  - Teste 1: Escolha 2% ao mês em juros simples por seis meses. Use Testar.
  - Teste 2: Mantenha seis meses e escolha 2% ao ano. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. Seis meses são seis períodos mensais ou meio período anual. Os juros simples aqui são R$ 72 e R$ 6.
  - Antes do Faça você, mostre Banco no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Na tela, dois por cento ao mês sobre seiscentos dão doze reais em um mês de juros simples. Se a taxa for anual, o que significa aquele mesmo dois?
- **No computador** · Escolha capital e taxa. Registre um mês. Avance dois ou mais meses sem alterar a taxa nem o capital. Compare as colunas.
  - Registrar a primeira versão: Escolha capital e taxa. Registre um mês. Avance dois ou mais meses sem alterar a taxa nem o capital. Compare as colunas.
  - Comparar versões: Escolha capital e taxa. Registre um mês. Avance dois ou mais meses sem alterar a taxa nem o capital. Compare as colunas.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Os compostos usam o saldo acumulado. Nos simples, o acréscimo usa o capital inicial. Nos compostos, confira a linha anterior.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Nos dois planos simulados, o primeiro acréscimo usa o mesmo capital. Agora vou avançar um mês e conferir qual saldo virou a base da conta seguinte.

### 6 · Compromissos e preços

- Coloque os juros, a amortização e a dívida que sobra.
- Ligue o transporte novo, a cesta nova e a verba nova.
- **No computador** · Escolha Parcelado e consulte o mês 2. Compare os testes antes de concluir.
  - Teste 1: Escolha Parcelado e consulte o mês 2. Use Testar.
  - Teste 2: Confira o mês 3 do parcelamento. Use Testar.
  - Teste 3: Compare com o mês 3 da compra à vista. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. Três parcelas de R$ 33 e o gasto de R$ 8 exigem R$ 107. À vista, os dois gastos somam R$ 98.
  - Antes do Faça você, mostre Banco no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Aqui o caixa inicial é de cem reais. Vou observar o mês zero do parcelamento. O dinheiro ainda está na conta, mas já existe uma dívida. No segundo mês aparece uma despesa de oito reais.
- **No computador** · Abra a Oficina de Ideias. Combine fornecedor e equipe, teste a encomenda e confira prazo, caixa e lucro antes de entregar.
  - Atender ao pedido: Abra a Oficina de Ideias. Combine fornecedor e equipe, teste a encomenda e confira prazo, caixa e lucro antes de entregar.
  - Aguarde o resultado antes do corte. Uma encomenda viável cobre os gastos antes de receber e respeita o prazo e o lucro mínimo.
  - Antes do Faça você, mostre Oficina de Ideias no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · A encomenda parece lucrativa. Só que o cliente paga no fim. Vou conferir o dinheiro disponível antes da entrega e o dia em que o material chega.

### 7 · Entender a economia

- Ligue cada número ao que ele mede.
- Monte o total do que a ilha produziu.
- **No computador** · Em março, abra Registro de preços. Compare os testes antes de concluir.
  - Teste 1: Em março, abra Registro de preços. Use Testar.
  - Teste 2: Leia o mesmo registro em abril. Use Testar.
  - Teste 3: Abra o comentário de abril. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. A variação de R$ 80 para R$ 84 descreve essa cesta. O comentário é uma previsão sem apoio nesses dois registros.
  - Antes do Faça você, mostre Jornal no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Uma manchete pode soar convincente. Na edição de março, vou separar a opinião do autor da medição da cesta e procurar o mesmo registro em outro mês.

### 8 · Poupar com uma finalidade

- Monte o saldo de fechamento.
- Ligue cada risco ao acontecimento que o mostra.
- **No computador** · Escolha a festa e consulte o dia 14. Compare os testes antes de concluir.
  - Teste 1: Escolha a festa e consulte o dia 14. Use Testar.
  - Teste 2: Mantenha a festa e consulte o dia 15. Use Testar.
  - Teste 3: Escolha o passeio e consulte o dia 30. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. A festa vence antes de o saque abrir. O passeio está marcado para o dia em que a simulação devolve o saldo.
  - Antes do Faça você, mostre Investimentos no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Este contrato simulado só permite saque a partir do dia quinze. No primeiro dia já vejo um saldo, mas ele está bloqueado. Vou sobrepor a data da despesa à do saque.

### 9 · Conhecer a renda fixa

- Ligue cada contrato ao tipo de regra dele.
- Ligue a taxa de A, a de B e a diferença entre elas.
- **No computador** · Índice de 2% e contrato fixo. Compare os testes antes de concluir.
  - Teste 1: Índice de 2% e contrato fixo. Use Testar.
  - Teste 2: Índice de 2% e contrato ligado ao índice. Use Testar.
  - Teste 3: Índice de 6% e contrato fixo. Use Testar.
  - Teste 4: Índice de 6% e contrato ligado ao índice. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. Haveria empate com índice de 4%. Abaixo disso o fixo vence, acima disso vence o contrato ligado ao índice.
  - Antes do Faça você, mostre Investimentos no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Neste cenário fictício, sobre cem reais, uma taxa fixa de cinco por cento deixa cento e cinco. Para comparar com um índice mais um ponto, vou procurar o índice que daria empate.

### 10 · Poupança e títulos públicos

- Coloque a taxa em decimal, o rendimento e o saldo no aniversário.
- Ligue os meses de cada plano e a soma do Educa+.
- **No computador** · Saque metade na véspera. Compare os testes antes de concluir.
  - Teste 1: Saque metade na véspera. Use Testar.
  - Teste 2: Refaça o saque de metade no aniversário. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. No aniversário, o modelo mostra R$ 101 recebidos e R$ 101 na conta. Na véspera a soma ainda era R$ 200.
  - Antes do Faça você, mostre Banco no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Nesta simulação, o saldo inicial é de duzentos reais e usamos uma taxa fictícia de um por cento no aniversário. Vou olhar o saque total na véspera. Em que dia aparece o crédito?

### 11 · Emissores e proteções

- Ligue cada aplicação a quem fica devendo. Uma peça sobra.
- Some os depósitos e separe o que fica dentro e acima do limite.
- **No computador** · Selecione CDB elegível e Preço cai. Compare os testes antes de concluir.
  - Teste 1: Selecione CDB elegível e Preço cai. Use Testar.
  - Teste 2: Mantenha o CDB elegível e escolha Emissor quebra. Use Testar.
  - Teste 3: Mantenha o evento e selecione Tesouro Direto. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. O modelo distingue risco de crédito e oscilação de preço. A cobertura depende do produto, do evento e dos limites aplicáveis.
  - Antes do Faça você, mostre Investimentos no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · No painel, a quebra de um emissor e uma queda de preço são eventos diferentes. Vou conferir o que acontece com uma cota de fundo quando o preço cai.

### 12 · Participação e mercado

- Marque só o dinheiro que de fato saiu e voltou.
- Ligue a variação de A, a de B e o total final.
- **No computador** · Escolha Ação no cenário de baixa. Compare os testes antes de concluir.
  - Teste 1: Escolha Ação no cenário de baixa. Use Testar.
  - Teste 2: Mantenha a baixa e troque para Cota de FII. Use Testar.
  - Teste 3: Mantenha a cota e simule a alta. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. Na baixa, a venda perde R$ 5 em relação à compra. Nem o dividendo de R$ 1 nem a distribuição de R$ 2 cobrem essa diferença.
  - Antes do Faça você, mostre Investimentos no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Nesta tela, a compra custou cinquenta reais. Vou somar o dividendo ao valor de venda antes de descontar o que paguei. Agora vou testar um preço de venda menor.
- **No computador** · Escolha variações diferentes. Registre tudo em A ou em B. Depois distribua os quatrocentos reais entre os dois, mantendo as variações.
  - Registrar a primeira versão: Escolha variações diferentes. Registre tudo em A ou em B. Depois distribua os quatrocentos reais entre os dois, mantendo as variações.
  - Comparar versões: Escolha variações diferentes. Registre tudo em A ou em B. Depois distribua os quatrocentos reais entre os dois, mantendo as variações.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. A divisão altera a exposição ao cenário. Confira o total. Uma carteira dividida também pode perder valor.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Simulo uma queda em um ativo e uma alta no outro. Vou manter essas variações e mudar só a divisão do dinheiro. É uma hipótese, não uma previsão.

### 13 · Resultados e datas

- Ligue cada número ao que ele mede.
- Leve os dois valores à mesma data: ligue cada número ao lugar dele.
- **No computador** · A taxa simples é de dez por cento ao ano. Registre hoje e depois o mês doze. Compare o saldo final com uma oferta de mesmo valor que o capital inicial, paga só no final.
  - Registrar a primeira versão: A taxa simples é de dez por cento ao ano. Registre hoje e depois o mês doze. Compare o saldo final com uma oferta de mesmo valor que o capital inicial, paga só no final.
  - Comparar versões: A taxa simples é de dez por cento ao ano. Registre hoje e depois o mês doze. Compare o saldo final com uma oferta de mesmo valor que o capital inicial, paga só no final.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Saldo convertido e oferta na data final. Compare valores na mesma data e mantenha a taxa e o capital entre os testes.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Para comparar dois pagamentos, levo o de hoje até a data do outro. Na linha do tempo vou seguir a coluna de juros simples, mês por mês.

### 14 · Ler com calma e conferir

- Marque só o que forma o preço confirmado da loja A.
- Coloque os juros, a base e a taxa total.
- **No computador** · Abra a vitrine da Superoferta. Compare os testes antes de concluir.
  - Teste 1: Abra a vitrine da Superoferta. Use Testar.
  - Teste 2: Confira a Superoferta no carrinho. Use Testar.
  - Teste 3: Compare com a loja do bairro no carrinho. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. O preço de R$ 29 vira R$ 41 com a entrega. A outra loja mantém R$ 36.
  - Antes do Faça você, mostre Mercado no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Na vitrine da loja do bairro, vejo trinta e seis reais. Antes de decidir, abro o carrinho para saber se ainda entra frete. Toda a compra aqui é fictícia.

## Matemática

### 1 · Contar, comparar e transformar quantidades

- Forme o maior número com os três cartões. Comece pela centena.
- Agora forme o maior número com estes três cartões.

### 2 · Frações com um inteiro de referência

- Comece pela metade: corte a barra em 2 partes iguais.
- Outra barra, o mesmo plano. Comece pela metade.

### 3 · Do desenho à generalização

- Qual símbolo fica na posição 38? Primeiro toque no bloco que se repete.
- Agora o bloco começa no círculo. Qual símbolo fica na posição 42?
- **No computador** · Em um ciclo de quatro posições, devolva a posição dentro do ciclo, de um a quatro. Use uma decisão para tratar o resto zero.
  - Programar: Em um ciclo de quatro posições, devolva a posição dentro do ciclo, de um a quatro. Use uma decisão para tratar o resto zero.
  - Testar as entradas: Selecione cada entrada e use Rodar. Ao editar, repita os testes.
  - Aguarde o resultado antes do corte. Os múltiplos de quatro fecham o ciclo. As outras posições coincidem com o resto.
  - Antes do Faça você, mostre Fluxograma no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou numerar as posições de um ciclo a partir de um. Se ele tem três passos, a posição três fecha o ciclo. É justamente aí que o resto é zero.
- **No computador** · Transforme cada termo no dobro mais um. Confira os primeiros e teste um termo distante.
  - Programar: Transforme cada termo no dobro mais um. Confira os primeiros e teste um termo distante.
  - Testar as entradas: Selecione cada entrada e use Rodar. Ao editar, repita os testes.
  - Aguarde o resultado antes do corte. A regra recursiva calcula um termo a partir do anterior.
  - Antes do Faça você, mostre Fluxograma no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Para desenhar uma escada começo com uma peça. Cada degrau novo dobra o total e acrescenta uma peça. Vou reaplicar a regra ao que acabou de sair.

### 4 · Contagem em etapas e por casos

- Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.
- Agora a tabela é maior, e de novo um par é proibido. Faça a tabela.

### 5 · Garantir exige olhar o pior caso

- Quantas peças garantem 5 numa caixa? Comece pelo pior caso.
- Agora 3 caixas, a mesma meta. Monte o pior caso: toque numa caixa para pôr.
- **No computador** · Distribua doze peças em três caixas. Compare os testes antes de concluir.
  - Teste 1: Distribua doze peças em três caixas. Use Testar.
  - Teste 2: Mantenha as três caixas e acrescente uma peça. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. Com no máximo quatro em cada caixa cabem doze. A décima terceira obriga alguma caixa a passar de quatro.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Para adiar a quarta peça numa caixa, posso pôr três em cada uma. Com duas caixas, seis ainda cabem desse jeito. Vou procurar o limite com mais caixas.

### 6 · Fatores, primos, representações e relações

- O sino A toca a cada 18 s e o apito B a cada 24 s. Toque em +18 s para marcar A.
- Agora o sino toca a cada 14 s e o apito, a cada 35 s. Marque os toques de A.

### 7 · Divisibilidade e o que sobra

- 19 peças. Faça grupos de 4: toque em "+1 grupo de 4".
- Os cartões deixam resto 3 por 7. Toque num deles e veja a máquina.
- **No computador** · Some quatorze à entrada e devolva o resto da divisão da soma por sete. Teste inclusive um múltiplo de sete.
  - Programar: Some quatorze à entrada e devolva o resto da divisão da soma por sete. Teste inclusive um múltiplo de sete.
  - Testar as entradas: Selecione cada entrada e use Rodar. Ao editar, repita os testes.
  - Aguarde o resultado antes do corte. Somar dois grupos completos de sete conserva o resto. Calcular o resto diretamente também funciona.
  - Antes do Faça você, mostre Fluxograma no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Quando somo um múltiplo de cinco, consigo retirar grupos completos de cinco. Vou acompanhar o resto antes e depois com entradas diferentes.

### 8 · Pares, ímpares e impossibilidades

- Junte dois cartões: toque num e depois no outro, ou arraste um sobre o outro.
- Toque numa casa para pôr um dominó. "Girar" deixa o dominó deitado ou em pé.

### 9 · Transformar relações em equações

- Juntos são 27; o maior tem o pedaço 11 a mais. Tire o pedaço: arraste, toque nele ou no botão.
- Agora somam 35 e a diferença é 9. Tire o pedaço e descubra o maior.
- **No computador** · Escolha duas raízes diferentes. Registre um x que zera a expressão e depois o outro, mantendo as mesmas raízes.
  - Registrar a primeira versão: Escolha duas raízes diferentes. Registre um x que zera a expressão e depois o outro, mantendo as mesmas raízes.
  - Comparar versões: Escolha duas raízes diferentes. Registre um x que zera a expressão e depois o outro, mantendo as mesmas raízes.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. x precisa superar as duas raízes. Quando um fator zera, o produto zera. Um terreno com lado zero não tem área positiva.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou procurar as interseções da parábola com o eixo horizontal. Na forma fatorada, cada parêntese explica uma raiz.

### 10 · Equações, restrições e soluções que precisam voltar ao início

- Estes pares somam 8. Toque num par para testar a diferença.
- Agora os pares somam 6 e a diferença é 4. Teste os pares.
- **No computador** · Escolha um coeficiente diferente de zero e um termo fixo. Registre um x e seu vizinho à direita, sem mudar a regra.
  - Registrar a primeira versão: Escolha um coeficiente diferente de zero e um termo fixo. Registre um x e seu vizinho à direita, sem mudar a regra.
  - Comparar versões: Escolha um coeficiente diferente de zero e um termo fixo. Registre um x e seu vizinho à direita, sem mudar a regra.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. No termo fixo. A diferença entre as duas saídas dá a variação por unidade.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · O coeficiente multiplica a entrada. Vou deixar o termo fixo quieto e comparar a saída quando avanço uma unidade.

### 11 · Bases diferentes e porcentagens de trás para frente

- A barra toda é 100% = 400. Aumente 30%: toque nas colunas novas.
- Agora 200 aumenta 30% e depois perde 25% do novo valor. Use a barra.
- **No computador** · Use Só desconto com 20%. Compare os testes antes de concluir.
  - Teste 1: Use Só desconto com 20%. Use Testar.
  - Teste 2: Use Só aumento com 20%. Use Testar.
  - Teste 3: Escolha Aumento e depois desconto com 20%. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. O aumento é de R$ 20. Sobre R$ 120, o desconto de 20% vale R$ 24.
  - Antes do Faça você, mostre Mercado no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Em cem reais, dez por cento valem dez. Se a etiqueta muda para cento e dez, a mesma taxa passa a valer onze. Vou separar as etapas.
- **No computador** · Registre os dois lotes. Compare o custo por caderno e a margem de cada um.
  - Registrar a primeira versão: Registre os dois lotes. Compare o custo por caderno e a margem de cada um.
  - Comparar versões: Registre os dois lotes. Compare o custo por caderno e a margem de cada um.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Não, a base da comparação muda. Divida o lucro pela receita do próprio lote antes de comparar.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Com dois lotes diferentes, vou dividir o custo pela quantidade e também comparar o lucro como parte da receita. O maior lucro pode ter a menor margem.

### 12 · Razões, proporcionalidade e situações que não são proporcionais

- Escala 1 : 2500. Leve a régua até o começo do segmento, ou toque nela.
- Agora a escala é 1 : 3500. Meça o segmento com a régua.
- **No computador** · Use largura 3, altura 5 e um metro por quadrado. Compare os testes antes de concluir.
  - Teste 1: Use largura 3, altura 5 e um metro por quadrado. Use Testar.
  - Teste 2: Mantenha largura e altura e use dois metros por quadrado. Use Testar.
  - Teste 3: Conserve o desenho e passe para três metros por quadrado. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. Largura e altura triplicam. O produto passa de 15 para 135 metros quadrados.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Num mapa com dois quadrados por dois, cada quadrado de um metro de lado representa um metro quadrado. Vou trocar só a escala, mantendo o desenho.
- **No computador** · Mantenha o trabalho total. Registre duas quantidades diferentes de equipes e compare as horas.
  - Registrar a primeira versão: Mantenha o trabalho total. Registre duas quantidades diferentes de equipes e compare as horas.
  - Comparar versões: Mantenha o trabalho total. Registre duas quantidades diferentes de equipes e compare as horas.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. O produto das grandezas. Compare equipes vezes horas, admitindo ritmos iguais.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Com equipes iguais e trabalho divisível, duplico as equipes e comparo o tempo. Vou conferir se o produto continua igual.

### 13 · Ligar tabelas, expressões e gráficos

- Em x = 0, f dá 3 e g dá 7. Avance x, um passo por vez.
- Agora f(x) = 2x + 2 e g(x) = x + 8. Avance x e ache o empate.
- **No computador** · Calcule a primeira expressão menos a segunda. A primeira é 3x + 1 e a segunda é x + 9. Teste entradas antes e depois do encontro.
  - Programar: Calcule a primeira expressão menos a segunda. A primeira é 3x + 1 e a segunda é x + 9. Teste entradas antes e depois do encontro.
  - Testar as entradas: Selecione cada entrada e use Rodar. Ao editar, repita os testes.
  - Aguarde o resultado antes do corte. A diferença é 2x menos 8. Ela passa de negativa a positiva e zera em x igual a quatro.
  - Antes do Faça você, mostre Fluxograma no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Em vez de olhar duas tabelas, posso calcular quanto a primeira expressão ultrapassa a segunda. No encontro das retas, a diferença tem que ser zero.

### 14 · Pontos e movimentos no plano

- A está em (0, 0). Leve o ponto até B = (20, 15). Cada quadrado vale 5.
- Agora cada quadrado vale 15. Leve o ponto até B = (60, 45) e ache AB.
- **No computador** · Reflita no eixo y, sem deslocar e com escala 1. Compare os testes antes de concluir.
  - Teste 1: Reflita no eixo y, sem deslocar e com escala 1. Use Testar.
  - Teste 2: Troque a reflexão por meia volta, sem deslocar e com escala 1. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. O ponto (1, 1) chega a (-1, 1) na reflexão e a (-1, -1) no giro.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou refletir o triângulo no eixo horizontal. Uma coordenada troca de sinal e a outra fica como estava. Quero saber se um giro dá o mesmo resultado.
- **No computador** · Mova C até igualar AC e BC. Registre dois lugares diferentes na mesma mediatriz, sem mexer em A e B.
  - Registrar a primeira versão: Mova C até igualar AC e BC. Registre dois lugares diferentes na mesma mediatriz, sem mexer em A e B.
  - Comparar versões: Mova C até igualar AC e BC. Registre dois lugares diferentes na mesma mediatriz, sem mexer em A e B.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Ambos pertencem à mediatriz. Acompanhe a diferença entre as distâncias e mantenha C fora de AB.
  - Antes do Faça você, mostre Geometria no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Primeiro marco o ponto médio de A e B. A perpendicular por ele é a mediatriz. Vou procurar um terceiro ponto que fique tão perto de A quanto de B.

### 15 · Mesma forma, medidas que mudam por fatores

- O maior é o menor ampliado e girado. Ligue cada lado do menor ao seu par no maior.
- Agora o menor tem área 12. Ligue cada lado do menor ao lado correspondente do maior.
- **No computador** · Sem primeiro movimento nem deslocamento, use escala 1. Compare os testes antes de concluir.
  - Teste 1: Sem primeiro movimento nem deslocamento, use escala 1. Use Testar.
  - Teste 2: Mantenha a posição dos controles e use escala 2. Use Testar.
  - Teste 3: Mantenha a ampliação e desloque duas unidades à direita. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. A ampliação dobrou os catetos e quadruplicou a área. A translação preservou as medidas.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Arrastar uma figura para a direita desloca todos os pontos juntos. No ampliador, vou comparar as distâncias entre os vértices para separar tamanho e posição.
- **No computador** · Registre um paralelogramo. Mova C e registre uma segunda figura. Compare os lados opostos.
  - Registrar a primeira versão: Registre um paralelogramo. Mova C e registre uma segunda figura. Compare os lados opostos.
  - Comparar versões: Registre um paralelogramo. Mova C e registre uma segunda figura. Compare os lados opostos.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Os dois triângulos são congruentes. A diagonal é comum e as paralelas produzem pares de ângulos alternos iguais.
  - Antes do Faça você, mostre Geometria no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · O quarto vértice acompanha os outros três para manter os lados opostos paralelos. Vou dividir a figura por uma diagonal e observar os triângulos.

### 16 · Distâncias com triângulos retângulos

- Um retângulo tem lado 8 e diagonal 17. Qual é o outro lado? Toque primeiro na hipotenusa.
- Agora lado 20 e diagonal 29. Toque na hipotenusa.
- **No computador** · Registre duas aberturas diferentes movendo C. Observe onde a linha auxiliar encontra o lado oposto.
  - Registrar a primeira versão: Registre duas aberturas diferentes movendo C. Observe onde a linha auxiliar encontra o lado oposto.
  - Comparar versões: Registre duas aberturas diferentes movendo C. Observe onde a linha auxiliar encontra o lado oposto.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Ângulos iguais. Compare o ângulo inteiro com a medida de cada metade.
  - Antes do Faça você, mostre Geometria no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou abrir o ângulo em A e traçar a bissetriz. Ela divide o ângulo em dois de mesma medida. Será que também divide o lado oposto ao meio?
- **No computador** · Registre o encontro das diagonais. Mova um vértice e registre de novo. Compare os pontos médios.
  - Registrar a primeira versão: Registre o encontro das diagonais. Mova um vértice e registre de novo. Compare os pontos médios.
  - Comparar versões: Registre o encontro das diagonais. Mova um vértice e registre de novo. Compare os pontos médios.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. O mesmo ponto médio. A média dos extremos de AC coincide com a média dos extremos de BD.
  - Antes do Faça você, mostre Geometria no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Posso calcular o centro de uma diagonal pela média das coordenadas. Vou verificar a outra sem supor que os comprimentos sejam iguais.

### 17 · Relações geométricas que explicam a figura

- Quanto somam os ângulos internos do decágono, 10 lados? Do canto amarelo, trace as diagonais.
- Agora o undecágono, 11 lados. Trace as diagonais do canto amarelo e ache a soma.
- **No computador** · Use oito lados e giro de 40 graus. Compare os testes antes de concluir.
  - Teste 1: Use oito lados e giro de 40 graus. Use Testar.
  - Teste 2: Mantenha oito lados e gire 45 graus. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. Oito giros de 40 graus somam 320 graus. Com 45 graus, completam a volta. O ângulo interno mede 135 graus.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Num quadrado dou quatro giros de noventa graus para completar uma volta. Esse giro é externo. Vou observar o que muda em outro polígono regular.
- **No computador** · Escolha seis lados. Registre duas aberturas diferentes movendo B. Compare o lado com o raio.
  - Registrar a primeira versão: Escolha seis lados. Registre duas aberturas diferentes movendo B. Compare o lado com o raio.
  - Comparar versões: Escolha seis lados. Registre duas aberturas diferentes movendo B. Compare o lado com o raio.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Usar o novo raio entre marcas consecutivas. O giro completo tem seis partes iguais. Cada setor forma um triângulo equilátero.
  - Antes do Faça você, mostre Geometria no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Com o centro em A, abro o compasso até B. Marco essa mesma distância na borda, repito a marcação até fechar e ligo as marcas consecutivas.

### 18 · Construções, vistas, planificações e volume

- Monte o prisma de base 42 e altura 2, uma camada por vez.
- Agora a base é 9 × 9 = 81, e a altura é 2. Monte o prisma.
- **No computador** · Veja o prisma triangular pelo topo. Compare os testes antes de concluir.
  - Teste 1: Veja o prisma triangular pelo topo. Use Testar.
  - Teste 2: Abra a planificação desse prisma. Use Testar.
  - Teste 3: Confira o prisma montado. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. As duas bases são congruentes. Cada lado da base corresponde a uma das três faces laterais.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vista de frente, uma caixa pode esconder faces. Vou girar o modelo e abrir a planificação para conferir quantas superfícies formam o sólido.
- **No computador** · Registre um cilindro e mova C para mudar a altura. Mantenha AB e compare a capacidade em litros.
  - Registrar a primeira versão: Registre um cilindro e mova C para mudar a altura. Mantenha AB e compare a capacidade em litros.
  - Comparar versões: Registre um cilindro e mova C para mudar a altura. Mantenha AB e compare a capacidade em litros.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Dobra o volume. Cada mil centímetros cúbicos equivalem a um litro.
  - Antes do Faça você, mostre Geometria no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · A vista superior circular mostra o raio. Para descobrir a capacidade, também preciso da altura. Multiplico a área da base pela altura.

### 19 · Ordem, repetição e restrições

- Ponha os 2 separadores na fila: toque num separador e depois numa posição.
- Agora 4 objetos e 6 posições. Monte uma fila com os 2 separadores.

### 20 · Contar chances sem supor igualdade indevida

- Na urna há peças A e B. Qual é a chance de a 1ª ser A? Complete a fração.
- Agora 5 A e 5 B, e a chance da 1ª já está pronta. Tire uma A da urna.
- **No computador** · Use duas azuis em cinco e dez sorteios com reposição. Compare os testes antes de concluir.
  - Teste 1: Use duas azuis em cinco e dez sorteios com reposição. Use Testar.
  - Teste 2: Mantenha a urna e faça cem sorteios. Use Testar.
  - Teste 3: Escolha outra série de cem com a mesma urna. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. Com reposição, a chance permanece em dois quintos. Sem reposição, seria preciso atualizar a composição após a primeira retirada.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou mudar uma regra. Aqui, depois de cada sorteio a peça volta. Assim a composição permanece a mesma, mesmo quando duas sequências de sorteios dão resultados diferentes.

### 21 · Dedução em cadeia e análise de procedimentos

- Comece pelo plano: toque na placa e leia a regra.
- Um cartão é listrado. Precisa ser quadrado? Monte cartões e teste a regra.

### 22 · O que uma transformação não consegue mudar

- Começando com 11 peças, cada jogada põe ou tira 2. Tente chegar a 6.
- Agora dois montes: a = 4 e b = 11. Passe 1 de b para a, 3 vezes. Alvo: (6, 10).

### 23 · Reais, raízes e potências sem regras inventadas

- Monte um quadrado de 144 quadradinhos: toque em + borda, ou arraste o canto.
- Agora 196 quadradinhos. Monte o quadrado e leia o lado.
- **No computador** · Registre uma medida com expoente negativo. Aumente o expoente em uma unidade, mantenha o fator e registre de novo.
  - Registrar a primeira versão: Registre uma medida com expoente negativo. Aumente o expoente em uma unidade, mantenha o fator e registre de novo.
  - Comparar versões: Registre uma medida com expoente negativo. Aumente o expoente em uma unidade, mantenha o fator e registre de novo.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Multiplica a medida por dez. Compare a posição da vírgula. Em metros, dez elevado a menos seis representa um micrômetro.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Na notação científica, escrevo um fator entre um e dez, sem chegar a dez, vezes uma potência de dez. Expoente negativo indica divisões sucessivas.
- **No computador** · Use uma área sem raiz inteira. Registre um palpite fora da marca da raiz. Mantenha a área e refine o lado até o centésimo mais próximo.
  - Registrar a primeira versão: Use uma área sem raiz inteira. Registre um palpite fora da marca da raiz. Mantenha a área e refine o lado até o centésimo mais próximo.
  - Comparar versões: Use uma área sem raiz inteira. Registre um palpite fora da marca da raiz. Mantenha a área e refine o lado até o centésimo mais próximo.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Uma aproximação da raiz irracional. Cem centésimos valem uma unidade. Compare o quadrado do palpite com a área.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Uma área de oito quadradinhos tem lado entre dois e três. Uma aproximação na reta não torna o decimal exibido uma igualdade exata.

### 24 · Códigos e números escondidos

- Tire os 4 cubinhos soltos dos dois lados da balança, um de cada vez.
- Cada símbolo esconde um número. Quanto vale a estrela? Olhe a pista 1.
- **No computador** · Registre os dados. Altere apenas uma célula da planilha. Selecione o censo e frequência por intervalo. Registre e explique a mudança.
  - Registrar a primeira versão: Registre os dados. Altere apenas uma célula da planilha. Selecione o censo e frequência por intervalo. Registre e explique a mudança.
  - Comparar versões: Registre os dados. Altere apenas uma célula da planilha. Selecione o censo e frequência por intervalo. Registre e explique a mudança.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Frequências por intervalo. A frequência conta as pessoas em cada faixa. Compare a amplitude antes e depois.
  - Antes do Faça você, mostre Planilha no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Se uma pessoa demorou muito mais, a média pode mudar bastante. Vou comparar a mediana e agrupar os tempos por faixas.

### 25 · Média, mediana e conclusões sustentadas pelos dados

- Ponha as barras em ordem: a menor à esquerda, a maior à direita.
- A fila 4, 7, 10 já está em ordem. Toque em “O 10 virou 37” e veja a barra mudar.
- **No computador** · Registre uma amostra e depois o censo, com as mesmas células e intervalos de três minutos. Escolha um gráfico e registre uma limitação da amostra.
  - Registrar a primeira versão: Registre uma amostra e depois o censo, com as mesmas células e intervalos de três minutos. Escolha um gráfico e registre uma limitação da amostra.
  - Comparar versões: Registre uma amostra e depois o censo, com as mesmas células e intervalos de três minutos. Escolha um gráfico e registre uma limitação da amostra.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. O resultado depende da seleção dos registros. Experimente duas pessoas por turno. Um censo inclui os doze registros.
  - Antes do Faça você, mostre Planilha no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou investigar a espera na mesma feira da aula de computação. Se só ouço quem chegou cedo, perco o outro turno. Vou comparar o recorte com todos os dados.
- **No computador** · Em colunas, registre o gráfico com eixo começando em dois. Volte o eixo a zero e registre sem mudar os dados nem a amostra.
  - Registrar a primeira versão: Em colunas, registre o gráfico com eixo começando em dois. Volte o eixo a zero e registre sem mudar os dados nem a amostra.
  - Comparar versões: Em colunas, registre o gráfico com eixo começando em dois. Volte o eixo a zero e registre sem mudar os dados nem a amostra.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Colunas que começam em zero. Compare a altura das colunas com os valores escritos sobre elas.
  - Antes do Faça você, mostre Planilha no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Dois gráficos podem usar os mesmos números e parecer muito diferentes. Vou olhar de onde começa a altura de cada coluna.

### 26 · Sinais, frações e operações com significado

- Juntos são 23; o maior tem o pedaço 5 a mais. Tire o pedaço: arraste, toque nele ou no botão.
- Agora somam 29 e a diferença é 13. Tire o pedaço e descubra o maior.
- **No computador** · Escolha menos três meios e multiplique por meio. Compare os testes antes de concluir.
  - Teste 1: Escolha menos três meios e multiplique por meio. Use Testar.
  - Teste 2: Mantenha menos três meios e divida por meio. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. Dividir por meio equivale a multiplicar por dois. Isso recupera menos três. Multiplicar por meio daria menos três quartos.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Agora troco comprimentos por saldos. A soma é um e a diferença é quatro. Tirando a diferença, sobra menos três para repartir em dois. O menor saldo vale menos três meios. Como voltar ao valor antes da divisão?
- **No computador** · Registre um período de um algarismo e outro de dois. Confira os denominadores. Os parênteses marcam o trecho que se repete.
  - Registrar a primeira versão: Registre um período de um algarismo e outro de dois. Confira os denominadores. Os parênteses marcam o trecho que se repete.
  - Comparar versões: Registre um período de um algarismo e outro de dois. Confira os denominadores. Os parênteses marcam o trecho que se repete.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Para cancelar a parte que se repete. O denominador vem da potência de dez menos um. Compare nove e noventa e nove.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Se um algarismo se repete, multiplico por dez e subtraio o original. A parte repetida desaparece. Para duas casas, multiplico por cem.

### 27 · Conjuntos que se sobrepõem

- 34 usam A, 27 usam B e 8 usam os dois. Onde ficam os 8? Toque na região.
- Agora: 40 usam A, 33 usam B e 17 usam os dois. Quantos usam pelo menos um?

### 28 · Duas condições precisam valer ao mesmo tempo

- 2 inteiros e 1 reduzido custam 28; 1 inteiro e 1 reduzido, 17. Leve a 2ª barra até a 1ª.
- Agora 34 e 21. Tire a 2ª da 1ª e ache os dois preços.

### 29 · Seguir, desfazer e explicar um procedimento

- A máquina triplica e depois tira 7. Saiu 32. Qual era a entrada? Desfaça um passo.
- Nova máquina: + 8 e depois × 4. Saiu 60. Desfaça os passos e ache a entrada.
- **No computador** · A máquina soma cinco e multiplica por três. Programe a volta. Cada entrada do fluxograma é uma saída da máquina original.
  - Programar: A máquina soma cinco e multiplica por três. Programe a volta. Cada entrada do fluxograma é uma saída da máquina original.
  - Testar as entradas: Selecione cada entrada e use Rodar. Ao editar, repita os testes.
  - Aguarde o resultado antes do corte. Dividir por três desfaz a última operação. Subtrair cinco completa a volta, mesmo para entradas originais negativas.
  - Antes do Faça você, mostre Fluxograma no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Se uma máquina soma três e dobra, a última coisa que ela fez foi dobrar. Para voltar, eu começo pela metade. Vou testar a volta em mais de uma saída.

### 30 · Somar linhas, colunas e diagonais sem tentar às cegas

- Qual é a soma de cada linha? Siga o plano: primeiro some todos, de 5 a 13.
- Agora os números vão de 7 a 15. Quanto soma cada linha? Use o teclado.
- **No computador** · Registre um polígono e depois outro com mais lados. Compare o giro externo.
  - Registrar a primeira versão: Registre um polígono e depois outro com mais lados. Compare o giro externo.
  - Comparar versões: Registre um polígono e depois outro com mais lados. Compare o giro externo.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. Menor. A soma dos giros externos é uma volta.
  - Antes do Faça você, mostre Geometria no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Escolho quantos lados quero, divido uma volta por esse número e repito o mesmo avanço e o mesmo giro. No fim, preciso voltar ao início.

### 31 · Lados, cantos e decomposições de polígonos

- Qual é a soma dos ângulos de um polígono de 14 lados? Do canto amarelo, trace as diagonais.
- Agora 13 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos.
- **No computador** · Registre duas inclinações de AC movendo C. Compare os ângulos correspondentes e os suplementares.
  - Registrar a primeira versão: Registre duas inclinações de AC movendo C. Compare os ângulos correspondentes e os suplementares.
  - Comparar versões: Registre duas inclinações de AC movendo C. Compare os ângulos correspondentes e os suplementares.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. As retas são paralelas e a transversal mantém a direção. Cada par de suplementares forma um ângulo raso.
  - Antes do Faça você, mostre Geometria no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Vou prolongar duas paralelas e passar uma transversal. Se deslizo um cruzamento até o outro, os ângulos correspondentes se sobrepõem.
- **No computador** · Arraste C para orientar o raio AD. Registre dois arcos menores distintos. Compare o ângulo central com o inscrito.
  - Registrar a primeira versão: Arraste C para orientar o raio AD. Registre dois arcos menores distintos. Compare o ângulo central com o inscrito.
  - Comparar versões: Arraste C para orientar o raio AD. Registre dois arcos menores distintos. Compare o ângulo central com o inscrito.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. A metade. Observe o vértice do ângulo inscrito no arco maior.
  - Antes do Faça você, mostre Geometria no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Um ângulo tem vértice no centro. O outro tem vértice sobre a circunferência. Vou marcar os mesmos extremos do arco e comparar os dois.

### 32 · Escolher e conferir as quatro operações

- Guarde as 45 peças. Cabem 6 em cada caixa. Toque numa caixa para encher.
- Agora são 33 peças e cabem 5 em cada caixa. Guarde todas.

### 33 · Comprimento, massa e capacidade: a unidade importa

- A caixa aguenta 7 kg e já tem 6280 g. Primeiro, tudo em gramas: 7 kg são quantos gramas?
- Agora aguenta 5 kg e já tem 4325 g. Quantos gramas ainda cabem?
- **No computador** · Registre uma massa e um volume. Dobre os dois e registre de novo. Escolha valores que caibam nos controles.
  - Registrar a primeira versão: Registre uma massa e um volume. Dobre os dois e registre de novo. Escolha valores que caibam nos controles.
  - Comparar versões: Registre uma massa e um volume. Dobre os dois e registre de novo. Escolha valores que caibam nos controles.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. A razão foi preservada. Comece com até duzentos e cinquenta gramas e vinte e cinco centímetros cúbicos.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Massa e volume são grandezas diferentes. Vou dividir gramas por centímetros cúbicos e comparar duas amostras.

### 34 · Semanas, meses e intervalos de tempo

- O treino das 13h40 dura 140 minutos. Quanto dele fica depois das 14h? Ande até as 14h.
- O torneio das 16h35 dura 125 minutos. Quanto dele fica depois das 17h?
- **No computador** · Saia às 23h45 e viaje quinze minutos. Compare os testes antes de concluir.
  - Teste 1: Saia às 23h45 e viaje quinze minutos. Use Testar.
  - Teste 2: Saia às 23h45 e viaje quarenta e cinco minutos. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. Os quinze primeiros minutos completam abril. Os trinta restantes já pertencem ao dia primeiro de maio.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Uma viagem começa às vinte e duas e quarenta e cinco. Depois de meia hora, ainda é o mesmo dia. Se o início mudar, em que ponto o calendário vira?

### 35 · Como saber que não existe uma escolha melhor

- Que retângulos dá para fazer com 18 quadradinhos? Mude as linhas e guarde cada um.
- Agora são 21 quadradinhos, e a lista está vazia. Teste as linhas e guarde cada retângulo.
- **No computador** · Use dois por dezoito. Compare os testes antes de concluir.
  - Teste 1: Use dois por dezoito. Use Testar.
  - Teste 2: Use três por doze. Use Testar.
  - Teste 3: Use quatro por nove. Use Testar.
  - Teste 4: Use seis por seis. Use Testar.
  - Explicar: Abra Comparar testes e responda à pergunta abaixo.
  - Aguarde o resultado antes do corte. As medidas possíveis gastam 74, 40, 30, 26 e 24 metros. A lista de divisores até seis esgota as possibilidades.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Num terreno retangular de área fixa, uma faixa estreita pode gastar muita cerca. Com um metro por trinta e seis, preciso de setenta e quatro metros. Quero provar onde parar.

### 36 · Somar e subtrair entendendo as trocas

- Calcule 6004 − 2738 no quadro, das unidades para a esquerda. Quando faltar, troque.
- Agora 9001 − 4386, sem ajuda por coluna. Troque no quadro e escreva o resultado.

### 37 · Multiplicação pela decomposição dos fatores

- O retângulo mede 32 por 14. Corte cada lado em dezenas e unidades.
- Agora 37 por 22, sem nenhuma área pronta. Corte os lados.
- **No computador** · Escolha duas raízes diferentes. Registre um x que zera a expressão e depois o outro, mantendo as mesmas raízes.
  - Registrar a primeira versão: Escolha duas raízes diferentes. Registre um x que zera a expressão e depois o outro, mantendo as mesmas raízes.
  - Comparar versões: Escolha duas raízes diferentes. Registre um x que zera a expressão e depois o outro, mantendo as mesmas raízes.
  - Justificar: Abra Minhas versões. Selecione sua explicação ou escreva o que mudou. Salve a explicação.
  - Concluir: Use os dados das versões para responder à pergunta abaixo.
  - Aguarde o resultado antes do corte. x precisa superar as duas raízes. Quando um fator zera, o produto zera. Um terreno com lado zero não tem área positiva.
  - Antes do Faça você, mostre Laboratório no computador da aula. Destaque o controle usado no exemplo, faça uma previsão e acompanhe o resultado até o fim. Reserve os dados do desafio para a tentativa individual.
  - Fala para o fim da segunda parte · Um retângulo perde uma faixa em cada direção. A área que sobra é o produto dos comprimentos restantes. Vou expandir e fatorar para conferir as duas formas.

### 38 · Dividir em etapas e interpretar o resto

- Qual é o resto de 2130 dividido por 7? Tire grupos de 7 do estoque.
- Agora 862 dividido por 8. Tire os grupos e digite só o resto.

# MP-30: capacidades e turnos de execução no Worker Python

Estado: componente revisado, qualificado e incorporado em `02e650164a`. O supervisor e o módulo Worker possuem o contrato, mas a inicialização real do Frame e a entrada do editor ainda precisam fornecê-lo. MP-30 a MP-38 permanecem abertas. Não houve ativação de runtime, merge em staging/main, banco compartilhado ou deploy.

## Preparação e revogação

O supervisor só pede as duas capacidades internas depois de o Pyodide terminar o boot. Transfere as portas uma vez; uma preparação que chega depois do encerramento fecha as portas e não revive o Worker. Um evento `prepared` forjado antes do envio real da preparação não atravessa a barreira. A pausa pedida durante o boot é conservada e enviada depois do pacote de preparação.

O Worker valida o conjunto de portas e os metadados da execução contra projeto, revisão e manifesto do snapshot recebido. Só o Turtle é admitido neste componente; a composição real e as versões continuam conferidas pelo interpretador. Metadados, getters, portas avulsas ou um motor diferente não criam o namespace. A instalação recebe o dono protegido como quarto argumento, anterior ao programa. Portas inesperadas, preparação duplicada e falhas fecham a capacidade recebida. O boot clássico continua exigindo exatamente uma porta de recursos; não foi alterado para transportar as portas da partida.

O aviso de fim é somente revogação. Não aceita credencial, porta ou nova autorização. A mensagem vai na mesma fila da resposta gráfica, para que a capacidade possa ser revogada antes de o Python continuar. Uma confirmação antiga de um pedido ocioso cancelado não reabre a execução.

## Uma vez livre do interpretador

Um evento do SDK pode acordar Python ocioso, mas não entra diretamente em Python. O Worker pede uma vez ao supervisor, que conserva a ordem entre programa, console, tarefa, missão, desenho, áudio e entrada. O supervisor só concede quando a execução está livre e não está pausada ou encerrada. Uma operação já enviada pelo console conserva sua vez; o evento continua pendente até ela terminar.

A execução do callback tem identificação própria e usa os canais gráficos/áudio/entrada existentes. Ela pode desenhar e pedir uma resposta sem ser confundida com outro comando do console. Sua conclusão devolve a execução ao estado ocioso e não produz uma resposta falsa do REPL. A espera da concessão tem o prazo comum; parar cancela a espera. Pausar retém os eventos limitados do SDK, e retomar volta a acordá-los. As filas e a entrega de efeitos continuam sendo as do cliente comum, sem segunda lógica de jogo.

## Conferência e evidências

- `47533454456`, fonte `5dd85924e216c58baa0ac322dbc6e2493cec3180`: todos os três jobs aprovados. Grupo nativo com 219 casos Bun, mais 82 regressões do cliente. Tipos completos Estúdio/cliente, Biome global e cinco checks oficiais aprovados.
- `47533719735`, fonte `db91a917675abdc8d69fa14a5f58ba7048f5a2ff`: tipos completos e Biome global, 22.701 arquivos, aprovados na árvore final. Os 35 casos do supervisor, com 800 asserções, passaram, incluindo entrada em callback e pausa anterior ao boot. A única diferença em relação à rodada anterior é esse arquivo de testes.
- `47534301272`, fonte `df63b8dc8f55281f9f56b7ad9f36fd7aeeb431d6`: tipos explícitos dos três scripts nativos novos ou usados nesta composição, que ficam fora do `include` normal do Estúdio, aprovados. A tentativa anterior `47534033925` conserva a falha da configuração auxiliar por não incluir a declaração real de módulos `.py`; a declaração foi incluída no ensaio seguinte, sem supressão ou alteração de produto.
- Onze blobs do candidato final comparados exatamente antes do aceite. O controle negativo local tornou a concessão incondicional; o teste de corrida com o console falhou, como esperado. A fonte exata foi restaurada antes da incorporação.
- O teste do módulo Worker real usa SDK, canais nativos e kernel qualificado, com um dublê explícito do interpretador. Prova a sequência do protocolo, retenção de eventos durante um console ocupado, retomada, desenho e revogação anterior à resposta gráfica. Não prova execução de callbacks Python em Pyodide nem transferência entre processos do navegador.
- Imagem exata do sandbox e distribuição Python de 129 arquivos construídas sem publicar. Hash `84d56507b081b4f3d5e9684684647635f891dcded194b0a422060de48b267619`. As 33 missões existentes e quatro casos de saúde com Pyodide sem rede mantiveram os resultados esperados, incluindo as recusas negativas. É prova de preservação da execução individual.

## Próximo trecho obrigatório

Conectar a terceira porta da sala à inicialização real do Frame, criar a sessão protegida quando o renderizador existir, passar a fábrica privada ao supervisor e conectar seu aviso de fim antes de cada resposta gráfica. A entrada de execução do editor deve preparar a revisão efetivamente salva e uma participação concreta, com revogação na troca de projeto e descarte. Conferir a capacidade e o suporte do artefato antes de transferir.

Depois disso ainda faltam quatro instâncias reais de Pyodide, Código/Ponte/Blocos, teclado/toque, privado, cem ciclos, navegadores suportados, demais motores Python e aprovação da distribuição. O componente não libera uma combinação por uma flag nem fecha C/D/F integrais.

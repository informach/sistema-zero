# MP-30: dono nativo Turtle no Frame

Estado: componente local revisado e qualificado, sem aceite global da MP-30 ou das MP-31 a MP-38. O componente ainda não é chamado pelo bootstrap de produção. Não houve merge em staging, deploy ou acesso a banco compartilhado.

## Mudança e finalidade

O dono do Frame recebe apenas comandos locais limitados, com identidade completa da execução e sequência. Capturar um modelo devolve uma referência opaca, sem admitir jogador ou adotar o desenho. Para associar o objeto à partida, ele exige o único `playerBinding` da vaga confirmada, entidade, geração da autoridade, definição e handle local atuais. Depois de esperar a entrega dos lotes do renderizador, confere novamente cancelamento, época da tela, identidade do handle e geração antes de adotar os itens reais.

A atualização de aparência usa um comando explícito `refresh`. Não reutiliza o token de um id Python recapturado e não transforma uma troca de roupa em novo vínculo de jogador. O registro tem o limite canônico de 128 entidades; liberar uma captura devolve a capacidade, sem reciclar tokens.

A ponte Turtle ganha concessões privadas de controle e câmera. O modo autoral começa sem movimento ou botões; só o dono habilita o handle real e próprio. Limpeza antiga não revoga uma concessão substituta. Pausa solta teclas; troca de dono, remoção ou recomeço revogam os vínculos. O modo anterior conserva seus controles automáticos. Estes métodos pertencem ao anfitrião, não à API Python da criança.

O fim do programa libera controles e câmera, mas mantém a aparência da partida. A retirada terminal da entidade conserva a fonte fora da pintura local; a liberação explícita tem semântica diferente e pode devolver o objeto ao programa. A geração de admissão da vaga (`seatEpoch`) também é conferida, mesmo se o número da vaga e a entidade forem iguais.

O interpretador agora sincroniza pose e estado dos vínculos depois de uma espera JSPI, antes de devolver a execução ao autor. Essa sincronização não despacha callbacks nem entra novamente no checkpoint gráfico. `bye()` ou fechamento do motor revogam os callbacks sem transformar um encerramento normal em falha do programa.

## Verificações e revisão

- Transporte com portas MessagePort reais: ordem, 32 pedidos pendentes, cancelamento, sequência antiga e prazo de 10 segundos. O processo filho usa intrínsecos do mesmo realm; não há fallback no código de produção para o Happy DOM.
- Dono do Frame: nove testes com kernel qualificado e renderizador reais, 41 asserções. O Canvas de Bun registra operações, sem prova de pixels por esse grupo. Inclui captura falsa, geração errada, cancelamento durante flush, época de tela, novo aceite da mesma vaga, refresh, limite e liberação.
- Controles e câmera: seis testes, 28 asserções. Verificam referência forjada, outro dono, pausa, perda de dono, remoção, recomeço, concessões substitutas e preservação do modo anterior.
- Codec: cinco testes, 78 asserções. JSON fechado, sem getters ou serializadores autorais e sem credenciais no retorno.
- Dono do interpretador: 19 provas no CPython 3.14.2. FFI e controlador nativo são dublês explícitos nesse grupo. As quatro provas novas falham na fonte anterior e passam na corrigida.
- Revisão da vaga: a prova nova contra a primeira versão reprova porque a troca de `seatEpoch` não era recusada. A fonte final encerra a execução e conserva a retirada terminal.

A rodada `47511126984` terminou com sucesso: 47 casos Bun no grupo SDK/portas/dono e 136 regressões Turtle, sem falha ou pulo; 12 casos de adoção nos três navegadores, seis verificações oficiais, tipos completos do Estúdio e Biome em 22.682 arquivos. A conferência adicional `47511520353` também terminou com sucesso: nove casos e 41 asserções do dono, tipos completos e Biome. Os 12 blobs finais foram comparados com a árvore qualificada antes do commit. A fonte final da última rodada está em `5cd2d429da0a0c847b24938096139b7a1f22bfe1`, execução [47511520353](https://github.com/informach/sistema-zero/actions/runs/47511520353). Essa rodada acrescenta somente duas provas ao teste do dono do Frame e repete tipos completos do Estúdio e Biome. As fontes de produção são idênticas às de `d03a88b1d3b8254b5892349342648f389b8c0deb`, execução [47511126984](https://github.com/informach/sistema-zero/actions/runs/47511126984), que também verifica regressões Turtle, geradores oficiais e os 12 casos de adoção visual nos três navegadores.

## Limites e próximo passo

O componente é uma implementação do dono protegido, não um SDK Python já instalado. O transporte é uma porta local dedicada, admitida pelo anfitrião; possuir metadados ou um modelo não basta para abrir a partida. Ainda é necessário transferir a capacidade pelo bootstrap real, ligar Worker e Frame, implementar o controlador Python dos objetos reais e aplicar suas poses antes dos callbacks. O Frame deverá invalidar referências também após o transporte gráfico, antes de responder a uma troca de tela.

O controlador real deve fornecer `synchronize()` sem callbacks e sem espera. A distribuição Pyodide fixada ainda precisa provar esse caminho e receber a aprovação do runtime. A guarda da extensão adicional permanece fechada. Não foram declarados prontos os cinco motores Python. C1 a C5 e as MP-30 a MP-38 permanecem abertas nos seus aceites integrais.

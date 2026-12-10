# MP-30: controlador dos objetos reais do Turtle

Estado: componente qualificado e revisado. Ainda não está instalado no bootstrap do editor nem foi demonstrado com Pyodide; MP-30 e C3/C4 integrais continuam abertas.

## Implementação e revisão

O controlador conserva referências fracas aos objetos reais, o registro do motor e tokens opacos do dono Worker. Só trafegam strings JSON limitadas. Primeiro publica a geometria real pelo transporte gráfico existente, mesmo com `tracer(0)`, e depois aguarda a captura nativa. Não reivindica o objeto antes da confirmação do vínculo. A sincronização depois de uma espera aplica as poses confirmadas sem RPC, pintura ou callbacks.

Trocar a aparência atualiza o modelo real sem substituir o objeto, perder a referência de pose ou remover a trava didática de movimento local. Movimentos confirmados não reenviam a geometria inalterada. A remoção da entidade torna a referência antiga terminal: não volta a ser um personagem local executável. Encerrar o controlador não apaga a apresentação da sala, cuja propriedade permanece no Frame.

A captura da definição do motor acontece sem criar Screen. O motor resolve a tela real pelos descritores capturados, sem usar getters da subclasse. Os callbacks são adiados durante atualizações gráficas e construtores reais do motor/subclasses, inclusive construtores com alias e `*args`; construtores externos do executor de testes não bloqueiam o laço normal. Não há alteração de trace ou reescrita do programa.

A revisão também encontrou a necessidade de devolver a capacidade de objetos não vinculados que saíram da tela e foram coletados. Essa limpeza usa `release`. Se o Frame já retirou o token, o dono Worker esquece sua referência não vinculada de forma idempotente. Um vínculo ainda vivo continua protegido contra release pela FFI direta.

## Verificação

- Quinze testes em CPython 3.14.2 com o Turtle real, além dos trinta testes existentes de referências e quatro da geometria. Incluem quatro tartarugas independentes, ausência de claim antes do ACK, poses sem desenho, troca de aparência, ausência de reenvio por movimento, construtores, getters hostis, retirada terminal, coleta e revogação.
- As respostas do dono Worker nesses quinze testes são duplos de FFI explícitos; não constituem prova de rede, do servidor ou da composição instalada no navegador.
- Dez testes nativos do dono Worker passam com MessagePorts reais, SDK e kernel qualificado, incluindo a nova limpeza de origem já retirada. A execução direta local teve 186 asserções.
- Controles negativos locais: retirar a guarda de construtor, a atualização da aparência ou a coleta produz uma falha em cada teste correspondente. Restaurar a implementação anterior do dono Worker reprova a nova limpeza idempotente. Arquivos restaurados em `finally`; logs locais em `.cache/turtle-controller-*-red.log` e `.cache/turtle-worker-retired-source-red.log`.
- Qualificação remota `47522245526`, fonte `13c1254850e5aac73e0d8a273907841641e9c52b`: todos os jobs aprovados. Grupo Python/Turtle com 70 casos Bun (inclui os wrappers CPython/portas), 82 regressões do cliente, tipos completos do Estúdio/cliente, Biome global e cinco verificações oficiais sem regeneração. Os sete blobs qualificados foram comparados exatamente antes da incorporação.

## Integração seguinte

Instalar o controlador antes do programa, mantendo a prioridade dos arquivos do autor e recusando um motor sombreado; transferir a capacidade pelo bootstrap real, gerar e qualificar a distribuição com Pyodide e obter a aprovação do runtime. O componente não libera uma segunda extensão por um metadado, não completa o suporte aos demais motores Python e não homologa as MP integrais. Sem banco compartilhado, merge em staging/main ou deploy.


## Conferência posterior no interpretador

A composição seguinte encontrou e corrigiu dois limites desta prova isolada: retorno booleano incompatível com o contrato de sincronização e perda da indicação de tela encerrada quando a Screen temporária era coletada. Ver [controles negativos e qualificação combinada](MP-30-turtle-instalacao-interpretador-20261205.md). Os recibos anteriores conservam suas fontes e seu escopo; não representam aceite integrado.

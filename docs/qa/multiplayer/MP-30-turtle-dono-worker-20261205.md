# MP-30: composição protegida do dono Python/Turtle

Estado: componente qualificado, revisado e incorporado. Não instala o SDK no editor, não libera a segunda extensão e não conclui MP-30 a MP-38.

## Contrato implementado

`prepareTurtleWorkerOwner` conserva as duas portas físicas no executor. O Python recebe somente o backend comum de seis métodos, uma operação nativa em JSON e um estado limitado em JSON. O controlador Python e o bootstrap real ainda precisam ser ligados; o componente não deve ser apresentado como uma prévia online instalada.

A abertura requer duas confirmações independentes: uma entrega efetiva da sala, validada pelo SDK, e a resposta `prepare` do dono nativo do Frame depois do flush do renderizador. Construir o codec ou ler os metadados não admite a execução. O prazo é `BRIDGE_DEADLINE_MS`; abortar durante a abertura rejeita `ready` e revoga ambas as portas, inclusive diante de resposta atrasada.

A captura fornece um token local opaco. Só o SDK pode pedir vínculo, controles e câmera; essas operações são recusadas na FFI nativa direta. O vínculo só aparece como confirmado depois do ACK do Frame e da nova conferência de entidade, definição, geração e vaga. Controles e câmera exigem a vaga própria. Capturas simultâneas reservam o orçamento antes da espera; liberar uma referência livre devolve uma vaga sem reciclar tokens.

O estado devolvido ao controlador contém somente tokens e poses dos próprios vínculos. Posição usa a escala real Turtle de 20 unidades por unidade do kernel, com y para cima. A orientação vem diretamente do quaternion confirmado, sem depender do histórico de movimento ou da quantidade de estados agrupados. A apresentação antiga do simulador mantém sua convenção existente. Encerrar a execução avisa o dono do Frame para liberar entradas; esse aviso precisa ser ligado ao bootstrap e não pode ser substituído por supor que fechar uma MessagePort notifica o outro lado.

## Provas e revisão

- Nove testes com MessagePorts nativas do mesmo realm, SDK e kernel qualificado. Verificam abertura, estado apenas após ACK, recusa de comandos forjados, controles de outra vaga, aborto, peer indisponível, prazo real de dez segundos e orçamento concorrente. O handler nativo dessas provas é um duplo explícito para isolar o dono Worker. A adoção do renderizador real continua coberta separadamente pelos testes do dono do Frame; isto ainda não prova a composição no navegador/Pyodide.
- Novo teste do Frame espera seu flush real antes de confirmar `prepare` e recusa execução encerrada.
- Teste de apresentação verifica a orientação nativa apesar do deslocamento; o modo anterior continua seguindo a direção do movimento.
- Controles negativos locais: retirar a reserva concorrente, tratar a captura inicial do SDK como entrega da sala ou restaurar a orientação anterior faz cada teste correspondente falhar. Fontes finais foram restauradas em `finally`. Logs locais em `.cache/turtle-worker-quota-red.log`, `.cache/turtle-worker-admission-red.log` e `.cache/turtle-native-heading-red.log`.
- Rodada local final: 34 testes Bun em cinco arquivos, zero falhas, 207 asserções; o wrapper do dono executa os nove casos nativos em processo separado. Na execução direta desses nove: 180 asserções.

Qualificação remota: `47520503492`, fonte `8ea92999368e2000d6c5389cc69f65035b258206`. O job de testes passou: 69 casos Bun do grupo Python/Turtle, 82 casos das onze suítes do cliente, cinco verificações oficiais sem regeneração. A evidência inclui CPython 3.14.2, kernel qualificado e os dois wrappers de portas nativas. Tipos completos do Estúdio e do cliente passaram, assim como o Biome global (22.689 arquivos). Os onze blobs de produção/teste foram comparados exatamente com essa fonte antes da incorporação.

## O que ainda falta

Compor o bootstrap protegido Frame/Worker, instalar o controlador real de referências/poses antes do programa, preservar o sombreamento de módulos pelo autor, gerar e qualificar a distribuição Pyodide e aprovar o runtime. As portas de outros motores, publicação, SDK/servidor e aceite integrado seguem os critérios do plano principal. Não houve alteração de banco, merge em staging/main ou deploy.

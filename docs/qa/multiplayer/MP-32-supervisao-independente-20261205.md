# MP-32/34: supervisão independente do simulador

Estado: candidato em qualificação. Não encerra MP-30 a MP-38, não libera catálogo e não autoriza publicação. A integração depende do resultado completo dos três navegadores.

## Defeito medido

A execução de diagnóstico [47465994053](https://github.com/informach/sistema-zero/actions/runs/47465994053), fonte `11705029255aff1e7f4a005680caae9447b5acad`, capturou no WebKit uma resposta concluída em 63 ms. O pedido entrou no Worker no mesmo milissegundo em que saiu da página. O timer da página só rodou aos 142 ms, 79 ms depois da resposta pronta, e encerrou uma sala saudável. Isso separa o cálculo do atraso de entrega na interface. A pausa artificial de 250 ms no chamador não reproduziu isoladamente o defeito, pois a ordem de despacho de timers e mensagens varia.

O runner diagnóstico preservou a revogação no prazo original e adiou exclusivamente a morte física por até 500 ms para colher a resposta. Nenhuma confirmação tardia foi aplicada. Esse mecanismo não está no produto e não serve como aceite de segurança.

## Correção

O caminho normal cria um Worker supervisor confiável, que possui o Worker calculador. O supervisor serializa os pedidos e mede o passo fora da interface. O prazo do kernel continua em 100 ms, sem alteração das regras, física ou cinco instâncias WASM. Preparação conserva 20 s e controles 2 s. A página tem uma guarda separada de transporte de 22 s; ela não concede mais tempo ao cálculo.

A fila aceita até 256 pedidos pendentes, além do ativo. Resposta antiga, sequência inválida, lote com vários ticks, fila cheia, erro ou timeout encerram o calculador antes de informar a falha. O descarte normal aguarda a confirmação de que o filho foi encerrado, e termina então o supervisor. Ausência dessa confirmação é uma falha de limpeza explícita. Não se depende da coleta de lixo para terminar um cálculo travado.

A composição agora possui dois Workers do anfitrião e as mesmas cinco instâncias WASM. O código da criança não recebe nenhum deles. O Core acrescenta somente o subpath puro `./multiplayer/limits` ao mapa de exports; os valores, versão e implementação dos limites permanecem iguais. Nenhuma otimização experimental de `rule-wire.ts` está incluída.

## Evidências já verificadas

A execução [47468135227](https://github.com/informach/sistema-zero/actions/runs/47468135227), fonte `c5245da336ce57f88ce20069c621751f471f42cb`, aprovou 103 arquivos isolados, 2.336 testes e 474.283 verificações, sem falhas. Incluem SDK real, motor, ponte, autoria, simulador e o caminho normal com Workers aninhados. As quatro conferências de geração passaram: bootstrap, cópias dos motores, cenário 3D e perfil de validação.

Essa execução inteira reprovou: duas fixtures novas tinham caminhos relativos incorretos, impedindo o build do navegador e o typecheck do Estúdio. Os imports foram corrigidos antes da execução seguinte. Os 24 arquivos de código/teste do candidato foram comparados por blob; entre as duas fontes de QA, só esses dois imports de fixture diferem. Os resultados de regressão não são extrapolados para código novo de produto.

A execução [47468760731](https://github.com/informach/sistema-zero/actions/runs/47468760731), fonte `c2a38e7e98a63a7c986b4eb8b0b25ff4a7936abc`, roda os tipos completos e a prévia real em Chromium, Firefox e WebKit, sem retries. Inclui cem recomeços pela fábrica salva, quatro documentos, revogação de transportes pelo reset, cálculo não cooperativo, falha de carregamento do supervisor, fonte preservada, teclado, toque, privado e ataques a protótipos. Os tipos completos e o Biome passaram. Firefox aprovou os 12 casos, inclusive cem recomeços em 5,3 min. Chromium e WebKit aprovaram 11 casos cada e reprovaram os cem recomeços por participação indisponível. Portanto, 34 casos passaram e dois falharam, e o candidato inteiro permanece reprovado. O cálculo deliberadamente travado e a falha de carregamento foram aprovados nos três navegadores.

A fonte de diagnóstico `293af9d8df308a9f082be30b360940c175a81ecd`, execução [47469806625](https://github.com/informach/sistema-zero/actions/runs/47469806625), registra o ciclo, o estado público e as fronteiras do pedido que falhar. Exclusivamente nessa fonte, mantém a revogação aos 100 ms e conserva o calculador por até 500 ms para colher a resposta tardia. Isso não está na árvore de implementação nem conta como aceite de prazo.

## Limites do aceite

A prova de temporização usa um calculador deliberadamente não cooperativo, controlado pelo supervisor de produção. As provas de física e apresentação usam o kernel qualificado real. Os testes unitários de fila e prazo usam portas e relógio determinísticos; não substituem as provas com Workers e navegador.

A cobertura de toque mantido usa entrada nativa do Chromium. Firefox e WebKit conferem ponteiro mantido e toque confiável nas ações; não se afirma que receberam dedo mantido pela API de teste.

Servidor, publicação, módulos Python, outros motores na autoria real e homologação assinada continuam pendentes. O CI geral anterior usa uma fonte antiga e conserva seus resultados reprovados.

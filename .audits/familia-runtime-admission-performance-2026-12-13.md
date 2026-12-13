# Admissão3D: correção e desempenho precisam passar juntos

A imagem8396e4f0d9/49047884175 passou na matriz nativa completa49051647396:
20corretos e três amostras de cada um dos quatro controles. O CI completo8396
também passou em49047886949. Isso não autoriza sua promoção enquanto houver
regressão de desempenho.

A comparação pareada49052395715 usou imagens preservadas, quatro pares em
ordens alternadas, o mesmo runner e4CPU/3GiB por container, sem reconstrução.
35d: média29.660ms, faixa29.350–30.365ms, pico547.876.864bytes.
8396serial: média44.220ms, faixa44.029–44.519ms, pico327.589.888bytes.
Todos os veredictos corresponderam, mas o tempo cresceu49,1%. **Promoção bloqueada.**

Os timings da candidata mostram14.063,5ms de preparação e27.208,6ms de ações
somadas por lote. O custo fixo de executar todos os mundos em sequência domina.
Não se reduz prazo, duração de tecla, observação ou critério para compensar isso.

O diagnóstico49053552008 comparou a imagem serial com uma variante explícita
de dois contextos isolados no mesmo navegador: cinco cenários, dois pares por
cenário, todos os veredictos e nenhum erro genérico. Na VM do cenário correto,
49.071/50.260ms viraram37.096/37.886ms. Nos outros cenários, cerca de32s.
É uma exploração com script montado e hashes próprios; não é imagem elegível,
nem comparação conclusiva com a baseline35d de dois navegadores.

A investigação seguinte mede o limite de threads do renderizador sem modificar
o jogo. O [SwiftShader lê ThreadCount de SwiftShader.ini](https://github.com/google/swiftshader/blob/master/src/System/SwiftConfig.cpp)
e, por padrão, dimensiona o scheduler pelos processadores disponíveis. O
[configurador abre o caminho relativo recebido](https://github.com/google/swiftshader/blob/master/src/System/Configurator.cpp).
Essas fontes justificam uma hipótese, não provam a versão/configuração da imagem.
O diagnóstico registra suporte no binário real, diretório e contagens de threads
dos processosGPU. Ausência dessa prova não pode virar afirmação de configuração aplicada.

Os arquivosINI e os scripts alternativos pertencem somente ao diagnóstico
sintético em GitHub. Nenhuma mudança de renderizador ou de concorrência nova
foi aplicada ao runtime de produto. A solução escolhida ainda precisa de perfil
oficial, imagem nova, matriz completa, comparação pareada sem regressão e CI exato.

O diagnóstico49055060062 terminou com todos os veredictos esperados nas quatro
variantes e nos cinco cenários. Porém, todas as listas de processosGPU vieram
vazias: o filtro por linha de comando não identificou o processo real. Portanto,
nenhuma conclusão sobre ThreadCount está autorizada por essa execução. As
variantes comINI não demonstraram ganho consistente sobre shared2.

A coleta passa a consultar os PIDsGPU do próprio navegador por CDP e exige
encontrar pelo menos um processo; uma lista vazia agora falha explicitamente.
Continua sendo diagnóstico sintético, sem elegibilidade de publicação.

O diagnóstico corrigido49056345791 terminou nos cinco cenários. No cenário
correto, CDP identificou um GPU real, com diretório de trabalho correto e os
marcadores de configuração no binário. Porém, a contagem permaneceu4threads
nas variantes padrão,INI1eINI2: configuração efetiva não demonstrada. OsINI
nunca passam ao produto e essa hipótese é descartada por falta de efeito.

A candidata seguinte mantém um único navegador e admite dois contextos apenas
no clássico sem capturas com navegação3D, que já usa o sandbox de quatro núcleos.
Key-only, capturas e os outros modos conservam a admissão anterior. A mudança
não altera viewport, densidade, passos, relógios, geometria, critérios ou ordem
dos resultados. Não há compartilhamento de estado entre contextos. Impacto5,
confiança4, esforço2: score10. Os diagnósticos de shared2 motivam a candidata;
não provam ganho sobre35d. São obrigatórias imagem nova, matriz completa,
comparação pareada e CI exato antes de qualquer promoção.

Imagem nova49058094161/42f4892d56:ID
sha256:0f4cb29cb2f998fb322258e60f592a192f60c1b573adfca7d2d1097f8e043f95.
Os quatro controles nativos49060686409 passaram3amostras cada; o correto20
ainda estava em andamento. A comparação49060688924 teve quatro pares e todos
os veredictos corretos: baseline30.724ms, candidata32.066,5ms (+4,37%).
Picos541.388.800→447.553.536bytes (-17,33%). Ainda não é uma candidata aceita
para publicação: a regressão de tempo precisa de resolução.

A próxima investigação separa a configuração efetiva do renderizador do diretório
do projeto. A hipótese é que o arquivo no workspace não é o caminho efetivo
permitido ao processoGPU. O diagnóstico monta umINI de confiança somente leitura
na raiz imutável do runtime e muda apenas o diretório de lançamento do navegador,
mantendo a raiz absoluta do projeto, mundos, passos, relógios e critérios. CDP
deve demonstrar mudança real das threads; se não demonstrar, não se conclui que
a configuração foi aplicada. Nada disso entra no produto sem evidência própria.

O nativo49060686409 concluiu32/32amostras,160veredictos e nenhum erro genérico;
os20corretos tiveram mediana32.369,5ms/p95por posto32.626ms. A promoção continua
bloqueada pelo comparativo, não por falta de prova funcional.

O diagnóstico49061743085 também concluiu os cinco cenários com todos os
veredictos esperados. CDP confirmou o diretório confiável nas variantes novas,
mas os workersGPU permaneceram4em todos os modos. Não há efeito demonstrado
da configuração, nem ganho consistente. A hipóteseINI é descartada também nesse
diretório; não se altera sandbox, relógio ou critérios para forçá-la.

Foi reproduzido e removido o antigo modo diagnóstico isolated2: seus anchors
anteriores à instrumentação já não correspondiam ao launcher da imagem pinada.
O modo padrão atual só oferece baseline/shared2; as experiências históricas
continuam preservadas em seus artefatos, sem um caminho inválido no executor.

A próxima medição usa as mesmas imagens35d/42f sem reconstrução ou sobreposição,
com quatro pares alternados no mesmo runner. Ambos os scripts preservados já
oferecem SZ_CHECK_TIMINGS; agora os dois lados coletam as mesmas fases. O host
lê também contadores cumulativos de CPU/throttling do cgroup ao terminar, sem
polling nem mudança de orçamento. Isso permitirá comparar a origem da diferença
de tempo no mesmo ambiente. Não é nova otimização nem aceite da regressão4,37%.

O perfil49065220390/22573affd4 passou os quatro pares corretos, mas confirmou
regressão5,37%:35d30.989,25ms vs42f32.652,75ms. CPU cumulativa112,35→116,70s;
throttling médio inferior a0,4ms nos dois lados, sem evidência de limite de CPU
artificial a aumentar. A soma das leituras observe passou3.102,39→4.548,60ms;
as ações, que também contêm checkpoints,31.021,72→33.753,93ms. Fases somadas
sobre mundos concorrentes não representam latência total e não devem ser somadas
de novo às ações ou ao ready, que contém models-ready.

O caminho dos checkpoints fazia uma chamada CDP por valor. A candidata seguinte
agrupa somente valores do mesmo ponto, com o leitor nativo existente, em lotes de
até6; a lista inicial de até9valores vira duas chamadas. A ordem e todas as
posições/leituras permanecem, inclusive alvos repetidos; não há deduplicação de
getters, respostas esperadas na página ou fallback após falha. Texto e console
conservam seus leitores separados. Os passos, holdMs, relógios, prazos, densidade,
predicados, navegador e concorrência não mudam. Impacto3, confiança4, esforço2:
score6. A prova focal falhou antes; após a implementação,8casos/19asserções
passaram, incluindo a cobertura transitiva real do Docker e o mundo protegido.
Ainda exige geração oficial, imagem, matriz32 e comparação pareada; não é aceite.

A revisão da candidata acrescentou um controle para os8textos: o primeiro
agrupador iniciava só uma leitura isolada por vez. O controle falhou1/8 e agora
prova as8leituras iniciadas juntas. Promise.all conserva a posição dos grupos e
trata rejeições em trânsito; somente os valores do mesmo ponto são agrupados,
com o limite6preservado.9casos/21asserções focais aprovados. Esta alteração exige
novo perfil e nova imagem; a imagem a9c88a1123 anterior não qualifica este código.

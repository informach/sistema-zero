# MP-36: revisão da integração

Estado: integração local revisada e verificada na branch privada `feat/multiplayer-completo-20261129`. A MP-36 inteira continua aberta e não está homologada online. Nenhum push, merge, deploy ou acesso a banco compartilhado. A MP-09 está concluída separadamente, em `f6b62dace`.

## Recebimento

Ponte recebida: `ab57b50d9`, `1a94c9214`, `d27cca989`, `96fc2185b`, `b6a24d0d3`, `c1a34c7d3`, `ebaea61b8`. Complemento: `97891810f`, `03f286720`, `51aa4ccf7`, `95c4f1256`, `2fd87ce23`, `3e5f4be2f`, `53561cc88`, `c24cb5e13`, `956657922`, `7fd481afa`.

Os 17 commits foram incorporados até `59e199117`. O conflito no perfil gerado do studio-runtime foi resolvido pelo gerador oficial sobre as fontes atuais, preservando a evolução posterior da frente principal. A base comum `replicaAdapter` já existe desde a revisão MP-35; é reutilizada.

## Lista de trabalho

- [x] Conferir escopo, dependências e incorporar os 17 commits em ordem.
- [x] Revisar APIs do motor, ponte, recursos, lifecycle, gerador e correções externas; reproduzir e corrigir achados.
- [x] Implementar o adaptador fino do Jogo 3D sobre a base comum e qualificar o driver/harness nos três modos.
- [x] Qualificar as fixtures com kernel e controlar aquisição parcial, ticks e encerramento.
- [x] Verificar Chromium, Firefox e WebKit, pixels, controles, ciclos e acessibilidade; preservar evidências reais.
- [x] Regenerar/conferir os artefatos afetados, tipos completos de Studio/Core e suíte completa isolada, com fontes congeladas.
- [x] Full review, recibo, estado parcial no plano e commit local das correções.

## Achados confirmados e correções

Seis regressões falharam na entrega recebida (três em `hostApi.test.ts`, três em `game3dRuntimeBridge.test.ts`) e passaram após as correções: descarte recursivo da ponte, HUD interrompendo limpeza, réplica inválida retida, camadas vazias sem limite, ausência de aviso de descarte antes da primeira cena e restart antigo atingindo novo `runProject`. As duas suítes aprovaram 31 e 27 testes após essas correções.

O descarte marca o estado terminal antes dos observadores, tenta liberar cada recurso e agrega erros. A ponte só registra uma réplica depois de apresentar um estado válido. O motor limita também camadas vazias e invalida trabalho adiado por época de execução. Novo projeto reinicia a reserva de restart das regras.

Uma sétima regressão reproduziu quaternion de componentes finitos grandes virando quaternion nulo por overflow. A normalização agora divide pela maior componente antes de calcular o comprimento, preservando o caminho exato dos quaternions unitários do kernel. O teste falhou antes e passou depois.

Dois testes posteriores mostraram escala e cápsulas com medidas físicas válidas sendo reduzidas pelo clamp didático. A escala do anfitrião e as primitivas da camada de apresentação passam a conservar a dimensão positiva validada; os blocos e primitivas da criança preservam o clamp existente. Medidas inválidas da apresentação são recusadas e devolvem a vaga. As duas regressões falharam antes e passaram depois.

O mesmo limite apareceu no GLB: a API didática de modelos limita o tamanho a 200. A ponte passa a criar o arquivo em uma unidade do motor e aplicar a escala final autorizada, como já faz com as primitivas. Uma décima regressão falhou com 200 no lugar de 300 e passou com 300 tanto na reserva quanto no GLB carregado. Não há alteração da colisão, do loader nem dos limites didáticos para resolver a conversão de unidades.

## Adaptador, harness e fixtures

O adaptador `game3d.ts` usa `createReplicaAdapter`, sem cópia da conciliação, fila ou deduplicação. O registro oficial local passou nos três modos: 92/104/92 checagens, incluindo híbrido, privado e replay. O harness observa coordenada Z e quaternion reais da cena, com fixtures negativas que adulteram separadamente cada um e são recusadas. Reinício de projeto assíncrono é aguardado pelo evento real do motor. Os dois testes de motor ainda não registrado agora usam `game-3d-advanced`; o caso negativo permanece.

A fixture oferece entradas distintas para probes da ponte e integração do adaptador. A página usa a segunda: não cria nem move réplicas por fora do adaptador e não mantém fila paralela de teclado. A observação compara objetos nativos à vista confirmada/prevista, sem escrever na cena.

A criação parcial registra janelas e pontes antes de executar a fábrica; falha ao adquirir a segunda janela limpa a primeira. Step/reset são serializados e o encerramento espera trabalho em andamento, tenta todos os recursos e permite repetir a limpeza se ela falhar. Os cinco testes novos de integração aprovaram na cobertura final, incluindo parque/teclado/reset/encerramento; o arquivo terminou em 58,70 segundos, com 49 asserções.

O primeiro navegador passou na partida renderizada e no Axe, mas revelou uma falha da integração nova: o seat guardava a visão anterior ao reset. O trace registrou `Esta visão é de uma participação anterior`; a rodada preliminar foi interrompida, sem considerá-la aprovada. O teste do parque reproduziu a falha no Bun. O seat agora consulta a visão vigente; o caso passou nos três modos, incluindo teclado, reset e encerramento com tick pendente, 36 asserções. O teste de ciclos passa a encerrar a espera imediatamente quando a página registra erro, mantendo o orçamento original e a exigência das cem voltas. As rodadas seguintes partiram das fontes congeladas, com os resultados finais abaixo.

O ensaio seguinte aprovou oito de nove casos. O WebKit completou as cem voltas mas seu GLB da tela 3 chegou só na volta 39, aumentando a GPU de oito para nove geometrias; depois a contagem oscilou apenas entre esses valores. O teste usava o máximo das primeiras dez voltas como referência e media estados de assets diferentes. A referência agora é produzida antes das voltas, aguardando explicitamente os modelos previstos e dois quadros desenhados. Ela não é deduzida do máximo das cem amostras. Os três navegadores aprovaram as cem voltas/dez encerramentos com essa medição: geometrias `[9,9,9,8]`, texturas `[3,3,3,3]`, sem exceder a referência. CDP mede apenas Chromium; os outros navegadores registram heap nulo. O orçamento de tempo não aumentou. Depois da alteração final da escala de GLB, os nove casos completos foram repetidos e aprovados, incluindo Axe.

Tipos completos de Core aprovados. A primeira checagem global de Studio encontrou só o getter do quaternion inferido como vetor genérico; o getter declara os quatro componentes sem cast e a repetição aprovou. A conferência final de Studio após as dez correções também aprovou, com saída zero. Biome aprovou os arquivos de código e de evidências. O snapshot das fontes funcionais foi registrado em 02/12 às 22:17; depois só o teste transversal de orçamento foi incluído. A comparação final dos hashes não encontrou desvio. O typecheck global de Studio também foi repetido depois desse ajuste, com saída zero.

Seis conferências dos geradores aprovadas sobre a base reconciliada: scene3d-runtime, exemplos Jogo 3D, exemplo de cenário Jogo 3D, cópias Pro, declarações Pro e perfil de validação do studio-runtime. Nenhuma saída gerada foi editada à mão. O novo caminho do Core exporta o arquivo existente sem dependência do barril HTTP.

## Orçamento do runtime e cobertura global

A execução completa isolada descobriu 1.055 arquivos em 322 processos. Os primeiros 239 grupos aprovaram; o grupo 240 executou seus 252 arquivos com 5.707 aprovações e quatro falhas, todas da catraca de payload do Jogo 3D. A reprodução isolada confirmou oito casos, quatro aprovados e quatro reprovados. A causa é o crescimento funcional das APIs oficiais; os testes individuais da entrega não incluíam essa catraca transversal.

O contrato do teste permite aumento com justificativa escrita ao lado do limite. Foram medidos os quatro payloads reais, com hash, no Bun 1.3.11 do Windows. O contêiner `oven/bun:1.3.11`, sem rede e com montagem somente de leitura, comprimiu exatamente os mesmos bytes e conferiu os hashes. Isso mede os dois compressores; não é uma execução dos jogos no Linux. O [recibo do payload](MP-36-integracao-payload.json) conserva as medidas. A variante completa tem 259.049 caracteres, gzip de 72.704 bytes no Windows e 70.076 no Linux; são aproximadamente 11 mil caracteres adicionais pelas APIs de ciclo de vida, câmera, transformação e apresentação, sem adaptador, física ou rede duplicados no motor. Os tetos novos ficam próximos de cada medida, sem mudar os dos outros motores. Oito casos passaram depois do ajuste documentado.

Para evitar repetir os 239 grupos aprovados sem alteração, a conferência conserva esse primeiro trecho e executa novamente o grupo 240 e todos os 82 seguintes, com a mesma descoberta, agrupamento e comando `bun test` do runner oficial. O orquestrador local em `.cache` apenas seleciona o sufixo; não muda fontes, casos, limites de tempo ou isolamento do runner commitado. O snapshot confirma zero alterações nas fontes funcionais; só o teste de orçamento foi acrescentado ao snapshot final da retomada. A cobertura consolidada terminou com todos os 322 grupos executados: 13.331 testes aprovados, sete pulados e nenhuma falha pendente após a correção do orçamento e a repetição integral do arquivo Python. Os 82 grupos finais saíram com código zero. O [recibo estruturado](MP-36-integracao-recibo.json) discrimina cada trecho, as ocorrências e os hashes das fontes. Não se declara uma única execução global com saída zero.

Na repetição do grupo 240, a catraca aprovou e os 252 arquivos chegaram ao fim, com 5.710 aprovações e um timeout: `Python recusa autoridade por alias das regras`, aos cinco segundos. Esse caso havia aprovado na primeira execução global. O arquivo inteiro do compilador foi repetido sem alterações e sem ampliar prazo: 36 aprovações, zero falhas, 8,40 segundos. Não se atribui causa específica ao atraso sem reprodução; a ocorrência fica registrada. Os 82 grupos seguintes foram executados separadamente, preservando todos os casos e o isolamento oficial. Não houve mudança do runner do CI para encobrir a ocorrência.

O suporte local continua parcial: convexos e heightfields sem modelo usam caixas de apresentação, enquanto o kernel conserva a colisão real. A visualização fiel dessas formas sem modelo ainda precisa ser implementada ou restringida no contrato de recursos antes da homologação do produto; a caixa não equivale à malha de colisão. Esta revisão não homologa a fidelidade de malha de todo recurso. Os ensaios de navegador são desktop automatizado; celulares físicos, controles completos e toque/gamepad permanecem nos aceites correspondentes. Servidor, reconexão real, direitos e publicação continuam fora do aceite local.

## Evidências finais do navegador

A última execução, após a correção da escala dos GLBs, aprovou os nove casos em 5,7 minutos, com saída zero. Os três navegadores verificaram pixels, cápsulas, teclado real, câmera própria, pausa/retomada, GLB atrasado e reserva da tela 4, Axe nos dois temas e cem recomeços/dez encerramentos. A página encerrou sem iframes retidos. A referência de GPU foi `[9,9,9,8]` geometrias e `[3,3,3,3]` texturas, e nenhuma das cem voltas excedeu esses valores.

| Navegador | Evidência de desenho | Recursos e ciclos | Temas conferidos |
| --- | --- | --- | --- |
| Chromium | [Pixels](MP-36-integracao-chromium-pixels.json) | [Ciclos](MP-36-integracao-chromium-ciclos.json) | [Claro](MP-36-integracao-chromium-claro.png), [escuro](MP-36-integracao-chromium-escuro.png) |
| Firefox | [Pixels](MP-36-integracao-firefox-pixels.json) | [Ciclos](MP-36-integracao-firefox-ciclos.json) | [Claro](MP-36-integracao-firefox-claro.png), [escuro](MP-36-integracao-firefox-escuro.png) |
| WebKit | [Pixels](MP-36-integracao-webkit-pixels.json) | [Ciclos](MP-36-integracao-webkit-ciclos.json) | [Claro](MP-36-integracao-webkit-claro.png), [escuro](MP-36-integracao-webkit-escuro.png) |

O heap da página no Chromium foi de 6.404.600 a 8.178.468 bytes, medido por CDP após coleta. Firefox e WebKit registram `null`, pois não oferecem esse medidor. Isso não mede heap nativo do kernel nem equivale a um ensaio de capacidade do servidor. As cenas, listeners, instâncias e recursos WebGL são conferidos pelas asserções próprias. A captura clara do Chromium também foi inspecionada visualmente: quatro telas com padding, números e símbolos além das cores, controles legíveis e aviso explícito de teste local.

As seis conferências de geração foram repetidas no fim e aprovaram. O perfil de validação é `82310d3213859c94bc71f1d4b3ce508488ee48ad2692fcd0cfe3da9c90b4fe50`; reconstruir a imagem do studio-runtime antes de qualquer futuro deploy desse perfil. Não houve deploy nesta entrega.

A sessão externa pode avançar na [entrega local da MP-37](MP-37-tarefa-local-20261202.md), em arquivos próprios. O adaptador/registro comum fica nesta frente; a MP-36 inteira permanece aberta para MP-18/21/22, publicação, direitos e aceites online. O total integralmente aceito continua em 11 de 64; este aceite local não marca a MP-36 inteira.

## Encerramento da revisão local

O [recibo do harness](MP-36-integracao-harness.json) foi regenerado no final, com as fontes atuais: 92 checagens em cooperação, 104 em turnos e 92 em ação competitiva, todas aprovadas. Ele registra os hashes de kernel, runtime, regras e adaptador compartilhado. O full review final conferiu descarte, aquisição parcial, gerações, entrada, privado, observação nativa, orçamento, geração, escopo e coerência do plano; os limites pendentes estão descritos acima e a caixa global da MP-36 permanece aberta. Não houve push, merge, CI remoto, deploy ou acesso a banco compartilhado.

O commit das correções e da integração é `ec888dd0f`. Os hashes originais de congelamento são dos bytes da cópia de trabalho Windows; o recibo também registra `sha256Lf` para conferir textos normalizados em LF no Git e preservar portabilidade das evidências. Imagens conservam seu hash binário.

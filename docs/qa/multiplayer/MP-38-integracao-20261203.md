# MP-38: revisão de integração local, 03/12/2026

Estado: revisão e integração local aprovadas em 03/12/2026, na branch `feat/multiplayer-completo-20261129`. A entrega externa final é `21e93a098`, na branch `feat/multiplayer-world3d-mp38-revisao`. A MP-38 completa permanece aberta para as dependências online e os demais limites abaixo. Não houve push, merge, deploy ou acesso a banco compartilhado.

## Lista de trabalho

- [x] Conferir e incorporar os commits novos, preservando as correções comuns já integradas.
- [x] Revisar mapa, motor, recursos, ponte e limites contra o plano.
- [x] Registrar o motor no runner/harness e atualizar os negativos.
- [x] Integrar o mapa ao compilador comum com validação e diagnóstico antes de publicar.
- [x] Reproduzir e corrigir os achados com regressões.
- [x] Conferir tipos globais, geração e regressões, em processos isolados.
- [x] Conferir Chromium, Firefox e WebKit e os ciclos de recursos.
- [x] Revisar as evidências e preparar o aceite local para registro.

## Coordenação

A [próxima tarefa externa é MP-39](MP-39-delegacao.md). A outra sessão mantém o Turtle em worktree própria; esta frente mantém contratos comuns, compilação e integração. Nenhum deploy, push, merge ou acesso a banco compartilhado faz parte desta revisão.

## Incorporação

Os 22 commits novos foram incorporados em ordem, até `48caff90a`. Os commits externos `727911390` e `187fd465e` correspondem às correções desta frente já presentes (`1c1877194` e `4aedf8699`) e não foram duplicados. A worktree externa permanece intacta.

## Achados da integração

| Área | Problema | Correção e prova |
| --- | --- | --- |
| Compilação | As fixtures anexavam o mapa depois do recibo; o hash desse recibo não era o das regras executadas. | O compilador recebe um port confiável de captura, valida e anexa o mapa antes do hash e do recibo. Três casos reprovam no compilador recebido e passam no novo. |
| Compilação | Não havia recusa comum de mapa ausente, malformado, fora do orçamento ou com água sem suporte. | Validação da foto; recusa localizada com sugestão antes de gerar artefato. Cenário do Molda e água alagando o terreno ficam recusados, sem simulação substituta. |
| Captura | A foto podia ficar antiga depois de mudar o mundo individual. | Nova captura consulta o estado atual; ao suspender o jogador, a foto atual é congelada para a participação. Regressão reprovou antes e passou. |
| Mundo | A API individual podia modificar terreno e construções durante a partida compartilhada. | APIs de construção recebem diagnóstico durante a suspensão; empurráveis locais param. Ao voltar ao jogo individual as edições voltam a funcionar. Regressão reprovou antes e passou. |
| Catálogo de apresentação | Um `kind` inexistente era tratado como entidade invisível do mapa. | Índice inteiro limitado ao catálogo desta sala; nada fica vinculado na recusa. Regressão reprovou antes e passou. |
| Definição e pose | Um handle podia receber outra definição; entidades do mapa aceitavam poses diferentes do mundo publicado. | Definição exige handle novo; poses do mapa são verificadas. Regressões reprovam antes e passam. São aceitas apenas a representação inicial e a conversão `f32` legítima exportada pelo Rapier após o primeiro passo. |
| Estado completo | Um pacote sem o terreno era aceito e o chão continuava desenhado. | Validador de invariantes do motor, chamado pela base comum antes de alterar ligações ou efeitos; prova negativa de remoção preservada e três testes de integração aprovados na rodada final. |
| Recursos | O anel de seleção não ocupava uma vaga na camada. | Alocação e devolução pelo caminho comum; teste de teto reprovou antes e o arquivo completo passou com 34 testes. |

## Runner e fronteiras

O Mundo 3D usa o adaptador fino real no runner. A observação distingue as réplicas móveis do terreno e dos chunks já desenhados no mundo publicado. Esses últimos continuam com ligação e geração verificadas e exigem a checagem `immutable-world-reset`; não há malha fictícia para satisfazer uma contagem. Uma fixture que adultera essa prova reprova o harness. Os negativos de motor não registrado passam a usar `python-turtle`.

O cenário comum inicialmente colocava os heróis em `y=0`, dentro do heightfield do mundo. Foi corrigido o mundo da fixture, colocando seu chão abaixo da cena neutra; as asserções originais de direção e deslocamento foram preservadas. Os três modos, incluindo o cenário híbrido, passaram também com a validação final do estado completo.

Os cinco motores JavaScript passaram pelo comando oficial `test-multiplayer-adapters.ts --all-modes --target=browser`, em processos sequenciais: quinze combinações aprovadas. O alvo `browser` desse runner é uma bancada de cena no Bun, sem pixels; a prova de pixels pertence à bateria Playwright. O [recibo do harness](MP-38-integracao-harness.json) registra as checagens e hashes de kernel, regras, terreno, geometria, runtime e adaptador. Os hashes de runtime e das fontes normalizadas do adaptador foram recalculados depois dos comandos e correspondem aos quinze recibos. O kernel qualificado tem hash `c10a1c5186323f3a1cd22d8810d0d3872519254af9347916c6f775a8361c56c6`.

As doze combinações dos quatro motores anteriores conservam exatamente os hashes de estado e apresentação do [recibo da MP-37](MP-37-integracao-harness.json). A comparação não inclui o Mundo 3D, que só entrou no runner nesta integração.

## Payload

O [recibo dos mesmos bytes nos dois compressores](MP-38-integracao-payload.json) registra +763 caracteres nas duas variantes: completo 378.300, sem cenário 370.533. Gzip completo: 111.054 no Windows e 106.781 no Linux; sem cenário: 108.897 e 104.715. A imagem Linux foi `oven/bun:1.3.11`, sem rede e com montagem somente leitura. Essa prova mede compressão, não executa o mundo no Linux. Os tetos dos outros motores permanecem iguais.

## Verificação transversal

O [recibo consolidado da suíte](MP-38-integracao-suite.json) contém **13.515 aprovações e sete testes pulados**, em 1.073 arquivos e 337 processos. Os 239 grupos iniciais, vinte da primeira retomada e 78 da retomada final cobrem grupos únicos, sem somar repetições. Todos têm resumo completo, zero falhas e zero erros. Não foi uma execução global única limpa; as ocorrências e a consolidação estão descritas abaixo.

Tipos globais do Estúdio e do Core aprovados. As oito conferências de geração passaram sem produzir arquivos. A suíte oficial descobriu 1.073 arquivos em 334 processos; os primeiros 239 passaram. O processo 240 terminou com 5.788 aprovações, dois timeouts de cinco segundos no compilador Python e uma rejeição tardia associada ao timeout. O arquivo inteiro do compilador repetido sozinho passou com 36 testes em 8,99 s, mantendo os limites de tempo.

O executor passou a isolar os três arquivos do compilador, que usam subprocessos reais de CPython, como já isola Workers e WASM. A seleção permanece de 1.073 arquivos e agora tem 337 processos. A retomada explícita `--from=src/official-extensions` repete o grupo afetado e todo o restante; informa que verifica apenas o sufixo e é proibida com `CI=true`/`CI=1`. Grupo inexistente e tentativa de retomada em CI foram recusados nos checks do comando. Não se declara uma execução global única com saída zero.

Essa retomada aprovou mais vinte grupos, incluindo os cem ciclos do Mundo 3D em 315,34 s. O arquivo seguinte encontrou um teste antigo que tentava juntar outro mapa a `compiled.rules`; agora esse resultado já inclui o mapa e seu recibo. O caso foi ajustado para exigir a recusa do mundo excedente pelo compilador comum, com código de orçamento, caminho localizado e sugestão. O arquivo inteiro e todo o sufixo foram retomados de `world3dKernel.test.ts`. A alteração posterior ao typecheck global é restrita a esse teste e à organização do executor; nenhuma fonte de produto mudou.

Os cem ciclos do Mundo 3D no Bun passaram nas asserções de réplicas, geometrias, materiais, ouvintes, cinco instâncias do kernel e teto de 16 MiB de crescimento de heap. O delta exato não foi impresso nesta rodada, portanto não se reutiliza o número da entrega externa como medição da integração. O ensaio comum do Jogo 2D também passou, com crescimento de RSS de 12,36 MiB. São métricas diferentes, de processos diferentes.

A execução desta frente manteve um único processo pesado por vez. Durante a suíte, a memória livre variou com as outras aplicações e chegou temporariamente a cerca de 1,2 GB, recuperando-se sem outra interrupção. Nenhuma aplicação da dona foi fechada. A bateria de navegadores começou com aproximadamente 6 GB livres, depois de terminarem os runners.

## Navegadores e interpretação das provas

**Nove casos aprovados em 13,3 minutos**, com saída zero: seis verificações funcionais e três ensaios de cem ciclos. Nenhuma exigência de pixels, teclado, acessibilidade, contadores ou número de ciclos foi reduzida. Os três navegadores encerraram com zero iframes e conservaram os recursos dentro da medição inicial: geometrias 8/8/8/35 e cinco texturas por tela. Chromium mediu heap de 8,65 a 19,74 MiB, crescimento de 11,09 MiB abaixo do teto de 64 MiB.

Recibos dos ciclos: [Chromium](MP-38-integracao-chromium-ciclos.json), [Firefox](MP-38-integracao-firefox-ciclos.json) e [WebKit](MP-38-integracao-webkit-ciclos.json). Capturas dos dois temas e recibos de pixels ficam nesta pasta, com o mesmo prefixo por navegador. O [recibo geral](MP-38-integracao-recibo.json) vincula as evidências às fontes normalizadas em LF, registra a consolidação da suíte e os limites das medições.

O comando Playwright usa Node, um worker e os perfis Chromium, Firefox e WebKit. Ele constrói a bancada com o runtime real, compila as regras pela CLI Bun e confere o WASM qualificado antes de abrir a partida. As quatro telas usam WebGL real; os modelos chegam em tempos diferentes e a quarta tela recebe a recusa do modelo. Teclado, câmera própria, ferramentas, pausa, encerramento e Axe nos dois temas são conferidos separadamente dos cem ciclos.

As capturas dos temas claro e escuro foram inspecionadas: quatro cartões com padding, identificação por número, nome, símbolo e cor, controles legíveis e aviso de teste local. O GLB desta fixture é um triângulo de uma face; de alguns ângulos só se veem os anéis. A troca para o modelo é conferida pela cena; os pixels provam as réplicas visíveis, não um personagem completo de todos os ângulos. O boneco de reserva continua visível na tela que recusa o modelo.

No ensaio de recursos, bloom e vinheta ficam desligados pela API oficial em todas as salas. Comparam-se assim geometrias e texturas sob a mesma configuração; os testes funcionais conservam os efeitos automáticos. Os números são contadores do renderer, não bytes de memória da placa de vídeo. O heap medido por CDP pertence somente ao Chromium; Firefox e WebKit registram `null`, sem atribuir a eles uma medição que não foi feita. Os cem ciclos do teste exigem cinco instâncias de kernel, réplicas iguais às entidades, duas bandeiras, quatro ouvintes por tela e zero iframes ao encerrar.

## Limites que continuam abertos

Esta revisão não é homologação online. O port de captura do compilador deve ser implementado pelo ambiente isolado aprovado das MP-21/31; foto enviada pelo autor não concede recibo. A integração com servidor, SDK, prévias, direitos, APIs de host restritas ao host, publicação retida, Pro/export e dispositivos físicos pertence às etapas correspondentes. A validação de snapshot protege o receptor e não substitui a política de imutabilidade da autoridade da MP-18.

A implementação desse port deve executar o projeto exato no ambiente isolado, sem usar o `new Function` dos helpers de teste no servidor. Captura e participação precisam aplicar o mesmo congelamento do mundo na notificação oficial de cena e uma receita reproduzível por revisão; timers ou construção não determinística não podem gerar um mapa publicado e outro mapa nos participantes. Esses contratos ficam explícitos antes de conectar o port às MP-21/31.

Água alagando o terreno e cenário do Molda ficam recusados na publicação local; não foram implementados no kernel. A precisão do heightfield de 65 × 65 e a apresentação local de minimapa/amigos continuam com os limites do relatório externo e sem aceite completo. A MP-38 global e o total integralmente concluído permanecem inalterados.

## Registro local

Correções e evidências registradas em `25e049cca12eb5505bf05d5112eeee63d26de0eb`. O patch completo foi conferido por `git apply --cached --check` sobre um índice isolado de `21e93a098`, sem modificar a worktree externa. O acompanhamento principal mantém a MP-38 global aberta e quatorze tarefas inteiramente aceitas em 64. A [MP-39](MP-39-delegacao.md) recebe a base externa mais esse commit, sem herdar alterações financeiras.

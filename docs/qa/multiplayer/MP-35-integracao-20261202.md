# MP-35: revisão e integração local em 02/12/2026

Estado: escopo local revisado, corrigido e verificado, na branch `feat/multiplayer-completo-20261129`. O escopo local da entrega foi incorporado. MP-33/34/35 continuam abertas para integração online e os demais aceites do plano. Nenhum push, merge, deploy ou acesso a banco foi feito.

## Recebimento

| Commit externo | Commit incorporado | Conteúdo |
| --- | --- | --- |
| `1bb9f80b1` | `894a7363f` | Mapeamento da física da campanha |
| `27f1353fe` | `6f6a328bf` | Ponte do runtime real |
| `05042a8df` | `cd669a403` | Adaptador e testes diretos |
| `28f8a7d50` | `7eb78cfe3` | Cem recomeços |
| `62be53391` | `bdc9784de` | Página e Chromium |
| `5c9f598da` | `f44d6a143` | Correções da revisão externa |
| `ae1028606` | `f8c12af07` | QA e estado parcial |

O relatório [MP-35.md](MP-35.md) descreve a entrega externa antes desta revisão. As afirmações históricas de que runtime e Core não mudaram pertencem àquela entrega. Esta integração modifica o runtime e regenera oficialmente suas cópias; o contrato de rede e a física do Core não mudam.

## Achados corrigidos

1. **Comando de parada perdido no Jogo 2D.** Os dois motores passam a usar `replicaAdapter.ts`. Depois da primeira entrada, os eixos contínuos são reenviados a cada tick, inclusive zero. Botões como pulo continuam sendo pulsos; eles não viram entrada permanentemente segurada.
2. **Toque curto perdido no Avançado.** Pressionar e soltar entre dois ticks preserva um tick de movimento e entrega zero nos seguintes. Um pulo seguido por mudança de direção ou soltura também chega uma vez. Pausar cancela os pulsos pendentes.
3. **Assinatura parcial.** Se o segundo registro lança erro, o primeiro é desfeito. O adaptador fica desligado e aceita uma tentativa nova. Falhas de limpeza são agregadas, sem impedir as demais limpezas nem fingir sucesso.
4. **Observador interrompendo descarte.** A ponte do Avançado marca o descarte antes dos avisos, impede descarte recursivo e isola cada observador com erro registrado. O comportamento acompanha a ponte do Jogo 2D.
5. **Tick concorrente com encerramento.** O condutor da fixture do Avançado serializa os avanços e espera o passo pendente antes de descartar o kernel. Novos avanços são recusados depois de iniciado o fechamento. A página ignora respostas de partidas que já foram encerradas.
6. **Falha ao preparar a partida.** Uma falha ao executar a fábrica ou ao ligar o adaptador agora libera as pontes e a sala já preparadas. A ponte entra no conjunto de recursos antes de executar a fábrica, para que esse caminho também seja coberto.
7. **Réplicas antigas retidas pelo runtime.** O motor mantinha em `characters` objetos usados pelo overlay de caixas, mesmo depois de a ponte retirar a réplica. `createCharacter` ganha a opção `trackHitbox: false`, usada apenas pelas réplicas visuais cuja colisão pertence ao kernel. O padrão do jogo individual continua registrando suas caixas. O reset dos recursos da fábrica também limpa o registro de personagens da execução anterior. O teste com 220 criações/remoções reproduziu o contorno fantasma antes da correção e passou depois; outro teste cobre 220 reinícios de fábrica preservando exatamente uma caixa real.
8. **Tecla segurada ao religar.** A ponte do Jogo 2D agora entrega ao assinante novo o estado que já está segurado, como a do Avançado. Nos dois motores, se esse aviso inicial falhar, a assinatura é removida antes de devolver o erro.

9. **Canal dos botões no harness comum.** O condutor enviava toda entrada pelo canal descartável de movimento. O driver passa a declarar a ação contínua e a tecla do primeiro botão; as demais entradas usam `sendAction`. Um cenário com rede ruim exige o recibo de aceitação. Os seis pares motor/modo aprovam e uma fixture que manda o botão pelo canal errado reprova. O teste respeita o mapa de cada motor: espaço no Jogo 2D, Enter no Avançado.

O arquivo com nove testes novos foi executado contra cópias isoladas do código anterior, sem trocar os arquivos da integração: quatro aprovaram e cinco reprovaram. Depois das correções, os nove aprovaram. Os casos posteriores de tecla segurada e assinatura inicial ampliam o arquivo para 13 casos aprovados. O teste do registro de caixas também foi observado falhando antes da correção.

## Base e harness comuns

A conciliação de entidade/geração, validação da participação, privado, previsão, efeitos por destinatário, entrada e descarte passa a ter uma implementação compartilhada. Os arquivos de cada motor declaram unidades e como ler os controles de suas regras. Uma associação local invalidada pode ser reconstruída consultando a ponte, sem engolir indiscriminadamente erros tipados.

O harness da MP-33 passa a receber um driver de apresentação: janela, ponte, observação nativa, tamanho do palco, reinício do projeto e liberação. `contract.ts` lê propriedades nativas normalizadas; no Avançado, os graus do motor são convertidos em radianos na observação, independentemente da fórmula de posição usada pela ponte. O registro oficial local inclui os dois motores e o hash do adaptador inclui a base compartilhada.

A fixture negativa de referência antiga agora conserva também uma associação incorreta da ponte. Ignorar apenas o aviso de restart deixa de ser suficiente para provocar a falha, pois o adaptador correto consegue reconstruir a associação. O defeito continua sendo detectado pelo harness; ele não foi removido nem transformado em aprovação.

As regras da cena neutra do contrato são compiladas para o motor correto e usam a assinatura de movimento do Avançado. Essa cena mede conciliação, efeitos, privado, entrada, reconexão, pausa e recomeço nos três modos e no híbrido. Ela não se apresenta como equivalência da física de campanha. A suíte específica, separada, usa as regras de plataforma e o kernel reais para testar plataforma, salto, parede, moeda concorrente, espinhos e respawn.

## Física e limites do aceite

A fórmula de campanha usa `campaignPhysics.ts` e os defaults do catálogo. O pulo medido no kernel continua dentro da tolerância declarada para a integração discreta; o andar é medido no kernel, a fórmula do período é conferida e o replay verifica deslocamento, inversão e alcance da plataforma. A equivalência integral do período físico, com a quantização dos ticks, ainda pertence ao aceite do controlador; não se confunde a fórmula contínua com uma medição exata dessa trajetória. Coiote, buffer, corte do pulo, corrida, água, escada e os demais comportamentos listados em `CAMPAIGN_KERNEL_DIFFERENCES` não passam a existir por esta revisão. A plataforma do kernel usa movimento triangular e contato/atrito, enquanto a campanha local usa seno e carona própria.

Não houve mudança da física do kernel para disfarçar essas diferenças. Falta ligar o mapeamento à compilação dos blocos de campanha e decidir os comportamentos suportados no aceite completo. Fase maior que a tela e origem/câmera deslocadas também continuam pendentes. A origem central testada não homologa essas fases. O controle automático desta ponte local do Avançado reconhece a assinatura horizontal/pulo; não representa suporte completo a todas as assinaturas de entrada do motor, que exigem o vínculo real com o SDK.

A amostra é de navegadores desktop; controles completos, toque/gamepad e dispositivos físicos continuam nos aceites correspondentes.

O runtime atual não oferece remoção de `onDraw`/`onDrawHud`: a ponte usa tokens de invalidação e os resets do projeto apagam os registros. A integração MP-21/22 ainda precisa conferir a propriedade e o descarte da ponte por execução; o teste de ciclos local não homologa a criação ilimitada de pontes sobre o mesmo runtime sem reset.

Continuam necessários servidor e confirmação durável (MP-18), ponte/SDK/prévias reais (MP-21/22), publicação e revisão retida, Pro/export (MP-44/50), autorização e catálogo assinados. O resultado continua `scope: local`; não produz suporte online fictício nem libera a loja.

## Verificação

- Tipos globais do Estúdio e Core aprovados, saída zero: `.cache/mp35-types-buttons.log` e `.cache/mp35-core-types.log`. O harness enxuto do motor passou a selecionar também `restartGame` do contrato canônico, necessário pelo teste novo; nenhuma assinatura foi inventada.
- Motor Avançado após a correção do registro: **1.239 testes em 49 arquivos, zero falhas**; `.cache/mp35-advanced-regression-final.log`.
- Física e apresentação com o kernel depois da correção do runtime: **15 testes, zero falhas**, 415.997 asserções; `.cache/mp35-kernel-regression-final.log`.
- Revisão da base: **13 casos, zero falhas**; `.cache/mp35-accepted-replicaAdapter.test.ts.log`.
- Revisão do condutor/integração: **seis casos, zero falhas**, incluindo os três modos no runner, encerramento durante o tick e limpeza nos dois caminhos de falha inicial; grupo final da suíte global e `.cache/mp35-button-accepted.log`.
- Ponte do Avançado: **13 casos, zero falhas**, incluindo 220 remoções; `.cache/mp35-accepted-game2dAdvancedRuntimeBridge.test.ts.log`. Ponte do Jogo 2D: nove casos aprovados.
- Runner comum: 92 checagens em cooperação, 104 em turnos e 92 em ação para cada um dos dois motores, com híbrido e reprodução. Os dois relatórios `MP-35-integracao-*-runner.json` preservam os hashes dos arquivos atuais. No Jogo 2D, os **132 hashes** de kernel e apresentação coincidem entre Bun e os três navegadores; relatório `MP-35-integracao-game2d-paridade.json`. A mesma comparação completa do contrato do Avançado entre Bun e navegador ainda não foi produzida; a página de campanha comprova desenho e posição com o kernel, sem se passar por essa comparação.
- Navegador Jogo 2D: **12 casos nos três navegadores, zero falhas**; `.cache/mp35-game2d-browser.log`. Cada navegador percorre cem recomeços e dez encerramentos.
- Navegador Avançado após a mudança do runtime e a correção da amostragem de movimento: **nove casos nos três navegadores, zero falhas**; `.cache/mp35-browser-accepted.log`. Teclado real, desenho, privado, posição, acessibilidade nos dois temas e cem recomeços/dez encerramentos em cada navegador.
- Geração oficial: `gen:pro-engine-copies`, `gen:pro-runtime-declarations` e `gen:validation-profile`; verificações das três saídas sem diferença pendente. A alteração no Core é somente a cópia gerada, não um contrato novo.
- Suíte completa do Estúdio no código final: **13.247 passaram, 7 pulados e zero falhas**, 1.049 arquivos e 317 processos. Saída zero; `.cache/mp35-studio-final3.log`. O snapshot das fontes permaneceu igual durante toda esta rodada. O recibo [MP-35-integracao-verificacao.json](MP-35-integracao-verificacao.json) registra a versão e os totais.

As imagens `MP-35-integracao-<navegador>-painel-<tema>.png` e os três relatórios de ciclos ficam junto deste documento. A medida CDP de heap só existe no Chromium; Firefox e WebKit registram `null`, sem estimativas inventadas. A contagem de iframes e instâncias do kernel complementa essa medida; não se promete que o heap da página mede toda a memória WASM.

## Intercorrências da verificação

A primeira execução global parou no teste existente de resolução real do Three, que levou 7.547 ms e ultrapassou seus cinco segundos. Sem alterar esse teste nem o serviço, o arquivo isolado aprovou os 12 casos e a pasta completa aprovou os 62; o mesmo caso levou 797 e 765 ms. Isso não identifica por si só uma causa de código. A repetição global final foi iniciada após os validadores pesados, mantendo casos, asserções e prazos. A segunda execução também parou no teste de instalação de ferramentas do painel de missão em um processo compartilhado. Os sete casos do arquivo aprovaram isolados e os 111 da pasta aprovaram na repetição simples, sem mudança de comportamento. A sequência exata que causou a falha não foi reproduzida; não se atribui o resultado a um efeito específico sem essa evidência. O runner passa a isolar todos os arquivos TSX/JSX, seguindo a mesma propriedade de documento/stores/contextos já aplicada aos componentes. A descoberta conserva os 1.049 arquivos, agora em 317 processos; nenhum caso ou prazo foi removido. A execução final parte de um snapshot novo, incluindo o cenário de botões, sem mudanças de fonte durante a rodada. Os hashes dessa versão ficam no recibo estruturado.

Na repetição de navegador posterior à mudança do runtime, oito casos aprovaram e o WebKit revelou uma falha do teste: comparar apenas as posições inicial e final da plataforma pode observar o mesmo ponto depois de uma volta completa. A verificação passa a observar deslocamento durante um intervalo, mantendo a conferência de desenho e de posição. A repetição final aprovou os nove casos nos três navegadores.

## Continuidade

A próxima entrega independente da sessão externa é a [ponte local do Jogo 3D, MP-36](MP-36-tarefa-ponte-local-20261202.md). O reconciliador e o harness comuns ficam nesta frente, para evitar cópias novas. Os commits externos ainda serão revisados e integrados aqui.

O total integralmente aceito permanece em **10 de 64**. Esta revisão não marca MP-35 inteira como concluída.

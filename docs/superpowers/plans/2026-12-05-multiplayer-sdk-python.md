# MP-22/30: SDK Python fornecido pelo executor

Continuação do plano completo já autorizado. A prévia nativa Game2D foi qualificada e incorporada em `343f97f7b`. A MP-30 continua aberta até a composição real abaixo, a aprovação do runtime e o aceite integrado. Este plano não propõe uma implementação provisória nem libera motores sem porta real.

Base: branch `feat/multiplayer-python-sdk-20261205`, a partir de `343f97f7b`. Consultar as revisões do remoto de Família e preservar sessão/documento atuais na integração. Não promover staging inteira, não alterar banco compartilhado ou publicar runtime durante o desenvolvimento local.

## Contrato e fronteiras

1. O nome é `sz`, fornecido no dicionário do módulo principal, como prevê o compilador e os 45 blocos da MP-30. Não criar um módulo importável `sz`, não acrescentar `sz` a builtins e não abrir conexão por import. O registro normal de `__main__` permanece; acesso dinâmico ao próprio namespace não concede autoridade nem instala regras.
2. Consultas e construtores usam o SDK comum de `multiplayer-client`, com os mesmos dados confirmados e regras aprovadas. Não escrever uma segunda lógica de equipes, turnos, efeitos, visibilidade, vencedor ou regras em Python. O namespace Python adapta chamadas, tipos, decoradores e iteração.
3. O backend entregue ao Python é uma fachada estreita: consulta, regra, pedido, inscrição e coleta de eventos. Sem contexto, hashes, portas, estados de outros destinatários, métodos accept/update/dispose/start ou instância do kernel. O executor conserva abertura, assinatura, cancelamento e apresentação.
4. Dados atravessam a FFI como strings JSON limitadas e primitivas. Callbacks permanecem no Python. Não entregar funções Python a listeners JavaScript nem acumular PyProxies. Entrada aceita somente recipientes/valores JSON próprios, sem executar iteradores, getters ou serializadores do autor. Inteiros seguem o alcance seguro do contrato, números são finitos e Unicode não é substituído silenciosamente. Revalidar pelo contrato comum no backend.
5. Ações aguardam somente o encaminhamento confirmado da ponte, não vitória ou mudança autorizada. `request_action` e `submit_turn` retornam `None`; o estado muda apenas quando chega a confirmação. A espera usa o `run_sync` já usado pelo interpretador, sob `callPromising`, sem bloquear a página.
6. Os cinco decoradores devolvem a função original e registram callbacks sem argumentos, como os blocos existentes. A fila é consumida nos pontos de checagem dos motores e depois do código principal, na thread do interpretador. Uma guarda impede reentrância quando um callback desenha ou aguarda uma ação. Não invocar Python diretamente de eventos JavaScript enquanto outra execução estiver ativa.
7. Cada callback de início executa uma vez por execução quando alcançar um ponto seguro; registrar o decorador depois de um primeiro desenho não deve perdê-lo. Conservar um aviso de início para registros tardios, sem reproduzir eventos antigos de entrada, saída, valor ou objetivo. Callback registrado durante uma entrega só participa da próxima coleta. Função assíncrona não é um callback comum de bloco e recebe erro legível, sem coroutine esquecida.
8. Limites de handlers e filas vêm dos contratos comuns. Excesso encerra só a execução afetada, com erro legível; não perder efeitos silenciosamente nem mudar o kernel. Stop, bye, erro, troca de sala, troca de projeto e descarte removem callbacks e recusam retornos antigos. Revogar durante uma espera impede usar o retorno depois dela.
9. Associar personagem, controles e câmera exige um resolvedor real de referências do motor. Nunca obter identidade de campos arbitrários do autor nem adivinhar um objeto por nome. Um token é local à execução e geração; o anfitrião também o confere. Nenhuma credencial vai ao documento, backup, captura ou exportação.
10. Turtle, Pygame Zero, pygame-ce, Raylib 2D e Raylib 3D devem usar suas portas reais. Reutilizar as pontes MP-39 a MP-43 já incorporadas onde existirem; a instalação falha fechada quando faltar uma porta. Não fingir uma apresentação pronta com noop ou réplica não associada ao objeto da criança.
11. Preparar o módulo antes do programa e fornecer checkpoints quando o complemento estiver efetivamente solicitado pelo snapshot validado. A aprovação do runtime deve aceitar os ids dos blocos e declarar o complemento. Não mudar formatos persistidos para transportar sessão transitória nem aprovar uma combinação só por possuir metadados locais.
12. Erros conservam arquivo e linha do autor e usam mensagens em português. Não mostrar nonce, ticket, hash ou detalhe de infraestrutura no fluxo infantil. A interface existente do simulador usa a identidade Kids; o namespace não cria uma segunda interface de partida.

## Execução e revisão

- [x] A. Implementar o namespace Python completo, tipos/serialização limitada, os cinco decoradores, coleta sem reentrância e revogação. Testar com CPython 3.14.2 real. Dublê de backend existe somente nos testes de unidade e não conta como runtime integrado.
- [x] B. Compor o backend JavaScript com `prepareAuthoringSession`, construtores e consultas comuns, ponte real e identidade da execução. Provar os nomes do catálogo, 31 conceitos, dados privados, encaminhamento, geração e falhas. Não duplicar domínio.
- [ ] C. Ligar interpretador, Worker protegido e frame por mensagens tipadas/limitadas e ciclo de vida existente. O namespace só é fornecido com a capacidade concreta admitida. Conferir checkpoint em todos os motores, rastreamento de erro e execução individual preservada.
- [ ] D. Ligar referências nativas e controles/câmera aos cinco motores Python. Provar falsificação, geração antiga, troca de dono, pause/stop/bye, modelo/imagem atrasados e os mesmos estados do kernel. Registrar as lacunas externas das MP-39 a MP-43 até resolvê-las.
- [ ] E. Gerar fontes oficiais e inventários; aprovar ids e complemento no contrato de distribuição, preservando falha fechada sem suporte. Preparar publicação coordenada de leitores/runtime, sem executar deploy nesta branch local.
- [ ] F. Qualificar Código/Ponte/Blocos com kernel e Pyodide reais, três navegadores, teclado/toque, privado, cem ciclos, falhas, troca de projeto e artefato exato. Rodar tipos/suítes afetadas em árvore congelada, revisar diff e integrar. Só então atualizar os aceites globais pertinentes.

## Referências verificadas

- O código atual fixa CPython `3.14.2` e Pyodide `314.0.7`; `interpreter.ts` já chama `execute.callPromising()` e as pontes gráficas usam `run_sync`.
- [Conversões da versão fixada](https://github.com/pyodide/pyodide/blob/314.0.7/docs/usage/type-conversions.md): proxies persistentes exigem ciclo de vida explícito. O desenho evita registrar callbacks Python em JavaScript.
- [Integração de promessas](https://blog.pyodide.org/posts/jspi/): a espera síncrona exige uma entrada que permita troca de pilha. A composição deve usar a entrada já existente do interpretador e ser provada no runtime fixado.
- Context7 ofereceu documentação de `314.0.8`; ela orienta a leitura, mas não autoriza atualizar a plataforma nem supor comportamento novo em `314.0.7`. Compatibilidade de navegadores será verificada com a distribuição real, não inferida de uma versão posterior.

Não executar navegador, tipos globais ou baterias pesadas localmente com menos de 4 GiB livres. Um processo por arquivo pequeno; qualificação pesada no CI. Os dez testes SQL Auth/P1-02 descobertos pelo CI anterior têm correção própria de fixtures e não autorizam enfraquecer concessão ou trocar compras por presentes manuais.

## Recibo da etapa A

Qualificação isolada [47478151848](https://github.com/informach/sistema-zero/actions/runs/47478151848), fonte `c0091d45e4f1231107f9b687e8bbb5cebe78195f`: tipos completos de Core, simulador, cliente e Estúdio, Biome global e 21 arquivos isolados, 207 testes, 6.727 asserções, nenhuma falha ou pulo. Os seis blobs de código desta etapa foram comparados com essa árvore antes do commit. O subprocesso CPython 3.14.2 executa 19 provas; o teste do inventário confere os 31 conceitos do Core. A descoberta da ferramenta foi compartilhada com os dois consumidores anteriores e valida também o executável devolvido pelo uv.

A etapa A está concluída no seu escopo de namespace e testes de unidade. Isso não é aceite da MP-30, liberação no interpretador ou execução no Pyodide. A etapa B foi posteriormente aceita e incorporada, como registra o recibo seguinte. Os componentes estão na branch de integração; não houve merge em staging, deploy ou alteração em banco compartilhado.

## Recibo da etapa B

Backend e confirmação assíncrona aceitos com os limites registrados no [relatório de integração](../../qa/multiplayer/MP-30-sdk-python-20261205.md). Qualificação final `47479195376`, fonte `0cd7eed26`, 223 testes, tipos completos e Biome global. Preservação JavaScript nos três navegadores: 66 aprovações e um pulo antigo do Firefox em `47478759495`; essa rodada tem falha global de tipos corrigida na conferência final, conforme o relatório. Os 16 blobs do lote foram comparados com a fonte final. O broker CPython e a apresentação de teste não são um runtime provisório.

C a F permanecem abertas. O interpretador atual recusa complemento adicional e nenhum namespace é instalado por esta etapa isolada. A próxima composição precisa levar capacidade transitória separada do snapshot persistido, admitir a porta antes do programa e ligar os checkpoints gráficos e o resolvedor real de cada motor. Não afrouxar a guarda por metadados sem a capacidade concreta.

## Detalhamento da composição C/D

C e D precisam fechar um único caminho executável antes de liberar o complemento. As etapas A/B qualificadas não autorizam instalar o namespace só porque o documento diz que tem Multiplayer.

- [ ] C1. Separar a pausa dos callbacks Python da atualização confirmada. Os laços `hold` de Turtle, Pygame Zero/pygame e Raylib precisam continuar atendendo Investigar e observadores pedagógicos enquanto o programa está pausado. O proprietário do backend suspende só a entrega dos callbacks; a fila permanece limitada, as consultas continuam atuais e a retomada não reproduz eventos já coletados. Esse controle não é exposto ao programa.
- [ ] C2. Levar uma capacidade transitória admitida, com porta, identidade, regras aprovadas e projeção do próprio destinatário, da prévia ao Worker protegido. Não colocar esses dados no documento ou aceitar uma segunda extensão só por metadados. Abertura, preparação recusada, troca de documento e fechamento físico precisam liberar a capacidade.
- [ ] C3/D. Definir e implementar o registro real de referências de cada motor e o caminho de poses confirmadas de volta aos objetos Python. Nunca chamar callbacks Python de um evento JavaScript nem enviar objetos do autor como PyProxy. O dono recolhe dados primitivos e aplica poses em um ponto seguro, antes dos callbacks, com identidade e geração. A apresentação privada usa a mesma confirmação. A tartaruga/personagem deve continuar sendo o objeto real do programa; uma figura solta no overlay não conclui o vínculo.
- [ ] C4. Instalar a fábrica estática no módulo principal e acoplar checkpoints normais, encerramento, erro e `bye`/`quit`. O início precisa funcionar também nos motores cujo laço fica no código principal; não esperar o fim de um `while` para iniciar os eventos. Preservar a prioridade dos arquivos do autor e recusar vínculo nativo se o projeto substituir o módulo gráfico por outro.
- [ ] C5. Gerar pelo dono, qualificar a distribuição fixada com Pyodide real e conferir as aprovações do runtime. Não declarar os cinco motores prontos enquanto faltar sua porta e seu resolvedor.

A base integrada tem portas de apresentação Turtle e Pygame Zero. A MP-41 externa ainda não está incorporada; não há adaptadores Raylib desta frente. Esses fatos precisam constar no aceite em vez de serem preenchidos com noops. A escolha do formato do registro e das transformações deve usar as APIs e unidades reais de cada motor, preservando os projetos individuais.

### Recibo intermediário de C

A fundação do dono do interpretador, a pausa limitada, o despachante ocioso e a validação de metadados foram qualificados em `47485780748`. Ver `docs/qa/multiplayer/MP-30-runtime-fundacao-20261205.md`. A instalação ainda exige o controlador nativo real e não há ligação Frame/Worker ou Pyodide comprovada. C1 a C5 continuam abertas até a composição real; nenhum motor foi liberado por este recibo.

### Componentes de C revisados

- [x] Fundação do dono do interpretador, captura de metadados e filas/pausa, com os limites do recibo `47485780748`. Não equivale à conexão real C1/C2/C4.
- [x] Componente Turtle de identidade e pose nativas: onze testes com CPython 3.14.2 e Turtle real, controles negativos e revisão de funções capturadas. Ver `docs/qa/multiplayer/MP-30-turtle-referencias-20261205.md`.
- [x] Componente de adoção dos itens Turtle, confirmação de entidade/geração no dono do Frame e concessões privadas de câmera/controles. A ligação ao controlador e ao bootstrap ainda pertence a C2/C4; ver o recibo de 05/12 abaixo.
- [ ] Composição Frame/Worker, instalação e execução real Pyodide.

A validação canônica da fonte `f17af97df` foi iniciada em `47488215995` com o deploy desabilitado pelo próprio guard da branch. Os dois commits posteriores de referências Turtle ainda exigem cobertura na validação canônica final.

- [x] Trava didática de movimento local para referências Turtle com vínculo confirmado: geração oficial, 67 casos CPython diretos e 78 testes Bun em `47490087557`, tipos Core/Estúdio e checks oficiais aprovados. Ver `docs/qa/multiplayer/MP-30-turtle-movimento-20261205.md`. A trava não substitui a adoção real nem a autoridade do servidor; o controlador continua sem instalação.

### Composição nativa Turtle: ordem de implementação

1. O controlador recolhe a identidade e os itens reais, descarrega as operações pendentes pelo transporte gráfico existente e só depois pede a adoção. O renderizador recusa uma cena ainda pendente. O SDK escolhe a entidade pela regra aprovada e pela participação atual, nunca pelo nome do objeto.
2. A adoção é atômica: retirar os itens da pintura/captura/cliques do programa e mostrá-los na camada privada na pose confirmada. A confirmação deve chegar antes de marcar a referência Python como vinculada. Geometria continua sendo apresentação; não muda o collider do kernel.
3. A figura adotada é uma cópia limitada dos itens efetivos, não uma figura genérica. Formas compostas e imagens mantêm seus recursos. Uma imagem recebe uma referência privada contada: fechar a tela da criança não fecha um bitmap ainda usado pela partida, e liberar o último dono o fecha uma vez. O orçamento conta recursos retidos e ativos juntos.
4. A origem, os eixos e a escala real da tela fazem parte da transformação. O vínculo não usa o quadro de câmera de outro jogador. Atualizações de posição são aplicadas antes dos callbacks e nunca pela física local do Turtle.
5. Itens adotados não voltam a uma camada local executável ao perder a entidade; o vínculo antigo é recusado e sua apresentação descartada. Uma execução nova recebe objetos e identidade novos. Stop, troca de documento, descarte e respostas antigas seguem o dono físico da sessão.
6. Conectar o transporte tipado e limitado, as confirmações de vínculo, o registro por geração e o controlador real ao interpretador. Só depois ligar a instalação e qualificar Pyodide, os quatro participantes, captura, pausa/erro, rede ruim e ciclos nos três navegadores.

Não adicionar um `ready()` vazio, abrir a trava da segunda extensão por um metadado ou substituir a tartaruga por um desenho sem vínculo real. A implementação do item 3 prepara a propriedade dos bitmaps, mas só será aceita como parte da adoção e de sua revisão.


### Recibo do componente de adoção Turtle

- [x] Captura da forma real, modelo limitado, adoção no renderizador e propriedade dos bitmaps, com época de tela, retirada terminal, forma vazia e preservação das missões locais. Ver [recibo e limites das provas](../../qa/multiplayer/MP-30-turtle-adocao-20261205.md), qualificação `47505130700`.
- [ ] Compor o componente com a autorização do SDK, referências por geração, o controlador, Worker/Frame e controles/câmera. O item C3/D integral permanece aberto.

O novo gate do job canônico Python foi qualificado com os três navegadores e deve ser aplicado pela integração. Esta aprovação não declara instalada uma ponte Python nem um controlador `ready()`.

### Recibo do dono nativo do Frame

- [x] Codec e transporte de porta local, dono protegido com entidade/geração/vaga/época conferidas após o flush, concessões nativas de câmera e controles, retirada terminal e sincronização do dono do interpretador depois de esperas. Ver [revisão, fontes e limites](../../qa/multiplayer/MP-30-turtle-dono-frame-20261205.md).
- [ ] Transferir a capacidade pelo bootstrap real, instalar o controlador de referências/poses Python e comprovar esse caminho na distribuição Pyodide aprovada. Não equivale a habilitar a segunda extensão.

Qualificações `47511126984` e `47511520353`, com as mesmas fontes de produção: 47 casos do grupo SDK/portas/dono e 136 regressões Turtle, zero falhas ou pulos; a rodada final acrescenta duas negativas ao dono, chegando a nove casos/41 asserções nesse arquivo. Doze casos visuais nos três navegadores, seis verificações oficiais, tipos completos e Biome aprovados. Quatro provas do interpretador e a troca de geração de admissão da vaga têm controle negativo documentado. C1 a C5 e as MP inteiras permanecem abertas. Não houve deploy ou banco compartilhado.


### Recibo do componente do dono Worker Turtle

- [x] Composição protegida do SDK e das portas reais do Worker: espera confirmação efetiva da sala e preparação real do Frame, vínculo após ACK, poses diretas do kernel e reserva concorrente de referências. Qualificação `47520503492`, tipos completos Estúdio/cliente, 69 casos do grupo, 82 regressões do cliente e cinco checks oficiais. Ver [provas e limites](../../qa/multiplayer/MP-30-turtle-dono-worker-20261205.md).
- [ ] Instalar o controlador Python, transferir as capacidades pelo bootstrap do editor e qualificar essa composição em Pyodide. Não foi liberado um segundo complemento nem concluída qualquer MP integral.


### Recibo do controlador Turtle real

- [x] Controlador Python de referências, claim após ACK e poses diretas, com guarda de construtores/atualizações gráficas, troca de aparência e limpeza idempotente de origem retirada. Quinze provas CPython reais e qualificação `47522245526`; [escopo e limites](../../qa/multiplayer/MP-30-turtle-controlador-real-20261205.md).
- [ ] Instalação no interpretador e bootstrap real, Pyodide, distribuição aprovada e aceite C3/C4 integrados. O controlador ainda não é fornecido ao programa pelo editor.


### Recibo da instalação no interpretador

- [x] Entrada privada do interpretador para o dono Turtle confirmado, instalação anterior ao programa e laço de callbacks serializado. Dez provas combinadas CPython, regressões Pyodide em sandbox sem rede e qualificação `47524286173`; [achados corrigidos e limites](../../qa/multiplayer/MP-30-turtle-instalacao-interpretador-20261205.md).
- [ ] Bootstrap real do Frame/Worker, quatro participantes com Multiplayer em Pyodide, demais motores e aprovação da release. C2/C3/C4 integrais continuam abertas.


### Recibo da composição protegida do Frame Turtle

- [x] Frame com apresentação transitória validada, ponte externa preservada e duas capacidades internas de retirada única para o Worker. Ciclo de vida oficial do renderizador antes de limpar/fechar a origem e conservação limitada do modelo confirmado, sem referência mutável. Componente `797c3bd3e`; [provas, achados e limites](../../qa/multiplayer/MP-30-turtle-sessao-frame-20261205.md).
- [ ] Conectar esse componente aos pontos reais do supervisor, Worker e inicialização do Frame; integrar a entrada admitida do editor e qualificar Multiplayer em quatro instâncias de Pyodide. O componente montável não conclui C nem D integrais.


### Recibo do supervisor e módulo Worker Python

- [x] Contrato de retirada/transporte de capacidades após boot, identidade do snapshot, dono anterior ao programa, revogação tipada e concessão de uma vez livre pelo supervisor antes dos callbacks ociosos. O console e as missões não disputam uma entrada do interpretador. Componente `02e650164a`; [qualificação e limites](../../qa/multiplayer/MP-30-turtle-worker-ciclo-20261205.md).
- [ ] Fornecer esse contrato pela inicialização real do Frame e pela execução da revisão salva no editor; qualificar quatro Pyodide e aprovar o artefato. C e F integrais continuam abertas.


### Encerramento da rodada a pedido da dona em 05/12/2026

- [x] Componente Turtle do bootstrap real entre anfitrião, Frame protegido e Worker/Pyodide, incorporado em `51777f1abf`. A capacidade segue fora do documento; o artefato antigo é recusado antes da admissão. A prova Chromium usa a receita oficial de 129 arquivos e uma execução Python real com quatro participantes no kernel. Quatro formas reais, recusa de controles alheios, teclado próprio, poses Python confirmadas e encerramento físico dos Workers passaram. [Recibo, fontes e limites](../../qa/multiplayer/MP-30-turtle-bootstrap-pyodide-20261205.md).
- [ ] Integrar o pedido à revisão salva e ao anfitrião real do editor; comprovar quatro Frames, Código/Ponte/Blocos, três navegadores, toque, privado, pausa/erro/troca e cem ciclos; concluir os demais motores e a aprovação da release. C/D/E/F integrais e MP-30 à MP-38 continuam abertas.

A implementação foi interrompida por solicitação da dona depois desse componente fechado. A frente seguinte deve começar pelo [repasse de continuidade](../../qa/multiplayer/REPASSE-MP30-MP38-20261205.md), com os SHAs, a situação do CI, o experimento WebKit preservado e as mudanças remotas ainda não conciliadas. Não há liberação de produto nem deploy neste encerramento.

### Recibo da Etapa 4.1 (07/12/2026): Turtle no laboratório do editor

- [x] Turtle clássico no anfitrião real do editor (aba "Quatro jogadores"): quatro quadros protegidos com Pyodide, admissão pela revisão compilada, regras pelo quadro de análise da distribuição e o objeto da criança vinculado. Chromium (100 recomeços), Firefox com fission=1 (100) e WebKit (50) aprovados sem nova tentativa em `47927481732`, com a bancada igual ao `/estudio`. Ver [recibo](../../qa/multiplayer/ETAPA-4-1-turtle-20261207.md).
- [ ] Firefox no Pro e no Arquipélago: a COEP desses hosts bloqueia o quadro da distribuição (causa e reprodução no recibo); toque; Código (Pro); release Python do produto com o Multiplayer e promoção do studio-runtime (autorização dela). C, D e F integrais continuam abertas para os outros quatro motores.

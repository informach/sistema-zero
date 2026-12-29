# Arquitetura e contratos da extensão Multiplayer

> **Revisão normativa de 03/12/2026:** a [adequação Família/Kids/Escola](../../superpowers/plans/2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md) atualiza produto, sujeitos, sessões, prazos e aceites. Não há produto de clínicas/instituições. Escola é etapa própria; Família preserva a aprendizagem adulta.

Versão 1 · 29/11/2026 · Complemento da [proposta de produto](README.md).

Os nomes de serviços, entidades e operações abaixo são propostas de implementação. Os arquivos citados na seção 1 são pontos reais do repositório inspecionados para esta análise. Não se pressupõe que as interfaces novas já existam ou estejam publicadas.

## 1. Base existente e mudanças necessárias

| Evidência no código local | Consequência para a arquitetura |
| --- | --- |
| [Categorias de extensão podem conter outras categorias](../../../packages/studio/src/extensions/toolboxTypes.ts). | A paleta pode acomodar a organização proposta sem inventar um segundo editor. |
| [Conflitos dos cinco motores JavaScript](../../../packages/studio/src/official-extensions/fullscreenConflicts.ts) e [verificação bilateral](../../../packages/studio/src/extensions/compatibility.ts). | A composição precisa continuar impedindo dois motores; Multiplayer tem papel complementar explícito. |
| [Ciclo de vida seleciona um único motor](../../../packages/studio/src/extensions/lifecycle.ts). | Multiplayer não pode disputar a inicialização do palco nem se disfarçar de um segundo motor. |
| [Conversão para Pro](../../../packages/studio/src/state/convertToPro.ts) e [inventário de motores portáteis](../../../packages/core/src/studio/pro-engine-copies.ts). | Parte do motor pode viajar como fonte do projeto; o inventário atual de cópias reconhecidas cobre os dois motores 2D. Não presumir a mesma integração para todos os motores e modos. |
| [Contexto de execução registra recursos e descarte](../../../packages/studio/src/extensions/types.ts). | Conexões, filas, assinaturas e adaptadores devem acompanhar o ciclo da partida e do documento. |
| [Catálogo Python](../../../packages/studio/src/python/extensions/catalog.ts) e [operações de instalação](../../../packages/studio/src/python/extensions/operations.ts). | Há cinco integrações Python a contemplar, além dos cinco motores JavaScript. |
| [CSP do preview](../../../packages/studio/src/preview/csp.ts) e [guarda de permissões](../../../packages/studio/src/preview/permissionGuard.ts). | WebSocket não está liberado no sandbox normal. A conexão deve viver no host confiável e ser acessada por uma capacidade específica. |
| [Mensagens do executor Python já validam identidade e sequência](../../../packages/studio/src/runtime/python/frameMessages.ts). | Reutilizar a disciplina de canais autenticados e contratos tipados; a ponte de multiplayer não deve criar uma porta genérica de rede. |
| [Recibo de propriedade de publicação](../../../packages/member-shell/src/server/studio-publication-ownership.ts). | A publicação tem vínculo confiável de autor, mas é necessário resolver explicitamente conta e perfil para a nova cota. |
| [Autorização do player público Python](../../../packages/member-shell/src/server/studio-public-python.ts) e [serviço Members correspondente](../../../packages/members/src/application/studio/authorize-public-runtime.service.ts). | A autorização atual de Python não equivale à regra financeira nova, nem cobre automaticamente todos os caminhos JavaScript. É necessário um direito de execução de publicação comum. |
| [Controles familiares](../../../packages/core/src/parent-controls/index.ts). | O contrato atual não contém as duas permissões de multiplayer propostas. Acrescentá-las exige DTOs, leitores, persistência, telas e testes próprios. |
| [Worker atual usa Containers e Durable Objects para execução e verificações](../../../packages/studio-runtime/wrangler.jsonc). | Esses recursos não constituem um serviço de partidas pronto. Não usar contêiner de compilação ou verificação como servidor permanente de cada sala. |

Esta análise usa o código local da staging disponível em 29/11/2026. A seleção de uma release futura deve partir do estado efetivamente homologado, preservando trabalhos paralelos. A proposta não presume equivalência entre o workspace e a produção atual.

## 2. Componentes e responsabilidades

```mermaid
flowchart LR
  G[Blocos e jogo no sandbox] <-->|Canal tipado por execução| H[Host confiável do Estúdio ou player]
  H -->|HTTPS via BFF| E[Borda API Gateway]
  H <-->|WSS com ticket de sala| E
  E --> M[Members: identidade contextual e direito de execução]
  E <-->|Partidas autorizadas| P[Serviço Multiplayer com Colyseus]
  P --> Q[Postgres: reservas e cotas]
  P --> R[Presença e roteamento compartilhados ao escalar]
  P --> A[Revisão e regras imutáveis da publicação]
```

- **Core:** contratos de composição, políticas puras, protocolo versionado, motivos de recusa e formatos de regras. Sem importar serviços ou renderizadores.
- **Studio:** blocos, geradores JavaScript/Python, integração com Ponte, modelos, adaptadores, simulação local e descarte.
- **Member-shell e apps:** experiência de sala, identidade no contexto certo, ponte de rede confiável, player, convites e controles da família.
- **Gateway:** autorização de rotas de controle, fronteira do transporte WebSocket, escopo e limites de requisição.
- **Members:** resolver o direito de execução por publicação, vínculos, controles familiares e datas. Não absorver o laço de simulação de todas as partidas.
- **Multiplayer:** admissão, cota de salas, estado autoritativo, turnos, aplicação de regras e distribuição de atualizações.
- **Hub/Mural:** visibilidade e vínculo da publicação com o espaço. Um convite não amplia essa visibilidade.
- **Payments e catálogo:** eventos e direitos comerciais efetivos. Não consultar cobrança em cada quadro do jogo.
- **Admin:** políticas, uso, encerramento, denúncias e auditoria operacional.

O plano de controle usa a borda existente. O WebSocket precisa de uma rota de ingresso explícita no gateway, com suporte real a upgrade, pressão de envio e desligamento. Não manter uma conexão longa dentro de um Route Handler Next.js como solução improvisada. O sandbox não recebe endereço de qualquer servidor escolhido pelo aluno.

Na primeira implantação, um processo de partidas simplifica o roteamento. Ao escalar, cada sala tem um processo dono; presença e registro compartilhados não autorizam um balanceamento aleatório do socket. A rota pública deve resolver um identificador opaco para um destino interno permitido. A [documentação de escala do Colyseus](https://docs.colyseus.io/scalability) descreve a separação entre reserva e conexão ao processo da sala. A prova desse trajeto pela borda é um requisito do protótipo.

## 3. Regra única de composição

O documento distingue extensão principal e complemento. A função canônica valida:

1. No máximo uma extensão principal instalada.
2. No máximo um complemento, cujo identificador lógico permitido é Multiplayer.
3. Multiplayer requer uma principal reconhecida e um adaptador homologado para a combinação de linguagem, motor e versão.
4. A linguagem do documento é única. Instalar a extensão não mistura código JavaScript e Python na mesma partida.
5. Versões desconhecidas e declarações duplicadas são recusadas com uma mensagem útil.

A validação vale para instalar, remover, importar, salvar, converter, compilar, publicar e executar. As telas consultam o mesmo contrato usado pelas fronteiras de serviço. Extensões como motores e bibliotecas fornecidas, por exemplo um módulo de áudio, não podem ser confundidas na contagem.

No Pro, a seleção precisa de um descritor validado do motor e de sua integração, preservado na conversão e vinculado aos artefatos reconhecidos. Um template pode começar sem extensões declaradas, e um motor pode estar copiado na árvore: não inferir suporte apenas de uma lista vazia ou de um nome de arquivo. Bibliotecas npm genéricas não viram extensões oficiais por essa regra. A habilitação do Multiplayer no Pro depende de sua própria homologação por motor e integridade da integração, mantendo o projeto guardado quando ela faltar.

Remover Multiplayer com blocos dependentes exige uma edição válida do projeto. Trocar a principal deve informar associações incompatíveis e preservar o código até a resolução. Não apagar blocos, remover declarações usadas ou escolher outra implementação silenciosamente para fazer o arquivo passar.

O inventário de legado deve localizar documentos com mais de uma declaração principal. Uma normalização só pode seguir uma migração canônica que prove ausência de uso da declaração redundante e preserve recibo. Quando houver uso real ou dúvida, conservar as fontes e orientar a resolução explícita; não aplicar uma limpeza em massa para satisfazer o novo limite.

O ciclo de vida é composto: a principal controla o palco; Multiplayer registra inicialização e descarte complementares. Reinício de preview, troca de projeto e desmontagem invalidam o canal anterior e eliminam callbacks. Pausa local, pausa de rodada e interrupção familiar têm significados distintos e testados.

## 4. Contrato comum e adaptadores

O identificador lógico da extensão é único. Os artefatos de linguagem e motor são selecionados por uma chave equivalente a linguagem + extensão principal + versão + versão de protocolo. A seleção usa o projeto validado e o catálogo aprovado, nunca procura nomes em strings de código nem confia numa escolha enviada pelo visitante.

| Linguagem | Extensão principal | Identificador atual | Integração necessária |
| --- | --- | --- | --- |
| JavaScript | Jogo 2D | `game-2d` | Identidade de sprites, entradas, posição 2D, animação local e câmera individual. |
| JavaScript | Jogo 2D Avançado | `game-2d-advanced` | Mesmos contratos, com os objetos e ciclo próprios do motor avançado. |
| JavaScript | Jogo 3D | `game-3d` | Identidade de objetos, posição/orientação 3D, avatar e câmera local. |
| JavaScript | Jogo 3D Avançado | `game-3d-advanced` | Integração própria com cena, simulação e descarte do motor. |
| JavaScript | Mundo 3D | `world-3d` | Entidades e objetivos de um mundo comum, separando sessão de construção e partida. |
| Python | Turtle | `python-turtle` | Objetos/tartarugas com dono, comandos limitados e eventos distribuídos pelo executor. |
| Python | Pygame Zero | `python-pgzero` | Atores, entradas e atualização por quadro pela ponte do executor. |
| Python | Pygame-ce | `python-pygame` | Identidade de entidades e sincronização sem interceptar indiscriminadamente objetos Python. |
| Python | Raylib 2D | `python-raylib-2d` | Posições e entradas 2D, integradas ao ciclo do módulo fornecido. |
| Python | Raylib 3D | `python-raylib-3d` | Posições/orientações 3D e integração ao ciclo do módulo fornecido. |

Essa é a matriz de destino. Uma linha só aparece disponível no catálogo depois dos testes de contrato. Não se anuncia suporte completo só porque a extensão foi instalada ou porque o jogo de exemplo abre.

O contrato do adaptador contempla criar/destruir réplicas, associar uma entidade ao jogador, coletar entradas, aplicar estado confirmado, apresentar movimento suavizado e encerrar a integração. Não transmite canvas, DOM, GLB, texturas, instâncias de classes, funções ou o heap inteiro do programa.

Entidades usam identificadores estáveis. A rede trabalha com componentes pequenos e tipados, como transformação, propriedade, movimento, estado de objetivo e pontuação. Campos locais, como câmera, seleção visual e volume, não entram no estado compartilhado.

O navegador continua desenhando. Em Python, o host usa a mesma biblioteca de transporte JavaScript da plataforma; o executor recebe e entrega dados pelo canal existente estendido. Não depender de um SDK Python de terceiro não homologado nem tornar o interpretador um cliente de rede irrestrito.

Blocos, geradores, IR, parser reverso, tipos da Ponte, SDK Pro e ajuda do Zappy devem concordar. Os testes cruzados verificam o mesmo cenário nas duas linguagens. Adaptadores mudam a representação gráfica; a decisão de quem ganhou uma moeda vem da mesma regra de partida.

Um jogo usa uma combinação fixa de linguagem e motor em todos os participantes. A mesma extensão atende projetos de linguagens diferentes, mas não mistura um cliente Python e outro JavaScript numa partida arbitrária. O protocolo é comum; apresentar a mesma revisão com motores diferentes seria outro escopo de renderização e equivalência.

## 5. Estado autoritativo e regras da partida

Um cliente envia intenção, como mover para a esquerda ou tentar coletar um objeto. O servidor valida e altera o estado. Ele não aceita que o cliente informe diretamente a posição final irrestrita, a vitória, o tempo oficial ou a nova pontuação.

É necessária uma representação declarativa das regras compartilhadas, vinculada à revisão publicada. Ela define entidades, componentes, ações permitidas, condições, efeitos, valores limitados, relógio e aleatoriedade da partida. O servidor executa essas regras com limites de trabalho e memória, sem executar o projeto livre JavaScript/Python do aluno no processo principal.

Para o escopo geral de jogos criados por crianças, essa camada é parte central do projeto. Um framework de salas não cria automaticamente regras autoritativas para um programa arbitrário. No Pro, o aluno usa o SDK e o mesmo formato validado de regras. Simulação autoral arbitrária em servidor exigiria outro produto de execução isolada e não faz parte desta entrega.

Exemplo de concorrência: duas pessoas tentam coletar a mesma moeda. A regra verifica propriedade do personagem, distância e disponibilidade da moeda. Uma operação é confirmada, a moeda deixa de existir e o efeito é aplicado uma vez. Reconexão ou repetição da mensagem não repete o prêmio.

As [estruturas de estado do Colyseus](https://docs.colyseus.io/state) podem transportar as mudanças, mas as regras, seus limites e a validação semântica pertencem ao Sistema Zero.

### Cooperação

O servidor controla objetivos coletivos e efeitos que precisam ocorrer uma única vez. Jogadores podem atuar ao mesmo tempo; a propriedade de personagens e as permissões dos objetos permanecem verificadas. Câmeras e elementos de orientação continuam individuais.

### Turnos

Cada jogada contém a revisão do estado e um identificador de operação. O servidor confirma vez, fase, prazo, condição de validade e resultado. Só então avança a vez. Informações ocultas, como cartas, devem ser entregues apenas a seus destinatários; esconder visualmente dados que já foram enviados não protege uma partida.

Uma reconexão recebe o estado permitido ao jogador e o último comando confirmado. Timeout de turno usa o relógio do servidor. Jogos por turnos desta entrega têm sessões ao vivo; partidas assíncronas de vários dias exigem outra política de persistência, notificações e contagem de salas.

Resultados de jogos autorais não concedem automaticamente estrelas, moedas da plataforma, certificados ou progresso em cursos. Qualquer ligação futura com recompensas precisa de uma regra específica e confiável de Members; uma vitória declarada pelo projeto do aluno não constitui essa prova.

### Ação competitiva

É necessária simulação em passos fixos, suavização dos outros jogadores, previsão do movimento próprio e conciliação com o resultado do servidor. Colisões que decidem resultados precisam da representação de colisão na simulação compartilhada. Modelos 3D são recursos visuais; sua malha inteira não deve virar estado de rede.

A [documentação de netcode do Colyseus](https://docs.colyseus.io/netcode) apresenta previsão, conciliação e compensação de atraso, exigindo uma função de passo adequada. Esses recursos só serão usados numa versão exata homologada. Ainda é necessário provar equivalência com nossos motores e sua física; não se presume determinismo entre Canvas, Three.js, Python e seus cálculos atuais.

Quando cliente e servidor precisarem da mesma matemática, manter uma fonte pura comum e testar a equivalência. Não copiar um motor inteiro com dependências de DOM/WebGL para rodar no servidor, nem criar uma física paralela que se afaste silenciosamente do jogo apresentado. Mudanças em motores portáteis e cópias geradas devem seguir os geradores, inventários e hashes canônicos do Estúdio. Jogos que excedam as capacidades de simulação homologadas recebem diagnóstico e preservam seu código, sem uma promessa de conversão automática.

## 6. Identidades e autorizações

São identidades distintas:

| Identidade | Papel |
| --- | --- |
| Autor do projeto/publicação | Tem a cota debitada e o direito de hospedagem verificado. |
| Fonte de cobertura familiar ou escolar futura | Pode sustentar o direito no escopo contratado; não concede guarda. |
| Responsável com guarda atual | Administra somente as permissões e crianças autorizadas; não herda projetos ou aprendizagem paga. |
| Anfitrião da sala | Solicita a criação, convida e organiza a admissão. Pode ser um visitante. |
| Participante | Ocupa uma das quatro vagas e controla apenas as ações permitidas. |
| Equipe de moderação | Pode encerrar e investigar dentro do seu escopo, com registro de motivo. |

Autor é um sujeito tipado (`adult_account` ou `learner_profile`), resolvido por dados confiáveis de Members/Auth e pelo recibo da publicação. Pagador e responsável não são fallback de autoria. Um UUID vindo do navegador não decide a autoria. A migração de publicações legadas precisa mapear explicitamente os casos em que o identificador histórico representa conta ou perfil.

Para criar ou entrar, validar cumulativamente: identidade, permissão do espaço, controles familiares, autorização escolar aplicável somente no contexto escolar qualificado, revisão retida, motor homologado, direito do autor e disponibilidade. Ser assinante não dá permissão para entrar em qualquer sala infantil.

Os tickets de partida são curtos, restritos ao destinatário, sala, publicação, revisão, perfil, público, operação, protocolo, geração e vencimento. Não contêm e-mail, nome completo ou credenciais da conta. A emissão é uma operação autorizada; o ticket não substitui a verificação do estado vigente no servidor.

A documentação atual de [autenticação de sala](https://docs.colyseus.io/auth/room) diferencia hooks estáticos e de instância. O fluxo adotado deve exigir nosso ticket de forma explícita; não usar o comportamento padrão como garantia de recusa de clientes sem credencial. Verificar também que o hook escolhido não ignora uma validação por causa do outro.

Tokens de reconexão ficam separados dos códigos de convite. Expulsão, encerramento, revogação familiar e fim do acesso invalidam as permissões correspondentes, mesmo que um ticket ainda não tenha atingido seu prazo original.

## 7. Reserva atômica das três salas

Uma única autoridade mantém os slots por autor. A implementação recomendada usa três slots lógicos por perfil, reservados em transação no banco do serviço Multiplayer. A restrição de unicidade impede duas reservas do mesmo slot; pedidos concorrentes selecionam e travam slots disponíveis sem uma sequência insegura de contar e depois inserir.

Fluxo proposto:

1. Receber pedido com chave de idempotência e identidade confiável do solicitante.
2. Resolver o autor e o direito aplicável da publicação.
3. Reservar um dos três slots e criar o registro da sala em estado de preparação.
4. Inicializar o processo da sala com um vínculo de reserva, geração e prazo de lease.
5. Confirmar a sala pronta e emitir a autorização de ingresso do anfitrião.
6. Se a criação falhar, encerrar de forma idempotente e liberar o slot após invalidar o vínculo.

Pedidos com a mesma chave retornam o mesmo resultado; não criam outra sala. Um timeout sem resposta confirmada exige consultar o estado do pedido antes de repetir uma mutação. A cota inclui salas em preparação, espera, partida e recuperação, até que seu encerramento seja confirmado.

Ao renovar um lease, conferir geração e titularidade. Um processo que perde a reserva precisa parar de simular e fechar conexões. Não liberar um slot simplesmente porque a interface desapareceu enquanto o processo antigo ainda aceita ações. Gerações e fencing impedem que uma instância antiga volte a operar após a recuperação.

A relação entre reserva e fim do acesso deve suportar a corrida entre criação e vencimento. A sala revalida a versão do direito antes de ficar disponível e antes de ingressos e ações relevantes. Assim, uma criação iniciada perto de T não ganha autorização além de T.

Redis, quando necessário para escala, coordena presença e roteamento. Não vira uma segunda fonte financeira ou um contador independente da cota. A arquitetura deve continuar recusando a quarta sala durante falhas e troca de processo.

## 8. Vagas, convites e reconexão

O teto de quatro inclui lugares reservados para reconexão e ingresso confirmado em curso. Uma pessoa não ocupa dois jogadores ao abrir duas abas. Trocar de dispositivo deve assumir explicitamente a mesma sessão ou pedir saída da anterior, sem duplicação.

Um pedido pendente de aprovação fica fora do canal de jogo e não recebe estado ou dados dos participantes. Também tem sua própria fila limitada; não permitir milhares de pedidos de admissão por uma sala.

Para evitar a ocupação maliciosa dos três slots, limitar a frequência de criação por solicitante e autor, além da regra de uma sala por anfitrião. Autor e responsável podem encerrar uma sala e impedir que aquele solicitante reabra outra imediatamente. Recusas e bloqueios ficam sob o mesmo escopo de publicação; não é preciso expor dados pessoais de outros participantes para oferecer esse controle.

Convites têm identificador não previsível, expiração, escopo e revogação. Para código digitável, recomenda-se oito caracteres sem símbolos ambíguos, com verificação de tentativas por origem e identidade. O código não é o identificador interno de roteamento e não constitui uma credencial de administração. Links não devem revelar códigos em prévias sociais, analytics ou logs de acesso.

Proposta de estados da sala: preparação, espera, partida, recuperação, encerramento e encerrada. Uma causa de encerramento identifica abandono, ação do anfitrião, controle familiar, moderação, fim do acesso ou falha técnica. O usuário recebe uma mensagem adequada à causa.

A [reconexão do Colyseus](https://docs.colyseus.io/room/reconnection) fornece reserva temporária e tokens próprios. O produto precisa conservar identidade, personagem e posição de turno, deduplicar comandos e respeitar revogações. Reconexão do navegador não equivale à migração automática de uma sala entre servidores.

## 9. Isolamento de rede e protocolo

O jogo continua em sandbox com origem opaca e sem cookies da plataforma. Multiplayer adiciona uma capacidade específica de usar o broker do host. Não se concede uma permissão genérica de rede ao programa do aluno nem se desliga sua CSP.

O host é dono do SDK de transporte e do socket. A comunicação com o iframe/worker usa MessageChannel ou a infraestrutura de canais existente, com identidade da execução, desafio, sequência, tamanho e schemas. O canal é invalidado ao trocar de projeto ou revisão. Nenhuma mensagem pode escolher outro autor, URL arbitrária ou chave de cobrança.

O broker também confere que Multiplayer está instalado na revisão autorizada, que o adaptador corresponde àquela execução e que a operação foi concedida. Reproduzir o formato de uma mensagem num projeto sem a extensão não habilita o canal. Credenciais da conta permanecem no host; o programa recebe apenas dados de jogo e identificadores limitados à sessão.

Na origem opaca, validar apenas `origin: null` não autentica o emissor. A inicialização verifica a janela/frame esperado e vincula um canal privado à execução. A orientação de [postMessage da MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage) serve de referência para checagem de origem e emissor; as condições específicas do sandbox exigem teste próprio.

O protocolo distingue ação, confirmação, delta de estado, snapshot inicial, mudança de fase e encerramento. Cada comando tem sequência e identificação para deduplicação. Estados precisam conter números finitos, strings/enums limitados e referências válidas. Ordem de chegada entre conexões não é tomada como relógio confiável.

Propostas iniciais de orçamento técnico, a calibrar no protótipo: até 30 entradas por segundo por jogador; mensagens de ação de até 4 KiB; até 128 entidades sincronizadas por sala; snapshots periódicos de ação em 10 a 20 Hz, com deltas. Rajadas, histórico de reconciliação, tamanho total de estado e filas também terão teto. Não transmitir recursos visuais a cada atualização. Limites homologados ficam no contrato e no catálogo, sem truncamento silencioso.

## 10. Direito de execução e expiração

Members deve expor uma decisão comum de execução de publicação para JavaScript e Python, separada da autorização de edição. Campos conceituais: autor, publicação, tipo de jogo, versão de política, estado, início do direito, fim efetivo, fim da extensão individual e geração de revogação.

A decisão considera apenas direitos que incluam aquela hospedagem. Comprar uma ferramenta avulsa sem esse benefício não reinicia o prazo de um jogo do Mural. Havendo mais de um direito válido, resolver a cobertura antes de declarar o fim do acesso; não suspender no cancelamento de uma assinatura se outra concessão aplicável ainda sustenta a publicação.

O fim conhecido T limita os tickets e os leases. O processo agenda a interrupção, verifica o relógio antes de executar comandos e encerra suas salas ao atingir T. Invalidar apenas um botão ou aguardar o cliente pedir nova autorização não cumpre a regra. Revogações extraordinárias precisam de evento e versão de direito, com revalidação limitada por leases; atraso de um provedor de pagamento deve ser distinguido de uma data já conhecida de vencimento.

Mudanças de direito e eventos devem ter entrega confiável, identificador e versão monotônica, com reconciliação periódica. Um evento antigo de cancelamento não pode sobrescrever uma reativação mais recente. Usar outbox transacional ou o mecanismo durável equivalente da plataforma; não depender de uma chamada HTTP sem persistência feita depois de gravar o direito. A reconciliação complementa a interrupção na data conhecida e não a substitui.

Para os jogos sem Multiplayer, a data adicional é persistida como T + doze meses de calendário. Rotinas de sincronização não podem recalculá-la como hoje + doze meses. A reativação registra um novo intervalo de direito e mantém a trilha anterior. Alterar o catálogo não reescreve o snapshot da compra anterior.

Todos os players hospedados, links diretos e caminhos de resolução de artefatos precisam respeitar a decisão. URLs antigas, caches e a leitura de uma revisão retida não podem liberar uma nova execução bloqueada. O código-fonte preservado não concede ao leitor um ticket de hospedagem. Um código já copiado para execução externa está fora do alcance dessa suspensão e não implica acesso ao serviço multiplayer.

O inventário de implantação deve distinguir player executável, distribuição de runtime, recursos visuais e download de fontes. Se houver HTML executável servido por uma chave pública que ignore a autorização, esse percurso precisa ser substituído por entrega controlada e a compatibilidade do endereço antigo deve passar pela verificação. Preservar uma URL não significa conservar uma permissão permanente de execução; tampouco se deve bloquear imagens e fontes de outros jogos ao corrigir essa fronteira.

A implantação desse controle não deve depender de apagar arquivos ou mover milhares de publicações a cada vencimento. O estado é derivado dos direitos e conferido na fronteira de execução, com metadados e cache de autorização compatíveis com o prazo. Separar indisponibilidade de verificação, moderação e expiração comercial evita rotular falhas técnicas como falta de pagamento.

## 11. Persistência, recuperação e implantação

Dados propostos do serviço Multiplayer: slots por autor; registro de sala e sua geração; participantes e reservas; convites revogáveis; vínculo com a revisão de regras; comandos confirmados que precisem de durabilidade; checkpoints limitados; trilha de moderação e encerramento. Dados financeiros permanecem na autoridade de acesso.

Movimentos por quadro não geram uma escrita Postgres por evento. O estado ativo reside na simulação; checkpoints têm frequência e tamanho definidos. Jogadas por turnos e resultados que prometam durabilidade exigem confirmação persistida antes da confirmação ao jogador. Cada checkpoint identifica versão do protocolo, regras, tick, aleatoriedade e cursor de comandos.

No piloto inicial, a garantia mínima cobre reconexão do participante ao processo vivo. Uma falha irrecuperável de processo encerra a partida com uma mensagem honesta e libera a cota por protocolo de lease. Recuperação transparente entre processos só pode ser oferecida depois de provar checkpoint, restauração e fencing. Não criar uma sala nova fingindo que é a antiga nem manter pontuação inferida do navegador.

Atualizações do servidor usam drenagem: parar novas salas naquela instância, preservar revisões compatíveis e seguir o procedimento de encerramento/recuperação testado. O [desligamento controlado do framework](https://docs.colyseus.io/server/graceful-shutdown) ajuda no ciclo, mas não promete transferência de estado entre instâncias. Estabelecer e ensaiar a janela operacional antes do piloto.

Ordem de implantação proposta: contratos e leitores compatíveis; migrações aditivas; direito de execução em modo de observação; serviço e ingresso de partidas; adaptadores homologados; controles e telas; piloto fechado; escrita de projetos com Multiplayer; aplicação da política de expiração após comunicação e preparação do legado. O rollout efetivo deve respeitar as dependências descobertas no plano de implementação e o processo canônico do repositório.

Reverter o feature flag deve impedir novas salas sem desinstalar extensões ou alterar fontes. Novos documentos continuam guardados para reabertura numa versão compatível. Desligar a criação de salas é uma operação diferente de interromper salas existentes; o Admin precisa distinguir essas ações.

## 12. Operação, privacidade e observabilidade

Métricas agregadas: salas por estado, jogadores conectados, salas por perfil elegível, recusas por limite, latência de criação, duração, falhas de reconexão, CPU por tick, memória por sala, bytes enviados por hora-sala e encerramentos por causa. Medir também negativas de autorização e convites para detectar erro ou abuso.

O painel dos responsáveis no Família e o futuro painel Escola têm escopos separados; a administração tem permissões próprias. Não registrar corpos de fontes, conteúdo livre da criança, tokens, códigos de convite ou e-mails em logs de transporte. Identificadores técnicos usados na operação continuam sujeitos à política de dados; não são tratados como anônimos só por serem UUIDs.

Proposta de retenção para validação de privacidade: estado ativo até o encerramento; checkpoints técnicos por até 24 horas depois; metadados operacionais minimizados por até 30 dias; agregados sem identificação para capacidade. Denúncias e incidentes seguem retenção específica da plataforma, com acesso restrito e preservação justificada, sem guardar toda partida preventivamente. A exclusão de conta/perfil precisa alcançar os registros novos e respeitar as exceções aplicáveis.

As salas não oferecem chat ou campos de rede para texto livre. Ações e enums são declarados na revisão. Como um autor ainda pode criar conteúdo impróprio ou tentar codificar comunicação em mecânicas do jogo, convite e schemas não substituem moderação, denúncia e os controles existentes do Mural.

Retirada de publicação, perda de visibilidade do espaço e revogação de vínculo também precisam invalidar os ingressos pertinentes. Deixar uma sala ativa não pode manter acessível um jogo que a moderação retirou. A limpeza por exclusão de conta deve ter tratamento próprio para metadados, convites, reservas e autoria, sem reaproveitar um perfil apagado como se fosse outro autor.

## 13. Matriz de aceite e testes

| Área | Prova exigida |
| --- | --- |
| Composição | Instalação, importação, documentos adulterados, migração e publicação recusam duas principais e complementos não permitidos. |
| Adaptadores | Mesma sequência de ações e resultado em cada motor homologado; geradores e parser reverso concordam; ausência de adaptador é recusa explícita. |
| Cota | Muitos pedidos paralelos, de jogos e anfitriões diferentes, produzem no máximo três salas por autor, inclusive com timeout e reinício. |
| Vagas | Corrida por ingresso e reconexão mantém no máximo quatro jogadores/reservas, sem duplicação por abas. |
| Identidade | Não é possível trocar autor, público, família, escola, revisão ou sala por edição de payload. |
| Convites | Código inválido, expirado, removido, encaminhado, tentativas excessivas e perfil bloqueado são tratados corretamente. |
| Público infantil | Adulto sem vínculo não entra em sala Kids; controles familiares e limite diário têm efeito no servidor. |
| Financeiro | Cobertura sobreposta, cancelamento de renovação, fim em T, revogação, presente, reativação e múltiplos perfis seguem a autoridade de acesso. |
| Prazo individual | Datas no fim de mês, ano bissexto, fuso, acessos contínuos e eventos repetidos não renovam indevidamente os doze meses. |
| Links e caches | Endereço antigo, artefato direto, revisão retida e player JavaScript/Python aplicam a regra efetiva sem perda de código. |
| Consistência | Moeda disputada, jogada duplicada, informação oculta, sorteio e timeout usam a regra autoritativa. |
| Rede | Atraso de 50/150/300 ms, jitter, reconexão, perda/retransmissão de transporte, eventos repetidos e queda do processo. A tolerância observada é registrada, sem prometer resposta instantânea. |
| Ciclo do editor | Reinício, troca de projeto, pausa, vídeo de aula e desmontagem não deixam conexões ou callbacks ativos. |
| Publicação | Atualizar a revisão não muda uma sala ativa; convite da sala resolve a revisão correta; retirada por moderação fecha a execução. |
| Capacidade | Jogo de turnos, cooperação 2D e ação 3D em carga, incluindo rajadas, limites de estado e descarte de salas. |
| Dispositivos | Chromium, Firefox e WebKit; computador, Android e iOS reais; teclado e toque; hardware modesto. |
| Usabilidade | Crianças compreendem entrar, esperar, identificar seu jogador, convidar com ajuda apropriada, sair e reconectar. |

Testes automatizados usam fakes para políticas e Postgres/Redis descartáveis para concorrência e persistência. A prova ponta a ponta exige o pipeline real de publicação e dispositivos/redes diferentes; uma simulação local ou duas abas não bastam. Testes com dados artificiais ficam em ambientes próprios, identificados e removidos, sem contaminar as métricas reais da comunidade.

Metas propostas de engenharia para o piloto: zero violações de cota ou de autorização na suíte de concorrência; ausência de crescimento contínuo após ciclos de abrir/fechar; capacidade homologada com margem de pelo menos 30%; orçamento do tick atendido no percentil definido pelo modo. A meta de latência percebida deve separar a demora da rede do processamento do servidor e ser estabelecida após o protótipo, sem um número universal para todas as localizações.

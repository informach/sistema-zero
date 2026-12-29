# Multiplayer completo: plano técnico de implementação

> **Revisão de 07/12/2026, sem desktop:** não há programa instalado nem binário assinado. O "Baixar fonte" do Python leva um **pacote local** e nunca fala com o servidor da plataforma, que existe só para jogar dentro dela. O pacote tem um servidor pequeno em Python puro (asyncio e biblioteca padrão, sem Flask), a biblioteca do jogo com os mesmos comandos `mp.*` e o mesmo kernel `.wasm` da plataforma, rodando pelo pacote pip `wasmtime`. Até quatro pessoas jogam na mesma rede de casa, pelo endereço mostrado na tela. Não há conta, código de pareamento nem certificado. Essa decisão substitui o broker desktop da MP-49 e a assinatura de binários da MP-53, e o lote entra no fim do plano, depois do online no navegador. Onde um trecho antigo falar em desktop, broker ou binário assinado, vale esta revisão.

> **Para execução por agentes:** aplicar a skill `executing-plans`, executar as tarefas pelas dependências e registrar evidências antes de marcar as caixas. Este documento planeja a versão completa; a divisão em lotes serve para revisão e implantação segura.

**Objetivo:** entregar a extensão Multiplayer nos dez motores do Estúdio, com cooperação, turnos e ação competitiva, regras autoritativas, segurança infantil, exportação, operação e política de hospedagem completas.

**Arquitetura:** contratos comuns em Core; simulação determinística em um kernel WebAssembly; Colyseus em serviço dedicado; rede mediada por hosts confiáveis; Members resolve direitos; Auth identifica pessoas e dispositivos; Hub preserva visibilidade e autoria. Postgres controla cotas, durabilidade e versões; Redis participa de presença e roteamento, sem decidir direitos financeiros.

**Tecnologias:** TypeScript, Bun, Elysia, Zod, Drizzle/Postgres, Colyseus, Redis, Rust/WebAssembly, Rapier 2D/3D e o pacote pip `wasmtime` no pacote local do "Baixar fonte" do Python. Reutilizar os padrões reais do monorepo, sem introduzir outro framework de domínio.

**Especificação:** [proposta de produto](../../estudio-evolucao/multiplayer/README.md), [arquitetura](../../estudio-evolucao/multiplayer/arquitetura-e-contratos.md), [pesquisa e custos](../../estudio-evolucao/multiplayer/pesquisa-custos-e-entrega.md) e [contratos executáveis deste plano](2026-11-29-multiplayer-completo/00-contratos-e-decisoes.md).

## Revisão vigente de 03/12/2026

A [adequação Família/Kids/Escola](2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md) prevalece sobre os pressupostos anteriores. Família preserva aprendizagem adulta e recebe gestão parental; Kids mantém perfil e aparelho próprios; Escola é etapa futura. Nenhum produto de clínicas/instituições. O remoto até `52fbf1701` foi integrado em checkout próprio e seus conflitos foram resolvidos por domínio. A qualificação global e a adequação dos escritores ao sujeito nativo continuam em andamento.

**Execução confirmada pela dona:** Multiplayer termina em T e individual em T + 12 meses de calendário. Edição de projetos iniciados termina em T + 30 dias, consulta/exportação em T + 90 dias. Retenção não concede uso; arquivos de jogo ainda autorizado não podem ser apagados pelo GC de exportação. T é o fim da última fonte aplicável ao escopo.

## Restrições globais

- Uma extensão principal por projeto; Multiplayer é o único complemento permitido. Não confundir bibliotecas npm ou recursos internos com extensões principais.
- Três salas simultâneas por sujeito de aprendizagem autor, somadas entre todas as suas publicações. Quatro pessoas por sala, incluindo o anfitrião. Um anfitrião pode ser outra pessoa autorizada e o autor pode estar ausente.
- Mesmos blocos visíveis e contrato semântico; adaptações próprias para cinco motores JavaScript e cinco Python. Uma partida usa uma revisão, linguagem e motor determinados.
- Blocos, Ponte, Código e Pro, onde o modo existe, são parte da entrega. Não inventar um modo Pro Python para declarar uma matriz artificialmente simétrica.
- Multiplayer para no encerramento efetivo do direito do autor. Cancelar renovação preserva o período já pago. Jogos individuais hospedados têm mais doze meses de calendário.
- Fontes, publicação, capa e URL sobrevivem ao adormecimento. Renovação permite novas salas, sem ressuscitar uma sala encerrada.
- Identidade, vínculo, permissão do espaço e supervisão são cumulativos. Convite não concede assinatura, visibilidade de outro Mural nem licença para adulto desconhecido entrar em sala Kids.
- Sem chat livre, voz, câmera, mensagens privadas ou lista pública de salas. Reações prontas têm limite e podem ser silenciadas.
- Rede não é liberada no sandbox. Nunca executar JavaScript/Python arbitrário do aluno no processo de partidas.
- Não remover fontes, blocos ou extensões silenciosamente para normalizar importações. Não criar compra fictícia para admitir convidado.
- Nenhuma tarefa termina só com teste de um exemplo. Os contratos, negativas, concorrência e recuperação relevantes acompanham a implementação.
- Não usar `db:push` em produção, editar migration gerada à mão, instalar dependências com `latest` ou publicar pelo sucesso aparente de um deploy sem verificar seu SHA.
- UI e documentação em português claro, sem travessão. Família/Kids/Escola preservam suas identidades visuais; componentes comuns recebem contexto e tema. Criança recebe orientação; cobrança e contratação aparecem para o responsável.
- Identidade visual obrigatória: reutilizar `packages/ui/src/styles/theme-kids.css`, `tool-chrome.css` e componentes Kids existentes, respeitando os temas Padrão e Pink, tipografia, espaçamento, arredondamento, foco e alvos de toque da plataforma. As telas novas não criam uma paleta paralela.

## 1. O que esta entrega inclui

A entrega abrange a proposta inteira, incluindo itens antes tratados como expansão: ingresso patrocinado de familiares/colegas sem acesso pago próprio, recuperação de processo, múltiplas réplicas, SDK desktop autenticado e homologação de todos os motores. A dona autorizou a implementação em 29/11/2026 e determinou o uso da identidade visual da plataforma Kids. A execução segue as dependências, com evidência por tarefa e integração dos commits verificados.

O produto não promete transformar qualquer programa existente em um jogo autoritativo com um clique. O autor define entidades, entradas e regras compartilhadas pelos blocos ou SDK oficiais. Código local continua disponível para desenho e apresentação. Comandos que tentem usar física nativa ou código livre como autoridade recebem diagnóstico preservando o projeto. Isso é uma fronteira de segurança e de semântica, não uma funcionalidade incompleta.

Matchmaking público, MMO, chat livre, partidas assíncronas de vários dias e execução de código livre no servidor permanecem fora do produto definido. Todos os três modos de jogo solicitados, inclusive competição de ação, estão dentro.

## 2. Organização e ordem de leitura

| Documento | Conteúdo | Tarefas |
| --- | --- | --- |
| [11 · Adequação Família/Kids/Escola](2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md) | Revisão normativa, remoto, sujeitos, prazos e aceites separados. | Todas |
| [00 · Contratos e decisões](2026-11-29-multiplayer-completo/00-contratos-e-decisoes.md) | Tipos, limites, ABI, regras, APIs, dados e políticas normativas. | Referência comum |
| [01 · Core e simulação](2026-11-29-multiplayer-completo/01-core-regras-e-simulacao.md) | Composição, protocolo, compilação e kernel determinístico. | MP-01 a MP-08 |
| [02 · Direitos e identidade](2026-11-29-multiplayer-completo/02-dados-direitos-e-identidade.md) | Dados, autoria, pagamentos, família, convidados, dispositivos e Escola em etapa própria. | MP-09 a MP-16 |
| [03 · Salas, borda e recuperação](2026-11-29-multiplayer-completo/03-servidor-borda-e-recuperacao.md) | Cotas, servidor, WSS, pontes, recuperação e revogação. | MP-17 a MP-25 |
| [04 · Editor e publicações](2026-11-29-multiplayer-completo/04-editor-publicacao-e-mural.md) | Todos os players, legado, blocos, formato e simulador. | MP-26 a MP-33 |
| [05 · Motores JavaScript](2026-11-29-multiplayer-completo/05-adaptadores-javascript.md) | Uma tarefa verificável por motor. | MP-34 a MP-38 |
| [06 · Motores Python](2026-11-29-multiplayer-completo/06-adaptadores-python.md) | Uma tarefa verificável por motor e seus módulos fornecidos. | MP-39 a MP-43 |
| [07 · Produto e distribuição](2026-11-29-multiplayer-completo/07-produto-desktop-e-conteudo.md) | Pro, telas, convidados, supervisão, Admin, exportação e ensino. | MP-44 a MP-53 |
| [08 · Operação e entrega](2026-11-29-multiplayer-completo/08-operacao-qualidade-e-entrega.md) | Custo, abuso, testes integrados, infraestrutura, CI, migração e rollback. | MP-54 a MP-64 |
| [09 · Cobertura e aceite](2026-11-29-multiplayer-completo/09-matriz-de-cobertura.md) | Rastreabilidade da proposta, matriz de suporte e condições de conclusão. | Gate final |

Os caminhos de código existentes foram inspecionados na staging local em 29/11/2026, após `645db4665`. Arquivos indicados como novos ainda não existem. A implementação deve comparar novamente o HEAD homologado e respeitar alterações paralelas, especialmente família/escolas. Números de migrations serão gerados na execução, pois os journals já avançam em outras frentes.

## 3. Arquitetura de destino

```mermaid
flowchart TD
  S[Estúdio: blocos, código, Pro] --> C[Compilador de regras e manifesto imutável]
  C --> A[Artefatos por revisão no runtime]
  B[Browser: host confiável] --> G[Gateway HTTPS e WSS]
  D[Baixar fonte: servidor local em Python na rede de casa]
  G --> M[Multiplayer: salas Colyseus]
  M --> K[Kernel WASM autoritativo]
  B --> P[Kernel WASM de previsão]
  D --> N[Mesmo WASM pelo wasmtime do pip]
  M --> Q[Postgres: slots, journal, checkpoint, outbox]
  M --> R[Redis: presença e roteamento]
  G --> E[Members: execução e controles]
  E --> U[Auth, Hub, direitos comerciais]
  H[Admin e responsáveis] --> G
```

O kernel mantém física e regras compartilhadas na mesma fonte. Usar Rust apenas para colisão e reimplementar placar, turnos ou controladores em JavaScript e Python deixaria divergências. Regras, relógio de simulação, ordem de comandos e estado canônico pertencem ao kernel; renderização e efeitos audiovisuais continuam em cada motor.

Colyseus fornece o transporte e o ciclo de sala. Sua reconexão não substitui checkpoint, eleição de processo e recuperação. O serviço da plataforma mantém os três slots de cada autor e uma geração de posse que impede dois processos de aceitar comandos para a mesma sala.

Quem baixa a fonte Python para continuar no próprio computador recebe um pacote local e não se liga ao servidor da plataforma. Um servidor pequeno em Python puro (asyncio e biblioteca padrão) roda a sala com o mesmo kernel `.wasm`, carregado pelo pacote pip `wasmtime`, e a biblioteca do jogo oferece os mesmos comandos `mp.*` do navegador. Até quatro pessoas jogam na mesma rede de casa. Não há programa instalado, conta, pareamento nem binário assinado (revisão de 07/12/2026).

## 4. Caminho crítico e paralelismo seguro

```mermaid
flowchart LR
  A[MP-01 a 04: contratos] --> B[MP-05 a 08: kernel e compilador]
  A --> C[MP-09 a 16: dados e identidade]
  B --> D[MP-17 a 25: servidor e borda]
  C --> D
  B --> E[MP-26 a 33: editor e publicação]
  D --> E
  E --> F[MP-34 a 43: dez motores]
  F --> G[MP-44 a 53: produto e SDKs]
  G --> H[MP-54 a 64: homologação completa]
```

O diagrama resume lotes, não impõe uma barreira artificial: dependências exatas estão nas tarefas. Observabilidade, infraestrutura de teste, conteúdo e UI podem começar com contratos estabilizados. Homologação final usa as dez integrações reais. Não liberar só 2D como se isso encerrasse este plano.

### Ordem de execução revisada em 07/12/2026

Decisão da dona do produto, para não deixar tarefas pela metade: quase todas as MPs de motor terminavam em "falta o online". A partir de agora, a ordem é esta:

1. **Servidor online primeiro** (MP-17, 18, 20, 21, 23 e 24). Ele fica pronto inteiro, com um único ponto de entrada para a regra de quem pode jogar (`HostingPolicy`). Durante a construção, essa regra é a mesma do laboratório do editor: só a equipe, na staging.
2. **Direitos depois**, encaixados nesse ponto de entrada: o financeiro ajustado sem mudar o acesso de nenhuma matrícula antiga (MP-09 a 13), Família e Escola (MP-14), convidados (MP-15); a MP-16 (aparelho do desktop) foi retirada com a revisão sem desktop. Com eles fecham a política da MP-17, a MP-19 e a MP-25.
3. **Um motor por vez, de ponta a ponta** (laboratório e online): primeiro o Jogo 2D, depois os outros motores JavaScript, depois o Python, já com o online desde o começo.
4. **Publicação, telas e operação** (MP-26 a 28 e MP-44 a 64).

A MP-17 depende dos direitos no texto original. Por isso, no passo 1, ela fica pronta com a reserva atômica e a regra de construção, e só é marcada quando os direitos do passo 2 entrarem pela mesma porta.

Cada MP é uma unidade revisável que pode conter commits menores. As caixas internas separam teste negativo, implementação e prova de aceite. Um MP de motor ou recuperação não cabe em cinco minutos; os passos de edição devem ser quebrados pelo executor em ciclos pequenos sem reduzir o entregável. Só marcar a tarefa após sua evidência completa.

## 5. Protocolo de execução e evidências

1. Ler proposta, contratos e subplano da tarefa. Criar checkout de trabalho isolado a partir do HEAD apropriado, sem carregar mudanças de outra sessão.
2. Rodar o teste novo e registrar a falha esperada. Se já passar, investigar se há implementação existente e testar a propriedade que ainda falta; não produzir teste que sempre passa.
3. Implementar por interfaces públicas, com relógio e portas injetados. Nenhuma política financeira no componente React e nenhum token no documento do aluno.
4. Rodar o comando da tarefa, typecheck dos consumidores e verificações de arquivos gerados afetados. Verificar o diff e comitar somente os arquivos daquele MP.
5. Guardar evidência em `docs/qa/multiplayer/MP-XX.md`: SHA, plataforma, comando, resultado, métricas, limitações resolvidas e revisão. Dados sintéticos devem ser identificados e removidos de staging ao concluir; testes automatizados não usam produção.

Os comandos marcados como **novos** são scripts a criar pela tarefa indicada, com contrato de saída definido. Não são apresentados como ferramentas já disponíveis. `MP_TEST_DATABASE_URL` e `MP_TEST_REDIS_URL` devem apontar a instâncias descartáveis verificadas por um guard; o runner remove `DATABASE_URL` herdada e recusa host real antes de chamar testes dos pacotes. O guard cobre também os testes antigos que usam `DATABASE_URL` como fallback.

### Execução e validação em paralelo, decisão de 01/12

A dona autorizou avançar em trabalho independente enquanto uma validação está em execução. Revisão continua obrigatória para concluir cada etapa; iniciar uma frente independente não transforma uma dependência pendente em concluída. A MP-29 foi reservada para uma segunda sessão em worktree própria. Esta frente mantém acessos, financeiro e infraestrutura. Após a entrega dos sete commits locais da MP-29, a revisão e a integração ficam nesta frente. A mesma sessão pode avançar na autoria da MP-30 em branch própria a partir de `2bb6e70d1`: codecs, catálogo e ida/volta Python, com testes direcionados. O aceite completo da MP-30 continua condicionado à MP-22 e ao aceite da MP-29; não criar SDK/simulador provisório nem alterar direitos ou publicação para contornar essas dependências.

Durante a implementação, rodar formatação e testes diretamente afetados. Consolidar regressões SQL e tipos dos consumidores no fechamento de um lote de comportamento completo, evitando repetir suítes amplas a cada helper. Repetir verificação ampla quando uma mudança, falha ou dúvida nova justificar. Não iniciar dois compiladores pesados com grafos quase iguais como padrão: Members e testes Multiplayer compartilham 4.216 arquivos na medição local. Usar a validação que cobre a alteração durante o ciclo e conferir o projeto completo relevante no fechamento.

Registrar o resultado da validação contra os arquivos que ela efetivamente conferiu. Não editar os mesmos arquivos durante sua validação nem interpretar um processo ainda rodando como aprovação. Enquanto isso, avançar no próximo trabalho sem dependência de aprovação pendente, incluindo implementação em arquivos independentes, levantamento de consumidores e revisão do lote seguinte. O preparo do banco verifica o histórico já aplicado em uma transação; somente migrations ausentes percorrem o replay, conservando hashes, commits separados de enum e a proteção contra concorrência.


Entrega recebida da MP-30: sete commits de `55a06f69d` a `34b8d24f7`, em conferência nesta frente. A sessão externa foi orientada a acrescentar o teste de mapa de fonte e ajustar o rótulo técnico antes de adiantar somente a persistência local da MP-31 em branch separada. Não estão delegados publicação no servidor, retenção de revisões, SDK, runtime, financeiro ou infraestrutura. A MP-31 não pode ser marcada inteira sem suas dependências. A integração exige preservar os contratos e corrigir a divergência da paleta Python registrada no QA da MP-30.

Atualização de 02/12: as entregas locais da MP-31 e da superfície Python foram incorporadas à frente principal e passaram pela [revisão conjunta](../../qa/multiplayer/integracao-editor-20261202.md), com cinco defeitos corrigidos, tipos completos, geração oficial e suíte completa do Estúdio aprovada. A paleta tem cinco subcategorias e foi conferida nos três motores de navegador. MP-30 e MP-31 continuam parciais pelas dependências reais de runtime, publicação e jornada. O [núcleo local e painel isolado da MP-32](../../qa/multiplayer/MP-32-tarefa-simulador-20261202.md) ficam reservados à sessão externa a partir de `6a52e4447`; esta frente mantém a integração, os direitos e o financeiro. Não criar ponte ou autorização provisória para antecipar o aceite das dependências.

Recebimento da MP-32 em 02/12: os sete commits externos foram incorporados à frente principal. A [revisão da integração](../../qa/multiplayer/MP-32-integracao-20261202.md) corrigiu participação antiga, filas/reenvios, pausa, descarte, supervisão, toque e acessibilidade. O kernel ganhou qualificação comum e preparo para os três motores de navegador no CI. A suíte completa passou com 13.159 testes; os três navegadores passaram com 26 testes e uma exceção de toque no Firefox. A checagem global final de tipos passou. MP-32 continua aberta por MP-18/21/22 e pelos adaptadores reais; nenhum deploy foi feito. O total integralmente aceito permanece em 10 de 64.

Recebimento da MP-33 em 02/12: incorporados os oito commits externos, incluindo o trecho local da MP-34. A [revisão corrente](../../qa/multiplayer/MP-33-integracao-20261202.md) registra correções de preparação, input, encerramento, validação das evidências e replay, além dos três navegadores e da paridade local entre quatro ambientes. A suíte global passou com 13.198 testes, sete pulados e zero falhas; tipos globais aprovados. A entrega externa da MP-35 foi recebida ao final desta conferência e será revisada com a base e o runner comuns, incluindo o reenvio contínuo do movimento nos dois motores. A sessão externa pode avançar na ponte local da MP-36. MP-33/34/35 continuam parciais; o total integralmente aceito permanece em 10 de 64.

Revisão da MP-35 em 02/12: os sete commits foram incorporados e corrigidos na [integração local](../../qa/multiplayer/MP-35-integracao-20261202.md). Jogo 2D e Avançado compartilham o reconciliador e o harness; o runner verifica os três modos e o híbrido. Foram corrigidas falhas de entrada, ciclo de vida, preparação/encerramento e retenção de réplicas no runtime. Geração oficial e tipos de Studio/Core aprovados. A suíte completa passou com 13.247 testes, sete pulados e zero falhas; os 1.049 arquivos foram executados em 317 processos. Os resultados finais estão no relatório. A ponte local da MP-36 está reservada à sessão externa; esta frente mantém a base comum e a integração. MP-35 continua parcial, sem liberação online nem deploy. O total integralmente aceito permanece em 10 de 64.

Revisão da MP-36 em 02/12: os 17 commits da ponte e das APIs oficiais foram incorporados. A [integração local](../../qa/multiplayer/MP-36-integracao-20261202.md) corrige dez defeitos, acrescenta o adaptador fino sobre a base comum e registra o Jogo 3D no runner dos três modos. A observação do harness mede XYZ e quaternion nativos; a página usa o adaptador real, sem conciliação paralela. O relatório conserva as ocorrências de QA, os resultados globais, os navegadores e o orçamento do runtime medido nos compressores Windows/Linux. O novo perfil de validação exige reconstruir a imagem do studio-runtime antes de um futuro deploy. A [MP-37 local](../../qa/multiplayer/MP-37-tarefa-local-20261202.md) fica com a sessão externa. MP-36 continua parcial para servidor, prévia/SDK, direitos, publicação e homologação. O total integralmente aceito permanece em 11 de 64, incluindo o aceite separado da MP-09.

Atualização de 04/12: a [integração do remoto c29](../../qa/multiplayer/integracao-remoto-c29-20261204.md) preservou o histórico publicado e incorporou as correções de identidade dos fatos de aula, com banco descartável, 699 provas da fundação e regressões, 201 provas em arquivos separados, oito geradores, publicação Clássico/Pro e tipos completos de 55 workspaces aprovados. As MP-30 à MP-38 continuam abertas: a capacidade nativa do Jogo 2D tem aceite próprio, enquanto sua ligação ao SDK e à prévia real, o módulo Python e as dependências de servidor/publicação conservam seus gates. A MP-41 foi recebida, sem aceite integrado. Nenhum deploy ou banco compartilhado participou deste lote.

## 6. Marcos de integração da versão completa

| Marco | Prova para encerrar | Ainda não é conclusão do produto |
| --- | --- | --- |
| A · Fundamentos | Contratos, versões pinadas, equivalência WASM e autorização temporal. | Nenhum anúncio de suporte multiplayer ao público. |
| B · Infraestrutura funcional | Dois processos, WSS real, cotas concorrentes, perda de processo e revogação. | Não basta uma sala local ou um exemplo 2D. |
| C · Matriz completa | Dez motores × três modos, Blocos/Ponte/Código, Pro aplicável e exportação. | Não basta cobrir só motores JavaScript. |
| D · Produto completo | Convites patrocinados, responsáveis, escola, Admin, acessibilidade, Zappy e suporte. | Não basta a API funcionar sem jornada infantil. |
| E · Publicação | Carga, segurança, custo, transição legada, rollback e CI obrigatório aprovados. | Produto só concluído com MP-64 e matriz sem pendências. |

Feature flags controlam a abertura durante a implantação e preservam reversibilidade. Não substituem entregáveis: a abertura geral exige todos os motores e modos homologados. Uma flag para impedir novas salas não pode impedir a equipe de encerrar salas nem invalidar o acesso aos fontes guardados.

## 7. Estimativa e alocação

Esta é uma mudança de plataforma. A estimativa anterior de 60 a 90 semanas-pessoa e seis a nove meses supunha quatro engenheiros com QA dedicado; é uma referência histórica, não cronograma da equipe atual. A proposta vigente reserva 70 horas semanais totais (Helena 30, Júlio 30 e Vivianne 10), com 56 planejadas e 14 de reserva, incluindo conteúdo, operação e suporte. Reestimar a execução pelo delta integrado e pelas horas efetivamente disponíveis para engenharia, revisão, homologação e dispositivos. Agentes não substituem capacidade operacional ou prova de funcionamento. Não publicar prazo a partir da contagem de tarefas ou de uma hipótese de equipe que não existe.

| Frente | Referência de alocação |
| --- | --- |
| Simulação, protocolo e motores | Um responsável por kernel e um por integrações; revisão cruzada de determinismo. |
| Direitos, identidade e dados | Um responsável com domínio de Members/Auth/Payments e apoio da frente Família; Escola em etapa própria. |
| Rede, operação e clientes | Um responsável por gateway, salas, recuperação e distribuição, com apoio de frontend. |
| Qualidade | QA desde os contratos, dispositivos reais e validação infantil acompanhada, sem dados de crianças em logs. |

O custo mensal de hospedagem será preenchido com medição no MP-54/58, usando tarifas verificadas na época, e não por multiplicação de uma hipótese por toda a base. A cota de três salas não equivale a reserva de capacidade física para três salas de cada perfil ao mesmo tempo.

## 8. Condição para chamar a entrega de concluída

- [ ] MP-01 a MP-64 implementados, revisados e com evidências ligadas ao mesmo conjunto de SHAs da release.
- [ ] Nenhuma linha da matriz de motores, modos, segurança, recuperação, pagamentos ou exportação sem prova.
- [ ] Nenhuma regressão conhecida em cursos, exportação individual, publicação existente, jornadas escolares ou cancelamento de assinatura.
- [ ] Manifesto da release, migrações, configuração, artefatos WASM, pacote local do "Baixar fonte" e código em execução conferidos em staging e produção.
- [ ] Transição comercial de publicações legadas aprovada e comunicada, capacidade medida e suporte preparado.

**Estado deste documento:** revisão do produto em 03/12/2026. MP-01 a MP-08 e MP-29 conservam seus aceites técnicos locais (nove de 64). Os cinco aceites anteriores de MP-09 a MP-13 permanecem documentados, mas sua adequação e integração ao modelo Família foram reabertas; não representam qualificação do produto novo. MP-30 a MP-38 mantêm suas entregas locais e continuam abertas para dependências e integração. A [última revisão local da MP-38](../../qa/multiplayer/MP-38-integracao-20261203.md), em `25e049cca`, aprovou os cinco motores JavaScript nos três modos e nove casos de navegador; essas provas antecedem a integração remota nova. A prioridade autorizada continua sendo finalizar MP-30 a MP-38, com seus pré-requisitos reais e os critérios da [adequação normativa](2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md). O componente local da MP-39 foi incorporado após a [revisão de 04/12](../../qa/multiplayer/MP-39-revisao-integracao-20261204.md), com a tarefa integral ainda aberta. A outra sessão pode seguir com a [MP-40 local](../../qa/multiplayer/MP-40-delegacao-20261204.md), com a mesma obrigação de sincronização. O estado de cada tarefa está na [matriz de cobertura](2026-11-29-multiplayer-completo/09-matriz-de-cobertura.md). Não houve mudança comercial, banco compartilhado ou deploy por esta revisão.


Atualização de 05/12: a finalização de MP-30 a MP-38 avançou na dependência real do SDK Python. Donos protegidos de Frame/Worker, controlador Turtle nativo e instalação privada no interpretador foram incorporados após qualificações específicas, com [dois achados de composição corrigidos](../../qa/multiplayer/MP-30-turtle-instalacao-interpretador-20261205.md). A transferência pelo bootstrap real e o Multiplayer em Pyodide ainda faltavam nesse recibo; o componente Turtle foi posteriormente qualificado, com os limites registrados no encerramento abaixo. A otimização das leituras dos cem recomeços passou isoladamente, mas a rodada canônica `47520275693` voltou a registrar watchdog/timeout no WebKit; não há aceite global novo. As tarefas integrais continuam abertas e a matriz preserva suas caixas sem marcação antecipada.


### Continuação da integração Python em 05/12/2026

Composição protegida do Frame Turtle incorporada em `797c3bd3e`: apresentação transitória validada, ponte externa conservada e duas portas internas para um Worker. Tipos completos, regressões nativas e preservação individual em Pyodide conferidos em fontes congeladas. A revisão corrigiu a perda do modelo na troca de tela e a pintura extra no Turtle individual. [Recibo e limites](../../qa/multiplayer/MP-30-turtle-sessao-frame-20261205.md). O chamador real do Frame foi posteriormente conectado no recibo de encerramento abaixo. A entrada do editor por revisão salva e o aceite integral permanecem pendentes. Nenhuma MP de 30 a 38 foi encerrada por esse componente.


Supervisor e módulo Worker Python incorporados em `02e650164a`, com duas capacidades recebidas após boot e uma vez concedida pelo supervisor antes dos callbacks ociosos. A qualificação preservou console, missões e execução individual no Pyodide. [Recibo](../../qa/multiplayer/MP-30-turtle-worker-ciclo-20261205.md). A inicialização real do Frame foi posteriormente ligada no recibo de encerramento abaixo; a entrada real do editor continua pendente. Todas as MP-30 a MP-38 seguem abertas até seus aceites integrais.


### Encerramento e repasse em 05/12/2026

A pedido da dona, a implementação parou depois de fechar e incorporar o componente em andamento, `51777f1abf`: bootstrap privado do anfitrião ao Frame/Worker e uma execução Turtle Multiplayer em Pyodide real. Quatro formas reais do autor, recusa de controles alheios, teclado, posição Python confirmada pelo kernel e descarte físico passaram no Chromium com a distribuição oficial. [Provas e limites](../../qa/multiplayer/MP-30-turtle-bootstrap-pyodide-20261205.md). Isso não conclui a entrada do editor nem os aceites globais das MP-30 à MP-38.

O [repasse para a próxima frente](../../qa/multiplayer/REPASSE-MP30-MP38-20261205.md) registra checkout, commits, situação por MP, dependências, CI, experimento WebKit retirado da árvore e remoto lido até `c44dbec42c`, ainda não conciliado. Não houve merge em staging/main, banco compartilhado, catálogo ativado ou deploy. Nenhuma caixa global foi marcada por este encerramento.

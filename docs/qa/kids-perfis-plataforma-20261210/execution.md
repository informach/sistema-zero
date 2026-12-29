# Qualificação integrada Kids por perfis

Lotes1–8 implementados e revisados; lote9 em execução. Não houve deploy.
Base integrada: a5b97daff8 (inclui staginga395dd944b e Kidsa7e25cefaf).

## Contrato de execução

A descoberta automática da raiz não detecta os workspaces; prevalecem CLAUDE.md, ci.yml e os manifests de cada pacote. Bun1.3.11, instalação congelada, Biome, tipos por workspace, suítes completas e builds em GitHub Actions. O CI completo será disparado na própria branch feature; deploy-staging exige refs/heads/staging e não ocorre nessa execução.

Browser: smoke Next standalone de login/player já existente (`bun run e2e:smoke`), cenas (`bun run e2e:scenes`) e novo ensaio `node packages/community-kids/tests/kids-platform-browser.mjs`, no harness existente `runKidsComponentBrowser`. A matriz visual utiliza componentes/modelos/CSS/fontes reais com transporte controlado; não é prova de autenticação da aplicação publicada. Não confundir com testes HTTP reais e PostgreSQL de Auth/Members/Hub. Fontes Baloo2 e Nunito são obrigatórias; falha de fonte reprova.

## Matriz

| Fluxo | Cobertura | Verificação |
| --- | --- | --- |
| Início nas sete faixas | needs-e2e, ensaio criado | começo, retomada, conclusão, falha ×375/768/1280, sem overflow |
| Trilhas | needs-e2e, ensaio criado | mapa/lista, todas etapas publicadas, nenhuma trava inventada,21 combinações |
| Menu | needs-e2e, ensaio criado | desktop/mobile, Faísca direta, Explorador Mural, gaveta/Escape, teclado, voltar |
| Apoios | needs-e2e, ensaio criado | gravação, erro conserva escolha, reducedMotion/largeControls, limpeza |
| Ouvir | visual/manual-dependent | controle real quando voz do Chromium disponível; saída audível requer aparelho com voz |
| Mural/Clube | HTTP e PostgreSQL existentes | filtro antes LIMIT/pinned, sete faixas, aniversário, reserva/replay, anexos diretos |
| Portfólio | HTTP, SQL e UI existentes | histórico público aprovado, paginação microsegundos, opt-in e pares atuais |
| Ranking | HTTP, SQL e UI existentes | sete faixas×true/false/null,18anos, snapshot/cursor, segunda-feira, prazo original |
| Admissão/continuidade | Auth HTTP/SQL e Família UI existentes |18–24,25 recusa novo/continua existente, fuso civil e29/02 |
| Login e player público | existing-e2e | smoke standalone canônico e regressões das cenas |

## Evidência preliminar

L8: tiposCore/Auth/Members/Kids exit0; SQLranking10/119; Auth8/32; regressõesdireitos/preferências52/227; UI25/101; Core/gateway/budget19/105; review0083/3 resolvidos. Medida SQL201sujeitos242ms na execução independente, fonteAuthcontrolada, não p95 de rede. Full review do plano em andamento. Resultados remotos e capturas serão acrescentados após execução.


## Full review e primeira rodada remota

Review009 concluído:2/2 resolvidos,0pendentes. Corrigiu TTL de fatos sociais até a meia-noiteSP (incluindo lease já emitido, callback de perfil público e corrida entre leituras síncronas) e preservou atalho móvel do Arquipélago sob a liberação existente. Core comparte cálculo civil; nenhuma nova concessão de jogo. Testes dirigidos e rechecagem independente verdes.

CI48616388522 em234e311a7e encontrou expectativas antigas no script de trilhas (KidsRealizador) e Auth público (agora exigeviewer), além de duas falhas de tipos em commits publicados dos editores: opção exact não suportada por TestingLibrary e creatorBand colocado nas opções de storage do Escola. Corrigidos na origem: teste confirma públicos KidsR/adultR e recusaadultF; requisição pública autenticada ainda recusa pending; nome acessível conserva correspondência exata; creatorBand fica no contexto de apresentação, sem mudar storage. Família também mantém casos18permitido/25recusado/29fevereiro.

Provas dirigidas: socialcalendar4GREEN após3RED iniciais, Coretime+social/regressões/script37/115; navMobile11/34 apósRED; aulaEscola9/66; StudioTopbar1/3; Authpending1/7; tiposMembers0 apósprimeiras correções. Próxima rodada remota reexecuta o gate completo. Nenhum deploy.


## Matriz remota, segunda rodada

CI48619113706 emd905a471d8 executou todas84combinações visuais do Início e21trilhas, gerando105capturas com fonte real. Não houve overflow; menus, alvos móveis e lista/mapa passaram antes da falha posterior de navegação. Artefato16440495635 foi baixado e capturas das sete faixas foram inspecionadas, inclusive amostras375/768/1280. O ensaio como um todo NÃO passou: a navegação nativa do Next fora do Nextserver descartava o parâmetro da persona da fixture. Corrigido apenas o harness: conserva a persona visual por sessionStorage, e verifica pathname real sem exigir query. Isso não implementa autorização por navegador.

A barreira de manutenção passou526testes/2556expectativas. Lint global detectou somente a formatação do CSS de apoios, corrigida com o formatter canônico. Nova execução completa será exigida; não rebaixar gate nem alegar sucesso das etapas ainda não executadas.

Conferência funcional autenticada de staging depende de sessão/perfil de teste, solicitados ao usuário; os dois navegadores conectados estavam sem sessão. Enquanto isso seguem as qualificações locais/remotas. Nenhuma implantação desta entrega até aqui.


A terceira rodada48620632130 completou também a navegação e Escape/teclado da fixture. O ensaio posterior de preferências usava Playwright.check(), que exige marcação imediata, enquanto o contrato do produto só confirma a escolha após resposta do servidor. Corrigido o gesto do ensaio para click()+confirmação da resposta+assert do estado final, preservando teste de erro/rollback; nenhum comportamento produtivo foi alterado para fazer teste passar. A última troca de persona também aguarda montagem e apoios antes da conferência. Nova rodada completa exige o ensaio inteiro verde.


## Resultado dirigido após a quarta rodada

Matriz visual completa passou emfd4f561e5f:84casos do Início,21trilhas, teclado/gaveta/navegação, guarda e falha de preferências, troca de persona e acionamento do Ouvir. `matrix.json` confirma7faixas×4estados×3larguras, todosPASS; speechOffered=true. Capturas foram baixadas para inspeção, incluindo apoiosRealizador e falhaExplorador. O gesto Ouvir foi acionado; saída audível em aparelho não foi qualificada. Campo msToUIAndFonts do artefato inclui asserts e captura do cenário, portanto não representa latência de usuário nem p95. Fontes reais têm recibos SHA no mesmo artefato.

CI48621720634: quatro grupos globais de tipos passaram, build/smokeNext passou, lint/manutenção passaram. SQLMembers1838pass/0fail (107skips opt-in de outros contratos; os10casos do ranking executaram),14791expectativas; população201 registrou operação118ms no runner, comAuthcontrolado eSQLreal, sem inferência de capacidade de produção. O grupo de banco parou depois no typecheck do harnessPensa, por faltar aiUsageConsume na fronteira controlada; a fixture agora recusa explicitamente assistência de quadro não abrangida por esse cenário, sem conceder crédito fictício. Typecheck:e2ePensa passou localmente após o ajuste.

A suíte Kids1796/8 encontrou sete expectativas obsoletas da integração de editores e uma regressão produtiva de seleção preview/study do Início. Review010 registrou e revalidou a correção: leitura da coleção e discriminante primeiro; preview retorna antes do fanout e deplatform/live, estudo mantém leituras paralelas tolerantes a falhas, e modo desconhecido não vira estudo. Não há dupla consulta da coleção. Falha da coleção oferece apresentação neutra com retry. Provas RED→GREEN no leitor e SSR:23/80. Fixtures Arquipélago/Pensa8/21 aprovadas; tiposKids passaram após o ajuste. Agora são17achados resolvidos em10rodadas, sem pendências de review.

Ainda aguardando CI completo da última árvore; nenhum deploy. Publicação padrão é Members→Auth→demais. Prova entre versões mostrou que Hub antigo rejeita o campo personalBand novo, com indisponibilidade segura nas consultas protegidas. Recomenda-se preparar Members→Hub saudável/migration/retirada das réplicas antigas→Auth→apps na primeira publicação. Não alegar exposição de Mural/Clube nem proteção de espaços públicos legados não inventariados com base somente nesse ensaio.

## Quinta rodada e referência autenticada

CI48627652523 em7cf12a3c3f executou Kids:1806pass/1fail,10131expectativas. Única falha: timeout no teste de dispensa do aviso25. A espera entregava o elemento DOM inteiro ao matcher antes do ACK; o custo de formatar a árvore travava a espera, armadilha documentada emCLAUDE.md. Reprodução isolada passou com custo1953ms nesse caso. Ajuste somente no teste: resposta controlada, assert do corpo e do viewer, aviso presente antes do ACK e comparação booleana da ausência após confirmação. Não aumentou timeout nem alterou o componente. Prova dirigida6pass/34asserts, caso16ms; rechecagem independente6/34,15ms. TiposKids exit0 após ajuste. Nova árvore exige nova execução completa; resultados parciais não fecham o lote9.

A hipótese anterior de falta de sessão foi corrigida: havia sessão de equipe no Família e perfil já autorizado no dispositivo Kids. Nenhuma credencial adicional foi necessária. Referência real de staging registrada embaseline.json:7rotas, HTTP200, versões Kids/Auth/Members/Hub e363186c2e6b09956a72875aef67c56b7f70d41b. Leituras sem editar trabalhos, publicar ou mudar controles. Sem nomes, IDs de usuários ou conteúdo no registro. Navegador1441×936, cache preservado, sem throttling configurado; amostra única por rota, diagnóstico de navegação e não p95. A referência pertence ao código anterior, não qualifica a candidata. A conferência publicada da candidata permanece pendente.

## Sexta rodada: Hub, Pensa e orçamento do Estúdio

CI48631249084 emed793689ff: suíte Kids passou e a execução avançou até Hub. Review011 registrou três defeitos novos e revalidou as correções: pré-moderação do Kids aplicada indevidamente à Mostra adulta; CHECK novo que varria tabela existente; histórico institucional que derrubava a lista mista do sino com503. Publicação adulta conserva o comportamento anterior; lista exclui instituição antes de consultar sua autoridade, sem abrir conteúdo contido. Total de reviews:20achados resolvidos em11rodadas.

Migration0042 ainda não publicada foi regenerada pelo Drizzle desde o journal/snapshot0041 preservado: CREATE TYPE hub.kids_publication_band, coluna nova nullable e dois índices. O enum mantém a restrição dos sete valores sem converter dados antigos ou validar um CHECK sobre a tabela inteira. Não houve edição manual do SQL gerado. Índices normais ainda são construídos na transação; não se alega ausência completa de bloqueios. SQL real Hub3pass/303asserts, incluindo recusa de valor inválido e históricoNULL, rechecado independentemente.

Fixtures antigas do Hub agora declaram fonte etária conhecida e sessão de perfil quando esse é o cenário. Padrão continua idade desconhecida. Cenários de leitura de jogo aprovado passam pela aprovação HTTP real, preservando a resposta originalpending. Não há aumento de timeout, bypass de pré-moderação ou faixa escolhida por header. Eventos Kids permanecem duráveis para workers após aprovação; testes conferem a fila, e os contratos SQL/worker qualificam a entrega. Falha da fonte sintética replica o erro de indisponibilidade do gateway real. Prova dirigida156pass/0fail/2639asserts em19arquivos; rechecagem independente87pass/417asserts em6arquivos centrais. TiposHub passaram após o ajuste de produto.

SQLMembers voltou a passar no CI; o passo seguinte Pensa nativo parou porque a antiga fixture dependia do catálogo inteiro por papel de equipe, removido pela integração de estudo. O cenário E2E agora declara um repertório de curso anterior no ledgerSQL descartável, usando o repositório real de concessões. Nenhum papel, cota ou regra produtiva foi ampliado. Probe HTTP/SQL dirigido: primeira interrupção conserva revisão; retomada chega a draftready, operaçãowaiting,6chamadas do provedor e3missões, ainda sem revisão aceita. A primeira espera do probe pressupunha todos os passos numa chamada e expirou; após dirigir as chamadas queued como a UI, chegou à proposta. Esse probe não substitui o E2E de navegador remoto, ainda pendente.

A suíte do Estúdio encontrou orçamento inicial445640bytes contra teto380000. O limite permanece. Diagnóstico de módulos será gerado remotamente pelo teste canônico com STUDIO_BUNDLE_BENCH_OUTPUT; o workflow temporário kids-platform-bundle-diagnostic só executa na branch desta tarefa, não publica serviços. O perfil medido orientará a correção antes da próxima qualificação completa. Lote9 continua aberto; nenhum deploy desta entrega.

## Perfil do bundle e inventário anterior à publicação

Perfil remoto48638266417 emc31ccac6be confirmou445640crus/137335gzip, com22módulosZod e schemas de identidade/faixa na entrada porinitialQuery. Uma única alteração retirou a validação de transporte desse parâmetro de demonstração e reutilizou as chaves próprias do catálogo já carregado. Equivalência1018entradas/0divergências. Perfil posterior48639330008 ema95587cc73 passou:372498crus/117247gzip, redução73142/20088bytes; todos os limites dos modos e da rota do editor passaram. Sem aumentar tetos, mudar chunks para ocultar custo ou fazer build local. Detalhes e limites emstudio-bundle.md. Workflow temporário retirado após os dois perfis; o teste original continua no gate obrigatório.

Inventário readonly do Admin de staging, na sessão de equipe já ativa, retornou os dois espaços globais Kids: Mural dos Criadores e Clube dos Criadores. Ambosactive,community_gated e com pré-moderação;total2, página completa. O contrato do AdminHub exclui murais institucionais, portanto esse resultado não é inventário de instituições. Recibo sanitizado emstaging-space-inventory.json. Hub continua no deployment2bbbf81a-19c0-41f4-a621-4122da795915, SHAe363186c2e6b09956a72875aef67c56b7f70d41b, SUCCESS, confirmado pelo Railway. Nenhuma configuração foi alterada.

Essa conferência completa a prova entre versões das consultas protegidas já registrada: para os dois espaços globais realmente configurados, o Hub antigo recusa o campo de faixa do Members novo até a atualização. A janela é de indisponibilidade segura. Não é necessário alterar a sequência do wrapper canônico de publicação ou criar flag de admissão; preservar o gate de versões e retirada das réplicas antigas. Nenhum deploy desta entrega até aqui.

## Adequação dos ensaios de descoberta dos editores

CI6 terminou com três grupos reprovados e o agregador, além de duas rotinas de navegador canceladas pelo limite do job. Os quatro grupos de tipos passaram. Kids1807pass/0fail/10137asserts. Não considerar os jobs cancelados aprovados: seus logs mostram cenários Pinta esperando o seletor antigo de nível, e a vaga Molda aguardava uma forma que agora fica na descoberta progressiva.

Diagnóstico isolado48641106098: o primeiro comando Pinta não selecionou teste por usar âncora^no grep do título completo; corrigido no workflow diagnóstico, sem alterar o teste. O caso Molda executou e produziu trace: timeout esperandoCone, enquanto a tela mostravaMaisformas. Alteração somente no teste: abrirMaisformas antes deCone, conservando modelo,GLB,entrega,objetivos e reabertura.

Os E2E de mapas Pinta usam agora o fluxo normalMaisopçõesdomapa +Maisferramentas, com confirmação aria-expanded e repetição idempotente; o nível inicial confere o botão ainda recolhido. Não escolhem faixa ou direito e não mudam o prazo. Asserts de teclado,pixels,documentos,desfazer/refazer,gravação e reabertura permanecem. A revisão estática independente aprovou o helper e identificou também os dois seletores antigos da integração Pinta/Estúdio, atualizados junto do minimapa. FontePinta: teste dirigido do mapa1/5asserts; Molda: oito apresentações/permissões8/41aprovadas. Browser remoto posterior permanece obrigatório.

CI7 emc358b94a6b está em execução e já avançou além do Hub, encontrando novas expectativas de contratos antigos nos testes Members/member-shell. A candidata não está liberada para implantação; lote9 permanece aberto. Workflow diagnóstico temporário de navegador roda só na branch e será retirado depois da qualificação dos cenários.


## Lote9 — CI7: contratos de prévia, quadros Pensa e navegação dos editores

CI completo48641103372@c358b94a6b avançou além do Hub e identificou testes Members anteriores à separação entre estudo próprio e prévia editorial. Os cenários de prévia/autoria agora declaram a origem HMAC `admin-bff`; o papel da conta sozinho continua sem conceder prévia. O batimento de estudo do perfil conta mesmo com papel de equipe, e o suporte continua neutro. Perfis públicos usam sessão atual; a lista antiga de jogos Kids fica vazia porque o portfólio histórico usa seu contrato próprio paginado. A posição pública exige a fonte atual do ranking, ausente na fixture legada. Nenhum desses ajustes restaura bypass por papel, idade em cabeçalho ou perfil público anônimo.

O teste de licença do Pensa adulto passou a exercer POST com documento de criação válido, antes da persistência. GET continua permitindo ler planos anteriores sem IA; seu500 na fixture vinha do banco explicitamente não configurado. A fixture Molda distingue a nova leitura de preferência dos pedidos de entrega, conservando a prova de que um rascunho local evita buscar a entrega.

Review013 encontrou uma omissão real: os quadros manuais Pensa não apareciam no inventário da junção. Prova SQL nova RED: kept.pensa esperado1, recebido undefined. Correção declara pensa_boards como retido na origem, agregado em pensa, preservando sujeito/geração e as versões pela FK. Não acrescenta versões sem coluna de pessoa à cobertura genérica. Snapshot completo do quadro e suas duas versões é idêntico antes/depois de aplicar e reverter. Regressões dirigidas, incluindo a suíte SQL real de junção:312pass/0fail/1302asserts em18arquivos; fixture de Molda no processoDOM isolado:1pass/0fail.

Diagnóstico remoto48643486747@3b3d7324ee: Molda art-slot passou; Pinta scenes53pass/7fail. Os quatro erros de colar entre mapas ocorrem após abrir um novo editor, cujo painel de ferramentas volta recolhido; o teste agora expande também o destino. Os três erros touch restantes mostraram painel de detalhes ocupando o papel ou sendo acionado por coordenadas antigas. Os testes agora recolhem o painel móvel por seu summary antes de desenhar e o reabrem para campos/configuração. O estado nativo open é apenas lido para decidir o clique normal; não há alteração viaDOM, zoom forçado, idade/grant inventado, extensão de timeout ou remoção de assert de conteúdo/histórico/pixels. A nova execução remota ainda precisa confirmar esses ajustes. O diagnóstico temporário deve ser removido após qualificação.


## Lote9 — diagnóstico dos editores aprovado e full review atualizado

Execução remota48646314132, fonte019b8dbdc066fac40d5af8a77b5227035bd1df1c: Pinta scenes60pass/0fail/0skip/0flaky (149422,789ms da suíte; não latência de usuário), em desktop e touch. Molda art-slot1pass/0fail (45,2s da suíte). Artefatos locais de leitura em .cache/kids-pinta-scenes-after e .cache/kids-molda-art-after; logs remotos conservam comandos e resultados. A repetição da árvore209 com integração de staging está em48646520896. O workflow temporário de diagnóstico foi retirado; os mesmos fluxos canônicos continuam na suíte permanente, sem teto/timeout alterado.

Full review independente atualizado para209ae9a113, com exploração obrigatória e deduplicação: nenhum novo defeito comprovado,22/22achados resolvidos em13rodadas. Fresh78testes/825asserts (Kids40/170,Core10/58,Auth13/30,Members8/19,Hub7/548); YAML/contagens/readback/diffcheck aprovados. A atualização está em reviews-009/_meta.md. Parecer de código não substitui CI completo nem conferência da candidata publicada. A documentação técnica foi alinhada ao enum nullable real da migration0042.

Staging3adf1b9eb6 foi integrado sem conflito na209ae9a113, preservando os reparos de autoridade/exclusão Auth, consentimentos Família e diagnóstico de baseline da outra frente. A candidata posterior contém apenas fechamento documental e retirada do diagnóstico temporário. O CI completo deve qualificar essa árvore exata antes de merge/deploy. Staging em10/12/2026 21:03UTC ainda servia e363186c2e6b09956a72875aef67c56b7f70d41b nos quatro serviços conferidos (Kids/Auth/Members/Hub); a referência autenticada anterior permanece aplicável. Não houve publicação desta entrega.


## Lote 9 — contrato de CSS compartilhado (review 014)

O CI completo48647866561 sobre8820d78a4f confirmou as suítes Members4292pass/0fail/32025asserts, Hub364/0/3708, Kids1807/0/10135 e member-shell3793/0/59232. O lote ci-pacotes terminou com duas falhas apenas no pacote UI:146pass/2fail/1651asserts. As receitas `.sz-tool-supports`, integradas da frente de editores, acrescentaram um bloco `@layer components` antes das constantes. O contrato existente exige uma declaração após tokens/temas. Duas declarações da mesma camada são CSS válido; não há regressão visual demonstrada.

Correção: mover o corpo inteiro das receitas dos apoios para o início da camada existente. Nenhum seletor, declaração, token ou teste foi alterado. SHA256 do corpo movido:7495af6a2e3f2cb2283507275abe84eee8e8ebae423abde4a38ca9cd902b52fb. Equivalência textual independente e focused UI29pass/0fail/593asserts. Review014:1baixo resolvido; acumulado23achados em14rodadas, sem pendências de código identificadas. Biome/diffcheck aprovados. Uma tentativa local do arquivo inteiro também atingiu o timeout de5s do scanner Windows sobre fontes Studio; esse scanner passou no CI remoto. Não se ampliou seu limite nem se qualificou esse timeout como falha de produto. A suíte completa da árvore corrigida continua obrigatória.

Referência adicional `baseline-v2.json`:14navegações autenticadas com contexto isolado, primeira passagem iniciando sem cache e segunda aquecida; viewport1441×936, sem throttling configurado. Todas retornaram200 no caminho esperado, sem pageerror/requestfailed. O contexto foi encerrado e os quatro serviços seguiram na mesma versãoe363 antes/depois. `mainAndFontsMs` mede main visível e fontes prontas, não a prontidão de toda ação posterior. LCP/CLS são amostras diagnósticas únicas; a primeira passagem pode reutilizar recursos de rotas anteriores e nenhuma destas medidas é p95. A candidata publicada ainda precisa da medição correspondente.


## Lote 9 — integração Auth real e capacidade Firefox (review 015)

CI11 confirmou todos os grupos de tipos e o lote completo de serviços, incluindo UI148/0. A etapa final de banco Auth encontrou oito expectativas incompatíveis com os contratos publicados. O stub Auth do P102 não montava a rota S2S real de faixas. Agora monta ReadProfileAgeBandsService com DrizzleProfileRepository e guarda/token/consumidor originais; o teste confirma band construtor após remover A, antes de publicar pelo Study atual de B. O UUID histórico do criador permanece no perfil válido; não foi demonstrado defeito na fonte factual e nenhuma fonte/autoridade de produto foi alterada. As expectativas de saldo ilimitado por papel foram retiradas do estudo próprio; a prévia editorial declara admin-bff. Prova SQL/HTTP real dirigida:18pass/0fail/215asserts em6arquivos. A data sintética de nove anos usa o dia civil de São Paulo e trata29/02; não fixa idade por cabeçalho ou grant.

Firefox atingiu o budget20min nos CI10 e CI11, com76dos77casos concluídos na última rodada e sem teste individual reprovado. O mesmo conjunto foi dividido em duas partes39+38, interseção0/faltantes0/extras0, hash dos IDs d269ce7e972427960b8e4349df79c41dde6e6e0f3dcea9966d714900e01ee3a3. O deadline20min de cada execução, workers, retries, filtros e testes permanecem. Um agregador always conserva o check obrigatório studio-e2e-firefox e aceita somente success da matriz. Deploy espera a matriz e o agregador. Testes do contrato executam o shell com success/failure/cancelled/skipped/vazio; somente success aprova. Bateria de contratosCI:51pass/0fail/691asserts. Review015 aprovou implementação/listagem/gates; fechamento aguarda prova remota dos dois shards e do agregador.

O mesmo CI11 mostrou um erro secundário no harness de reinícios Multiplayer: ao falhar um fechamento/reabertura, finally fecha de novo a partida já descartada e a inspeção DETACHED mascara a exceção original. O runtime recusa corretamente leitura após dispose; não se deve relaxar essa proteção nem remover asserts de recursos. Uma regressão isolada força falha na quinta janela (primeira da nova partida) e exige preservar a exceção original. Diagnóstico temporário remoto utiliza kernel certificado do CI11, validado contra a fonte; execução do caso novo e do stress original ocorre em processos separados. Nenhuma suíte/perfil pesado foi executado localmente. A causa original do stress ainda precisa emergir antes de alegar correção completa.


## Lote 9 — erro de limpeza preservado e sete fluxos pedagógicos (review 016)

Diagnóstico48660191780 não executou casos: o bunfig do Studio escopa a descoberta a src, e os caminhos de testes fora dessa raiz precisavam do prefixo./. Esse resultado não constitui RED semântico. A execução48660793570@e133a1ba0b com caminhos explícitos reproduziu a regressão: ao falhar a quinta janela, esperava a exceção de reabertura e recebeu DETACHED da segunda limpeza. O stress original isolado passou1/0/304asserts; a causa primária da falha anterior da suíte completa não é recuperável daquele log e não foi atribuída ao runtime.

Correção exclusivamente no harness: Match.close memoiza uma promessa e chama closeOnce uma única vez. Corpo original do fechamento preservado (hash independente9365366b9fa307e5e297307bba184e9a756c23eab9c17fba2bcea2f216535553), com todos os asserts de listeners, sprites, kernel e proteção após dispose. A repetição devolve o mesmo resultado/erro em vez de reinspecionar pontes descartadas. A regressão ficou em arquivo próprio e é executada em processo separado do stress para conservar a medida de memória.

Execução48661625292@b8782bd47a: regressão1pass/2asserts, stress100reinícios+10encerramentos1pass/304asserts/16,15s/RSS−4,4MiB. Review016 medium resolvido, sem mudar código do runtime nem alegar que a causa primária anterior foi identificada. A bateria completa deve repetir o cenário no conjunto de testes.

CI11 confirmou todo o job community-kids-e2e e Chromium1/3. Chromium2 teve somente um erro de seletor Inventor: /Novo projeto/ correspondia ao botão e ao cartão. O teste passou a usar o nome exato publicado '+ Novo projeto', já coberto pelos contratos de ProjectList. No mesmo diagnóstico48661625292, os sete casos de criar/editar/retomar passaram no Chromium (1,2min), sem alterar UI, assertions ou budgets. O workflow temporário de diagnóstico foi retirado antes da nova candidata completa.

Acumulado das revisões:25achados/16rodadas,24resolvidos;015 aguarda somente sucesso remoto dos dois shardsFirefox e do agregador obrigatório. Os contratos locais do workflow continuam51/0/691asserts e a seleção é77=39+38 sem perda/duplicação. Nenhum deploy desta entrega foi feito. O relatório de verificação permanece em qualificação até CI, staging autenticado e comparação publicada.


## Lote 9 — capacidade Firefox qualificada e revisões encerradas

CI12 48662584457, candidata033ebb2127292786ad1d848d1283e34dadf7eac2: shard1Firefox39aprovados em8,8min (job10m24s); shard2Firefox37aprovados e1skip de toque já existente em8,2min (job9m52s). A seleção mantém77casos, sem exclusões novas. O skip do contexto touch foi comparado com o CI11 e o teste original; Playwright não oferece essa modalidade no Firefox. O último teste WebDriver/setas passou em8,6s. Agregador obrigatórioSUCCESS em4s com FIREFOX_RESULT=success; WebGL5aprovados. O limite20minutos por shard foi preservado. Para precisão, o cancelamento anterior teve75aprovados+1skip e a última prova interrompida, não76aprovações.

Review015 foi encerrado após conferência independente dos jobs/logs, gates e listagens. Fullreview009 consolidado com as revisões dos deltas:25achados resolvidos em16rodadas, zero pendentes de revisão de código. Isso ainda não declara o CI global concluído nem a candidata publicada. Banco, pacotes, Studio e Chromium continuam sob a execução completa dessa árvore.

## Lote 9 — candidata completa aprovada e integrada à staging

CI12 [48662584457](https://github.com/informach/sistema-zero/actions/runs/48662584457), fonte exata `033ebb2127292786ad1d848d1283e34dadf7eac2`, terminou SUCCESS: 31 checks aprovados. O job deploy-staging foi corretamente pulado na branch de trabalho. Inclui quatro grupos de tipos, banco real, serviços, Studio, suites Chromium/Firefox/WebKit, sandbox, multiplayer, imagem Members e fluxos Kids. No conjunto Studio, o stress original de 100 reinícios/10 encerramentos passou com 304 asserts; a regressão de limpeza também passou com 2 asserts.

PR342 integrada em 10/12/2026 23:10:47 UTC, merge `a61e0cc88e202713382f2b419b3cd511c374cf3a`. `git diff --quiet 033ebb2127292786ad1d848d1283e34dadf7eac2 a61e0cc88e202713382f2b419b3cd511c374cf3a` terminou exit0: árvore completa idêntica à candidata qualificada. O [CI/deploy canônico de staging48669828649](https://github.com/informach/sistema-zero/actions/runs/48669828649) retesta essa árvore e publicará somente depois de todos os gates. Publicação e conferência funcional ainda pendentes neste registro; nenhum gate foi pulado.

Enquanto a candidata era qualificada, a frente anterior concluiu a publicação de `3adf1b9eb6edae1fc435754bf6518530100a6c7c`, já integrada à candidata. A referência válida para a comparação final passou a ser baseline-v3.json: 14 navegações autenticadas, sete rotas, todas HTTP200/caminho correto, sem erro de página/rede, sob as mesmas condições da coleta anterior. Kids/Auth/Members/Hub estavam SUCCESS nessa versão antes/depois, e as réplicas e363 anteriores REMOVED. baseline e baseline-v2 permanecem como histórico e não serão usados para atribuir ganhos à candidata.

Registros adicionais antes da publicação: commercial-baseline.json conserva hash SHA256 dos IDs/slug/público/accessConfig dos mesmos dois espaços globais Kids, com ordenação recursiva e protocolo explícito. Não registra IDs de usuários nem conteúdo. progress-baseline.json registra somente os três números visíveis do perfil autorizado (145 XP, 75 moedas, zero trilhas completas), sem alterar trabalhos ou controles parentais. Ambos terão conferência idêntica após a publicação. O inventário comercial exclui instituições e não comprova todos os produtos de cobrança.

## Lote 9 — gates de staging aprovados e retomada operacional

A repetição canônica48669828649@a61e0cc88e aprovou os mesmos31checks, inclusive todos os navegadores, banco e suíte Studio. A tentativa1 de deploy publicou o gateway `ff797617-2277-42ab-baf8-8d780a65f401` no SHA esperado e a réplica3adf anterior ficou REMOVED. Em23:52:17UTC, o wrapper parou antes de disparar Members: members-probe/ssh-command-failed, sinais sanitizados error/host/service/ssh. A mesma sondagem readonly havia sido aprovada na etapa anterior à configuração. A causa primária da falha de transporte/comando não está demonstrada por esses sinais; não se modificou código nem se ampliou a regra de retry genérico para fazê-la passar.

Members/Auth/Hub/Kids permaneceram na versão anterior nas consultas após a falha; a feature ainda não foi declarada publicada. Retomada explícita com `gh run rerun 48669828649 --failed`, exit0, reexecuta somente o job falhado no mesmo SHA e conserva todos os gates bem-sucedidos. Nenhum deployment direto, bypass de preflight ou mudança de timeout foi feito. O banco descartável local desta frente, sz-kids-platform-db-20261210/porta55434, foi desligado após as provas SQL; bancos de outras frentes não foram tocados.

## Lote 9 — publicação concluída, conferência autenticada aguardando entrada

Execução48669828649, tentativa2, SHAa61e0cc88e202713382f2b419b3cd511c374cf3a: completed/SUCCESS,32jobsSUCCESS, nenhuma pendência. A sondagem SSH readonly passou na retomada, sem alteração de código ou relaxamento de validação. A falha da tentativa1 permanece registrada sem atribuição causal além do sinal demonstrado.

deployment-verification.json confere Kids, Auth, Members, Hub, gateway, Família e Admin: todos SUCCESS no SHA esperado, imediatamente anteriores REMOVED. deployment-migration-proof.json registra as mensagens de sucesso dos três migradores oficiais, com timestamps e deployment específico. Essa evidência confirma execução do preDeploy, não equivale a dump do journal remoto. Linhagem e restrições foram qualificadas nos testes SQL reais do CI. Código publicado tem árvore idêntica à candidata033ebb2127; o commit99b7d0f732 posterior contém somente documentos/evidências, publicado na branch docs/kids-perfis-verificacao-20261210 e sem nova onda de runtime.

Na conferência autenticada após o deploy, os dois controles MCP passaram a responder que os perfis de navegador já estavam em uso. A sessão anteriormente utilizada ficou inacessível por esses controles; não se fecharam os navegadores compartilhados nem se copiaram seus cookies. Foi aberta uma janela independente de homologação, com perfil próprio ignorado pelo Git e título inicial “Verificação Kids — entrada da homologação”. A conta indicada pelo usuário permanece somente na conversa; nenhuma senha foi solicitada ou registrada. A entrada nessa janela e abertura do perfil Kids foram pedidas ao usuário pela pergunta assíncrona. Na última leitura, as duas abas permaneciam em /login. Conferência funcional, hash comercial posterior, números do perfil e comparação publicada continuam pendentes; lote9 não concluído.

Retomada operacional da janela: processo Node executa .cache/kids-platform-live-browser.mjs (sessão exec55967). A tentativa inicial com Bun foi encerrada apenas nos processos próprios, ainda sem autenticação; Node abriu o contexto normalmente. O helper usa o Playwright já instalado e o Chrome do sistema, sem servidor HTTP. Lê .cache/kids-platform-browser-request.json com id único/action; devolve .cache/kids-platform-browser-result.json. Ações previstas: status, refreshKids, openAdmin, flow, cohort, performance, commercial, progress e close. Conferir status antes de abrir outra instância. Os roteiros em .cache/kids-platform-*-code.txt preservam os procedimentos de medição; performance usa o mesmo código da baseline-v3. Não registrar dados de login, conteúdo ou identificadores pessoais nos artefatos.

## Lote 9 — conferência autenticada da aplicação publicada

O usuário concluiu a confirmação recente do responsável na janela isolada. A autorização de aparelho e a entrada Kids foram feitas pelos formulários normais, para os dois perfis já existentes, Faísca e Inventor, com duração Somente hoje. Não foram copiados cookies de outros navegadores nem exportadas credenciais. Os controles parentais, datas de nascimento, licenças, preferências, publicações e projetos não foram alterados para homologar; heartbeats normais podem registrar uso. A indisponibilidade anterior dos controles compartilhados ficou superada pela janela própria.

Na fonte publicada a61, os dois perfis apresentaram contexto pessoal ready. Faísca: Início/Aprender/Criar/Meu espaço, três cartões grandes e título de retomada. Inventor: Início/Aprender/Criar/Oficinas/Comunidade/Meu espaço e texto próprio. As 17 entradas encontradas no DOM do Inventor incluem filhos de grupos fechados; são seis destinos principais. Artefatos agora distinguem primaryMenu de navigationEntries.

Foco+Enter abriu Aprender nos dois perfis. Controles maiores e menos movimento estão disponíveis; não foram persistidas novas preferências. As sete páginas Início, Aprender, Criar, Perfil, Ranking, Mural e Clube abriram em celular390×844: 14 navegações HTTP200, caminho correto, zero estouro horizontal e zero erros de página. Nenhuma trilha estava disponível nessas contas; a interação mapa/lista permanece qualificada pela matriz controlada de21casos. Ranking abriu/alternou as abas, mas o serviço retornou RANKING_NOT_IN_PLAN nas duas sessões; isso não é parentalfalse nem prova de placar preenchido. Mural/Clube retornaram200+locked:true; esta conta não demonstra o filtro de feed entre faixas na aplicação publicada. As provas HTTP/SQL de coorte continuam sendo a evidência dessa regra.

Antes/depois da navegação, cada perfil conservou seus números: Faísca10XP/0moedas; Inventor1.108XP/375moedas. A referência anterior145XP/75moedas era outro perfil e não autoriza afirmar preservação entre deployments nessas duas sessões. Os testes SQL qualificam separadamente preservação de acervo/versões. published-faisca-access-progress.json e published-inventor-access-progress.json tornam esse limite explícito.

O mesmo roteiro histórico de desempenho mediu14navegações por perfil, todas200/caminho correto e zeroerroJS. Os dados integrais preservam27/26cancelamentos de rede e o pico isolado de Criar5.436ms; não se declara zerofalha nem se apaga o outlier. Em repetição dirigida com NavTiming, Início frio levou4.140ms/F e4.194ms/I, incluindo DNS2.931/2.927ms e espera pela resposta413/468ms. Essa decomposição pertence às repetições; a coleta original não gravou DNS. CriarF1.160/1.316/1.168ms, inclusive após25s parado; CriarI1.153/968/886ms. O pico anterior não foi reproduzido e sua causa específica não foi demonstrada. Nas duas repetições,20cancelamentos somente na fase de navegação, zero estacionário/5xx. Heap semGCforçado é diagnóstico, não prova de ausência de vazamento. baseline-v3 usa outro perfil e não permite atribuir ganho/perda causal ao código.

Leitura oficial Railway posterior confirmou Kids/Auth/Members/Hub aindaSUCCESS em a61, com anterioresREMOVED; fonte em published-versions-after.json. A staging de código já recebeu alterações independentes de outras frentes; seu CI é acompanhado separadamente e não muda o SHA efetivamente medido.

## Lote 9 — identidade comercial preservada

[Diagnóstico readonly48696168852](https://github.com/informach/sistema-zero/actions/runs/48696168852), fonte a68cab65ed: SUCCESS. A revisão independente aprovou o alvo fixado, hostverification/identidade SSH oficiais, validação de ambiente/serviço/deployment/SHA antes da conexão e transação READ ONLY com statement_timeout5s/limite101. Não houve deploy nem escrita. SELECT somente id/slug/audience/access_config dos espaços globais Kids; IDs/configurações crus ficaram no serviço. Artefato exporta apenas hash/contagem/slugs/metadados. O job manual novo inicialmente não estava registrado na branch padrão do GitHub (404 antes de qualquer execução); reutilizou-se o caminho de diagnóstico já registrado, sem modificar gates do CI.

commercial-after.json conservou exatamente o hashSHA256 recursivo7ebdcba5510d99ad42577ed9abd4dce96edbf5959a2607ff9eec7a3ee582612b de commercial-baseline.json: dois espaços globais, Mural e Clube, mesmosIDs/slug/público/accessConfig. O escopo exclui instituições e não inventaria todo o catálogo de cobrança. Workflow/script temporários retirados depois da coleta.

## Lote 9 — comparação equivalente complementar

A comparação publicada usa o mesmo protocolo de navegador, mas não o mesmo perfil. Para separar esse limite da revisão de frontend, foi preparado diagnóstico remoto com builds Next standalone exatos3adf/a61, fixtures sintéticas idênticas, RS256 de teste, backend Members em memória e respostas opcionais explicitamente validadas pelos schemasCore. Nenhum token/cookie/dado real de staging. CPU/rede semthrottle, mesmo runner, latência controlada20ms por gateway, duas personasF/I, Início/Criar, frio/aquecido e três repetições em ordemA/B alternada. Trialclick confirma ação clicável antes da marca; foco de teclado conferido depois, sem entrar no editor.

Revisão independente corrigiu a checagem do próprio medidor: respostas inesperadas não2xx falham; exceção somente403+códigoRANKING_NOT_IN_PLAN nas duas rotas de ranking previamente declaradas. Smoke leve das fixtures:50leituras sintéticas em25rotas, zeroinvalid; nenhum build/perfil pesado local. Tentativas48697137664/48697500050 canceladas ainda no preparo não qualificam o produto. Execução atual48697737504@3ddbe5f68d ainda em andamento; resultado não antecipado. O relatório mantémIN_PROGRESS até a leitura dos dados e a revisão final.

### Correção da configuração do diagnóstico equivalente

Execução48697737504@3ddbe5f68d compilou ambos os builds Next exatos, mas o primeiro HTML da referência retornou500; o medidor parou corretamente no assert200. O log do servidor não havia sido exportado. A checagem leve com o EnvSchema real identificou um erro na configuração sintética: PARENT_GATE_HMAC_SECRET tinha28caracteres, embora o contrato exija32. Nenhuma configuração real foi modificada. Substituído por valor sintético53caracteres; o mesmo validador passou, demais campos constantes. Essa tentativa não qualifica experiência nem desempenho.

Novo48700099891@20a724beab mantém builds/fontes/fixtures/roteiro e acrescenta logs do servidor no artefato de diagnóstico, inclusive em falha, mais preservação dos builds exatos para não exigir nova compilação durante investigação. A revisão e o preflight são do medidor; não houve alteração de produto, guarda, timeout ou teste de release. Comparação permanece em execução, sem antecipar seu resultado.

### Builds preservados e cenário de retorno equivalente

Execução48700099891@20a724beab compilou as duas versões, preservou os archives antes da medição e abriu a referência sem repetir oHTML500. O trial click parou em10s porque o tutorial inicial legado cobria o alvo; o log mostra a camada sz-overlay interceptando eventos. Esse é comportamento do primeiro uso antigo, não uma regressão atribuída à candidata. A configuração inválida anterior ficou superada; números dessa tentativa continuam excluídos da qualificação.

Para comparar retorno, o cenário sintético agora usa as três flags oficiais do guia já dispensadas, iguais nos dois lados: welcome-seen/start-complete no localStorage e avatar-deferred no sessionStorage, valor1 por perfil sintético. guide.ts foi conferido idêntico em3adf/a61/20a; a precondição não aquece cache nem altera licença, idade ou preferências reais. Cache frio é diferente de primeira visita. Primeiro uso continua qualificado funcionalmente pela matriz84, sem atribuir suas medidas pós-screenshot a latência.

A revisão independente aprovou esse recorte e o workflow manual de reaproveitamento: exige origem20a no mesmo repositório, confere SHA256 dos archives, obtém serve-e2e dos SHAs exatos3adf/a61 e exige igualdade dos lançadores. Comparação48701807746@f01dff8970 reutiliza os mesmos builds e permanece em andamento. Não houve recompilação, mudança de aplicação ou redução dos asserts de ação/teclado/status/fixture.

## Lote 9 — regressão fria confirmada e correção017

A comparação48702961457@1dc1130d53 completou48navegações/8células, três amostras por versão, semJSerror/fixtureinesperada/chamadaexterna. Medianas de Criar frio:372→438ms/F,378→443ms/I, com553.172/566.138bytes adicionais e3requisições. Ganhos de Início e Criar aquecido não encerraram esse custo. Houve63abortos:62navegação e1estacionário apenasbaseline/F/Início/pinta; não se atribuiu automaticamente todos a prefetch. Os dados e o hash integral estão em controlled-ssr-comparison.json/controlled-ssr-summary.json. Perfil48704114248 mostrou chunkJSadicional537.169B e maior tempo de instanciação do runtime, sem atribuir todo o delta a uma função. O primeiro dump de manifesto incluiu uma subrota por erro de seleção;48704719759 preservou o manifesto exato/(app)/criar/page e confirmou o chunk com ZappyOuvirButton e dados de cenas. Nenhuma medida de perfil substitui a amostra sem profiler.

Rodada017 registra1mediumpendente; acumulado26achados/17rodadas,25resolvidos. Correção de uma alavanca: funções genéricas de texto/dicionário/fila foram extraídas literalmente para voice-playback.ts, dependente apenas de audio-url. Novo subpathlearning/voice para o botão e hook; o entry legado reexporta os mesmos bindings e conserva autoria/cenas. Bloco7807bytes SHA256895b025bbf2b40ef6fbd08bcd8b56e9aadf33ab077c9257f38fe3392a98ac730 idêntico antes/depois. Os dois clientes diferem apenas no caminho do import; onClick, hook, áudio, foco e gestoSafari não mudaram.

Regressão de fronteira: alias inicialmente apontado ao módulo pesado produziu REDreal232.056B contra teto16KiB; após a extração, GREEN1.286B. Novos testes conferem orçamento de módulo de navegador e compatibilidade dos bindings antigos. Core37/0/80asserts; foco6/0/26; fala5/0/14:48pass/0fail/120asserts. Biome dos7arquivos e diffcheck passaram. Revisor confirmou literalidade, sufixo autoral e imports, e repetiu Core37/0/80. voice-extraction-proof.json conserva o recorte/limite. Não se declarou regressão resolvida pelo budget Bun: faltam perfil Next posterior e medição pareada.

A correção foi isolada na branchfix/kids-platform-voice-entry-20261211, após integrar a staging4b66a87166 sem descartar as outras frentes. Harness temporário transferido para worktree/branchdiag separados; workflows/scripts diagnósticos não entram no diff final de produto. CI completo e nova comparação ocorrerão remotamente; nenhum build ou perfil pesado local.

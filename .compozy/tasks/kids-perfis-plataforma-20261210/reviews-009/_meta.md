---
provider: manual
pr:
round: 9
created_at: 2026-12-10T18:31:14Z
---

## Summary
- Total: 2
- Resolved: 2
- Unresolved: 0

## Escopo e evidências

Full review do plano L1–8 e da integração de staging no HEAD a5b97daff8, incluindo as correções finais desta rodada no workingtree. Requisitos finais da conversa prevalecem sobre notas históricas de ranking11+ ou espaços por faixa. Explorador obrigatório concluiu Home, navegação, currículo, admissão e acervo; revisor priorizou contratos Core, preferências, autorizações sociais, portfólio, ranking e interação com os contratos publicados dos editores. Rodadas001–008 deduplicadas; nenhum achado antigo foi reaberto.

Verificações independentes frescas: Core65/448; Members19/55 após o último fix civil (e suite anterior29/159); Hub52/792; PostgreSQLHub3/303 com migrations oficiais e portfólio completo; Kids27/97; Família14/39; scripttrilhas12/39; Biome7arquivos; gitdiffcheck. Reproduções antes/depois da corrida de meia-noite preservadas em TEMP e cobertas pelos quatro testes duráveis do implementador. Avisos SQL observados são NOTICE de índices legados já existentes.

Não há bloqueios de código restantes identificados nesta revisão. Esta conclusão não substitui os gates globais de tipos, build, CI e navegador real do lote9, executados pela frente principal. make lint não existe neste ambienteWindows; checagem Biome dirigida foi executada. Nenhuma alteração de fontes de produto pelo revisor.

## Rechecagem dirigida dos ajustes de integração publicados

Delta adicional revisto sem novos achados: Topbar.test remove uma opção não suportada pelo Testing Library sem alterar o nome acessível; EscolaLessonPlayer passa creatorBand Realizador no LessonPlayerContextValue consumido por Pinta/Molda/Studio, preservando os argumentos da nuvem e o namespace adulto da professora. O teste Auth de admissão pendente agora autentica o observador antes de conferir o 404 do alvo pendente. Harness visual acrescenta verificação do atalho móvel liberado e mantém limites explícitos de transporte controlado.

Verificação independente fresca: teste dirigido Topbar1/3; Escola aula-telas9/66; Auth pending1/7; Biome4arquivos; node--check do harness e gitdiffcheck. Não se reabriu a revisão completa nem se criou rodada vazia; execução do harness/navegador e próximos tipos/CI permanecem na frente principal.

## Conferência operacional da futura primeira publicação

Sem deploy nem mudança de configuração. O job deploy-staging exige refs/heads/staging e os gates de CI; a branch feature em qualificação não publica. A IaC declara serviços, sem ordenar sua saúde; os portões de staging-gates são de Escola/Multiplayer, não de admissão Kids. A ordem efetiva está em ci.yml: wrapper Members novo e antigos retirados, depois Auth novo e antigos retirados; Hub/Kids estão na onda restante paralela. O wrapper não confere Hub, e selecionar Members em CSV ainda publica Auth junto. O monitor da onda restante confere SUCCESS/SHA do novo deployment, sem provar a retirada dos antigos.

A mistura não comprova vazamento do Mural/Clube: o contrato real do Hub em a395dd944b usa HubAccessFactsSchema.strictObject sem personalBand, enquanto o Members novo sempre envia o campo, inclusive null na conta adulta. Revisor executou o produtor atual e o parser/gateway reais daquele commit, mudando apenas caminhos de imports em arquivos TEMP: nos dois tipos de ator o parser recusou unrecognized_keys/personalBand e o gateway lançou HUB_ACTOR_IDENTITY_UNAVAILABLE. As consultas protegidas entram em pausa fail-closed; não se deve alegar uma janela de autorização social a partir apenas da ordem dos builds. Isso não prova comportamento de eventuais espaços públicos legados nem estado remoto atual, que não foram consultados nesta conferência.

Recomendação operacional antes da primeira promoção: explicitar a sequência Members novo/antigos retirados → Hub com migration0042 e filtro por faixa, saudável no SHA qualificado e com versões antigas retiradas → Auth com admissão18–24 → apps. Manter o corte prévio do api-gateway institucional quando aplicável. O caminho que solicita Auth sem Hub deve verificar que a versão necessária do Hub já está ativa; uma simples ordem de nomes/CSV ou SUCCESS do novo Hub não comprova essa condição. Cobrir a ordem e a recusa de liberação do Auth quando Hub estiver antigo/pendente na orquestração, sem criar uma flag de produto. A compatibilidade fail-closed reduz risco nesta mistura concreta, mas não substitui essa condição operacional do plano.

Evidência local: scripts/ci/kids-journey-rollout.test.ts e staging-native-autodeploy-guard.test.ts33/134 aprovados; prova cross-version em TEMP/sz-kids-rollout-cross-version.ts. Não foi aberto novo issue, pois não há publicação desta feature autorizada/em curso e a recomendação trata do preparo da integração futura.

## Atualização do full review na árvore209ae9a113

Revisão final de código atualizada sobre209ae9a1130d2afaff533e1ff043ae2e4a8650b9, usando esta rodada como base e deduplicando010–013. As13rodadas somam22achados, todos resolvidos. Nenhum novo defeito comprovado nesta atualização; nenhuma rodada vazia criada. Nenhuma fonte de produto alterada pelo revisor.

Foram reconferidos os contratos das sete apresentações, navegação desktop/móvel e tablet escolar, Início com ausência confirmada/retomada/revisão/retorno/falha, trilhas e mapa/lista sem bloqueios artificiais, preferências privadas por perfil e aviso dispensável aos25. A Faísca usa composição própria; desconhecimento da idade conserva apresentação neutra. A idade pessoal seleciona apresentação e coortes; a faixa curricular continua selecionando currículo e recursos. Admissão18–24 e continuidade25+ não convertem identidade. Ajuda e fundamentos permanecem disponíveis ao Realizador.

Explorador obrigatório revalidou Mural e Clube únicos, mesmas licenças, carimbo histórico imutável e filtro da faixa pessoal atual antes da paginação e dos caminhos diretos. A autorização civil termina na virada correta; reservas, comentários e anexo direto não reabrem outra faixa. Portfólio vitalício continua aprovado/público, paginado e separado do feed/conversa; o legado sem faixa não recebe classificação inventada. Ranking mantém true/false/null dos pais, XP e histórico, coortes privadas, cursor vinculado à identidade/geração/faixa e liga histórica distinta da semana atual. Preferência infantil não substitui autorização.

Deltas produtivos desde d905a471d8 foram relidos prioritariamente: discriminação da prévia antes de abrir leitores pessoais do Início; status adulto preservado no Showcase com pré-moderação Kids;0042gerada com enum novo nullable, sem CHECK de varredura histórica; filtro institucional anterior à autorização da lista mista do sino; remoção exclusiva do schema runtime na entrada do playground Studio; quadros Pensa declarados como retidos, sem mover sujeito/geração/versões. Os testes ajustados mantêm licenças, identidade atual, prévia administrativa explícita e estudo próprio da equipe; não restauram bypass de papel. Integração staging3adf não mudou esses contratos; alterações independentes de autoridade/exclusão de outras frentes não foram atribuídas à entrega sem interferência demonstrada.

Verificação leve fresca nesta árvore: Kids40pass/0fail/170asserts (HomeModel/HomeData/HomeEntry/PlatformNav/PlatformContext/TrackExplorer/PlatformSupports); Core10/0/58; Auth13/0/30. Explorador executou Members kids-social-calendar+kids-peer-access8/0/19 e Hub integration/kids-cohorts7/0/548; os logs foram conferidos pelo revisor. Total78testes/825asserts nesta atualização. As provas SQL, orçamento do Studio e rechecagens específicas010–013 permanecem vinculadas aos seus artefatos anteriores, sem alegar nova execução completa. gitdiffcheck passou.

### Evidência remota e gates separados

A frente principal informou sucesso do diagnóstico48646314132@019b8dbdc0: Pinta60/0 desktop+touch e Molda art-slot1/0. O helper usa somente cliques normais e leitura do estado do painel; não troca idade, direitos ou documentos para fazer o cenário passar. Essa evidência cobre o diagnóstico indicado, não substitui a qualificação da aplicação publicada.

O pipeline completo48646522600@209 está sob acompanhamento da frente principal; esta revisão não o declara verde. Permanecem separados do parecer de código: terminar CI na candidata final, retirar o workflow diagnóstico temporário, conferir aplicação autenticada e dados existentes após o fluxo canônico de staging e comparar desempenho publicado em condições equivalentes. A matriz de sete faixas usa transporte controlado; não equivale a sete sessões publicadas. A reprodução de voz comprova acionamento quando disponível, sem certificar saída audível em aparelhos. Bytes de bundle e uma medida SQL não são p95 de produção. Nenhum deploy ocorreu nesta revisão.

O inventário autenticado informado pela frente principal encontrou exatamente os dois espaços Kids globais Mural/Clube, ambos community_gated/requiresApprovaltrue. Isso qualifica a mistura concreta Membersnovo/Hubantigo como pausa fail-closed pelo contrato strict, sem comprovar janela de autorização antiga para a nova admissão. Não se infere ausência de instituições dessa listagem, que exclui espaços contidos. Não se abriu defeito presumido nem se exigiu alteração do wrapper canônico com base apenas nessa ordem.

## Consolidação dos últimos deltas no SHA033ebb2127

Full review e deltas posteriores consolidados sobre033ebb2127292786ad1d848d1283e34dadf7eac2:16rodadas,25achados resolvidos,0pendentes de revisão. Nenhum novo defeito de produto confirmado após a atualização anterior; os últimos achados tratam dos contratos de qualificação e do harness. Nenhuma fonte alterada pelo revisor.

Rodada014: bloco dos apoios recolocado no início da camada components existente; regras e precedência relativa preservadas, contratoUI29/0/593asserts. Rodada015: os77casos Firefox mantidos em39+38, com nomes/artefatos separados e agregador de nome obrigatório estável, que recusa falha/cancelamento/skip da matriz. Rodada016: close do harness reutiliza uma promessa e conserva integralmente as inspeções/asserts na primeira execução; não relaxa alive nem permite leitura apósdispose. O teste de reabertura forçada mostrou RED real e GREEN posterior; o stress isolado100recomeços/10encerramentos passou. O gatilho primário anteriormente mascarado no CI completo continua sem atribuição a runtime e será reexercitado pelo pipeline integral. O seletor exato do CTA de criação preserva os sete cenários pedagógicos.

A revisão dos ajustes Auth/P102 confirmou produtor real de idade no stub, com token/consumer publicados, e nenhuma necessidade de inventar conta ou ampliar o leitor escolar. A remoção de A conserva seu UUID como snapshot do perfil; a prova SQL/HTTP mantém faixaConstrutor e estudo autorizado porB. Expectativas de moedas ilimitadas por papel foram corrigidas para estudo próprio; prévia administrativa é explicitada poradmin-bff. Não houve novo defeito factual ou bypass restaurado.

Fechamento independente de015 com jobs/logs GitHub do CI12run48662584457@033: Firefox1SUCCESS39pass,10min24s; Firefox2SUCCESS37pass+1skiplegado,9min52s; agregadorSUCCESS4s eFIREFOX_RESULTsuccess; WebGLSUCCESS5pass. O único skip de toque já estava no CI11. O cenário final com WebDriver/setas passou8,6s, mantendo cobertura e orçamento20minutos por shard. Rodada015 foi resolvida após essa prova, sem encerrar antes apenas pela listagem de testes.

Os25/25resolvidos significam fechamento dos achados de código e dos deltas revisados. Não equivalem a CI global ou aplicação publicada aprovados: o run48662584457 ainda constava in_progress na consulta, com banco/browser e demais gates sob acompanhamento da frente principal. Permanecem os limites já registrados de matriz com transporte controlado, voz audível, comparação publicada e conferência autenticada/dados na candidata. O rascunho verification-report.md pertence à frente principal e não foi modificado; nenhum deploy foi executado pelo revisor.

## Consolidação final após a rodada017 e correção de voz

Atualização da revisão final em 11/12/2026: 17 rodadas, 26 achados, 26 resolvidos e nenhum achado pendente. Contagem independente dos arquivos issue_NNN.md e de seu frontmatter confirmada pelo revisor. Os dois achados próprios desta rodada009 continuam resolvidos; as contagens de Summary acima pertencem somente a esta rodada, não ao total consolidado. Nenhum novo defeito foi aberto nesta atualização e nenhuma fonte de produto foi alterada pelo revisor.

A rodada017 identificou a dependência inicial de cenas introduzida pelo apoio Ouvir em Criar. O par remoto anterior 3adf→a61 havia mostrado mais 65–66 ms nas medianas de Criar frio e mais 553–566 KB no transporte controlado. O manifesto exato de Criar e o chunk de 537.169 bytes confirmaram o catálogo/estado de cenas no carregamento do botão de voz. Não se atribuiu todo o delta de latência a uma única função.

A correção 0a36c0e933f4bb854d7dcd91711d8cbd6d7143d8 extrai o núcleo puro para learning/voice e mantém os mesmos bindings pelo caminho legado. A comparação literal independente confirmou o bloco de 7.807 bytes, SHA256 895b025bbf2b40ef6fbd08bcd8b56e9aadf33ab077c9257f38fe3392a98ac730, o restante das funções de cenas intacto e somente o caminho dos imports alterado no botão e hook. Limites, texto, regexes, versão das chaves, fallback integral da voz, handlers e gesto síncrono de áudio permanecem. Testes Core executados pelo revisor: 37 passaram, 0 falharam, 80 asserts; o teste de identidade e o bundle leve de 1.286 bytes passaram. O orçamento Bun não foi tratado como prova isolada do grafo Next.

O remoto48707867488 concluiu os dois builds, a comparação sem profiler e o perfil separado. O revisor validou o hash b1804abb7420179e63fdf9a6d5ddfab05f28346bf28677beb7c6c2f6e8c26367 do raw controlled-ssr-voice-fixed.json, suas 48 linhas e as oito células com três amostras por versão. Recalculou as listas e medianas de tempo, bytes e requests. No par independente 4b66a87166f8e11069a8c949c3b3387612d34de0→0a36c0e933f4bb854d7dcd91711d8cbd6d7143d8, as medianas de Home foram Faísca fria 2118→2097 ms, quente 1621→1461 ms; Inventor fria 617→570 ms, quente 517→515 ms. Criar: Faísca fria 568→523 ms, quente 300→289 ms; Inventor fria 539→520 ms, quente 306→298 ms. A amostra de 673 ms em Inventor/Criar/quente foi mantida, assim como todas as outras; não se afirma melhora em toda amostra, significância estatística nem p95.

No perfil separado, com somente Faísca/Criar/frio por versão e CPU profiler ativo, o inventário de JS decodificado caiu de 1.486.067 para 950.607 bytes, menos 535.460 bytes. Manifestos da rota exata mantêm o cliente de voz síncrono id389614, mas a candidata deixa de listar e requisitar o chunk de cenas de 537.169 bytes; seu maior chunk mede 270.072 bytes. Os hashes dos dois manifestos e perfis de CPU conferem com voice-next-profile-proof.json. Essa evidência confirma a remoção do conteúdo não necessário sem retirar a voz. A rodada017 está resolvida.

Os dois pares 3adf→a61 e 4b66→0a36 têm baselines distintas e não são concatenados como uma única comparação causal. O cenário usa backend sintético idêntico entre os braços, dados vazios conhecidos e aluno recorrente com guia dispensado; cache frio se refere ao navegador. O proxy desfaz a compressão upstream: bytes não representam transferência comprimida de Railway. A medição sem profiler registrou zero pageErrors, respostas de fixture inesperadas ou requests externos; os 59 requestfailed têm fase navigation, o que não basta para afirmar que todos são inofensivos. Não há aborto estacionário nesse ensaio. Memória sem GC forçado e duas capturas de CPU não demonstram ausência de vazamento ou desempenho universal.

git diff --exit-code entre 0a36 e c3ff6c1527 para packages/scripts/.github/bun.lock saiu 0, confirmando equivalência da fonte medida com a candidata posterior, cujo delta é documental. Não resta achado de código ou revisão pendente identificado para esta correção e o escopo Kids revisado. A conclusão não é aprovação global do lote9 nem da implantação da correção: CI completo da candidata final, integração/implantação pelo fluxo canônico e conferência posterior continuam gates separados. As limitações anteriores de cenários sintéticos, perfis reais distintos, planos não contratados e voz audível permanecem aplicáveis.

### Estado factual do CI posterior

A frente principal informou 29 jobs aprovados e dois Studio Chromium ainda em execução no CI48707705613@c3ff, além da falha do job KidsE2E. O revisor leu .cache/kids-e2e-failure-48707705613.log: o cenário Escola/importar encerra em loadKidsBrowserFonts:19, chamado no preparo de runEscolaScreenBrowser, antes de montar servidor/browser e executar as verificações da interface. Nessa linha ocorre a obtenção de um asset de fonte Google, extraído do CSS de fonts.googleapis.com e restrito a URLs fonts.gstatic.com. O log mostra conexão IPv4 ETIMEDOUT e IPv6 ENETUNREACH; não imprime o hostname da requisição falha, portanto não se atribui o timeout ao endpoint CSS inicial.

Esse erro não comprova regressão de produto nem valida o cenário que deixou de executar. O mesmo log contém a matriz Kids de 84 combinações de Home e 21 de trilhas aprovada, sem transformar essa prova parcial em aprovação global. A frente principal aguardará o término do run e repetirá os jobs falhos, preservando fontes reais, assertivas e limites. O run não é declarado verde nesta consolidação; nenhum deploy ou nova execução de browser/build pesado foi realizado pelo revisor.

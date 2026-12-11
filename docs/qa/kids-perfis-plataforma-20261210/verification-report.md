# Verificação da plataforma Kids por faixa

**Plataforma principal publicada; correção de carregamento qualificada, aguardando CI e publicação.** Lotes 1–8 implementados e revisados. O lote 9 concluiu a conferência autenticada, a preservação comercial e as comparações equivalentes. A dependência excessiva de Criar foi corrigida e revalidada; faltam o CI completo da correção e sua integração/publicação canônica.

Código qualificado: `033ebb2127292786ad1d848d1283e34dadf7eac2`. [PR342](https://github.com/informach/sistema-zero/pull/342) integrada à staging como `a61e0cc88e202713382f2b419b3cd511c374cf3a`; `git diff --quiet` confirmou árvore completa idêntica. [CI12](https://github.com/informach/sistema-zero/actions/runs/48662584457): 31 checks aprovados. [CI/deploy canônico](https://github.com/informach/sistema-zero/actions/runs/48669828649): 32 jobs aprovados na tentativa final, incluindo deploy. Produção não faz parte desta entrega.

## Evidências e limites

| Verificação | Resultado | Limite |
| --- | --- | --- |
| Full review e deltas | 27/27achados resolvidos em18rodadas; voz qualificada e gateway corrigido com boot real/HTTP200 | Publicação dos demais serviços continua em execução |
| Suítes e tipos | CI12 da candidata exata: todos os 31 gates aprovados | Não atribui às outras frentes a mesma qualificação |
| SQL e acervo | Bancos reais descartáveis, migrations e contratos de autoria/versões aprovados no CI; quadros Pensa comparados antes/depois | Sem alterar projetos reais para homologar |
| Sete apresentações e estados | Matriz remota: 84 combinações do Início e 21 de trilhas; teclado, navegação e preferências | Transporte controlado; não são sete contas publicadas |
| Faísca publicada | Quatro destinos principais, três cartões grandes, título de retomada, ação com destino válido | Perfil real existente, com trabalhos prévios; estreia é coberta pela matriz |
| Inventor publicado | Seis destinos principais, grupos internos e texto próprio de retomada | Não extrapola esta sessão para as outras cinco faixas |
| Desktop e celular | Sete páginas por perfil: Início, Aprender, Criar, Perfil, Ranking, Mural e Clube; 14 navegações móveis HTTP200, caminho correto, zero estouro horizontal e zero erros de página | Nenhum conteúdo/trabalho foi criado para o teste |
| Teclado e apoios | Aprender ativado por foco+Enter nos dois perfis; controles maiores e menos movimento presentes | Preferências dos usuários não foram modificadas; saída audível de Ouvir não qualificada |
| Ranking | Abas mensal/semanal responderam; serviço recusou ambos os perfis com RANKING_NOT_IN_PLAN | Não é desligamento parental; placar preenchido/liga real não exercitados nesta conta. Regras true/false/null e coortes são cobertas em HTTP/SQL |
| Trilhas publicadas | Estado sem trilhas disponíveis consistente com a conta | Interação com mapa/lista publicada não exercitada; matriz controlada qualifica 21 cenários |
| Mural e Clube | Os dois espaços retornaram locked:true nos dois perfis, sem conteúdo liberado | Esta conta sem licença não prova filtro de feed entre faixas; filtro e acessos diretos são cobertos por HTTP/SQL |
| Identidade comercial | Hash id/slug/audience/accessConfig idêntico antes/depois para os dois espaços globais | Não inventaria instituições nem todos os produtos de cobrança |
| XP/moedas na conferência | Faísca10XP/0moedas e Inventor1.108XP/375moedas iguais antes/depois da navegação | Compara cada perfil consigo durante esta sessão; a referência anterior145XP/75moedas pertence a outro perfil |
| Publicação e migrações | Sete serviços SUCCESS no SHAa61 e réplicas anteriores REMOVED; logs oficiais Members/Auth/Hub confirmados | Prova do preDeploy, não dump do journal remoto |

As duas sessões Kids foram abertas pelo fluxo normal de autorização de aparelho e entrada do aluno, depois da confirmação do responsável pelo usuário. Autorizações limitadas ao dia. Nenhuma senha, código de entrada, cookie, nome de criança ou identificador pessoal foi conservado nos artefatos. A navegação normal pode registrar tempo de uso; não houve alteração de projetos, data de nascimento, controles parentais, licença ou preferências para fazer um teste passar.

## Desempenho publicado

Protocolo histórico preservado: Chrome local, desktop1441×936, sem limitação configurada de CPU/rede; contexto novo para o primeiro percurso de sete páginas e cache compartilhado na repetição. mainAndFontsMs mede main visível e fontes prontas, antes da espera por rede quieta. Uma amostra por rota/percurso, sem p95. Os dois perfis atuais diferem do Explorador usado em baseline-v3; essa comparação não atribui causalmente diferenças ao código.

| Amostra | Início, contexto novo | Criar, primeiro percurso | Início, aquecido | Criar, aquecido |
| --- | ---: | ---: | ---: | ---: |
| Referência3adf, outro perfil | 2.011ms | 674ms | 1.156ms | 610ms |
| Publicadaa61, Faísca | 4.078ms | 988ms | 1.805ms | 5.436ms |
| Publicadaa61, Inventor | 4.309ms | 1.063ms | 1.133ms | 969ms |

Todos os 28 documentos retornaram200/caminho correto, sem erro de JavaScript. Foram registrados27eventos de requisição cancelada no Faísca e26no Inventor, majoritariamente heartbeats durante troca de página; não se declara zero falha de rede. O primeiro Início transferiu719.670bytes no Faísca e737.829no Inventor; referência anterior1.066.249bytes em outro perfil. Esses números não demonstram ganho causal.

A repetição dirigida separou DNS/conexão/espera do servidor e classificou cancelamentos por fase. Início frio: Faísca4.140ms, com2.931msDNS e413ms de espera pela resposta; Inventor4.194ms, com2.927msDNS e468ms de espera. Isso demonstra a contribuição de DNS nessas repetições; a coleta original não gravou sua decomposição. Criar no Faísca:1.160/1.316/1.168ms, inclusive após25s parado; o pico original5.436ms foi mantido e não reproduzido, sem atribuição de sua causa específica. Inventor:1.153/968/886ms. Nas duas repetições, todos os20cancelamentos ocorreram durante navegação; zero cancelamento estacionário e zero resposta5xx. Heap observado9,0–31,0MB no Inventor e9,3–23,0MB no Faísca, sem coleta forçada: isso não prova ausência de vazamento.

Comparação equivalente concluída: [48702961457](https://github.com/informach/sistema-zero/actions/runs/48702961457), fonte1dc1130d53; builds Next standalone exatos3adf/a61 preservados em48700099891. Mesmo runner/Chrome, duas personas sintéticas, dados sem trabalhos/cursos e ferramentas próprias, relógio fixo e20ms por chamada ao gateway. Aluno recorrente com as mesmas três flags oficiais do guia já dispensadas; cache frio não significa primeiro acesso. OrdemA/B alternada, três amostras por versão/célula,48navegações, sem p95. Início exige h1 real, fontes prontas e Aprender acionável por trialclick+foco; Criar exige Pinta acionável. Não entra na trilha/editor nem prova prontidão de todas as seções opcionais.

| Faixa / página | Cache | Mediana anterior | Mediana candidata | Delta |
| --- | --- | ---: | ---: | ---: |
| Faísca / Início | Frio | 900ms | 839ms | −61ms |
| Faísca / Início | Aquecido | 531ms | 343ms | −188ms |
| Faísca / Criar | Frio | 372ms | 438ms | +66ms (+17,7%) |
| Faísca / Criar | Aquecido | 393ms | 330ms | −63ms |
| Inventor / Início | Frio | 972ms | 578ms | −394ms |
| Inventor / Início | Aquecido | 584ms | 533ms | −51ms |
| Inventor / Criar | Frio | 378ms | 443ms | +65ms (+17,2%) |
| Inventor / Criar | Aquecido | 575ms | 326ms | −249ms |

Zero erros de página, respostas inesperadas de fixtures ou chamadas externas. Foram63cancelamentos:62durante navegação e1estacionário, este apenas na baseline/Faísca/Início, caminho/pinta. Caminho isolado não demonstra que foi prefetch; não se declaram todos os cancelamentos inofensivos. Criar frio transferiu553.172/566.138bytes adicionais e3requisições adicionais. O proxyTLS decodifica a compressão upstream: bytes pertencem ao transporte controlado e não devem ser comparados ao orçamento Railway. Heap estimado10,0–44,7MB anterior e10,0MB candidata, semGCforçado: sem conclusão sobre vazamento/ganho de memória.

Os ganhos desse primeiro experimento não encerraram a regressão fria; ela motivou a rodada017 e a correção qualificada separadamente abaixo. [Perfil remoto48704114248](https://github.com/informach/sistema-zero/actions/runs/48704114248) coleta CPU, recursos e manifestos de módulos separadamente; não altera o produto nem qualifica latência. A entrada de voz usada na orientação nova alcança catálogo/motor de cenas; não se atribui integralmente os65–66ms a uma única função pelo perfil. Perfil posterior48704719759 confirmou o chunk537.169B e o caminho de importação de voz/cenas. A correção de fonte foi implementada e revisada em017, com testes dirigidos aprovados; a exclusão no build Next e a remedição foram confirmadas posteriormente em48707867488, descrito abaixo.

Dados integrais em controlled-ssr-comparison.json, resumo recalculado em controlled-ssr-summary.json, com hash do artefato. As tentativas canceladas486971/486975 não qualificam;486977parou com configuração sintética inválida (segredo28<32, corrigido53 e validado no schema);487000preservou builds, mas o trial foi bloqueado pelo tutorial legado;487018parou no alvo de criação ausente na Home vazia antiga e revelou uma fixture opcional de bibliotecas ausente. Nenhum desses resultados demonstra defeito da candidata. A execução487029completou todas as48medições com as mesmas condições e asserts nos dois lados.

## Correção do carregamento de voz

A narração de texto importava também o catálogo e as regras das cenas. A fonte0a36c0e933 extraiu literalmente7807bytes de funções puras, com o mesmo SHA256895b025b… antes/depois; o entry legado reexporta os mesmos bindings. Nos dois clientes mudou apenas o caminho do import. Reprodução, fallback, chaves de MP3, foco de mídia, autoria e gesto síncrono do Safari conservaram a implementação. Teste de fronteira: RED232.056B, GREEN1.286B;48testes dirigidos/120asserts aprovados. Esse budget de módulo é distinto do build Next.

[Remedição48707867488](https://github.com/informach/sistema-zero/actions/runs/48707867488) compilou a base atual4b66 e a correção0a36 em paralelo e mediu os dois runtimes no mesmo runner, sem profiler. Foram48navegações/8células, três amostras mantidas em cada lado, com as mesmas fixtures e critérios anteriores. Os lançadores, SHAs e archives foram conferidos. Esse par mede a correção na base atual; não se combinam seus números com3adf→a61 de outro runner para inventar um delta causal único.

| Faixa / página | Cache | Base4b66 | Correção0a36 | Delta de mediana |
| --- | --- | ---: | ---: | ---: |
| Faísca / Início | Frio | 2.118ms | 2.097ms | −21ms |
| Faísca / Início | Aquecido | 1.621ms | 1.461ms | −160ms |
| Faísca / Criar | Frio | 568ms | 523ms | −45ms |
| Faísca / Criar | Aquecido | 300ms | 289ms | −11ms |
| Inventor / Início | Frio | 617ms | 570ms | −47ms |
| Inventor / Início | Aquecido | 517ms | 515ms | −2ms |
| Inventor / Criar | Frio | 539ms | 520ms | −19ms |
| Inventor / Criar | Aquecido | 306ms | 298ms | −8ms |

Todas as oito medianas foram menores; isso não significa melhora de toda amostra nem significância estatística. O outlier673ms de Inventor/Criar aquecido foi conservado. Zero errosJS, respostas inesperadas de fixture ou chamadas externas;59cancelamentos em fase de navegação, sem classificá-los genericamente como inofensivos. Heap estimado10MB nos dois lados, semGCforçado e sem conclusão sobre vazamento.

Perfil separado, apenas uma abertura fria de Criar/Faísca por versão: JS decodificado1.486.067→950.607bytes, redução535.460bytes. O chunk de cenas537.169B estava na base e deixou de ser listado/carregado na correção; o maior JS posterior tem270.072B. O manifesto exato mantém ZappyOuvirButton síncrono nos dois lados: o recurso não foi retirado nem adiado sob demanda. Esses são bytes do transporte controlado com compressão decodificada, não transferência comprimida Railway.

Revisão independente recalculou medianas/hash, leu os manifestos e encerrou017:26/26achados resolvidos em17rodadas. Evidências: controlled-ssr-voice-fixed.json, voice-fixed-summary.json, voice-next-profile-proof.json e voice-extraction-proof.json. [CI48707705613](https://github.com/informach/sistema-zero/actions/runs/48707705613) está em execução sobrec3ff6c1527, cujo runtime é idêntico a0a36: apenas oito arquivosJSON de evidência foram formatados, com igualdade dos dados verificada. A tentativa inicial do CI interrompeu Escola/importar no preparo das fontes Google, com ETIMEDOUT/ENETUNREACH antes de browser/asserts. Isso não qualifica o cenário interrompido nem comprova defeito de produto; a repetição manterá os mesmos gates. PR346 permanece em qualificação; publicação dessa correção ainda pendente.

## Inicialização do gateway após o lançamento direto

A tentativa48720507448/8f passou nos31grupos de testes. O plano foi validado três vezes com zero alterações e nenhum apply: a operação dos11comandos correspondeu aos manifests. O gateway novo, entretanto, não iniciou: o default ./gateway.config.ts era relativo ao cwd, que passou a /app com o comando direto. O deployment novo foi observado FAILED e o anterior4b66 continuou marcadoSUCCESS; isso não mede todo o tráfego entre as observações.

A outra frente publicou aPR349/fba21ff898, integrada comoeb1a1ed6a6. O default agora parte da URL do módulo para o arquivo do pacote; caminhos explícitos relativos e precedência do JSON inline permanecem. A fonte publicada foi integrada e testada da raiz:91pass/0fail/512asserts, incluindo a configuração real em subprocesso. A revisão018 reproduziu RED no default relativo anterior e GREEN com1048rotas reais no corrigido.

A triagem estática dos outros dez serviços não confirmou outro defeito de cwd; não é validação de boot. Foram consultados somente nomes de variáveis diretas: Fiscal tem NFSE_CERT_PFX_BASE64 e não tem NFSE_CERT_PFX_PATH; Payments tem EFI_CERTIFICATE_BASE64 e não tem EFI_CERTIFICATE_PATH. Nenhum valor foi lido.

Revisão018 encerrada após Gateway657ff0c7/eb1 ficarSUCCESS, versão anterior4b66REMOVED e GET público/readyzHTTP200, com confirmação independente. A onda canônica48727966780 continua em execução para os demais serviços. Evidências: gateway-corrected-boot.json, gateway-startup-regression.json e reviews-018/.

## Preservações verificadas no código e testes

- Sete faixas, Faísca reconstruída e estados reais de estreia/retomada/conclusão/retorno/indisponibilidade.
- Um Mural e um Clube, mesmos espaços e licenças, filtro no servidor pela faixa pessoal atual; contratos institucionais independentes.
- Portfólio histórico aprovado e ainda público, sem inventar a faixa de projetos legados.
- Ranking mensal de XP e liga semanal por faixa, controle parental existente e preservação de histórico.
- Currículo da turma independente da idade pessoal; apoios não concedem recursos.
- Entrada até24completos;25+ existente conserva acesso/acervo, com aviso dispensável, sem conversão de identidade.
- Nunito, Baloo, tokens, paletas e identidade Zappy preservados.

## Rastreabilidade operacional

O CI12 confirma os quatro grupos de tipos e todas as suítes obrigatórias. Firefox manteve os77casos em39+38, incluindo um skip de toque já existente:39aprovados no shard1 e37aprovados+1skip no shard2; agregador e WebGL aprovados, limites20min por shard conservados. Regressão de limpeza e stress100reinícios/10encerramentos do Multiplayer passaram no conjunto integral. Pinta/Molda/Pensa/Studio têm as qualificações específicas descritas em execution.md; não foram fabricados direitos de equipe.

A primeira tentativa de publicação parou em uma sondagem SSH readonly; a retomada explícita passou no mesmo SHA, sem mudança de código, timeout ou barreira. A causa primária não foi demonstrada pelos sinais sanitizados. deployment-verification.json e deployment-migration-proof.json registram a publicação e o sucesso dos migradores. published-versions-after.json confirma Kids/Auth/Members/Hub ainda em a61 depois da conferência autenticada; commits posteriores de outras frentes têm CI separado.

A [conferência comercial readonly48696168852](https://github.com/informach/sistema-zero/actions/runs/48696168852) executou no Hub publicado uma transação PostgreSQL READ ONLY com prazo5s. commercial-after.json confirma o mesmo hash SHA256 recursivo do inventário autenticado anterior:7ebdcba5510d99ad42577ed9abd4dce96edbf5959a2607ff9eec7a3ee582612b. Somente hash/contagem/slugs e metadados do deployment foram exportados.

Artefatos published-faisca-*.json e published-inventor-*.json conservam os resultados funcionais, acesso/progresso e medições integrais. primaryMenu representa os destinos de primeiro nível; navigationEntries inclui filhos de grupos fechados no DOM e não deve ser contado como menu visível.

## Veredicto

Claim: implementação revisada e publicada; navegação autenticada e preservação comercial conferidas; correção do carregamento inicial qualificada; CI e publicação da correção pendentes.
Command: CI12, CI/deploy canônico, navegação normal autorizada, leituras Railway e job comercial readonly vinculados acima.
Exit code: CI12 SUCCESS, CI/deploy SUCCESS, comercial SUCCESS; comparação original e remedição SUCCESS/48medições cada; CI final da correção em execução.
Warnings: limites por licença/dados e limites estatísticos descritos acima; comparação histórica usa outro perfil.
Errors: nenhum achado de código aberto; cancelamentos/picos/outlier preservados; gates globais ainda em execução.
Verdict: IN_PROGRESS até concluir CI, integrar/publicar a correção e consolidar o relatório final.

# Verificação da plataforma Kids por faixa

**Implementação publicada e conferência autenticada concluída; desempenho de Criar frio em investigação.** Lotes 1–8 implementados e revisados. O lote 9 tem CI, deploy, versões, migradores, navegação real, preservação comercial e comparação equivalente concluídos. A comparação encontrou custo adicional de 65–66 ms na abertura fria de Criar; a qualificação permanece aberta até atribuir esse custo e repetir a medição.

Código qualificado: `033ebb2127292786ad1d848d1283e34dadf7eac2`. [PR342](https://github.com/informach/sistema-zero/pull/342) integrada à staging como `a61e0cc88e202713382f2b419b3cd511c374cf3a`; `git diff --quiet` confirmou árvore completa idêntica. [CI12](https://github.com/informach/sistema-zero/actions/runs/48662584457): 31 checks aprovados. [CI/deploy canônico](https://github.com/informach/sistema-zero/actions/runs/48669828649): 32 jobs aprovados na tentativa final, incluindo deploy. Produção não faz parte desta entrega.

## Evidências e limites

| Verificação | Resultado | Limite |
| --- | --- | --- |
| Full review e deltas | Rodadas001–016:25resolvidos. Rodada017:correção do custo frio implementada/revisada; qualificação ainda pendente | Não encerrar017 apenas pelo teste de módulo; faltam grafo Next e remedição |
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

Os ganhos em Início e Criar aquecido não encerram a regressão de Criar frio. [Perfil remoto48704114248](https://github.com/informach/sistema-zero/actions/runs/48704114248) coleta CPU, recursos e manifestos de módulos separadamente; não altera o produto nem qualifica latência. A entrada de voz usada na orientação nova alcança catálogo/motor de cenas; não se atribui integralmente os65–66ms a uma única função pelo perfil. Perfil posterior48704719759 confirmou o chunk537.169B e o caminho de importação de voz/cenas. A correção de fonte foi implementada e revisada em017, com testes dirigidos aprovados; a exclusão no build Next e a remedição ainda estão pendentes.

Dados integrais em controlled-ssr-comparison.json, resumo recalculado em controlled-ssr-summary.json, com hash do artefato. As tentativas canceladas486971/486975 não qualificam;486977parou com configuração sintética inválida (segredo28<32, corrigido53 e validado no schema);487000preservou builds, mas o trial foi bloqueado pelo tutorial legado;487018parou no alvo de criação ausente na Home vazia antiga e revelou uma fixture opcional de bibliotecas ausente. Nenhum desses resultados demonstra defeito da candidata. A execução487029completou todas as48medições com as mesmas condições e asserts nos dois lados.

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

Claim: implementação revisada e publicada; navegação autenticada e preservação comercial conferidas; comparação equivalente concluída, com regressão fria de Criar em investigação.
Command: CI12, CI/deploy canônico, navegação normal autorizada, leituras Railway e job comercial readonly vinculados acima.
Exit code: CI12 SUCCESS, CI/deploy SUCCESS, comercial SUCCESS; comparação equivalente SUCCESS/48medições; perfil de atribuição em execução.
Warnings: limites por licença/dados e limites estatísticos descritos acima; comparação histórica usa outro perfil.
Errors: custo adicional frio de Criar ainda sem resolução; cancelamentos/pico original preservados nos dados.
Verdict: IN_PROGRESS até resolver o custo frio de Criar e repetir a qualificação.

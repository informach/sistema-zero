# Integração e verificação em staging

12/12/2026. Os materiais revisados, fontes, operadores de cadastro e recibos estão integrados nas branches staging local e remota. A árvore original do projeto recebeu apenas a sincronização do escopo financeiro, preservando as demais frentes. Downloads recebeu as nove apostilas, bibliotecas locais e o protótipo de experiências atualizados.

## Evidência do acervo e do cadastro

- [Revisão de linguagem](REVISAO-LINGUAGEM.md): workflow `49024637884`, fonte `ed5cd6226bab163e268d199e1d77db07432847d7`, aprovado. Nova geração de 28 documentos e 777 páginas, com conferência de pontuação em HTML, JSON, PDF e Word. Nove nomes de curso e nove nomes de trilha conferidos; nove apostilas privadas atualizadas pelo adaptador oficial. Os estados de publicação foram preservados.

- [Revisão dos materiais e resultados](REVISAO-COMPLETA.md): workflow `49010050052`, fonte `c48d6d41c6b3040c252998a4b6e4402cbb7b1d4e`, aprovado. Inclui 27 documentos renderizados, 776 páginas, 79 conferências de coerência visual, 544 verificações dos protótipos e 7.827 conferências de autoria; zero erro nesses resultados.
- [Recibo e links para testar](RECIBO-STAGING.md): nove cursos, 127 posições de aula, 34 bibliotecas, 961 atividades e nove trilhas; 961 prévias técnicas prontas. As nove apostilas privadas correspondem ao SHA-256 dos arquivos revisados.
- Admin de staging: implantação `c9fd3f46-a982-4a7b-9343-df9ec554aca1`, fonte `bac3dc8e8d60b334667bd3359e97f84a0f833ece`, com estado SUCCESS no Railway. Esse código contém a correção móvel dos cursos e o teste de atividades salvas. As alterações posteriores deste lote são de acervo, operadores e recibos.
- Teste autenticado: nove cursos em 1440 e 390 pixels; primeiras aulas e anexos; 34 bibliotecas e nove trilhas; 13 atividades, com 24 etapas; oito investigações, com controles, histórico, reinício e novo caso. Uma fala da Faísca foi gerada no ElevenLabs pelo adaptador oficial do Zappy e o MP3 foi relido. Nenhum resultado deste teste representa progresso de aluno ou aprovação editorial.
- Publicação autorizada posteriormente pela titular: política de homologação validada no workflow [49019144336](https://github.com/informach/sistema-zero/actions/runs/49019144336), com 48 testes e tipos Members aprovados. Fonte integrada `17e6d5b7a152ae913a567af7b364030bc886be86`; Members implantado diretamente no ambiente staging pelo Railway, implantação `df8e18be-8553-477e-adeb-452e3d8e4709`, estado SUCCESS. A identidade autora real fica registrada; produção mantém a exigência de outra pessoa. Estados e contagens atuais constam no recibo.

## CI de aplicação e impedimento do deploy automático

Na [execução completa 49007485154](https://github.com/informach/sistema-zero/actions/runs/49007485154), candidata `fe94ebd982b482ee93c0f277c7f3fe24f82ee08a`, os jobs de aplicação passaram, incluindo lint, tipos, banco e testes de navegador. O workflow terminou com falha exclusivamente em `deploy-staging`, na etapa **Provar SSH readonly antes de qualquer apply/deploy**.

O diagnóstico registrado foi `members-probe`, motivo `ssh-command-failed`, com sinais `denied`, `permission`, `publickey` e `ssh`. Essa onda automática não aplicou configuração nem implantou serviços. O acesso SSH do executor precisa ser regularizado antes de retomar a onda canônica. A barreira foi preservada. O acesso pessoal do operador Railway foi conferido separadamente e funciona: a publicação usa esse acesso para chamar as APIs oficiais com a identidade real autorizada. O deploy direcionado acima não transforma a onda automática anterior em sucesso.

Novos pushes mantêm seu próprio CI global na fila; não herdam uma declaração de sucesso desta execução. A evidência do workflow de materiais e os testes autenticados têm o escopo explicitado nos respectivos relatórios.

## Produção e publicação

As 254 posições de vídeo estão planejadas, com 198 partes originais e reutilização explícita dos fundamentos adultos. A escolha entre Helena e Júlio e a gravação continuam pendentes. A apostila é consulta opcional, não uma aula obrigatória em texto.

Publicar bibliotecas em produção exige a revisão de outra pessoa real. Em staging, a titular autorizou a aprovação pela própria conta autora, preservando a auditoria e as verificações de conteúdo. As duas trilhas completas de responsáveis e educadores permanecem em rascunho porque a execução de suas bibliotecas no aplicativo adulto ainda depende de suporte da plataforma; seus catálogos de cursos são publicados separadamente. O aluno Realizador de 18 a 24 anos está no Kids, com preparação única até o N3, sem seleção de série. Publicar o catálogo não cria vídeos nem torna as 127 aulas não gravadas executáveis.

## Correção do acesso pelo Kids

A [conferência no aplicativo do aluno](ACESSO-PELO-ALUNO.md) registra a lacuna da revisão anterior, a concessão de homologação dos dois perfis administrativos e os testes reais da Faísca. As 127 aulas financeiras e doze de matemática da Faísca agora têm avisos publicados de preparação; os documentos integrais de produção foram preservados. A publicação de avisos não representa vídeos gravados. O recibo distingue a conferência do Admin da leitura e navegação reais no Kids.

Verificação da correção de acesso: [CI focado 49052533066](https://github.com/informach/sistema-zero/actions/runs/49052533066) e [publicação 49052532272](https://github.com/informach/sistema-zero/actions/runs/49052532272), aprovados na fonte `7ee34b7b5b27a3e2fe959722e2882597a8c59673`. São 60 testes aprovados, zero falha, e tipos Members conferidos. O teste real do Kids tem o escopo descrito no registro de acesso.

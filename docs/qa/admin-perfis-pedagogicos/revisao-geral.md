# Revisão geral — Admin e Escola por perfis pedagógicos

Revisão de 11/12/2026, após os seis lotes. Preservada a identidade visual existente dos dois aplicativos e das quatro ferramentas.

## Integração das frentes

A implantação validada incorporou a staging até `417c2611c4a29b5828fc8ac4a7b3b82361de5d56`, incluindo as melhorias do Arquiteto e do Inventor, incluindo o novo acervo das primeiras faixas, mural, comentários, anotações da aula e registro de exportações. As migrations desta frente ainda não publicadas foram regeneradas após as migrations oficiais 0321/0322/0323: Members `0324_admin_pedagogical_profiles` reúne política, observações, eventos e metadados pendentes do Pinta; `0325_pedagogical_history_immutability` mantém as duas proteções contra UPDATE. Os números anteriores nos relatórios dos lotes descrevem os checkpoints locais, não migrations que devam ser aplicadas. Institutions conserva 0040–0043. A exclusão infantil passa a `members-learner-v11` e a adulta a `members-adult-namespace-v9`, incluindo os novos resultados de testes; recibos históricos continuam reconhecidos. A migration 0326 da outra frente permanece preservada.

## Achados corrigidos

- Conferência móvel real do Admin: os rótulos `sr-only` absolutos da tabela de permissões tinham o body como referência e escapavam da área de rolagem. A correção posiciona o contêiner da tabela (`relative`), mantendo rótulos, permissões, dimensões e estilos. Falha reproduzida com rolagem horizontal global até 468 px; a correção aplicada no DOM devolveu o documento à largura útil de 376 px num viewport de 390 px e impediu o deslocamento global. As quatro prévias móveis ficaram entre 16 e 374 px, sem erros ou chamadas à API. A publicação permanente deste ajuste segue no pipeline.

- CI PostgreSQL: a limpeza da fixture de faixa por turma estava anterior às novas tabelas com chaves estrangeiras. Falha reproduzida localmente nos três casos; as duas suítes agora usam a mesma lista explícita de limpeza, mantendo a transação da semente e todas as restrições. Suíte completa de Instituições: 78 passaram, 866 asserções; tipos passaram. Não foi alterada a regra do produto.

- Resultados de testes do Estúdio: reproduzida em PostgreSQL uma gravação tardia após remoção do perfil. O novo serviço exige autoridade atual do Auth e o armazenamento usa as travas de ciclo de vida, contexto privado e prazo original. Remoções adulta/infantil e purga legada incluem o dado, sem atingir uma criança de UUID igual. A purga legada também remove eventos pedagógicos do namespace adulto.
- Conversas canônicas: a remoção agora calcula a prova na mesma zona UTC da captura original, dentro da transação. A regressão reproduziu a falha com conexão America/Sao_Paulo e passou após a correção; mantidos hashes, prazos e travas existentes.
- Prévias e ensaios do Arquiteto: o gravador do novo resumo de testes só é fornecido a um host com pessoa real e, na aula, vínculo e modo de escrita. A seleção anterior por faixa foi reproduzida em teste antes da correção. O servidor mantém sua própria autorização atual.

- Incorporadas as correções da outra frente: limite do orquestrador da comunidade (`979e4cddb0`) e fixture do resultado da Escola que contabilizava a nova consulta de planejamento como gravação (`050b4d34a3`). Os 28 testes locais afetados da comunidade e a suíte completa da Escola passaram depois dessas correções.
- O teste do acompanhamento parental passa a reconhecer a consulta de desenhos da aula para a mesma criança, autorizada por `read_progress`. A lista continua recusando outras consultas; não foi alterada a autorização do produto.
- Windows: o verificador do grafo público usa o separador nativo para percorrer os arquivos e normaliza caminhos para os mesmos padrões de dependências privadas. Mantidos o percurso real, a barreira antes do tree-shaking e todas as asserções. Falha reproduzida isoladamente antes da correção; teste e suíte completa do member-shell passaram depois dela.

- Imagem implantável: incluído o comando do backfill factual do Pensa na lista explícita do Dockerfile; ele não roda no build nem no startup.
- CSS do Admin: imports das ferramentas precedem os `@source`; lint completo passou sem mudar os tokens.
- Precisão temporal: a comparação de snapshots usa PostgreSQL e UTC6. Um snapshot um microssegundo posterior ao evento permanece desconhecido. A falha foi reproduzida antes da correção; a suíte do Pensa passou depois dela. A data original do snapshot é preservada com sua precisão.
- Tipos do mural recebidos da staging: conservar o objeto refinado em uma constante permite decorar o primeiro comentário sem perder a validação estrutural. Mantida a redação de nomes, links e avatares. Os 29 testes do módulo passaram.
- Os seletores dos probes do Pensa foram atualizados para o rótulo real da Faísca, “Guardar uma ideia”, introduzido pela outra frente. A edição segue restrita à memória da prévia.

## Evidências após a integração

- Tipos dos sete pacotes do lote 6 passaram; nova conferência de Core, member-shell e Members também passou após a conciliação final e as correções de ciclo de vida.
- Builds de produção de Admin e Escola: saída 0, incluindo TypeScript e geração das rotas.
- Suítes completas locais sem os bancos opt-in: Escola 260, Institutions 348, Members 4.374, member-shell 3.873, UI 155 e Família 647; zero falhas nas execuções finais. Os bancos têm provas separadas abaixo. As primeiras leituras de guardas de texto no Windows excederam o tempo; as mesmas suítes passaram completas depois, sem alterar timeout, regras ou código desses guardas.
- CI do código `00a9b0d4e209ad4fced293ba3980ff88ee316646`: 29 grupos aprovados, incluindo os quatro grupos de tipos, imagem final, sandbox sem rede e navegadores Chromium/Firefox/WebKit. Suíte de pacotes: Admin 1.557, Core 5.108, Kids 1.896, Escola 260, Família 647, Institutions 348, Members 4.374 e member-shell 3.873 passaram, sem falhas. A primeira preparação do banco falhou com 403 externo do repositório Microsoft; a repetição passou pela preparação, pelo Members PostgreSQL e pelo Pensa integrado. Instituições detectou a fixture de limpeza corrigida acima. O CI completo será repetido no commit que contém essa correção.

- Revisão das mudanças concorrentes do Arquiteto: 138 testes focados e 25 testes PostgreSQL dos resultados de testes, exclusões e indicadores passaram. Na conferência ampliada, 33 testes PostgreSQL de exclusão adulta e conversas passaram; uma repetição dos três casos de ciclo de vida confirmou também zero linhas após a gravação recusada.
- Prévias: 4 testes do gravador/adaptador e 6 dos ensaios do Admin passaram. Repetidas as 28 combinações e as interações nativas após a integração do Arquiteto: zero erros e zero chamadas à conta.
- Outras 27 suítes locais passaram. A validação final do runtime e dos kits também passou no CI com a imagem Linux e as ferramentas confiáveis, sem contornar a dependência ausente no Windows local.
- 142 testes após a última conciliação das migrations: protocolos, novos desenhos da aula e cobertura de exclusão/junção; zero falhas.
- 154 testes de protocolo, progresso da equipe, exclusão e cobertura de junção; zero falhas.
- 10 testes das fábricas e critérios nativos: os sete formatos vazios do Pinta permanecem sem conteúdo criado; pintura por índice, Molda e código do Estúdio também verificados.
- 10 testes PostgreSQL do Pensa, incluindo a regressão UTC6; zero falhas.
- 11 cenários PostgreSQL de indicadores canônicos e proteção de pequenos grupos; zero falhas.
- Suíte completa de Instituições PostgreSQL: 78 testes, 866 asserções, incluindo faixa por turma, isolamento, autoridade e agregação; zero falhas.
- 82 testes de contratos, autorização, BFFs, apoios e gateway; zero falhas.
- Chromium: 28 combinações ferramenta × faixa, zero erros de página e zero chamadas `/api/`. Interações confirmaram edição temporária do Pensa, renderização nativa do Molda e troca para extensão avançada no Estúdio.
- Indicadores Admin e Escola em 390/1440 px: filtros completos, objetivo/conteúdo, recuperação de erro e teclado, sem erros ou rolagem horizontal.

Os relatórios de cada lote detalham as verificações anteriores. Os probes de interface locais usam dados controlados e não substituem autenticação real em staging. A contagem de uso não constitui evidência de domínio; a faixa atual não reclassifica fatos históricos; ausências permanecem desconhecidas. O piso de dez pessoas e a supressão complementar são aplicados no serviço e validados no contrato de saída.

## Entrega operacional

Os seis lotes foram integrados e publicados em `417c2611c4a29b5828fc8ac4a7b3b82361de5d56`. O [CI completo e a implantação](https://github.com/informach/sistema-zero/actions/runs/48873363672) terminaram com sucesso. Os 24 serviços da onda ficaram saudáveis. O commit e o ambiente `staging` foram conferidos dentro dos containers de Members, Auth, Institutions, Admin, Escola e IA.

Na suíte de pacotes desta fotografia passaram, sem falhas: Admin 1.557, Core 5.110, Kids 1.927, Escola 260, Família 647, Institutions 348, Members 4.376 e member-shell 3.875. Também passaram os quatro grupos de tipos, o PostgreSQL completo, as imagens, o sandbox sem rede, o Estúdio e os navegadores Chromium/Firefox/WebKit. Os builds locais de produção de Admin e Escola foram repetidos depois do Inventor e terminaram com saída 0.

O backfill factual foi executado no Members de staging: 13 versões examinadas e registradas, zero fontes ilegíveis ou indisponíveis. Na repetição, zero registros novos. As faixas, sessões e edições históricas sem comprovação permanecem desconhecidas.

Conferência no Admin autenticado:

- Sete faixas do guia: HTTP 200, sete opções de navegação e zero erros de página.
- Indicadores e catálogo autorizado: HTTP 200; recorte Arquiteto/Estúdio também retornou 200. Campo desconhecido e parâmetro duplicado receberam 400. Grupos pequenos apareceram protegidos, conforme a regra do serviço.
- Indicadores em desktop e 390 px: sem erros de página ou rolagem horizontal. Fonte Atkinson Hyperlegible Next, tinta `rgb(15, 26, 51)` e fundo `rgb(238, 242, 251)` coincidem com a referência anterior.
- 28 prévias ferramenta × faixa: zero erros de página, nenhuma gravação na conta e nenhuma chamada de IA. O Pensa confirmou armazenamento temporário. A única consulta registrada durante esse percurso foi o GET periódico `/api/admin/professor-overview`, do layout do Admin.
- A conferência móvel das quatro prévias identificou e comprovou a correção do contêiner dos rótulos acessíveis descrita acima; a publicação permanente desse ajuste permanece pendente.

Verificações adicionais locais com bancos descartáveis: Hub 159 testes; identidade 687; aceitação com Auth/Members/Hub em processos reais 61; composição e arquivos privados 1. Todos passaram nas execuções finais, com os mesmos prazos e asserções. Duas limpezas do Hub atingiram o limite na primeira execução concorrente do Windows e passaram na suíte completa isolada. A instância PostgreSQL dedicada à identidade foi encerrada após os testes.

Enquanto esta entrega era conferida, a outra frente publicou `0602764bc76a845accbe30b081f4bfaed73d6c55`, com frases do Explorador e valor observado do Python. As mudanças foram preservadas na staging local e remota e incorporadas à base desta frente. Seus 67 testes focados passaram. A fotografia de implantação e a conferência real descritas acima correspondem a `417c2611c4`; o pipeline seguinte inclui as novas correções e o ajuste móvel.

## Limite da conferência autenticada da Escola

A conta de administração da plataforma usada pelo usuário não tem vínculo com uma escola. A recusa de login escolar é esperada; esse vínculo continua obrigatório. A conferência manual autenticada dos indicadores escolares ficou limitada pela ausência de uma conta escolar. A Escola foi publicada no commit validado, e suas provas de build, interface, autorização, isolamento e agregação passaram, incluindo a suíte PostgreSQL completa de Instituições. Esse limite de conferência não foi tratado como implementação pendente nem como acesso liberado.

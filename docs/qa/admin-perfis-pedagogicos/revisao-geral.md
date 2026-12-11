# Revisão geral — Admin e Escola por perfis pedagógicos

Revisão de 11/12/2026, após os seis lotes. Preservada a identidade visual existente dos dois aplicativos e das quatro ferramentas.

## Integração das frentes

Incorporada a staging até `bedd1c1919734878de1d982353b7ea10a7818d36`, incluindo o novo acervo das primeiras faixas, mural, comentários, anotações da aula e registro de exportações. As migrations desta frente ainda não publicadas foram regeneradas após as migrations oficiais 0321/0322/0323: Members `0324_admin_pedagogical_profiles` reúne política, observações, eventos e metadados pendentes do Pinta; `0325_pedagogical_history_immutability` mantém as duas proteções contra UPDATE. Os números anteriores nos relatórios dos lotes descrevem os checkpoints locais, não migrations que devam ser aplicadas. Institutions conserva 0040–0043. A exclusão infantil passa a `members-learner-v11` e a adulta a `members-adult-namespace-v9`, incluindo os novos resultados de testes; recibos históricos continuam reconhecidos. A migration 0326 da outra frente permanece preservada.

## Achados corrigidos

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
- Outras 27 suítes locais passaram. A suíte studio-runtime exige as ferramentas e o sandbox da imagem Linux; sua aprovação será verificada no CI completo, sem alterar as regras para contornar essa dependência local.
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

Código integrado à staging local e remota em `4352daa67950f0807c467fe005f2d5ad80107114`. CI: https://github.com/informach/sistema-zero/actions/runs/48841811326 (aguardava a execução anterior na integração). O registro final deve considerar os commits posteriores de revisão.

Tipos e builds concluídos. CI completo, implantação e backfill factual do Pensa: em execução. A sessão da equipe no Admin foi confirmada pelo usuário; a conferência das novas páginas depende da publicação. A linha visual de base do Admin em staging foi lida no navegador real: Atkinson Hyperlegible Next, tinta `rgb(15, 26, 51)`, fundo `rgb(238, 242, 251)` e overflow visível.

O usuário tentou entrar no Escola com a conta de administração da plataforma. A recusa por ausência de vínculo escolar é esperada; não se concedeu vínculo para contornar a regra. A conferência manual autenticada da Escola permanece limitada pela ausência de uma conta escolar. As provas de construção, interface, autorização, isolamento e agregação constam acima.

Registrar o CI, a implantação, o backfill e o SHA verificado antes de encerrar a entrega.

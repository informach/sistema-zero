# Integração Multiplayer com Família e Kids

Estado: checkpoint de integração local, ainda em validação. Não é aceite das MP-30 a MP-38, nem autorização operacional de implantação. Checkpoints enviados somente à branch própria de revisão; sem deploy ou alteração de banco compartilhado nesta rodada.

Base local: `e4fe80c58`. Remoto incorporado neste checkpoint: `6600156b856143d4dd6c2f8ddf76721650d2f473`. Os três commits remotos seguintes, até `52fbf1701`, foram incorporados em um segundo merge sem conflitos, depois da revisão da navegação, do tema e dos caminhos de CI renomeados.

## Contratos preservados

- A identidade de aprendizagem da criança é distinta da conta pagadora e do responsável atual. A publicação conserva a origem factual e o discriminante de identidade, sem usar o UUID ou a audiência para adivinhar autoria.
- As ofertas `family_v2` não entram na cotação legada, mesmo com conteúdo entregável ou capacidade de hospedagem.
- A cobrança inicial conserva a identidade retornada pela criação, o recibo local exato e o calendário da operadora. Os dois campos nativos precisam apontar para a mesma cobrança.
- Recibo pago e período autorizado são decisões distintas. Sem calendário comprovado, o pagamento permanece pago e o acesso fica em revisão. A confirmação posterior não duplica o recebimento.
- Idempotência iniciada ou incerta não expira por TTL. Recibo financeiro exato pode recuperar a mesma execução; histórico sem hash não autoriza criação nova.
- Leitores de acesso novos recebem a projeção comprovada no mesmo executor transacional, sem reconstruir concessão a partir de status e data física da matrícula. O prazo de autorização usa a janela resolvida, sem alterar o histórico de compra.

## Migrações

O histórico remoto foi preservado byte a byte. As 59 fontes SQL locais ainda não publicadas foram arquivadas com SHA-256 em `migration-sources-familia-20261203/manifest.json`. Os quatro deltas de schema foram gerados pelos scripts oficiais de cada pacote. As 27 migrações SQL customizadas foram geradas oficialmente e receberam os corpos originais, sem alteração, em ordem de dependência.

Nenhum SQL de schema gerado foi editado manualmente. Não foram alterados hashes ou carimbos de migrações aplicadas em staging ou produção. O banco dessas duas instalações não foi consultado ou alterado nesta rodada. O manifesto permite conferir a preservação do prefixo remoto e dos corpos customizados.

Ensaio inicial com PostgreSQL descartável próprio: Payments 43, Funil 37, Members 252 e Hub 34 migrações executadas integralmente. Serviços descartáveis encerrados. Isso demonstra que a sequência é executável, sem comprovar ainda todos os efeitos de negócio, concorrência ou prontidão dos bancos implantados.

A consolidação do schema local não publicado traz as tabelas de fila e o orçamento final no mesmo delta. O ensaio de fila foi ajustado para provar conservação de uma reserva existente de 45 segundos durante a instalação das proteções finais; não deve ser descrito como upgrade entre duas versões publicadas daquela antiga linhagem local.

## Evidências parciais

- Tipos globais de Core, Catálogo, Auth, Gateway, Funil, Payments e Hub: passaram nas rodadas indicadas pelos logs locais. Auth voltou a passar após corrigir o consumidor de aulas gravadas. Payments exigiu corrigir duas ligações de parâmetros na infraestrutura de teste.
- Members global: não concluído. O Node atingiu o heap padrão de aproximadamente 4 GiB após 315 segundos, com saída 134. Isso não é aprovação nem diagnóstico de ausência de erros. A qualificação de CI usa runners separados com heap de 8 GiB; não foi aumentado o consumo nesta máquina compartilhada.
- Domínio Payment/Subscription: 43 testes antes das três novas negativas de integração.
- Idempotência: 8 testes.
- Serviço de assinatura: 41 testes.
- Primeira cobrança promocional: 23 testes. As fixtures agora fornecem a observação financeira fresca e o calendário nativo, em vez de supor que o histórico tolerante de cobranças comprova o período.
- Calendário canônico: 4 testes, incluindo PAID/NULL antigo e leitura posterior sem nova captura.
- Fronteiras de autoridade: 29 testes; quatro negativas novas falharam antes da correção e passaram depois.
- Integridade das migrações: 8 testes e 522 asserções. Prefixos remotos, hashes SQL, ausência de arquivos órfãos e cópia exata de cada corpo customizado.
- Ensaio SQL de hospedagem, histórico, ponto temporal e fila: 10 casos verificados em rodadas complementares. Duas expectativas da antiga linhagem local foram atualizadas para as novas fronteiras; os testes preservam comparação de dados completos, idempotência e recusa de hashes/carimbos alterados.
- Testemunhas temporais de coorte: 6 casos SQL. O novo caso de renovação provou licença até janeiro enquanto o recibo inicial termina em novembro. A consulta anterior retornava novembro e `fullPlanUntil: null`; passou após ler os prazos da projeção comprovada. Não foi alterado o recibo comprado.
- Contratos do CI: 10 testes. Permanecem tanto o produtor de kernel qualificado quanto o typecheck em grupos do remoto.
- Core hidratação: 57 testes; catálogo: aplicação 30 e integração HTTP 68, com 14 testes explicitamente pulados na aplicação; autoridade de publicação Hub: 15; mappers de acesso: 2.

Essas rodadas são parciais e ocorreram em momentos diferentes da integração. Não equivalem a uma suíte global final sobre fontes congeladas.

## Pendências vigentes

1. Concluir o CI canônico do último checkpoint, incluindo as suítes globais e provas nativas. Os tipos completos já passaram no Linux em revisões anteriores; as novas correções de testes ainda precisam entrar na rodada final. As tentativas locais interrompidas por memória continuam registradas como não aprovadas.
2. Requalificar o modelo de autoria/sujeito/guarda Família nas MP-09 a MP-13 e implementar os pré-requisitos reais de contexto, admissão, servidor, SDK e autorização de artefatos. As provas legadas não substituem esses contratos novos.
3. Manter a sincronização com o remoto, incorporando e revisando somente alterações novas e repetindo as verificações afetadas. Até a última leitura, `52fbf1701` continua sendo a ponta remota incorporada.
4. Fazer a revisão completa final das MP-30 a MP-38. Nenhuma foi encerrada por compilar ou ter testes locais de adaptador aprovados. Nenhuma implantação foi realizada.


## Complemento de revisão dos consumidores de aprendizagem

O serviço novo de acesso a aulas gravadas ainda dependia de `findActiveForCourse`, removido pelo contrato de acesso comprovado. Ele passou a consumir `resolveCourseAccess`, recusar revisão como indisponibilidade e reconsultar a autorização depois da Jornada. A versão do catálogo, a origem comercial e o prazo da janela original continuam conferidos. Não foi reintroduzido o método antigo nem reconstruída autorização com datas físicas.

A coleção, os mappers, a seleção entre matrícula e chave-mestra e as autorizações de aula/curso agora usam a janela comprovada. Os campos históricos continuam disponíveis para auditoria. Foram verificados 8 casos do consumidor gravado, 11 da coleção/autorização de curso e 12 do read model/seleção. As regressões novas de seleção e da janela falharam com o comportamento antigo. Duas provas integradas executaram os repositórios reais em PostgreSQL descartável: composição E1 (21 asserções) e galeria nativa com ACK composto (15 asserções), preservando autores A, sessão B e titular C. Cada execução selecionou um caso e filtrou os outros 294; isso não é a bateria inteira.

## Complemento de cenários 3D

O hash divergente do carregador veio do barril `core/creations`, que passou a exportar limites sem relação com o carregador. `fonte.ts` e `publicacao.ts` de Molda Cenários Core agora importam diretamente `creations/content-fingerprint`, que já era exportado. Os dois geradores foram executados oficialmente com Bun 1.3.11; a seguir o contrato Pro e o perfil de validação foram regenerados pelo comando oficial de studio-runtime.

Os 8 controles de geração passaram. A imagem de studio-runtime precisa ser reconstruída no próximo deploy que inclua esse contrato. Isso não homologa uma release Python ou habilita Multiplayer.

A bateria completa do grupo Three passou: 93 testes, 342 asserções, 11 arquivos. Compilação/publicação de cenários: 10 testes adicionais em dois arquivos. O teste dos imports foi reaplicado com os imports amplos antigos: duas falhas; após restaurar a correção, passou. O compilador nativo é executado em processo próprio para não compartilhar o estado interno de carregamento de módulos com os testes de runtime. A primeira execução conjunta demonstrou `Unexpected reading file` no mesmo processo; o grupo inteiro passou após isolar o compilador, sem pular casos ou repetir em loop.

Uma chamada inicial do Bun acionou o script global de testes ao interpretar argumentos antes do subcomando. A execução foi interrompida, o processo e os descendentes foram identificados pela linha de comando exata e encerrados. Seu prefixo não é evidência de suíte completa. Os comandos corretos de arquivos focados foram executados no diretório do pacote com o preload de DOM oficial.

O kernel da worktree anterior foi copiado como cache e qualificado contra as fontes desta integração: WASM `c10a1c5186323f3a1cd22d8810d0d3872519254af9347916c6f775a8361c56c6`, fontes `8e4d1b8af36d6bad2686e83370b231b53e7eb9be9a6bd0921e41ed4b5c431893`. Isso verifica o artefato qualificado; não é uma nova medição de servidor online.


## CI preparado

O diagnóstico de tipos específico de Members ainda não existe na branch padrão `main`. A execução canônica de CI pode ser despachada na branch de revisão após o checkpoint: `deploy-staging` exige literalmente `github.ref == 'refs/heads/staging'`, portanto não publica a branch de revisão. Esse despacho é validação, não promoção de staging ou produção. O resultado ainda não foi obtido neste relatório.


## Segundo checkpoint remoto

Incorporados `0f0ffa2cb`, `0d44facef` e `52fbf1701`: cinco destinos do Família, caminhos legados com redirecionamento, tema semântico e referências de CI ao pacote renomeado. Nenhuma mudança de autorização ou migration veio nesses três commits. Foram executados, um arquivo por processo, os oito arquivos de teste alterados de Família/UI, todos com saída zero. Biome conferiu 74 arquivos sem correção. A conferência conjunta dos contratos de tipos do CI, artefato do kernel e integridade das migrations passou em 18 casos e 580 asserções. A árvore não contém conflitos ou erros de whitespace neste merge.

Os tipos globais de Members e Studio continuam sem aceite local por memória. A validação canônica será executada na branch própria de integração. Isso não altera os gates de implantação nem marca tarefas Multiplayer como concluídas.


## Revalidação da coleção durante a leitura

A comparação final conferia apenas a versão do recibo histórico, mesmo quando uma nova prova de acesso reduzia a janela efetiva. A regressão reproduziu uma coleção devolvida com prazo desatualizado. As duas coleções, adulta e infantil, conservam agora o read model imutável da primeira leitura e comparam autoridade e limites da janela na segunda leitura. Mudança exige uma nova solicitação, sem prolongar a prova antiga. Os 20 testes de coleção, acesso gravado e autorização de curso passaram; o caso novo reprovou antes da correção.

O CI canônico foi iniciado no SHA `62a0ee608` em https://github.com/informach/sistema-zero/actions/runs/47218824819. Está em andamento e não qualifica ainda a integração nem esta correção posterior. A branch de revisão não satisfaz o gate de deploy.


## Correções após a primeira execução de CI

No SHA `62a0ee608`, os tipos completos de Studio e studio-runtime passaram. Members concluiu e encontrou erros de composição, sem esgotar a memória: imports de `alias` e do ator administrativo ausentes, método de ownership redundante no gateway de relatório, fixture de captura com literais alargados e teste de revogação histórica usando a assinatura antiga do serviço Admin. Os imports foram restaurados; ownership continua exclusivamente na porta de publicação com credencial obrigatória. O teste V1 usa o writer histórico para continuar representando uma revogação sem recibo Admin novo. Os dois casos desse ensaio passaram em PostgreSQL descartável, com 11 asserções; nenhum banco compartilhado foi alterado.

O grupo de Multiplayer reportou incompatibilidade de tipos em `node:net.Server.once`. A dependência de tipos Node do pacote foi fixada em `24.19.0`, a mesma linha do runner Node 24, sem trocar as APIs ou usar cast de Server. O lockfile foi regenerado oficialmente; a comparação semântica confirmou somente essa dependência e seu `undici-types`, além da ordenação automática do arquivo. O aceite desse ajuste depende da nova execução Linux. Não houve relaxamento de `skip`, alteração de timeout do CI ou remoção de arquivos da tipagem.

A fronteira do Arquipélago passa a admitir o subcaminho exato `core/creations/content-fingerprint`, cuja implementação já é atravessada pelo teste do barril puro. Não autoriza outros subcaminhos ou dependências da plataforma. O caso do núcleo puro passou localmente. A execução do arquivo inteiro no Windows excedeu o prazo de um scanner e foi interrompida durante a varredura geral; não qualifica o arquivo inteiro.

A suíte de Payments encontrou 17 falhas na composição entre a cerca HTTP durável e a fonte financeira, além de fixtures sem calendário estrito. Uma reserva `IN_FLIGHT` continua impedindo qualquer nova criação. Ela pode agora consultar somente a fonte persistida com o mesmo hash imutável e execução já iniciada, sem adquirir, liberar ou concluir a reserva de outra requisição. Ausência/divergência do recibo permanece bloqueada, mesmo depois do TTL. A falha de INSERT com resultado desconhecido também conserva a cerca. A confirmação de período volta a conferir a referência exata do contrato pai/filho antes da escrita. Os testes antigos reproduziram as falhas; os novos casos negativos cobrem ausência e divergência de recibo nos três métodos.

Verificações desta correção: Payments completo com 801 aprovados, 435 casos de banco pulados e zero falhas; tipos globais de Payments com saída zero. Members: 1.915 testes unitários aprovados, um caso Linux pulado, zero falhas, e 23 testes focados de gateway/Admin aprovados. Os tipos globais dos demais pacotes e a suíte integral continuam dependentes do CI da revisão nova.

As fixtures Efí mantêm separados o horário real da captura e as fronteiras civis do calendário original. A documentação primária de referência é https://dev.efipay.com.br/docs/api-cobrancas/assinatura/ . Nenhuma chamada a um provedor financeiro real foi feita.


## Provas financeiras, HTTP e autoria recompostas

A bateria HTTP de Members passou com 1.363 casos e 57 casos SQL pulados (164 arquivos). Separadamente, os 51 casos de primeira concessão financeira rodaram em PostgreSQL descartável: 317 asserções, nenhuma falha. Eles cobrem contratação, filho inicial, calendário congelado, normalização, inbox/outbox atômicas, disputa entre executores, rollback e exclusão durante a entrega.

A primeira execução da inbox financeira mostrou que o rig Auth ainda aplicava somente o schema anterior à Família, enquanto os repositórios atuais consultam operações de retirada de adulto. O rig passou a usar `migrateAuthDatabase`, o mesmo migrador e índices operacionais oficiais, exclusivamente depois da verificação do ambiente descartável. A migração institucional antiga só atinge vínculos ativos existentes; o banco deste rig nasce vazio. Não foi executado esse migrador em staging ou produção.

A fixture HTTP também entregava o repositório de cartões SQL apenas ao leitor de missões; o novo adaptador HTTP lia outra instância em memória. Agora ambas as entradas recebem o repositório explicitamente fornecido pelo ensaio, sem alterar o serviço de produção. Os dois casos que falharam passaram após as correções. A bateria completa foi repetida com a inbox e os dois grupos de publicação: 67 aprovados, zero pulados, zero falhas, 373 asserções em três arquivos.

Essa prova conserva o limite original do rig: a produção do vínculo legado e das revisões é real, mas não qualifica o novo sujeito V2, consentimentos de Família, admissão de sala ou Multiplayer online. O Hub deste rig continua isolado das políticas parentais completas; isso é uma dependência explícita do aceite novo, nunca uma permissão para omiti-las na composição final.

No workflow de tipos `47222672704`, no SHA `49cad12a1`, Members, identidade/comunidade e financeiro passaram; a parte de interfaces ainda estava em execução neste checkpoint. O CI completo do primeiro SHA continua sem aceite pelos achados já registrados, ainda que seus grupos aprovados forneçam evidência específica.


## Tipos globais, recibo de schema e verificação operacional

No SHA `3b999625a`, todos os quatro grupos globais de tipos do CI `47224163708` passaram, inclusive as duas compilações de Multiplayer com tipos Node 24 diretos. O workflow dedicado `47222672704` também terminou com os quatro grupos aprovados. No primeiro CI, os testes do Estúdio em Chromium, Firefox e WebKit, Community Kids, Molda Cenários, Windows, persistência macOS, imagem Members e kernel passaram; isso não torna verde o resultado geral reprovado pelos achados registrados.

A suíte completa de Multiplayer foi executada pelo guard oficial com PostgreSQL/Redis descartáveis: 356 casos aprovados, um reprovado, 30.093 asserções em 38 arquivos. A única divergência era o recibo histórico de migrations da MP-09. A geração nova usa `bun --no-env-file scripts/multiplayer/schema-receipt.ts`, que cria recursos próprios e delega a leitura a `readMultiplayerSchemaReport`. O recibo histórico `MP-09-banco.json` foi preservado; o recibo da integração é `MP-09-banco-familia-20261203.json`. A comparação semântica confirmou que tabelas, índices, constraints, triggers e journal Multiplayer não mudaram; somente o journal Members passou de 215 para 252 entradas. O teste desse recibo passou em outro banco recém-criado. Os 356 casos e o caso do recibo foram verificados em rodadas complementares; não foi repetida desnecessariamente a prova de capacidade completa de sete minutos.

O CI avançou até a checagem operacional do promotor Python, onde o contrato nativo de `TextDecoder` exige `ignoreBOM`. O leitor comum agora explicita `ignoreBOM: false`, o padrão que já usava, mantendo UTF-8 estrito. O teste de BOM/bytes inválidos e os 16 de transporte passaram. `typecheck:promoter` passou com Node 24 real; os contratos gerados de runtime e cenários 3D continuam conferindo sem regeneração.

A única falha do Biome integral era a formatação de `MP-32-navegador.json`; ela foi normalizada pelo formatador, com igualdade semântica JSON conferida antes/depois. A rodada intermediária de CI foi cancelada após preservar seus resultados e identificar a falha operacional, para não continuar navegadores de um commit que já exigia correção. A próxima rodada canônica deve usar o checkpoint seguinte. Nenhum check foi removido ou afrouxado.

O Biome integral final terminou com saída zero em 22.013 arquivos, sem erros, com 443 avisos e 615 informações. Esses avisos não foram ocultados ou convertidos em critérios de aceite de outras etapas.


## Preflight agrupado dos serviços e da manutenção

Os comandos padrão completos de teste dos serviços foram executados um pacote por vez, sem `.env`. Resultado local por pacote (aprovados/pulados): Core 4.540/0; Catálogo 226/81; Auth 482/712; Hub 311/144; Funil 1.097/105; Gateway 479/2; member-shell 3.311/11; UI 143/0; Família 136/0. Members mantém os resultados separados de unitários e HTTP acima; pagamentos tem 801/435. Casos SQL pulados não foram contados como autorização ou qualificação de banco.

Os dois casos inicialmente reprovados no Core apontavam para o pacote removido `community`. As mesmas asserções de CSP agora carregam o `next.config.ts` real de `familia`, sem ampliar origens, diretivas ou permissões. A suíte completa foi repetida e passou.

A barreira de manutenção do CI encontrou apenas a expectativa de orçamento que não incluía o produtor novo do kernel. A comparação continua exata e passa a exigir também `multiplayer-kernel: 20`. Nenhum prazo de job ou de prova individual mudou. A bateria canônica de manutenção inteira passou: 460 casos, zero falhas, 1.754 asserções em 34 arquivos.

A revisão de referências às migrations encontrou um ensaio que tentava ler o arquivo antigo removido da cadeia ativa. O teste de upgrade histórico agora usa a cópia arquivada idêntica de `0037_provider_source_identity.sql`; os dois casos reais de duplicidade falharam com ENOENT antes e passaram depois, sem apagar as fontes. A suíte inteira de criação financeira em PostgreSQL revelou ainda uma fixture que recriava o provedor falso, mas conservava seu cache de planos SQL entre cenários. O cache passa a ter a mesma duração do provedor da fixture. Os 38 casos SQL passaram, com 306 asserções, inclusive promoção V2, resposta perdida, concorrência, primeira cobrança e histórico. Os serviços de produção não foram flexibilizados.

## Runtime portátil e nova rodada global

O CI `47230019373`, no SHA `bf03b101f`, terminou com duas falhas: a saída portátil desatualizada de Molda Cenários e uma entrada tardia no simulador sob WebKit. Os quatro grupos globais de tipos e os demais jobs passaram, incluindo kernel, Arquipélago, Molda no navegador, Kids, imagem Members, Windows, persistência macOS, extensões Python, Firefox e os três grupos Chromium. O deploy da staging foi pulado pela própria condição de branch. Isso não constitui CI verde nem aceite da integração.

O comando `conferir:runtime` reproduziu a falha portátil no Windows. Na correção anterior dos imports amplos de Core para `creations/content-fingerprint`, os runtimes normal/Pro do Estúdio tinham sido regenerados, mas a saída `molda-cenarios/src/exportar/runtime-three.generated.ts` ainda era anterior. O diagnóstico por build comparou os grafos com imports diretos e amplos, sem alterar as fontes durante a prova; o import direto reduz também a saída portátil em 625 caracteres.

Regeneração exclusiva pelo script oficial `gerar:runtime`: 1.154.124 caracteres, SHA-256 `13d2719fc44eb8769b99ba0fa3ed6928260472270efd4b633533e2239aeb2aa6`. A conferência passou duas vezes no Windows e duas vezes num contêiner Linux com Bun 1.3.11, sem rede, usando fontes e dependências locais somente para leitura. Os primeiros ensaios Linux com junctions do Windows não resolveram dependências; não foram contados como aprovação. O ensaio válido usou mounts reais e links locais efêmeros dentro do contêiner. As três licenças continuam sendo Three, three-mesh-bvh e Zod.

Regressões completas, em processos separados: Molda Cenários Core 457 aprovados/11.288 asserções; motor 339/23.572; editor/exportação 178/1.068; agente 22/186. Nenhuma falha. Não houve mudança manual do minificado, remoção de check ou ajuste de expectativa para ocultar a diferença.

O lote posterior de autoria tipada, `68b2017df`, tem prova própria em [MP-09-10-autoria-v2-contratos.md](MP-09-10-autoria-v2-contratos.md). Seu workflow de tipos `47233884723` terminou com os quatro grupos aprovados, incluindo Members e as interfaces. Isso não substitui a nova execução integral da composição com as correções restantes.

## Continuidade de 04/12

Origem nativa em `2995bbc0d`, com os quatro grupos remotos de tipos aprovados no run `47242082817`. Ledger preparado em `9d031bbcb`, SQL próprio e evidências em [origem](MP-09-10-origem-nativa-20261204.md) e [persistência](MP-09-10-ledger-nativo-20261204.md). Migration Members 0252 aditiva, sem backfill, e inventário SQL atualizado com 253 entradas no journal. O writer operacional v2 continua desligado até seus consumidores reais.

O CI `47236861252` reprovou em Chromium 2 e na bateria SQL de acesso. A abertura assíncrona da fixture Jogo 3D foi reproduzida e corrigida, com prova em [revisão MP-36](MP-36-revisao-modulo-20261204.md). Os achados de capacidade SQL e compra acumulada continuam sob investigação; não há aceite global. O run `47242817986` confere a correção do navegador, mas já apontou uma expectativa de tipo do teste novo, corrigida em `32eb5c638`; esse run não pode ser chamado de verde.

Nova integração de `origin/staging` até `c22dd8c69`: sessão regular do responsável, menu/Admin e filas da Caixa preservados. A referência remota avançou de `77f0dfd48` para `c22dd8c69` enquanto esta worktree era revisada; o segundo parent do merge confirma a inclusão da tela Equipe. Nas próximas integrações, congelar o SHA antes de iniciar o merge, pois as outras worktrees compartilham as referências remotas. Conflitos de documentação conservaram as duas frentes. Os cinco outputs gerados foram refeitos pelos scripts oficiais; os resultados são idênticos aos bytes integrados já conferidos, sem tomar o minificado de outro grafo de fontes. Regressões locais das fronteiras: Core 16/205, Auth 7/41, Members 5/67, Gateway 2/65 e Admin 27/205 (testes/asserções), nenhuma falha. Tipos globais e CI da nova composição continuam obrigatórios.

## Novo checkpoint de integração de 04/12

O remoto `d95c7b757` entrou em `99b5bfaf9`, incluindo as correções de tipos de Equipe e do parser estrutural do Helpdesk. A política temporal por sujeito e geração está em `3f6f6a71c`, com prova em [MP-11 nativa](MP-11-politica-nativa-20261204.md). Os quatro grupos globais de tipos e os navegadores Firefox/WebKit do CI `47251263358` passaram nesse SHA; o resultado integral continuava em execução. Isso não é aceite global da integração posterior.

O Mundo 3D recebeu a correção de resultado único em `227bf9b6c`: os dois casos novos falham na regra anterior e passam após conferir `round-finished` antes e dentro da repetição. O arquivo completo passou com 24 casos/870 asserções; o compilador com seis/26. Ver [resultado terminal](MP-38-resultado-terminal-20261204.md).

A incorporação seguinte congela o remoto em `440e85b59d31c0388c78ce767f9e46036b514065`, com as leituras administrativas de Família. O conflito da migration Payments não foi resolvido escolhendo um journal arbitrariamente: o prefixo remoto de 37 entradas foi preservado e o delta Multiplayer ainda não implantado foi regenerado depois dele. A prova com a ordem antiga deixou sete alterações sem executar; a ordem nova aplicou as 44 entradas, preservou o crédito e passou na reaplicação. Relatório e verificações: [journal financeiro remoto](MP-13-migrations-remoto-20261204.md). Nenhum leitor administrativo foi reutilizado como fonte de licença Multiplayer.

As MP-30 a MP-38 continuam abertas no registro mestre até a composição real com servidor, SDK, direitos e revisão retida. As correções locais e os checks de checkpoints anteriores não substituem esse aceite. Não houve implantação ou escrita em banco compartilhado.

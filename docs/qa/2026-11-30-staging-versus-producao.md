# Staging versus produção — levantamento de 30/11/2026

Fotografia de código, implantações e catálogo; consultas somente leitura realizadas entre 23:38 e 23:55 UTC (20:38–20:55 de Brasília). A staging continuou recebendo trabalho de outra sessão durante a consulta. A última referência incluída neste relatório é `644806e7f`; mudanças posteriores precisam de nova conferência.

**Ainda há funcionalidades técnicas na staging que não estão em produção.** O fechamento anterior CT01–CT05 continua válido para aquelas cinco entregas; ele não representa o encerramento de toda a staging. A fila deve começar pelas correções financeiras e de moderação, pela caixa de colisão do Pinta e pelo bloco de aula do Molda. A nova oferta Famílias continua incompleta. Conteúdo fica depois do código e Arquipélago/LG10 permanece por último.

Este levantamento não publica código, configurações, políticas, cursos ou ofertas. Não executou builds, testes, instalações, renders ou processos pesados locais. As provas citadas são execuções já existentes no GitHub, conferidas por metadados, mais inspeção do código e leitura das APIs dos ambientes. **Implementação presente, prova automatizada e aceite em produção são estados diferentes.**

## 1. O que foi efetivamente comparado

| Camada | Fotografia conferida |
| --- | --- |
| Branch de produção, `main` | `d726d4cd4b6d3e379eab9fb0557f6d479922dfb7` |
| Branch `staging`, fotografia inicial | `a07f19caed22d6b82f563c368d7740e1be80f37e` |
| Branch `staging`, complemento incluído | `644806e7fee58b3480059df5ad1f41c31b5f819f`: gestão administrativa de responsabilidade inicial |
| Aplicações realmente publicadas na staging | Todas as 20 aplicações e o Palco de gravação ainda em `8ad59eadad665cc0a194ee0728ce0b36d4ace8b2`, com deployments `SUCCESS` |
| Produção realmente publicada | Seis aplicações em `d726d4cd`; as demais conservam fontes próprias, discriminadas na seção 7 |
| Catálogo | 297 registros em produção e 304 na staging; paginação completa, sem filtro de público/status |
| Conteúdo detalhado | Árvores de cursos Faísca/Construtor nos dois públicos, Nave e Meu Jeito, sem alterar aulas |
| Ambiente Railway | Produção e staging sem patch pendente; IDs dos deployments novamente conferidos ao final da comparação |

O Git mostra 607 commits exclusivos de staging, 320 de main, 531 commits não merge de staging e 3.558 caminhos diferentes. **Essas contagens não são quantidade de funcionalidades pendentes.** Há commits equivalentes com hashes diferentes, arquivos gerados, documentação, conteúdo e alterações mais recentes que existem somente em produção. Foram reconciliados os caminhos e as fontes por serviço para evitar esse erro.

O CI canônico da staging **realmente implantada** passou em [46367979346](https://github.com/informach/sistema-zero/actions/runs/46367979346), para `8ad59ead`. Isso não aprova os commits posteriores. Para `a07f19ca`, SQL, tipos e interfaces específicos passaram, mas o CI global [46535452180](https://github.com/informach/sistema-zero/actions/runs/46535452180) foi cancelado. No complemento `644806e7`, interfaces passaram em [46539522881](https://github.com/informach/sistema-zero/actions/runs/46539522881) e SQL em [46539522792](https://github.com/informach/sistema-zero/actions/runs/46539522792); tipos estavam em execução e o [CI global](https://github.com/informach/sistema-zero/actions/runs/46539522804) estava pendente. A aprovação específica não comprova implantação nem substitui o CI integrado.

Legenda usada abaixo:

- **Implementada:** os caminhos de código daquele escopo existem, com regressões/provas anteriores. Ainda exige integração e qualificação da candidata exata para produção.
- **Parcial:** falta um caminho funcional ou uma integração concreta. Não tratar como pronta para liberar ao cliente.
- **Preparação:** contratos, persistência ou tela administrativa existem, mas o produto que dependia deles ainda não funciona inteiro.
- **Conteúdo pendente:** ferramentas e materiais podem existir, mas autoria, publicação ou reconciliação editorial impedem considerar a entrega pública concluída.
- **Ambiente:** “publicada” significa código no deployment `8ad59ead`; não significa oferta ativada nem que todo cadastro externo necessário esteja pronto. “Branch” significa código posterior que ainda não chegou ao ambiente.

## 2. Prioridade zero: preservar as entregas de produção na integração

Antes de promover qualquer grupo, preparar uma candidata a partir da produção atual e integrar os deltas selecionados. Uma substituição integral pela árvore da staging retiraria código mais novo de produção e poderia regredir dados de conteúdo.

1. **Preservar CT03 e certificados.** A produção tem o novo fluxo regional nos blocos de aula e arquivos de recuperação/leitura que estão ausentes ou em versões anteriores na staging. A staging publicada também antecede os campos novos dos certificados. Os dois cursos já corrigidos em produção não devem voltar aos valores antigos.
2. **Reconciliar migrações pelo histórico real dos bancos.** Members de produção recebeu a migração de certificados na posição 0177; a linha de staging usa essa posição para controles parentais e chega a outras migrações posteriores. Não copiar `journal`/snapshots ou executar as duas sequências sem plano específico de reconciliação, geração oficial e qualificação remota.
3. **Conservar campanhas.** Funnel e Referrals de produção estão na fonte comercial `5400ea1d`. Os recibos CT03 comprovam preservação de 119 arquivos e acréscimos dos certificados em dois compartilhados. Referrals não tem diferença no próprio pacote entre os deployments comparados. Não reabrir campanhas como se estivessem aguardando promoção.
4. **Conservar variáveis de armazenamento do CT03.** A declaração de variáveis da staging examinada não contém `STUDIO_GALLERY_STORAGE_BASE_URL` e `STUDIO_LESSON_MODEL_STORAGE_BASE_URL`, necessárias à frente mais nova de produção. Conciliar os nomes antes de qualquer aplicação de configuração; esta consulta não leu valores de segredos nem alterou variáveis.
5. **Separar código de catálogo/conteúdo.** Produção está à frente em alguns cursos; não copiar tabelas da staging para produção. Reconciliar cada curso preservando identidade, vídeos, progresso, entregas e certificados.

Esses são requisitos da futura integração; não houve tentativa de merge, migração ou deploy neste levantamento.

## 3. Inventário funcional em ordem de prioridade

A ordem é de preparação/promoção recomendada. Itens da mesma frente compartilham dependências e não devem virar implantações isoladas sem conferir produtores, consumidores e migrações. As partes parciais da nova oferta Famílias permanecem fechadas até o aceite integral P1-21; a prioridade técnica abaixo não altera essa regra.

### A. Correções e funcionalidades de código prioritárias

| Ordem / ID | O que staging acrescenta à produção | Está completa? | Onde está | O que falta para produção |
| --- | --- | --- | --- | --- |
| 1 / SP01 | **Estorno durável e reconciliação de resultado incerto.** Impede nova tentativa de devolução sem saber o resultado anterior; só confirma devolução e evento após resposta comprovada. | **Implementada no escopo de estorno integral corrigido.** O estorno parcial geral da nova oferta ainda está pendente. | Staging publicada; Payments, worker, Efí e Admin. | Extrair a correção com suas migrações, qualificar concorrência/retomada na candidata exata e promover Payments + painel compatível. Não depende de concluir o catálogo familiar. |
| 2 / SP02 | **Proteção da captura entre crédito de troca de plano e estorno.** O mesmo pagamento não pode financiar crédito e ser integralmente devolvido. | **Implementada no escopo antigo de troca.** Não conclui a razão financeira V2. | Staging publicada; Payments e Funnel. | Promover conjuntamente com SP01 e os consumidores do crédito; conferir reservas incertas e gerações antigas. |
| 3 / SP03 | **Troca de plano com cancelamento anterior confirmado e reposição correta de vagas extras.** | **Implementada para o modelo anterior; parcial para a nova oferta.** | Staging publicada; Payments/Funnel/Members e Conta/Planos. | Isolar correções reutilizáveis; qualificar meios de pagamento, cancelamento, fonte da vaga e preservação de acesso. A assinatura familiar final é P1-06 e não está concluída. |
| 4 / SP04 | **Moderação com retorno ao autor e recurso**, com autoridade conferida no mural atual, bloqueio de restauração após deslocamento e ordem consistente de locks. | **Implementada no escopo dos lotes anteriores.** Conteúdo excluído definitivamente não ganha restauração artificial. | Staging publicada; Hub, Admin, shell, Kids/Comunidade. | Integrar Hub + apps, migrations e permissões; repetir casos de contexto/recurso na candidata e conferir a interface publicada. |
| 5 / SP05 | **Correção da caixa de colisão do Pinta ao arredondar.** Evita coordenada + largura/altura exceder 1 e o material ser recusado no jogo. | **Sim, correção pequena com regressão.** | Staging publicada; commit `3df2cb90b`, `spriteHitbox.ts`. | Integrar sobre o Pinta atual de produção, preservando CT03; qualificar exportação/importação. É uma boa entrega isolada após as correções de integridade. |
| 6 / SP06 | **Molda como bloco de aula:** autoria no Admin, modelo inicial, edição, rascunho por perfil/bloco, conta, reabertura, entrega, reenvio, revisão e modelo 3D como vaga de arte do Estúdio. | **Implementada no escopo do bloco e handoff GLB.** Há ensaio de navegador; ainda não existe aceite dessa candidata em produção. | Staging publicada; Core/Molda/Members/Admin/Gateway/shell/apps. | Integrar com o armazenamento CT03 mais novo, qualificar rascunhos, conflitos, entrega e reabertura na conta; depois disponibilizar o bloco. Publicar o curso Minha primeira peça é outra tarefa. |
| 7 / SP07 | **Chaves dos responsáveis:** IA/Zappy, Clube, ranking e sequência, com controles e avisos na área dos pais. | **Parcial para o modelo familiar atual.** O lote antigo funciona, mas a guarda atual, múltiplos responsáveis e consentimentos por finalidade estão em integração. | Lote antigo publicado na staging; novos leitores/comandos na branch. | Concluir P1-02/03 e a autorização canônica em cada consumidor; conferir que financiador não ganha automaticamente autoridade parental. |
| 8 / SP08 | **Tempo de uso e limite diário**, relógio por perfil entre abas e jogos do Mural. | **Implementada com limite de escopo; adaptação familiar parcial.** O bloqueio é da interface e não uma proibição universal de toda rota; preserva salvamento. O jogo Arquipélago tem relógio próprio. | Staging publicada; Members/shell/Kids. | Integrar a guarda atual e políticas por contexto; qualificar duas abas, retomada, expiração e continuidade de salvamento. Não anunciar controle global de aparelhos. |
| 9 / SP09 | **Sequência sem venda de protetores**, sem mensagem de perda como ameaça; preferência dos pais controla exibição. | **Implementada para a regra anterior.** XP, moedas e conquistas anteriores são preservados; protetores históricos não são apagados. | Staging publicada; Members e aula/Kids. | Integrar com os controles atuais e conferir migração/apresentação. Não alterar direitos adquiridos para esconder a implementação antiga. |
| 10 / SP10 | **Marcação de habilidades nas aulas, mapa dos responsáveis e relatório/cobertura no Admin.** | **Código implementado no escopo de prática; entrega pedagógica parcial.** Não certifica domínio nem diagnóstico; depende de marcação e curadoria do conteúdo real. | Staging publicada; Core/Members/Admin/Kids/shell. | Conferir evidência por parte concluída, origem dos dados e cobertura editorial; adaptar ao contexto da nova biblioteca quando existir. |

**Evidência da prioridade financeira:** a fonte realmente implantada de Payments é `8e24c452`; seu `refund-payment.service.ts` ainda usa o claim otimista anterior sem a operação durável de reserva/reconciliação. O pacote Payments em `main d726d4cd` também não contém a correção. O defeito herdado e os casos corrigidos estão documentados nos achados 009/011 da [revisão dos lotes 1–19](https://github.com/informach/sistema-zero/blob/644806e7fee58b3480059df5ad1f41c31b5f819f/docs/familias-e-escolas/revisao-staging-fase1/relatorio.md). A constatação é de código; esta auditoria não procurou nem afirmou ocorrência de devolução duplicada em clientes reais.

**Evidência do Molda:** commits `76f6c87ce`, `71542e817`, `1336eadb2`, revisões `52d101474`/`423fc35eb`/`93c389220`, testes de loja/conta/conflitos/entrega e [ensaio 46270468331](https://github.com/informach/sistema-zero/actions/runs/46270468331). A conversão reaproveita `exportLoadedSceneForStudio` e seus tetos. Isso não comprova suporte de qualquer modelo em todo runtime JavaScript/Python; os destinos prometidos e a distribuição exata precisam acompanhar a futura qualificação.

### B. Família nova: fundações presentes, fluxo completo ainda aberto

| Ordem / ID | Funcionalidade | Está completa? | Onde está | Pendência concreta |
| --- | --- | --- | --- | --- |
| 11 / SP11 | **Família durável, responsáveis, permissões de guarda, convites e migração de identidade por coorte.** | **Parcial — P1-02 ativa.** | Fundação publicada na staging; endurecimento de sessões, leitores e comandos posteriores na branch. | Fechar criação/admissão canônica, todos os escritores/leitores, arquivamento/exclusão e transferência manual. CLI de migração preparada não comprova backfill executado. |
| 12 / SP12 | **Aparelho de estudo vinculado à família, autorização pela guarda atual e autoedição pelo aluno.** | **Parcial como fluxo integral.** Autoedição já tem backend/BFF e montagem da tela Kids na branch; não está implantada. | Fundação de estudo no ambiente; autoedição e integrações novas na branch. | Qualificação integrada e rollout coordenado do produtor Auth antes dos consumidores; demais ações de perfil e desligamento de autorizações continuam no escopo P1-02. Produção já permite apelido pelo fluxo CT01; a diferença aqui é a autoridade de estudo nova. |
| 13 / SP13 | **Consentimentos versionados por finalidade/contexto, gestão no Admin e decisão de cada responsável.** | **Parcial.** Ledger e políticas existem; cartão/BFF parental e transporte foram preparados, sem montagem completa nem aplicação em todos os consumidores. | Backend inicial publicado; gestão Admin e preparação parental na branch. | Registrar rotas e telas públicas com guarda atual; aplicar gates reais de IA/publicação/mídia; revisar e publicar os textos operacionais adequados. Não presumir aceite por plano ou parentesco financeiro. |
| 14 / SP14 | **Aferição etária por finalidade e revisão humana no Admin.** | **Parcial.** Política, persistência, serviços, API e UI de revisão existem; não concluem admissão. | Somente branch, depois de `8ad59ead`. | Ligar declaração pelo responsável real, consumidores, regularização e admissão. Tabelas novas ainda ausentes nos ambientes nos preflights registrados; políticas operacionais não foram publicadas. |
| 15 / SP15 | **Política própria de responsabilidade inicial e gestão no Admin.** | **Parcial.** Backend e Console preparados; declaração real no cadastro não foi integrada. | Backend `a07f19ca` e Console `644806e7`, somente branch. | Qualificar o complemento, integrar texto/aceite com família, ator, perfil e revisão reais, base da guarda e idade separada. Não ativar criação/backfill por existir formulário administrativo. |
| 16 / SP16 | **Admissão e reserva de capacidade por fonte efetiva.** | **Preparação.** Repositório/serviço Members e transporte Auth existem, sem ligação completa à composição e ao worker de admissão. | Somente branch, `90dd48120`/`09134fef0`. | Integrar DI, intenção durável/worker, fontes, retomada e disputas de última vaga; fechar o percurso com P1-02/03. |
| 17 / SP17 | **Direitos positivos, contexto e continuidade restrita do trabalho.** | **Parcial — P1-03.** Contratos, decisões puras e persistência existem. | Fundação na staging publicada; integração preservada na branch. | Compor consumidores Members, substituir gates pertinentes, ligar worker/continuidade e provar negações/fonte atual. Schemas e SQL não representam acesso completo liberado. |
| 18 / SP18 | **Preços versionados, catálogo familiar, cotações e painel de preparação.** | **Parcial — P1-04.** Revisões/cotações/reservas e tela de rascunho existem; nova oferta comercial não foi ativada. | Backend na staging publicada; tela e complementos na branch. | Fechar aprovação de preço/composição e checkout/fulfillment da nova oferta. `FAMILY_COMMERCE_ENABLED` tem padrão desligado no código; esta consulta não inferiu o valor remoto a partir desse padrão. |
| 19 / SP19 | **Catálogo, compra, código, Conta/Planos e páginas comerciais do modelo familiar anterior.** | **Implementadas no escopo antigo; incompletas/superadas para a nova oferta.** | Staging publicada; Funnel, Payments, Members, Auth, apps. | Reaproveitar mecanismos, concluir P1-05/06/07/08/09/18 e revisar promessa, preços, fiscal e benefícios. Não publicar a copy antiga como se fosse a oferta nova. |

O registro oficial [execucao.json](https://github.com/informach/sistema-zero/blob/644806e7fee58b3480059df5ad1f41c31b5f819f/docs/implantacao/fase-1/execucao.json) informa **`releaseState: not_released`**, **1 etapa concluída**, **4 parciais** e **16 pendentes**. A etapa ativa é **P1-02**. P1-03/04/10 conservam trabalhos parciais anteriores; isso não autoriza abrir várias etapas em paralelo. A conclusão dos lotes antigos 1–19 não conclui a nova fase 1.

### C. Instituições e infraestrutura de aprendizagem preservadas para fases posteriores

| Ordem / ID | Funcionalidade | Está completa? | Onde está | Pendência concreta |
| --- | --- | --- | --- | --- |
| 20 / SP20 | **Serviço Institutions**, organizações, equipe, isolamento de banco/RLS, vínculos e claims no Auth. | **Base implementada e corrigida; produto institucional incompleto.** | Serviço existe somente na staging publicada. | Infraestrutura produtiva, segredo/origens, protocolo de preparo/confirmação/retirada, migrações e aceite integrado. A família F1 precisa funcionar sem depender desse serviço. |
| 21 / SP21 | **Admin de instituições, convites, aceite e inscrição por código.** | **Implementados para a proposta anterior; parciais para F2/F3.** | Staging publicada; Admin/Auth/Institutions/Funnel/Kids/Comunidade. | Qualificar ponta a ponta papéis, revogação, autoridade nominal por criança, e-mails e regras comerciais finais. Não substituir guarda por vínculo institucional. |
| 22 / SP22 | **Cortesias institucionais, contagem, concessões e avisos de encerramento.** | **Implementadas para a regra anterior; não equivalem a bolsas próprias SZ.** | Staging publicada. | Inventariar concessões reais, confirmar regra e operação da futura fase; não ativar automaticamente a proporção antiga nem vender benefício ainda indefinido. |
| 23 / SP23 | **Mural isolado de cada instituição**, participação, deslocamento de publicação e moderação. | **Implementado no escopo antigo, com correções de contexto.** | Staging publicada; Hub/Institutions/Members/Auth/apps. | Serviço e vínculos em produção, gates atuais e aceite de isolamento entre instituições. Depende de SP20/21 e SP04; não é o Mural geral que já existe em produção. |
| 24 / SP24 | **Conjuntos de aulas, evidências, tarefas e planos**, com Admin e motor institucional. | **Parcial como experiência final.** Administração, APIs, agregação e início de acompanhamento existem; não há toda a futura biblioteca/player nem a gestão escolar completa. | Staging publicada. | Curadoria, tentativa/contexto, entrega/progresso e interfaces finais por público; conservar correção que trata evidência ausente como não aprovada. |
| 25 / SP25 | **Portal institucional**, pessoas, convites, inscrições, planos, acompanhamento e suporte de leitura. | **Implementado no escopo inicial do lote 19; incompleto como produto completo.** | Staging publicada, rota `/instituicao`. | F2/F3: salas/turmas, comunicação, formação, políticas de dispositivos e demais fluxos previstos; não confundir portal inicial com todo o produto escolar/clínico. |
| 26 / SP26 | **Templates de mensagem** de troca de plano, fim de plano por código, convite de equipe/cortesia e encerramento. | **Templates implementados; operação externa não comprovada nesta auditoria.** | Fonte/seed na staging publicada; quatro caminhos diferentes no próprio pacote Messaging. | Conferir seed realmente aplicado, eventos produtores e entrega nos ambientes. A presença do template no repositório não prova e-mail enviado/entregue. |
| 27 / SP27 | **Contratos centrais de bibliotecas Escolar e Autonomia e Convivência.** | **Somente preparação — P1-10 parcial.** | Contratos na branch `8baf13871`, posteriores ao ambiente publicado. | Persistência, arquivos imutáveis, qualificador nativo/editorial, licenças, APIs, revisão/publicação/retirada, editor, player e conteúdo. Rascunhos estacionados apenas localmente não contam como staging integrada. |

As fundações de SP20–26 podem ser preservadas no código, com os limites de acesso apropriados; não são motivo para antecipar a estreia institucional. O plano vigente posiciona instituições nas fases futuras e exige a oferta familiar independente.

### D. Conteúdo e componentes específicos de cursos — fase final

| Ordem / ID | Diferença | Está completa? | O que falta |
| --- | --- | --- | --- |
| 28 / SP28 | **Cenas e quizzes novos** para Meu Jeito e Poderes do Construtor; objetivos, caderno, arte/modelos e projetos por etapa. | **Código e materiais amplos presentes; entrega pública incompleta.** Muitas cenas já estão no deployment da staging; a revisão final de Meu Jeito está somente na branch. | Integrar componentes compatíveis, conferir fonte/manifestações/arquivos/vídeos e importar/publicar curso a curso. Código de cena não prova aula publicada. |
| 29 / SP29 | **Moedas no caminho, Kids:** staging publicada, 2/2 aulas; produção em rascunho, 0/1. | **Publicado na staging; aceite editorial e promoção de conteúdo ainda pendentes.** | Reconciliar revisão de duas aulas, animação, materiais, vídeos e posição na Jornada. A versão adulta continua em rascunho 0/1 nos dois ambientes. Não duplicar o curso. |
| 30 / SP30 | **Meu primeiro desenho no Pinta.** | **Conteúdo pendente:** rascunho 0/1 nos dois públicos e ambientes. | Concluir revisão/vídeo/atividade, usar o fluxo CT03 já publicado e publicar quando pronto. Não é uma funcionalidade técnica ausente da produção. |
| 31 / SP31 | **Reescrita de O Jogo do Meu Jeito** no padrão atual do Construtor, oito aulas e cenas novas na autoria. | **Conteúdo pendente de reconciliação/publicação.** O Admin da staging ainda tem 1/1 publicada; produção já tem 9/9 de sua versão atual. | Comparar a nova autoria com os cursos existentes, preservar identidade/progresso e definir migração editorial. Jamais trocar automaticamente as nove aulas de produção pelo registro antigo da staging. |
| 32 / SP32 | **Construtor:** Nave Contra Asteroides, Patrulha Espacial, Estação de Reciclagem, Minha primeira peça, A Tartaruga e cinco Poderes. | **Materiais preparados em graus diferentes; conjunto não concluído como publicação.** | Ver a tabela de catálogo abaixo. Há fontes novas de duas aulas onde o cadastro ainda tem uma; revisar gravações, manifestos, assets, títulos e publicação nos dois públicos. |
| 33 / SP33 | **Faísca:** divisões/revisões de Moedas, Ponte, Símbolos, Cabana e ajustes de cenas/materiais. | **Conteúdo/editorial parcial.** Parte dos títulos de autoria não coincide com o cadastro atual. | Reconciliar nomes/IDs antes de importar. Farol e Jardim já publicados não são novas entregas de staging; promover somente revisões comprovadas e finalizadas. |

**Última entrega, fora da fila de promoção automática: LG10 — Arquipélago V2.** Continua aguardando construção e prontidão do mundo por decisão da usuária. O pacote do cliente Arquipélago não apresenta um novo motor exclusivo de staging no delta examinado; o delta da API envolve travas/degrau familiar e repertório. Código existente do editor da casa ou da API não comprova mundo V2 pronto. Preservar progresso, casa e itens na futura integração. Não antecipar pela ordem numérica de uma tarefa P1.

## 4. Situação real dos cursos consultados

“0/2” significa zero aulas publicadas entre duas cadastradas; não mede prontidão editorial, funcionamento de vídeos ou existência de uma versão mais nova na pasta de autoria. A tabela Kids abaixo foi lida no Admin dos dois ambientes; os espelhos adultos foram conferidos separadamente.

| Curso / versão Kids | Staging | Produção | Interpretação |
| --- | --- | --- | --- |
| Moedas no caminho | Publicado, **2/2** | Rascunho, **0/1** | Única diferença de status entre os slugs comuns de todo o catálogo. Publicação/adaptação de conteúdo pendente em produção. |
| Meu primeiro desenho no Pinta | Rascunho, 0/1 | Rascunho, 0/1 | Não pronto para publicar só por deploy. |
| O Jogo do Meu Jeito | Publicado, **1/1** | Publicado, **9/9** | Produção mais completa no cadastro atual; autoria nova não está reconciliada. |
| Nave Contra Asteroides | Publicado, **7/7** | Publicado, **10/10** | Produção mais completa no cadastro atual. O modelo arquivado de produção é outro registro, 0/9. |
| Patrulha Espacial | Rascunho, 0/5 | Rascunho, 0/5 | Há materiais/código novos, mas não publicação. |
| A Estação de Reciclagem | Rascunho, 0/2 | Rascunho, 0/2 | Conteúdo ainda não publicado. |
| Minha primeira peça | Rascunho, **0/1** | Rascunho, **0/1** | Nova autoria prevê duas aulas; cadastro não acompanha. Também depende do bloco Molda SP06. |
| A Tartaruga | Rascunho, **0/1** | Rascunho, **0/1** | Nova autoria prevê duas aulas; cadastro não acompanha. |
| Escudo temporário | Rascunho, **0/1** | Rascunho, **0/1** | Fonte nova dos Poderes precisa ser reconciliada. |
| Tiro triplo | Rascunho, **0/1** | Rascunho, **0/1** | Fonte nova dos Poderes precisa ser reconciliada. |
| Inimigo que atira | Rascunho, 0/2 | Rascunho, 0/2 | Conteúdo pendente. |
| Chefão com resistência | Rascunho, 0/2 | Rascunho, 0/2 | Conteúdo pendente. |
| Troca de arma | Rascunho, 0/2 | Rascunho, 0/2 | Conteúdo pendente. |
| A porta fica aberta por um tempo | Rascunho, 0/1 | Rascunho, 0/1 | Conferir relação com nova autoria, sem criar duplicata. |
| Duas peças para abrir | Rascunho, 0/1 | Rascunho, 0/1 | Conferir relação com nova autoria, sem criar duplicata. |
| A sequência dos símbolos | Rascunho, 0/1 | Rascunho, 0/1 | Conferir relação com nova autoria, sem criar duplicata. |
| Nave animada | Rascunho, 0/2 | Rascunho, 0/2 | Conteúdo de maestria ainda não publicado. |
| A Ilha do Farol | Publicado, 3/3 | Publicado, 3/3 | Já em produção, inclusive no adulto. |
| O Jardim Secreto | Publicado, 2/2 | Publicado, 2/2 | Já em produção, inclusive no adulto. |

Nos espelhos adultos: Moedas, Pinta, Tartaruga, Minha primeira peça, os Poderes e Patrulha/Estação continuam em rascunho em ambos os ambientes. Nave está em rascunho 0/9 e Meu Jeito 0/1 em ambos; não confundir isso com a versão Kids já publicada.

O catálogo completo contém **283 rascunhos nos dois ambientes**. Produção tem 13 publicados e 1 arquivado; staging tem 15 publicados e 6 arquivados. Há oito slugs exclusivos da staging, todos de QA (um publicado, um rascunho e seis arquivados), e um exclusivo de produção, o modelo arquivado da Nave. Os oito registros de teste **não são cursos a promover**. As diferenças de títulos/datas, isoladamente, não foram tratadas como nova funcionalidade.

## 5. O que ainda falta na nova fase 1 de Famílias

Esta tabela não inventaria como “já existente na staging” o que só está planejado. Ela registra as lacunas para responder se a funcionalidade maior está completa. A fonte é o controle oficial da outra sessão, preservado sem alteração.

| Etapa | Situação | O que esse estado significa |
| --- | --- | --- |
| P1-01 — baseline, contratos e transições | **Concluída** | Preparação/revisão técnica encerrada; não é oferta pública pronta. |
| P1-02 — família, responsáveis e admissão | **Parcial, etapa ativa** | SP11–16; falta fechar o percurso e migração operacional. |
| P1-03 — direitos positivos/contexto | **Parcial preservada** | SP17; faltam consumidores e continuidade integrada. |
| P1-04 — preços/catálogo/cotações | **Parcial preservada** | SP18; não conclui compra/entrega. |
| P1-05 — checkout misto e entrega idempotente | **Pendente** | Contratos de snapshot existem; fluxo novo completo ainda não. |
| P1-06 — assinatura/extras/trocas/inadimplência | **Pendente** | Mecanismos antigos não equivalem ao modelo final. |
| P1-07 — crédito e estorno parcial durável | **Pendente** | SP01/02 corrigem o escopo anterior; não entregam esta razão geral. |
| P1-08 — fiscal por financiamento/tomador | **Pendente** | Não há implementação nova no próprio pacote Fiscal no delta implantado. |
| P1-09 — bolsas próprias SZ | **Pendente** | Cortesia institucional não substitui o programa próprio. |
| P1-10 — autoria/publicação de bibliotecas | **Parcial preservada** | Contratos SP27; persistência/editor/player/publicação não completos. |
| P1-11 — player de atividades e Jornada contextual | **Pendente** | O player atual de cursos não comprova este novo fluxo. |
| P1-12 — salvar/executar/importar com consentimento | **Pendente** | Ferramentas já operacionais não substituem o contexto e os gates novos. |
| P1-13 — ferramentas livres e fronteiras do jogo | **Pendente no modelo novo** | Conservar ferramentas já em produção; Arquipélago continua por último nesta fila. |
| P1-14 — ajuda, recados e moderação SZ | **Pendente no modelo novo** | Reaproveitar SP04; suporte pedagógico/familiar completo ainda não. |
| P1-15 — montador/player de oficinas oficiais | **Pendente** | Não confundir com bloco Molda ou Palco interno. |
| P1-16 — ingressos/confirmação/grupos oficiais | **Pendente** | Produto ainda a implementar. |
| P1-17 — mídia/supervisão/gravação/limites | **Pendente** | Gravador existente não conclui a mídia da nova oferta. |
| P1-18 — oferta/compra/área dos responsáveis | **Pendente** | Não ativar a nova promessa comercial. |
| P1-19 — conteúdo vendido às famílias | **Pendente** | Depende de elaboração, revisão e publicação de conteúdo. |
| P1-20 — migração/controles/privacidade/operação | **Pendente** | Scripts e tabelas preparados não comprovam conversão e aceite. |
| P1-21 — homologação e implantação integral | **Pendente** | Nenhuma liberação pública da nova oferta antes deste gate e seus aceites. |

## 6. Itens que não são novas pendências de produção

| Item | Resultado da reconciliação |
| --- | --- |
| LG01/02/04/05/06/07/08 | Já promovidas, conforme recibos do plano. Não repetir por diferença de hash. Molda Cenários aberto aos alunos elegíveis é diferente do bloco de aula SP06. |
| LG09 | Qualificação simulada encerrada para os exemplos atuais. Não é uma funcionalidade aguardando deploy nem uma certificação de aparelhos físicos. |
| CT01–CT05 | Concluídas em produção no recorte técnico original, inclusive CT03 regional nas aulas e CT04/05 para equipe. A mudança SP12 é uma nova autoridade de estudo, além do apelido já publicado. |
| Certificados de Frustrações e Vilão | Código e ajustes produtivos concluídos; 1h e 2h respectivamente. Staging está atrasada e aguarda espelhamento compatível, não o contrário. |
| Campanhas/embaixadores/origem de vendas | Já em produção; preservar fonte comercial. Referrals tem zero caminhos próprios diferentes no comparativo dos deployments. |
| Avatar, cabine de fotos, quarto e modo de construção | Não há delta próprio desses pacotes na comparação atual de branches. Commits antigos exclusivos de staging não bastam para classificá-los como ausentes em produção. |
| Marketing, marketing-app, Helpdesk, helpdesk-app, Fiscal e live-recorder | Zero diferenças no próprio pacote entre os deployments comparados. As fontes antigas não indicam, sozinhas, funcionalidades ausentes. Dependências compartilhadas continuam exigindo seleção/qualificação quando houver futura integração. |
| Studio-runtime | As duas diferenças de caminho são scripts/provas de qualificação; não representam outro executor novo a lançar. Python continua com a distribuição única já promovida. |
| Palco de gravação | Serviço interno existe só na staging, com melhorias de enquadramento, reabertura de folha/paleta e apontamento de objetivo. Isso é intencional; não consta como produto infantil aguardando estreia em produção. |
| Histórico local/cache/ícone alternativo/fallback hospedado | Limites aceitos; não transformar em funcionalidades incompletas sem mudança de requisito. |

## 7. Cobertura por serviço realmente implantado

“Caminhos próprios diferentes” inclui testes, configuração e documentos internos do pacote; não mede funcionalidades. A comparação é deployment de produção versus deployment de staging `8ad59ead`, e não somente branches. A coluna não examina equivalência de todas as dependências compartilhadas.

| Serviço | Fonte de produção | Caminhos próprios diferentes para staging publicada | Classificação |
| --- | --- | ---: | --- |
| api-gateway | `d726d4cd` | 23 | Contratos/roteamento familiar e Molda; preservar CT03 mais novo. |
| members | `d726d4cd` | 260 | Controles, tempo, habilidades, Molda, instituições, direitos; produção tem avanços CT03 ausentes em staging. |
| auth | `d726d4cd` | 93 | Identidade/guarda/consentimentos e vínculos. A branch tem novos avanços ainda não implantados. |
| community-kids | `d726d4cd` | 161 | Interfaces familiares, tempo, habilidades, instituição, aula/cenas. |
| community | `d726d4cd` | 76 | Portal/código institucional, aula/cenas, moderação. |
| admin | `d726d4cd` | 146 | Instituições, habilidades, Molda e interfaces. Políticas novas posteriores são apenas branch. |
| payments | `8e24c452` | 53 | Prioridade financeira SP01–03. |
| catalog | `8e24c452` | 39 | Preço/cotação/catálogo familiar. |
| messaging | `8e24c452` | 4 | Templates/seed/testes. |
| funnel | `5400ea1d` | 77 | Compra/código/planos/copy familiar; campanhas preservadas. |
| referrals | `5400ea1d` | 0 | Sem nova funcionalidade própria a promover. |
| hub | `7fe1073a` | 84 | Moderação/recursos/murais institucionais. |
| arquipelago-api | `6b102721` | 17 | Degrau/acesso familiar/repertório; não comprova V2 pronto. |
| institutions | Ausente | Serviço novo | Somente staging; base institucional futura. |
| palco-gravacao | Ausente | Serviço interno | Intencionalmente somente staging. |
| fiscal | `b4690f70` | 0 | Sem delta próprio. |
| marketing | `b4690f70` | 0 | Sem delta próprio. |
| marketing-app | `b4690f70` | 0 | Sem delta próprio. |
| helpdesk | `b4690f70` | 0 | Sem delta próprio. |
| helpdesk-app | `b4690f70` | 0 | Sem delta próprio. |
| live-recorder | `e3ebe7ef` | 0 | Sem delta próprio. |

Foram inventariados também Core, member-shell, Pinta, Molda, Studio, UI, contratos compartilhados, manifests, scripts, workflows e registros de migração. As diferenças desses pacotes foram atribuídas às frentes acima; arquivos gerados de modelos/cursos não foram contados como dezenas de funcionalidades independentes. Postgres e Evolution são recursos de infraestrutura existentes, não diferenças funcionais do produto neste recorte.

## 8. Próximo trabalho recomendado e critérios de saída

1. Preparar a reconciliação de fontes/migrações/configuração, preservando CT03, certificados, campanhas e os cursos produtivos. Não fazer merge/deploy integral de staging.
2. Preparar uma candidata restrita às correções financeiras SP01–03 e ao painel compatível; qualificar estorno, crédito, cancelamento e retomada em workflows. Promover somente depois dos gates da candidata exata e da validação operacional necessária.
3. Promover SP04/05 e o bloco Molda SP06 em grupos compatíveis, com testes remotos e aceite publicado. Essas entregas não precisam esperar criação de cursos ou do mundo Arquipélago.
4. A frente responsável continua P1-02 até encerrá-la; depois retoma as etapas da fase 1 na ordem oficial. Preservar as fundações institucionais para fases futuras. Uma tela administrativa nova não autoriza liberar a oferta familiar parcial.
5. Após o código, reconciliar e publicar cursos individualmente, começando pelo conteúdo pronto, sem copiar bancos. **LG03 e conteúdo no final; LG10/Arquipélago por último.**

Cada promoção deve comprovar criar/editar, guardar, reabrir e continuar no destino prometido, além dos casos de falha pertinentes. Deve terminar com o caminho novo integralmente ativo e preservar apenas os leitores/recuperadores históricos necessários aos dados existentes.

As [evidências estruturadas](staging-producao-2026-11-30/evidencias.json) guardam referências, fontes/deployments, diferenças por pacote, resumo do catálogo e árvores consultadas. Não contêm tokens, variáveis secretas ou dados de alunos. O cache local mantém as listagens completas usadas para o cruzamento. Esta auditoria cobre código, fontes publicadas e os dados de cursos lidos; não substitui uma nova homologação ponta a ponta de cada produto, pagamento real, entrega de e-mail, operação de mídia ou ensaio em aparelhos físicos.

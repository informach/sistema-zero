# Revisão dos lotes 1–19 e preparação da nova fase 1

**Escopo:** revisão do código dos dezenove lotes da proposta anterior, correção dos achados comprovados e levantamento para a fase 1 familiar completa. **Ambiente:** staging; nenhuma promoção de produção ou cobrança real faz parte desta revisão. **Estado desta edição:** os 13 achados de código, infraestrutura e QA estão corrigidos e integrados na staging; os quatro grupos de tipos passaram no GitHub. A aprovação do CI global e da implantação deve ser conferida no workflow canônico. As evidências abaixo distinguem essas verificações.

## Parecer

A implementação anterior tem bases aproveitáveis de controles parentais, tempo, marcação de habilidades, cobrança, isolamento institucional, moderação e evidências de aulas. A revisão encontrou dez problemas comportamentais comprovados, uma incompatibilidade de contrato de tipos, uma falha de controle da implantação e um defeito de escopo do verificador de texto público. Os casos mais importantes envolvem autoridade institucional após falha de comunicação, devolução de dinheiro, conservação de uma captura entre crédito e estorno e troca de contexto de uma publicação.

A nova proposta não pode ser entregue simplesmente executando os treze lotes restantes do plano antigo. Ela muda a identidade familiar, a autorização, o licenciamento modular, o modelo de biblioteca e o pedido financeiro. O [levantamento por tarefa](levantamento-fase1.md) e o [leitor visual](index.html) especificam esse delta para todas as 21 tarefas da fase 1. O código institucional corrigido pode ser conservado para as fases 2 e 3, sem virar dependência do produto familiar.

## Base examinada e preservação do trabalho concorrente

- Entrada inicial: staging remota `53c465612ee05e99210efdec484ad94c05be6c88`, com alterações locais dos lotes 18/19 fotografadas antes da revisão.
- Após a informação da direção sobre as correções da outra frente, a base foi reconciliada com os commits oficiais `618c2ce37da4d6d14b35868c06c35f2e64b9d2b5` e `becc5f75f6099e5795555d1204afce04ca7bf6c6`. A igualdade da árvore com essa staging foi conferida antes de aplicar as correções da revisão.
- Atualização posterior incorporada: `a6ac0178fea00254c57fc3c69c2173152eec8ee3`, preservando as mudanças editoriais de O Jogo do Meu Jeito e da importação de galeria. Essas mudanças são de outra frente e não são apresentadas como autoria desta revisão.
- A análise/correção ocorreu em checkout isolado, preservando arquivos e alterações sem commit do workspace compartilhado. A integração usa a staging canônica; não há PR nem promoção da main nesta tarefa.
- O inventário reproduzível está em [inventario-lotes.json](inventario-lotes.json): 19 lotes e 889 caminhos únicos identificados por seus commits de funcionalidade, ajustes e documentação. O número inclui testes/configuração/documentos e não significa 889 arquivos lidos integralmente. Os módulos centrais foram examinados integralmente; os demais passaram por triagem de dependências, contratos, mudanças e testes.

As regras comerciais antigas foram usadas para entender o que cada lote pretendia entregar. Diferença deliberada em relação à nova proposta foi registrada como trabalho futuro; não foi rotulada automaticamente como bug da implementação anterior. O problema 009 é herdado da main e aparece aqui por afetar a integridade financeira dos fluxos revisados.

A consulta final de `origin/main` encontrou `f45209fca800525e6e819ce1102ead68dc14278d`, posterior à referência original `7fe1073a8`. A [comparação detalhada](atualizacao-main.md) registrou 27 caminhos alterados: 21 já equivalentes à staging e 6 diferenças de registro de configuração/documentação. Os arquivos de execução observados já coincidem. P1-01 deve consolidar os registros preservando as duas frentes e renovar a fotografia antes da implementação; o plano histórico não foi reescrito e nenhuma promoção de produção foi feita.

## Achados e correções

| ID | Gravidade | Situação comprovada | Correção implementada e prova exigida |
| --- | --- | --- | --- |
| 001 | Crítica | Aceite grava vínculo ativo no Auth; convite é cancelado antes da confirmação local; compensação falha e deixa autoridade órfã, inclusive em novos tokens. | Protocolo versionado por fonte, preparo sem autoridade, confirmação canônica antes de ativar, tombstones, agregação de fontes e fila durável/reconciliador. Testes de recibo perdido, retirada 503, reinício, replay e concorrência no PostgreSQL. |
| 002 | Alta | Cancelamento antigo chega a failed após 48 h; o direito local expira mas a assinatura anterior pode continuar ativa; nova recorrência era permitida. | Confirmar a assinatura de origem persistida: apenas CANCELED/EXPIRED autoriza seguir, com transição condicional. ACTIVE e resultado desconhecido bloqueiam a nova cobrança. |
| 003 | Média | Vaga extra calculada por contagem não permite substituir vaga 1 expirada quando vaga 2 continua ativa; claim de produto/checkout rotacionado agrava o erro. | Resolver ocupação por slot e fonte financeira durável, com consulta SQL por conta/chaves e legado extra comprovado. Revalidar prova sob lock; resultado desconhecido conserva ocupação. Testes de reposição, concorrência, isolamento e ausência de leitura N+1 de produtos alheios. |
| 004 | Alta | Equipe autoriza ocultar no mural A; post muda para B; escrita por ID afeta B com autoridade antiga. | Cerca atômica por canal/espaço/instituição dentro da transação de mutação, aplicada também às interações correlatas. Teste com barreira e PostgreSQL real. |
| 005 | Alta | Comentário já moderado antes de mudar mural podia voltar ao ar por recurso no contexto novo. | Proveniência/deslocamento separado da decisão de moderação; movedAt bloqueia restauração, inclusive após exclusão do canal de origem. Backfill conservador sem inventar origem histórica; preserva motivo/recurso e legado legítimo. |
| 006 | Média | Mover post trava post → comentários; aprovar comentário travava comentário → post, formando ciclo de deadlock. | Uma ordem de locks nos caminhos correlatos: conta/reserva quando aplicável → post → comentários → interações. Prova determinística de concorrência, sem sleep como correção. |
| 007 | Média | bool_and ignora NULL: item sem passed podia ser agregado como aprovado ao lado de item true. | coalesce por item torna ausência/nulo falsos; preserva true textual aceito pelo contrato legado. Prova com SQL real e combinações incompletas. |
| 008 | Média | Trocar a criança de uma inscrição conservava autorização nominal da anterior. | Prévia nominal da criança escolhida, aceite de versão/contexto exatos e histórico imutável da decisão. BFF/Kids atualizados; SQL comprova decisão anterior preservada e alteração recusada. |
| 009 | Crítica, herdada | Pedidos concorrentes ou timeout podiam repetir refund; PROCESSING era tratado como devolvido e podia emitir payment.refunded antes da confirmação. | Operação integral com execução e fonte/valor duráveis no mesmo CAS antes do efeito, reserva em UNKNOWN, reconciliação só por consulta e evento/outbox após confirmação. Resposta de cartão estrita; JSON reservado protegido; worker avança diante de registro ilegível; painel consulta após incerteza e acompanha o resultado. |
| 010 | Média | CI do lote 19 falha em TS2353: testes passam claims completas para tipo parcial do cartão; build/E2E nem iniciam. | Entrada utiliza InstitutionLinkClaim canônica, sem casts nem enfraquecimento do teste. Teste focado local e build/E2E do CI são as provas distintas. |
| 011 | Alta | Uma captura podia financiar crédito da troca e ser integralmente estornada; filtrar a cotação não resolveria a concorrência. | O comando existente de assinatura carrega fonte tipada e congelada. Reserva e execução do crédito disputam o mesmo Payment/CAS do refund, com destino/geração fixos. UNKNOWN conserva a reserva; reversão exige destino encerrado e prova financeira. Retentativa antiga não altera geração nova; rascunho comprovadamente não executado encerra localmente, com retomada pelo worker. |
|012|Alta|Institutions de staging publicava por push antes do CI e das barreiras Gateway/Auth; o toggle real estava ativo.|Toggle desligado com ACK/leitura posterior; guarda somente leitura em dois pontos; fonte literal preservada e plano real com zero alterações. 21 serviços de staging conferidos.|
|013|Média, herdada do QA|Scanner de concordância atravessava snapshots privados em projectExamples e estourava 5 s; propostas novas não fazem parte do escopo.|Fronteira privada corrigida sem mudar timeout/regex/copy pública; 70 manifestos preservados; 5 testes/242.839 verificações, caso lento em 156 ms.|

Cada achado possui reprodução, decisão e arquivos em `.compozy/tasks/familias-escolas-staging-fase1/reviews-001/issue_NNN.md`. A matriz da rodada identifica a situação final; escrever código não é, por si só, evidência de resolução.

Na revisão independente das correções 009/011 foram tratados riscos do próprio novo código: confirmação com ID presumido/valor arredondado, painel com estado anterior após resposta perdida, fila bloqueada por linha ilegível, geração antiga alterando reserva nova e rascunho pendente apesar da ausência comprovada de efeito. Esses casos tiveram reprodução e regressão próprias, sem serem atribuídos falsamente aos lotes originais. O estado intermediário READY foi eliminado antes da integração para que a execução estivesse durável em uma única gravação. Uma hipótese de erro SQL anterior ao início foi descartada após conferir o contrato real de erro, sem inventar outro achado.

## Cobertura por lote

| Lote | Componentes examinados | Conclusão da revisão e relação com a fase 1 |
| --- | --- | --- |
| 1 — Papéis | Core Identity, Auth, listas e políticas do Gateway. | Vocabulário central útil; não substitui guarda familiar ou grants. Testes de papéis/negação e triagem de consumidores. |
| 2 — Controles | Core parent-controls, Members, BFF e Kids. | Reaproveitar controles/consentimento; adaptar para múltiplos guardiões e finalidade. Não ligar IA em nome da família. |
| 3 — Sequência | Gamificação, apresentação e aviso aos responsáveis. | Preservar regra atual explícita e controle de exibição; não misturar apresentação com licença ou evidência contextual. |
| 4 — Tempo | Clock/transações por abas, relatórios e usage-guard. | Reaproveitar relógio e persistência; ampliar política por contexto preservando salvamento. |
| 5 — Habilidades no manifesto | Core Skills/Learning, validações e editor Admin. | Marcação e validação úteis; biblioteca exige revisão/publicação e critérios próprios. |
| 6 — Mapa de habilidades | Agregação de prática, cobertura, estatísticas e interface dos pais. | Fatos de prática são úteis; não certificam domínio. Novas evidências precisam origem/publicação/apoio. |
| 7 — Moderação | Serviços, repositórios, avisos, recurso e Admin. | Reaproveitar após 004–006; não confundir moderação com ajuda pedagógica e suporte. |
| 8 — Copy | Oferta, páginas e continuidade do funil. | Estrutura visual aproveitável; composição, preço e promessa devem seguir comercial 7, sem encontro obrigatório. |
| 9 — Serviço institucional | Institutions, Gateway, migrations, tenant/staff e RLS. | Base futura F2/F3; testes de isolamento SQL reais. Família F1 opera sem Institutions. |
| 10 — Vínculos | Auth, claim, cabeçalhos, projeções e emissão de token. | Correção 001 muda protocolo S2S; a tolerância de sessão/JWT preexistente deve continuar explicitamente documentada. |
| 11 — Admin institucional | Cadastro, convites, aceite e BFFs. | Correção 001 protege convite/cancelamento; padrões visuais úteis, funcionalidades B2B permanecem F2. |
| 12 — Degrau/travas | Core family-tier, acesso Members, ranking, jogo e Hub. | Regra antiga deliberada; substituir para novas fontes por grants positivos com backfill de direitos comprovados. |
| 13 — Catálogo/compra | Ofertas, fulfillments, meios de pagamento, grupo de planos e extras. | Mecanismos úteis; tabela/composição nova exigem P1-04/05, não apenas editar valores de seed. |
| 14 — Código/inscrição | Origem comercial, inscrição, admissão, escolha de criança e BFF. | Correções 001/008; fluxo por instituição não deve ser exigido para bolsa ou compra familiar direta. |
| 15 — Conta/Planos | Quote, troca, cancelamento, renovação, claims e extras. | Correções 002/003; adaptar a V2, co-termo e razão financeira. |
| 16 — Cortesia | Contagem, fonte, concessão manual, conciliação e fronteira S2S. | Regra comercial antiga, não programa SZ. Inventariar concessões reais e não ativar 20:1 na oferta nova. |
| 17 — Mural institucional | Acesso, movimento, postagem, moderação, recursos, participantes e BFF. | Correções 004–006 e testes de isolamento/conflito; conservar modelo local para F2/F3, aplicar grants familiares na F1. |
| 18 — Conjuntos/evidências | Core lesson-sets, Members SQL/Admin e motor Institutions. | Correções finais da outra frente incorporadas; 007 corrige agregação. Curadoria/evidências úteis, sem declarar biblioteca/tentativa pronta. |
| 19 — Portal | Community, convites/BFFs, painéis/ACLs, acompanhamento dos pais e cartão Kids. | Correções oficiais incorporadas; 001/008/010 atravessam consumidores. Portal institucional futuro não remove pais ou compradores adultos agora. |

## Verificação executada e disciplina de evidência

Os nove defeitos comportamentais iniciais foram reproduzidos na base atualizada dos lotes 18/19. O achado 011 surgiu na integração financeira e recebeu reprodução própria. O achado 010 foi identificado por erro de compilação no GitHub. Falhas de invocação de teste ou de ambiente não foram atribuídas ao aplicativo.

Os testes locais foram focados e serializados em Bun 1.3.11. Kids/Admin utilizam o diretório e a configuração normal de seu pacote. PostgreSQL 16 exclusivo e descartável comprovou as operações SQL e as disputas concorrentes. Nenhum teste usou banco produtivo ou containers existentes da plataforma. Migrações foram geradas pelo Drizzle e tiveram seus journals conferidos; testes SQL pulados não foram apresentados como prova.

| Área | Execução focada de fechamento | Resultado |
|---|---|---|
| Identidade | Auth SQL; Institutions SQL; inscrições; serviço da área | 9, 49, 41 e 13 testes, respectivamente; zero falhas |
| Moderação | Concorrência em PostgreSQL e regressão em oito arquivos Hub | 6 testes SQL e 48 de regressão; zero falhas |
| Evidências | Arquivo SQL completo de Members após ajuste de tipos | 7 testes e 62 verificações; zero falhas |
| Troca familiar | Arquivo completo de integração Funnel | 40 testes e 281 verificações; zero falhas |
| Crédito e estorno | Crédito, estorno durável e primeira cobrança | 21, 10 e 8 testes, respectivamente; zero falhas |
| Financeiro SQL | Arquivo completo de disputas e retomada do worker | 16 testes e 70 verificações; zero falhas |
| Financeiro HTTP | Rotas reais de aplicação com dependências de teste | 93 testes e 337 verificações; zero falhas |
| Painel de estorno | React, confirmação e acompanhamento de operação | 2 testes e 12 verificações; zero falhas |

As contagens referem-se a execuções distintas e não devem ser somadas como testes únicos. A seleção de logs, hashes e resultados está em [evidencias.json](evidencias.json). Os logs completos permanecem no diretório de evidências informado nesse arquivo; as regressões estão versionadas junto do código.

Foram publicados na staging os commits `6d2df72f7c8a402e6fce930ef7a2e35dbbae12c9` (identidade/moderação/evidências), `ed7b7303f774b9622e4e8a374e009c717e40fcc1` (financeiro e proteção do crédito), `611cd7b3c46a84bc350ed6e1e8b701448afbdb0f` (contratos apontados pela compilação no GitHub) e `dac9c0929c029b59bc2f0bd9d808ae2d648b4e4b` (DTO e fixture do painel administrativo). Alterações independentes da outra frente, incluindo o commit `b04a8d27bdc7a59d358e69d51a94b4a3758b1257`, foram preservadas.

A [conferência de tipos dos contratos](https://github.com/informach/sistema-zero/actions/runs/46306415376), no SHA `dac9c0929c029b59bc2f0bd9d808ae2d648b4e4b`, concluiu **com sucesso** os quatro grupos, cobrindo os 14 pacotes afetados. Os erros de DTO e fixture do Admin estão corrigidos; seus testes focados adicionais passaram 22/22 e 2/2. Os commits documentais posteriores não modificam aplicações.

O job Kids E2E do [CI da primeira integração](https://github.com/informach/sistema-zero/actions/runs/46301850494) passou, comprovando o conserto 010 naquele SHA. O [CI intermediário financeiro](https://github.com/informach/sistema-zero/actions/runs/46304683598) incluiu a duplicação do DTO administrativo antes do conserto, portanto não serve como aprovação final. Consultar o [CI canônico da staging](https://github.com/informach/sistema-zero/actions/workflows/ci.yml?query=branch%3Astaging) para o resultado da versão final e a implantação correspondente. Aprovação de tipos ou de um job não significa aprovação do workflow inteiro.

O workflow canônico contém verificações SQL explícitas de Auth, Hub e Funnel, além das verificações existentes de Institutions, Payments e Members. O workflow auxiliar de tipos não implanta e não substitui o CI completo. Nenhuma execução ativa foi cancelada para acelerar a fila.


Na rodada completa posterior, os doze jobs paralelos e as suítes de serviços/Studio passaram. O job principal parou no timeout do verificador de texto público, corrigido no achado013; as etapas SQL/tipos posteriores ainda precisam do novo CI. Durante a conferência real de infraestrutura, o achado012 mostrou que Institutions publicava fora desse controle. O toggle foi desligado e o plano readonly confirmou zero deriva após preservar sua fonte literal. A próxima execução deve conter as duas correções; nenhum resultado anterior é apresentado como aprovação desse novo conjunto.

## Migrações e implantação coordenada das correções

| Dono | Migração | Efeito |
| --- | --- | --- |
| Auth | 0029_faulty_mysterio +0030_institution_source_authority_cutover | Ledger por fonte e corte de projeções institucionais sem origem comprovada para pending. IDs de perfis/contas/projetos e compras familiares não são remodelados. |
| Institutions | 0012_bent_lake +0013_identity_intents_rls_backfill | Intenções duráveis, histórico nominal, RLS/roles e reconstrução somente por convites aceitos/inscrições confirmadas ou fontes encerradas comprovadas. |
| Hub | 0029_condemned_thunderball | Canal de origem/deslocamento separados da moderação e backfill conservador. Não presume origem histórica pelo canal atual. |
| Payments | 0030_bright_gideon | Índice parcial para operações de estorno pendentes. Estado da operação integral usa o agregado JSONB/CAS/outbox já existente. |

A implantação exige os toggles nativos desligados, conferidos antes da configuração e antes dos disparos. A ordem coordenada está protegida no workflow: quando a onda inclui Gateway, Auth e Institutions, publicar e aguardar primeiro o Gateway que retira as mutações S2S antigas; depois cumprir a barreira de Auth/Members; por fim Institutions e seus consumidores. As migrações precedem cada aplicação. No fluxo comercial, Payments atualizado e sua retirada de operação antiga precedem Funnel. Não reabrir a API antiga como adaptação permanente.

A variável `IDENTITY_SYNC_INTERVAL_MS=30000` foi criada somente no serviço Institutions de staging, sem disparar deploy isolado. Antes de ativar as novas ofertas, conferir os resultados reais do deploy, as migrações e a fila de reconciliação. Configurar a variável não comprova implantação.

Uma leitura real e somente de consulta em staging encontrou zero trocas familiares, zero vínculos Auth, zero inscrições e zero instituições naquele momento. A consulta institucional respeitou a role do serviço e os dados não foram copiados. Essa fotografia evita inventar registros a migrar; o backfill continua testado para ambientes que tenham dados. Não houve escrita em produção nem consulta ao provedor financeiro real.

Esse domínio institucional não estava na main produtiva de referência; a mudança de protocolo não cria um adaptador permanente para APIs nunca produtivas. Ainda assim, dados reais de staging são tratados por backfill, sem grant universal inventado. Qualquer futura promoção depende de verificar o estado real da produção, não de assumir que todo ambiente é igual ao checkout.

## Limites e liberação

A bateria SQL antecipada do commit `5897f9dda25e58801226c4bd3c14652e6c092516` aprovou Institutions, Auth, Members, Payments e Funnel. No Hub, 51 dos 52 testes passaram; a expectativa HTTP do teste Python, herdada da main, ainda esperava o nome do snapshot em vez da identidade pública atual. Foi corrigido somente esse teste: o SQL conserva o snapshot, mas a resposta usa o apelido público atual e retorna `Criador(a)` quando Members está indisponível. A reprodução falhou antes e o arquivo completo passou depois, com 2 testes e 25 verificações, inclusive nova prova independente. Isso não muda o comportamento produtivo nem acrescenta um achado aos 13 já documentados; o resultado global do commit seguinte deve continuar sendo consultado no CI.

Revisão de código, regressões e SQL cobrem as invariantes descritas; não constituem uma garantia matemática de ausência de qualquer defeito. A apresentação visual do leitor deste levantamento foi conferida no navegador. A homologação visual/funcional completa de todos os aplicativos e aparelhos, a operação externa de mídia e a homologação financeira/fiscal da oferta nova permanecem gates explícitos de P1, não resultados desta revisão.

Não foi implementada a fase 1 inteira, ativada biblioteca nova, alterado preço real, retirada área de responsáveis ou encerrado acesso adulto. Nenhuma mensagem a compradores ou operação de pagamento real foi enviada. O objetivo seguinte está especificado no delta P1; sua execução começa pela base corrigida/homologada e pelos contratos, preservando identidade visual e direitos em vigor.

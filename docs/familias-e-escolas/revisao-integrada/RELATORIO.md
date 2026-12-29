# Revisão integrada das propostas · 29/11/2026

Parecer: a proposta faz sentido como uma plataforma com formação base, acervos adicionais e oficinas que reutilizam conteúdo publicado. A revisão encontrou inconsistências comerciais e lacunas de autorização, aprendizagem, cobrança e operação. As correções foram incorporadas à revisão comercial 7 e à especificação técnica 1.5. O escopo continua sendo o produto completo.

Este parecer avalia documentos, contratos propostos e arquivos gerados. Não é uma declaração de que a plataforma já implementa esses comportamentos.

## Esclarecimento de 02/12/2026: catálogo aberto de bibliotecas

Biblioteca Escolar e Autonomia/Convivência eram exemplos, não dois produtos fixos nem uma lista fechada de temas. O Sistema Zero pode criar e publicar novas bibliotecas pelo Admin, como faz com cursos: Matemática, Português, Socioemocional e Questões bíblicas também são exemplos. Cada biblioteca tem identidade própria, título, descrição e atividades; o tema não determina automaticamente contexto de uso ou licença. Os contratos documentais passam a referenciar `libraryId`, sem enumeração dos temas.

As ofertas identificam as bibliotecas contratadas. Durante a vigência, cada uma inclui todas as suas atividades publicadas e as novas atividades que receber; isso não significa acesso automático a qualquer outra biblioteca criada depois. Os preços numéricos e as demais condições comerciais foram preservados. Propostas, contratos documentais, diretrizes e plano da fase 1 incorporam essa distinção; a implementação continua sujeita à conferência da coordenação.

## Regra consolidada

Uma criança mantém um perfil, inclusive quando participa da escola e de uma instituição ao mesmo tempo. Cada vínculo tem seu contexto, profissionais, tarefas e informações. A família escolhe uma instituição principal por perfil para dúvidas gerais. Ajuda de uma atividade vai ao responsável pela origem; oficina oficial tem seu próprio educador. Trocar a principal não encerra os outros vínculos. Sem vínculos, o atendimento geral é do Sistema Zero.

O programa de preço pertence à família, com uma contagem por competência. É independente da instituição principal de atendimento de cada filho. Financeiro, privacidade e denúncias protegidas mantêm canais próprios.

## Quarta revisão completa: coerência das regras finais

A releitura independente dos HTML finais e dos contratos identificou duas contradições pontuais. Não foram encontradas novas divergências materiais nos preços, primeiros/últimos períodos, devoluções ou cálculos financeiros conferidos. Tarifas, lotações e escopo de produtos foram preservados.

| Achado | Cenário que expõe a divergência | Correção |
|---|---|---|
| Troca de convidado por encontro versus por conjunto | Num conjunto de duas datas já iniciado, o capítulo05 autorizava trocar antes da segunda; o capítulo08 vedava rodízio depois de iniciar o conjunto | Capítulo05, comentário do contrato, condições comerciais e teste T22 usam o início do conjunto adquirido. Compras independentes conservam sua própria composição e início. Retirada de um convidado não autoriza reutilizar sua vaga no conjunto iniciado |
| Manual ainda autorizava coordenação sem principal escolhida | Perfil com escola e clínica perde a principal; um trecho do manual permitia escolher coordenação de contexto ativo, enquanto02/05 exigiam pedido privado até escolha familiar | Retirada a alternativa arbitrária. Havendo vínculos e principal indefinida, o pedido geral fica privado até escolha; coordenação somente com destino resolvido ou origem válida de tarefa. Sem vínculos, atendimento geral Sistema Zero |
| Numeração editorial duplicada no capítulo01 | Duas seções tinham o número10 | Capacidade e execução contextual passaram à seção11, preservando conteúdo e referências por capítulo |

Os dois cenários de contradição agora têm verificações documentais de regressão. A verificação cruzada continua cobrindo ofertas, direitos, execução, comunicação, moderação, dinheiro, saída, arquivos e empacotamento. Um DTO deliberadamente parcial ou um detalhe interno a definir na implementação não foi tratado como nova obrigação comercial.

Parecer da revisão7: os documentos estão alinhados para orientar a implementação integral nos cenários revisados. Não foi identificada outra inconsistência material comprovável nessa conferência. Isso não é garantia de ausência de defeitos futuros nem homologação de funcionalidades. Medição dos custos reais, aprovação contratual/normativa, conteúdo e testes de aplicação/capacidade/aparelhos continuam condições explícitas de lançamento.

## Terceira revisão completa: contratos, cobrança e casos de borda

Esta rodada conferiu novamente os arquivos finais, sem mudar tarifas ou lotações. Foram encontrados e corrigidos os pontos abaixo; as seções seguintes preservam o histórico das rodadas anteriores.

| Achado | Correção incorporada | Referência |
|---|---|---|
| Duração obrigatória do componente não representava ingresso por encontro sem meses fictícios | `workshop_occurrences` com ocorrências e janelas explícitas, aquisição agendada e sem autorrenovação; exemplo TypeScript que representa a compra | 04/05, contratos e exemplos |
| Pedido composto guardava oferta e termos somente no topo | Produto, oferta/revisão, termos/hash e prova de aceite por componente; topo de checkout não substitui essa autoridade | 04/05, contratos |
| Cancelamento voluntário de oficina, conjunto e ausência ficavam dependentes de termo não definido | Regra proposta por ocorrência: garantia/direitos prevalecem; antes de iniciar, retorno integral da alocação; iniciado/ausência com serviço disponibilizado não gera retorno automático; futuro cancelado conserva seu valor comprado | Comercial, 04/08/09 |
| Primeiro contrato entre cortes podia atravessar a vigência sem cobrança | Obrigação inicial proporcional antes da capacidade contratada, vencimento aceito e memória de cálculo; caso ilustrativo de mês de 31 dias | Comercial, 04/05/09 |
| Último período e expansão de capacidade não estavam suficientemente separados das entradas/saídas comuns | Segmentos inicial/ordinário/terminal/aditivo; expansão aceita antes do grant; total anual natural preservado sem 13ª cobrança; saída antecipada mantém compensação limitada | Comercial, 04/05/09 |
| Aviso de trinta dias de adicional mensal aparecia somente no tipo e herdava restrição da base | Adicional mensal e organizador independente encerram renovação ao fim do período pago, sem aviso extra; reservas fora de período financiado ficam pendentes; aviso Flex continua apenas onde contratado | Comercial, 04/09, contratos |
| Continuidade de trinta dias podia exigir profissional já revogado para concluir pedagogicamente | Continuar o arquivo não certifica conclusão: `closed_pending_validation`, `completedAt=null`, pendências preservadas e sem nova mediação prometida; alternativa só se publicada e qualificada | Comercial, 03/05/08 |
| Importação mencionava `importProposalId` sem ciclo formal de autorização | Proposta com revisão/hash fixos, binding/destino, aprovação familiar, validade de 24h, consumo atômico/idempotente e operações de prévia/decisão/revogação | 03/05, contratos |
| Turma exclusiva misturava comprador do grupo e responsáveis pelos convidados | Capacidade paga pelo grupo; convites limitados e aprovação do próprio perfil por cada família; pagar não torna guardião. Retirada de um convidado não devolve o preço integral nem cancela os demais | Comercial, 04/05/08, contratos |
| Restavam oficial8 genérico, dono incorreto de agenda e recado da parceira restrito a adulto | Oficial online8/presencial20 separados; agenda/quota em Members/live; ajuda pedagógica visível ao guardião compatível com a política final | 05/06/07 |
| Formulário escolar não oferecia o cenário de dez alunos | Opções incluem até nove e dez a vinte, sem confundir mínimo Flex com parceria familiar | Comercial e verificação do formulário |

As regras de cancelamento e fechamento são propostas comerciais explícitas desta revisão, não alterações de contratos existentes nem interpretação universal da legislação. O prazo operacional de processamento não autoriza reter restituição devida. A validação contratual/normativa continua exigida antes da publicação.

A política de retorno antes do encontro tem risco comercial: no cenário conservador de uma desistência após confirmar o mínimo, com custos já preparados e reserva sobre a captura inicial mantidos até conciliação, a contribuição fica abaixo da meta base. A tabela técnica mostra esse cenário; não se eleva o preço dos demais alunos para recuperar a perda nem se confunde meta com margem garantida.

Para uma turma exclusiva, o preço é do grupo/ocorrência, e não a soma de novos ingressos devidos pelos convidados. Só o comprador ou representante financeiro autorizado cancela financeiramente essa compra; cada responsável conserva autoridade e privacidade sobre seu próprio filho. Vagas e recursos locais vêm da compra do grupo, sem assinatura extra ou perfil fictício. Para uma família sem perfil, o aceite reserva a vaga e coordena a admissão durável antes da confirmação, com retomada sem duplicação.

## Segunda revisão completa e orientação para turmas de 40

A revisão anterior não fechava todos os casos. Esta rodada releu os HTML efetivamente gerados e os confrontou com os nove capítulos técnicos e seus contratos. A análise identificou as lacunas abaixo, corrigidas nesta revisão; os pontos antigos permanecem registrados na seção seguinte.

| Achado desta rodada | Correção final | Referência |
|---|---|---|
| Aula comum da Jornada não tinha origem suficiente para diferenciar escola, clínica e estudo próprio | `JourneyExecution` estável, origem verificada e publicação fixada; projetos, ajuda e IA separados; conclusão global deduplicada | 02/03/05, contratos |
| Curso atribuído não fixava manifesto de aulas/partes | `coursePublicationRevisionId` e instruções imutáveis por execução | 03/08, contratos |
| Etapa possuía regra de conclusão, mas não contrato explícito do que a criança lê/faz | `learnerDocumentRef` por etapa e `publicationFichaRef` para a ficha completa aprovada | 03, contratos |
| Ingresso por encontro podia abrir mais do curso do que havia sido comprado | Plano versionado encontro→item/aula/partes; cobertura por matrícula e encontros; reposição preserva unidade de aprendizagem | 08, contratos |
| Um prazo no topo do pedido não representava plano mensal mais biblioteca anual | Aquisição, vigência, autorrenovação, garantia e política por componente; agrupamento recorrente somente quando compatível | 04, contratos |
| Preço anual institucional existia, mas o contrato de adicional só representava mensal | Modo mensal e modo antecipado de doze meses explicitados, com fator anual e termos próprios | 04/09, contratos |
| Venda financiada integralmente com crédito podia não criar obrigação fiscal | Fato confirmado de financiamento por componente e ajuste comercial acionam concessão/fiscal, sem inventar pagamento bancário | 04/05, contratos |
| Quotas de oficina não identificavam suficientemente a compra, unidade e período | Escopo por componente, unidade operacional, modalidade/formato e período; reserva/consumo/liberação correlacionados | 05/08, contratos |
| Teto histórico de oito não atende uma turma escolar de quarenta | Presencial até 40 e online turma escolar até 40; pequeno grupo online até 8 e oficinas oficiais com limites próprios | 01/03/05/06/08/09 |
| Quarenta câmeras simultâneas aumentariam custo e dificultariam mediação | Professor em destaque, atividades individuais, alunos sem câmera/áudio aberto por padrão, fila pedagógica e turnos de fala | 05/08 |
| Fala temporária não possuía contrato de autorização completo | `WorkshopFloorGrant` com ocorrência, perfil, conexão, emissor, versão, expiração e revogação; próximo turno depende do corte anterior | 05/08, contratos |
| Permissão de conduzir podia se confundir com captar/publicar gravação | Ações separadas e verificáveis; `support_escalate` pertence ao grant institucional atual e não exige pacote de oficina | 05, contratos |
| Ajuda doméstica sem mediador designado ficava sem responsável | Ajuda geral pela principal ou Sistema Zero sem vínculo; compartilhamento mínimo opcional e escalonamento sem compra adicional obrigatória | Comercial, 02/05 |
| Principal encerrada podia gerar destinatário arbitrário ou envio a várias instituições | `route_pending` privado até a escolha familiar; coordenação só recebe quando o destino já está resolvido | Comercial, 02/05, contratos |
| Cobrança/privacidade antes de criar criança não cabiam em rota que exigia perfil | `SupportSubject` próprio para conta, família, instituição, pedido ou caso protegido, sem perfil fictício | 05, contratos |
| Principal de ajuda ainda aparecia como destino obrigatório de comunidade em dois trechos | Publicação escolhe espaço local autorizado; moderação segue owner; principal serve apenas para ajuda geral | 02/03/05/08 |
| Aferição de idade e autoridade do guardião estavam genéricas | Decisão verificável por finalidade, política proporcional, estado inconclusivo, regularização e minimização; idade adulta não equivale a guarda | 02/05, contratos |
| Menor faixa online e encontros extras não atingiam a própria meta de contribuição | Valores recalculados por formato e custo máximo de conexões; teste da unidade marginal e de cada bloco extra | 09, fonte de preços |
| Configuração mudava sem necessariamente atualizar valores literais em cartões/tabelas | Tabelas, cartões, exemplos e simuladores derivados de parâmetros; teste de mutação em memória comprova propagação | Geradores, verificação semântica |
| Tabelas Markdown adjacentes e delimitadores internos podiam ocultar colunas na renderização | Separação e escape corrigidos; conferência de número de tabelas, colunas e linhas entre cada fonte e seu HTML, mais conferência visual do PDF | Geradores e verificação HTML |
| Regeneração isolada podia empacotar PDF e evidência antigos | Geradores renderizam rascunhos; o técnico invalida o PDF anterior; comando integrado verifica, imprime e só então empacota | README de verificação |

## Como viabilizar a turma de 40

| Oferta | Desenho final | Cobrança/cobertura |
|---|---|---|
| Institucional presencial · até 40 | Professor na sala, tablet prioritário, sem vídeo; projetos e salvamento individuais | Unidade organizadora mais licenças compatíveis dos alunos |
| Institucional online · turma escolar até 40 | Professor em destaque, fila de palavra, áudio temporário um por vez e atividades individuais | Formato escolar com preço e orçamento próprios; até quatro educadores conectados |
| Institucional online · pequeno grupo até 8 | Grupo com maior disponibilidade de mediação por participante | Formato menor com preço próprio; não é o teto da escola |
| Oficina oficial Sistema Zero | Até oito online ou referência de vinte presenciais, conforme a oferta | Ingresso próprio, com conteúdo/ferramentas locais e professor Sistema Zero |

O tamanho de uma turma, matrícula ou atribuição comum não exige comprar oficina apenas para cadastrar quarenta alunos. O pacote compra organização/condução específica da oficina. Na modalidade online, desligar câmeras reduz a complexidade, mas não elimina custo de conexão, assinatura, banda ou execução. A tabela utiliza hipóteses conservadoras e apresenta composição para quarenta alunos, incluindo base e opcionais separadamente.

Capacidade 40 é parte do produto final especificado. Ela exige implementação e qualificação de carga, rede e aparelhos antes da venda, incluindo 40 alunos e até quatro educadores, entrada concentrada, autosave, reconexão, fila, revogação e isolamento. Viewport responsivo, oito participantes ou cem sessões dispersas não provam esse resultado. Não foi executada aula com quarenta pessoas nesta revisão documental.

## Correções da primeira revisão preservadas

| Achado | Correção incorporada | Referência técnica |
|---|---|---|
| Base institucional incluía bibliotecas em alguns trechos e as tratava como adicional em outros | Base com toda a Jornada publicada, ferramentas dentro das aulas e Mural/Clube locais; módulos adicionais separados | 02/03/04/09 |
| Avatar e quarto podiam depender da licença comercial | Recursos nativos gratuitos de todo perfil admitido, com controles de segurança | 02/04 |
| Sobreviviam ofertas familiares de seis atividades por doze meses | Biblioteca como catálogo completo contratado e novas publicações durante a vigência; exemplos não limitam a oferta | 03/04/09 |
| Catálogo completo podia ser confundido com acesso irrestrito a material profissional | Audiência doméstica e institucional identificadas antes da compra; guias profissionais preservados | 02/03 |
| Família podia interpretar vínculo ou assinatura como biblioteca automaticamente incluída | Compra, pertença, autorização de acompanhamento e módulo institucional são verificados separadamente | 02/04 |
| Preço de R$69,90 aparecia sem a quantidade necessária | Faixas completas; entrada em R$89,90 para parceria nova; simulador e cartões coerentes | 09 |
| Reserva anual podia parecer ter preço único de R$39,90 para qualquer quantidade | Blocos marginais e exemplos de 50/100/250 vagas; mínimo e total explícitos | 04/09 |
| Mínimo do Flex não estava claro em todas as apresentações | Dez vagas, piso R$499/mês, tanto para escola quanto para instituição | 04/09 |
| Patrocínio de jogo podia herdar o piso do contrato educacional | Contrato/componente próprios, mínimo um e blocos próprios; mesma separação para outros módulos | 04/09 |
| Tabela anual de adicionais podia ficar pior que desconto mensal por volume | Regra institucional de doze meses à vista: dez vezes o total mensal graduado | 09 |
| Volume familiar não tinha prova temporal suficientemente clara | Corte, fontes pagas, antecipados, carência, programa único e snapshot por competência definidos | 04/09 |
| Crédito usado no upgrade podia continuar disponível para reembolso | Ledger com reservas/aplicações de crédito e devoluções; conservação por captura, componente e pagador | 04/contratos |
| Cancelamento de pedido financiado por crédito podia devolver pelo cartão errado | Proveniência de financiamento preservada; devolução pelas fontes originais | 04/contratos |
| Conta de login se confundia com identidade da família | Família durável, membros autorizados, pagador e custódia separados | 02/05/contratos |
| Modelo de vínculo único conflitava com escola e clínica simultâneas | Múltiplos vínculos; unicidade apenas do par perfil/instituição; principal é preferência de atendimento | 02/05 |
| “Preciso de ajuda” não tinha roteamento completo | Origem verificada no servidor, responsável atual, coordenação substituta e transferência auditada | 02/05/08 |
| Pagamento direto podia abrir suporte geral paralelo e desviar o atendimento institucional | Rota por vínculo/contexto, independente de pagar R$97 ou adicionais; exceções formais preservadas | 04/05 |
| Moderação e recados podiam misturar instituições | Espaços e públicos separados; ajuda pedagógica visível ao responsável; denúncia não vai automaticamente ao acusado | 02/05 |
| Pacote organizador podia parecer incluir conteúdo dos alunos | Exige licenças compatíveis e direito institucional de selecionar a fonte; ingresso oficial inclui uso local | 04/08/09 |
| Oficina reutilizando curso não tinha unidade de aprendizagem e evidência suficientes | Matrícula/item estáveis entre encontros, evidência de curso, variantes por destinatário e retomada | 03/08/contratos |
| Alteração feita pelo adulto podia ser contada como autoria infantil | Ator real, mediação e evidência de contribuição separados | 03/08 |
| Importar criação doméstica podia expor o acervo pessoal ou fingir nova construção | Escolha e autorização familiar, cópia derivada privada, origem preservada e novas evidências explícitas | 03/08 |
| Oficina oficial podia exigir instituição fictícia ou duplicar agenda | Owner Sistema Zero ou institucional; Members/live como autoridade única de agenda e reservas | 01/05/08 |
| Falta de mínimo de turma não tinha encerramento comercial completo | Prazo de confirmação, estados de formação, devolução integral ou nova data escolhida e lotação exclusiva | 08/09 |
| Expirar token não retirava conexão de mídia já aberta | Revogação ativa de SFU/recorder, confirmação, reconciliação e auditoria | 05/08 |
| Gravação era citada sem ciclo de consentimento, revisão e descarte | Desligada por padrão; autorização específica, participação sem gravação, revisão e prazos próprios | 05/08 |
| Uma coluna no presencial poderia virar exigência rígida | Tablet prioritário e composição adaptativa; qualificação de ferramenta e aparelho antes da oferta | 05/08 |
| Política de IA podia parecer proibição legal universal ou afetar toda a vida privada | Política conservadora de produto identificada; aplicação por contexto, etapa e autorização vigente | 05 |
| Fundação de preços dependia das ofertas que deveriam consumi-la | E20 depende de E00; consumidores integram a fundação. Grafo sem ciclo | 06 |
| Documentos e arquivos entregues podiam ficar em revisões diferentes | Regeneração conjunta, hashes de fontes, PDF e pacotes conferidos | Geradores e registro das fontes |

## Conferência da tabela de preços

Os valores continuam hipóteses explícitas autorizadas para planejamento. Não foram publicados no catálogo da plataforma. A fonte de preços e cobertura é `proposta-recomendada/precificacao.py`; os quatro documentos comerciais recebem a mesma configuração e o capítulo técnico 09 é gerado dessa fonte.

As verificações cobrem as quatro faixas familiares; pagamento antecipado; mínimos; limites 50/51/100/101/250 da reserva; blocos dos módulos; ausência de queda do total ao aumentar quantidade; e mínimos econômicos das oficinas oficiais. Os cenários de custo online consideram os alunos e até quatro educadores conectados: oito alunos no pequeno grupo ou quarenta na turma escolar. A unidade marginal e os encontros adicionais também precisam atender à meta hipotética, sem tratar a presença do professor como mídia gratuita.

Bibliotecas são cobradas por biblioteca: licença familiar para até dois perfis escolhidos e licença institucional por perfil. Perfil extra do plano familiar não amplia silenciosamente outra licença. Contratação direta já inclui Arquipélago nos perfis cobertos; assinatura familiar já inclui criação livre. Não se vende outra licença para abrir a mesma cobertura já vigente.

Os custos de infraestrutura, conteúdo, suporte, proteção, mídia e professores são premissas, não margens observadas. Antes de publicar os preços, direção precisa confrontá-los com os custos reais e aprovar a tabela. Isso não limita a especificação a piloto nem reduz o produto a entregar.

## Verificação dos artefatos

O pacote de evidências acompanha a proposta técnica. A verificação documental inclui:

- Sete HTML em três larguras: 1440, 768 e 390 pixels; ativos locais, fontes, imagens, âncoras, rótulos, IDs e transbordamento.
- Busca técnica, filtro da matriz, diagrama interativo, expansão dos contratos, menu móvel e navegação de apresentação.
- Simuladores familiares e escolares nas faixas e nos mínimos, configuração de preços igual nas quatro apresentações e propriedades de blocos até duas mil unidades.
- Compilação estrita dos contratos TypeScript propostos e conferência das referências entre entregas, requisitos e grupos de aceite.
- PDF regenerado, fontes e manifestos consistentes e arquivos dentro dos ZIP correspondentes aos arquivos entregues.
- Revisão editorial dos textos comerciais e rastreio dos resíduos da oferta anterior.

A matriz mantém 95 requisitos, 22 entregas e 36 grupos de testes de aceite **para a implementação**. Esses números não representam 95 funcionalidades implementadas ou 36 testes do aplicativo executados nesta revisão.

## Condições para passar à implementação e lançamento

Não ficou uma decisão de cardinalidade de vínculo pendente: prevalece multivínculo com principal para ajuda geral. Permanecem trabalhos reais de execução, com critérios e responsáveis na proposta técnica:

1. Confrontar staging e a especificação no início da implementação, aproveitando apenas o que satisfizer o comportamento final. Não foi feita conciliação de staging nesta revisão.
2. Produzir e homologar conteúdo, variantes, guias e os doze briefs; anunciar como disponível somente o que estiver publicado e qualificado.
3. Implementar e executar os testes de aplicação, isolamento, concorrência, cobrança, fiscal, revogação, restauração e continuidade previstos.
4. Qualificar as ferramentas em tablets físicos iPad/Android e nas redes escolares; emulação de largura não prova usabilidade de toque, teclado, suspensão e salvamento.
5. Aprovar custos/preços, dimensionamento e termos comerciais; políticas de dados por finalidade e retenção; texto normativo e enquadramento contratual aplicáveis.

São gates expressos de construção e lançamento. A revisão documental não permite afirmar que custos, fornecedores, conteúdo ou obrigações já foram homologados.

## Referências normativas consultadas

Informação prévia e política de cancelamento devem ser confrontadas com o [Código de Defesa do Consumidor](https://planalto.gov.br/ccivil_03/leis/l8078compilado.htm). A garantia comercial proposta não reduz direitos aplicáveis.

A separação entre hipóteses legais e o melhor interesse usa o [enunciado da ANPD sobre dados de crianças e adolescentes](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-divulga-enunciado-sobre-o-tratamento-de-dados-pessoais-de-criancas-e-adolescentes). O aceite familiar não substitui o registro de finalidade, hipótese, responsabilidades e proteção.

A política de IA usa como referência as [orientações oficiais do MEC de novembro de 2026](https://www.gov.br/mec/pt-br/assuntos/noticias/2026/novembro/entenda-as-novas-regras-para-o-uso-de-ia-na-educacao-basica/). A regra conservadora escolhida pelo produto é identificada separadamente; a validação para lançamento depende do texto normativo vigente.

## Regeneração e evidência desta revisão

Comando canônico: `python docs/familias-e-escolas/revisao-integrada/verificar.py`. As fontes de verificação acompanham o repositório e o pacote integrado. O processo renderiza as duas propostas, executa os contratos e verificações documentais, confere a propagação de mudanças de parâmetros em memória, gera o PDF e valida hashes e ZIP. Geradores individuais não afirmam produzir uma entrega validada.

O fechamento da revisão 7 é documental: os achados desta rodada foram tratados nos contratos e cenários revisados e conferidos pelas verificações registradas. Isso não é prova de ausência de defeitos futuros ou de funcionalidades já implementadas. Custos reais, fornecedores, políticas operacionais/normativas, conteúdo e testes em dispositivos continuam gates expressos de implementação e lançamento do produto completo.

A adequação etária considera as [orientações oficiais da ANPD sobre aferição de idade](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-publica-orientacoes-preliminares-e-cronograma-para-afericao-de-idade-no-ambiente-digital). A política proposta é proporcional por finalidade e não transforma todo uso educacional em exigência geral de biometria.


## Adendo — quatro planos completos de implementação (29/11/2026)

Especificação técnica1.5; proposta comercial7 preserva seus preços e direitos. O adendo altera a estratégia de entrega para F1 famílias completas, F2 instituições completas, F3 escolas completas e F4 consolidação/expansão. Conteúdo, formação, suporte e implantação acompanham cada público. Bolsas SZ passam a ter owner plataforma no Members, independentes de tenant; patrocínio institucional usa o mesmo domínio.

Somente main atualizada7fe1073a8f918782aa55369b885a5bfe5d4441fe foi consultada para os planos, em worktree limpo. Sem levantamento de staging. Informação posterior da direção dispensa compatibilidade artificial para oficinas, Arquipélago e Python nunca usados em produção. Preservam-se consumidores e dados compartilhados produtivos.

Responsáveis continuam no Kids; community torna-se portal institucional na F2 e escolar na F3. Aluno adulto sai após inventário de direitos e término ou alternativa aceita, sem instituição fictícia e sem apagar a área dos pais.

Incluído R96/T37: identidade e UX por espaço Kids/pais/portal, tokens canônicos, referência visual fornecida, acessibilidade, estados e tablet físico, com aceite humano V01–V12 por fase. Matriz técnica passa a96 requisitos e37 grupos de aceite planejados, mantendo22 entregas. Os52 pacotes de trabalho estão nos quatro planos e têm dependências, arquivos, contratos, cenários, implantação e saída.

A verificação integrada reproduz as propostas; a verificação dos planos confere cobertura e DAG, hashes dos caminhos da main, probes documentais tipados, links e leitor responsivo. Resultados e horários estão nos relatórios gerados; nenhum teste do aplicativo, migração de banco ou deploy é executado por esta entrega documental.

# 03 · Bibliotecas, autoria e aprendizagem

## 1. Modelo pedagógico implementável

Jornada do Criador é a formação base. As bibliotecas são acervos adicionais de um catálogo criado e ampliado pelo Sistema Zero no Admin, como o catálogo de cursos. Matemática, Português, Socioemocional e Questões bíblicas são exemplos de temas possíveis; Escolar e Autonomia e Convivência também são exemplos, sem quantidade ou lista de temas fixa. Cada biblioteca possui identidade própria, nome, descrição, filtros, revisões, guias e direitos aplicáveis.

Uma atividade é uma experiência curta de autoria e uso do jogo. Cada oferta identifica as bibliotecas contratadas. A licença concede todo o acervo aplicável dessas bibliotecas, com atividades atuais e novas publicações durante sua vigência, também para famílias. Coleção é uma organização editorial e pode identificar compras legadas; não limita a oferta a seis atividades. Percurso sugerido e plano combinado organizam itens existentes, sem criar nova Jornada obrigatória.

Criar uma biblioteca no Admin gera ID estável e slug único configuráveis, sem alteração de enum ou código para acrescentar um tema. O catálogo vendável referencia somente bibliotecas publicadas com pelo menos uma atividade vigente. Título e tema são metadados editoriais; não conferem licença nem definem sozinhos o contexto de uso. Famílias, escolas e instituições selecionam as bibliotecas publicadas previstas na oferta, respeitando variantes, guias e permissões. Novas bibliotecas podem receber ofertas próprias ou integrar pacotes explicitamente contratados.

A base B2B paga pela escola ou instituição inclui toda a Jornada, ferramentas necessárias dentro das aulas, Mural e Clube locais e avatar/quarto gratuitos. Biblioteca, ferramentas livres, Arquipélago e organização de oficinas são adicionais independentes. Quem contrata somente a base atribui cursos da Jornada; o professor não recebe atribuição de atividades da biblioteca por ter uma turma ou papel docente. Essas restrições da vaga educacional não reduzem os direitos B2C da Comunidade direta ou pela parceria; a contratação direta mantém Arquipélago incluído nas condições do capítulo09. Fontes simultâneas são resolvidas por perfil, contexto e ação.

Um mesmo perfil infantil admite múltiplos vínculos institucionais ativos, por exemplo escola e clínica, além do contexto familiar e de oficinas oficiais do Sistema Zero. Nunca duplicar o perfil para cadastrar uma segunda instituição. Cada vínculo tem destinatários, responsáveis, licenças e permissões próprios; uma instituição não vê atividades, relatos ou guias do outro contexto. Cada perfil vinculado possui uma instituição principal para encaminhamento de assuntos gerais, sem transferir a ela autoria, responsabilidade por tarefas de outro espaço, direitos financeiros ou leitura dos demais vínculos. Irmãos podem ter vínculos e instituições principais diferentes.

Encerrar um vínculo revoga a autoridade dos seus profissionais e a fonte correspondente, preservando os outros vínculos, fontes e trabalhos. A janela de 30 dias permite à criança salvar, editar, testar e jogar o trabalho já iniciado, com consulta/exportação por 90 dias no total, conforme o contrato; não inclui nova mediação nem prolonga leitura dos profissionais daquele vínculo. Fechar o arquivo não equivale a concluir pedagogicamente etapas cuja validação ainda dependa de profissional autorizado. Mudar a instituição principal altera o encaminhamento geral do perfil, sem encerrar automaticamente outros vínculos nem mover projetos ou recados.

Mural e Clube institucionais permanecem locais a cada contexto autorizado, inclusive quando a família também paga a Comunidade direta. Cada postagem escolhe um espaço local autorizado, com audiência e moderador visíveis; a instituição principal serve apenas para ajuda geral e não muda o destino de publicações ou conteúdos de outro vínculo. Perfil sem vínculo usa os espaços do Sistema Zero conforme seus direitos. O destino é resolvido pelo servidor, não por troca de contexto para contornar moderação ou revelar outro vínculo. Conteúdo de curso/atividade, regras pedagógicas e atualizações continuam sendo publicados somente pelo Sistema Zero; a instituição organiza e conduz o uso autorizado.

São suportados três formatos: `build` (construir minijogo), `complete` (completar uma parte relevante) e `adapt` (alterar conteúdo, regra ou apoio num jogo preparado). O tamanho do jogo pronto não determina o tamanho da contribuição. Personalização significativa pode cumprir um objetivo de participação; trocar personagem não comprova multiplicação se a regra matemática veio pronta.

O produto mantém ajuda disponível, pausa, retomada e formas alternativas de comunicação. Não pune apoio com redução de pontos. O profissional decide como integrar a construção e as partidas ao atendimento que já realiza. O sistema registra fatos do projeto e da participação; não interpreta cliques como diagnóstico ou prova de uma habilidade pessoal.

## 2. Modelo editorial e persistência

| Tabela/módulo no Members | Campos obrigatórios e restrições |
|---|---|
| `activity_libraries` | ID estável, slug único configurável, nome, descrição, estado editorial, filtros e taxonomias versionadas; catálogo aberto administrado pelo Sistema Zero |
| `activities` | ID, slug único, biblioteca, título de trabalho, responsável editorial e estado do catálogo |
| `activity_drafts` | Documento editável, revisão de concorrência, operações idempotentes e revisão de origem |
| `activity_revisions` | ID imutável, atividade, número, documento completo, hash, autor, aprovadores, publicação e manifest de ativos |
| `activity_variants` | ID dentro da revisão, apoios, formato de autoria, baseline, critérios, duração e ambiente |
| `library_access_policies` | Biblioteca/acervo completo, política de inclusão das publicações atuais e futuras durante a vigência, cobertura por perfil/contexto e versão contratada |
| `collection_editions` | Curadoria editorial e edições legadas já adquiridas, com itens/ordem/revisões; não representa o limite da oferta atual de biblioteca completa |
| `activity_assets` | Conteúdo por hash, papel autorizado, formato, direitos/licença, tamanho e revisão |
| `editorial_reviews` | Etapa, revisor, checklist, parecer, ensaios, alterações e aprovação |
| `curriculum_associations` | Documento/edição/código/texto/recorte, evidência do alinhamento e revisor humano |

Uma revisão publicada não recebe UPDATE de conteúdo; sua retirada é um registro separado. Materiais e templates versionados não podem apontar para uma URL cujo conteúdo muda sem identificação. Guardar manifest de hashes e dependências de runtime. Um hash sem os bytes ou sem os ativos necessários não atende à preservação.

### Acervo dinâmico e direitos preservados

A licença atual referencia a biblioteca e sua política de acervo dinâmico, não uma lista fechada de seis itens materializada no pagamento. Inclui as atividades publicadas e disponíveis do acervo contratado e incorpora novas atividades que forem publicadas durante a vigência, sem outra compra por item. Registrar publicação, disponibilidade, vigência e a política usada para resolver o direito. Protótipos, itens retirados para novos inícios e versões ainda não aprovadas não entram como entrega disponível.

O snapshot comercial congela o alcance do acervo completo, beneficiários/contextos, prazo e política de atualização. Não congela o catálogo de lançamento como limite de conteúdo nem concede publicações futuras após a expiração. A consulta de catálogo e os guards de atribuição/início consultam essa política no servidor. Publicação nova passa a ser selecionável pelos licenciados elegíveis após seus próprios gates de adequação; não muda destinatários ou tentativas existentes automaticamente.

Tentativa iniciada fixa revisão, variante, critérios, ambiente e ativos. Novas revisões ficam disponíveis para novos inícios conforme a política publicada; uma atualização não migra silenciosamente o trabalho salvo. Retirada exige aviso, plano de impacto e alternativa/solução contratual quando atingir a entrega prometida. O término da licença interrompe novos inícios e novas inclusões, preservando continuidade, consulta/exportação e outras fontes válidas conforme os prazos contratados.

Família também adquire biblioteca completa como adicional independente do plano base. A licença cobre todo o catálogo familiar da biblioteca adquirida: publicações atuais e futuras durante a vigência que tenham variante doméstica aprovada. Cobertura de perfis por biblioteca, vigência e cobertura institucional por perfil seguem a oferta e o capítulo09; não herdar automaticamente regras de uma antiga coleção de seis. Materiais e variantes de uso exclusivamente profissional são identificados antes da compra e não são apresentados como parte doméstica depois bloqueada. Guia profissional continua reservado; o familiar recebe o guia doméstico correspondente. A licença familiar não elimina adequação por contexto, aparelho e comunicação, e a seleção oferece as alternativas qualificadas do próprio catálogo.

Coleções continuam úteis para curadoria temática. Compras legadas preservam a edição, os itens, os prazos e a atualização originalmente prometidos, inclusive quando eram seis atividades; não são convertidas em nova licença, reduzidas ou cobradas de novo por migração. Os seis exemplos de cada biblioteca e os 12 briefs deste documento são conteúdo a produzir, não teto da oferta nova nem prova de que o acervo já esteja publicado.

## 3. Ficha obrigatória de publicação

O schema do Core valida, no mínimo:

| Grupo | Conteúdo exigido |
|---|---|
| Identificação | Atividade, revisão, biblioteca, curadorias quando houver, autoria, revisores e estado |
| Propósito | Objetivo principal observável, focos secundários e limites da conclusão |
| Público | Segmento, leitura/comunicação, conhecimentos prévios, contexto individual/dupla/grupo |
| Currículo | Associação revisada ao documento oficial quando anunciada; sem código inventado |
| Mediação | Preparação, perguntas, apoios, intervenções, partidas e encerramento |
| Autoria | Formato, componentes prontos, contribuição central, escolhas próprias e adaptações válidas |
| Repertório | Pré-requisitos por conceito, familiarização local e referências de ensino |
| Tempo | Estimativas de cada etapa, número de encontros e ponto de retomada, medidas em ensaio |
| Etapas | Combinar/explorar, construir/adaptar, testar, jogar, variar/explicar e salvar |
| Ferramentas | Editor/runtime compatível, catálogo/versão, capacidades locais, blocos e ativos permitidos |
| Templates | Baseline por variante, referência privada, solução e alternativas testadas |
| Verificação | Critérios automáticos, critérios de mediação, erros plausíveis e soluções equivalentes |
| Acessibilidade | Instrução textual/visual/áudio quando necessária, teclado, contraste e alternativa de resposta |
| Materiais | Destino aluno/responsável/professor/profissional; guia doméstico quando houver venda familiar |
| Segurança | Dados proibidos no projeto, riscos do conteúdo, publicação/exportação e contingência |
| Direitos | Licenças dos ativos, uso de templates, autoria da criança e formatos exportáveis |

Cada campo tem validação de presença e revisão de conteúdo. Não aceitar "habilidade: criatividade" como objetivo suficiente. Uma atividade que depende de profissional não ganha selo de uso doméstico até possuir variante e guia adequados. Anexos exclusivos do profissional não entram no material infantil ou em prompt de IA.

## 4. Ciclo editorial e retirada

`draft → content_review → prototype → field_trial → approved → published`. Alterações solicitadas retornam ao rascunho; publicação registra quem aprovou cada dimensão. `withdrawn` impede novos inícios e guarda motivo, impacto e plano de substituição. A revisão retirada continua identificável nas evidências.

Condição de publicação: schema válido; objetivo e autoria revisados; baseline e solução executáveis; tentativas alternativas aceitas; erros plausíveis rejeitados; materiais completos; duração ensaiada com público/mediador; direitos de ativos; acessibilidade e política de dados; licença/cobertura compatíveis com a oferta. Protótipo ou rascunho não é comercializável.

Retirada por erro pedagógico pode permitir retomada de tentativas afetadas com aviso. Retirada de segurança pode bloquear execução imediatamente, preservando leitura/exportação segura e contato de recuperação. Não atualizar silenciosamente a regra do jogo salvo da criança.

## 5. Atribuição e início de tentativa

A instituição precisa de módulo de biblioteca ativo para selecionar/atribuir seu acervo e consultar os respectivos guias profissionais. Além desse direito institucional, cada destinatário precisa da licença aplicável ao conteúdo. Com essas condições, o professor filtra por segmento, conteúdo, tempo, repertório, formato e apoios; visualiza uma prévia e o guia. Seleciona turma/alunos, revisão, variante inicial, instruções e prazo. O profissional seleciona contexto individual/grupo, propósito observável, participação combinada, apoios, ritmo e revisão. Ambos podem atribuir cursos da Jornada como outro tipo de item. Sem módulo ativo, a seleção institucional permite somente cursos da Jornada; papel docente, vaga base, licença familiar isolada ou pacote organizador de oficinas não abrem o catálogo profissional da biblioteca.

Quando a instituição contrata biblioteca para o aluno, a licença já inclui executar as atividades cobertas no contexto autorizado: não exigir que a família compre de novo o obrigatório. Licença familiar independente pode existir para uso doméstico ou continuidade própria, somente com aceite expresso e aviso de sobreposição. Seu pagamento não ativa o módulo institucional nem transfere acesso aos projetos privados. Uma criação pessoal pode ser compartilhada/importada para comentário autorizado sem converter esse compartilhamento em atribuição do acervo institucional não licenciado.

Atribuição possui `contentRef` discriminado (`course` ou `activity_revision`), destinatários materializados e versão. Curso atribuído fixa `coursePublicationRevisionId`, com manifesto recuperável de aulas, partes, blocos, critérios, ambientes e ativos, e não somente `courseId` ou um hash da versão atual. Publicar para turma gera um snapshot dos participantes atuais. Novos alunos não recebem retroativamente sem confirmação; retirada de aluno não apaga tentativa. Correção de prazo/instrução é versionada. Trocar conteúdo iniciado cria item sucessor, preservando o anterior.

Curso da Jornada possui `executionId` estável e origem discriminada: `self_directed{profileId}` para uso próprio ou `course_assignment{institutionId,assignmentId,recipientId,coursePublicationRevisionId}` para tarefa institucional. `lessonId` e `blockId` identificam a unidade dentro dessa execução, sem apagar sua origem. Uma tarefa da escola e outra da clínica na mesma aula têm projetos, ajuda, autorização de IA e evidências separados; a instituição principal não escolhe o destinatário de uma dúvida que já pertence a uma tarefa.

O cliente referencia `recipientId` ao abrir a tarefa ou `executionId` ao retomá-la. Members resolve origem, proprietário, publicação e direitos com o ator autenticado; não admite origem ou permissões autodeclaradas pelo navegador. Progresso da Jornada continua global por perfil e os fatos válidos são projetados com equivalência/dedupe, sem duplicar conclusão, XP ou posto por abrir outra atribuição. Um projeto de uso próprio só chega à tarefa por compartilhamento/importação autorizados, sem conceder leitura do espaço doméstico inteiro. A execução de uso próprio mantém compatibilidade com IDs e rascunhos históricos.

Publicação em lote tem variante padrão e overrides por perfil destinatário. Preflight valida repertório, licença, aparelho e compatibilidade de cada seleção; publish materializa `initialVariantId` e alternativas autorizadas em cada destinatário. Oficina faz o mesmo por participação estável/item, sem criar uma seleção nova a cada ocorrência. Não obrigar toda a turma à mesma variante nem aceitar variante arbitrária enviada pela criança. Correspondência de etapas entre variantes é publicada pelo Sistema Zero. Aluno sem cobertura ou variante adequada fica com pendência individual e alternativa identificada, sem receber cobrança automática ou tarefa impossível.

Turma institucional precisa comportar até 40 alunos no presencial e no online de formato `classroom`. O formato online `guided_group`, para mentoria e interação intensa, tem até oito alunos. Essas capacidades de construção são distintas dos limites pedagógicos das oficinas oficiais do Sistema Zero e não alteram direitos de conteúdo. Cada criança conserva instrução, variante, editor, projeto, verificações e salvamento próprios; uma fila de ajuda não transforma a tarefa individual em demonstração passiva do professor.

Turma, matrícula e atribuição comum de até 40 alunos não herdam o limite de oito do live legado nem passam a exigir pacote organizador apenas pelo tamanho do grupo. A base continua permitindo as tarefas da Jornada cobertas; biblioteca depende do seu módulo e dos destinatários licenciados. Sala/transmissão e gestão de oficina seguem o adicional próprio, com formato e quotas explícitos.

O planejamento da turma explicita formato, sequência comum, variantes, momentos de teste/jogo e mediação possível no grupo. No `classroom` online, professor ocupa palco único; alunos ficam sem câmera por padrão, levantam a mão e entram em fila pedagógica, com áudio por concessão temporária e revogável, uma pessoa por vez. Não abrir grade de câmeras ou microfones da turma inteira. Educadores e monitores autorizados distribuem acompanhamento dentro dos papéis e limites da unidade; não se promete mentoria individual intensa simultânea para a classe inteira. A fonte e seus apoios precisam estar qualificados para esse formato antes da atribuição/oferta.

Preflight confere formato, lotação autorizada, equipe, dispositivos, conteúdo, rede, executor e capacidade de salvamento. A meta de até 40 depende de implementação e homologação com essa carga, não de trocar o máximo de um formulário. Presencial mantém ausência total de vídeo e prioridade ao tablet. Roster e fila completos são restritos aos educadores autorizados; cada aluno recebe seu projeto, estado e permissões, sem lista privada de colegas ou voz aberta. Ensaiar os percursos completos e os apoios para turma desse tamanho sem reduzir autoria, evidência ou isolamento.

Para curso já concluído, Institutions possui uma participação por destinatário com referências a evidências do Members. `accept_prior` registra o comprovante mínimo de conclusão anterior autorizado. `require_variation` exige, antes de publicar, enunciado e rubrica imutáveis, formatos de resposta, baseline quando houver projeto e revisor/critério de aceite. A nova resposta pertence ao contexto `assignment_variation` no Members: projeto derivado, explicação ou evidência de mediação, sem duplicar conclusão/XP da Jornada. O professor recebe apenas comprovante pertinente e resposta da sua atribuição. Sem rubrica publicada não é possível marcar variação como cumprida.

No início, Members valida destinatário, vínculo atual, licença e pré-requisito mínimo. Resolve uma única revisão/variante e cria tentativa idempotente. A atividade não exige concluir Faísca inteira por padrão; exige somente os conceitos declarados. Se necessário, oferece familiarização dentro do contexto, sem liberar o app livre.

No mesmo perfil, a atividade "Grupos que multiplicam" atribuída pela escola, pela clínica e iniciada na biblioteca familiar gera tentativas distintas, quando cada contexto estiver autorizado. Uma oficina oficial pode acrescentar outra tentativa de produto. O novo vínculo usa o perfil existente e recebe apenas seu próprio contexto; não abre tentativas ou recados das instituições já vinculadas. Encerrar o vínculo da clínica não apaga a tentativa escolar nem encerra a licença familiar independente. O servidor define o contexto; `institutionId`, `grantId` ou `allowBlocks` enviados pelo navegador não criam autoridade.

## 6. Tentativas, etapas e projetos

| Objeto | Invariantes |
|---|---|
| `activity_attempts` | Perfil, revisão, variante, origem verificada, atribuição/destinatário quando houver, estado, início, término e licença de origem |
| `attempt_steps` | Etapa, estado, revisão, último ponto, datas e conclusão; mesmo motor de etapas da aprendizagem |
| `attempt_project_bindings` | Tentativa, ferramenta, projeto, baseline admitido, runtime/versão e vínculo imutável |
| `attempt_evidence` | Tentativa/objetivo, tipo, snapshot/hash, revisão salva, resultado, fonte, ator e momento |
| `practice_facts` | Origem/contexto, objetivo, marcação de habilidade fixada, fato e regra de dedupe |

Curso atribuído usa registro de execução contextual próprio, sem fingir ser atividade de biblioteca: execução estável, origem resolvida no servidor, publicação fixada e bindings de projeto por aula/bloco. Evidência e ajuda referenciam essa execução; agregação global da Jornada consome apenas os fatos autorizados e deduplicados.

Members também possui `workshop_learning_units` (participação estável + item/parte publicada), `attempt_occurrence_links` (encontros autorizados da tentativa/unidade) e `contribution_records` (autoria/apoio por perfil e revisões). Oficina de curso não exige atividade de biblioteca fictícia para registrar evidência. Atividade de vários encontros tem uma tentativa ancorada em participação/item; ocorrência identifica o contexto de cada operação/evidência, sem trocar a identidade da tentativa. Segundo encontro, reagendamento e reposição acrescentam vínculos autorizados à participação estável; não iniciam outra tentativa só porque o `occurrenceId` mudou. Refazer, variar e registrar nova vivência são intenções explícitas e distinguíveis de retomar.

O sujeito da evidência distingue tentativa de atividade, resposta de variação atribuída e unidade de aprendizagem de curso em oficina. Esta última preserva participante, item/parte, publicação, política de equivalência, projeto e ocorrência da evidência, mesmo sem atribuição escolar. `mediated_instruction` registra a instrução conduzida na parte e sua confirmação autorizada; não fabrica progresso de vídeo nem aprova outros objetivos. Eventual crédito no curso global referencia o fato contextual e aplica dedupe/equivalência publicados pelo Sistema Zero. A leitura institucional entrega apenas esse comprovante pertinente, não o progresso doméstico irrestrito.

Estados: `created → in_progress ↔ paused → ready_for_review → completed`; saídas `abandoned`, `blocked_by_policy` e `closed_pending_validation` são explícitas. Bloqueio técnico de uma verificação não torna a criança reprovada. Retomada usa a mesma tentativa. Recomeçar é ação explícita que cria nova tentativa e conserva a anterior. Se a janela de continuidade terminar com validação obrigatória sem fonte profissional autorizada, encerrar como `closed_pending_validation`, preservar etapas/evidências pendentes e manter `completedAt=null`; não marcar aprovação, reprovação ou autoria nova por expirar o prazo.

Unicidade: uma tentativa ativa por destinatário/item/variante quando a política exigir; chaves de operação impedem duplicação por duplo clique. Um projeto inicial individual gera cópia privada por tentativa/ferramenta. Identidade não deriva apenas de `blockId + profileId`; adicionar resolvedor contextual sem mudar IDs históricos das aulas. Cada variante declara bindings de oficinas: ferramenta, baseline, ambiente/release, extensões, curadoria e operações locais. Ações comerciais de licença não são capacidades de runtime. Pinta e Studio podem ter bindings diferentes dentro da mesma tentativa.

Templates de referência não recebem edição da criança. Reserva/upload/commit, recibos selados, revisão causal e limites do protocolo atual continuam obrigatórios. O índice só aponta para revisão confirmada. Conflito entre dois dispositivos resulta em recuperação ou escolha explícita, nunca sobrescrita silenciosa do último trabalho.

## 7. Generalização do player e do runtime

Criar contrato `LearningContext` discriminado para execução da Jornada com origem `self_directed|course_assignment`, tentativa de atividade, participação/unidade de curso em oficina e resposta de variação atribuída. Jornada leva `executionId` estável, `lessonId` e `blockId`; a origem atribuída inclui instituição, atribuição, destinatário e `coursePublicationRevisionId`. Adaptadores resolvem publicação, licença, baseline e progresso; um núcleo compartilhado executa critérios e persiste evidências. O player recebe documento normalizado, capacidades e adaptador de progresso. Não registrar atividades como cursos ocultos nem inventar um curso por turma.

| Código existente da main | Evolução requerida |
|---|---|
| `lesson-draft-access.service.ts` | Manter adaptador de aula; incluir porta de acesso contextual para tentativa |
| `authorize-lesson-runtime.service.ts` | Reutilizar política de capacidade e decisão curta; criar adaptador de tentativa |
| `section-progression.service.ts` | Extrair avaliação e gravação de evidência reutilizáveis; preservar regras da Jornada |
| `lesson-project-id.ts` | Preservar função histórica; adicionar identidade própria de tentativa |
| `domain/creations/creation.ts` | Relacionar criações à tentativa e tool sem sobrecarregar `itemId=blockId` |
| `core/learning/authoring.ts` | Compartilhar blocos/materiais e concorrência; atividade tem agregado e schema próprios |
| `art-slots.ts` e adaptadores Pinta | Resolver slots pela tentativa, evitando pegar arte de outro contexto |

Atividade publicada referencia `publicationFichaRef` imutável para a ficha completa e `learnerDocumentRef` imutável em cada `ActivityStep`. O documento da etapa contém ou referencia seus blocos de instrução, exemplos, controles, apoios e navegação necessários ao player; título, enum de etapa e regra de conclusão não substituem a instrução. Reutilizar o vocabulário de blocos e materiais existente, com referências de ativos e versões recuperáveis.

`publicationFichaRef` resolve todos os grupos obrigatórios da seção3: propósito e autoria, mediação e seus guias por papel, fluxo, estimativas e número de encontros, alternativas de comunicação/acessibilidade, segurança e direitos. Antes de publicar, conferir que ficha, documentos da criança, baseline, ajuda, guias, tempo e alternativa de condução/falha apontam para a mesma revisão e foram ensaiados. Ausência de passo, guia ou fallback necessário bloqueia a publicação, não é tarefa para o mediador improvisar. A ficha completa pode conter informação reservada; o aluno recebe a projeção e os documentos permitidos, nunca gabarito ou guia profissional por conhecer a referência.

As permissões de execução continuam sendo emitidas pelo servidor para perfil, projeto, hash, revisão, baseline, operação e runtime; TTL máximo inicial de 30 segundos, nunca além do direito. Nova operação revalida fonte atual. O worker verifica contrato e assinatura; decisões não ficam reutilizáveis em outro projeto. Revogação bloqueia novas operações; execução já em andamento termina ou é interrompida conforme política de segurança explícita.

A licença local permite apenas ferramentas e extensões necessárias à revisão. Não concede terminal, instalações, ferramenta livre, social global ou acesso a outra atividade. O runtime Python/Pro continua no executor isolado existente, com limites de CPU/memória/tempo/rede. Uma queda do executor gera `verification_unavailable`, preserva trabalho e oferece repetição idempotente.

## 8. Autoria e evidências

Separar três camadas:

1. **Projeto:** o que mudou, que comportamento foi verificado, com qual revisão e baseline.
2. **Percurso:** etapas realizadas, ajuda/apoio escolhido, partidas e fechamento declarado.
3. **Mediação:** registro factual do adulto, no contexto autorizado, sem inferir traço pessoal.

Verificações automáticas não usam percentual de código, contagem de cliques ou igualdade textual com solução. A publicação marca cada critério como infraestrutura preparada ou contribuição esperada. O baseline é executado: um critério já atendido na entrada não pode ser registrado depois como construção da criança sem contribuição correspondente.

Commits preservam ator operador, perfil criador, papel e intervalo de revisões/lease, inclusive ajuda docente e participação de colega. Resultado técnico não equivale à autoria da alteração. Quando adulto/colega operar, vincular evidência da contribuição daquele perfil — escolha, ditado, explicação, adaptação ou construção — antes de afirmar que a criança a realizou. Adulto digitando uma regra ditada pela criança pode ser apoio válido; adulto resolvendo sozinho não se transforma em programação infantil. Não medir cada clique nem penalizar acessibilidade: registrar a contribuição relevante e a autoria real. Uma verificação após devolução do lease pode aprovar o comportamento do projeto, mas só satisfaz a contribuição infantil quando a evidência correspondente existir. `completionMode=with_support` não substitui essa distinção, e o Mapa não conta o trabalho exclusivo do adulto como nova construção da criança.

"Jogar" pode ser confirmado pela criança ou mediador conforme a ficha. Guardar `source=self_report | guardian | teacher | professional | system_check`; um relato não vira observação automatizada. Uma explicação pode ser oral, por escolha, gesto ou demonstração, com registro adequado, sem gravação de áudio obrigatória.

Autonomia e convivência: "alterou o sinal de troca e participou de duas rodadas com ajuda visual" é registro factual. "Aprendeu a esperar" não é resultado inferido do timer. Não criar score clínico, comparação de crianças por frustração ou diagnóstico em etiquetas.

Concluir exige uma política publicada de etapas: IDs estáveis, obrigatoriedade, ordem quando pedagogicamente necessária e composição `all/any` de checks ou confirmações com fontes autorizadas. Todos os checks técnicos aprovados não concluem uma partida obrigatória sem sua confirmação válida. A política e suas rubricas são imutáveis e avaliadas no servidor.

O estado de conclusão pedagógica é `completed`; `completionMode=independent|with_support` e apoios são atributos dessa conclusão, sem desqualificar a realização. `variantId` não muda numa tentativa: escolher outro apoio que altere baseline/critérios cria tentativa sucessora com `predecessorAttemptId`, motivo e mapa de evidências aproveitadas aprovadas. O baseline novo é admitido e verifica compatibilidade; não copiar automaticamente resultados antigos ou reescrever os critérios do passado.

Antes de publicar, conferir o caso de perda de mediação durante a continuidade. Uma regra obrigatória `authorized_confirmation` limitada a professor/profissional continua pendente se aquele vínculo foi encerrado; responsável doméstico, outra instituição, timer ou check técnico não assumem o papel. Durante os 30 dias, permitir o trabalho local já iniciado e mostrar “Projeto salvo; validação pendente”, identificando a etapa sem prometer atendimento futuro. Ao terminar a janela, usar `closed_pending_validation` se ainda faltar essa validação, sem impedir consulta/exportação dos artefatos preservados. Não alterar retrospectivamente uma conclusão válida já registrada.

Alternativa doméstica ou variante sucessora só pode ser oferecida se já estiver publicada, qualificada para esse contexto e coberta pela fonte atual do perfil. Exigir escolha explícita, baseline compatível e evidências verificáveis; manter origem, contribuição e pendências anteriores na proveniência. A sucessora não aprova a tentativa anterior automaticamente, não reabre acesso do ex-profissional e não transfere dados para outro tenant sem autorização própria. Nova licença ou novo vínculo também não reabre por inferência uma validação fechada.

## 9. Jornada, atividades e Mapa de prática

Conclusão de biblioteca não concede posto, XP, moedas, promoção, ranking ou pré-requisito da Jornada. Recompensa visual da atividade pode existir sem valor econômico e sem alterar a régua base. Cursos atribuídos continuam a cumprir suas próprias regras da Jornada.

Aluno que já concluiu um curso pode cumprir tarefa por aproveitamento ou variação, conforme escolha docente. O relatório distingue "realizado antes" de "realizado nesta atribuição". Não duplicar conclusão para forçar entrega escolar.

O Mapa usa fatos de prática com taxonomia/versionamento fixados na publicação/evidência. Deve mostrar "praticou", "construiu", "testou" ou "participou", com contexto e ajuda informada. Não converter uma frequência em prova de domínio. O agregado familiar reúne fontes autorizadas; o institucional filtra suas próprias atribuições e o compartilhamento de Jornada autorizado. Não reinterpretar o passado usando a marcação editorial atual.

### Ajuda, primeira linha e escalonamento

Ajuda pedagógica de tarefa vai ao professor/profissional responsável naquela tarefa e naquele contexto, mesmo que outra instituição seja a principal do perfil. Dúvidas gerais do percurso vão à coordenação ou ao responsável do perfil na instituição principal. Isso também vale para família da Comunidade direta com vínculos institucionais. Perfil sem vínculo ativo tem primeira linha geral no Sistema Zero. A interface mostra o destinatário antes do envio e conserva tarefa/contexto para não entregar a dúvida ao profissional de outro vínculo ou à equipe de um vínculo já encerrado.

Oficina oficial do Sistema Zero tem professor e ajuda próprios no contexto da oficina adquirida. Esse atendimento não abre chat genérico de suporte do Sistema Zero para uma família cujo encaminhamento geral é institucional. A instituição principal não assume a tarefa da oficina oficial nem recebe sua conversa ou projeto por ser principal; o mesmo isolamento vale entre escola e clínica. Seleção e mudança da principal seguem o fluxo autorizado do perfil, sem mudar autoria ou financeiro.

Ajuda pedagógica entre criança e profissional designado é visível aos responsáveis autorizados. Não criar conversa clínica privada: diagnóstico, atendimento e prontuário ficam fora desse canal. Compartilhar uma criação pessoal não concede leitura das demais conversas ou trabalhos da criança. Professores, profissionais, monitores e demais colaboradores autorizados podem escalar ao Sistema Zero com o contexto mínimo necessário, mantendo ator, encaminhamento e resposta rastreáveis, sem transferência irrestrita de dados.

Sistema Zero é dono do suporte ao jogo global e da segurança da plataforma. Exceções formais de financeiro, privacidade e segurança têm canal próprio e não são bloqueadas pela primeira linha institucional; não dão ao educador acesso a pagamento ou pedido privado da família. Mural/Clube locais seguem atendimento e moderação do contexto autorizado, com mecanismos de denúncia e escalonamento de segurança para o Sistema Zero.

## 10. Exemplos e verificações para produção

Os 12 exemplos da revisão 2 são briefs, não conteúdo pronto. As verificações abaixo orientam protótipos; a revisão editorial detalha dados e tolerâncias antes da publicação.

| Biblioteca / exemplo | Contribuição prevista | Verificação e limite |
|---|---|---|
| Escolar · Grupos que multiplicam | Completar cálculo/representação de grupos | Testar 3×4, 4×3 e caso novo; rejeitar total fixo. Troca de personagem não demonstra multiplicação |
| Escolar · Oficina das sílabas | Selecionar/organizar sílabas e recompor palavras revisadas; correção dos encaixes pode vir pronta | Itens revisados por especialista; aceitar alternativas linguísticas previstas, evitar divisão mecânica por letras |
| Escolar · Pizzaria das frações | Representar partes iguais e comparar porções | Denominador coerente, unidade comum e casos equivalentes; cor sozinha não prova fração |
| Escolar · Mercadinho do troco | Completar cálculo e escolhas de compra | Centavos inteiros, múltiplos valores e pagamento insuficiente; sem erro binário de ponto flutuante |
| Escolar · Queda e velocidade | Alterar gravidade/condições e comparar movimento | Mesmo cenário/tempo inicial para comparação; unidades e aproximações declaradas; simulação não promete física integral |
| Escolar · Rede do jardim | Montar relações e efeitos num sistema simples | Regras ecológicas revisadas e casos de mudança; não apresentar associação inventada como fato natural |
| Autonomia · Minha vez, sua vez | Completar/adaptar sinais e regra de alternância | Regra troca turno; participação/espera é registrada pelo mediador, sem inferência automática |
| Autonomia · A ponte que se refaz | Montar/revisar a ponte, testar travessia e comparar soluções; teste/desfazer vêm preparados | Tentativa de travessia sem êxito é parte do desafio; erro técnico do sistema é indisponibilidade, sem leitura pedagógica |
| Autonomia · O plano do resgate | Organizar passos e experimentar plano | Aceitar sequências alternativas viáveis; não medir planejamento humano por velocidade |
| Autonomia · Outro caminho para chegar | Criar outra rota/regra e comparar | Mais de uma solução funcional; apoio disponível, sem obrigar erro ou frustração |
| Autonomia · Jardim em dupla | Definir papéis e ações compartilhadas | Participantes e contribuições declaradas separadamente; operador do mouse não recebe toda autoria |
| Autonomia · Pistas que eu escolho | Escolher sinais/apoios relevantes e adaptá-los | Verificar configuração do jogo; escolha de ajuda não reduz mérito nem comprova diagnóstico |

Para duplas, criar `shared_learning_sessions` e `session_participants` no Members com owner discriminado: instituição, oficina oficial ou família quando a publicação admitir uso doméstico compartilhado. Não inventar instituição para oficina oficial. A sessão possui bindings de projetos por ferramenta, não um único arquivo; cada participante mantém tentativa individual e contribuição vinculada. Operador por turno, mediador, permissões e retirada são explícitos. Cada participante precisa de direito próprio aplicável à atividade; o grupo não empresta licença, vaga ou autorização profissional a outro perfil. Uma revisão compartilhada pode comprovar o funcionamento do jogo para ambos, mas não substitui a evidência de contribuição de cada criança. Exportação individual sanitiza dados de colegas/guias; retirar participante impede novos acessos compartilhados e preserva seu histórico autorizado. Não concede acesso a projetos pessoais de outros participantes.

Sessão institucional admite somente perfis com vínculo ativo naquela instituição, independentemente de ela ser principal ou de existirem outros vínculos. Sessão oficial do Sistema Zero ou doméstica autorizada não altera a instituição principal nem compartilha vínculos, relatórios ou guias institucionais. Irmãos e crianças com escola/clínica diferentes mantêm esses limites mesmo quando participam de uma experiência compartilhada permitida.

## 11. Materiais, exportação e autoria da criança

Exportação inclui projeto da criança, formatos suportados, referências de licença e contexto mínimo de autoria. Exclui gabaritos, guias restritos, observações de adultos e dados de outros participantes. Projetos que usam ativos sem redistribuição precisam de variante exportável ou aviso anterior compatível com a oferta; não descobrir a impossibilidade depois de prometer exportação.

Cópia para espaço pessoal é uma ação explícita; preserva proveniência, remove contexto sensível e revalida as capacidades disponíveis. Copiar o arquivo não concede direito de executar recurso premium livre. A família pode guardar fonte/arte permitida durante a janela prometida, mesmo que já não possa iniciar outra atividade.

### Reutilizar uma atividade construída em outro espaço

O responsável, ou a criança dentro de permissão familiar específica, pode selecionar uma criação própria para reutilização autorizada. O mediador não enumera o acervo privado da criança. Reuso em execução, atribuição ou oficina utiliza `ProjectImportProposal`, conforme contratos/API do capítulo05: fonte com `projectId`, `savedRevision` confirmada e hash; alvo discriminado `JourneyExecution`, `AssignmentRecipient` ou `WorkshopEnrollmentItem`; finalidade, origem/destino resolvidos pelo servidor e provas de autoridade/compartilhamento correspondentes. O objeto não aceita contexto ou permissão autodeclarados pelo navegador.

A proposta tem estados `proposed → approved → consuming → consumed`, com saídas `declined`, `expired` e `revoked`. Validade de 24 horas desde a criação, sem reiniciar ao aprovar. A família, por ator autorizado para esse perfil e finalidade, vê e aprova exatamente a revisão e o recorte a compartilhar, o destino e os dados incluídos. Atualização posterior do projeto não troca a revisão aprovada pela última versão silenciosamente: para outro recorte/revisão, emitir nova proposta e novo aceite. A prévia não revela recados, guias profissionais ou trabalhos não escolhidos.

Antes de consumir, Members revalida estado/prazo/versão, ator e relação com o perfil, prova da origem, direito e módulo de conteúdo no destino, licença dos ativos, revisão/variante e compatibilidade. Aprovação familiar não compra biblioteca nem ativa módulo institucional ausente. Consumir é operação atômica com chave idempotente e um único resultado derivado por proposta: reivindicar a versão, criar/vincular cópia privada à execução/tarefa/item admitido e registrar `resultProjectId`/resultado. Se houver upload entre etapas, usar a operação durável/reserva e confirmar somente após commit válido, com retomada/fencing; não manter HTTP dentro da trava. Duas requisições não criam duas cópias. Repetição retorna o resultado já criado, sob autorização atual; expiração/revogação anterior ao consumo não permite efeito novo. Resultado desconhecido em `consuming` é reconciliado, sem reimportar por outra chave.

A importação não altera o projeto de origem; a revisão confirmada e aprovada permanece imutável, mesmo se seu autor continuar criando revisões posteriores. O destino recebe cópia derivada privada, proveniência e somente o recorte aprovado, sem acesso editável ao original ou enumeração do restante do acervo. Se o destino ou sua publicação mudarem de modo incompatível antes do consumo, recusar o consumo e solicitar nova proposta/aceite; não corrigir o alvo silenciosamente. Dados indevidos no próprio jogo exigem revisão/correção, sem promessa de sanitização semântica infalível. Quando a finalidade for apenas comentário, usar compartilhamento limitado próprio, sem fabricar execução/atribuição de biblioteca, conceder guia profissional ou importar critérios de conteúdo não licenciado.

A política publicada admite `fresh`, `accept_prior_project` ou `require_new_variation`. Registro técnico anterior pode ser aproveitado com proveniência e nova verificação quando necessária, identificado como construção anterior. Partida, mediação, contribuição nova e fechamento pertencem à experiência atual e não são preenchidos pela importação. Solução incompatível exige nova variante/adequação explícita. Uma evidência reaproveitada não vira nova autoria, XP ou conclusão global duplicada.

## 12. Condições de aceite da aprendizagem

Baseline e soluções alternativas passam pelo pipeline editorial. Um baseline completo ou uma regra feita só pelo adulto não gera evidência falsa de autoria infantil. O mesmo projeto reaberto conserva revisão e ambiente; atividade de dois encontros mantém tentativa estável. Atribuições da escola, da clínica e da família no mesmo perfil não colidem; uma turma pode ter variantes individuais autorizadas. Segunda instituição usa o perfil existente, sem duplicá-lo. Encerrar um vínculo corta a leitura da sua equipe e mantém os outros vínculos e o trabalho/exportação da criança nos prazos previstos; confirmação profissional ausente permanece pendente, com `closed_pending_validation` e `completedAt=null` ao fim da janela, sem falsa conclusão. Irmãos podem ter instituições principais diferentes. Mudar a principal não transfere tarefas, projetos, autoria, financeiro ou leitura de outro espaço. Reutilizar projeto anterior preserva proveniência e exige nova vivência quando prevista; proposta expirada/revogada não importa, revisão nova pede novo aceite e consumo concorrente gera um só resultado. Oficina de curso registra evidência contextual sem atividade fictícia. Falha de rede não perde trabalho nem conclui a etapa. Uma atividade funciona com IA desligada. Guia profissional não aparece no download infantil. Professor não altera um template publicado. Exportação é testada no formato anunciado e não inclui dados de acompanhamento. Base B2B sem adicional não atribui biblioteca; licença completa ativa incorpora uma nova publicação elegível sem outra compra e a mantém fora de tentativas já fixadas. Licença expirada não abre publicação nova nem elimina outra fonte vigente. Dupla oficial funciona sem instituição fictícia e sem emprestar licença de um participante ao outro. Ajuda pedagógica usa responsável pela tarefa, é visível ao guardião e admite escalonamento autorizado; primeira linha geral segue a principal, sem bloquear canais formais privados do Sistema Zero. Professor de oficina oficial atende seu contexto sem criar chat genérico de suporte avulso para o perfil vinculado.

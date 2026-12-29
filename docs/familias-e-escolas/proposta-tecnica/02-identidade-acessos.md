# 02 · Identidade, instituições e autorização

## 1. Identidade canônica e custódia

O `profileId` do Auth continua identificando a criança. Entrada na escola, compra, troca de responsável e saída institucional não criam outro perfil. Conta adulta autenticada, perfil infantil beneficiário, responsável financeiro e profissional executor são identidades diferentes.

Criar `family_accounts` com `familyId` durável, independente do login adulto. `family_members` associa adultos e suas permissões administrativas/financeiras; `profile_guardians` continua controlando a responsabilidade por cada criança. Comprar, pagar e administrar uma família não são o mesmo papel. Licença familiar pertence à família; o documento monetário preserva comprador/pagador históricos. Excluir ou substituir o principal não invalida licença paga nem transfere automaticamente dívida ou compras pessoais a outro adulto. Ser membro administrativo não concede acompanhamento de todas as crianças; ser responsável por um perfil não concede administrar a família ou seu financeiro.

O modelo atual exige `account_user_id` no perfil. Ampliar o agregado com custódia discriminada: `family_account`, `institutional_provisional` ou `recovery_pending`. No provisório, a instituição verificada assume custódia operacional temporária, sem receber autoridade parental ou acesso familiar. Recuperação exige caso supervisionado. Não criar e-mail fictício nem uma conta adulta da escola para ser dona de todas as crianças.

| Objeto no Auth | Campos essenciais e invariantes |
|---|---|
| `family_accounts` / `family_members` | Família durável, estado, principal administrativo opcional em recuperação; membros adultos, permissões, início/fim e versão; sem cascata de exclusão por login |
| `profiles` ampliada | `id`, estado/admissão, `custody_kind`; `family_id` obrigatório somente na custódia familiar, instituição somente na provisória e `recovery_case_id` somente na recuperação; três combinações exclusivas por CHECK |
| `profile_guardians` | Perfil, conta adulta, papel principal/acompanhante, permissões explícitas, convite/aceite/verificação, estado e versão de autorização |
| `guardian_invitations` | Remetente autorizado, destinatário normalizado, hash do segredo, validade, estado, consumo único e perfil |
| `profile_consent_decisions` | Perfil, finalidade, contexto, texto/política e versão, decisão, responsável/autoridade comprovada, início/fim e trilha de substituição; fonte canônica das decisões familiares |
| `institution_links` | Sujeito `(id,type)`, instituição, papel, estado, início/fim, origem, versão; aluno é perfil, trabalhador é conta |
| `profile_principal_affiliation_preference` | Perfil, vínculo ativo escolhido como principal de ajuda geral, versão e estado `selected\|needs_selection\|not_applicable`; no máximo uma preferência principal por perfil, sem limitar quantidade de vínculos |
| `institution_devices` | Instituição/unidade, credencial com hash, estado, política, expiração/rotação e última atividade |
| `institution_study_sessions` | Dispositivo, perfil, instituição, turma/sessão de aula, prazo, versão de autoridade e estado |
| `institution_badges` | Identificador opaco, perfil, instituição, versão/validade, segredo protegido quando aplicável; revogável |

Constraints: custódia familiar exige `familyId`, não a existência de um login principal específico. Provisória exige instituição; recuperação exige caso, sem proprietário fictício. Um guardião principal ativo por perfil familiar e um principal administrativo por família, sem equivalência automática entre esses papéis. Toda referência polimórfica usa `(subject_type, subject_id)`, mesmo quando UUIDs coincidem.

**Decisão final: o mesmo perfil pode ter vários vínculos institucionais ativos simultaneamente.** Escola e instituição parceira podem acompanhar a mesma criança, cada qual no próprio contexto autorizado. Irmãos também podem ter conjuntos e instituições principais diferentes. Contas adultas podem trabalhar em várias instituições com permissões próprias. Auth impede duplicidade de vínculo de aluno ativo no par `(profileId,institutionId)`, sem unicidade global somente por perfil. Família escolhe uma instituição principal entre seus vínculos ativos para ajuda geral; tarefa, oficina, plano e espaço social conservam seu owner e responsável específicos. Principal não representa exclusividade, propriedade do perfil nem autorização para ler os demais contextos.

A admissão do Members precisa aceitar `LearnerIdentity` com custódia explícita, sem inventar `accountId`. Portas atuais que exigem conta para todo aprendiz serão ampliadas com validadores e adaptadores de compatibilidade. A matrícula institucional resolve a licença provisória; o perfil provisório não recebe compra, ferramentas livres, social público, voz ou IA conversacional por essa condição. A área dos pais só nasce após associação validada.

Criação/admissão avalia a capacidade da fonte efetiva, incluindo licença familiar, biblioteca avulsa, jogo avulso, ingresso oficial e matrícula institucional. Não manter o requisito legado de assinatura familiar como condição universal para criar o perfil de uma compra independente. Reserva/alocação e criação idempotente impedem ultrapassar a capacidade; uma fonte não amplia as vagas de outra. Gratuidade de avatar/quarto não cria limite de perfis ilimitado nem uma concessão comercial artificial.

Sessão identifica `actorUserId` real quando houver adulto, `effectiveProfileId`, `familyId` quando aplicável e contexto institucional verificado. Um `familyId` enviado pelo navegador nunca comprova participação: Auth resolve relação atual e permissão por ação. Não substituir silenciosamente `x-auth-user-id` por `familyId`; cabeçalhos, claims e portas antigas recebem adaptador identificado. No legado, `accountId` pode significar o UUID do usuário dono; a tradução usa o mapeamento persistido, não coincidência de valores. Pagamentos e snapshots mantêm `buyerUserId`/referência de pagador histórico, enquanto cobertura/alocações usam `familyId`. Criações continuam identificadas pelo perfil e seus IDs existentes.

### Aferição etária e autoridade verificável do responsável

Auth mantém a decisão de aferição etária e de responsabilidade: fonte/evidência referenciada, método, finalidade, nível de confiança, faixa apurada, momento, validade e política aprovada. Data informada, ano escolar, e-mail verificado e identidade de adulto não são provas equivalentes; conhecer nome/nascimento também não comprova responsabilidade. O servidor resolve a faixa necessária à operação e a autoridade do guardião, sem aceitar declaração do navegador como permissão. Ator financeiro pode comprovar sua compra sem receber autoridade parental.

Aplicar verificação proporcional ao risco e progressiva por operação: entrada educacional restrita, participação social, comunicação com adultos, mídia, consentimentos e transferência de responsabilidade podem exigir provas distintas. Estado pendente/inconclusivo oferece regularização e tratamento humano, mantendo apenas operações já autorizadas pela política correspondente; não libera recurso de maior risco por ausência de informação. Provisório escolar segue a autorização e a custódia operacional verificadas, sem fabricar aceite parental digital nem exigir conta familiar fictícia para a aula permitida.

Minimizar dados: consumidores recebem faixa/decisão e referências de prova quando suficientes, não cópia de documento, nascimento completo ou material de verificação. Coleta documental/biométrica não é requisito universal de todo serviço educacional; só usar método necessário, justificado e aprovado para a finalidade, com alternativa e retenção próprias. Mudança de faixa, conflito, alteração de guardião ou expiração da prova reavalia as ações atingidas e suas versões, sem apagar autoria ou converter atividade em diagnóstico.

Antes do lançamento, aprovar política de aferição/guardiões, controles graduais, tratamento de divergências, acessibilidade, retenção e prova dos fluxos, com responsável e revisão normativa. Referência oficial: [ANPD — orientações preliminares e cronograma para aferição de idade no ambiente digital](https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-publica-orientacoes-preliminares-e-cronograma-para-afericao-de-idade-no-ambiente-digital). As orientações vinculam aferição confiável à proteção da privacidade; a implementação deve conferir normas e orientações vigentes ao lançar, sem presumir que uma técnica específica seja obrigatória para todas as finalidades.

## 2. Segundo responsável e autoridade familiar

O principal convida outra conta adulta. O destinatário autentica a conta correta, confirma aceite e recebe somente as permissões concedidas: acompanhar, conversar, organizar atividades, autorizar recursos ou administrar pagamento. A permissão financeira não é automática. Transferência de principal, disputa ou falecimento seguem procedimento de equipe com verificação, justificativa, dupla aprovação para transferência e trilha de auditoria.

Revogar responsável invalida acesso a perfis, conversas, downloads e dispositivos delegados nas operações seguintes. Não basta retirar o nome da tela. O perfil conserva autoria e histórico. Um acompanhante não pode reinvitar a si após revogação nem elevar o próprio papel. Consentimentos de publicação e voz registram perfil, finalidade, versão do texto, autor real e momento.

Consentimento é um registro versionado por finalidade, não o último booleano gravado. Negativa vigente de responsável autorizado prevalece sobre aceite de outro; somente seu autor pode retirá-la, ou procedimento verificado de mudança de responsabilidade pode substituí-la. Revogar o autor invalida seus aceites opcionais para novas operações e solicita novo aceite válido; negativas não desaparecem automaticamente em uma disputa. Concorrência exige versão esperada. Escola/profissional não pode resolver conflito parental elevando a permissão.

Auth é dono da decisão familiar para acompanhamento, publicação, voz, mídia ao vivo e captação/gravação, com finalidade e contexto distintos. Autorizar voz para recado não autoriza câmera, transmissão ou gravação; contratar um pacote com gravação também não autoriza captação. Institutions guarda pedido, prova de pertença e referências/projeções dessas decisões; Members/live guarda política de execução, estado de mídia e recibos das decisões consultadas. Uma projeção atrasada não pode autorizar nova leitura, captação ou publicação depois da retirada na fonte. Comandos sensíveis exigem ator real e autenticação recente conforme a política; suporte não concede consentimento em nome da família.

Excluir conta adulta não equivale a excluir a criança. Alterar explicitamente `Auth user.repository.deleteById()`, que na main remove perfis do proprietário: antes de excluir, resolver transferência consentida para responsável elegível ou `recovery_pending`, preservar fontes independentes e impedir cascata destrutiva. Remover a conta financeira não transfere sua dívida nem suas compras automaticamente ao acompanhante. Direitos da criança e obrigações monetárias seguem operações próprias; exclusão definitiva do perfil é outro pedido verificado.

Backfill: criar uma família para cada proprietário legado e sua relação principal; usar ID durável próprio e mapeamento legado explícito. É permitido preservar o UUID anterior no namespace de família para evitar renomear blobs, mas `userId` e `familyId` continuam tipos/autoridades distintos. Members passa a resolver licença e alocação por `familyId`; os campos antigos ficam apenas como compatibilidade controlada. Exclusão do login não apaga família, licença, projeto, saldo monetário ou recibo. Se não houver adulto autorizado remanescente, suspender administração e abrir recuperação, preservando período pago e acesso por fontes institucionais válidas.

## 3. Cadastro, importação e associação da criança

Institutions possui `learner_registrations`: registro institucional, turma pretendida, referência externa, dados mínimos, contato do responsável e estado. Importação CSV usa prévia, validação de colunas, relatório por linha, chave de lote e chave estável por registro. A mesma importação repetida não cria outra matrícula. Nome/data de nascimento servem para revisão assistida, nunca como prova suficiente para associação automática a um perfil existente.

Fluxo completo:

1. Coordenador importa ou cadastra o aluno. Valida capacidade contratual e `provisional_access_policy` aprovada para tipo de instituição/modalidade: finalidade, prova exigida, ator verificador, texto/versão, validade e ações. Escola registra a autorização aplicável ao uso educacional; parceira exige aceite familiar verificável para uso provisório mediado. Aprovação interna não substitui esse aceite. Sem política/prova válida, manter registro pendente e impedir sessão. Provisório tem vigência inicial proposta máxima de 30 dias, renovável somente por regularização verificada.
2. Se já houver perfil familiar, o responsável aprova a associação por sessão autenticada. Sem aprovação, o profissional não recebe acesso ao perfil existente.
3. Se ainda não houver associação, Institutions solicita perfil provisório ao Auth com `requestId=registrationId`; Auth admite uma única identidade no Members por operação durável.
4. O aluno pode participar da aula no dispositivo institucional com direitos restritos, sem aguardar preenchimento doméstico. Se não houver autorização válida para esse uso, a matrícula aguarda regularização.
5. O bilhete dirige o adulto ao fluxo de associação. Auth é o único dono da geração vigente, segredo/hash, destinatário e consumo. Institutions solicita emissão/reemissão por comando idempotente e mantém só referência/estado. Contém segredo aleatório, não dados pessoais em QR; validade inicial proposta de sete dias. Reemissão invalida a geração anterior na mesma autoridade.
6. O adulto autentica-se e escolhe associar uma criança já existente ou reivindicar o provisório. O serviço verifica destinatário esperado, legitimidade e possíveis conflitos. Situação inconclusiva vai à revisão humana, sem revelar perfis de outras contas.
7. A associação é transacional no Auth: confere geração vigente, destinatário, validade e versão de custódia; consome o bilhete e altera a custódia sem trocar `profileId` quando o provisório é canônico. Institutions recebe confirmação por evento idempotente. Reemissão concorrente com consumo tem um único resultado válido pelo lock/versão no Auth.

Se o adulto já tem outro perfil legítimo da mesma criança, não fazer merge automático de bancos. Criar operação assistida de conciliação com dois IDs, prova, relatório de impacto e plano de preservação. Projetos podem ser transferidos por procedimento com proveniência; conclusões equivalentes exigem política explícita. Não somar moedas, XP, certificados ou duplicar conquistas. O perfil descontinuado aponta para o canônico e fica bloqueado para novas atividades após conclusão da transferência.

Encerrar a instituição custodiante revoga suas sessões e invalida bilhetes dependentes dessa autoridade. O perfil entra em recuperação supervisionada, conservando ID e arquivo; custódia operacional provisória é distinta da lista de vínculos e da preferência principal de ajuda. Transferência de custódia exige prova, aceite da nova unidade e operação Auth auditada; não encerra os outros vínculos autorizados. Durante recuperação, outra fonte/vínculo já válido pode sustentar estudo no próprio contexto; claim/exportação exige responsável verificado ou procedimento de recuperação, nunca apresentação do crachá. A recuperação não reativa a instituição encerrada nem libera uma nova por inferência. O prazo de retenção conta do fim da última finalidade válida.

### Código de parceria e decisão da família

Institutions é dono do código comercial opaco/versionado e do pedido de vínculo; código não é bilhete de custódia. Consulta pública retorna apenas identidade comercial da parceria, estado e condições propostas, sem aluno, família pagante ou dado de acompanhamento. Código válido não prova pertença nem autoriza acessar uma criança.

Responsável autenticado consulta código → escolhe perfil sob sua responsabilidade atual → vê finalidade, dados compartilhados, mediador/pacote e termo → aceita ou recusa → instituição verifica pertença → ativação durável. O pedido guarda separadamente `familyDecision=not_requested|accepted|declined|withdrawn`, como projeção da decisão Auth referenciada, e `institutionDecision=pending|approved|rejected`, de propriedade de Institutions, com texto/versão, ator e vigência. Só ativar acompanhamento com as duas decisões válidas e as demais condições. Cadastro escolar provisório mantém sua base autorizada específica, sem fingir aceite parental.

Família pode retirar o compartilhamento ou pedir saída de um vínculo por operação própria: invalidar aquele acompanhamento imediatamente, encerrar somente suas fontes institucionais e reconciliar sua licença/continuidade. Outros vínculos e plano familiar pago continuam válidos. Instituição não reativa consentimento retirado; um novo convite requer novo aceite. Oferta com desconto é cotada somente depois de elegibilidade verificada; não cobrar antes e deixar acesso indefinidamente pendente.

### Vínculos simultâneos e preferência principal

Cada novo vínculo depende de aceite familiar e aprovação de pertença próprios, além dos gates de licença/ativação. Não depende de encerrar os demais e não cria outro perfil da criança. A família vê quem acompanha cada contexto e escolhe uma instituição principal ativa para a ajuda geral do perfil. Trocar a preferência principal altera somente esse destino geral: não encerra matrícula, licença, tarefa, comunidade local ou canal dos outros vínculos. Dúvida de tarefa/atividade/oficina vai ao responsável de sua origem; a principal não ganha leitura desse contexto.

Auth valida ativação sob lock/versão do vínculo e unicidade do par perfil/instituição. Preferência principal é operação separada, com `expectedPreferenceVersion`, referência a vínculo ativo e ator familiar autorizado. Conferir estado atual ao escolher e ao consumir a preferência; gravação/encerramento concorrentes não deixam uma instituição inativa como principal válida. Replay de ativação encerrada é rejeitado/compensado e não ressuscita vínculo retirado. Preparação e concessão de direitos continuam duráveis por origem, sem tocar fontes independentes.

Encerrar um vínculo corta imediatamente o acompanhamento e as sessões dos profissionais daquela origem; não revoga os profissionais dos outros vínculos. Se era principal, limpar a preferência, sinalizar `needs_selection` e pedir escolha de outro vínculo ativo. Com mais de um destino e sem escolha, dúvida geral permanece em rascunho/caso `route_pending` visível somente à família até ela selecionar o destino; não atribuir instituição aleatória, transmitir a todas as coordenações ou enviar ao Sistema Zero enquanto houver vínculo. Com um único vínculo ativo, sugerir esse destino e obter confirmação, salvo regra de escolha automática já expressamente aceita pela família; não fingir novo aceite. Depois de escolhido o destino, falta de docente vai à sua coordenação. Sem nenhum vínculo ativo, preferência fica `not_applicable` e o atendimento geral é do Sistema Zero.

Projetos, evidências e histórico conservam owner/origem e não aparecem automaticamente a outra instituição, principal ou não. Graça de 30 dias para atividades iniciadas beneficia somente a criança e não mantém permissões do ex-profissional. Arquivamento/exportação escolar seguem finalidade e retenção contratadas, sem continuar o acompanhamento operacional. Compartilhamento de artefato específico depende de procedimento explícito, sem transportar observações de outro espaço.

O `pricingProgramId` é da família e permanece único por competência; não é a preferência principal individual. Irmãos ou o mesmo perfil com vários vínculos não contam como duas famílias nem concedem desconto cumulativo. Trocar principal ou adicionar vínculo não reescreve a prova de volume do período já apurado nem transfere automaticamente o programa comercial.

## 4. Estrutura institucional

| Agregado em Institutions | Conteúdo e regras |
|---|---|
| Instituição/unidade | Tipo escola/parceira, CNPJ ou identificação contratual, contatos, responsável contratual, estado e unidades |
| Equipe | Conta adulta, papel, unidade, escopos, início/fim e convite; vínculo não concede acesso a todos os alunos |
| Matrícula | Perfil/registro, instituição, período, aprovação, permissões de acompanhamento, consentimentos e motivo de saída |
| Turma/grupo | Ano/período, segmento, professores responsáveis, calendário pedagógico e participantes com vigência; ocorrências/reservas de oficinas têm autoridade no Members/live |
| Atribuição | Curso ou revisão de atividade, variante, instruções, prazo opcional, destinatários, mediadores e edição |
| Plano combinado | Perfil/contexto, metas observáveis, itens de Jornada/biblioteca, apoios, revisão e encerramento |
| Sessão mediada | Grupo/perfil, atividade/tentativa, participantes, autorização temporal de ferramentas/IA e fechamento |
| Contrato e vagas | Regras versionadas, reserva, ocupações, faturas e cobertura de conteúdo |
| Recados | Thread contextual, participantes autorizados, mensagens, leitura e retenção |

Matrícula: `requested → awaiting_approval → activating → active → suspended | ending → ended`, com saída `rejected` antes da ativação. O estado `activating` admite reconciliação de vínculo e licença, mas não autoriza leitura sensível até os passos obrigatórios estarem confirmados. Pagamento, aprovação de pertença, consentimento, vínculo e licença são fatos separados. Compra pelo código não comprova que a família pertence à instituição.

Equipe: `invited → accepted → active → revoked`. Reenviar invalida segredo anterior. Revogação encerra sessões institucionais, permissões de leitura, assinaturas de eventos e links de download ainda não utilizados quando tecnicamente revogáveis. A coordenação designa substituto; o histórico pertence ao espaço, não à conta do ex-profissional.

## 5. Matriz de permissões

| Ator | Pode | Limite obrigatório |
|---|---|---|
| Criança | Abrir conteúdo próprio licenciado, criar, testar, jogar e entregar | Sem área financeira, lista de alunos, troca de responsáveis ou guias privados do profissional |
| Responsável autorizado | Acompanhar perfis permitidos, ver registros destinados à família, exportar e conversar | Financeiro somente com permissão; sem dados de outras crianças |
| Professor | Atribuir e acompanhar alunos das próprias turmas, registrar rubrica e conversar em thread escolar | Sem compras da família, trabalhos domésticos e registros da clínica |
| Profissional parceiro | Planejar/acompanhar crianças designadas e trocar mensagens pedagógicas visíveis ao responsável | Plano adulto-adulto; sem canal clínico secreto, prontuário ou acesso a outro contexto institucional |
| Coordenador escolar | Administrar turmas, equipe, calendário e relatórios escolares permitidos | Sem assumir papel de responsável nem ler acompanhamento clínico |
| Coordenador parceiro | Administrar equipe e operação/vagas | Plano individual somente se também designado para acompanhamento ou substituição autorizada |
| Financeiro institucional | Contrato, vagas faturáveis, faturas e comprovantes | Sem projeto, mensagens e observações pedagógicas |
| Organizador/educador delegado | Selecionar, agendar, conduzir, auxiliar ou revisar gravação nas ações/unidades/turmas concedidas | Pacote ativo e delegação atual; sem autoria editorial, autoridade parental ou assinatura infantil fictícia |
| Suporte Sistema Zero | Operações necessárias com caso e razão | Prévia somente leitura por padrão; mutação privilegiada separada e auditada |
| Worker S2S | Comando/evento explicitamente autorizado ao consumidor | Sem herdar autoridade genérica de admin |

Instituições simultâneas ou sucessivas da mesma criança não compartilham dados automaticamente. Instituições de irmãos também não compartilham dados pela família comum. O responsável vê painel pessoal com origem identificada; cada instituição recebe apenas suas atribuições, registros permitidos e indicadores de Jornada expressamente compartilhados. Professores não acessam perfil inteiro ou trabalho de outro contexto pelo ID presente na tarefa. Ser a principal de ajuda geral não amplia esse recorte.

## 6. Direitos positivos e resolução

`AccessGrant` no Members declara beneficiário, origem, recurso, ações, escopo, validade, versão e contrato de suporte. Exemplos de recursos: toda a Jornada por audiência, ferramenta local de aula, ferramenta livre, comunidade global, biblioteca/acervo, tentativa específica, Mural/Clube local, pacote organizador e relatório de atribuição.

Fontes possíveis: compra familiar, licença de biblioteca, vaga institucional, vínculo por código, bolsa, ingresso oficial de oficina, pacote organizador, concessão manual documentada ou contrato legado identificado. Não usar prefixo arbitrário de SKU como autoridade, nem "qualquer entitlement diferente dos conhecidos" como plano completo.

Beneficiário é discriminado como perfil, família durável ou instituição. O grant de pacote organizador pertence à instituição/contrato; a conta adulta só exerce as ações permitidas por sua delegação atual. Não criar perfil infantil ou licença familiar para autorizar o organizador. Grant comercial e permissão do ator são condições cumulativas: pagar o pacote não concede ao financeiro ler projetos, e designar educador não amplia quota contratada. Oficinas oficiais da plataforma usam autoridade interna própria, sem instituição fictícia.

Ordem da decisão:

1. Validar ator real, sessão, perfil, custódia e admissão.
2. Resolver o recurso no serviço proprietário; validar relação ator→perfil/contexto.
3. Ler política atual de segurança, consentimentos, revogação e turma/designação.
4. Encontrar uma fonte válida para **aquela ação**. Direitos independentes somam permissões; expirar um não revoga os demais.
5. Intersectar licença, curadoria editorial, capacidade do runtime, política etária e controles familiares.
6. Emitir decisão com razão estável, origem escolhida, prazo e versão; revalidar no commit/execução relevante.

Estados de decisão: `allowed`, `denied`, `temporarily_unavailable`. Indisponibilidade do Auth não vira autorização e não é exibida como "compre novamente". Downloads, exportação, runtime, IA e social passam pela mesma fronteira. Claims JWT ajudam a localizar contextos; não são prova suficiente de vínculo profissional atual.

## 7. Licenças e escolha de perfis

Até dois perfis escolhidos no plano familiar, com adicionais expressamente contratados. Licença familiar de biblioteca tem cobertura própria de até dois perfis escolhidos, independente do plano base; perfil extra familiar não amplia essa licença. Licença adicional pode cobrir outros perfis conforme sua capacidade expressa. Não confundir família beneficiária com a conta de login do comprador.

A escolha é explícita e transacional. Não escolher os mais antigos automaticamente. A licença registra `allocationId`, família, perfil e período; concorrência não ultrapassa capacidade. Correção antes de uso é permitida pelo responsável com permissão de alocação. Após início de atividade, troca de beneficiário exige suporte com razão e preserva o uso anterior na trilha; não permite rodízio ilimitado numa licença de dois lugares. A regra aparece no resumo da compra antes da contratação.

Base B2B paga por escola/instituição concede à criança matriculada todos os cursos da Jornada da audiência aplicável, ferramentas dentro das aulas e Mural/Clube locais autorizados. A escola não compra apenas um recorte de cursos por atribuição. A seleção do mediador organiza acompanhamento; não redefine o catálogo de cursos já incluído. Ferramenta livre fora da aula, comunidade global, Arquipélago, oficinas e bibliotecas são fontes adicionais explícitas. Avatar e quarto são capacidades nativas gratuitas do perfil admitido, inclusive provisório ou coberto somente por licença avulsa: não exigem SKU nem grant de compra. Isso não concede itens premium, moeda, progressão ou visita social irrestrita; controles de idade, segurança e participação continuam aplicáveis.

Comunidade direta de R$97 concede Jornada e criação livre nos perfis cobertos, com Arquipélago incluído. Parceria familiar mantém essa base B2C, com jogo avulso. Mural/Clube e moderação seguem os espaços autorizados descritos abaixo; nenhum dos planos concede comunidade global incondicional. Um vínculo pode dar elegibilidade ao preço familiar, mas não matricula o irmão, não concede acompanhamento sobre sua vida privada e não inclui biblioteca/oficina por inferência. A licença institucional de biblioteca, quando contratada, pertence apenas às crianças vinculadas cobertas. Biblioteca familiar independente permite seu uso doméstico qualificado, sem abrir o guia reservado ao profissional.

A política atual resolve Mural/Clube por espaço: cada instituição mantém seu ambiente local licenciado e moderado pelo próprio owner; sem vínculos, o perfil usa o espaço Sistema Zero para o qual tenha direito. Com vários vínculos, a criança escolhe um destino permitido para a postagem, sem fundir audiências ou tornar o projeto público em todos. Preferência principal de ajuda não exclui os outros espaços autorizados. Atendimento geral de perfil vinculado vai à principal, independentemente de a família pagar R$97 direto ou avulsos; tarefa/oficina vai ao responsável da origem. Segurança do Arquipélago, denúncias/privacidade e financeiro seguem canais próprios. Avatar/quarto continuam gratuitos, com controles sociais.

Atividade iniciada na biblioteca familiar, curso da Jornada feito por iniciativa própria e criação doméstica podem não ter mediador institucional designado. Nesse caso a dúvida é ajuda geral: com vínculos, segue a principal; sem vínculos, Sistema Zero. A família pode compartilhar só o trecho necessário para o caso, com audiência/finalidade explícitas. Esse atendimento não concede guia profissional, catálogo institucional, projeto privado inteiro ou dados de outra instituição. A principal pode orientar e escalar com `support_escalate`, sem exigir que compre a biblioteca doméstica para tratar a pergunta; acesso profissional ao acervo continua sendo outro direito. Oficina oficial preserva seu educador de origem e não segue essa regra de ausência de mediador.

Biblioteca familiar licencia todo o acervo do catálogo familiar daquela biblioteca e novas publicações adequadas durante a vigência, para até dois perfis escolhidos; não é preço por perfil nem seleção oculta de seis itens. Biblioteca institucional tem licença por perfil e escopo contratado. Ambas substituem o produto proposto anteriormente de coleção fechada com seis atividades. Coleção pode ser organização editorial, nunca uma limitação comercial silenciosa da licença nova. Descoberta resolve o acervo elegível atual, enquanto atribuição/tentativa fixa revisão, variante, materiais e runtime. Adição não altera projeto iniciado nem reinicia a validade. Contrato e snapshot identificam biblioteca, audiência, período e cobertura; materiais exclusivos de profissionais exigem papel/contexto, mesmo que a atividade pertença ao catálogo familiar. Preservar coleções fechadas historicamente adquiridas se existirem; preços e faixas novos estão no capítulo09.

Pacote institucional de oficinas autoriza organizar/conduzir, mas exige que cada aluno tenha plano, vaga ou licença de biblioteca compatível com a fonte escolhida. Preflight valida publicação, modalidade, beneficiário e vigência; ingresso/runtime revalidam. Sem cobertura, negar confirmação/início daquele participante e informar ao coordenador antes da aula, sem nova cobrança automática familiar. Ingresso de oficina oficial Sistema Zero concede os direitos locais necessários da fonte contratada sem plano base, conforme o capítulo08; não libera curso inteiro, ferramenta livre ou outra oficina.

## 8. Encerramento e continuidade

| Fato | Ação imediata | Continuidade da criança |
|---|---|---|
| Profissional desligado | Revogar leitura/escrita e sessões desse profissional | Tarefas seguem com substituto autorizado |
| Matrícula encerrada | Revogar acompanhamento e novos inícios por essa fonte | Tentativas iniciadas até a saída podem continuar por 30 dias |
| Troca da instituição principal | Atualizar preferência entre vínculos ativos e revalidar rota geral | Outros vínculos, licenças e tarefas não são encerrados; histórico não é compartilhado automaticamente |
| Encerramento de vínculo que era principal | Revogar sua autoridade, limpar preferência e solicitar nova escolha | Outros vínculos permanecem; com vários destinos, `route_pending` privado até escolha; coordenação atende depois de resolvido, sem fallback Sistema Zero |
| Fim do contrato escolar | Retirar novas atribuições/acessos não cobertos | Mesma janela de fechamento; exportação institucional de seus registros |
| Fim do plano base | Encerrar novas operações pagas após período/carência | Licenças independentes e vagas ativas continuam |
| Fim de biblioteca | Encerrar novos inícios/acesso ao acervo e edições dependentes daquela licença | Consulta/exportação por 90 dias; outra fonte válida pode manter uso; rascunho não perpetua edição |
| Revogação de segurança/consentimento | Bloquear a ação atingida imediatamente | Preservar arquivo e canal de recuperação segura conforme finalidade |

Os 90 dias começam no encerramento da respectiva fonte. Na saída institucional, incluem os 30 dias de conclusão; não são somados automaticamente para virar 120. Outra fonte válida pode manter edição sem ampliar leitura do ex-profissional. Retenção interna não concede acesso ao usuário. Nenhum direito de continuidade autoriza iniciar novas atividades institucionais após a saída.

## 9. RLS e defesa em profundidade

Toda tabela exclusivamente institucional tem `institution_id NOT NULL`, chaves e índices coerentes. Referências internas relevantes usam chave composta `(institution_id,id)` para impedir associação cruzada. Tabelas live compartilhadas também atendem owner `platform`: usar owner discriminado com CHECK e política específica por variante, sem instituição fictícia nem `institutionId=null` como bypass. Portas de repositório exigem owner/contexto e ator; não aceitam filtro opcional que desligue isolamento. Família usa `familyId` e autorização atual do adulto/perfil, nunca um tenant institucional fornecido pelo cliente.

Aplicar `ENABLE` e `FORCE ROW LEVEL SECURITY`, papéis de conexão sem `SUPERUSER/BYPASSRLS`, papel tenant limitado e papel interno de operação explicitamente separado. Contexto da instituição é local à transação e não sobrevive ao retorno da conexão ao pool. Não executar HTTP dentro dessa transação.

RLS isola instituições; políticas de aplicação isolam turma, profissional, aluno e finalidade. Views/materializações e consultas de exportação precisam da mesma proteção. Testar papel real de produção e consultas sem filtro acidental, não somente fakes.

## 10. Dispositivos de laboratório e crachás

Registro do computador exige adulto autorizado, nome da unidade, expiração e credencial rotacionável. Crachá inicia sessão infantil limitada ao dispositivo/instituição e à janela de estudo. Não é senha familiar nem bilhete de reivindicação. Um QR fotografado não abre acesso remoto irrestrito; exigir dispositivo admitido e segundo fator simples quando a política do local pedir.

Troca de aluno encerra sessão anterior, limpa caches privados, URLs temporárias, contexto de IA e arquivos locais visíveis. Cookies `HttpOnly`, `Secure` e política adequada ao BFF; proteção contra CSRF nas operações com cookie. Segredos não entram em logs, URLs de analytics ou armazenamento público.

Sem conexão, o editor protege o trabalho pendente por perfil/dispositivo, com estado explícito "ainda não enviado". Não prometer acesso offline geral. Na saída com upload pendente, salvar pacote local protegido ou manter fila isolada recuperável pelo mesmo aluno/mediador; o próximo aluno não pode vê-la. O modo laboratório deverá provar esse isolamento antes do lançamento.

## 11. Critérios de aceite do domínio

Dois aceites do mesmo bilhete têm um único vencedor; reemissão invalida o anterior. Importação repetida não duplica aluno. Perfil provisório é reivindicado sem perder projeto. Segundo responsável revogado perde acesso; excluir principal familiar preserva família/licença e comprador histórico separado. O mesmo perfil pode ter escola e parceira ativas, sem duplicar vínculo no mesmo par perfil/instituição. Trocar principal de ajuda não encerra outros vínculos/licenças; encerrar principal pede nova escolha e não cai no suporte Sistema Zero enquanto houver vínculo. Replay não ressuscita vínculo encerrado. Irmãos têm preferências distintas e a família só um programa de preço por competência. Professor não lê outro contexto; tarefa/oficina vai ao responsável da origem; geral vai à principal; avulso vai ao Sistema Zero. Cada Mural/Clube tem owner/audiência próprios e a postagem escolhe um destino permitido. Biblioteca inclui adições sem mudar revisão; B2B abre Jornada/ferramentas locais; avatar/quarto não exigem compra. Oficina institucional exige fonte compatível; ingresso oficial concede uso local; saída preserva graça somente à criança.

"""Overrides comerciais residuais da revisão 4, aplicados depois dos preços.

Não contém tabela de preços, não publica catálogo e não altera os briefs.
Coleção continua sendo curadoria editorial ou direito legado comprovado.
"""


def aplicar_revisao4(INTERNAL, FAMILY, INSTITUTION, SCHOOL, GUIDE, *,
                     section, table, note, grid, card, bullets, faq, steps):
    """Atualiza seções conhecidas in-place e devolve os IDs efetivamente tratados.

    Se uma seção já tiver sido retirada do documento, não a recria. A chamada é
    idempotente: substitui a seção inteira pelo seu ID, sem anexar conteúdo repetido.
    Os helpers são os mesmos do gerador; não se fazem substituições lexicais globais.
    """
    alterados = []

    def put(target, document, sid, label, title, subtitle, body):
        for index, (key, _, _) in enumerate(target):
            if key == sid:
                target[index] = (sid, label, section(sid, title, subtitle, body, label))
                alterados.append((document, sid))
                return

    prices = '<p><a href="#tabela-precos">Consultar a tabela única de preços, cobertura e condições desta revisão.</a></p>'
    guide_prices = '<p>Preços, vigência e cobertura vêm da oferta aceita e da <a href="01-manual-interno.html#tabela-precos">tabela única desta revisão</a>; este guia não mantém uma tabela comercial paralela.</p>'
    library = (
        '<p><strong>Biblioteca completa é um adicional.</strong> Cada biblioteca contratada '
        'inclui todo o catálogo aplicável atual e as novas atividades publicadas durante a '
        'vigência. Não há limite de seis itens nem promessa de frequência de lançamentos. '
        'O catálogo de bibliotecas é ampliável pelo Sistema Zero. Escolar e '
        'Autonomia e Convivência são exemplos de temas, ao lado de Matemática, '
        'Português, Socioemocional e Questões bíblicas. A oferta identifica as '
        'bibliotecas cobertas; início de tentativa fixa revisão e variante.</p>'
        '<p>A licença familiar cobre o catálogo doméstico completo da biblioteca escolhida '
        'e os perfis indicados na oferta. Atividade exclusivamente profissional é identificada '
        'antes da compra; guia profissional não integra o material doméstico. A licença '
        'institucional combina catálogo e guia profissional autorizado com cobertura dos '
        'perfis contratados. O módulo institucional precisa estar ativo para selecionar '
        'atividades; cada destinatário precisa de cobertura compatível.</p>'
    )
    base = (
        '<p>A base paga pela escola ou instituição inclui toda a Jornada publicada, '
        'ferramentas dentro das aulas, Mural e Clube locais, avatar e quarto. '
        'Biblioteca, criação livre fora das aulas, Arquipélago e pacote organizador '
        'de oficinas são adicionais. Sem módulo de biblioteca ativo, o educador '
        'atribui cursos da Jornada. O papel docente e a licença doméstica de um aluno '
        'não abrem o catálogo profissional da instituição.</p>'
    )
    no_repurchase = (
        '<p>A biblioteca contratada pela instituição para o aluno já inclui executar '
        'as atividades cobertas: a família não compra de novo o obrigatório. Uma licença '
        'doméstica independente pode atender uso próprio ou continuidade, com aviso de '
        'sobreposição e aceite expresso. Pacote organizador não substitui licença de '
        'conteúdo do participante. Ingresso de oficina oficial do Sistema Zero inclui '
        'o conteúdo e as ferramentas locais daquela oferta.</p>'
    )
    contexts = (
        '<p>Escola, clínica e família usam o mesmo perfil infantil, com vínculos e '
        'contextos separados. Nunca criar outro perfil para a segunda instituição. '
        'Tarefa tem seu educador responsável; dúvida geral segue a instituição principal '
        'do perfil, sem lhe conceder leitura, autoria ou financeiro dos outros espaços. '
        'Sem vínculo ativo, a primeira linha geral é do Sistema Zero. Oficina oficial '
        'tem educador e ajuda próprios, sem abrir chat genérico avulso para a família '
        'vinculada. Ajuda pedagógica com a criança é visível aos responsáveis; não há '
        'thread clínica privada. Colaboradores autorizados podem escalar ao Sistema Zero.</p>'
    )

    put(INTERNAL, 'internal', 'mudancas', 'Decisões da revisão',
        'Base, adicionais e acompanhamento com regras próprias.',
        'As decisões atuais substituem recomendações comerciais anteriores conflitantes.',
        table(['Tema', 'Regra atual'], [
            ['Base institucional', 'Toda a Jornada, ferramentas nas aulas, Mural/Clube locais, avatar e quarto. Biblioteca e demais adicionais não são incluídos automaticamente.'],
            ['Planos familiares', 'Mantêm Jornada e criação livre. O completo direto inclui Arquipélago; biblioteca e oficinas têm direitos separados.'],
            ['Bibliotecas', 'Acervo completo por biblioteca contratada, incluindo novas publicações na vigência. Catálogo doméstico e profissional respeitam seus papéis.'],
            ['Coleções', 'Curadoria editorial e legado comprovado, sem pacote atual fechado de seis atividades.'],
            ['Autoria do conteúdo', 'Sistema Zero cria e publica cursos, atividades e critérios. Instituição seleciona e conduz.'],
            ['Perfil e contextos', 'Multivínculos no mesmo perfil, responsável por tarefa e instituição principal apenas para assuntos gerais.'],
            ['Prontidão', 'Entregar o serviço completo contratado, com conteúdo publicado, formação, funcionamento, cobrança, saída e exportação qualificados.'],
        ]) + no_repurchase + prices)

    put(INTERNAL, 'internal', 'bibliotecas', 'Jornada e bibliotecas',
        'A Jornada forma. As bibliotecas acrescentam aplicações.',
        'Conteúdo editorial próprio e licenças separadas, com uma trajetória por criança.',
        grid([
            card('Jornada do Criador', '<p>Formação de base, com cursos, postos e requisitos próprios. Seus requisitos não são deslocados para uma biblioteca paga adicional.</p>', 'create'),
            card('Biblioteca Escolar', '<p>Pequenas construções e jogos ligados a conteúdos curriculares, com repertório, apoios, relação curricular e critérios revisados.</p>', 'school'),
            card('Autonomia e Convivência', '<p>Jogos para criação e vivência mediadas, com escolhas, turnos, caminhos e cooperação, sem score clínico automático.</p>', 'institution'),
        ], 'three') + library +
        '<p>Coleções podem organizar temas e percursos dentro do acervo. Não há obrigação '
        'de percorrer a biblioteca inteira em ordem. Uma troca de capa não é outra atividade; '
        'cada publicação exige propósito, contribuição, instrução, teste, partida e fechamento.</p>' +
        '<p><a href="05-diretrizes-bibliotecas.html">Abrir o guia de produção e seus exemplos.</a></p>' + prices)

    put(INTERNAL, 'internal', 'contratacao', 'Vínculos e cobertura',
        'Um perfil. Vínculos e direitos independentes.',
        'Pagamento, pertença institucional e autorização de acompanhamento são fatos diferentes.',
        steps([
            ('Entrada familiar', 'Responsável verifica sua conta, escolhe os perfis e as ofertas, configura aparelhos e preferências e conhece o primeiro percurso.'),
            ('Entrada institucional', 'Código ou bilhete inicia a associação. A instituição confirma pertença; autorizações e custódia são verificadas sem conta familiar fictícia.'),
            ('Plano já existente', 'Aproveitar direitos vigentes e informar sobreposição antes de qualquer compra. Vínculo não cria outra assinatura familiar.'),
            ('Mais de uma instituição', 'Usar o mesmo perfil. Materializar contextos, responsáveis e permissões separados, com instituição principal para assuntos gerais.'),
        ]) + table(['Situação', 'Regra'], [
            ['Vaga de um filho', 'É cobertura daquele perfil. Irmãos precisam de direito próprio; o vínculo não se estende automaticamente.'],
            ['Instituição sem biblioteca', 'Atribui cursos da Jornada. Não abre catálogo ou guia profissional por uma licença familiar isolada.'],
            ['Biblioteca institucional', 'Módulo ativo e cobertura do destinatário permitem a atividade incluída, sem nova compra familiar.'],
            ['Biblioteca doméstica', 'Catálogo familiar completo por biblioteca e período próprios; independe da permanência do plano base.'],
            ['Licenças sobrepostas', 'Compra independente só com finalidade e aceite explícitos; não faturar novamente o mesmo obrigatório.'],
            ['Criação compartilhada', 'A família pode autorizar cópia/comentário específico sem revelar outros arquivos ou converter isso em atribuição de acervo não licenciado.'],
            ['Fim de um vínculo', 'Revoga aquela equipe/fonte e preserva os demais. Continuidade e exportação da criança não prolongam acesso do ex-profissional.'],
            ['Responsável também educador', 'Uma identidade adulta com papéis separados; aceitar trabalho institucional não muda titularidade ou cobrança familiar.'],
        ]) + '<h3>Responsáveis e informações privadas</h3><p>Responsáveis autorizados '
        'têm acesso próprio; contato financeiro e permissões são explícitos. Conhecer nome '
        'ou nascimento da criança não concede acesso. Disputa de responsabilidade e '
        'restrição formal seguem verificação proporcional e atendimento registrado.</p>' + prices)

    put(INTERNAL, 'internal', 'selecionar-atividades', 'Seleção e pré-requisitos',
        'Selecionar o que está licenciado e é viável para cada criança.',
        'A escolha combina objetivo, contexto, repertório, aparelho e apoio.',
        base + steps([
            ('Resolver direitos', 'Conferir módulo institucional ativo, cobertura de cada destinatário e materiais permitidos. Sem biblioteca, selecionar curso da Jornada.'),
            ('Conhecer a proposta', 'Abrir prévia e guia autorizados: o que vem pronto, contribuição da criança, teste, partida, tempo e fechamento.'),
            ('Adequar os destinatários', 'Escolher variante por criança e alternativas autorizadas; não obrigar toda a turma a uma única carga de montagem.'),
            ('Publicar o combinado', 'Fixar destinatários, revisão e variante. Mostrar origem e próximo passo; alteração posterior não reescreve trabalho realizado.'),
            ('Acompanhar e retomar', 'Separar contribuição, comportamento do projeto e vivência. Familiarização ou ensino necessário não podem ficar escondidos.'),
        ]) + note('Não exigir um posto inteiro por padrão para receber atividade complementar. '
                   'Sem repertório ou variante adequada, indicar alternativa antes da atribuição. '
                   'Ajuda e pausa permanecem disponíveis; apoio não reduz mérito.') + prices)

    formation = steps([
        ('Preparação: duas horas', 'Conhecer a Jornada, realizar um projeto e interpretar ajuda e acompanhamento. Quando houver biblioteca contratada, ensaiar também sua fronteira entre pronto e autoria infantil.'),
        ('Ensaio: uma hora', 'Praticar entrada, aparelho real, atividade, pedido de ajuda, salvamento e saída; conferir alternativa para falha de conexão.'),
        ('Planejamento: uma hora', 'Escolher público, calendário, primeira tarefa, apoios, substituto e responsáveis. Biblioteca só entra quando seu módulo e os destinatários estiverem cobertos.'),
        ('Ativação assistida', 'Conferir acessos e conversar sobre os ajustes iniciais. Não prometer atendente acompanhando individualmente toda aula.'),
        ('Continuidade', 'Reunião mensal de acompanhamento com o ponto focal nos primeiros meses previstos no contrato; aprofundamento técnico e formações exclusivas seguem o escopo informado.'),
    ])
    formation_terms = (
        '<p>A formação inicial de quatro horas cobre até quatro mediadores por unidade. '
        'Ponto focal e substitutos ficam identificados. Visita, formação exclusiva adicional '
        'ou acompanhamento presencial exigem escopo próprio. A equipe deve conseguir '
        'conduzir usando os materiais publicados, sem improvisar instruções ausentes.</p>'
        '<p>A experiência de base usa curso da Jornada. Com biblioteca contratada, incluir '
        'criação/adaptação e partida de uma atividade adequada. Com oficina contratada, '
        'ensaiar a modalidade e os aparelhos anunciados, sem vídeo no presencial.</p>'
    )
    put(INTERNAL, 'internal', 'implantacao', 'Formação e implantação',
        'Ensaiar antes de iniciar o serviço completo contratado.',
        'Conteúdo e exercícios de formação correspondem aos módulos realmente adquiridos.',
        formation + formation_terms + contexts + prices)
    put(INSTITUTION, 'institution', 'implantacao', 'Implantação e formação',
        'A equipe pratica o percurso que vai conduzir.',
        'O ponto focal organiza pessoas, equipamentos e autorizações.',
        formation + formation_terms + prices)

    put(INTERNAL, 'internal', 'economia', 'Economia da operação',
        'Medir custo, capacidade e contribuição por entrega.',
        'Hipóteses de planejamento não são custos observados ou margem comprovada.',
        table(['Componente', 'O que apurar'], [
            ['Base educacional', 'Jornada e operação contextual, infraestrutura, suporte à equipe, formação e moderação local. Sem presumir biblioteca, criação livre, jogo ou oficina na receita base.'],
            ['Biblioteca', 'Pesquisa, autoria, modelos, variantes, materiais por papel, revisão especializada, ensaios, armazenamento e manutenção do acervo completo.'],
            ['Uso e atualizações', 'Perfis cobertos, execução, capacidade, novas publicações e suporte; sem garantir uma frequência comercial de lançamentos.'],
            ['Criação livre e jogo', 'Consumo e cobertura próprios; identificar direitos já incluídos no plano familiar antes de cobrar um adicional.'],
            ['Oficinas', 'Educadores, agenda, suporte, execução, mídia online e gravação quando prevista. Pacote organizador pressupõe licença do aluno; ingresso oficial tem conteúdo local incluído.'],
            ['Proteção e atendimento', 'Acessibilidade, moderação, privacidade, escalonamento, recuperação, cancelamento e exportação.'],
        ]) + '<p>Reutilizar mecânicas reduz repetição de trabalho, mas não dispensa revisão '
        'do conteúdo e da contribuição de cada atividade. Separar receita de cada licença '
        'e fonte; não tratar biblioteca como entrega gratuita na base institucional nem '
        'como pacote fechado de seis. Direitos legados comprovados continuam preservados.</p>' +
        '<p>Os cálculos, hipóteses numéricas e limites propostos pertencem à fonte única '
        'de preços. Confrontá-los com utilização máxima, horas reais e faturas antes '
        'de publicar a oferta, sem reduzir conteúdo já contratado silenciosamente.</p>' + prices)

    put(INTERNAL, 'internal', 'pilotos', 'Prontidão completa',
        'Começar com o serviço completo que foi contratado.',
        'Ensaio editorial e homologação não são um produto comercial reduzido.',
        steps([
            ('Fixar o contrato', 'Definir base, adicionais, catálogo aplicável, pessoas, capacidade, suporte, direitos e saída.'),
            ('Publicar o conteúdo', 'Qualificar cursos e atividades, variantes, guias, autoria, testes, partidas e retomada antes de apresentar o item como disponível.'),
            ('Demonstrar o fluxo inteiro', 'Contratação, identidade, vínculo, seleção, execução, ajuda, salvamento, cobrança, cancelamento, exportação e revogação funcionam juntos.'),
            ('Preparar a equipe', 'Formação e ensaio com aparelhos reais, substituto e canal de escalonamento definidos.'),
            ('Liberar a oferta', 'Entregar todos os recursos do contrato. Biblioteca disponibiliza o catálogo completo elegível e incorpora adições publicadas durante a vigência.'),
        ]) + '<p>Os exemplos e ensaios orientam a produção; não definem um limite '
        'de atividades vendidas nem uma etapa obrigatória de piloto comercial. '
        'Rascunho não é atividade publicada. Datas de início dependem de prontidão '
        'comprovada e da oferta formal aceita.</p>' + prices)

    put(INSTITUTION, 'institution', 'plano', 'Plano combinado',
        'Organizar o percurso com a família.',
        'Plano de atividades e contratação de acesso são decisões distintas.',
        steps([
            ('Combinar o propósito', 'Profissional e responsável definem uma situação educacional observável, ritmo, participação e revisão.'),
            ('Escolher o conteúdo autorizado', 'Na base, cursos da Jornada. Com módulo de biblioteca ativo e aluno coberto, atividades adequadas de seu acervo completo.'),
            ('Preparar a participação', 'Conhecer pronto, contribuição, variante, apoio, partida e encerramento. O Sistema Zero publica o conteúdo; o profissional conduz.'),
            ('Criar, testar e jogar', 'Registrar construção, comportamento do projeto e vivência separadamente. A montagem pode ocorrer em outro encontro, sem atribuir autoria que não ocorreu.'),
            ('Conversar e rever', 'Família conhece o combinado. Aproveitar projeto anterior exige escolha autorizada; nova partida ou mediação não é concluída automaticamente.'),
        ]) + '<p>Exemplo com biblioteca contratada: construir ou adaptar “Minha vez, sua vez”, '
        'jogar com o profissional e rever o sinal no encontro seguinte. Sem esse adicional, '
        'o plano usa a Jornada. O profissional mantém seus registros clínicos fora da '
        'plataforma; aqui ficam fatos educacionais do contexto autorizado.</p>' +
        no_repurchase + contexts + prices)

    put(SCHOOL, 'school', 'selecao', 'O que o professor seleciona',
        'Escolher tarefa, apoio e destinatários.',
        'O conteúdo disponível acompanha os módulos contratados.',
        steps([
            ('Conferir cobertura', 'Na base, selecionar curso da Jornada. Biblioteca exige módulo institucional ativo e cobertura de cada aluno.'),
            ('Conhecer a experiência', 'Abrir prévia e guia permitidos; conferir objetivo, repertório, contribuição, duração e aparelho.'),
            ('Ajustar a turma', 'Selecionar destinatários, variantes individuais, apoios e alternativas adequadas, com início e prazo quando pertinente.'),
            ('Conduzir e acompanhar', 'Separar contribuição, teste, partida e explicação. O professor não cria nem altera curso, template ou critério publicado.'),
            ('Retomar e variar', 'Preservar projeto e revisão. Quem já construiu pode ter aproveitamento autorizado, nova aplicação ou explicação, sem duplicar conclusão.'),
        ]) + '<p>Biblioteca não exige concluir um posto inteiro como regra geral: '
        'repertório mínimo, familiarização e apoio precisam estar claros. Uma tarefa '
        'já incluída não exige comprar pacote de oficinas nem outra licença familiar.</p>' + prices)

    family_faq = [
        ('Para qual idade é o programa?', 'A oferta identifica público, leitura, experiência e apoio necessário. Nas idades iniciais, o adulto participa mais de perto.'),
        ('Precisa saber programar?', 'Há cursos de entrada com apoio e programação visual; a Jornada amplia autonomia conforme o percurso.'),
        ('Que aparelho precisamos ter?', 'Conferir compatibilidade da ferramenta e da atividade antes de contratar. Presencial prioriza tablet; online e gravado priorizam computador, com adaptações qualificadas. Não contratar contando apenas com celular sem essa conferência.'),
        ('O plano inclui professor particular?', 'Não inclui tutoria particular ou revisão humana individual ilimitada. Tarefa tem educador responsável; assunto geral do perfil vinculado vai à instituição principal. Sem vínculo, a primeira linha geral é do Sistema Zero.'),
        ('Pode haver mais de um responsável?', 'Sim, por convite e permissões próprias. Contato financeiro e acesso ao perfil são explícitos; restrições formais são verificadas com a equipe.'),
        ('Escola e clínica exigem dois perfis?', 'Não. O mesmo perfil pode ter múltiplos vínculos, com contextos separados. Instituição principal encaminha assuntos gerais, sem receber dados da outra.'),
        ('A Comunidade inclui biblioteca?', 'Biblioteca é adicional, tanto no plano direto como pela parceria. Se a instituição já contratou a biblioteca para seu filho, a atividade coberta não exige nova compra da família.'),
        ('O que a licença de biblioteca oferece?', 'Todo o catálogo familiar da biblioteca escolhida, atual e com novas publicações durante a vigência, para os perfis da licença. Não é pacote fechado de seis; uma biblioteca não libera a outra.'),
        ('A biblioteca exige manter a Comunidade?', 'Sua licença e período são próprios. Cancelar o plano base não encerra biblioteca independente ainda válida, nem libera ferramentas livres que ela não inclua.'),
        ('Meu filho recebe materiais profissionais?', 'Recebe variante e guia domésticos aprovados. Atividades de uso exclusivamente profissional são identificadas antes da compra e não aparecem como conteúdo doméstico depois bloqueado.'),
        ('Meu filho precisa criar o jogo inteiro?', 'Pode construir um minijogo, completar uma parte ou adaptar um jogo preparado. A ficha distingue o pronto da contribuição e mantém ajuda disponível.'),
        ('Uma atividade de convivência substitui atendimento?', 'Não. O profissional decide sua aplicação no serviço que presta. A plataforma não diagnostica nem transforma resultado de jogo em score clínico.'),
        ('Como recebo ajuda?', 'Ajuda da tarefa vai ao educador daquele contexto e é visível aos responsáveis. Dúvida geral segue a principal; sem vínculo, Sistema Zero. Oficina oficial tem ajuda própria, sem abrir atendimento genérico avulso ao perfil vinculado. Financeiro, privacidade e segurança têm canais próprios.'),
        ('O que ocorre com cancelamento ou falha de pagamento?', 'A conta informa fonte, prazo, operação e opções aplicáveis. Uma fonte encerrada não elimina outras válidas. As condições e janelas de continuidade estão na oferta e na seção de trocas desta apresentação.'),
    ]
    put(FAMILY, 'family', 'duvidas', 'Dúvidas da família',
        'Entender acesso, acompanhamento e biblioteca.',
        'As condições aparecem antes da contratação, sem compras automáticas.',
        faq(family_faq) + prices)

    institution_faq = [
        ('A instituição precisa ser uma clínica?', 'Escolas, clínicas, consultórios, projetos educativos, reforço e espaços maker têm escopos próprios, conforme a oferta e as responsabilidades do serviço.'),
        ('O programa garante resultado terapêutico?', 'Não. Oferece criação e acompanhamento educacional; diagnóstico, tratamento e prontuário não são entregas da plataforma.'),
        ('O profissional precisa saber programar?', 'A formação e o ensaio usam o percurso contratado. A equipe conhece ajuda e limites antes de atender; aprofundamento técnico pode complementar a preparação.'),
        ('A base já inclui biblioteca?', 'Não. Inclui Jornada, ferramentas nas aulas, Mural/Clube locais, avatar e quarto. Biblioteca e outros adicionais têm contratação própria.'),
        ('O que muda com o módulo de biblioteca?', 'Permite selecionar o catálogo institucional completo daquela biblioteca e usar guias profissionais autorizados, com cobertura dos alunos contratados. Novas publicações entram na vigência; não há limite de seis.'),
        ('O aluno precisa comprar biblioteca de novo em casa?', 'Não para realizar a atividade já coberta pela instituição. Uso doméstico independente ou continuidade própria pode ter licença separada, com sobreposição informada e aceite.'),
        ('Basta o aluno ter uma licença familiar?', 'Ela não abre o catálogo profissional inteiro da instituição. Pode haver compartilhamento consentido de criação para comentário, sem converter isso em atribuição de acervo não licenciado.'),
        ('Quem pode ver o plano?', 'Profissional designado e responsáveis autorizados. Coordenação administra operação; acesso ao plano exige finalidade e designação. Outra instituição e a principal do perfil não ganham leitura de tarefas alheias.'),
        ('E se a família já tem plano completo?', 'Preservar o plano e os direitos vigentes. Não contratar outra assinatura para criar o vínculo; eventual mudança de condição depende de escolha e elegibilidade.'),
        ('Como ficam encerramento e devolução?', 'Encerrar vínculo e cancelar plano são operações diferentes. Cortar o acompanhamento daquele vínculo preserva os demais direitos. Prazos, cancelamento e devolução seguem a oferta aceita e os canais próprios.'),
        ('Há atendimento durante todas as sessões?', 'A formação, o ensaio e o suporte regular têm escopo informado. Não incluem presença ou plantão individual ilimitado; a equipe autorizada pode escalar ao Sistema Zero.'),
        ('É preciso substituir os jogos já usados?', 'Não. O profissional decide como integrar a criação e as partidas ao acompanhamento que realiza.'),
        ('E se construir o jogo inteiro for complexo?', 'Cenário e mecânica podem vir preparados. A criança completa ou adapta a parte prevista, com variante adequada e tempo para a partida.'),
        ('A criança pode trazer o jogo já construído?', 'Sim, por compartilhamento autorizado e compatível. Construção anterior é identificada; nova mediação, partida e fechamento precisam de seus próprios registros.'),
        ('O acesso se estende aos irmãos?', 'Vínculo e cobertura são por perfil. Irmãos precisam de seus próprios direitos; licença familiar segue os beneficiários expressos, sem liberar o catálogo profissional institucional.'),
        ('Oficina está incluída no módulo de biblioteca?', 'Não. Pacote organizador e licenças de conteúdo são diferentes. Oficina oficial do Sistema Zero é outra oferta, cujo ingresso inclui conteúdo e ferramentas locais.'),
    ]
    put(INSTITUTION, 'institution', 'duvidas', 'Dúvidas da instituição',
        'Cada módulo e acompanhamento têm escopo próprio.',
        'Regras de conteúdo, licença e proteção não mudam com quem paga.',
        faq(institution_faq) + prices)

    if GUIDE is not None:
        put(GUIDE, 'guide', 'escopo', 'Mandato e escopo',
            'Construir para jogar. Registrar a contribuição real.',
            'Vocabulário editorial da biblioteca e fronteiras da oferta atual.',
            table(['Elemento', 'Definição'], [
                ['Jornada do Criador', 'Formação de base, com cursos, postos e requisitos próprios; atividade complementar não substitui a Jornada.'],
                ['Biblioteca', 'Acervo completo publicável e pesquisável, com catálogo doméstico ou institucional conforme a licença e o papel. O Sistema Zero cadastra novas bibliotecas por tema; Escolar e Autonomia e Convivência são exemplos.'],
                ['Atividade', 'Experiência de autoria e uso: propósito, projeto inicial, contribuição da criança, teste, partida e fechamento; pode atravessar encontros.'],
                ['Coleção', 'Curadoria temática e organização editorial. Também pode identificar edição legada já adquirida. Não é a oferta atual de seis atividades.'],
                ['Licença de biblioteca', 'Direito ao catálogo completo aplicável e às novas publicações durante a vigência, para os beneficiários e contextos definidos. Não garante frequência de lançamentos.'],
                ['Percurso sugerido', 'Sequência de cursos e/ou atividades existentes, adaptável pelo mediador dentro do escopo autorizado.'],
                ['Atribuição', 'Escolha de conteúdo licenciado para destinatários e contexto identificados; fixa revisão e variante.'],
                ['Plano combinado', 'Organização de objetivos educacionais, Jornada, atividades licenciadas, partidas e revisões com a família.'],
                ['Projeto da criança', 'Cópia própria ou binding compartilhado autorizado, com contribuição/proveniência identificadas e referência editorial protegida.'],
            ]) + library + no_repurchase +
            '<p>Os seis exemplos escolares e os seis institucionais são briefs de produção, '
            'não um teto da licença nem conteúdo já publicado. As fichas e os exemplos '
            'seguintes permanecem referências para produzir e qualificar cada atividade. '
            'Conteúdo, critérios e materiais são publicados exclusivamente pelo Sistema Zero; '
            'o mediador escolhe e conduz, sem criar curso ou alterar gabarito.</p>' + guide_prices)

        put(GUIDE, 'guide', 'funcional', 'Comportamentos exigidos',
            'Demonstrar o fluxo e os direitos que o produto promete.',
            'A ficha editorial orienta implementação e qualificação, sem declarar funções já disponíveis.',
            table(['Área', 'Comportamento obrigatório', 'Como conferir'], [
                ['Catálogo', 'Biblioteca completa por catálogo e licença; coleção é curadoria ou legado.', 'Nova publicação elegível entra na vigência sem outra compra por atividade.'],
                ['Projeto', 'Cópia privada por tentativa ou binding compartilhado autorizado; referência editorial protegida.', 'Duas crianças não alteram o modelo nem arquivos privados uma da outra.'],
                ['Autoria', 'Distinguir pronto, contribuição infantil e alteração feita por adulto/colega.', 'Projeto funcionando não atribui à criança uma regra resolvida só pelo educador.'],
                ['Recursos', 'Direito local inclui recursos necessários à atividade coberta, sem conceder criação livre.', 'Vaga base sozinha abre Jornada; biblioteca exige módulo e cobertura dos destinatários.'],
                ['Atribuição', 'Conferir repertório, variante, destinatário, aparelho e licença.', 'Sem cobertura ou variante adequada, oferecer alternativa antes de publicar; sem cobrança automática.'],
                ['Conferência', 'Aceitar alternativas corretas e separar erro de conteúdo de indisponibilidade técnica.', 'Falha do executor não é erro pedagógico nem aprovação.'],
                ['Retomada', 'Preservar projeto, etapa, ambiente e referência de teste.', 'Segundo encontro ou reposição retoma tentativa estável; recomeçar é outra intenção.'],
                ['Aparelho compartilhado', 'Isolar arquivos, sessão e fila privada por perfil.', 'Troca de aluno com e sem conexão não revela trabalho anterior.'],
                ['Versões', 'Atribuição e evidência fixam revisão e critérios.', 'Publicação nova não reescreve conclusão ou trabalho iniciado.'],
                ['Exportação', 'Projeto e materiais permitidos sem guia reservado ou dados de colegas.', 'Conferir o formato anunciado e a janela aplicável, sem promessa de sanitização infalível.'],
                ['Privacidade', 'Instituições só leem seu próprio contexto autorizado.', 'Mesmo perfil em escola e clínica não compartilha recados ou acompanhamento.'],
                ['Fim de direito', 'Preservar outras fontes e cumprir continuidade/exportação contratadas.', 'Encerrar um vínculo corta sua equipe, sem eliminar biblioteca familiar independente.'],
            ]) + guide_prices)

        put(GUIDE, 'guide', 'excecoes', 'Casos e exceções',
            'Os caminhos alternativos também fazem parte da entrega.',
            'Aplicar adequação, licença e registro factual sem reduzir a autoria a cliques.',
            table(['Situação', 'Direção'], [
                ['A criança prefere só jogar', 'Mediador reorganiza o encontro e registra a participação real; não declarar construção que não ocorreu.'],
                ['Montagem longa demais', 'Usar apoio previsto, dividir encontros ou ajustar o recorte permitido, preservando tempo para partida e fechamento.'],
                ['Personalização é a contribuição pertinente', 'Registrar escolha/adaptação sem declarar programação da regra que veio pronta.'],
                ['Projeto feito em casa ou outro espaço', 'Reutilizar por escolha autorizada e compatível; construção anterior não preenche automaticamente nova vivência mediada.'],
                ['Pré-requisito ainda ausente', 'Conferir repertório mínimo, familiarização ou variante adequada, sem bloqueio por posto inteiro como regra geral.'],
                ['Jogo funciona, mas conteúdo está errado', 'Retorno pedagógico específico; execução de gabarito incorreto não conclui objetivo curricular.'],
                ['Apoio permanente', 'Manter apoio necessário no projeto e na avaliação, sem retirar apenas para aumentar dificuldade.'],
                ['Construção em dupla', 'Contribuição individual e operador por turno, com direitos próprios de cada participante.'],
                ['Personalização pede dados pessoais', 'Usar exemplos fictícios; não pedir diagnóstico, fotos ou rotina identificável para compor o jogo.'],
                ['Atividade retirada', 'Impedir novos inícios afetados, informar e oferecer solução; preservar revisão, histórico e compromissos contratados.'],
                ['Um vínculo termina', 'Revogar aquela equipe/fonte e aplicar as janelas da criança; preservar outros vínculos e direitos independentes.'],
                ['Família tem biblioteca independente', 'Catálogo doméstico e período próprios. Instituição não vê todo o uso nem recebe guia profissional por essa compra.'],
                ['Existe coleção legada', 'Preservar itens e condições comprovadamente comprados; não tratar essa edição como limite da nova biblioteca completa.'],
            ]) + guide_prices)

    return alterados

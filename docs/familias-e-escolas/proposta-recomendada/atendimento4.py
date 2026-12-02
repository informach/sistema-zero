"""Revisão 7: atendimento por contexto e fronteiras da proposta comercial.

Aplicar depois das revisões anteriores e da camada de preços. A função só
substitui cinco seções do manual interno; não grava arquivos nem altera apps.
"""


def aplicar_atendimento4(
    INTERNAL, FAMILY, INSTITUTION, SCHOOL, GUIDE, *,
    section, table, note, grid, card, bullets, faq, steps,
):
    def put(section_id, label, title, subtitle, body):
        item = (section_id, label, section(section_id, title, subtitle, body, label))
        for index, (current_id, _, _) in enumerate(INTERNAL):
            if current_id == section_id:
                INTERNAL[index] = item
                return
        INTERNAL.append(item)

    native = note(
        '<strong>Avatar e quarto são nativos.</strong> Todo perfil admitido, '
        'inclusive provisório ou com acesso somente avulso, recebe esses recursos '
        'sem produto, SKU ou cobrança separados. Isso não libera o Arquipélago, '
        'visitas públicas, mensagens privadas ou outros adicionais. '
        'Idade, privacidade e controles familiares continuam aplicáveis.'
    )
    contexts = (
        '<p><strong>Um perfil pode ter escola e instituição ao mesmo tempo.</strong> '
        'Cada vínculo depende de autorização e confirmação próprias, com '
        'atividades, profissionais e informações separados. A família escolhe '
        'uma instituição principal por perfil para dúvidas gerais. Trocar essa '
        'preferência não encerra os demais vínculos, licenças ou tarefas. '
        'Irmãos podem ter vínculos e principais diferentes.</p>'
        '<p>Dúvida de tarefa ou oficina vai ao educador responsável pela sua '
        'origem, mesmo que outra instituição seja a principal. A oficina oficial '
        'Sistema Zero tem seu próprio educador e canal pedagógico; isso não '
        'abre um chat genérico com toda a equipe. Sem nenhum vínculo '
        'institucional ativo, a ajuda geral é do Sistema Zero. Assinar o completo direto, '
        'parceria ou um avulso não muda esse roteamento.</p>'
        '<p>Jornada própria ou biblioteca familiar sem educador designado seguem '
        'a ajuda geral. A família escolhe se compartilha um trecho; a instituição '
        'não recebe projeto privado nem guia profissional automaticamente e pode '
        'escalar uma dúvida sem contratar outra biblioteca. Se não houver principal '
        'válida entre vários vínculos, o pedido fica privado até a família escolher '
        'o destino. Sem envio para todas as instituições ou escolha aleatória.</p>'
    )
    libraries = (
        '<p><strong>Bibliotecas são opcionais.</strong> O catálogo de bibliotecas '
        'é criado e ampliado pelo Sistema Zero, com contratação por biblioteca; vínculo '
        'ou plano base não as inclui automaticamente. A licença dá acesso ao '
        'acervo atual do catálogo contratado e às novas publicações adequadas '
        'durante a vigência, sem pacote fechado de seis atividades nem promessa '
        'de frequência de lançamentos. A familiar cobre até dois perfis '
        'escolhidos; a institucional é por perfil e biblioteca. Guias exclusivos '
        'do profissional exigem seu papel e contexto. Atividade iniciada mantém '
        'a revisão e a variante que foram escolhidas.</p>'
    )

    put(
        'direcao', 'Direção e decisões',
        'Uma criança. Uma Jornada. Cada contexto com seu responsável.',
        'Revisão 7: base, adicionais, vínculos e atendimento têm regras próprias.',
        bullets([
            'A base paga por escola ou instituição inclui todos os cursos '
            'publicados da Jornada da audiência aplicável, ferramentas dentro '
            'das aulas e Mural/Clube locais autorizados. Atribuição organiza '
            'o acompanhamento; não reduz a Jornada incluída a poucos cursos.',
            'A Comunidade completa direta inclui criação livre e Arquipélago '
            'nos perfis cobertos. A parceria familiar mantém a base de Jornada, '
            'criação e recursos da Comunidade, com Arquipélago avulso. '
            'Espaços sociais e atendimento respeitam os vínculos do perfil.',
            'Biblioteca, uso livre das ferramentas fora da aula quando não '
            'incluído no plano, jogo e oficinas são direitos adicionais '
            'explícitos. Não recomprar cobertura equivalente já válida.',
            'A instituição seleciona conteúdo publicado pelo Sistema Zero; '
            'a criança constrói, completa ou adapta e depois testa e joga. '
            'Nenhum indicador automático certifica habilidade humana ou '
            'resultado clínico.',
            'Parceria familiar não exige encontro semanal, tempo mínimo de '
            'tela ou oficina. Oficina institucional tem pacote organizador '
            'separado e exige licença compatível de cada participante. '
            'Ingresso oficial Sistema Zero inclui uso local da fonte e das '
            'ferramentas daquela participação, sem exigir outro plano base.',
            'A entrega é o produto completo: conteúdo qualificado, formação, '
            'fiscal automatizado, privacidade, exceções, cancelamento, '
            'continuidade e exportação antes do lançamento. Ensaio e '
            'homologação não são uma oferta comercial reduzida.',
        ]) + contexts + native + libraries + note(
            '<strong>Natureza desta entrega.</strong> Proposta para construção '
            'e decisão. Valores, faixas e mínimos da tabela são hipóteses '
            'explícitas para aprovação, não preços já publicados nem margem '
            'observada. Condições novas não retiram direitos históricos '
            'comprovadamente contratados.'
        ),
    )

    put(
        'publicos', 'Públicos e proposta de valor',
        'Quem financia, quem participa e quem acompanha.',
        'Compra, vínculo, papel profissional e destino da ajuda são fatos diferentes.',
        table(['Público', 'Quem financia', 'Base e adicionais', 'Quem acompanha'], [
            [
                'Família direta', 'Responsável financeiro da família',
                'Jornada, criação livre e recursos da Comunidade; Arquipélago '
                'incluído no completo. Bibliotecas e oficinas são opcionais.',
                'Sem vínculo, ajuda geral Sistema Zero; com vínculo, principal '
                'institucional. Tarefas e oficinas mantêm seu próprio educador.',
            ],
            [
                'Família pela escola ou parceira', 'Família, com elegibilidade '
                'e faixa de preço comprovadas',
                'Base familiar de Jornada, criação e recursos da Comunidade. '
                'Jogo, bibliotecas e oficinas têm cobertura adicional própria.',
                'Cada instituição acompanha somente o contexto autorizado; '
                'a principal recebe dúvidas gerais.',
            ],
            [
                'Escola ou instituição por vagas', 'Instituição',
                'Toda a Jornada publicada, ferramentas nas aulas, Mural/Clube '
                'locais. Biblioteca, criação livre, jogo e oficinas não são '
                'inferidos da vaga.',
                'Educadores designados por tarefa/plano; coordenação organiza '
                'a operação e substituições.',
            ],
            [
                'Biblioteca familiar ou institucional', 'Comprador da licença '
                'correspondente',
                'Acervo da biblioteca contratada e adições na vigência. '
                'Familiar: até dois perfis; institucional: cobertura por perfil.',
                'Responsável doméstico ou mediador autorizado; compra '
                'familiar não entrega todo o uso privado à instituição.',
            ],
            [
                'Oficina organizada pela instituição', 'Instituição compra '
                'pacote organizador; participantes já têm licença compatível',
                'Organização e condução de encontros presenciais ou online '
                'com conteúdo Sistema Zero. Não inclui professor Sistema Zero '
                'nem substitui licença de aluno/conteúdo.',
                'Educador delegado da ocorrência, sem autoria editorial '
                'ou papel global de funcionário.',
            ],
            [
                'Oficina oficial Sistema Zero', 'Comprador da participação '
                'ou turma conforme a oferta',
                'Ingresso separado, encontros e direitos locais definidos. '
                'Plano familiar não é requisito nem ingresso automático.',
                'Educador próprio da oficina e supervisão daquela ocorrência.',
            ],
        ]) + native + contexts + note(
            '<strong>Família não é o login de um adulto.</strong> '
            'A família e as licenças mantêm identidade própria quando muda '
            'o responsável. Pagador, comprador e responsável autorizado '
            'continuam papéis distintos. O programa de preço da família '
            'conta uma vez por competência; não se confunde com a principal '
            'de ajuda de cada filho nem soma irmãos como famílias diferentes.'
        ),
    )

    put(
        'familia-operacao', 'Experiência da família',
        'Começar, criar e saber a quem pedir ajuda.',
        'A rotina é sugerida; não há frequência compulsória nem meta de tempo de tela.',
        steps([
            ('Escolher a cobertura',
             'Ver quais perfis, cursos, ferramentas e adicionais estão cobertos. '
             'A vaga institucional inclui toda a Jornada; não obriga assinatura '
             'familiar para usar o que já foi contratado.'),
            ('Conferir vínculos e responsáveis',
             'Conhecer o recorte de cada escola/instituição, escolher a '
             'principal para ajuda geral e identificar o responsável de cada '
             'tarefa. Autorizar não significa expor toda a produção doméstica.'),
            ('Preparar o aparelho e os controles',
             'Conferir compatibilidade, entrada, salvamento e preferências '
             'por criança. Nos menores, combinar apoio do adulto. '
             'Aparelho compartilhado não pode mostrar o trabalho anterior.'),
            ('Criar no ritmo possível',
             'A família pode começar com duas sessões de 25 a 40 minutos '
             'por semana e adaptar ou pausar. A criança pode construir, '
             'completar ou adaptar; apoio não apaga sua participação.'),
            ('Conversar e pedir ajuda',
             'Ver uma escolha, teste ou tentativa, sem transformar o tempo '
             'em nota. Dúvida da atividade vai ao educador de origem; geral '
             'vai à principal. Sem vínculos, ajuda geral Sistema Zero.'),
        ]) + grid([
            card('Atendimento do perfil vinculado',
                 '<p>Mesmo com o completo direto ou compra avulsa, a conversa normal '
                 'é com o responsável institucional. Se ele faltar, a '
                 'coordenação organiza substituição. Gestores e profissionais '
                 'com permissão podem escalar ao Sistema Zero.</p>'),
            card('Atendimento do perfil avulso',
                 '<p>Sem nenhum vínculo ativo, a equipe Sistema Zero atende '
                 'dúvidas de acesso e uso nos canais elegíveis. Isso não '
                 'inclui tutoria particular ou revisão humana individual '
                 'de toda criação. Oficina oficial mantém seu educador próprio.</p>'),
        ]) + note(
            '<strong>Principal indisponível.</strong> Se seu vínculo encerrou, '
            'e ainda houver outros ativos sem principal válida, pedir nova '
            'escolha à família e manter o pedido privado até essa definição, '
            'sem enviar a uma coordenação arbitrária ou a todas as instituições. '
            'A coordenação recebe ajuda apenas quando o destino já foi escolhido '
            'ou a origem da tarefa está verificada. Sem nenhum vínculo ativo, '
            'a ajuda geral é do Sistema Zero. Trocar principal não encerra '
            'as outras relações.'
        ) + '<p>Cobrança, cancelamento, privacidade e denúncia de segurança têm '
        'canais próprios, inclusive para famílias vinculadas. A escola não '
        'recebe o financeiro da família. A saída de um vínculo corta o '
        'acompanhamento daquela origem e mantém os demais; trabalho iniciado '
        'pode ser editado, testado e salvo pela criança por 30 dias, sem nova mediação ou aprovação automática; validações pendentes permanecem indicadas, com consulta e '
        'exportação na janela contratada. Histórico não migra automaticamente '
        'a outro profissional.</p>' + native,
    )

    put(
        'convivencia', 'Convivência e proteção',
        'Participar em espaços separados, com pessoas identificadas.',
        'Convivência local, recados pedagógicos e segurança têm autoridades próprias.',
        table(['Espaço ou situação', 'Regra operacional'], [
            ['Mural e Clube locais',
             'Cada instituição modera seu próprio espaço licenciado e sua '
             'audiência. Ter vínculo com a mesma criança não permite ler '
             'o espaço ou os recados da outra instituição.'],
            ['Perfil com vários vínculos',
             'Escolhe um espaço permitido para publicar, com destino visível. '
             'A principal de ajuda geral não elimina os demais espaços nem '
             'recebe poder de moderá-los.'],
            ['Perfil sem vínculos',
             'Usa os espaços Sistema Zero previstos na licença e nos controles '
             'familiares. A equipe Sistema Zero modera seus próprios espaços.'],
            ['Clínica ou instituição parceira',
             'Participação social começa desligada e exige decisão própria '
             'e autorização familiar; pode revelar o vínculo. Recusar não '
             'prejudica a execução privada das atividades.'],
            ['Mesmo projeto em destinos diferentes',
             'Um destino social ativo por vez. Mover requer confirmação e '
             'revalidação; comentários, participantes e metadados de outros '
             'espaços não são copiados automaticamente.'],
            ['Recados pedagógicos',
             'Professor ou profissional designado pode conversar com a '
             'criança sobre a atividade, sempre visível aos responsáveis '
             'habilitados. Não existe canal clínico secreto. Plano combinado '
             'e orientação ao adulto continuam adulto-adulto.'],
            ['Denúncia de abuso ou risco',
             'Canal protegido, sem entregar relato ou identidade ao acusado, '
             'mesmo que seja professor, coordenador, moderador ou responsável. '
             'Conflito de interesse vai à segurança independente da plataforma.'],
            ['Moderação e registros formais',
             'Instituição atua no próprio owner; Sistema Zero mantém seus '
             'espaços e a segurança global, inclusive Arquipélago. Instituição '
             'é primeira linha de orientação no seu contexto, sem substituir '
             'os canais formais de segurança.'],
            ['Ranking e recompensas',
             'Não há ranking clínico nem escolar nesta oferta. Recompensa '
             'não exige presença diária e ausência não apaga conquistas. '
             'Indicadores não constituem nota clínica ou prova de habilidade.'],
        ]) + note(
            '<strong>Publicação é opcional.</strong> Entrega privada permite '
            'cumprir a atividade. Avatar/quarto não criam visita pública '
            'irrestrita nem contato privado com desconhecidos. Profissional '
            'removido perde leitura e notificações; sua conversa não é '
            'automaticamente entregue a outra instituição.'
        ) + '<h3>IA por contexto: política de produto, com mediação</h3>' +
        '<p>A plataforma adota uma política conservadora para a experiência '
        'escolar: até o 5º ano, recursos generativos e conversacionais '
        'direcionados ao aluno ficam desligados; nos anos finais, somente '
        'em janela de aula mediada; no ensino médio, conforme política '
        'pedagógica revisada e supervisão. Essa é a regra escolhida para o '
        'produto, não a afirmação de uma proibição normativa universal por '
        'ano escolar. As normas aplicáveis e o contrato são conferidos '
        'separadamente antes da oferta.</p>' +
        '<p>O servidor aplica a política da origem da tarefa, inclusive em '
        'casa. Com vários vínculos, cada atividade mantém seu contexto; '
        'preferência principal não altera a regra de outra instituição. '
        'Atividade particular segue regras etárias da plataforma e controles '
        'familiares. Sem dados confiáveis para decidir, manter o recurso '
        'desligado até regularização. Autorizar uma aula não deixa a IA '
        'permanentemente ligada nem vence uma negativa familiar.</p>' +
        '<p>Chat, botões do editor, geração e análise que enviem material '
        'ao modelo passam pela mesma autorização. Nenhuma atividade depende '
        'de conversa com IA para concluir. Cotas e consumo são informados '
        'antes da compra; atingir limite não impede salvar. A IA não '
        'diagnostica, não atribui perfil psicológico ou nota de autoria e '
        'não recebe recados clínicos, guias privados ou dados de outro '
        'contexto por conveniência.</p>',
    )

    put(
        'atendimento', 'Atendimento e capacidade',
        'A pergunta chega ao responsável certo.',
        'Atendimento Sistema Zero: dias úteis, 9h–18h de Brasília, exceto '
        'feriados nacionais; sem plantão durante toda aula.',
        table(['Demanda', 'Canal e responsável', 'Prazo ou encaminhamento'], [
            ['Dúvida de tarefa ou atividade',
             'Educador atual da origem; oficina oficial tem professor próprio.',
             'Prazo informado no serviço de mediação. Ausência do educador '
             'vai à coordenação da origem, não ao chat normal Sistema Zero.'],
            ['Ajuda geral do perfil vinculado',
             'Responsável da instituição principal escolhida pela família.',
             'A instituição define prazo e substituto. Principal encerrada '
             'exige escolha entre vínculos ativos antes de encaminhar; '
             'o pedido permanece privado à família até a escolha.'],
            ['Ajuda geral sem nenhum vínculo',
             'Atendimento Sistema Zero, no escopo do perfil avulso.',
             'Primeira resposta em até um dia útil. Plano/avulso não '
             'concede tutoria particular ou revisão ilimitada de projetos.'],
            ['Gestão ou profissional precisa de apoio',
             'Canal institucional Sistema Zero, com permissão '
             '<code>support_escalate</code> concedida pela instituição.',
             'Primeira resposta em até um dia útil. Encaminhar pergunta '
             'e evidências mínimas; não abrir todo o perfil ou conversa.'],
            ['Turma inteira impedida de entrar',
             'Ponto focal institucional usa o canal prioritário.',
             'Triagem em até duas horas úteis e atualização em cada dia '
             'útil até resolução ou alternativa.'],
            ['Jornada própria ou biblioteca familiar sem educador',
             'Ajuda geral pela principal, ou Sistema Zero sem vínculo.',
             'Compartilhamento opcional mínimo; sem liberar guia reservado ou '
             'obrigar a instituição a comprar biblioteca para responder.'],
            ['Cobrança e cancelamento',
             'Canal comercial/financeiro do pagador e contrato, inclusive '
             'para família vinculada.',
             'Acolhimento em até um dia útil; cobrança familiar não é '
             'exposta à escola nem precisa de autorização do professor. '
             'Canal disponível antes de criar perfil infantil.'],
            ['Privacidade, cópia, correção ou exclusão',
             'Canal próprio, com verificação proporcional de identidade.',
             'Acolhimento e orientação de prazo em até um dia útil, '
             'com finalidade e responsável pelo tratamento.'],
            ['Denúncia de conteúdo, contato ou abuso',
             'Canal protegido de segurança; moderação local apenas quando '
             'competente e sem conflito de interesse.',
             'Triagem em até um dia útil; risco identificado recebe '
             'restrição preventiva. Nunca encaminhar automaticamente ao acusado.'],
        ]) + note(
            '<strong>Resposta e solução são diferentes.</strong> Os prazos '
            'acima são de primeira resposta/triagem, não de resolução. '
            'Informar quem conduz o caso, próximo retorno e alternativa. '
            'Se falha atribuível ao Sistema Zero impedir o serviço escolar '
            'por mais de um dia útil, registrar alcance e crédito '
            'proporcional do período na próxima fatura, conforme contrato.'
        ) + '<h3>Roteamento verificado, não escolha livre de destinatário</h3>' +
        '<p>O backend resolve origem, perfil, vínculos, principal e '
        'responsável atuais antes de abrir ou responder. Escolher categoria '
        'ou escolher o completo direto não permite contornar o destino institucional. '
        'Falta de docente gera fila institucional; falta de principal '
        'pede nova escolha e mantém o pedido privado antes do envio, '
        'sem encaminhar a todas as instituições. Não divulgar um caso do filho vinculado como se '
        'fosse do irmão avulso.</p>' +
        '<p>Desligamento ou fim de vínculo corta acesso do ex-profissional '
        'antes do handoff; substituto usa sua própria conta e autorização. '
        'Caso escalado tem recorte mínimo, retorno ao responsável atual e '
        'trilha; a equipe Sistema Zero não passa a ler toda a thread. '
        'Cobrança, privacidade e denúncia não são atalhos para suporte '
        'pedagógico nem perdem a proteção quando reclassificadas.</p>' +
        '<h3>Capacidade e responsabilidade operacional</h3>' +
        '<p>Registrar horas de formação, implantação, atendimento, moderação '
        'e conteúdo. Cada instituição informa ponto focal e substituto; '
        'a equipe Sistema Zero tem dono e retorno para cada caso escalado. '
        'Reservar capacidade para incidentes e medir as filas antes de '
        'ampliar entradas, sem reduzir a entrega já contratada. Visita '
        'presencial, formação exclusiva e atendimento fora do horário '
        'comercial têm proposta específica.</p>',
    )

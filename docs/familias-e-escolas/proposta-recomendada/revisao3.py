"""Revisão comercial 3: decisões posteriores da direção, aplicadas a todas as peças.

Reescreve seções afetadas; mantém IDs para os links já compartilhados.
Não altera catálogo, contratos ou aplicativos.
"""
import re


def aplicar(INTERNAL, FAMILY, INSTITUTION, SCHOOL, GUIDE, *, section, grid, card, table, note, bullets, steps, faq, family_calc, school_calc):
    def put(target, id, label, title, subtitle, body):
        for i, (key, _, _) in enumerate(target):
            if key == id:
                target[i] = (id, label, section(id, title, subtitle, body, label))
                return
        target.append((id, label, section(id, title, subtitle, body, label)))

    # Ajustes comuns de nomenclatura e referências operacionais nas seções preservadas.
    replacements = {
        'Essencial Parceiro': 'Comunidade pela parceria',
        'ao Essencial': 'à Comunidade pela parceria',
        'o Essencial': 'a Comunidade pela parceria',
        'do Essencial': 'da Comunidade pela parceria',
        'Essencial': 'Comunidade pela parceria',
        'contraturno': 'parceria de acesso escolar',
        'Contraturno': 'Parceria de acesso escolar',
        'durante o piloto e nos três primeiros meses de contrato': 'nos três primeiros meses de contrato',
        'durante o piloto e nos três primeiros meses': 'nos três primeiros meses',
        'durante o piloto': 'durante a ativação',
        'capacidade do piloto': 'capacidade da operação',
        'validar no piloto': 'validar antes de publicar a oferta',
        'A medida real do piloto': 'A medição real da operação',
        'Se o piloto exigir': 'Se a operação exigir',
        'plano do piloto ou do período letivo': 'plano do período contratado',
        'grupo inicial ou piloto': 'grupo com contratação mensal',
        'piloto observado': 'operação homologada e preparada',
        'Sem vídeo': 'Sem transmissão',
    }
    for target in (INTERNAL, FAMILY, INSTITUTION, SCHOOL, GUIDE):
        for i, (id, label, body) in enumerate(target):
            for old, new in replacements.items():
                body = body.replace(old, new)
                label = label.replace(old, new)
            body = re.sub(r'\bpiloto\b', 'homologação', body, flags=re.I)
            target[i] = (id, label, body)

    full = ['Cursos publicados da Jornada do Criador.', 'Estúdio, Pinta, Pensa e Molda conforme as liberações pedagógicas.', 'Mural, Clube dos Criadores e ranking, com controles familiares e requisitos da Jornada.', 'Área de acompanhamento e cursos para responsáveis.']
    same = note('<strong>A diferença do completo.</strong> A Comunidade completa de R$97 inclui Arquipélago Vagalume nos perfis cobertos. Pela parceria, a família recebe Jornada, ferramentas e recursos da Comunidade, mais o pacote institucional da criança vinculada; o Arquipélago é avulso. Nenhuma contratação familiar exige encontro semanal ou oficina presencial.')
    packages = '<p>O pacote escolar ou de Autonomia e Convivência é disponibilizado às crianças efetivamente vinculadas. O plano familiar cobre até duas crianças escolhidas; isso não matricula automaticamente irmãos na instituição. Sem o vínculo correspondente, coleções complementares têm licença avulsa própria.</p>'
    office = '<p>A oficina utiliza um curso existente ou uma atividade publicada da biblioteca, sem criar outro curso. A escola ou instituição seleciona esse conteúdo do Sistema Zero e organiza turma, agenda e educadores autorizados. Professores, tutores e monitores conduzem; não criam ou editam cursos, atividades ou critérios da plataforma.</p>'+table(['Presencial','Online ao vivo'],[['Sem vídeo: as mesmas partes, atividades e ferramentas recebem distribuição adaptativa, pensada primeiro para tablet, com orientação do educador presente.','A transmissão ocupa o lugar da aula gravada; a divisão em partes, as atividades e as ferramentas do conteúdo permanecem.']])+'<p>A instituição contrata separadamente o pacote para organizar e conduzir oficinas. Oficinas oferecidas pela própria equipe do Sistema Zero também são vendidas separadamente às famílias, por oferta e vaga definidas. Nenhuma dessas compras está incluída automaticamente na Comunidade, nas coleções ou na grade. Valores e composição são apresentados na oferta específica; não há obrigação de contratar oficina para usar o plano familiar ou cumprir atividade já incluída.</p>'
    launch = steps([('Preparar a contratação','Definir modalidade, público, conteúdo publicado, pessoas responsáveis e condições completas.'),('Formar e ensaiar','Preparar os mediadores, verificar aparelhos e praticar os fluxos de entrada, atividade, ajuda, salvamento e saída.'),('Conferir a prontidão','Validar acesso, projetos, cobrança, nota fiscal, cancelamento, exportação e atendimento.'),('Iniciar o serviço contratado','Começar com o produto completo e acompanhar uso, capacidade e qualidade sem reduzir a entrega prometida.')])
    policies = table(['Situação','Regra'],[
        ['Parceria → completo','Pode incluir Arquipélago imediatamente com diferença proporcional e aniversário preservado, ou mudar no próximo ciclo.'],
        ['Completo → parceria','Com vínculo elegível, muda no próximo ciclo. Arquipélago passa a exigir licença avulsa, preservada se já existir.'],
        ['Último vínculo termina','Comunidade completa segue até a data paga. A condição com desconto não renova sem outro vínculo; nova contratação direta exige escolha da família.'],
        ['Cancelar mensal','Interrompe a próxima renovação e mantém o período pago.'],
        ['Pagamento de 6 ou 12 meses','Pagamento único, sem renovação automática; lembretes 15 e 3 dias antes do fim.'],
        ['Garantia e antecipado','Primeiros sete dias: devolução integral. Depois, saldo proporcional dos dias futuros sobre o valor efetivamente pago, conforme condições da proposta.'],
        ['Falha de pagamento','Aviso e tentativas nos dias 3 e 7, com carência de sete dias; fontes independentes continuam válidas.'],
        ['Continuidade','Consulta/exportação por 90 dias após o encerramento da fonte; compras independentes e vagas ativas mantêm seus próprios direitos.'],
    ])

    put(INTERNAL, 'direcao', 'Direção e decisões', 'Uma criança. Uma Jornada. Acesso completo com parceria.', 'Revisão 3: incorpora as decisões mais recentes da direção.', same+bullets(['Jornada do Criador como formação base, com bibliotecas complementares de autoria e uso de jogos.','Comunidade completa na contratação direta ou pela parceria, com diferença comercial de preço.','Pacote institucional para a criança vinculada, com acompanhamento restrito ao contexto.','Sem encontro semanal de 75 minutos ou atividade presencial obrigatória no plano familiar.','Produto e operação completos antes do lançamento; ensaio e homologação são verificação, não uma oferta reduzida.','Oficinas presenciais/online em pacote separado; conteúdo exclusivamente criado e publicado pelo Sistema Zero.'])+note('<strong>Natureza desta entrega.</strong> Proposta para construção e decisão. As condições de referência não alteram preços, contratos ou funcionalidades já em produção.'))
    put(INTERNAL, 'mudancas', 'Decisões atualizadas', 'As novas decisões valem em todas as apresentações.', 'Esta revisão substitui as orientações comerciais anteriores conflitantes.', table(['Tema','Diretriz da revisão 3'],[
        ['Acesso pela parceria','Comunidade dos Criadores completa com desconto, tanto por escola como por outras instituições.'],
        ['Plano reduzido','A distinção anterior do Essencial com menos benefícios foi retirada.'],
        ['Encontro de contraturno','Não faz parte obrigatória da parceria; nenhuma frequência semanal é exigida.'],
        ['Grade escolar','Continua contratação educacional própria, com professor e calendário da escola.'],
        ['Oficinas','Pacote separado para organizar/conduzir encontros presenciais ou online, sem autoria institucional de cursos.'],
        ['Conteúdo','Sistema Zero cria e publica; instituição seleciona e conduz; criança constrói seus projetos.'],
        ['Construção da plataforma','Escopo completo, com fiscal automatizado e fluxos de exceção, encerramento e exportação.'],
        ['Implantação','Formação, ensaio, homologação e ativação do serviço; sem etapa comercial obrigatória de piloto.'],
    ]))
    put(INTERNAL, 'publicos', 'Públicos e proposta de valor', 'Quem contrata e quem acompanha.', 'Vínculo institucional e assinatura familiar são fatos diferentes.', table(['Público','Quem paga','O que recebe'],[
        ['Família direta','Responsável','Comunidade completa nos perfis cobertos.'],['Família pela escola/parceira','Responsável, com condição de parceria','A mesma Comunidade completa e pacote institucional da criança vinculada.'],['Escola na grade','Escola','Conteúdo/atividades e ambiente educacional contratados, formação e acompanhamento.'],['Instituição por vagas','Instituição','Acesso educacional e pacote das crianças inscritas, segundo seu contrato.'],['Oficinas institucionais','Escola/instituição em pacote separado','Organização e condução de encontros com conteúdo do Sistema Zero, presencial ou online.'],
    ]))
    put(INTERNAL, 'ofertas', 'Acessos e preços', 'Comunidade completa. Condições de contratação diferentes.', 'Valores de referência desta proposta; publicação comercial depende de cadastro e aprovação próprios.', same+table(['Entrega','Vaga educacional','Comunidade direta','Comunidade pela parceria'],[
        ['Jornada e ferramentas livres','Somente conteúdo/ferramentas do contexto licenciado.','Incluídas conforme percurso.','Iguais à direta.'],['Mural, Clube e ranking','Não concede acesso global por si.','Conforme controles familiares e requisitos.','Iguais à direta.'],['Arquipélago Vagalume','Avulso, não incluído automaticamente.','Avulso, não incluído automaticamente.','Avulso, não incluído automaticamente.'],['Biblioteca institucional','Pacote contratado, para aluno inscrito.','Pelo vínculo ativo ou coleção avulsa.','Pacote do vínculo para criança inscrita.'],['Cobertura familiar','Não amplia irmãos.','Até dois perfis escolhidos.','Até dois perfis escolhidos; pacote institucional apenas nos vinculados.'],
    ])+table(['Contratação','Referência','Condições'],[
        ['Comunidade pela parceria','R$69,90/mês ou R$399/6 meses','Mensal cartão; semestral Pix único. Vínculo elegível ativo.'],['Comunidade direta','R$97/mês ou R$970/12 meses','Mensal cartão; anual Pix/cartão à vista único.'],['Perfil extra','R$39,90/mês; R$239,40/6 meses; R$478,80/12 meses','Alinhado ao plano familiar, com fração inicial explicitada.'],['Coleção avulsa','Hipótese R$97 por seis atividades/12 meses','Pagamento único, dois perfis selecionados; independente do plano base.'],['Grade Flexível','R$49,90/aluno ativo/mês','Aviso 30 dias.'],['Grade Anual','R$39,90/vaga/mês, mínimo 50','Reserva de 12 meses; piso R$1.995/mês.'],['Vagas de parceira','R$49,90/vaga/mês, mínimo 10','Piso R$499/mês.'],['Oficinas institucionais','A definir em pacote próprio','Sem preço ou carga horária presumidos nesta revisão.'],
    ])+packages+note('<strong>Perfis extras.</strong> O responsável escolhe a cobertura. A cobrança acompanha o vencimento principal; uma fração de mês usa R$39,90/30 por dia, limitada à mensalidade daquele mês contratual. Meses completos do período antecipado são somados. Perfil extra familiar não amplia licença de coleção.'))
    put(INTERNAL, 'ciclo-financeiro', 'Trocas e cancelamento', 'Direitos iguais. Preço e período transparentes.', 'Trocar direta/parceira não é um upgrade funcional.', policies+'<p>Uma coleção avulsa continua válida sem o plano base. Na saída institucional, profissional perde acompanhamento imediatamente; atividades já iniciadas têm até 30 dias para fechamento, sem novos inícios. A janela de consulta/exportação de 90 dias é contada do encerramento da fonte e inclui essa transição.</p>')
    put(INTERNAL, 'escolas-operacao', 'Programa escolar', 'Parceria de acesso e grade são ofertas distintas.', 'Acesso pela escola não exige encontro semanal.', grid([card('Parceria de acesso familiar','<p>Comunidade completa com desconto para a família e pacote escolar da criança vinculada. Não inclui professor, sala ou encontro presencial obrigatório.</p>','family'),card('Grade curricular','<p>A escola contrata o programa educacional, organiza professor, calendário e turma. O percurso por segmento e os conteúdos contratados precisam estar prontos.</p>','school')])+packages+'<p>Oficinas presenciais ou online constituem pacote adicional de organização/condução, detalhado na seção própria. As 32 sessões do planejamento anual referem-se à grade contratada, não ao acesso familiar pela parceria.</p>')
    put(INTERNAL, 'pilotos', 'Prontidão e lançamento', 'Construir o serviço completo antes de oferecer.', 'A sequência de trabalho organiza a construção; não reduz o produto contratado.', launch+bullets(['Doze atividades definidas, com variantes, guias e verificações; cada coleção vendida contém todos os seis itens.','Percurso do segmento contratado e formação de mediadores completos.','Direitos, cobrança, nota CPF/CNPJ automatizada, cancelamento, continuidade e exportação homologados.','Operação, moderação, filas, suporte e recuperação de falhas preparados.']))
    put(INTERNAL, 'decisoes-casos', 'Casos e decisões', 'A mesma regra em todas as conversas.', 'Referência para atendimento e contrato.', table(['Caso','Resposta'],[
        ['Família já paga Comunidade e entra em parceira','Não compra outro plano. Pode pedir preço de parceria no próximo ciclo; mantém os mesmos benefícios.'],['Perde um vínculo mas mantém outro','Conserva elegibilidade ao desconto. A instituição encerrada deixa de acompanhar.'],['Perde o último vínculo','Usa até data paga; escolhe contratação direta se quiser continuar. Sem aumento automático.'],['Irmão sem matrícula','Pode usar a Comunidade se estiver coberto; não recebe pacote/acompanhamento institucional do irmão.'],['Escola quer encontro presencial','Contrata pacote de oficinas se desejar a gestão/condução pela plataforma; não é requisito da parceria familiar.'],['Professor quer criar curso','Conteúdo é do Sistema Zero; professor seleciona publicação disponível e conduz a turma.'],['Criança não quer publicar','Entrega privada cumpre atividade.'],['Família encerra plano mas possui coleção','Coleção continua pelo prazo comprado.'],
    ]))

    cards = grid([card('Comunidade pela parceria','<div class="price"><small>R$</small> 69,90<span>/mês · referência</span></div><p>Jornada, ferramentas e recursos da Comunidade pela escola ou instituição, para até duas crianças.</p>'+bullets(full)+'<p><strong>Arquipélago Vagalume é avulso nesta contratação.</strong></p><p>Pacote institucional para a criança vinculada. Não exige encontro semanal.</p>','family','price-card'),card('Comunidade completa','<span class="tag">Arquipélago incluído</span><div class="price"><small>R$</small> 97<span>/mês</span></div><p>Para até duas crianças, sem exigir vínculo institucional.</p>'+bullets(full+['Arquipélago Vagalume incluído nos perfis cobertos.'])+'<p><strong>Ou R$970 por 12 meses em pagamento único, Pix ou cartão à vista, sem renovação automática.</strong></p>','create','price-card featured')])
    put(FAMILY, 'planos', 'Planos e valores', 'O mesmo acesso completo. Duas formas de contratar.', 'Você escolhe a contratação direta ou a condição oferecida pela escola ou instituição parceira.', cards+same+family_calc()+packages+'<p>Cada criança adicional no plano familiar custa R$39,90 por mês, com cobrança alinhada ao período principal. Coleções avulsas têm licença e cobertura próprias.</p>')
    put(FAMILY, 'conexoes', 'Casa, escola e instituição', 'O projeto continua. Cada adulto acompanha sua parte.', 'Seu filho mantém a trajetória entre os espaços.', packages+grid([card('Na família','<p>Você acompanha o processo e controla os recursos sociais e de assistência do perfil.</p>','family'),card('Na escola ou instituição','<p>O mediador seleciona atividades, combina o percurso e acompanha somente seu contexto autorizado.</p>','school')])+'<p>Se a escola já paga o acesso da grade, a criança cumpre as tarefas previstas sem outra assinatura familiar. O plano familiar completo é uma escolha adicional. Atendimento, aula presencial e oficina online seguem seus contratos próprios.</p>')
    put(FAMILY, 'continuidade', 'Trocas e continuidade', 'Você conhece o próximo pagamento e decide continuar.', 'O preço não aumenta sozinho quando o vínculo termina.', policies)
    put(INSTITUTION, 'contratar', 'Modelos de contratação', 'A família ou a instituição contrata o acesso.', 'Atendimento profissional e oficinas têm seus acordos próprios.', grid([card('A família contrata','<div class="price"><small>R$</small> 69,90<span>/família por mês</span></div><p>Comunidade completa com desconto, até duas crianças escolhidas; ou R$399/seis meses no Pix.</p><p>A criança vinculada recebe o pacote de Autonomia e Convivência e o acompanhamento combinado. Sem comissão pela assinatura.</p>','family'),card('A instituição contrata vagas','<div class="price"><small>R$</small> 49,90<span>/vaga por mês</span></div><p>Mínimo de dez vagas: R$499/mês. Acesso educacional e pacote institucional das crianças inscritas. Não concede automaticamente a Comunidade familiar completa.</p><p>Plano familiar ativo retira a criança da contagem no próximo fechamento, preservando o mínimo de dez.</p>','institution')])+same+packages+'<p>O vínculo e o consentimento de acompanhamento são verificados separadamente da compra. Consultas, terapia e serviços presenciais da instituição não estão incluídos na mensalidade da plataforma.</p>')
    put(INSTITUTION, 'piloto', 'Ativação da parceria', 'Preparar pessoas, conteúdo e acompanhamento.', 'A instituição recebe o serviço completo previsto no contrato.', launch)
    put(SCHOOL, 'modalidades', 'Parceria e grade', 'Acesso familiar pela escola ou programa na grade.', 'Cada contratação tem um propósito claro.', grid([card('Parceria de acesso familiar','<p>A família recebe a Comunidade dos Criadores completa com desconto: referência R$69,90/mês ou R$399/seis meses. A criança vinculada também recebe o pacote escolar previsto.</p><p>Sem encontro semanal obrigatório, sem carga de 75 minutos e sem exigir professor ou aula presencial para contratar.</p>','family'),card('Programa na grade','<p>A escola contrata o programa educacional e organiza professor, turma e calendário. O acesso pago pela escola permite cumprir as atividades previstas sem assinatura familiar adicional.</p><p>O plano familiar completo pode ser contratado opcionalmente para ampliar o uso em casa e a participação na Comunidade.</p>','school')])+same+note('<strong>Encontros são outra contratação.</strong> Oficina presencial ou online é pacote separado. A escola escolhe conteúdo publicado pelo Sistema Zero e designa quem conduz.'))
    put(SCHOOL, 'investimento', 'Investimento', 'O preço acompanha o serviço escolhido.', 'Parceria familiar e grade educacional não são a mesma contratação.', table(['Modalidade','Referência','Quem paga'],[['Comunidade completa pela parceria','R$69,90/mês ou R$399/seis meses, até duas crianças','Família; pacote escolar apenas para criança vinculada.'],['Grade Flexível','R$49,90/aluno ativo/mês','Escola; aviso de saída de 30 dias.'],['Grade Anual','R$39,90/vaga/mês, mínimo 50; R$1.995/mês por 12 meses','Escola; reserva não diminui com saídas mensais.'],['Oficinas presenciais/online','Pacote e valores a definir em proposta própria','Escola/instituição contratante.']])+school_calc()+'<p>Grade: fechamento dia 1, demonstrativo até dia 3, Pix com vencimento dia 10 e nota para CNPJ. Entradas durante o mês contam no próximo fechamento; saída durante o mês mantém a competência vigente. Anual não renova automaticamente; nova proposta é apresentada 60 dias antes. Saída antecipada segue aviso de 60 dias e compensação limitada a uma mensalidade, conforme contrato.</p><p>Serviços locais, professor, aparelhos e espaço têm custos e responsabilidades informados separadamente. Nenhum encontro semanal é embutido na condição familiar com desconto.</p>')
    put(SCHOOL, 'piloto', 'Implantação completa', 'Da preparação ao início do serviço contratado.', 'Conteúdo, equipe e funcionamento são conferidos antes do início.', launch)

    for target in (INTERNAL, SCHOOL, INSTITUTION):
        put(target,'oficinas-separadas','Oficinas: pacote separado','A instituição escolhe. O educador conduz.','Cursos, atividades e materiais são produzidos e publicados pelo Sistema Zero.', office)
    put(FAMILY,'oficinas-separadas','Oficinas e encontros','Seu plano não exige aula presencial.', 'Oficinas são experiências contratadas separadamente.', '<p>O acesso familiar com desconto não obriga encontro semanal. A equipe do Sistema Zero pode oferecer oficinas avulsas às famílias, com vaga, conteúdo, agenda e preço próprios. Escolas e instituições também podem conduzir oficinas mediante o pacote institucional correspondente.</p><p>O conteúdo é um curso ou atividade existente do Sistema Zero. Online, a transmissão substitui a aula gravada e mantém partes e atividades. Presencialmente, a distribuição se adapta ao tablet e à atividade, sem vídeo, com o educador conduzindo.</p>')

    addons = table(['Adicional','O que contrata'],[['Perfil extra','Amplia a quantidade de crianças cobertas pelo plano familiar.'],['Coleção avulsa','Atividades e recursos locais da coleção, quando não estiverem incluídos no vínculo institucional.'],['Oficinas institucionais','Escola/instituição contrata o pacote para organizar e conduzir encontros presenciais ou online.'],['Oficinas oficiais Sistema Zero','Família compra separadamente participação/vaga na oficina oferecida pela equipe Sistema Zero.'],['Arquipélago Vagalume','Acesso ao jogo em compra separada; não incluído automaticamente na Comunidade direta ou pela parceria.']])+'<p>Uma compra não libera automaticamente os outros adicionais. Preço, prazo e cobertura do Arquipélago e do pacote de oficinas serão apresentados em ofertas próprias, sem valores presumidos nesta revisão. Direitos já contratados são preservados.</p>'
    for target in (INTERNAL,FAMILY,INSTITUTION,SCHOOL):
        put(target,'adicionais','Adicionais avulsos','Escolher o plano. Acrescentar o que fizer sentido.','O plano base e os adicionais têm direitos de acesso separados.',addons)

    for target in (INTERNAL,SCHOOL,INSTITUTION):
        put(target,'aparelhos','Experiência por aparelho','Presencial pensado primeiro para tablet.','O aparelho acompanha a forma de conduzir a experiência.',table(['Modalidade','Prioridade de experiência'],[['Presencial','Tablet como aparelho principal; computador secundário e celular terciário. Professor conduz à frente, cada criança cria no seu tablet.'],['Online ao vivo e gravado','Computador como aparelho principal, com adaptação para tablet e celular.']])+'<p>Atividades presenciais com layout avaliado no tablet, sem impor uma coluna: boa área de criação, controles de toque, instruções acessíveis e salvamento claro. Conteúdo e ferramentas precisam ser qualificados para o aparelho da turma antes da contratação.</p>')

    # Correções de frases específicas que sobrevivem em FAQs ou seções preservadas.
    fixes = {
        'Comunidade dos Criadores completa com desconto': 'Jornada, ferramentas e recursos da Comunidade pela parceria; Arquipélago avulso, com condição de preço',
        'Comunidade completa com desconto': 'Comunidade pela parceria com Arquipélago avulso',
        'Comunidade completa na contratação direta ou pela parceria, com diferença comercial de preço.': 'Comunidade completa direta inclui Arquipélago; parceria mantém a base de criação e comunidade, com jogo avulso.',
        'Comunidade completa pela parceria': 'Comunidade pela parceria',
        'Acesso completo com parceria.': 'Criação e vínculos claros.',
        'O mesmo acesso completo. Duas formas de contratar.': 'Duas formas de contratar. O diferencial do completo.',
        'Trocar direta/parceira não é um upgrade funcional.': 'O completo inclui Arquipélago; a parceria oferece condição de preço e pacote institucional.',
        'A mesma Comunidade completa e pacote institucional da criança vinculada.': 'Jornada, ferramentas, recursos da Comunidade e pacote institucional da criança vinculada; Arquipélago avulso.',
        'não incluído automaticamente na Comunidade direta ou pela parceria.': 'incluído na Comunidade completa direta de R$97; avulso nas contratações por parceria e vagas educacionais.',
        'pode pedir preço de parceria no próximo ciclo; mantém os mesmos benefícios.': 'pode pedir preço de parceria no próximo ciclo; Arquipélago passa a exigir licença avulsa.',
        'Pode pedir preço de parceria no próximo ciclo; mantém os mesmos benefícios.': 'Pode pedir preço de parceria no próximo ciclo; Arquipélago passa a exigir licença avulsa.',
        'Essencial Parceiro, com vínculo': 'Comunidade pela parceria',
        'perde apenas os benefícios exclusivos desse plano quando a troca entrar': 'mantém a base de criação e comunidade; Arquipélago passa a exigir licença avulsa',
        'Tudo da Comunidade pela parceria, sem exigir vínculo institucional.': 'Mesmos benefícios completos, sem exigir vínculo institucional.',
        'O plano da família é uma escolha para ampliar o uso livre e, na Comunidade, participar dos espaços gerais.': 'O plano familiar completo é uma escolha para ampliar o uso livre e participar dos espaços gerais.',
        'No parceria de acesso escolar': 'Na parceria de acesso escolar',
        'no parceria de acesso escolar': 'na parceria de acesso escolar',
        'sem vínculo correspondente': 'sem vínculo institucional correspondente',
        'Comunidade e Comunidade pela parceria': 'Comunidade direta e pela parceria',
        'Mais de um vínculo escolar, prevalece a regra mais restritiva aplicável.': 'Cada atividade segue sua política institucional e os controles familiares.',
        'Homologação: início e fim, grupo, preço ou isenção explícita, critérios de leitura, devolutiva e escolha sobre continuidade.': 'Implantação: responsáveis, formação, critérios de prontidão, homologação e início da vigência contratada.',
        'Sem encontro semanal de 75 minutos ou atividade presencial obrigatória no plano familiar.': 'Sem frequência semanal ou atividade presencial obrigatória no plano familiar.',
        'Sem encontro semanal obrigatório, sem carga de 75 minutos e sem exigir professor ou aula presencial para contratar.': 'Sem encontro semanal obrigatório e sem exigir professor ou aula presencial para contratar.',
    }
    for target in (INTERNAL, FAMILY, INSTITUTION, SCHOOL, GUIDE):
        for i,(id,label,body) in enumerate(target):
            for old,new in fixes.items():
                body=body.replace(old,new)
            body=body.replace('<td>Arquipélago Vagalume</td><td>Avulso, não incluído automaticamente.</td><td>Avulso, não incluído automaticamente.</td><td>Avulso, não incluído automaticamente.</td>','<td>Arquipélago Vagalume</td><td>Avulso.</td><td>Incluído no completo de R$97, nos perfis cobertos.</td><td>Avulso.</td>')
            # A explicação antiga fazia a escola controlar também o uso privado.
            body=re.sub(r'<p>A regra institucional acompanha as atividades.*?</p>', '<p>A política escolar acompanha as atividades da escola, inclusive em casa. O contexto familiar segue controles do responsável e regras etárias da plataforma. O servidor distingue os contextos; a escola não ganha acesso ao uso privado. A autorização do professor é limitada à aula e não vence uma negativa familiar.</p>', body, flags=re.S)
            target[i]=(id,label,body)

"""Fonte única dos preços e quadros de oferta da revisão integrada 7.

Hipóteses de planejamento autorizadas pela direção. Não publica catálogo.
"""
import json
import re

PRECOS = {
 'version':'proposta-2026-11-29-v7','status':'hipoteses_explicitas_para_revisao; nao_publicado','currency':'BRL',
 'native_profile_resources':['avatar','personal_room'],
 'educational_base':{'journey':'all_published_kids','tools':'within_lesson','community':'institution_local','libraries_included':False,'free_tools_included':False,'game_included':False,'workshops_included':False},
 'family_complete':{'monthly_cents':9700,'annual_cents':97000,'profiles':2,'arquipelago_included':True,'free_tools_included':True,'libraries_included':False},
 'partner_family_tiers':[
  {'min_paid_families':1,'max_paid_families':9,'monthly_cents':8990,'six_month_cents':49900},
  {'min_paid_families':10,'max_paid_families':29,'monthly_cents':7990,'six_month_cents':44900},
  {'min_paid_families':30,'max_paid_families':99,'monthly_cents':6990,'six_month_cents':39900},
  {'min_paid_families':100,'max_paid_families':None,'monthly_cents':5990,'six_month_cents':34900}],
 'new_partner_program_policy':'first_band_without_fabricating_paid_families',
 'extra_profile':{'monthly_cents':3990,'six_month_cents':23940,'annual_cents':47880},
 'educational_flex':{'monthly_cents_per_seat':4990,'school_min_seats':10,'partner_min_seats':10,'notice_days':30},
 'educational_reserved':{'term_months':12,'min_seats':50,'calculation':'graduated','marginal_blocks':[
  {'from':1,'to':50,'monthly_cents_per_seat':3990},{'from':51,'to':100,'monthly_cents_per_seat':3490},{'from':101,'to':None,'monthly_cents_per_seat':2990}]},
 'library':{'family_monthly_cents':1990,'family_annual_cents':19900,'family_profiles':2,'price_per_library':True,'catalog':'admin_managed_open_catalog','example_topics':['Matemática','Português','Socioemocional','Questões bíblicas'],'scope':'all_current_and_new_published_during_term','institution_blocks':[
  {'from':1,'to':9,'monthly_cents':990},{'from':10,'to':49,'monthly_cents':890},{'from':50,'to':None,'monthly_cents':790}]},
 'free_tools':{'monthly_cents_per_profile':1490,'annual_cents_per_profile':14900,'institution_blocks':[
  {'from':1,'to':9,'monthly_cents':1490},{'from':10,'to':49,'monthly_cents':1290},{'from':50,'to':None,'monthly_cents':1090}]},
 'arquipelago':{'monthly_cents_per_profile':1990,'annual_cents_per_profile':19900,'sponsor_blocks':[
  {'from':1,'to':9,'monthly_cents':1990},{'from':10,'to':49,'monthly_cents':1790},{'from':50,'to':None,'monthly_cents':1490}]},
 'institution_addon_annual_rule':{'term_months':12,'monthly_total_multiplier':10,'auto_renew':False},
 'institution_monthly_addon_cancellation':{'effective':'end_of_paid_period','extra_notice_days':0},
 'institution_billing':{'ordinary_cutoff_day':1,'statement_day':3,'ordinary_due_day':10,'initial_due_days':10,'initial_period':'calendar_prorata','terminal_period':'accepted_contract_end','expansion':'accepted_capacity_prorata','timezone':'America/Sao_Paulo'},
 'institution_workshops':{'calculation':'graduated','participant_content_license_required':True,
  'onsite_unit_tiers':[{'min_units':1,'monthly_cents':14900},{'min_units':5,'monthly_cents':12900},{'min_units':10,'monthly_cents':10900}],
  'online_formats':{
   'guided_group':{'max_participants':8,'unit_tiers':[{'min_units':1,'monthly_cents':34900},{'min_units':5,'monthly_cents':32900},{'min_units':10,'monthly_cents':31900}],'additional_block_cents':12900},
   'classroom':{'max_participants':40,'unit_tiers':[{'min_units':1,'monthly_cents':104900},{'min_units':5,'monthly_cents':99900},{'min_units':10,'monthly_cents':96900}],'additional_block_cents':45900}},
  'school_default_online_format':'classroom',
  'included_occurrences_per_month':8,'max_minutes_per_occurrence':60,'concurrent_rooms_per_unit':1,'educators_per_unit':4,'onsite_participants':40,
  'additional_occurrences_block':4,'onsite_additional_block_cents':4900,'recording_included_by_default':False},
 'official_workshops':{'online_seat_cents':8990,'online_min_paid':6,'online_capacity':8,'online_private_group_cents':69900,
  'onsite_seat_reference_cents':6990,'onsite_min_paid_reference':12,'onsite_capacity':20,'formation_deadline_hours':72,
  'onsite_reference_condition':'local cedido; equipe local; custos fixos extras cotados antes da venda','continuation_days':30,'consult_export_days':90},
 'official_workshop_cancellation':{'guarantee_days':7,'before_start':'allocated_price_full_refund','started_or_no_show':'no_automatic_refund_if_service_available','provider_failure':'full_allocated_refund_or_accepted_reschedule','processing_target_business_days':10},
 'cost_assumptions':{'payment_and_tax_reserve_percent':12,'family_without_game_monthly_cents':2400,'game_monthly_cents_per_profile':400,
  'educational_base_monthly_cents_per_seat':900,'library_monthly_cents_per_profile':300,'free_tools_monthly_cents_per_profile':400,
  'onsite_workshop_unit_monthly_cents':3400,'media_cents_per_participant_minute':2,'teacher_hourly_cents':6000,
  'institution_onboarding_once_cents':24000,'official_online_fixed_cents':20080,'official_onsite_fixed_reference_cents':30000,'official_variable_cents_per_child':500,'target_contribution_percent':40}
}

def brl(cents):
 return 'R$ '+f'{cents/100:,.2f}'.replace(',','X').replace('.',',').replace('X','.')

def graduated(n,blocks,field='monthly_cents'):
 return sum(max(0,min(n,b['to'] if b['to'] is not None else n)-b['from']+1)*b[field] for b in blocks)

def reserve_total(n):
 return graduated(max(PRECOS['educational_reserved']['min_seats'],n),PRECOS['educational_reserved']['marginal_blocks'],'monthly_cents_per_seat')

def mdtable(headers,rows):
 assert all(len(row)==len(headers) for row in rows),'Tabela com número de colunas inconsistente'
 cell=lambda value:str(value).replace('|',r'\|')
 return '| '+' | '.join(cell(x) for x in headers)+' |\n| '+' | '.join('---' for _ in headers)+' |\n'+''.join('| '+' | '.join(cell(x) for x in row)+' |\n' for row in rows)+'\n'

def family_rows():
 f=PRECOS['family_complete']
 rows=[['Completo direto',f"Até {f['profiles']} perfis",brl(f['monthly_cents'])+'/mês ou '+brl(f['annual_cents'])+'/12 meses','Criação livre e Arquipélago Vagalume incluídos; biblioteca e oficinas à parte.']]
 for t in PRECOS['partner_family_tiers']:
  band=str(t['min_paid_families'])+'–'+str(t['max_paid_families']) if t['max_paid_families'] else str(t['min_paid_families'])+'+'
  rows.append(['Parceria · '+band+' famílias pagantes',f"Até {f['profiles']} perfis por família",brl(t['monthly_cents'])+'/mês ou '+brl(t['six_month_cents'])+'/6 meses','Criação livre incluída; Arquipélago Vagalume e biblioteca à parte.'])
 return rows

def addon_rows():
 e=PRECOS['extra_profile'];l=PRECOS['library'];a=PRECOS['arquipelago'];f=PRECOS['free_tools'];o=PRECOS['official_workshops']
 return [
 ['Perfil extra familiar',brl(e['monthly_cents'])+'/mês; '+brl(e['six_month_cents'])+'/6 meses; '+brl(e['annual_cents'])+'/12 meses','Uma criança a mais no plano. Não aumenta licença de biblioteca.'],
 ['Biblioteca familiar completa',brl(l['family_monthly_cents'])+'/mês ou '+brl(l['family_annual_cents'])+'/12 meses',f"Por biblioteca; até {l['family_profiles']} perfis escolhidos; catálogo familiar completo e novas publicações durante a vigência."],
 ['Arquipélago Vagalume avulso',brl(a['monthly_cents_per_profile'])+'/perfil/mês ou '+brl(a['annual_cents_per_profile'])+'/12 meses','Já incluído no completo direto, sem recompra.'],
 ['Criação livre avulsa',brl(f['monthly_cents_per_profile'])+'/perfil/mês ou '+brl(f['annual_cents_per_profile'])+'/12 meses','Estúdio, Pinta, Pensa e Molda conforme percurso. Já incluída nos planos familiares.'],
 ['Oficina oficial online',brl(o['online_seat_cents'])+'/criança por encontro',f"Mínimo {o['online_min_paid']} confirmações pagas, máximo {o['online_capacity']}. Conteúdo e ferramentas locais incluídos no ingresso."],
 ['Oficina oficial online exclusiva',brl(o['online_private_group_cents'])+'/turma por encontro',f"Até {o['online_capacity']} vagas, sem somar ingressos individuais."],
 ['Oficina oficial presencial','Referência '+brl(o['onsite_seat_reference_cents'])+'/criança por encontro',f"Mínimo de referência {o['onsite_min_paid_reference']}, máximo {o['onsite_capacity']}, local cedido/equipe local. Custos adicionais entram na oferta final antes da venda."]]

def seat_rows():
 f=PRECOS['educational_flex'];r=PRECOS['educational_reserved'];blocks=r['marginal_blocks'];minimum=f['school_min_seats']
 assert minimum==f['partner_min_seats']
 rows=[['Flex mensal',f'{minimum} vagas',brl(f['monthly_cents_per_seat'])+'/vaga/mês; piso '+brl(minimum*f['monthly_cents_per_seat'])+', tanto para escola como parceira.']]
 for i,b in enumerate(blocks):
  band=f"{b['from']}–{b['to']}" if b['to'] is not None else f"a partir de {b['from']}"
  rows.append([f"Reserva · bloco {i+1}",f"Mínimo {r['min_seats']} vagas no contrato",f"Somente vagas {band}: "+brl(b['monthly_cents_per_seat'])+'/vaga/mês.'])
 return rows

def institution_addon_rows():
 rows=[]
 for name,blocks in [('Biblioteca completa, por biblioteca',PRECOS['library']['institution_blocks']),('Criação livre',PRECOS['free_tools']['institution_blocks']),('Arquipélago Vagalume',PRECOS['arquipelago']['sponsor_blocks'])]:
  rows.append([name,*[brl(b['monthly_cents'])+'/perfil/mês neste bloco' for b in blocks]])
 return rows

def office_rows():
 w=PRECOS['institution_workshops']
 rows=[[f"Presencial · até {w['onsite_participants']} alunos",*[brl(b['monthly_cents'])+'/unidade deste bloco' for b in w['onsite_unit_tiers']]]]
 for key,label in [('guided_group','Online · pequeno grupo'),('classroom','Online · turma escolar')]:
  cfg=w['online_formats'][key]
  rows.append([f"{label} · até {cfg['max_participants']} alunos",*[brl(b['monthly_cents'])+'/unidade deste bloco' for b in cfg['unit_tiers']]])
 return rows

def office_headers():
 tiers=PRECOS['institution_workshops']['online_formats']['classroom']['unit_tiers']
 return ['Organizador por unidade/mês']+[f"Unidades {b['min_units']}–{tiers[i+1]['min_units']-1}" if i+1<len(tiers) else f"Unidades {b['min_units']}+" for i,b in enumerate(tiers)]

def office_terms():
 w=PRECOS['institution_workshops']
 small=w['online_formats']['guided_group'];large=w['online_formats']['classroom']
 return f"Cada unidade: {w['educators_per_unit']} educadores, {w['concurrent_rooms_per_unit']} sala simultânea, {w['included_occurrences_per_month']} encontros/mês de até {w['max_minutes_per_occurrence']} minutos. Presencial: até {w['onsite_participants']} alunos. Online pequeno grupo: até {small['max_participants']}; online turma escolar: até {large['max_participants']}. A escola escolhe o formato escolar por padrão. O limite de educadores inclui monitores conectados. Sem obrigação de encontro semanal. Bloco de {w['additional_occurrences_block']} encontros adicionais: {brl(w['onsite_additional_block_cents'])} presencial, {brl(small['additional_block_cents'])} online pequeno grupo, {brl(large['additional_block_cents'])} online turma escolar. A contratação mensal é recorrente até cancelar, sem aviso extra: a renovação cessa e o período pago permanece. Encontros futuros sem período financiado ficam pendentes e são avisados se não forem confirmados. Gravação não está incluída por padrão. Mais simultaneidade exige capacidade contratada e disponível; não basta cadastrar uma unidade fictícia. Turma online tem professor em destaque, atividades individuais, pedido de palavra e áudio concedido por vez; não depende das câmeras de todos os alunos abertas."

def school_example_rows():
 n=PRECOS['institution_workshops']['online_formats']['classroom']['max_participants']
 f=PRECOS['educational_flex'];w=PRECOS['institution_workshops']
 base=max(n,f['school_min_seats'])*f['monthly_cents_per_seat']
 library=graduated(n,PRECOS['library']['institution_blocks'])
 onsite=w['onsite_unit_tiers'][0]['monthly_cents'];online=w['online_formats']['classroom']['unit_tiers'][0]['monthly_cents']
 return [
 [f'{n} alunos · base Flex',brl(base)+'/mês','Jornada e ferramentas nas aulas; sem oficina organizada ou biblioteca adicional.'],
 ['Base + organizador presencial',brl(base+onsite)+'/mês','Uma unidade; educadores da escola; sem biblioteca adicional.'],
 ['Base + presencial + uma biblioteca',brl(base+onsite+library)+'/mês',f'Uma biblioteca para os {n} perfis, com acervo completo contratado.'],
 ['Base + organizador online escolar',brl(base+online)+'/mês','Uma unidade de turma escolar; professor da escola; sem biblioteca adicional.'],
 ['Base + online escolar + uma biblioteca',brl(base+online+library)+'/mês','Todos os itens acima somados, sem jogo ou criação livre avulsos.']]

def cancellation_rows():
 c=PRECOS['official_workshop_cancellation']
 return [
 ['Garantia e direitos aplicáveis',f"A garantia proposta de {c['guarantee_days']} dias e os demais direitos aplicáveis prevalecem sobre as condições abaixo."],
 ['Cancelamento da família antes de começar o encontro','Fora da garantia, devolução integral do valor que aquele encontro recebeu no ingresso comprado, sem taxa nova ou voucher obrigatório.'],
 ['Encontro iniciado ou ausência da criança','Se o Sistema Zero disponibilizou o serviço, não há devolução automática daquele encontro fora da garantia. A ausência não conta como atividade concluída.'],
 ['Ingresso com vários encontros','Os valores por encontro são mostrados e fixados na compra. Devolver os encontros futuros cancelados; não recalcular encontros passados pelo preço avulso.'],
 ['Cancelamento, falha do Sistema Zero ou turma não formada','Devolução integral do encontro não entregue ou outra data somente por escolha expressa, sem cancelamento automático dos demais encontros válidos.'],
 ['Turma exclusiva','O comprador autorizado cancela financeiramente a turma/ocorrência. Cada responsável pode retirar seu próprio filho; isso não cancela outros convidados nem gera devolução individual do preço do grupo. O pagador não se torna guardião dos convidados. Em um conjunto de encontros, substituições de convidados são permitidas antes do início do conjunto, com nova aprovação; depois não há rodízio entre seus encontros.'],
 ['Pagamento e retorno','Acionar a restituição devida imediatamente; acompanhar até confirmação. Meta operacional de processamento: até '+str(c['processing_target_business_days'])+' dias úteis, com informação de prazo técnico e tratamento de atraso; pedido não é crédito bancário confirmado.']]

def billing_rows():
 b=PRECOS['institution_billing']
 return [
 ['Competências ordinárias',f"Corte no dia {b['ordinary_cutoff_day']}, demonstrativo até {b['statement_day']} e Pix no dia {b['ordinary_due_day']}, para o período corrente."],
 ['Primeiro contrato entre cortes',f"Cobrança inicial proporcional antes de liberar a capacidade, do início até o próximo mês ou fim aceito. Vencimento inicial proposto: {b['initial_due_days']} dias corridos da emissão. O contrato forma obrigação; não se registra pagamento bancário fictício."],
 ['Expansão além da capacidade contratada','Aditivo, preço proporcional aceito e obrigação antes de liberar as novas vagas. Sem cobrança retroativa surpresa nem capacidade ilimitada gratuita até o próximo corte.'],
 ['Fim de contrato e acerto anual','Cobrança limitada à data efetiva aceita; último acerto preserva o total anual contratado. Não há décima terceira mensalidade. Saída antecipada segue sua compensação limitada, sem cobrar todo o saldo anual.'],
 ['Módulos mensais e organizador de oficinas','Cancelamento impede a próxima renovação e mantém o período pago, sem aviso extra de trinta dias. Não herda o aviso do contrato educacional Flex.']]

def contribution_cents(revenue,cost):
 from decimal import Decimal,ROUND_HALF_UP
 pct=PRECOS['cost_assumptions']['payment_and_tax_reserve_percent']
 return int((Decimal(revenue)*Decimal(100-pct)/100).quantize(Decimal(1),rounding=ROUND_HALF_UP))-cost

def cancellation_stress_rows():
 c=PRECOS['cost_assumptions'];o=PRECOS['official_workshops']
 captured=o['online_min_paid']*o['online_seat_cents']
 refund=o['online_seat_cents'];net=captured-refund
 fees=captured-contribution_cents(captured,0)
 committed=c['official_online_fixed_cents']+o['online_min_paid']*c['official_variable_cents_per_child']
 result=net-fees-committed
 return [['Receita capturada no mínimo',brl(captured)],['Um cancelamento antes do início',brl(refund)+' devolvidos'],['Receita após devolução',brl(net)],['Reserva conservada sobre a captura original',brl(fees)],['Custos já comprometidos',brl(committed)],['Saldo no cenário',brl(result)+'; '+f'{100*result/net:.1f}%'.replace('.',',')+' da receita após devolução']]

def boundary_billing_rows():
 f=PRECOS['educational_flex'];base=f['school_min_seats']*f['monthly_cents_per_seat']
 # Mês ilustrativo de 31 dias; não é motor de cobrança da plataforma.
 half_up=lambda numerator,denominator:(2*numerator+denominator)//(2*denominator)
 initial=half_up(base*61,62);effective=half_up(base*30,31)
 return [['Valor mensal de referência',brl(base)],['Ativação dia 1 às 12h até próximo mês',brl(initial)+'; 30,5/31 do mês'],['Término aceito no dia 31 às 12h',brl(effective)+'; 30/31 do mês'],['Ajuste do intervalo futuro não utilizado',brl(initial-effective)],['Resultado','O contrato que começou após o corte tem cobrança inicial; não atravessa o mês gratuitamente.']]

def online_unit_cost(format_key='guided_group'):
 w=PRECOS['institution_workshops'];c=PRECOS['cost_assumptions']
 minutes=(w['online_formats'][format_key]['max_participants']+w['educators_per_unit'])*w['max_minutes_per_occurrence']*w['included_occurrences_per_month']
 return c['onsite_workshop_unit_monthly_cents']+minutes*c['media_cents_per_participant_minute']

def cost_rows():
 c=PRECOS['cost_assumptions']
 return [
 ['Reserva agregada de taxas/tributos',str(c['payment_and_tax_reserve_percent'])+'% da receita; hipótese agregada, sem alegação de alíquota fiscal real'],
 ['Família sem jogo',brl(c['family_without_game_monthly_cents'])+'/mês para a família de referência'],
 ['Base educacional',brl(c['educational_base_monthly_cents_per_seat'])+'/perfil/mês, sem os módulos adicionais'],
 ['Biblioteca',brl(c['library_monthly_cents_per_profile'])+'/perfil/mês incremental'],
 ['Criação livre',brl(c['free_tools_monthly_cents_per_profile'])+'/perfil/mês incremental'],
 ['Arquipélago Vagalume',brl(c['game_monthly_cents_per_profile'])+'/perfil/mês incremental'],
 ['Implantação',brl(c['institution_onboarding_once_cents'])+'/unidade uma vez'],
 ['Organizador presencial',brl(c['onsite_workshop_unit_monthly_cents'])+'/unidade/mês incremental'],
 ['Mídia online',brl(c['media_cents_per_participant_minute'])+'/participante/minuto; alunos e educadores conectados'],
 ['Professor SZ',brl(c['teacher_hourly_cents'])+'/hora de trabalho alocada'],
 ['Oficina oficial online',brl(c['official_online_fixed_cents'])+' fixos + '+brl(c['official_variable_cents_per_child'])+'/aluno'],
 ['Oficina oficial presencial local',brl(c['official_onsite_fixed_reference_cents'])+' fixos + '+brl(c['official_variable_cents_per_child'])+'/aluno, sem aluguel/viagem']]

def scenario_rows():
 c=PRECOS['cost_assumptions'];w=PRECOS['institution_workshops'];o=PRECOS['official_workshops'];f=PRECOS['family_complete'];l=PRECOS['library']
 small=w['online_formats']['guided_group'];large=w['online_formats']['classroom']
 extra_cost=lambda cfg:(cfg['max_participants']+w['educators_per_unit'])*w['max_minutes_per_occurrence']*w['additional_occurrences_block']*c['media_cents_per_participant_minute']
 data=[
 ('Completo mensal com perfis incluídos',f['monthly_cents'],c['family_without_game_monthly_cents']+f['profiles']*c['game_monthly_cents_per_profile']),
 ('Completo antecipado de 12 meses',f['annual_cents'],12*(c['family_without_game_monthly_cents']+f['profiles']*c['game_monthly_cents_per_profile'])),
 ('Menor faixa familiar pela parceria',PRECOS['partner_family_tiers'][-1]['monthly_cents'],c['family_without_game_monthly_cents']),
 ('Reserva de 250 vagas, antes da implantação',reserve_total(250),250*c['educational_base_monthly_cents_per_seat']),
 ('Biblioteca familiar mensal',l['family_monthly_cents'],l['family_profiles']*c['library_monthly_cents_per_profile']),
 ('Online pequeno grupo, primeira unidade cheia',small['unit_tiers'][0]['monthly_cents'],online_unit_cost()),
 ('Online pequeno grupo, unidade marginal do último bloco',small['unit_tiers'][-1]['monthly_cents'],online_unit_cost()),
 ('Bloco online pequeno grupo em utilização máxima',small['additional_block_cents'],extra_cost(small)),
 ('Online escolar, primeira unidade com 40 alunos e 4 educadores',large['unit_tiers'][0]['monthly_cents'],online_unit_cost('classroom')),
 ('Online escolar, unidade marginal do último bloco',large['unit_tiers'][-1]['monthly_cents'],online_unit_cost('classroom')),
 ('Bloco online escolar com todos conectados',large['additional_block_cents'],extra_cost(large)),
 ('Oficina oficial online no mínimo pago',o['online_seat_cents']*o['online_min_paid'],c['official_online_fixed_cents']+o['online_min_paid']*c['official_variable_cents_per_child']),
 ('Oficina oficial presencial no mínimo publicado',o['onsite_seat_reference_cents']*o['onsite_min_paid_reference'],c['official_onsite_fixed_reference_cents']+o['onsite_min_paid_reference']*c['official_variable_cents_per_child'])]
 return [[label,brl(revenue),brl(cost),brl(contribution_cents(revenue,cost)),f'{contribution_cents(revenue,cost)/revenue*100:.1f}%'.replace('.',',')] for label,revenue,cost in data]

def validate_price_model():
 c=PRECOS['cost_assumptions'];w=PRECOS['institution_workshops'];target=c['target_contribution_percent']
 for key,cfg in w['online_formats'].items():
  for rate in cfg['unit_tiers']:
   assert contribution_cents(rate['monthly_cents'],online_unit_cost(key))*100>=rate['monthly_cents']*target,('online marginal below target',key,rate)
  extra=(cfg['max_participants']+w['educators_per_unit'])*w['max_minutes_per_occurrence']*w['additional_occurrences_block']*c['media_cents_per_participant_minute']
  assert contribution_cents(cfg['additional_block_cents'],extra)*100>=cfg['additional_block_cents']*target,(key,'additional block below target')
 for cfg,costkey in [('library','library_monthly_cents_per_profile'),('free_tools','free_tools_monthly_cents_per_profile'),('arquipelago','game_monthly_cents_per_profile')]:
  config=PRECOS[cfg];blocks=config.get('institution_blocks',config.get('sponsor_blocks'))
  for b in blocks:
   r=b['monthly_cents']*PRECOS['institution_addon_annual_rule']['monthly_total_multiplier']
   assert contribution_cents(r,c[costkey]*12)*100>=r*target,(cfg,b)

def capitulo_tecnico():
 validate_price_model()
 family=mdtable(['Contratação','Cobertura','Preço proposto','Entrega'],family_rows())
 addons=mdtable(['Produto','Preço proposto','Condição'],addon_rows())
 seats=mdtable(['Modalidade','Mínimo','Preço proposto'],seat_rows())
 modules=mdtable(['Adicional institucional','Perfis 1–9','Somente perfis 10–49','Somente perfis 50+'],institution_addon_rows())
 totals=mdtable(['Reserva','Total mensal','Média/vaga'],[[n,brl(reserve_total(n)),brl(round(reserve_total(n)/n))] for n in [50,100,250]])
 return '''# 09 · Tabela única de preços e hipóteses

## 1. Natureza e fonte

Valores propostos com hipóteses explícitas, conforme autorização da direção. Não são preços publicados, custos observados ou prova de rentabilidade. Fonte única: `proposta-recomendada/precificacao.py`, objeto `PRECOS`, exportado como `tabela-precos-proposta.json`. Esta revisão substitui as tabelas anteriores conflitantes, sem alterar contrato já comprado.

Avatar e quarto são recursos nativos de todo perfil admitido, sem SKU ou cobrança separada. Os 12 exemplos de atividade são briefs de produção; os temas e as quantidades dos exemplos não limitam o catálogo nem a licença. Coleção é apenas curadoria editorial ou legado comprovado, não a oferta atual.

## 2. Planos familiares

'''+family+'''
Ambos incluem Jornada e criação livre. O diferencial do completo direto é o Arquipélago Vagalume. Biblioteca não entra automaticamente em nenhum dos dois. Mural/Clube, suporte e moderação seguem os contextos/vínculos; pagar o completo direto não transforma o atendimento de uma família vinculada em chat geral com o Sistema Zero.

Programa novo sem histórico usa a primeira faixa da tabela, com quantidade comprovada zero: não fabricar família pagante. Cada valor de parceria vale somente para sua faixa comprovada. O simulador começa na faixa de entrada e permite comparar as demais, sem afirmar que foram alcançadas.

## 3. Base institucional e adicionais

Base paga pela escola/parceira: todos os cursos publicados da Jornada kids, ferramentas dentro das aulas, Mural e Clube locais, avatar e quarto. Biblioteca, criação livre fora das aulas, jogo e oficinas não são incluídos. Sem módulo de biblioteca, o educador atribui cursos da Jornada; não recebe catálogo/guia profissional inteiro porque um aluno comprou licença doméstica.

'''+seats+'\n'+totals+'''
Reserva usa preços marginais: não recalcular todas as vagas pelo último bloco. No Flex da parceira, cobertura familiar válida pode retirar a criança da próxima contagem, preservado mínimo dez; na reserva, o compromisso não diminui. Aditivo de expansão acompanha o aniversário do contrato. Fechamento dia 1, demonstrativo dia 3 e Pix dia 10. Anual sem renovação automática; aviso de saída 60 dias e compensação limitada a uma mensalidade, sem cobrar todo saldo anual; deduzir pagamentos do mesmo fato.

'''+modules+'''
Mínimo um perfil por adicional; não herdar piso dez ou reserva cinquenta da base educacional. Biblioteca é por biblioteca contratada, com todo o catálogo institucional atual e novas publicações na vigência, não só seis atividades. Cada variante mantém adequação; início fixa revisão. Um módulo institucional contém direito de catálogo profissional e cobertura dos perfis contratados. Cada biblioteca contratada é identificada na oferta; duas bibliotecas contratadas geram duas linhas. Contratação familiar já inclui criação livre; completo já inclui jogo; não recomprar a mesma cobertura. Sobreposição com licença doméstica independente exige finalidade/continuidade e aceite explícitos.

Para biblioteca, criação livre e jogo institucionais: a política anual registrada em PRECOS calcula pagamento único a partir do total mensal graduado aceito, sem autorrenovação. A tabela comercial explicita o fator e o período. Não aplicar preço anual unitário pior que o total do bloco correspondente. Fim de um adicional não cancela a base nem os demais. Licença familiar de biblioteca cobre dois perfis; perfil extra familiar não a amplia.

### Composição de uma turma escolar

'''+mdtable(['Composição','Total proposto','Cobertura'],school_example_rows())+mdtable(['Política anual dos adicionais','Valor'],[['Prazo',str(PRECOS['institution_addon_annual_rule']['term_months'])+' meses'],['Pagamento único',str(PRECOS['institution_addon_annual_rule']['monthly_total_multiplier'])+' vezes o total mensal graduado'],['Autorrenovação','Não']])+'''
Exemplo mensal Flex; não inclui professor Sistema Zero e não reduz o mínimo próprio da reserva anual.

'''+mdtable(['Caso de cobrança institucional','Regra'],billing_rows())+mdtable(['Exemplo de primeiro e último período','Resultado'],boundary_billing_rows())+'''
A competência inicial e seus ajustes têm obrigação própria rastreável antes da concessão; condições de pagamento e eventual crédito contratual B2B são aceitos, sem fingir pagamento bancário.

## 4. Produtos avulsos familiares

'''+addons+'''
Cada licença tem beneficiário, período, renovação e direito próprio. Anuais são pagamentos únicos, sem renovação automática. Biblioteca familiar abrange todo o catálogo doméstico da biblioteca escolhida e adições publicadas durante a vigência; materiais exclusivos do profissional não são entregues à criança. Uso profissional restrito aparece antes da compra, sem bloqueio oculto depois. Nenhuma frequência ou quantidade futura de lançamentos é garantida.

## 5. Oficinas e licenças

'''+mdtable(office_headers(),office_rows())+'\n'+office_terms()+'''

Decisão confirmada: pacote organizador não inclui licença de aluno/conteúdo. Exige plano/vaga/biblioteca compatível de cada participante e direito institucional de selecionar a fonte; sem dupla cobrança de quem já está coberto. A oficina oficial vendida à família, ao contrário, inclui uso local da fonte/ferramentas no ingresso, sem plano base obrigatório. Instituição seleciona curso/atividade publicados; não cria novo curso.

Oficina oficial informa mínimo, lotação e decisão até 72h antes. Pagamento pode estar aguardando confirmação da turma. Sem mínimo, cancelar e oferecer devolução integral ou outra data por escolha, sem voucher imposto. Confirmada a turma, desistência posterior não retira entrega dos demais. Exclusiva bloqueia venda individual dos mesmos lugares. Prazo padrão: continuidade 30 dias após último encontro comprado, consulta/exportação 90 dias após ele, incluindo os 30; sem replay implícito.

'''+mdtable(['Cancelamento de oficina oficial','Regra proposta'],cancellation_rows())+'''
No pacote organizador institucional, cancelar o encontro antes de começar libera a reserva de quota uma vez; iniciado, consome conforme uso confirmado. Isso não estorna automaticamente uma assinatura mensal de organização já disponibilizada. A instituição usa sua própria política de serviço local; não pode apresentá-la como política de ingresso oficial Sistema Zero.

## 6. Apuração de volume e cotação

Uma família conta uma vez, em um único `pricing_program_id` na competência. Somente plano familiar base com financiamento confirmado e cobertura paga no corte conta; antecipado conta durante seu período, cancelamento de renovação não remove período já pago, carência sem pagamento não conta, bolsa/grant manual/adicional isolado não conta. Cancelamento efetivo/chargeback que retire cobertura antes do corte exclui. Crédito financeiro confirmado é financiamento válido, não cupom gratuito.

Corte: último instante civil da competência anterior em São Paulo; consolidação no dia 1 com prova temporal e watermark das fontes. Fato tardio não reprecifica compra aceita: correção vai ao próximo fechamento permitido, preservando snapshot e trilha. Troca do programa produz efeito só na próxima competência e nunca conta a família nos dois. Instabilidade de fonte não vira quantidade zero; usar somente fechamento comprovado ou impedir nova cotação por volume.

Preços aceitos valem pelo período comprado. Redução pode entrar na renovação; aumento exige aviso 30 dias e novo aceite. Sem aceite não debitar mais: informar fim/alternativa antes do encerramento. Não cobrar retroativamente diferença por saída de participante. Instituição não vê finanças individuais das famílias.

Catalog é dono de `price_schedule` versionada. Snapshot da cotação registra tabela/versão, unidade, programa/prova de volume, blocos, quantidade e total. Separar quantidade qualificadora e faturável: grupo de 30 determina a faixa, mas o comprador paga uma assinatura, não 30. Novas renovações guardam sua prova; não reconstruir preço passado com volume atual. Somar itens, descontos, crédito e dinheiro novo de forma reproduzível.

## 7. Créditos e patrocínio

Saldo monetário único desconta créditos reservados/aplicados e refunds reservados/confirmados. Compensação financia outro pedido sem duplicar saldo devolvível. Não usar cupom para esconder crédito; sem dinheiro novo não criar cobrança externa fictícia. Ao cancelar, devolver pelas fontes/pagadores originais.

Arquipélago Vagalume patrocinado tem contrato/componente mensal próprio, com seus blocos e mínimo um, sem piso educacional. Compra do completo detecta sobreposição: confirmar nova fonte, interromper renovação coincidente e ajustar período futuro ao pagador original, sem creditar à família dinheiro institucional ou cancelar irmão não coberto. Isso não reduz reserva educacional. O mesmo princípio de fonte/beneficiário/contexto evita duplicidade em ferramentas/bibliotecas.

## 8. Hipóteses de custo

'''+mdtable(['Cenário','Hipótese'],cost_rows())+mdtable(['Cenário','Receita','Custo alocado','Contribuição','Contribuição %'],scenario_rows())+'''
Meta de contribuição definida em PRECOS, antes de despesas gerais e aquisição. Valores derivados das hipóteses, não margem observada. O custo online inclui todos os alunos e educadores conectados; a unidade marginal e os blocos extras precisam cobrir a meta, sem depender de unidades anteriores mais caras. O cálculo anual também considera doze meses de custo.

Mínimo econômico oficial: `ceil(custo_fixo / (preço_vaga×(1−reserva_percentual−margem_alvo)−custo_variável_vaga))`; aplicar também mínimo pedagógico. Denominador não positivo ou mínimo acima da lotação impede oferta nesses termos. Custos locais de aluguel/viagem alteram preço e mínimo antes da venda.

### Sensibilidade a cancelamentos

'''+mdtable(['Cenário online confirmado no mínimo, com uma desistência antes do início','Valor'],cancellation_stress_rows())+'''
Este cenário conserva custos preparados e a reserva sobre a captura inicial até que devoluções de taxas/tributos sejam efetivamente conciliadas. Não afirma que toda taxa é irrecuperável. A contribuição fica abaixo da meta base; no limite, todas as desistências deixam custos sem receita. O Sistema Zero assume a variação de uma turma já confirmada, sem aumentar o preço dos restantes. Prever orçamento e acompanhamento dessas perdas antes da venda; a meta não é garantia de margem.

Substituir hipóteses por faturas/horas medidas; testar utilização máxima e custo dobrado. Meta não é margem observada. Orçamento de infraestrutura, conteúdo, suporte, gravação e privacidade não pode desaparecer da conta. Valores só são publicados após a revisão das hipóteses; a implementação suporta todas as regras agora, sem etapa comercial obrigatória de piloto.
'''

def aplicar_precos(targets,*,section,table,note,school_calc,card,grid,bullets,faq,family_calc,guide):
 validate_price_model()
 internal,family,institution,school=targets
 def put(target,id,label,title,subtitle,body):
  item=(id,label,section(id,title,subtitle,body,label))
  for i,(key,_,_) in enumerate(target):
   if key==id:target[i]=item;return
  target.append(item)
 warn=note('<strong>Preços propostos com hipóteses explícitas.</strong> Esta tabela não está publicada no catálogo. Quantidade, cobertura, prazo, renovação e total são confirmados antes do pagamento.')
 base='<p><strong>Base institucional:</strong> todos os cursos publicados da Jornada do Criador, ferramentas dentro das aulas, Mural e Clube locais, avatar e quarto. Biblioteca, criação livre fora das aulas, Arquipélago Vagalume e oficinas são adicionais. Mural/Clube são espaços de convivência e comunicação; não significam oficinas ao vivo incluídas.</p>'
 native='<p><strong>Avatar e quarto estão incluídos em todos os acessos.</strong> São recursos da plataforma, sem produto ou cobrança separados.</p>'
 lib='<p><strong>Catálogo de bibliotecas ampliável.</strong> O Sistema Zero pode criar e publicar novas bibliotecas, como faz com os cursos. Matemática, Português, Socioemocional e Questões bíblicas são exemplos de temas; Escolar e Autonomia e Convivência também são exemplos. Cada biblioteca tem nome, descrição e atividades próprios. A oferta identifica quais bibliotecas estão incluídas e sua vigência.</p><p>A biblioteca contratada inclui seu acervo completo atual e as novas atividades publicadas durante a vigência, sem limite de seis. Não há promessa de frequência de lançamentos. Início fixa revisão e variante; nova publicação não reescreve o trabalho. Biblioteca familiar abrange catálogo doméstico e até dois perfis por licença; biblioteca institucional é por perfil e inclui catálogo/guia profissional autorizado. Os valores da tabela são hipóteses de referência por biblioteca; preço e cobertura constam da oferta aceita.</p>'
 support='<p><strong>Ajuda e recados:</strong> dúvida de tarefa atribuída vai ao educador da origem; oficina oficial tem seu próprio educador. Jornada própria ou biblioteca familiar sem educador designado seguem a ajuda geral: instituição principal do perfil, ou Sistema Zero quando não há vínculo. A família escolhe se compartilha um trecho do trabalho; não abre automaticamente o projeto ou guia profissional. Instituições podem escalar à equipe sem comprar outra biblioteca para responder. Sem vínculo, o atendimento geral é do Sistema Zero.</p><p>Se a principal deixar de ser válida e houver outros vínculos, a família escolhe o destino antes do envio: o pedido fica privado até essa escolha. Conversa pedagógica com criança é visível ao responsável. Cobrança, cancelamento, privacidade e denúncias protegidas têm canais próprios, acessíveis mesmo antes de criar perfil infantil.</p><p>Moderação segue o dono do espaço. Instituição modera seus Mural/Clube; Sistema Zero cuida de seus espaços e da segurança global. Nenhuma instituição lê os dados da outra. Escolher principal para ajuda não muda os espaços autorizados de publicação.</p>'
 billing='<p>Fechamento dia 1, demonstrativo dia 3 e Pix dia 10 com nota CNPJ. Flex: mínimo dez e aviso 30 dias. Reserva 12 meses sem renovação automática; proposta seguinte 60 dias antes. Saída antecipada: aviso 60 dias e compensação limitada a uma mensalidade, sem cobrar todo saldo anual, deduzindo pagamento do mesmo fato. Família com plano não reduz reserva já comprometida.</p>'+table(['Situação de cobrança','Regra'],billing_rows())
 offices=table(office_headers(),office_rows())+'<p>'+office_terms()+'</p>'
 workshops='<p>Pacote organizador institucional é separado e pressupõe licenças compatíveis dos alunos e da fonte escolhida. Não inclui professor Sistema Zero. Educadores autorizados selecionam cursos/atividades publicados; autoria do conteúdo permanece no Sistema Zero. Presencial sem vídeo, tablet como aparelho principal e layout adaptativo; online substitui aula gravada pela transmissão, preservando partes e atividades.</p>'+'<p>'+office_terms()+'</p>'+'<p>O professor seleciona quais aulas ou partes serão conduzidas em cada encontro. O resumo da oficina mostra conteúdo, modalidade, formato, lotação e participantes cobertos antes da contratação. Quando a venda é por encontro, o ingresso inclui aquele conteúdo local e não abre automaticamente o curso inteiro.</p><p>Oficinas oficiais SZ são vendidas separadamente às famílias e incluem uso local da fonte/ferramentas no ingresso. Seus limites são próprios: não herdam a lotação das turmas escolares. Não exigem outro plano base.</p>'
 conditions='<p>Oficinas oficiais informam mínimo, lotação e confirmação até 72 horas antes. Pagamento pode aguardar confirmação da turma. Sem mínimo: devolução integral ou outra data por escolha, nunca voucher imposto. Depois de confirmada, desistência de outro participante não retira a entrega. Turma exclusiva não vende os mesmos lugares avulsamente. Após o último encontro comprado: até 30 dias para editar, testar, jogar e salvar trabalhos iniciados; consulta/exportação até 90 dias, incluindo os 30. Não inclui nova mediação ou validação profissional após a saída. Pendências pedagógicas permanecem identificadas; salvar o arquivo não significa atividade concluída. Replay não está incluído por padrão.</p>'+table(['Cancelamento da oficina oficial','Regra proposta'],cancellation_rows())
 familytable=table(['Plano/faixa','Cobertura','Preço proposto','Entrega'],family_rows())
 addons=table(['Adicional','Preço proposto','Cobertura e condições'],addon_rows())
 seats=table(['Contrato','Mínimo','Preço proposto'],seat_rows())+table(['Reserva contratada','Total mensal','Média por vaga'],[[str(n),brl(reserve_total(n)),brl(round(reserve_total(n)/n))] for n in [50,100,250]])
 mods=table(['Adicional institucional','Perfis 1–9','Somente perfis 10–49','Somente perfis 50+'],institution_addon_rows())+f"<p>Preços por bloco; cada adicional tem mínimo um e não herda piso educacional. Mensais podem ter a renovação cancelada para o fim do período pago, sem aviso prévio extra; o aviso do Flex não se aplica por inferência. Para {PRECOS['institution_addon_annual_rule']['term_months']} meses à vista, {PRECOS['institution_addon_annual_rule']['monthly_total_multiplier']} vezes o total mensal graduado, sem autorrenovação. Biblioteca é por biblioteca; não vender todas por uma. Não recomprar cobertura equivalente já incluída no mesmo contexto.</p>"
 rules='<p>Faixa familiar conta uma família paga uma vez no programa escolhido, não cada irmão. Programa novo começa na primeira faixa; outras faixas exigem quantidade comprovada. O preço aceito permanece pelo período comprado. Aumento exige aviso 30 dias e aceite; sem aceite não debitar mais. Instituição não recebe financeiro individual das famílias.</p>'
 for target in targets:
  body=warn+familytable+addons
  if target is not family:body+=base+seats+mods+offices+billing
  if target is internal or target is school:body+='<h3>Exemplo de turma escolar</h3>'+table(['Composição','Total proposto','Cobertura'],school_example_rows())+'<p>Exemplo mensal Flex, não orçamento já contratado. Biblioteca opcional e uma sala por unidade; o calendário respeita os encontros e minutos adquiridos. A reserva anual mantém seus próprios mínimos e compromisso.</p>'
  put(target,'tabela-precos','Tabela de preços','Preço, quantidade e cobertura juntos.','Revisão integrada · hipóteses numéricas para decisão.',body+native+lib+rules+conditions)
 common=bullets(['Todos os cursos publicados da Jornada.','Criação livre nas ferramentas conforme o percurso.','Mural e Clube conforme os vínculos e controles familiares.','Área e cursos para responsáveis.','Avatar e quarto incluídos.'])
 cards=grid([card('Comunidade completa','<span class="tag">Arquipélago Vagalume incluído</span><div class="price">'+brl(PRECOS['family_complete']['monthly_cents'])+'<span>/mês</span></div>'+common+f"<p>Até {PRECOS['family_complete']['profiles']} perfis. Ou "+brl(PRECOS['family_complete']['annual_cents'])+'/12 meses em pagamento único. Biblioteca e oficinas à parte.</p>','create','price-card featured'),card('Comunidade pela parceria','<div class="price">'+brl(PRECOS['partner_family_tiers'][0]['monthly_cents'])+'<span>/mês · faixa de entrada</span></div>'+common+f"<p>Até {PRECOS['family_complete']['profiles']} perfis. Arquipélago Vagalume, bibliotecas e oficinas à parte. O valor cai conforme a faixa comprovada; veja todas abaixo.</p>",'family','price-card')])
 calc=family_calc().replace('Essencial Parceiro, com vínculo','Comunidade pela parceria')
 field='<div class="field"><label for="family-tier">Faixa da parceria, apenas simulação</label><select id="family-tier" data-family-calc><option value="1" selected>Entrada/1–9 famílias</option><option value="10">10–29 famílias pagantes</option><option value="30">30–99 famílias pagantes</option><option value="100">100+famílias pagantes</option></select></div>'
 calc=calc.replace('</div><div id="family-result"',field+'</div><div id="family-result"')
 put(family,'planos','Planos e valores','O diferencial do completo é o Arquipélago Vagalume.','Os valores de parceria dependem da faixa; programa novo começa na primeira.',cards+familytable+calc+native+'<p>Bibliotecas opcionais por acervo completo, sem limite de seis. O acompanhamento institucional segue os vínculos autorizados, independentemente de quem paga.</p>')
 rights=table(['Entrega','Base paga pela instituição','Família pela parceria','Completo direto'],[['Jornada','Todos cursos publicados','Incluída','Incluída'],['Ferramentas','Dentro das aulas','Criação livre incluída','Criação livre incluída'],['Mural/Clube','Locais da instituição','Conforme vínculos','Conforme vínculos'],['Avatar/quarto','Incluídos','Incluídos','Incluídos'],['Arquipélago Vagalume','Adicional','Adicional','Incluído nos perfis cobertos'],['Biblioteca completa','Adicional por perfil/biblioteca','Adicional familiar ou cobertura institucional contratada','Adicional familiar ou cobertura institucional contratada'],['Oficinas','Pacote organizador separado','Ingresso oficial separado','Ingresso oficial separado']])
 put(internal,'ofertas','Acessos e preços','Base e adicionais têm fronteiras claras.','Bibliotecas não são incluídas automaticamente na base institucional.',rights+familytable+base+seats+mods+native)
 put(internal,'instituicoes-operacao','Instituições parceiras','A instituição seleciona e acompanha.','Plano familiar, vaga educacional e plano de atividades são coisas diferentes.',base+familytable+'<p>No programa familiar pela parceria, a instituição acompanha os perfis vinculados, sem receber comissão. Pelo modelo de vagas, ela financia a base educacional; adicionais são linhas próprias. Bolsa tem orçamento independente de vendas.</p>'+lib+support+'<p>Construção e partidas podem integrar a mediação profissional. Não há diagnóstico, prontuário ou score clínico na plataforma.</p>')
 put(institution,'contratar','Modelos de contratação','Família ou instituição financia o acesso.','Escolha de pagamento não muda as regras de proteção e atendimento.',familytable+base+seats+mods+lib+support)
 put(internal,'faturamento','Faturamento institucional','Um fechamento reproduzível por contrato.','Os descontos são progressivos, sem salto que reduza o total ao adicionar uma vaga.',seats+billing+'<p>No Flex da parceira, plano familiar válido retira a criança da próxima contagem, mantido piso dez. Na reserva o compromisso continua. Patrocínio do jogo e bibliotecas são linhas próprias, sem herdar piso da base.</p>')
 put(school,'investimento','Investimento','Preço da base e de cada adicional visíveis.','A reserva usa blocos; o preço médio diminui com a quantidade.',warn+base+seats+school_calc()+mods+billing)
 put(school,'modalidades','Parceria e grade','Acesso familiar pela escola ou base educacional paga pela escola.','Sem encontro de contraturno obrigatório.',familytable+base+seats+'<p>Na grade, a escola organiza professor e calendário. A família não precisa assinar outro plano para cumprir o que já está coberto. Se a instituição quiser biblioteca, criação livre, jogo ou oficinas, adiciona os módulos ao contrato.</p>')
 put(internal,'escolas-operacao','Programa escolar','Jornada como base, acervo como adicional.','A escola seleciona o que realmente contratou.',base+lib+workshops+support)
 put(school,'programa','O programa','Jornada do Criador na base escolar.','Conteúdo do Sistema Zero, mediação e organização da escola.',base+lib+native)
 put(school,'curriculo','Percurso e currículo','Planejar o período com conteúdo publicado.','O programa não declara substituir sozinho todo o currículo de Computação.','<p>O professor seleciona cursos da Jornada e adequa ritmo, apoios e calendário ao segmento. Um planejamento anual pode organizar 32 encontros, mas a seleção precisa caber no conteúdo publicado e contratado. Sem biblioteca, não incluir atividades avulsas do acervo como obrigação; com o adicional, combinar cursos e atividades adequadas. A escola informa critérios de avaliação, retomada e acessibilidade.</p>')
 for target,id in [(family,'bibliotecas'),(institution,'biblioteca'),(school,'biblioteca'),(internal,'pacotes-bibliotecas')]:
  put(target,id,'Bibliotecas opcionais','O acervo completo durante a vigência.','Bibliotecas criadas e publicadas pelo Sistema Zero, com temas definidos no catálogo.',lib+'<p>Projetos podem construir, completar ou adaptar um jogo e depois testá-lo e jogá-lo. O Sistema Zero publica; a instituição seleciona. Os exemplos deste documento são concepções para produção, não um limite de seis itens.</p>')
 put(family,'conexoes','Casa e instituições','Um perfil conserva a trajetória da criança.','Cada contexto tem atividades, responsáveis e informações próprios.',base+'<p>A licença familiar e o acesso financiado pela instituição são fontes distintas. Vínculo não entrega biblioteca automaticamente. A família escolhe o que compartilhar; profissional não recebe todo o uso doméstico.</p>'+support)
 for target in targets:
  put(target,'oficinas-separadas','Oficinas separadas','A instituição seleciona; o educador conduz.','Conteúdo existente, sem curso novo para cada oficina.',workshops+conditions)
  put(target,'adicionais','Adicionais opcionais','Cada módulo tem cobertura própria.','Um adicional não libera os demais.',native+lib+addons)
  put(target,'atendimento-canais','Ajuda e moderação','A pergunta chega ao responsável pelo contexto.','As regras de atendimento não dependem de pagar o completo direto ou de comprar um avulso.',support+'<p>Contratação institucional inclui suporte à equipe autorizada e formação; não inclui atendimento individual ilimitado do Sistema Zero às famílias vinculadas. Durante a aula, ajuda vai ao educador da aula. Ponto focal e substituto precisam estar definidos.</p>')
 for target in [internal,family]:
  put(target,'ciclo-financeiro' if target is internal else 'continuidade','Trocas e continuidade','Preço, período e direitos sem surpresa.','O completo acrescenta jogo; biblioteca é um adicional independente.',table(['Situação','Regra'],[['Upgrade para completo','Pode ser imediato com diferença proporcional e mesmo aniversário, ou no próximo ciclo. Detectar jogo avulso sobreposto e tratar crédito/reembolso ao pagador original.'],['Downgrade para parceria','Próximo ciclo, com elegibilidade; jogo continua somente se houver outra licença válida.'],['Mensal','Cancelar interrompe renovação; mantém período pago.'],['Antecipado','Pagamento único sem renovação automática; saldo futuro proporcional ao valor pago e fontes de financiamento.'],['Primeiros sete dias','Garantia integral, sem reduzir outros direitos aplicáveis.'],['Fim do último vínculo','Condição de parceria não renova sem elegibilidade; não subir automaticamente para o valor direto.'],['Saída institucional','Profissional perde acompanhamento; criança pode editar, testar, jogar e salvar trabalhos iniciados por 30 dias e consultar/exportar por 90 dias, incluindo os 30. Validações pendentes exigem regra e pessoa autorizadas; não há nova mediação incluída. Outras licenças válidas continuam.']]))
 put(school,'duvidas','Dúvidas da escola','As condições acompanham a proposta.','Respostas de contratação e operação.',faq([('Podemos começar com menos de 50 alunos?','Sim. A tabela mostra o mínimo e o piso do Flex, a reserva mínima anual e o preço de cada adicional. O valor confirmado aparece antes da contratação.'),('A biblioteca está na base?','Não. A base contém toda a Jornada, ferramentas nas aulas, Mural/Clube locais, avatar e quarto. Biblioteca é um módulo do acervo completo; sem ele o professor atribui cursos da Jornada.'),('A família precisa de outro plano para a aula?','Não, se a licença já contratada cobre a atividade. Pacote organizador de oficina não substitui licença do aluno; ingresso oficial Sistema Zero inclui uso local.'),('Como encerrar o anual?','Não renova automaticamente. Saída antecipada tem aviso 60 dias e compensação limitada a uma mensalidade, conforme termo, sem cobrar todo saldo anual.'),('Quem responde às dúvidas?','Educador da atividade e equipe institucional. Colaboradores autorizados podem escalar ao Sistema Zero. Financeiro, privacidade e denúncias protegidas têm canais próprios.'),('A escola cria cursos?','Não. Seleciona cursos/atividades publicados pelo Sistema Zero e organiza a condução.'),('E o tablet?','Presencial é pensado primeiro para tablet, com composição adaptativa e qualificação por ferramenta. Uma coluna é opção de layout, não regra fixa.')]))
 if guide is not None:
  put(guide,'implantacao','Construção e publicação','Acervo completo, com publicação responsável.','Ensaio editorial não é oferta comercial reduzida.','<p>Produzir e qualificar os exemplos, variantes, guias, autoria, teste, partida e salvamento. Publicar cada atividade somente quando pronta. Licença dá acesso a todo o catálogo contratado e às adições publicadas na vigência, sem quantidade futura prometida. Nenhuma licença atual é pacote fechado de seis atividades.</p>'+lib)

def script_precos(script):
 family="""function familyCalc(){if(!$('#family-result'))return;const plan=$('#family-plan').value;const period=$('#family-period').value;const children=number('family-children',SZ_PRICES.family_complete.profiles,1,50);const tier=SZ_PRICES.partner_family_tiers.find(t=>t.min_paid_families===Number($('#family-tier')?.value||1));const months=period==='long'?(plan==='partner'?6:12):1;const cents=plan==='partner'?(months===6?tier.six_month_cents:tier.monthly_cents):(months===12?SZ_PRICES.family_complete.annual_cents:SZ_PRICES.family_complete.monthly_cents);const ep=SZ_PRICES.extra_profile;const extras=Math.max(0,children-SZ_PRICES.family_complete.profiles)*(months===12?ep.annual_cents:months===6?ep.six_month_cents:ep.monthly_cents);$('#family-result').innerHTML=`<strong>${brl((cents+extras)/100)}${months===1?' por mês':` por ${months} meses`}</strong>${children} perfis · ${plan==='partner'?'Parceria: jogo e biblioteca à parte':'Completo: Arquipélago Vagalume incluído; biblioteca à parte'}<small>Plano ${brl(cents/100)}; extras ${brl(extras/100)}. ${months===1?'Mensal até cancelar.':'Pagamento único, sem renovação automática.'} Faixa é apenas simulação de quantidade, não elegibilidade já obtida.</small>`}
"""
 school="""function schoolCalc(){if(!$('#school-result'))return;const n=number('school-students',SZ_PRICES.educational_reserved.min_seats,1,20000);const billed=Math.max(SZ_PRICES.educational_flex.school_min_seats,n);const flex=billed*SZ_PRICES.educational_flex.monthly_cents_per_seat/100;const r=Math.max(SZ_PRICES.educational_reserved.min_seats,n);const reserved=SZ_PRICES.educational_reserved.marginal_blocks.reduce((s,b)=>s+Math.max(0,Math.min(r,b.to??r)-b.from+1)*b.monthly_cents_per_seat,0)/100;const annual=$('#school-model').value==='annual';$('#school-result').innerHTML=`<strong>${brl(annual?reserved:flex)} por mês · base</strong>${annual?`${r} vagas · 12 meses · média ${brl(reserved/r)}/vaga`:`${billed} vagas faturáveis · mínimo ${SZ_PRICES.educational_flex.school_min_seats}`}<small>Jornada, ferramentas nas aulas, Mural/Clube locais, avatar/quarto. Não inclui biblioteca, criação livre, jogo ou oficinas. Comparação: Flex ${brl(flex)}; reserva ${brl(reserved)}. Adicionais são linhas próprias da tabela.</small>`}
"""
 script,n=re.subn(r'function familyCalc\(\).*?\n',lambda _:family,script,count=1);assert n==1
 script,n=re.subn(r'function schoolCalc\(\).*?\n',lambda _:school,script,count=1);assert n==1
 return 'const SZ_PRICES='+json.dumps(PRECOS,ensure_ascii=False,separators=(',',':'))+';\n'+script

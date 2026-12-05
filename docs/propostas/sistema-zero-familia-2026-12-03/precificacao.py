"""Parâmetros comerciais da proposta Sistema Zero Família (03/12/2026).

Fonte de autoria do Catalog: `packages/catalog/scripts/export-family-pricing.py write` lê só o
literal PRECOS e gera `family-pricing.source.json` com o SHA-256 deste arquivo. Python não roda no
Catalog. Tudo aqui continua hipótese para revisão contratual antes da venda.

Pacote familiar (seções "Assinatura" e "Regras comerciais" da proposta): R$ 297/mês ou R$ 3.190 por
12 meses, dois adultos e duas crianças, todo o catálogo digital publicado durante a vigência
(cursos, bibliotecas, Jornada, ferramentas, Arquipélago, comunidade, Clube e Mural). Criança extra:
R$ 49,90/mês ou R$ 539 por 12 meses, até três, com a periodicidade e o término da base.

Bibliotecas avulsas são para quem não assina; o preço de cada biblioteca é definido depois de custo
e conteúdo (os valores abaixo são o ponto de partida da autoria, não regra fixa). Os blocos
institucionais e de oficinas foram preservados da versão anterior para a etapa Escola e para as
oficinas: não fazem parte do pacote familiar e não são vendidos à família.
"""

PRECOS = {
 'version':'proposta-2026-12-03-v8','status':'hipoteses_explicitas_para_revisao; nao_publicado','currency':'BRL',
 'native_profile_resources':['avatar','personal_room'],
 'family_package':{'monthly_cents':29700,'annual_cents':319000,'adults':2,'profiles':2,
  'digital_catalog':'all_published_during_term','libraries_included':True,'free_tools_included':True,
  'arquipelago_included':True,'workshops_included':False,
  'annual_renewal':'new_acceptance','annual_notice_days':[30,7]},
 'extra_profile':{'monthly_cents':4990,'annual_cents':53900,'max_per_family':3,'term':'co_termed_prorata_by_days'},
 'standalone_course_credit':{'eligible':'one_standalone_course','cap':'first_base_before_extras','single_use':True},
 'pause_reminder_days':[30,60],
 'grace':{'days':7,'retry_days':[0,3,7]},
 'referral_bonus':{'monthly_cents':9000,'annual_cents':26000,'scaling':'eligible_paid_over_list_price_capped'},
 'withdrawal_days':7,
 'library':{'family_monthly_cents':1990,'family_annual_cents':19900,'family_profiles':2,'price_per_library':True,'catalog':'admin_managed_open_catalog','example_topics':['Matemática','Português','Socioemocional','Questões bíblicas'],'scope':'all_current_and_new_published_during_term','institution_blocks':[
  {'from':1,'to':9,'monthly_cents':990},{'from':10,'to':49,'monthly_cents':890},{'from':50,'to':None,'monthly_cents':790}]},
 'educational_base':{'journey':'all_published_kids','tools':'within_lesson','community':'institution_local','libraries_included':False,'free_tools_included':False,'game_included':False,'workshops_included':False},
 'partner_family_tiers':[
  {'min_paid_families':1,'max_paid_families':9,'monthly_cents':8990,'six_month_cents':49900},
  {'min_paid_families':10,'max_paid_families':29,'monthly_cents':7990,'six_month_cents':44900},
  {'min_paid_families':30,'max_paid_families':99,'monthly_cents':6990,'six_month_cents':39900},
  {'min_paid_families':100,'max_paid_families':None,'monthly_cents':5990,'six_month_cents':34900}],
 'new_partner_program_policy':'first_band_without_fabricating_paid_families',
 'educational_flex':{'monthly_cents_per_seat':4990,'school_min_seats':10,'partner_min_seats':10,'notice_days':30},
 'educational_reserved':{'term_months':12,'min_seats':50,'calculation':'graduated','marginal_blocks':[
  {'from':1,'to':50,'monthly_cents_per_seat':3990},{'from':51,'to':100,'monthly_cents_per_seat':3490},{'from':101,'to':None,'monthly_cents_per_seat':2990}]},
 'free_tools':{'institution_blocks':[
  {'from':1,'to':9,'monthly_cents':1490},{'from':10,'to':49,'monthly_cents':1290},{'from':50,'to':None,'monthly_cents':1090}]},
 'arquipelago':{'sponsor_blocks':[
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
}

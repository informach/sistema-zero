"""Conferência de oferta, preços e contratos documentais; não testa aplicativos."""
from pathlib import Path
import ast,copy,importlib.util,json,math,re,subprocess
from artifact_reader import Reader

ROOT=Path(__file__).resolve().parents[3]
COMM=ROOT/'output/proposta-familias-escolas-2026-11-29'
TECH=ROOT/'docs/familias-e-escolas/proposta-tecnica'
QA=ROOT/'.tmp/proposta-tecnica-qa'; QA.mkdir(parents=True,exist_ok=True)
spec=importlib.util.spec_from_file_location('pricing',ROOT/'docs/familias-e-escolas/proposta-recomendada/precificacao.py')
pricing=importlib.util.module_from_spec(spec); spec.loader.exec_module(pricing)

def rendered_checks():
    records=[]
    for path in sorted(COMM.glob('*.html')):
        reader=Reader(); source=path.read_text(encoding='utf-8'); reader.feed(source)
        text=' '.join(reader.words)
        for closed_catalog in ('São duas bibliotecas opcionais', 'Há uma Biblioteca Escolar e uma Biblioteca de Autonomia e Convivência'):
            assert closed_catalog not in text,(path.name,'catalog must be extensible',closed_catalog)
        assert 'catálogo de bibliotecas' in text.lower(),(path.name,'open library catalog missing')
        if path.stem != 'index':
            assert all(topic in text for topic in ('Matemática','Português','Socioemocional','Questões bíblicas')),(path.name,'topics must be examples')
        for pattern in [r'seis atividades por (?:biblioteca|coleção)',r'coleção.{0,40}R\$\s*97',r'encontro sugerido de 75',r'no máximo uma instituição ativa',r'cada coleção avulsa de seis',r'mais restritiva em toda a experiência']:
            assert not re.search(pattern,text,re.I),(path.name,pattern)
        if path.stem[:2] in ('01','02','03','04'):
            config=json.loads(re.search(r'const SZ_PRICES=(.*?);\n',source,re.S)[1])
            assert config==pricing.PRECOS,path.name
            prices=reader.section('tabela-precos')
            assert 'hipóteses' in prices.lower() and 'vigência' in prices
            assert all(pricing.brl(t['monthly_cents']) in prices for t in config['partner_family_tiers'])
            assert 'sem limite de seis' in prices
            helptext=reader.section('atendimento-canais')
            assert all(s in helptext for s in ('responsável','principal','Sem vínculo','modera','privacidade','antes de criar perfil','privado','sem educador')),(path.name,helptext)
            offices=reader.section('oficinas-separadas')
            assert all(s in offices for s in ('40','8','pedido de palavra','aulas ou partes','curso inteiro')),(path.name,offices)
        if path.stem=='02-para-familias':
            plans=reader.section('planos')
            assert pricing.brl(config['partner_family_tiers'][0]['monthly_cents']) in plans and 'faixa de entrada' in plans
            assert 'Arquipélago Vagalume incluído' in plans
        if path.stem=='01-manual-interno':
            family_operations=reader.section('familia-operacao')
            assert 'manter o pedido privado até essa definição' in family_operations
            assert 'Até resolver, usar coordenação' not in family_operations
        if path.stem in ('03-para-instituicoes','04-para-escolas'):
            base=reader.section('contratar' if path.stem.startswith('03') else 'investimento')
            assert 'Base institucional' in base and 'são adicionais' in base and 'dentro das aulas' in base
        if path.stem in ('01-manual-interno','04-para-escolas'):
            assert all(pricing.brl(c) in reader.section('tabela-precos') for c in (199600,214500,251000,304500,341000))
        records.append({'file':path.name,'semanticConsistency':True})
    return records

def pricing_checks():
    pricing.validate_price_model()
    for n,value in {50:199500,51:202990,100:374000,101:376990,250:822500}.items(): assert pricing.reserve_total(n)==value
    for blocks in [pricing.PRECOS['library']['institution_blocks'],pricing.PRECOS['free_tools']['institution_blocks'],pricing.PRECOS['arquipelago']['sponsor_blocks']]:
        for n in range(1,2000): assert pricing.graduated(n+1,blocks)>pricing.graduated(n,blocks)
    for n in range(50,2000): assert pricing.reserve_total(n+1)>pricing.reserve_total(n)
    w=pricing.PRECOS['institution_workshops']
    for cfg in w['online_formats'].values():
        blocks=[{'from':b['min_units'],'to':cfg['unit_tiers'][i+1]['min_units']-1 if i+1<len(cfg['unit_tiers']) else None,'monthly_cents':b['monthly_cents']} for i,b in enumerate(cfg['unit_tiers'])]
        for n in range(1,2000): assert pricing.graduated(n+1,blocks)>pricing.graduated(n,blocks)
    assert pricing.online_unit_cost('classroom')==45640
    assert w['onsite_participants']==40 and w['online_formats']['classroom']['max_participants']==40
    assert w['online_formats']['guided_group']['max_participants']==8
    boundary=str(pricing.boundary_billing_rows())
    for cents in (49095,48290,805):assert pricing.brl(cents) in boundary
    stress=str(pricing.cancellation_stress_rows())
    assert pricing.brl(15397) in stress
    assert pricing.PRECOS['institution_monthly_addon_cancellation']['extra_notice_days']==0
    assert pricing.PRECOS['official_workshop_cancellation']['before_start']=='allocated_price_full_refund'
    c=pricing.PRECOS['cost_assumptions'];o=pricing.PRECOS['official_workshops']
    econ=lambda fixed,seat:math.ceil(fixed/(seat*(1-c['payment_and_tax_reserve_percent']/100-c['target_contribution_percent']/100)-c['official_variable_cents_per_child']))
    assert econ(c['official_online_fixed_cents'],o['online_seat_cents'])==6
    assert econ(c['official_onsite_fixed_reference_cents'],o['onsite_seat_reference_cents'])==11

def parameter_mutation_check():
    """Muda preços e pisos na memória, sem modificar fonte ou arquivos entregues."""
    saved=copy.deepcopy(pricing.PRECOS)
    try:
        cfg=pricing.PRECOS
        cfg['family_complete'].update(monthly_cents=12345,annual_cents=123450)
        cfg['library'].update(family_monthly_cents=2660,family_annual_cents=26600)
        cfg['extra_profile']['monthly_cents']=4990
        cfg['educational_flex'].update(monthly_cents_per_seat=6390,school_min_seats=12,partner_min_seats=12)
        cfg['educational_reserved']['min_seats']=60
        cfg['institution_workshops']['online_formats']['classroom']['unit_tiers'][0]['monthly_cents']=117700
        namespace={'PRECOS':cfg,'brl':pricing.brl,'reserve_total':pricing.reserve_total}
        generator=ROOT/'docs/familias-e-escolas/proposta-recomendada/gerar.py'
        tree=ast.parse(generator.read_text(encoding='utf-8'))
        functions=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in ('family_calc','school_calc')]
        assert len(functions)==2
        exec(compile(ast.Module(body=functions,type_ignores=[]),str(generator),'exec'),namespace)
        targets=[[] for _ in range(4)];guide=[]
        table=lambda headers,rows:'<table>'+repr(headers)+repr(rows)+'</table>'
        helpers=dict(section=lambda i,t,s,b,l:b,table=table,note=lambda s:s,school_calc=namespace['school_calc'],family_calc=namespace['family_calc'],card=lambda t,b,*a:b,grid=lambda rows,*a:''.join(rows),bullets=lambda rows:''.join(rows),faq=lambda rows:repr(rows),guide=guide)
        pricing.aplicar_precos(targets,**helpers)
        html=' '.join(body for target in targets for _,_,body in target)
        chapter=pricing.capitulo_tecnico()
        for cents in (12345,123450,2660,26600,4990,6390,117700):
            assert pricing.brl(cents) in html,('mutation not rendered',cents)
            assert pricing.brl(cents) in chapter,('mutation not in chapter',cents)
        assert 'reserva mínima de 60' in html
        script=pricing.script_precos('function familyCalc(){}\nfunction schoolCalc(){}\n')
        js='''const fields={'#family-result':{},'#school-result':{},'#family-plan':{value:'community'},'#family-period':{value:'monthly'},'#family-children':{value:'2'},'#family-tier':{value:'1'},'#school-students':{value:'1'},'#school-model':{value:'flex'}};
        function $(id){return fields[id]};function number(id,f,min,max){return Math.max(min,Math.min(max,Number(fields['#'+id].value)||f))};function brl(n){return n.toFixed(2)};
        '''+script+'''familyCalc();schoolCalc();const flex=fields['#school-result'].innerHTML;fields['#school-model'].value='annual';schoolCalc();process.stdout.write(JSON.stringify({family:fields['#family-result'].innerHTML,flex,annual:fields['#school-result'].innerHTML}));'''
        result=subprocess.run(['node'],input=js,cwd=ROOT,encoding='utf-8',capture_output=True,check=True)
        values=json.loads(result.stdout)
        assert '123.45' in values['family'] and '766.80' in values['flex']
        assert f'{pricing.reserve_total(60)/100:.2f}' in values['annual']
    finally:
        pricing.PRECOS.clear();pricing.PRECOS.update(saved)

def specification_checks():
    plan=(TECH/'06-entrega-qualidade.md').read_text(encoding='utf-8')
    graph={m[0]:set(re.findall(r'E\d{2}',m[1])) for m in re.findall(r'^\| (E\d{2}) \|[^\n]*? \| ([^|]+) \|[^\n]*$',plan,re.M)}
    graph['E16']=set(graph)-{'E16'}
    done=set()
    def visit(key,stack):
        assert key not in stack,('dependency_cycle',stack,key)
        if key in done:return
        for dep in graph[key]:visit(dep,stack|{key})
        done.add(key)
    for key in graph:visit(key,set())
    assert len(done)==22
    alltext='\n'.join(p.read_text(encoding='utf-8') for p in TECH.glob('*.md'))
    assert 'no máximo uma instituição ativa' not in alltext
    assert '12 meses, seis itens' not in alltext
    for p in TECH.glob('*.md'):
        assert p.read_text(encoding='utf-8').count('```')%2==0,p.name
        width=None;fence=False
        for line_number,line in enumerate(p.read_text(encoding='utf-8').splitlines(),1):
            if line.startswith('```'):fence=not fence;continue
            if fence:continue
            if not line.startswith('|'):width=None;continue
            cells=re.split(r'(?<!\\)\|',line)[1:-1]
            if width is None:width=len(cells)
            else:assert len(cells)==width,(p.name,line_number,'inconsistent Markdown table columns',len(cells),width)
    contracts=(TECH/'contratos.ts').read_text(encoding='utf-8')
    assert "library: 'school' | 'autonomy_coexistence'" not in contracts
    assert 'export type ActivityLibrary = Readonly<' in contracts and 'libraryId: Id' in contracts
    library_spec=(TECH/'03-bibliotecas-aprendizagem.md').read_text(encoding='utf-8')
    assert 'sem quantidade ou lista de temas fixa' in library_spec and 'sem alteração de enum' in library_spec
    for token in ('JourneyOrigin','publicationFichaRef','learnerDocumentRef','WorkshopFloorGrant','WorkshopQuotaScope','AgeAssuranceDecision','SupportSubject','component_funding.confirmed','route_pending','ProjectImportProposal','closed_pending_validation','workshop_occurrences','sourceOffer','occurrencePriceAllocations','GroupBooking','GroupInvitation'):
        assert token in contracts,token
    assert 'activeInstitutionId' not in contracts
    assert 'parceira fala com adulto' not in (TECH/'07-rastreabilidade.md').read_text(encoding='utf-8')
    integration=(TECH/'05-integracao-operacao.md').read_text(encoding='utf-8')
    assert 'A substituição permitida ocorre antes do início do conjunto adquirido' in integration
    assert 'A substituição permitida ocorre antes do início daquele encontro' not in integration
    assert 'Antes do início do conjunto adquirido' in (TECH/'08-oficinas-institucionais.md').read_text(encoding='utf-8')
    assert 'project-import-proposals/:proposalId/decisions' in integration
    assert 'official-workshop-group-invitations/accept' in integration
    assert '| Oficina oficial Sistema Zero | Até oito participantes' not in integration
    assert '| Online oficial Sistema Zero |' in integration and '| Presencial oficial Sistema Zero |' in integration
    # Eventos definidos no catálogo textual devem ter payload público correspondente.
    for event in re.findall(r'^\| `([^`]+\.v\d+)` \|',(TECH/'05-integracao-operacao.md').read_text(encoding='utf-8'),re.M):
        assert "'"+event+"'" in contracts,('event missing public payload',event)

if __name__=='__main__':
    report={'status':'passed','commercialPages':rendered_checks()}
    pricing_checks();parameter_mutation_check();specification_checks()
    report.update(priceProperties='quantities 1–2000; marginal and annual costs',parameterMutation='tables, cards, chapter and actual calculator functions',deliveryDependencies='22 nodes; acyclic',scope='documentary specification; not application execution')
    (QA/'verificacao-semantica.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(report,ensure_ascii=False))

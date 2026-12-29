'Gera o adendo staging→fase 1 sem modificar a matriz histórica baseada na main.'
from __future__ import annotations

import hashlib
import html
import json
import re
import subprocess
from pathlib import Path

from delta import DELTA

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SOURCE = ROOT / 'docs/familias-e-escolas/planos-implementacao/matriz.json'
source_bytes = SOURCE.read_bytes()
source = json.loads(source_bytes)
tasks = [task for task in source['tasks'] if task['id'].startswith('P1-')]
assert {task['id'] for task in tasks} == set(DELTA), 'Cobertura das 21 tarefas divergente'


def format_prose(text: str) -> str:
    text = re.sub(r'^-(?=\d)', '- ', text, flags=re.MULTILINE)
    text = re.sub(r'\b(Auth|Institutions|Hub|Members|Admin|Funnel|Payments|Core|Gateway|SQL|BFF)(?=\d)', r'\1 ', text)
    text = re.sub(r'\b(as|os|dos|das|pelos|nas|nos|lotes|lote|fase|correções|correção|proposta|comercial|técnica|revisão|tarefas|até|máximo|mínimo|por|de)(?=\d)', r'\1 ', text)
    text = re.sub(r'(\d)(?=meses|dias|pagantes|famílias|crianças|mês)', r'\1 ', text)
    for old, new in {
        'semInstitutions': 'sem Institutions', 'comInstitutions': 'com Institutions',
        'direitosP1': 'direitos P1', 'aceitesP1': 'aceites P1', 'snapshotV2': 'snapshot V2',
        'conjuntoSZ': 'conjunto SZ', 'programaSZ': 'programa SZ', 'bolsaSZ': 'bolsa SZ',
        'fontesSZ': 'fontes SZ', 'fonteSZ': 'fonte SZ', 'publicaçãoSZ': 'publicação SZ',
        'oficialonline': 'oficial online', 'oficialpresencial': 'oficial presencial',
        'oficialonline8': 'oficial online 8', 'oficialpresencial20': 'oficial presencial 20',
        'online8': 'online 8', 'presencial20': 'presencial 20', 'por20': 'por 20',
        'lote20': 'lote 20', 'confirmação72': 'confirmação 72', 'banco pulado': 'teste de banco pulado',
        'gateP1': 'gate P1', 'refundUNKNOWN': 'refund UNKNOWN', 'testeDBreal': 'teste de banco real',
        'provaSQL': 'prova SQL', 'exigePostgreSQL': 'exige PostgreSQL', 'temPostgreSQL': 'tem PostgreSQL',
        'revisãoV01': 'revisão V01', 'gate visualV01': 'gate visual V01', 'qualidadeV01': 'qualidade V01',
        'clínicaPara': 'clínica para', 'Institutions/portal': 'Institutions/portal',
        'CAS/outbox/reconciliação de009': 'CAS/outbox/reconciliação de 009',
        'diretoSZ': 'direto SZ', 'doSZ': 'do SZ', 'peloSZ': 'pelo SZ', 'comSZ': 'com SZ',
        'emprodução': 'em produção', 'deprodução': 'de produção', 'semprodução': 'sem produção',
        'de UIfechada': 'de UI fechada', 'UIfechada': 'UI fechada', 'after24': 'after 24',
        'fluxo familiar. Família': 'fluxo familiar. Família', 'Família→': 'Família → ',
        'eP1': 'e P1', 'e001': 'e 001', 'casos007': 'casos 007', 'direçãoSZ': 'direção SZ',
        'umPostgreSQL': 'um PostgreSQL', 'noPostgreSQL': 'no PostgreSQL', 'comPostgreSQL': 'com PostgreSQL',
        'PostgreSQL16': 'PostgreSQL 16', 'emBun': 'em Bun', 'deDOM': 'de DOM', 'carregouDOM': 'carregou DOM',
        'comportamentaisRED': 'comportamentais RED', 'testeSQL': 'teste SQL', 'testesSQL': 'testes SQL',
        'testePostgreSQL': 'teste PostgreSQL', 'testesPostgreSQL': 'testes PostgreSQL',
    }.items():
        text = text.replace(old, new)
    return text


def prose(text: str) -> str:
    # Não alterar nomes de arquivo, URLs, código ou atributos ao revisar espaçamento editorial.
    pieces = re.split(r'(```[\s\S]*?```|`[^`]*`|<[^>]+>|\]\([^\)\n]*\))', text)
    return ''.join(piece if n % 2 else format_prose(piece) for n, piece in enumerate(pieces))


def git(*args: str) -> str:
    return subprocess.check_output(['git', *args], cwd=ROOT, text=True, encoding='utf-8').strip()


rows = []
for task in tasks:
    delta = DELTA[task['id']]
    for path in delta['evidencias']:
        assert (ROOT / path).exists(), f'Evidência de código inexistente: {path}'
    row = {**task, **delta}
    for key in ['classificacao', 'existe', 'alterar', 'substituir', 'migracao', 'prova']:
        row[key] = prose(row[key])
    row['estado_fase1'] = 'Não concluída; exige implementação e aceite integral'
    row['alvos_do_plano'] = [
        {'path': path, 'existe_na_arvore_revisada': (ROOT / path).exists()}
        for path in task['files']
    ]
    rows.append(row)

matrix = {
    'version': '1.0',
    'scope': 'Levantamento sobre staging; não é implementação da fase 1',
    'reviewBase': 'becc5f75f6099e5795555d1204afce04ca7bf6c6',
    'inspectedHead': git('rev-parse', 'HEAD'),
    'sourcePlanBaseline': source['codeBaseline'],
    'sourcePlanSha256': hashlib.sha256(source_bytes).hexdigest(),
    'productionComparison': 'comparacao-main.json',
    'corrections': '.compozy/tasks/familias-escolas-staging-fase1/reviews-001',
    'tasks': rows,
}
(HERE / 'matriz-fase1.json').write_text(json.dumps(matrix, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
subprocess.run(
    ['bun', str(ROOT / 'node_modules/@biomejs/biome/bin/biome'), 'format', '--write', str(HERE / 'matriz-fase1.json')],
    check=True,
    cwd=ROOT,
)

intro = '''# Levantamento da staging para a fase 1 completa

Este adendo compara a implementação dos lotes 1–19 com as 21 tarefas da nova fase 1 familiar. A referência de revisão dos lotes 18/19 é `becc5f75f6099e5795555d1204afce04ca7bf6c6`; o SHA de integração mais recente e as provas das correções constam do relatório da revisão. O arquivo `matriz-fase1.json` registra o HEAD consultado durante a geração. Arquivos novos das correções são identificados no mesmo conjunto revisado. Presença de código não significa comportamento homologado em produção.

A base tem mecanismos úteis de identidade, cobrança, controles, aprendizagem e comunidade. A nova proposta exige mudar contratos centrais; não é suficiente completar os 13 lotes restantes da proposta antiga. Nenhuma das 21 tarefas é declarada concluída por esta auditoria. As correções 009 e 001, por exemplo, melhoram a segurança da base, mas não entregam respectivamente a razão de crédito parcial ou a família com múltiplos responsáveis.

## Fontes e precedência

1. Decisões da direção nesta conversa, incluindo o uso de staging para este levantamento.
2. [Proposta técnica 1.5](../proposta-tecnica/README.md), comercial 7 e configuração de [preços e hipóteses](../proposta-recomendada/precificacao.py).
3. [Plano completo da fase 1](../../superpowers/plans/2026-11-29-fase-1-familias.md) e [matriz original](../planos-implementacao/matriz.json), baseados na main `7fe1073a8f918782aa55369b885a5bfe5d4441fe`.
4. Código da staging e correções desta revisão, examinados como base de reaproveitamento.

O plano original continua histórico e não foi reescrito para parecer que já analisava staging. Este levantamento é o complemento de execução: onde o plano diz inventariar somente main, a nova autorização exige conferir também staging corrigida e preservar os direitos efetivamente produtivos. A documentação de lotes antigos permanece como descrição daquele trabalho, sem prevalecer sobre os contratos atuais.

A [consulta final da main](atualizacao-main.md) registra a entrega LG07 posterior à referência original: 27 caminhos alterados, 21 já equivalentes na staging e 6 diferenças de configuração/documentação. Os arquivos de execução observados já coincidem. P1-01 reconcilia os registros e confirma novamente os SHAs antes da implantação, preservando as alterações de ambas as frentes.

## Decisões que mudam a implementação

| Tema | Direção para a fase 1 |
|---|---|
| Família | Entidade durável, criança com mesmo perfil e vários responsáveis autorizados; não é família de refresh token. |
| Acesso | Grants positivos por fonte/recurso/ação/contexto; união de fontes e direitos históricos comprovados. |
| Direta | 97/mês ou 970 antecipado por 12 meses; dois perfis selecionados, ferramentas livres e jogo incluídos. |
| Adicionais | Biblioteca completa dinâmica por acervo; perfis extras e demais produtos por unidade/vigência definida; não duplicar algo já incluído. |
| Avatar/quarto | Recursos nativos, sem produto avulso. |
| Biblioteca | Criança constrói/completa/adapta e depois joga; não é uma lista renomeada de aulas. |
| Bolsa | Programa próprio SZ independente de instituição; não cortesia automática por 20 pagantes. |
| Oficinas | Compra separada; fonte publicada do SZ; montador não duplica curso; online computador primeiro, presencial tablet primeiro com layout adaptativo. |
| Capacidade | Oficial online 6–8, exclusivo até 8, oficial presencial 12–20; institucional/classroom até 40 em fases 2/3, sem aumentar todo teto indiscriminadamente. |
| Atendimento | Famílias diretas sem vínculos institucionais são atendidas pelo SZ; o esquema já prepara origem de atividade e principal por perfil, com canais protegidos. |
| Áreas | Responsáveis ficam em `/pais` no Kids; portal institucional é community e amadurece na fase 2; retirada do aluno adulto só após inventário/acordo. |
| Conteúdo | Tudo o que se vende nesta fase é publicado/qualificado antes da venda. Fase 4 expande, não termina obrigação pendente. |
| Qualidade | Identidade por espaço, V01–V12, acessibilidade, acabamento e dispositivos reais são aceites de produto. |

Todos os valores acima são hipóteses da tabela comercial, sujeitos ao aceite por custo medido antes da venda; este levantamento não ativa preço ou cobrança.

## Arquitetura de reaproveitamento

```mermaid
flowchart LR
  F[Oferta e responsáveis] --> C[Quote e snapshot por componente]
  C --> P[Payments: captura, crédito e devolução]
  C --> M[Members: operação e grants por fonte]
  P --> FI[Fiscal: obrigação e conciliação]
  M --> A[Auth: família, guarda e admissão]
  M --> L[Publicação, tentativa e JourneyExecution]
  L --> T[Ferramentas e projetos por contexto]
  M --> O[Oficinas oficiais e ingressos]
  O --> S[SFU online; presencial sem mídia]
  L --> H[Ajuda e comunidade por origem]
  I[Institutions: reservado às fases 2/3] -. contrato futuro .-> M
```

Members continua dono de direitos/aprendizagem; Catalog de oferta/preço; Funnel de aceitação/checkout; Payments de dinheiro e razão; Fiscal de obrigação/documento; Auth de identidade/guarda; Hub de publicação/moderação; Helpdesk/recados de atendimento. Não criar outro serviço para cada adicional nem acoplar família ao serviço Institutions. Família → compra → uso deve passar com Institutions indisponível.

## Sequência de execução

- Primeiro integrar e homologar as correções da revisão. Não iniciar venda nova sobre achado de segurança/financeiro aberto.
- P1-01 fixa contratos/baseline; P1-02/03 e P1-04 criam identidade/direitos e preço. Editorial P1-19 prepara conteúdo desde o início.
- P1-05/06/07/08 fecham pedido, assinatura, dinheiro e fiscal; P1-09 fecha bolsas independentes.
- P1-10/11/12 entregam biblioteca, execução e projetos. P1-13/14 aplicam isso em jogo/ferramentas/ajuda.
- P1-15/16/17 fecham oficina, ingresso e mídia, apoiados no financeiro e nas publicações anteriores.
- P1-18/19/20 completam experiência, conteúdo e operação; P1-21 homologa e implanta a família inteira.

As dependências exatas continuam em cada tarefa abaixo. Uma divisão em commits menores é permitida; não libera oferta pela metade. Não é necessário esperar escola/clínica para liberar a família, mas todos os aceites familiares são necessários.

## Delta por tarefa

Os caminhos de evidência são existentes na árvore revisada. Os alvos originais indicados como ausentes são arquivos a construir, não erro de localização. Interfaces, requisitos, responsáveis e casos do plano original foram preservados na matriz deste adendo. Os casos são critérios futuros, não testes executados por esta revisão.

'''
parts = [intro]
labels = [
    ('existe', 'O que há na staging'),
    ('alterar', 'Alteração necessária'),
    ('substituir', 'Substituição e limite de reaproveitamento'),
    ('migracao', 'Transição e persistência'),
    ('prova', 'Provas adicionais exigidas'),
]
for row in rows:
    parts.append(f"### {row['id']} · {row['title']}\n\n")
    parts.append(f"**Decisão:** {row['classificacao']}. **Dono:** {row['owner']}. **Depende de:** {', '.join(row['deps']) or 'início'}.\n\n")
    parts.append(f"**Rastreabilidade:** {', '.join(row['requirements'])}; {', '.join(row['deliveries'])}; {', '.join(row['acceptance'])}.\n\n")
    parts.append('**Evidência de código:** ' + '; '.join(f'`{path}`' for path in row['evidencias']) + '.\n\n')
    for key, label in labels:
        parts.append(f"**{label}.** {row[key]}\n\n")
    parts.append(f"**Contrato a cumprir.** {row['interface']}\n\n")
    parts.append('**Alvos do plano e estado atual:**\n\n')
    parts.extend(f"- `{item['path']}` — {'existe; adaptar no módulo dono' if item['existe_na_arvore_revisada'] else 'ausente; criar conforme contrato'}.\n" for item in row['alvos_do_plano'])
    parts.append('\n**Casos do plano mantidos:**\n\n')
    parts.extend(f'- {case}.\n' for case in row['cases'])
    parts.append('\n')

parts.append('''## Contratos e fronteiras que precisam mudar juntos

| Contrato | Produtor → consumidores | Regra de transição |
|---|---|---|
| Família/guarda/admissão | Auth + Members → BFFs, consentimentos, financeiro | IDs estáveis; reserva de capacidade; guardião não é pagador obrigatório. |
| Grant por contexto | Members → Gateway, Hub, jogo, ferramentas e player | Mesmo resolvedor e fonte; controle parental/pedagógico em decisões próprias. |
| Quote/snapshot V2 | Catalog + Funnel → Payments, Members, Fiscal e pais | Componentes, fontes, termos, financiamento e períodos fixos; V1 só para compra antiga real. |
| Razão/operação financeira | Payments → checkout, pais, Fiscal e operação | Reserva antes do efeito; resultado incerto conserva saldo; evento confirmado uma vez. |
| Publicação/variante | Members + Admin → catálogo, player, guias e oficinas | Revisão imutável; audiência de cada ativo; baseline/solução/critérios revisados. |
| Tentativa/JourneyExecution | Members → ferramentas, evidências, ajuda e relatórios | Contexto isola projeto e origem; conclusão global não duplica prêmio. |
| ImportProposal | Members + Auth → responsável, ferramenta e operação |24 h, autorização específica, hash/revisão e consumo único; sem overwrite. |
| Oficina/ingresso/ocorrência | Members + Funnel → pais, criança, mídia e Fiscal | Fonte SZ fixa; ingresso local; capacidade por formato e financiamento por ocorrência. |
| Ajuda/protegido/moderação | Members + Helpdesk + Hub → responsáveis, equipe e mensagens | Origem define atendimento; compartilhamento mínimo; denúncia protegida não vai ao denunciado. |

Para cada contrato, implementar runtime schema no Core, DTO HTTP, erro tipado, produtor, consumidores, operação/outbox e teste de serialização/negação juntos. Documentação não é import de produção. Toda rota infantil nova precisa Gateway e kids-access-policy; BFF não aceita header de autoridade do navegador. Toda variável nova entra em `.railway/variables.ts` e no ambiente antes da ativação.

## Transição dos modelos antigos

| Modelo/regra existente | Tratamento |
|---|---|
| familyTier negativo | Preservar leitura histórica comprovada durante backfill; substituir autoridade para compras novas por grants. |
| Curso gravado, progresso e projeto produtivos | Preservar IDs, snapshot e histórico; novos contextos não premiam duas vezes. |
| lesson_sets | Manter curadoria útil de aulas; biblioteca tem entidade/publicação própria. |
| Plano pelo código e extra antigos | Arquivar venda substituída no corte; cumprir contratos adquiridos, sem conversão automática de preço/renovação. |
| Cortesia por volume | Não implementar como bolsa SZ nem ativar pela nova oferta; inventariar concessões antes de retirar direito. |
| Institutions/portal | Conservar base corrigida para F2/F3, sem dependência da compra/uso familiar. |
| Live, jogo e Python nunca usados | Substituição limpa do modelo sem uso; preservar dados e contratos compartilhados reais. |
| Aluno adulto | Retirada planejada na F2 após verificar compras/prazos e eventual acordo; não retirar guardiões. |

O inventário de quatro compradores adultos/30 dias e de recursos nunca utilizados é informação da direção, não auditoria de banco produtivo nesta revisão. Não reduzir acesso com base apenas nessa hipótese.

## Qualidade, implantação e limites desta entrega

Os testes verdes desta revisão comprovam suas correções e regressões específicas; não comprovam nenhuma funcionalidade nova ainda ausente. A validação pesada permanece no CI canônico; testes locais focados são serializados e SQL precisa PostgreSQL real. Antes de liberar cada nova tarefa, acrescentar os testes comportamentais e os gates do plano, com concorrência, indisponibilidade, idempotência, migração, acessibilidade e aparelho real quando aplicável.

Família completa exige conteúdo, atendimento, CPF/fiscal, conciliação, mídia e preços aprovados, além de software. Não há prazo inventado: estimar cada tarefa por engenharia, editorial, design, homologação externa e operação após congelar o inventário. Não usar contagem de arquivos/lotes ou porcentagem arbitrária como estimativa de esforço.

A aprovação para corrigir staging e elaborar este levantamento não autoriza promoção de produção, cobrança real ou envio de mensagens a compradores. O gate P1-21 continua explícito. O relatório desta revisão identifica exatamente o que foi corrigido, testado, integrado e o que permanece como ressalva.
''')
(HERE / 'levantamento-fase1.md').write_text(prose(''.join(parts)), encoding='utf-8')

escape = html.escape
cards = []
for row in rows:
    body = ''.join(f'<h3>{escape(label)}</h3><p>{escape(row[key])}</p>' for key, label in labels)
    body += '<h3>Contrato</h3><p>' + escape(row['interface']) + '</p>'
    body += '<h3>Caminhos conferidos</h3><ul>' + ''.join(f'<li><code>{escape(path)}</code></li>' for path in row['evidencias']) + '</ul>'
    body += '<h3>Aceite</h3><ul>' + ''.join(f'<li>{escape(case)}</li>' for case in row['cases']) + '</ul>'
    cards.append(f'<details id="{row["id"]}"><summary><span>{row["id"]}</span>{escape(row["title"])}</summary><div class="body"><p class="decision">{escape(row["classificacao"])}</p><p>Dono: {escape(row["owner"])} · Dependências: {escape(", ".join(row["deps"]) or "início")}<br>Referências: {escape(", ".join(row["requirements"] + row["acceptance"]))}</p>{body}</div></details>')
page = '''<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Staging → Fase 1 · Sistema Zero</title><style>
:root{color-scheme:light;--ink:#19243a;--muted:#54627a;--line:#dbe2ed;--brand:#3559bd}*{box-sizing:border-box}body{margin:0;background:#f4f6fb;color:var(--ink);font:16px/1.65 system-ui,sans-serif}main{max-width:1050px;padding:42px 24px 80px;margin:auto}header{background:#16294e;color:white;padding:36px;border-radius:22px;margin-bottom:28px}p{margin-top:6px}header p{max-width:780px;color:#dce6fa}h1{font-size:clamp(28px,5vw,44px);line-height:1.18;margin:10px 0 20px}h2{font-size:24px}h3{font-size:16px;margin-bottom:5px}a{color:var(--brand)}header a{color:#cae0ff}.eyebrow{font-size:13px;letter-spacing:.13em;text-transform:uppercase}.metrics{display:flex;flex-wrap:wrap;gap:14px;margin:24px 0}.metrics div{background:white;border:1px solid var(--line);border-radius:14px;padding:18px;flex:1;min-width:180px}.metrics strong{font-size:26px;display:block}.note{border-left:4px solid #daa34b;padding:16px 20px;background:#fff8e9;border-radius:6px}details{margin:12px 0;border:1px solid var(--line);background:white;border-radius:14px;overflow:hidden}summary{cursor:pointer;font-weight:650;padding:20px}summary span{display:inline-block;color:var(--brand);font-size:13px;margin-right:16px}.body{padding:0 24px 22px}.body>p:first-child{margin-top:0}.decision{font-weight:650;color:var(--brand)}code{font-size:13px;overflow-wrap:anywhere}li{margin-bottom:7px}footer{color:var(--muted);font-size:14px;margin-top:32px}button{border:1px solid var(--line);border-radius:8px;background:white;padding:9px 14px;cursor:pointer;color:var(--ink)}button:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid #e9af35;outline-offset:3px}@media(max-width:600px){main{padding:20px 14px}header{padding:24px}summary{padding:16px}.body{padding:0 18px 18px}}@media print{body{background:white}details{break-inside:avoid}button{display:none}header{color:#16294e;background:white;border:1px solid #dbe2ed}header p{color:#19243a}}
</style><main><header><div class="eyebrow">Sistema Zero · Engenharia e produto</div><h1>Da staging à fase 1 completa</h1><p>O que aproveitar, adaptar, substituir e construir para atender a nova oferta familiar, preservando a base dos 19 lotes revisados.</p><p>Este documento é um levantamento. A implementação da fase 1 ainda exige os aceites de cada tarefa.</p><a href="levantamento-fase1.md">Ler levantamento completo</a> · <a href="matriz-fase1.json">Matriz rastreável</a> · <a href="relatorio.md">Revisão dos 19 lotes</a> · <a href="atualizacao-main.md">Atualização da main</a></header><section class="metrics" aria-label="Escopo"><div><strong>19 lotes</strong>base de reaproveitamento</div><div><strong>21 tarefas</strong>cobertura da fase 1</div><div><strong>4 fases</strong>famílias primeiro</div></section><p class="note">Família completa funciona sem Institutions. Conjunto de aulas não equivale a biblioteca; correção de estorno integral não equivale à razão de crédito parcial. Conteúdo, experiência, atendimento e fiscal são parte do gate de liberação.</p><h2>Comparação por tarefa</h2><p>Abra cada tarefa para consultar a decisão, os caminhos existentes e os critérios de aceite. As referências comerciais de preço permanecem hipóteses até aprovação com custo medido.</p><button type="button" onclick="document.querySelectorAll('details').forEach(d=>d.open=true)">Expandir todas</button> <button type="button" onclick="document.querySelectorAll('details').forEach(d=>d.open=false)">Recolher todas</button>''' + ''.join(cards) + '<footer>Fonte: proposta técnica 1.5/comercial 7 e plano P1. SHA consultado: <code>' + escape(matrix['inspectedHead']) + '</code>. Os critérios acima são trabalho futuro, não resultados de teste desta revisão.</footer></main></html>'
# A prosa dos cartões já foi revisada antes de escapar os valores. O documento
# montado contém CSS/JavaScript: nunca aplicar regras editoriais sobre seu código.
(HERE / 'index.html').write_text(page, encoding='utf-8')
print(json.dumps({'tarefas': len(rows), 'evidenciasConferidas': sum(len(row['evidencias']) for row in rows), 'head': matrix['inspectedHead'], 'sourcePlanSha256': matrix['sourcePlanSha256']}, ensure_ascii=False))

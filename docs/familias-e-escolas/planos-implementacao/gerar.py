"""Gera quatro planos, índice, matriz, leitor HTML e pacote. Não altera aplicativos."""
from __future__ import annotations
import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
MAIN = ROOT.parent / 'sistema-zero-main-proposta-tecnica'
BASE = '7fe1073a8f918782aa55369b885a5bfe5d4441fe'
PLANS = ROOT / 'docs/superpowers/plans'
OUT = ROOT / 'output/planos-implementacao-sistema-zero-2026-11-29'
sys.path.insert(0, str(HERE))
from dados import TASKS
import fases_institucionais
import fase_consolidacao
# Requisito posterior da direção, ligado às tarefas que realmente constroem/revisam UI.
VISUAL_TASKS = {'P1-01','P1-11','P1-13','P1-15','P1-17','P1-18','P1-20','P1-21','P2-09','P2-10','P2-11','P2-13','P2-14','P2-15','P3-03','P3-04','P3-05','P3-06','P3-08','P3-09','P4-01','P4-02','P4-04','P4-06','P4-07'}
for item in TASKS:
    if item['id'] in VISUAL_TASKS:
        item['requirements'].append('R96')
        item['acceptance'].append('T37')
        item['cases'].append('V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana')
    if item['id']=='P1-01':
        item['work']+=' Inventariar também a identidade visual atual de Kids, pais e community: tokens, componentes, fontes, ícones, shells, estados e capturas. Registrar a referência visual fornecida pela direção, distinguindo orientação de layout das regras antigas.'
    if item['id']=='P1-18':
        item['files'] += ['packages/community-kids/src/app/pais/_components/parent-shell.tsx','packages/ui/src/tokens/palettes.ts','packages/ui/src/tokens/recipe.ts']
        item['work']+=' Aplicar o catálogo visual inventariado em P1-01 e V01–V12; cada tela Kids/pais herda a identidade de seu espaço, com acabamento e uso real aprovados antes do gate F1.'
sys.path.insert(0, str(ROOT / '.tmp/proposta-tecnica-python'))
from markdown_it import MarkdownIt

PHASES = {
 1: ('familias', 'Famílias independentes completas', 'Liberar a assinatura familiar e os avulsos completos, bolsas SZ, responsáveis, bibliotecas e oficinas oficiais, sem depender de instituições.',
     'F1: família direta paga mensal/anual, dois perfis/extra, compra biblioteca/jogo/oficina, recebe bolsa, cria/retoma, usa ajuda, recebe nota, cancela e exporta. Todos os fluxos funcionam sem Institutions.',
     'Produto, frontend Kids/responsáveis, backend Auth/Members/Catalog/Funnel/Payments/Fiscal, ferramentas/jogo/mídia, design, QA, segurança, pedagogia e operação. A mesma pessoa pode acumular papéis, mas cada aceite mantém dono nominal.',
     'P1-01 → P1-02/P1-04/P1-10 → P1-03/P1-05 → P1-06/P1-07/P1-08 e P1-11/P1-12 → jogo, ajuda e oficinas → páginas/conteúdo/operação → P1-21.',
     'Fundação de identidade, preço e conteúdo pode avançar em paralelo após contratos. Editorial começa no início; release espera as duas trilhas. Dinheiro e oferta só integram após invariantes financeiros passarem.'),
 2: ('instituicoes', 'Instituições parceiras completas', 'Entregar contrato, equipe, vínculos, atividades, mediação, módulos e oficinas institucionais em um portal próprio, preservando famílias.',
     'F2: parceira contrata e fatura CNPJ, admite equipe/criança, atribui Jornada ou biblioteca licenciada, atende, modera, organiza oficina40/8, encerra e exporta; família não perde direitos independentes.',
     'Engenharia de instituições, Auth/Members, finanças/fiscal, portal community, operação de mídia, profissionais/pedagogia, QA e segurança. Gestão da parceira participa do aceite operacional.',
     'P2-01 → equipe/vínculos → contratos e programa parceiro → financeiro/módulos → atribuições/ajuda/laboratório → oficinas/quota40 → portal, conteúdo/formação → P2-15.',
     'Estrutura do portal e conteúdo profissional podem avançar com contratos estáveis. Não testar RLS somente por mocks; mídia40 e CNPJ são pré-condições de venda dessas capacidades.'),
 3: ('escolas', 'Escolas completas', 'Especializar o domínio institucional para escolas, com calendário, matrícula em lote, docentes, currículo e aula em quarenta tablets.',
     'F3: escola contrata, importa e associa alunos, planeja o ano, realiza aula40tablets/classroom40 quando contratado, atende a origem escolar, acompanha, fatura e transfere/encerra sem duplicar a criança.',
     'Coordenação escolar, secretaria, docentes, pedagogia, portal/Kids, Auth/Institutions/Members, financeiro/fiscal, QA de aparelhos/rede e operação.',
     'P3-01 → P3-02 → P3-03 → P3-04/P3-05 → P3-06 → P3-07/P3-08 → P3-09.',
     'Planejamento editorial por segmento e preparação comercial começam cedo; publicação/venda dependem de conteúdo, formação, financeiro e qualificação física prontos. Reutilizar o domínio da fase2, sem fork escolar.'),
 4: ('consolidacao', 'Consolidação, adoção e expansão', 'Ampliar adoção, conteúdo, unidades e sustentabilidade, consolidando a operação dos três públicos já completos.',
     'F4: escala, conteúdo adicional, custos reais, ciclo anual, recuperação e manutenção têm evidência e dono. Todos os requisitos da proposta e os três públicos mantêm cobertura operacional.',
     'Operação/sucesso do cliente, coordenação editorial, financeiro, produto, plataforma/segurança/QA e donos dos domínios; direção aceita limites econômicos e expansão.',
     'P4-01 → P4-02/P4-03/P4-04 → P4-05 → P4-06 → P4-07.',
     'Expansão editorial e econômica pode ser paralela à qualificação de escala. Falha essencial encontrada em público já liberado é corrigida no seu gate, não acumulada como conclusão tardia.')
}

CONSTRAINTS = '''- Base exclusiva: `origin/main@7fe1073a8f918782aa55369b885a5bfe5d4441fe`, atualizada remotamente em 29/11/2026; worktree limpo. Na execução, atualizar e registrar o novo SHA antes de aplicar tarefas. A staging não foi analisada e não é referência deste plano.
- Identidade visual obrigatória por espaço: Kids, responsáveis no Kids e portal community/instituições conservam cada qual o padrão atual. Reutilizar tokens/componentes/fontes/shells existentes; sem estilos isolados ou redesign de marca. Aplicar diretrizes-visuais.md e V01–V12 em todo gate, com inspeção humana, acessibilidade e tablet físico.
- Produto completo por público, sem piloto/MVP comercial. Conteúdo prometido, formação, implantação e suporte acompanham F1/F2/F3; F4 amplia o que já funciona.
- Um perfil infantil estável; múltiplos vínculos simultâneos. Principal é preferência de ajuda geral por perfil, não plano, pagador ou moderador universal. Um programa de preço por família/competência.
- Área dos responsáveis permanece no Kids `/pais`, com melhorias e cursos/guias para responsáveis. `packages/community` será portal institucional em F2 e escolar em F3; área de aluno adulto sai após cumprir ou acordar direitos vigentes.
- Informação da direção: oficinas ao vivo, Arquipélago e Python nunca usados em produção. Neles é permitido substituir modelos, APIs e persistência, remover legado e dados de teste sem criar compatibilidade artificial. Conferir dependências compartilhadas e destino dos dados de teste; não excluir dados ou direitos de funcionalidades produtivas por arrasto.
- Famílias, pagamentos, notas e projetos já em uso conservam IDs e direitos efetivamente vendidos. Compatibilidade só onde há consumidor/dado/promessa produtiva; sem proxy, dual writer ou segundo motor para esconder modelo incorreto.
- Core contém schemas/DTOs/funções puras; Auth identidade/guarda/consentimento; Institutions organização/contrato/designação; Members conteúdo/direitos/aprendizagem/bolsas/agenda; Payments razão/cobrança; Fiscal obrigação fiscal; Hub comunidades; Helpdesk atendimento formal; Messaging entrega.
- Reutilizar Bun/TypeScript, Elysia, Drizzle/PostgreSQL, Zod, Next.js/Kids/community, Astro/Funnel, R2 e executor/mídia existentes. Sem segundo ORM, Effect ou motor paralelo de jogos. Versões são as fixadas no lockfile da main na execução, sem upgrade gratuito neste escopo.
- Preços em centavos BRL, competências em `America/Sao_Paulo`, instantes UTC, intervalo semiaberto e relógio injetado. Configuração comercial única versionada; quote/aceite/snapshot não se recalculam pelo catálogo mutável.
- Catálogo de bibliotecas ampliável pelo Admin; Escolar e Autonomia e Convivência são exemplos: catálogo contratado atual + adições na vigência, sem limite seis e sem frequência futura garantida. Autoria/publicação de curso e atividade só Sistema Zero.
- Avatar/quarto são nativos, sem SKU. Base institucional: Jornada completa publicada, ferramentas nas aulas e Mural/Clube local. Demais módulos independentes; pacote organizador exige alunos e fonte compatíveis. Ingresso oficial inclui somente uso local dos encontros comprados.
- Presencial: tablet principal, layout adaptativo conforme tarefa, sem mídia; desktop secundário/celular terciário. Gravado/online: desktop principal e tablet adaptado. Qualificar iPad/Android físicos; emulação não substitui ensaio.
- Capacidade: institucional presencial40/classroom40, guided_group8; oficial online8 e presencial20. Até4 educadores/unidade, 1 sala simultânea, 8 encontros de até60min/mês; extra por formato. Classroom usa palco docente, fila e um áudio por vez, não40câmeras.
- Sem diagnóstico, prontuário, garantia de aquisição humana ou pontuação clínica. Evidência distingue declaração/check/partida/ajuda; biblioteca não concede XP/posto. Atividade funciona sem IA ou publicação social.
- Financeiro usa operações duráveis e conservação de saldo por fonte. Provedor aceitar pedido não significa estorno liquidado; resultado desconhecido não é reenviado cegamente. Não inventar `payment.paid` para bolsa, contrato B2B, saldo zero ou crédito interno.
- Migrações: expandir/backfill/verificar/trocar/restringir somente para dados produtivos; journal real por pacote, sem número de migração futuro. RLS com papel runtime sem bypass, autorização atual também em arquivo/export/mídia e nenhum SQL cross-service no runtime.
- Deploy não é executado por este documento. Na implementação usar `.railway/` e `.github/workflows/deploy-production.yml`, SHA main/CI/plano aprovados e Auth/Members coordenados. Conteúdo e bundle do jogo têm publicação própria. Credenciais, domínios, certificados e capacidade fiscal/mídia precisam de preflight real.
'''

def filename(n):
    return f'2026-11-29-fase-{n}-{PHASES[n][0]}.md'

def slug(t):
    return t['id'].lower()

def testpath(t):
    n=int(t['id'][1]); owner=t['owner'].lower()
    if n==4 or 'qa' in owner or t['id'] in ('P1-01','P1-19','P2-14','P3-08'):
        return f'tests/proposta/{slug(t)}.test.ts'
    first=next((x.split('/')[1] for x in t['files'] if x.startswith('packages/')), 'members')
    if first=='core': first='members'
    return f'packages/{first}/tests/proposta/{slug(t)}.test.ts'

def classify(path):
    p=MAIN/path
    if p.is_dir():
        return 'Diretório existente na main; arquivos de entrada abaixo e domínio correspondente'
    if p.is_file(): return 'Alterar arquivo existente na main'
    if path.startswith('docs/familias-e-escolas/') and (ROOT/path).exists():
        return 'Referência documental da proposta; fora da main analisada'
    return 'Criar arquivo alvo (ausente na main)'

def contract_code(t):
    return ("import { expect } from 'bun:test'\n\n"
        f"export type Probe{t['id'].replace('-','')} = {{\n  {t['probe']}\n}}\n\n"
        f"export async function assert{t['id'].replace('-','')}(sut: Probe{t['id'].replace('-','')}) {{\n  "
        + t['assertion'].replace('; ', ';\n  ')+'\n}\n')

def command_for(t):
    return 'bun test '+testpath(t)

def task_md(t):
    paths='\n'.join(f'| `{p}` | {classify(p)} |' for p in t['files'])
    cases='\n'.join(f'{i}. {s}.' for i,s in enumerate(t['cases'],1))
    deps=', '.join(f'`{d}`' for d in t['deps']) or 'Início da fase; contratos e fontes disponíveis.'
    specs=' · '.join(t['requirements'])+'; '+ '/'.join(t['deliveries'])+'; '+ '/'.join(t['acceptance'])
    commit='feat' if int(t['id'][1])<4 else 'chore'
    specific=''
    if t['id']=='P1-01':
        specific='''
```powershell
git fetch origin main
git rev-parse origin/main
git log -1 --format="%H %cI %s" origin/main
git status --short
```

Criar checkout de implementação a partir desse SHA sem misturar mudanças locais. Não fazer reset/clean no workspace compartilhado. A primeira fotografia dos compradores adultos é somente leitura: quantidade real, oferta/snapshot, compras, prazos aceitos, extensão, atividade e custo exclusivo/compartilhado. A decisão de retirada é P2-13.
'''
    if t['id']=='P2-01':
        specific='''
Criar também `packages/institutions/tsconfig.json`, `drizzle.config.ts`, `Dockerfile`, diretório de migrações e scripts `test`, `typecheck`, `check`, `db:generate`, `db:migrate` compatíveis com os serviços existentes. Conectar `.railway/railway.ts`, `.railway/production-sources.ts` e a lista/plano de serviços de `scripts/ci/production-release.mjs`. Adicionar testes Gateway e CI antes de registrar o novo upstream. Infraestrutura nova tem plano revisável de variáveis/domínio/volume/papel SQL e publicação explícita; não contornar o gate dos serviços existentes.
'''
    return f'''### {t['id']} · {t['title']}

**Responsável:** {t['owner']}. **Depende de:** {deps}

**Cobertura:** {specs}.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
{paths}
| `{testpath(t)}` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** {t['interface']}

**Implementação e invariantes:** {t['work']}

**Persistência, efeitos e migração:** {t['data']}
{specific}
**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
{contract_code(t)}```

- [ ] **2. Demonstrar a falha.** Rodar `{command_for(t)}` depois de registrar `assert{t['id'].replace('-','')}` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `{commit}: {t['id'].lower()} {t['title'].lower()}`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

{cases}

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

'''

def phase_doc(n):
    short,title,goal,exit,team,order,parallel=PHASES[n]
    ts=[t for t in TASKS if t['id'].startswith(f'P{n}-')]
    header=f'''# Fase {n} — {title} · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** {goal}

**Architecture:** Evoluir os serviços da main por domínio e integrar as experiências por contexto. Contratos compartilhados antecipam os públicos seguintes; cada fase termina com produto utilizável, conteúdo publicado e operação pronta. Não criar duplicação de identidade, cobrança, agenda ou motor de atividade.

**Tech Stack:** Bun/TypeScript, Elysia, Drizzle/PostgreSQL, Zod, Next.js, Astro, R2, ferramentas e mídia existentes; versões do lockfile da main registrada.

**Spec:** [Proposta técnica completa](../../familias-e-escolas/proposta-tecnica/README.md), capítulos01–09 e contratos.ts; [fonte comercial](../../familias-e-escolas/proposta-recomendada/precificacao.py), guia bibliotecas.py e páginas da revisão7. [Índice e precedência](2026-11-29-implantacao-por-publico.md).

## Global Constraints

{CONSTRAINTS}
---

## Resultado contratado e fronteira desta fase

{exit}

Este plano especifica trabalho futuro; o levantamento foi somente leitura na main. Presença de código não comprova deploy nem qualidade operacional. Os testes e probes abaixo são para construir/executar durante a implementação, não resultados já obtidos.

**Entrada:** {'baseline/contratos da proposta e decisões da direção conferidos em P1-01' if n==1 else f'gate F{n-1} aprovado, contratos compartilhados estabilizados, evidências e runbooks da fase anterior disponíveis'}. Uma fase pode iniciar preparação editorial/design antes do gate anterior, mas sua liberação não antecipa dependências.

**Equipe e aceites:** {team}

**Ordem principal:** {order}

**Trabalho paralelo:** {parallel}

**Dimensionamento:** o plano não inventa duração ou equipe disponível. Após P1-01 e verificação do delta da main, dimensionar cada tarefa por análise, código, integração, teste, conteúdo, formação, homologação externa e implantação. Dependências e caminho principal estão definidos; datas só são compromisso após capacidade nominal e riscos externos conhecidos.

## Mapa das unidades revisáveis

| Tarefa | Entrega | Dependências diretas | Dono |
|---|---|---|---|
'''
    header+='\n'.join(f"| [{t['id']}](#{t['id'].lower()}) | {t['title']} | {' / '.join(t['deps']) or '—'} | {t['owner']} |" for t in ts)
    header+='''

Âncoras do leitor HTML usam os IDs das tarefas. No Markdown, use a busca pelo ID se seu visualizador gerar slugs diferentes. Cada tarefa é um pacote de trabalho revisável; seus passos são ações de execução. Dividir internamente em commits menores quando necessário, mantendo o mesmo aceite e sem liberar fluxo pela metade.

## Contratos, HTTP e erros

Copiar schemas e tipos de `docs/familias-e-escolas/proposta-tecnica/contratos.ts` para os módulos donos em Core e testar runtime/serialização. Esse arquivo documental não é import de produção. A tabela de APIs do capítulo05 e as regras do capítulo08 são o catálogo de comandos/consultas; esta fase ativa apenas seus recortes. DTOs novos não podem trocar nomes de campos dos contratos sem atualizar proposta, consumidores e teste na mesma unidade revisável.

Erros seguem a taxonomia `ApiError` do contrato: validação de entrada, autorização, conflito de versão/estado, capacidade, elegibilidade/licença, dependência indisponível e operação em processamento. Mensagem pública não revela outro perfil/tenant. HTTP/BFF/Gateway têm testes das rotas exatas e dos headers de autoridade. Operações assíncronas retornam `OperationView`; sucesso de transporte não é conclusão financeira, editorial ou de admissão.

## Tarefas detalhadas

'''
    header+='''## Design e UX: parte obrigatória da execução

Aplicar [diretrizes visuais e V01–V12](../../familias-e-escolas/planos-implementacao/diretrizes-visuais.md) em cada tarefa que afete interface, fluxo, texto ou estados. Usar o sistema visual atual de cada espaço: Kids para criança, shell dos pais para responsáveis e identidade community para portal institucional. Não aplicar uma aparência uniforme aos três nem criar identidades diferentes por módulo dentro do mesmo espaço.

P1-01 inventaria tokens, componentes e capturas de referência; P1-18 entrega os fluxos Kids/pais com revisão visual; P2-13 transforma o portal; P3-06 qualifica o tablet escolar; P4-01/P4-06 mantêm coerência na expansão. O HTML fornecido pela direção é orientação visual, com regras antigas substituídas pela proposta atual. Não copiar seu texto comercial como requisito novo.

Todo PR de UI identifica pessoa/tarefa, identidade do espaço, componentes reutilizados, estados, navegação, layouts e evidências. Gate visual exige fonte/ícone carregados, espaçamento/alinhamento, cor/contraste, hierarquia, acessibilidade, responsividade e continuidade das ferramentas. Screenshot automático não substitui revisão de acabamento/uso; build verde não aprova visual.

'''
    header+=''.join('<a id="'+t['id'].lower()+'"></a>\n\n'+task_md(t) for t in ts)
    header+=verification_block(n)+rollout_block(n)
    return header

def verification_block(n):
    return f'''## Verificação técnica executável da fase {n}

**Repositório/ambiente:** rodar a partir do checkout de implementação derivado da main registrada, com `bun install --frozen-lockfile` e versões do repositório. Não usar o workspace da staging para inferir pronto. Bancos de teste são descartáveis, nunca URLs produtivas; segredos não entram em arquivos versionados ou saída de comandos.

```powershell
bun run --filter @sistemazero/core typecheck
bun run --filter @sistemazero/core test
bun run test:auth
bun run test:catalog
bun run test:payments
bun run test:funnel
bun run test:fiscal
bun run test:members
bun run --filter @sistemazero/member-shell test
bun run --filter @sistemazero/hub test
bun run --filter @sistemazero/helpdesk test
bun run --filter @sistemazero/messaging test
bun run typecheck:kids
bun run test:kids
bun run build:kids
bun run typecheck:admin
bun run build:admin
bun run build:funnel
```

Usar esta bateria no gate de fase e, por tarefa, limitar aos pacotes alterados e dependentes. Executar também `bun run --filter @sistemazero/auth check`, `bun run --filter @sistemazero/members check`, `bun run --filter @sistemazero/ui typecheck` e `bun run --filter @sistemazero/ui test`; Auth/check inclui migration-safety. Os demais pacotes afetados seguem seus scripts typecheck/check existentes. No novo Institutions, P2-01 cria scripts equivalentes antes de usá-los:

```powershell
{'bun run --filter @sistemazero/institutions typecheck' if n>1 else 'bun run --filter @sistemazero/auth check'}
{'bun run --filter @sistemazero/institutions test' if n>1 else 'bun run --filter @sistemazero/members typecheck'}
{'bun run typecheck:community' if n>1 else 'bun run --filter @sistemazero/catalog typecheck'}
{'bun run test:community' if n>1 else 'bun run --filter @sistemazero/payments typecheck'}
{'bun run build:community' if n>1 else 'bun run --filter @sistemazero/fiscal typecheck'}
```

No diretório `packages/community-kids`, usar `bun run e2e:smoke` e `bun run e2e:lesson-layout` para fixtures locais; adicionar os E2E da fase à configuração correspondente. Esses E2E locais não substituem fluxo integrado contra serviços/DB reais nem tablets físicos. `packages/community/playwright.config.ts` também exige origem local sintética. Nunca apontar fixture/parity para cliente real.

**Banco real:** configurar explicitamente as variáveis exigidas pelas suítes, incluindo `MEMBER_COMMERCE_TEST_DATABASE_URL`, `CATALOG_SEED_TEST_DATABASE_URL`, `TEST_DATABASE_URL` e as variáveis específicas indicadas nos testes Auth/Members. Conferir ambiente por pacote; não herdar fallback silencioso de banco. Rodar migrações reais com `db:generate`/`db:migrate` dos pacotes alterados, validar diffs, journal e dry run. Na execução, selecionar migrações pela lista gerada no PR; nenhum número futuro é fixado aqui.

**Integrações externas:** homologação fiscal e de cobrança usa credenciais/ambiente explicitamente separados; suíte comum não executa spikes ou scripts de emissão/cobrança reais. Mídia precisa confirmar SFU/TURN/revogação ativa e custos. Certificado fiscal expirado ou ausência de credencial deixa gate bloqueado; build verde não homologa provedor.

**UI/acessibilidade:** estados loading/vazio/pendente/erro/recuperação, foco e navegação por teclado, leitura de labels/erros, contraste, zoom, touch e alternativa ao arraste. Coletar capturas de desktop/tablet/celular e ensaio físico dos contextos presenciais. Segurança inclui JWT ainda válido após revogação, IDOR, enumeração, arquivo/export e tenant cruzado.

**Evidência mínima:** comando, commit, ambiente, data UTC, responsável, resumo do caso, saída/artefato privado, resultado e skips. Grupo T é escopo de comportamento, não nome de um teste já existente. Só marcar R como concluído quando todas as tarefas/recortes desse requisito liberados até esta fase estiverem comprovados.

'''

def rollout_block(n):
    gate={1:'P1-21',2:'P2-15',3:'P3-09',4:'P4-07'}[n]
    return f'''## Implantação, operação e aceite F{n}

1. **Fechar prontidão:** {gate} reúne produto, engenharia, QA, financeiro, pedagogia e operação. Conferir conteúdo/publicações, preços aprovados, suporte, formação, contratos, licença/capacidade, privacidade e métricas. Exigir V01–V12, comparação visual por espaço e aceite de acabamento/UX em desktop/tablet/celular. Zero P0/P1 aberto em dinheiro, isolamento, custódia, execução, salvamento ou fluxo visual essencial. Risco material não é escondido por flag.
2. **Ensaiar a onda:** backup e recuperação, migrações idempotentes, variáveis/certificados/segredos, matriz de produtores/consumidores e plano de retorno. Para produtivo, publicar leitores compatíveis antes de writers; para live/jogo/Python ainda sem uso, substituir o modelo de forma única e remover o caminho velho, preservando dependências compartilhadas. Auth/Members coordenados conforme regra canônica.
3. **Promover código:** PR/CI aprovados e SHA main exato. Seguir `.railway/` e o workflow `deploy-production.yml`; novo serviço e mudanças de infraestrutura exigem plano explícito, sem burlar a lista de serviços/variáveis. Essa etapa só é executada quando a implantação estiver autorizada no trabalho de implementação, não por abrir este documento.
4. **Publicar conteúdo e ofertas:** usar `packages/members/scripts/publish-course.ts` com arquivo JSON de ação `preview/view/approve/cancel/resume`, versão/hash/ambiente. Publicar catálogo/termos/preços aprovados. Não considerar seed equivalente a publicação editorial. Quando jogo mudar, preparar/enviar/promover bundle no canal `estavel` pelo script `packages/arquipelago/scripts/publicar.ts`, com plano real gerado e versão existente, depois de qualificação do host/API.
5. **Verificar o ambiente publicado:** health/readiness e smoke de negócio por todos os papéis/fluxos afetados, sem mensagens externas ou compras reais não autorizadas. Conferir domínio, versão de serviço, conteúdo e bundle. Operação tem alerta e fila com responsável; medir erros/direitos/dinheiro/salvamento/mídia desde a abertura.
6. **Ativar o público:** somente após aceite integral do recorte. Implantação controlada pode ordenar ondas/organizações, mas não vender versão incompleta como produto final. Confirmar primeira utilização acompanhada sem depender de intervenção em banco.
7. **Reverter com preservação:** se gate falhar, fechar novas vendas/ativações/inícios da capacidade afetada, manter leitura/salvamento/export e obrigações pagas, revogar mídia insegura e compensar financeiramente efeitos confirmados. Voltar à imagem compatível sem DROP/downgrade destrutivo; filas reprocessam a mesma operação, sem repetir cobrança/refund/publicação.
8. **Registrar passagem:** preencher `docs/implantacao/fase-{n}/aceite{'-final' if n==4 else ''}.md` e os registros de publicação da tarefa de gate, ligar PRs/migrações/testes/conteúdo aos requisitos e nomear mantenedores. Falha em outro público provoca regressão bloqueante, não aceite isolado desta fase.

**Riscos que bloqueiam a liberação:** capacidade/credencial fiscal não homologada; saldo ou estorno incerto sem controle; falta de conteúdo anunciado; formação ausente; mídia sem revogação; tenant/perfil cruzado; salvamento sem recuperação; acesso adulto produtivo removido sem solução; preço divergente; suporte sem destino. O tratamento já está nas tarefas — não é trabalho opcional de F4.

**Entrega desta fase:** código, contratos, schemas/migrações, interfaces, conteúdo/material de formação, termos/ofertas/tabela, operação/runbooks/monitoramento, implantação e provas de saída. [Voltar ao índice e matriz](2026-11-29-implantacao-por-publico.md).
'''

def parse_requirements():
    p=ROOT/'docs/familias-e-escolas/proposta-tecnica/07-rastreabilidade.md'
    rows=[]
    for line in p.read_text(encoding='utf-8').splitlines():
        if re.match(r'\| R\d\d \|',line):
            cols=[c.strip() for c in line.strip('|').split('|')]
            rows.append(dict(id=cols[0], description=cols[1], owner=cols[2], chapter=cols[3], deliveries=cols[4], acceptance=cols[5]))
    return rows

def master(requirements):
    s='''# Implementação e implantação por público — plano diretor

Versão 1.0 · 29/11/2026 · plano completo de construção; não é declaração de software implementado.

## Decisão de entrega

Construir famílias completas, depois instituições parceiras, depois escolas. Consolidar adoção e ampliar conteúdos na quarta fase. Cada público recebe o serviço integral prometido antes de sua liberação: código, páginas, compra, conteúdo, formação, suporte, financeiro/fiscal e implantação. Fase4 não concentra o primeiro lançamento nem corrige por definição obrigações vendidas incompletas.

Este conjunto implementa a proposta comercial revisão7 e a especificação técnica completa, incluindo decisões posteriores da direção sobre fases, recursos sem uso e separação responsável/aluno adulto. Em conflito de ordem de lançamento, o recorte F1–F4 deste plano substitui a antiga exigência de todas as audiências prontas antes da primeira venda. Em conteúdo/direito/preço prevalecem a matriz R01–R96 e os contratos atuais, com as correções explícitas abaixo.

## Quatro planos autossuficientes

| Fase | Plano completo | Resultado utilizável |
|---|---|---|
'''
    for n in PHASES:
        s+=f'| {n} | [{PHASES[n][1]}]({filename(n)}) | {PHASES[n][3]} |\n'
    s+='''
## Decisões posteriores incorporadas

- **Main atualizada:** `git fetch origin main` confirmou `7fe1073a8f918782aa55369b885a5bfe5d4441fe`, commit de28/11/2026, consultado em29/11/2026. Worktree `sistema-zero-main-proposta-tecnica` limpo. Somente código dessa base foi lido; propostas novas estão fora da main e são fonte de requisitos, não evidência de implementação. A staging fica fora do levantamento e da estimativa de reaproveitamento destes planos.
- **Recursos sem uso em produção informados pela direção:** oficinas ao vivo, Arquipélago e Python. Substituir modelos/caminhos obsoletos e remover legado sem construir compatibilidade por precaução. A verificação pontual serve para não remover contratos/arquivos compartilhados produtivos. Não exigir evidência de migração de usuários que não existem.
- **Responsáveis:** área permanece no Kids `/pais`, com família, crianças, acompanhamento, compras, controles, ajuda, documentos e guias/cursos para responsáveis. Não é área de aluno adulto.
- **Portal institucional:** reaproveitar `packages/community` em F2 para instituições e em F3 para escolas, com novas rotas/contextos e permissões. Na main ele ainda é o aplicativo de aluno adulto; não existe portal institucional pronto.
- **Aluno adulto:** inventário no início de F1; retirada/conversão da superfície em F2. Quatro compradores e30dias são hipóteses a conferir contra compras/extensões/snapshots, não motivo para corte unilateral. Comparar custo de aguardar término com alternativa aceita individualmente. Se restar direito válido sem acordo, oferecer caminho mínimo até cumprir. Não criar parceria institucional fictícia nem remover infraestrutura necessária ao Kids. Direção poderá conversar com compradores; este trabalho não envia mensagens a eles.
- **Bolsas SZ:** programa próprio no Members, `owner: platform`, sem instituição fictícia, venda ou pagamento artificial. Patrocínio institucional em F2 usa o mesmo domínio de bolsa com outro owner e orçamento.
- **Conteúdo/implantação:** começa editorial cedo e publica antes de cada oferta correspondente. Formação4h e cobertura do ano vendido antecedem venda institucional/escolar; doze briefs são conteúdo a produzir e não limite da biblioteca nem prova de cobertura anual.

## Evidência da main e destino da evolução

| Área | O que existe na main | O que os planos constroem |
|---|---|---|
| Auth | Perfil com proprietário, pending/ready e allowance por conta; refresh familyId é cadeia de sessão | Família durável, guardiões, custódia/vínculos, admissão por fonte; sem confundir os dois familyId |
| Catalog/Funnel | Ofertas, V1 e grant recuperável; assinatura Kids97 e anual antigo | Preços versionados, componentes, V2, alocação e termos próprios; preservar compras familiares efetivas |
| Payments/Fiscal | Cancelamento durável, outbox, refund integral, emissãoCPF | Ledger/crédito/refund parcial, resultado incerto, obrigação por financiamento, CNPJ e ajustes |
| Aprendizagem | Jornada, publicações, avaliadores, runtime local e projetos | Bibliotecas/revisões/tentativas, execução por origem, importação consentida e evidência |
| Oficinas | Motor live, curso live, staff e limite8; sem uso produtivo informado | Um modelo por publicação/ocorrência/owner, oficiais8/20 e institucional40/8, sem camada legada artificial |
| Comunicações | Threads pedagógicas, Helpdesk adulto, Hub moderação global | Rota por origem/principal, privacidade, escalonamento e moderação local por owner |
| Institutions | Pacote inexistente na main analisada | Serviço comum a parceira/escola e portal no community |
| Jogo/Python | Pacotes/runtime existentes, sem uso produtivo informado | Alinhar direito/host/runtime ao modelo final, remover caminhos antigos sem migrar usuário fictício |

O manifesto `baseline-e-caminhos.json` lista cada caminho alvo e, quando existente na main, o hash de conteúdo. A existência de código não comprova deploy. Este plano não confere bancos nem a quantidade real de compradores.

## Identidade visual, referência e acabamento

[Diretrizes visuais completas](../../familias-e-escolas/planos-implementacao/diretrizes-visuais.md) são normativas para os quatro planos. Referência da direção: `C:/Users/tocha/Downloads/Sistema Zero Famílias e Escolas (1).html`, com 41 telas A–E. Inspeção visual de A1/B5/C2/D2/E2 orienta hierarquia, fluxo e distribuição; texto/regras antigas não voltam ao negócio.

Kids, responsáveis e portal mantêm identidades próprias, com coerência interna. Tokens canônicos estão em `packages/ui/src/tokens`, com CSS/aliases gerados e shells existentes. A implantação exige revisão visual V01–V12 de cada espaço, incluindo tablet físico nas aulas presenciais. Acabamento e UX não são tarefa cosmética opcional de F4.

## Governança, estimativa e trabalho paralelo

Cada tarefa tem dono, dependências, arquivos, contratos, invariantes, persistência/migração, passos, teste de aceite e saída. Tarefas podem ser divididas em PRs menores sem romper unidade funcional/aceite. Não aprovar código de infraestrutura sem o fluxo consumidor e sua operação. Contratos compartilhados são estabilizados antes de dividir implementação entre pessoas.

Papéis de aceite: engenharia/segurança respondem por contrato/dado/isolamento; QA por execução; pedagogia por publicação/variantes/apoios; financeiro por preço, garantia, saldo, nota e encerramento; operação por suporte, formação, observabilidade e recuperação; direção por oferta/capacidade/risco. Design valida experiência presencial em tablet e clareza da área dos responsáveis/portal.

Não há cronograma fictício: estimar por tarefa após delta da main, equipe nominal, dependências externas, acervo e ensaios. Engenharia e produção editorial avançam em paralelo; mídia, fiscal e capacidade física precisam de janelas próprias de homologação. Cada fase tem gate completo, sem limitar a oferta a piloto.

## Gates de liberação por audiência

| Gate técnico | F1 Famílias | F2 Parceiras | F3 Escolas | F4 Consolidação |
|---|---|---|---|---|
| G0 identidade/direitos | Família, perfis, guardiões, fontes e grupos oficiais | Acrescenta tenant/equipe/custódia/multivínculos | Acrescenta secretaria/turma/laboratório escolar | Regressão e escala |
| G1 instituições | Não requerido para operar família independente | Ciclo parceiro completo | Ciclo escolar completo | Expansão de unidades/ano |
| G2 bibliotecas | Catálogo doméstico completo vendido e guias | Catálogo/guia profissional completo vendido | Cobertura curricular/segmentos vendidos | Adições e novos segmentos qualificados |
| G3 família | Assinatura/avulsos/bolsa/saída completos | Programa parceiro e contexto simultâneo | Escola+família+parceira | Renovação/continuidade em escala |
| G4 dinheiro/fiscal | CPF, crédito/refund, garantia/snapshot; schemaCNPJ preparado | CNPJ automático e B2B completo | Ano financeiro escolar no modelo comum | Conciliação/custos reais |
| G5 operação | Conteúdo, suporteSZ, privacidade, backup e carga da família | Gestão/profissional, RLS e formação | Formação/calendário e rede escolar | Adoção e ampliação de capacidade |
| G6 oficinas | Oficiais online8/presencial20/grupo8 completas | Organizador presencial40/online40 ou8 com quota | Contexto escolar40 qualificado | Mais unidades sem mudar limites |
| G7 preço | Todas as ofertas familiares aprovadas | Mínimos/faixas/módulos/quota aprovados | Contrato escolar e tabela coerentes | Revisões futuras sem retroatividade |

## Cobertura requisito por requisito

Uma tarefa pode implementar a fundação de um requisito e outra completar seu recorte institucional/escolar. Estar listado na matriz não declara software pronto: no momento da execução, anexar PR, migração, comando, ambiente, conteúdo e dono do aceite. Regressões finais não substituem as tarefas que constroem o comportamento.

| Requisito | Comportamento da proposta | F1 | F2 | F3 | F4 |
|---|---|---|---|---|---|
'''
    for r in requirements:
        cells=[]
        for n in PHASES:
            ids=[t['id'] for t in TASKS if r['id'] in t['requirements'] and t['id'].startswith(f'P{n}-')]
            cells.append(' / '.join(ids) or '—')
        s+=f"| {r['id']} | {r['description']} | {' | '.join(cells)} |\n"
    s+='\n## Entregas técnicas E00–E21\n\n| Entrega | Tarefas responsáveis |\n|---|---|\n'
    for i in range(22):
        id=f'E{i:02}'
        s+=f"| {id} | {' / '.join(t['id'] for t in TASKS if id in t['deliveries'])} |\n"
    s+='\n## Grupos de aceite T01–T37\n\n| Grupo | Fases/tarefas que o constroem ou verificam |\n|---|---|\n'
    for i in range(1,38):
        id=f'T{i:02}'
        s+=f"| {id} | {' / '.join(t['id'] for t in TASKS if id in t['acceptance'])} |\n"
    s+='''

## Fontes, reprodução e limites desta entrega

Fontes normativas: proposta comercial/guia de bibliotecas revisão7; especificação técnica capítulos01–09/contratos; decisões da direção desta conversa; main exclusiva registrada. Códigos P identificam tarefas; E identificam entregas técnicas; R requisitos e T grupos de aceite. Nenhuma atividade ainda não publicada é descrita como disponível.

Gerador: `python docs/familias-e-escolas/planos-implementacao/gerar.py`.

Verificador: `python docs/familias-e-escolas/planos-implementacao/verificar.py`.

O verificador confere cobertura, dependências, coerência de fases, existência/hash dos caminhos da main, contratos de teste documentais, links e renderização. Não executa os testes futuros do aplicativo. Este trabalho não altera aplicativos/bancos, não resolve direitos reais de compradores por suposição, não faz deploy nem contata terceiros.
'''
    return s

def main():
    head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=MAIN,text=True).strip()
    remote=subprocess.check_output(['git','rev-parse','origin/main'],cwd=ROOT,text=True).strip()
    assert head==BASE==remote,(head,remote)
    assert not subprocess.check_output(['git','status','--porcelain'],cwd=MAIN,text=True).strip()
    OUT.mkdir(parents=True,exist_ok=True); PLANS.mkdir(parents=True,exist_ok=True)
    requirements=parse_requirements()
    docs=[('2026-11-29-implantacao-por-publico.md',master(requirements))]+[(filename(n),phase_doc(n)) for n in PHASES]
    design=(HERE/'diretrizes-visuais.md').read_text(encoding='utf-8')
    matrix={'version':'1.0','date':'2026-11-29','codeBaseline':{'ref':'origin/main','commit':BASE,'stagingAnalyzed':False,'worktreeClean':True},'productionUnusedByUserStatement':['live_workshops','arquipelago_vagalume','python'],'tasks':TASKS,'requirements':requirements,'phases':{str(n):{'name':PHASES[n][1],'file':filename(n)} for n in PHASES}}
    (HERE/'matriz.json').write_text(json.dumps(matrix,ensure_ascii=False,indent=2),encoding='utf-8')
    subprocess.run(['bun', str(ROOT/'node_modules/@biomejs/biome/bin/biome'), 'format', '--write', str(HERE/'matriz.json')],check=True,cwd=ROOT)
    design_paths=['packages/ui/src/tokens/palettes.ts','packages/ui/src/tokens/recipe.ts','packages/ui/src/styles/palettes/community.css','packages/ui/src/styles/community-kids-theme.css','packages/ui/src/styles/theme-kids.css','packages/ui/src/styles/tool-chrome.css','packages/community-kids/src/app/globals.css','packages/community-kids/src/app/pais/_components/parent-shell.tsx','packages/community/src/app/globals.css','packages/member-shell/src/components/cosmetics/skin.ts','packages/ui/src/components/ui/brand-logo.tsx']
    paths=sorted({p for t in TASKS for p in t['files']} | set(design_paths))
    evidence=[]
    for p in paths:
        f=MAIN/p
        evidence.append({'path':p,'action':classify(p),'mainExists':f.exists(),'mainIsFile':f.is_file(),'sha256':hashlib.sha256(f.read_bytes()).hexdigest() if f.is_file() else None})
    design_ref=Path('C:/Users/tocha/Downloads/Sistema Zero Famílias e Escolas (1).html')
    manifest={'version':'1.0','baseline':matrix['codeBaseline'],'paths':evidence,'designReference':{'path':str(design_ref),'sha256':hashlib.sha256(design_ref.read_bytes()).hexdigest(),'screens':41,'visuallyReviewed':['A1','B5','C2','D2','E2']}}
    (OUT/'baseline-e-caminhos.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
    md=MarkdownIt('commonmark',{'html':True}).enable('table')
    chapters=[]
    refs=OUT/'referencias';refs.mkdir(exist_ok=True)
    for folder in ['proposta-tecnica','proposta-recomendada']:
        target=refs/folder;target.mkdir(exist_ok=True)
        for p in (ROOT/'docs/familias-e-escolas'/folder).iterdir():
            if p.is_file() and p.suffix in ['.md','.ts','.py','.json']:shutil.copyfile(p,target/p.name)
    shutil.copyfile(HERE/'diretrizes-visuais.md',OUT/'diretrizes-visuais.md')
    design_target=refs/'design';design_target.mkdir(exist_ok=True)
    shutil.copyfile(design_ref,design_target/'referencia-direcao.html')
    for name in ['referencia-design-topo','referencia-B5','referencia-C2','referencia-D2','referencia-E2']:
        p=ROOT/'.tmp/planos-implementacao-qa'/(name+'.png')
        if p.exists():shutil.copyfile(p,design_target/p.name)
    def relink(text):
        return text.replace('../../familias-e-escolas/planos-implementacao/diretrizes-visuais.md','diretrizes-visuais.md').replace('../../familias-e-escolas/proposta-tecnica/','referencias/proposta-tecnica/').replace('../../familias-e-escolas/proposta-recomendada/','referencias/proposta-recomendada/')
    for i,(name,body) in enumerate(docs):
        (PLANS/name).write_text(body,encoding='utf-8')
        # PDF/HTML offline mantém a matriz e usa links entre seções do pacote.
        cooked=relink(body)
        for j,(other,_) in enumerate(docs): cooked=cooked.replace(']('+other+')',f'](#documento-{j})')
        rendered=md.render(cooked)
        rendered=rendered.replace('<table>','<div class="table-wrap"><table>').replace('</table>','</table></div>')
        rendered=re.sub(r'<a href="(#p[1-4]-\d\d)">',r'<a href="\1">',rendered)
        chapters.append(f'<article id="documento-{i}">{rendered}</article>')
        (OUT/name).write_text(relink(body),encoding='utf-8')
    chapters.append('<article id="documento-5">'+md.render(design)+'<p><a href="referencias/design/referencia-direcao.html">Abrir referência original fornecida pela direção</a></p></article>')
    nav=''.join(f'<a href="#documento-{i}">{"Visão geral e cobertura" if i==0 else "Fase "+str(i)+" · "+PHASES[i][1]}</a>' for i in range(5))+'<a href="#documento-5">Design e UX</a>'
    css='''*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:90px}body{margin:0;background:#f5f5ef;color:#17372f;font:16px/1.7 system-ui,Segoe UI,sans-serif}header{position:sticky;top:0;z-index:2;background:#173e33;color:#fff;padding:14px 24px;display:flex;align-items:center;gap:16px;flex-wrap:wrap}header b{margin-right:auto}header a{color:#fff}nav{display:flex;gap:8px;flex-wrap:wrap}nav a{font-size:12px;text-decoration:none;border:1px solid #91a79b;border-radius:6px;padding:5px 9px}main{max-width:1180px;margin:auto;padding:30px 24px}article{padding:20px 0 50px;border-bottom:4px solid #c4d86d}h1{font-size:clamp(27px,4vw,44px);line-height:1.15;letter-spacing:-.03em}h2{font-size:27px;margin-top:50px}h3{font-size:24px;margin-top:44px;border-top:1px solid #bfcab9;padding-top:25px}p,li{overflow-wrap:anywhere}a{color:#17593e}code{font-size:13px;background:#e7ebdf;padding:1px 4px;overflow-wrap:anywhere}pre{padding:18px;background:#16392f;color:#f1f7e7;overflow:auto;border-radius:9px;white-space:pre-wrap;overflow-wrap:anywhere}pre code{background:none;color:inherit;padding:0}blockquote{border-left:4px solid #849d42;padding:2px 18px;margin:24px 0;background:#edf0e3}.table-wrap{overflow-x:auto;margin:20px 0}table{border-collapse:collapse;width:100%;font-size:13px;background:#fffef7}th,td{padding:10px 12px;border:1px solid #d8dfce;text-align:left;vertical-align:top;min-width:95px;overflow-wrap:anywhere}th{background:#e6eddb}button,input{font:inherit}button{cursor:pointer;padding:7px 12px;border:1px solid #bfcab9;border-radius:6px;background:#d8ef8b;color:#14372b}.search{padding:18px 0;display:flex;gap:10px;flex-wrap:wrap}.search input{flex:1;min-width:180px;padding:10px;border:1px solid #a4b4a1;border-radius:6px}.search label{width:100%}.status{font-size:13px;color:#415b4e}.skip{position:absolute;left:12px;top:-100px}.skip:focus{top:4px;background:#fff;padding:8px;z-index:5}.hero{padding:28px;background:#e5edcf;border-radius:12px}.hero p{margin-bottom:0}.badge{font-size:12px;letter-spacing:.07em;text-transform:uppercase}.count{display:flex;gap:20px;flex-wrap:wrap;margin:18px 0}.count span{background:#fffef7;padding:10px 18px;border-radius:9px}.count b{font-size:25px;display:block}@media(max-width:700px){.count{display:grid;grid-template-columns:1fr 1fr;gap:10px}.count span{padding:10px 12px;font-size:12px}.count b{font-size:23px}.hero{padding:22px}header{position:static;padding:14px}main{padding:18px 14px}h2{font-size:23px}h3{font-size:21px}th,td{padding:8px}nav a{font-size:11px}}@media print{header,.search{display:none}main{max-width:none;padding:0}article{break-before:page}article:first-child{break-before:auto}pre{background:#f1f2ec;color:#17372f;border:1px solid #ddd}.table-wrap{overflow:visible}table{font-size:8px}th,td{min-width:0;padding:4px;word-break:break-word}h2,h3{break-after:avoid}tr{break-inside:avoid}a{color:inherit;text-decoration:none}}'''
    js='''const field=document.querySelector('#query'),status=document.querySelector('#status');document.querySelector('#print').addEventListener('click',()=>window.print());document.querySelector('#find').addEventListener('click',()=>{const value=field.value.trim().toLocaleLowerCase('pt-BR');if(!value){status.textContent='Digite um ID ou uma expressão.';return}const blocks=[...document.querySelectorAll('article h3,article h2,article p,article td')];const match=blocks.find(el=>el.textContent.toLocaleLowerCase('pt-BR').includes(value));if(match){match.scrollIntoView({block:'center'});status.textContent='Primeira ocorrência encontrada: '+match.textContent.slice(0,120)}else{status.textContent='Nenhum resultado.'}});field.addEventListener('keydown',e=>{if(e.key==='Enter')document.querySelector('#find').click()});'''
    page=f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Quatro planos de implementação · Sistema Zero</title><style>{css}</style></head><body><a class="skip" href="#conteudo">Ir ao conteúdo</a><header><b>Sistema Zero · Implementação completa</b><nav aria-label="Planos">{nav}</nav><button id="print" type="button">Imprimir / PDF</button></header><main id="conteudo"><section class="hero"><span class="badge">Main atualizada · Plano v1.0 · 29 NOV 2026</span><h1>Quatro fases.<br>Cada público com o produto completo.</h1><p>Famílias → Instituições → Escolas → Consolidação. Código, oferta, conteúdo, suporte, dinheiro e implantação conectados à mesma matriz.</p><div class="count"><span><b>{len(TASKS)}</b>tarefas detalhadas</span><span><b>96</b>requisitos mapeados</span><span><b>22</b>entregas técnicas</span><span><b>37</b>grupos de aceite</span></div><p>Baseline <code>main@{BASE[:9]}</code>. Sem análise da staging. Estes planos especificam trabalho a executar.</p></section><div class="search"><label for="query">Buscar requisito, tarefa ou assunto</label><input id="query" type="search" placeholder="Ex.: P2-13, R94, responsáveis"><button type="button" id="find">Localizar</button><span id="status" class="status" role="status">Use o índice para navegar pelos quatro planos.</span></div>{''.join(chapters)}<p><a href="matriz.json">Matriz estruturada</a> · <a href="baseline-e-caminhos.json">Baseline e caminhos</a> · <a href="verificacao.json">Evidências documentais</a></p></main><script>{js}</script></body></html>'''
    (OUT/'index.html').write_text(page,encoding='utf-8')
    shutil.copyfile(HERE/'matriz.json',OUT/'matriz.json')
    (OUT/'LEIA-ME.txt').write_text('SISTEMA ZERO · QUATRO PLANOS COMPLETOS\n\nAbra index.html ou os cinco arquivos Markdown.\nF1 famílias; F2 instituições; F3 escolas; F4 consolidação.\nMain exclusiva: '+BASE+'\nNenhum aplicativo/banco alterado, teste de aplicativo executado ou deploy feito.\nRegenerar: python docs/familias-e-escolas/planos-implementacao/gerar.py\nVerificar: python docs/familias-e-escolas/planos-implementacao/verificar.py\n',encoding='utf-8')
    print(json.dumps({'tasks':len(TASKS),'phaseCounts':{str(n):sum(t['id'].startswith(f'P{n}-') for t in TASKS) for n in PHASES},'output':str(OUT)},ensure_ascii=False))

if __name__=='__main__':main()

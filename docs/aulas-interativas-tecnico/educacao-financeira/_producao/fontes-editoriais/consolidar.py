from pathlib import Path
import json,re,shutil
from perfis import PROFILES
from projeto import BASE
from projeto import REPO

def generate():
    courses=json.loads((BASE/'autoria/cursos-compilados.json').read_text(encoding='utf-8'))
    count=json.loads((BASE/'treinamento/contagens.json').read_text(encoding='utf-8'))
    p=BASE/'00-Projeto-pedagogico.md';text=p.read_text(encoding='utf-8')
    text=text.replace('desenho das sete trilhas','nove cursos e suas trilhas')
    text=text.replace('| Realizador • 18 anos ou mais; nome proposto no guia | Educação financeira com autonomia | 14 | EJA: nível da etapa escolar confirmado com a escola; demais adultos: formação pessoal |','| Realizador • estudante adulto/EJA | Estudar e resolver problemas financeiros | 14 | Trilha única até o Ensino Médio, sem seleção de série |\n| Realizador • pais e responsáveis | Acompanhar a aprendizagem financeira | 20 | 14 aulas comuns + 6 aulas próprias do papel |\n| Realizador • professores e educadores | Ensinar educação financeira | 20 | 14 aulas comuns + 6 aulas próprias do papel |')
    text=text.replace('O Realizador foi incluído porque consta no guia fornecido. O nome aparece como proposto no próprio guia. Seu curso é formação financeira para adultos e pode apoiar estudantes da EJA; não presume que sejam pais ou professores. A faixa não equivale automaticamente ao Nível 3.','A formação do público adulto tem três cursos separados. O estudante adulto/EJA percorre fundamentos até os conteúdos do Ensino Médio, com dificuldades básica, intermediária e avançada, sem selecionar série na plataforma. Pais e responsáveis e professores e educadores cursam essa base comum e um módulo próprio de seis aulas. A preparação adulta usa o Nível 3 como referência de chegada; a elegibilidade para a prova oficial continua seguindo o regulamento. Ver documento 05.')
    text=text.replace('O material de consulta reproduz a explicação.','A fala integral fica nos roteiros de produção. A apostila resume ideias e exemplos para consulta opcional; nenhuma aula do aluno é em texto.')
    text=text.replace('São modelos editoriais para futura autoria, não provas oficiais novas.','Foram escritos cinco simulados autorais completos, com correção separada: dois de Anos Iniciais e um de cada Nível 1 a 3. Não são provas oficiais nem itens calibrados com estudantes.')
    text=text.replace('para simulado completo, é necessário compor e revisar outro conjunto.','por isso foram compostos os cinco conjuntos autorais completos desta entrega.')
    text=text.replace('a escolha de simulado confirma a matrícula.','o encaminhamento oficial confirma a matrícula. Na trilha adulta, a preparação e o simulado final são únicos até o Ensino Médio; os demais níveis ficam como treino complementar.')
    start=text.index('## O que está pronto e o que vem depois')
    text=text[:start]+'''## O que está pronto e o que vem depois

Estão escritos nove cursos: seis infantojuvenis e três adultos. São 99 aulas originais e 198 partes com fala integral para gravação. Nos percursos de pais e educadores, as 14 aulas financeiras do estudante adulto são reutilizadas; cada um acrescenta seis aulas próprias. Não é necessário gravar a base três vezes. São 127 posições de aula nos nove percursos, correspondentes a 99 gravações originais.

As 21 bibliotecas autorais reúnem 1.476 questões e passos de prática, com respostas e critérios em arquivos separados. Há também 72 estudos de caso dos papéis adultos. Foram especificadas 120 atividades experimentais, com 240 casos e seis motores demonstráveis num protótipo local. Essas experiências pertencem às bibliotecas; dez experiências curtas já estão previstas junto das explicações em vídeo quando ajudam a compreensão inicial. Há cinco simulados com 90 questões reservadas e um desafio Faísca com seis situações.

Os Word e PDF são apostilas opcionais no padrão visual do repositório. O portal local organiza percursos, roteiros, atividades, mediação, consulta e revisão. Os arquivos JSON de autoria ainda precisam ser mapeados para os contratos nativos da plataforma; não são apresentados como importações já aprovadas.

Gravação, escuta dos áudios, edição, integração, ensaio com estudantes e publicação são etapas seguintes. A conferência editorial e automática não demonstra eficácia pedagógica. O objetivo é domínio amplo e acerto integral como meta de treino, sem garantia de pontuação real.

**Fonte das regras de prova:** [Regulamento oficial 2027, seções 6 a 7](https://upmat-gestao.s3.us-west-2.amazonaws.com/Olitef/2027/Regulamento_da_Olimpiada_OLITEF_2027.pdf).
'''
    p.write_text(text,encoding='utf-8')
    p=BASE/'02-Matriz-de-conteudos.md';text=p.read_text(encoding='utf-8').replace('Realizador usa linguagem adulta e define o encaminhamento escolar separadamente.','Realizador estudante usa linguagem adulta e prepara até o Ensino Médio numa única trilha, sem seleção de série. Pais e educadores compartilham a base financeira e têm módulos próprios, detalhados no documento 05.')
    p.write_text(text,encoding='utf-8')
    p=BASE/'03-Bibliotecas-e-trilhas.md';text=p.read_text(encoding='utf-8').split('\n\n## Quantidade da autoria nova')[0]
    if '## Duas entregas diferentes' not in text:text=text.replace('## O que foi encontrado','## Duas entregas diferentes\n\n`planejamento-bibliotecas/` contém 21 propostas de reaproveitamento do acervo existente. `treinamento/` contém 21 bibliotecas novas, com 1.476 questões e passos efetivamente escritos, além das experiências especificadas. Reaproveitamento proposto não foi contado como autoria nova. Os arquivos são editoriais locais; nenhum foi publicado.\n\n## O que foi encontrado',1)
    text=text.replace('Autoria dedicada a completar','Coberta na autoria nova; reaproveitamento não localizado')
    text=text.replace('- Autorizar as adaptações e criar as lacunas de conteúdo; classificar novamente o material alterado.','- Revisar as novas atividades já escritas e mapear os formatos para os contratos nativos; classificar novamente o que for adaptado.')
    text=text.replace('- Criar um simulado por nível escolar elegível; variar famílias e conferir distribuição e regras.','- Integrar os cinco simulados autorais já escritos, conservando a separação entre tentativa e correção.')
    text=text.replace('Estas etapas não foram executadas no aplicativo. O pacote contém a curadoria proposta e os cursos; não declara as lacunas como atividades prontas.','A autoria dos novos bancos e dos simulados está feita localmente. Integração e publicação não foram executadas no aplicativo. As experiências têm especificações e protótipos demonstráveis; sua compatibilidade de importação nativa ainda não foi validada.')
    text+='\n\n## Quantidade da autoria nova\n\n| Faixa | Básico | Intermediário | Avançado |\n|---|---:|---:|---:|\n'
    for profile in PROFILES:
        n=count['counts'][profile['slug']];text+=f'| {profile["name"]} | {n["basico"]} | {n["intermediario"]} | {n["avancado"]} |\n'
    text+='\nContagem de questões e passos, incluindo justificativas ligadas a uma situação anterior. Não equivale a 1.476 famílias independentes. Parte do núcleo conceitual é compartilhada entre faixas, com representação, números e apoios adaptados. Cada biblioteca tem arquivo de atividades sem soluções e arquivo de mediação separado. Cada atividade referencia a parte de vídeo necessária. As 120 experiências especificadas são contadas separadamente.\n'
    p.write_text(text,encoding='utf-8')
    adult='''# Três cursos adultos com uma base financeira comum

## O estudante adulto/EJA

Curso: **Estudar e resolver problemas financeiros**. Quatorze aulas em vídeo, 28 partes, abrangendo os três macrotemas e aprofundamentos de retorno real e valor do dinheiro no tempo. O percurso é único até o Ensino Médio. Não pergunta ano escolar nem seleciona um curso diferente por matrícula. As bibliotecas básica, intermediária e avançada permitem construir fundamentos e chegar às situações mais exigentes.

O simulado final usa o conjunto de Nível 3. Os demais níveis servem como prática complementar, inclusive Anos Iniciais para retomada quando útil, sem infantilizar a explicação. A preparação não muda as condições de participação oficial.

## Pais e responsáveis

Curso: **Acompanhar a aprendizagem financeira**. Primeiro, as 14 aulas comuns de fundamentos; depois, seis aulas próprias, com 12 partes. Não se presume conhecimento financeiro por exercer um papel parental.

| Aula específica | Partes |
|---|---|
| 1 | Acompanhar sem tomar a decisão; conhecer a faixa e observar a pessoa |
| 2 | Dinheiro sem vergonha ou obrigação; explicar uma conta sem pular a ideia |
| 3 | Conversar sobre economia e investimentos; telas, anúncios e pedidos de ajuda |
| 4 | Usar as três bibliotecas; dar devolutiva e retomar |
| 5 | Organizar uma rotina possível; preparar a experiência de prova |
| 6 | Lidar com expectativas de resultado; montar o plano de acompanhamento |

São 36 casos próprios do papel: 12 básicos, 12 intermediários e 12 avançados. A prática financeira comum usa as bibliotecas do estudante adulto. A família aprende a oferecer acesso, preservar decisões, conversar sobre erros e organizar a retomada, sem resolver a atividade pela criança.

## Professores e educadores

Curso: **Ensinar educação financeira**. As mesmas 14 aulas comuns e seis aulas específicas, com 12 partes. Diploma ou ocupação não substitui a observação dos fundamentos.

| Aula específica | Partes |
|---|---|
| 1 | Planejar pela matriz e pela evidência; diagnosticar sem confundir barreiras |
| 2 | Do concreto à representação; adaptar a faixa sem reduzir o conceito |
| 3 | Ensinar as contas financeiras; ensinar economia e instrumentos |
| 4 | Construir problemas por dificuldade; mediar sem entregar a resposta |
| 5 | Corrigir por relações e não só por letras; aplicar simulados e analisar o conjunto |
| 6 | Trabalhar com famílias e EJA; revisar o curso e produzir um plano de ensino |

São 36 estudos de caso próprios e as três bibliotecas financeiras comuns. A revisão final pede um plano de ensino com objetivo, explicação, prática por dificuldade, apoio, avaliação e retomada. A reflexão aberta tem rubrica; não recebe uma nota automática só por ter sido preenchida.

## Organização de produção e plataforma

Os três cursos têm identidades e objetivos próprios. A base de 14 aulas é um módulo compartilhado: mesmas gravações, sem repetição de trabalho para a equipe. Os JSONs dos cursos de pais e educadores apontam explicitamente para esse módulo obrigatório e listam as seis aulas próprias. No player, a sequência pretendida é base comum → formação do papel → casos por dificuldade → revisão do plano.

Não há aula obrigatória em texto. Roteiros são material da equipe; apostilas são consultas opcionais. Os três papéis não são novas faixas de desenvolvimento: todos usam o perfil adulto Realizador com finalidades diferentes.
'''
    (BASE/'05-Realizador-tres-cursos.md').write_text(adult,encoding='utf-8')
    tech='''# Experiências, didática e tecnologia

## Onde cada experiência entra

Cada experiência é uma atividade da biblioteca da faixa, com identidade, objetivo, pré-requisito de vídeo, dificuldade, dois casos, devolutiva e evidência próprios. Não se cria uma ferramenta sem tarefa e se presume que manipular seja aprender. O curso mantém a base teórica completa em vídeo; dez pequenas experiências estão previstas junto das aulas quando tornam a primeira explicação compreensível.

O percurso da atividade experimental é **prever → experimentar → observar → explicar → novo caso → questão de transferência**. Nas faixas elegíveis, a questão final tem cinco alternativas e uma resposta, fazendo a ponte para o formato da prova. Faísca usa até três escolhas orais e visuais, sem simulado formal ou tempo de prova. Nos demais, a familiaridade com a prova é construída progressivamente.

## Os seis motores didáticos novos

| Experiência | O que a pessoa faz | Por que a representação ajuda | Transferência |
|---|---|---|---|
| O dinheiro tem um lugar | Distribui peças entre disponível, usado e guardado; pode devolver e corrigir | A mesma peça não cabe como recurso em dois destinos ao mesmo tempo | Saldo, compromisso e meta |
| Dois caminhos para o saldo | Avança períodos e compara duas regras na tabela e nas barras | A base do acréscimo fica ligada ao estado anterior | Simples, composto e hipóteses |
| Dinheiro e preços em movimento | Compara a mesma unidade antes e depois | Saldo em reais e quantidade comprável aparecem juntos | Poder de compra e retorno real |
| O recurso chega a tempo? | Confronta necessidade e data de liberação; muda o caso | Taxa e prazo não se substituem | Liquidez, adequação e limites |
| O preço que aparece e o total | Monta pacotes inteiros e adiciona entrega uma vez | Etiqueta, quantidade e desembolso ficam separados | Custo completo e consumo |
| Emprestar ou participar? | Compara contratos e observa trajetórias hipotéticas | Devedor, participante, preço e distribuição têm papéis visíveis | Renda fixa, ações e retorno |

Há **120 instâncias editoriais de atividade**, com **240 casos**, nos 21 recortes de biblioteca. São seis famílias de motor, não 120 tecnologias diferentes. Faísca usa quatro famílias concretas; juros e poder de compra sistemático ficam para os perfis seguintes. Os mesmos motores servem a outros conceitos quando a relação é pertinente, sem multiplicar tarefas idênticas artificialmente.

O protótipo local em `experiencias/laboratorio.html` permite selecionar faixa, dificuldade e família e experimentar os comportamentos. Os JSONs em `experiencias/atividades-experimentais.json` e as referências `experiences` dos bancos descrevem a autoria. **Não são manifestos nativos importáveis nem experiências publicadas.** O orçamento usa peças com relevo e perspectiva em CSS; não foi criado um novo motor geométrico WebGL. A demonstração não contém contas, pagamentos ou investimentos reais.

## Progressão por dificuldade

- Básico: observar uma relação e representá-la, com dados visíveis e acesso apoiado.
- Intermediário: prever um efeito e aplicar a regra em outro caso, explicando o movimento.
- Avançado: comparar uma condição nova, reconhecer limites e transferir para um enunciado. As diferenças de exigência constam também das questões e rubricas dos bancos; o protótipo demonstra o motor e não calibra dificuldade automaticamente.

Com crianças pequenas, fichas, poucas alternativas, leitura e apontar. Com Construtor, ligação com tabelas e porcentagens usuais. Com Inventor, tabela e fator ensinados. Arquiteto compara critérios; Visionário e adulto explicitam modelos e limites. Essas adaptações não garantem desempenho pela idade.

## O que já existe e o que precisa de desenvolvimento

O repositório tem laboratórios L16 (dinheiro, compras e orçamento), L17 (juros, aportes, inflação, custos, fluxos e liquidez) e manipulação de peças no plano e no espaço. Os laboratórios já distinguem previsão, montagem, explicação e novo caso, com avaliação privada. Os quebra-cabeças de peças validam geometria; encaixar corretamente não demonstra automaticamente compreensão financeira.

Para integrar: conferir o contrato nativo de cada formato, reaproveitar controles adequados, adaptar os novos motores quando necessário, preservar identidade e histórico, validar respostas no servidor e manter soluções fora do bundle público de avaliação. Os limites de taxa e período dos motores existentes não devem ser contornados enviando valores inválidos; o laboratório L17, por exemplo, limita a taxa em seu schema. O protótipo local é independente e precisa de mapeamento explícito.

## Ajudas e revisão inteligente

Ajuda 1: destacar o dado ou a pergunta. Ajuda 2: oferecer uma representação da relação. Ajuda 3: mostrar outro exemplo resolvido. Depois, oferecer uma variação para verificar transferência. Registrar o apoio usado e não contar uma resposta após solução revelada como tentativa independente.

A prática deve alternar exemplos e problemas, recuperar conceitos após intervalos e misturar assuntos já ensinados em revisões posteriores. A regra de escolha do próximo estudo usa tópicos e tipos de erro, não tempo de tela, velocidade ou aparência de confiança. Nenhum recomendador adaptativo foi instalado na plataforma nesta entrega.

## Evidência e limites

O [guia do What Works Clearinghouse / IES](https://ies.ed.gov/ncee/wwc/PracticeGuide/1) recomenda combinar representações concretas e abstratas, explicações verbais e gráficos, exemplos resolvidos e problemas, além de recuperação e explicações profundas. São fundamentos para estas escolhas, não validação direta destes protótipos ou de um efeito específico em OLITEF.

A [revisão da Education Endowment Foundation](https://educationendowmentfoundation.org.uk/education-evidence/evidence-reviews/cognitive-science-approaches-in-the-classroom) ressalta a importância da implementação e lacunas entre idades, matérias e contextos. Por isso, observar estudantes antes de gravar ou publicar em lote continua necessário. O efeito de 3D sobre aprendizagem financeira não foi demonstrado por esta autoria. Cada recurso deve ser mantido pelo que ajuda a compreender.

## Contrato de acesso e de evidência

Botões e teclado equivalem ao arrasto; o adulto pode operar segundo a decisão. Instrução, legenda, leitura oral na produção, contraste e alternativa com objetos devem acompanhar a integração. O protótipo preserva montagem e anotações ao alternar seus dois casos, apenas enquanto a página permanece aberta. Não envia nem persiste registros. Participação, estado correto do modelo, questão final e explicação são evidências diferentes; texto preenchido não é compreensão automaticamente avaliada.
'''
    (BASE/'07-Experiencias-e-tecnologia.md').write_text(tech,encoding='utf-8')
    # Matriz rastreável entre ensino e autoria nova, sem inferir domínio dos alunos.
    coverage=[]
    for p,c in zip(PROFILES,courses):
        for l in c['lessons']:
            for a in l['parts']:
                row=dict(profile=p['slug'],concept=a['topic'],title=a['title'],videoPart=a['key'],source=a['source'],tiers={})
                for tier in ['basico','intermediario','avancado']:
                    lib=json.loads((BASE/'treinamento'/p['slug']/f'{tier}.json').read_text(encoding='utf-8'))
                    acts=[x for x in lib['activities'] if x['concept']==a['topic']]
                    row['tiers'][tier]=dict(activities=[x['key'] for x in acts],questionSteps=sum(len(x['questions']) for x in acts),experiences=[x['key'] for x in lib.get('experiences',[]) if x['key'].endswith('-'+{'precos':'ofertas','juros-compostos':'juros','inflacao':'cesta','risco':'liquidez','acoes':'contratos','orcamento':'orcamento'}.get(a['topic'],'NA'))])
                coverage.append(row)
    (BASE/'pesquisa/cobertura-autoral.json').write_text(json.dumps(coverage,ensure_ascii=False,indent=2),encoding='utf-8')
    lines=['# Cobertura e verificações','','## Escopo escrito','','9 cursos, 99 aulas originais e 198 partes; 127 posições de aula com os módulos adultos compartilhados. 21 bibliotecas, 1.476 questões/passos; 72 casos de formação de papéis; 120 experiências especificadas, 240 casos de motor; 5 simulados, 90 questões reservadas; desafio Faísca, 6 situações. As categorias não são somadas como se fossem todas questões independentes.','','## Cobertura por objetivo de vídeo','','Cada linha tem prática básica, intermediária e avançada. Os identificadores completos e as atividades relacionadas estão em `pesquisa/cobertura-autoral.json`. Cobertura editorial não demonstra domínio de quem estuda.','','| Perfil | Conceito | Parte de vídeo | Básico | Intermediário | Avançado |','|---|---|---|---:|---:|---:|']
    for r in coverage:lines.append('| '+r['profile']+' | '+r['title']+' | `'+r['videoPart']+'` | '+' | '.join(str(r['tiers'][t]['questionSteps']) for t in ['basico','intermediario','avancado'])+' |')
    lines+=['','## O que a revisão pode afirmar','','Os relatórios de `autoria/verificacao-final.json`, `autoria/visual-final/relatorio.json` e `autoria/qa-portal/relatorio.json` registram as verificações efetivamente executadas. Leia seus resultados e limites; a existência dos arquivos de autoria não equivale a validação de importação, gravação, publicação ou aprendizagem.','','As decisões sobre Anos Iniciais são as do estudo de fontes: estrutura e macrotemas oficiais confirmados, microtemas adaptados pedagogicamente por ausência de caderno público específico localizado. Atualizar a matriz quando surgir orientação granular oficial.']
    (BASE/'06-Cobertura-e-verificacao.md').write_text('\n'.join(lines),encoding='utf-8')
    readme='''# Educação financeira • Sistema Zero

Abra **COMECE-AQUI.html** para navegar no pacote: cursos, roteiros, bibliotecas, experiências, apostilas e avaliações.

São seis cursos infantojuvenis e três cursos para o público adulto: estudante adulto/EJA, pais e responsáveis e professores e educadores. O estudante adulto percorre uma preparação única até o Ensino Médio, sem seleção de série. Os outros dois cursos reutilizam a base financeira e acrescentam formação própria do papel.

As aulas serão todas em vídeo. Os arquivos `.roteiro.md` e `.elevenlabs.txt` têm falas integrais para produção; não são aulas em texto do aluno. As nove apostilas em Word e PDF são consulta opcional, diagramadas conforme o caderno visual do repositório.

As 21 bibliotecas contêm 1.476 questões e passos escritos, com soluções em arquivos separados. Os dois papéis adultos têm outros 72 estudos de caso. As 120 atividades experimentais especificadas têm 240 casos e seis motores funcionais numa prévia local. Há cinco simulados completos e desafio Faísca. OLITEF aparece na referência interna; o nome amigável é Educação financeira.

O portal é um navegador de revisão e produção, não uma publicação na plataforma. Os JSONs são fontes editoriais e precisam de adaptação e validação para importação nativa. Gravação, edição, escuta, ensaio com estudantes, integração e publicação ainda serão realizados.

Os Anos Iniciais incluem a estrutura e os macrotemas confirmados de 2027; o detalhamento dos microtemas é uma adaptação pedagógica, pois não foi localizado um caderno oficial público específico na consulta registrada. O objetivo de domínio completo orienta o treino, sem garantia de pontuação na prova.

Fontes e decisões: documentos 00 a 07. Inventário de URLs: `pesquisa/inventario.json`. Materiais originais fornecidos e cópias de PDFs oficiais não são redistribuídos no ZIP editorial. Rubricas, gabaritos e arquivos de autoria são para a equipe e não devem ser enviados ao player como soluções antes da tentativa.
'''
    (BASE/'README.md').write_text(readme,encoding='utf-8')
    licenses=BASE/'autoria/fontes';licenses.mkdir(exist_ok=True)
    for name in ['nunito','baloo2']:shutil.copy2(REPO/f'packages/studio/src/official-extensions/fonts/OFL-{name}.txt',licenses/f'OFL-{name}.txt')
    print('Projeto, três cursos adultos, bibliotecas, experiências e matriz consolidados.')

if __name__=='__main__':generate()

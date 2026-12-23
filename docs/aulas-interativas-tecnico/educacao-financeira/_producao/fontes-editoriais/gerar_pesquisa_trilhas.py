from pathlib import Path
import sys,json,collections,re,importlib.util
from conteudos import TOPICS
from perfis import PROFILES
sys.stdout.reconfigure(encoding='utf-8')
from projeto import BASE;from projeto import REPO
PESQ=BASE/'pesquisa';PLANS=BASE/'planejamento-bibliotecas';PLANS.mkdir(exist_ok=True)
SOURCES=json.loads((PESQ/'inventario.json').read_text(encoding='utf-8'));S={x['id']:x for x in SOURCES}
courses=json.loads((BASE/'autoria/cursos-compilados.json').read_text(encoding='utf-8'))

def link(s,label=None):return f"[{label or s}]({S[s]['url']})"

plan='''# Preparatório OLITEF • desenho das sete trilhas

Sistema Zero • 12 de dezembro de 2026

## A proposta

Cada trilha começa por um curso teórico gravado, com explicações completas e exemplos resolvidos. Depois vêm uma biblioteca básica, uma intermediária, uma avançada e um simulado, quando houver elegibilidade. A sequência dá uma direção; o estudante pode voltar à explicação quando a prática revelar uma dúvida.

O curso tem uma finalidade própria: construir o repertório necessário para interpretar as situações. As bibliotecas dão variedade, retomada e aplicação. O simulado observa a preparação em condições próximas da prova; sua correção vem depois da tentativa.

Uma pequena experiência dentro do curso entra apenas quando torna uma relação compreensível: separar o que saiu do que sobrou, visualizar uma meta, dividir um todo em partes iguais, acompanhar a base dos juros ou comparar prazos de resgate. Não há uma experiência obrigatória em toda aula. Nos adolescentes e adultos predominam explicações e exemplos resolvidos. As verificações breves têm devolutiva e não bloqueiam o percurso.

## Duas classificações independentes

Na apresentação ao aluno, o nome é **Educação financeira**, acompanhado de um título amigável para cada perfil. A referência OLITEF fica na curadoria, nos identificadores e na matriz interna. As bibliotecas aparecem como Educação financeira: Básico, Intermediário e Avançado; a avaliação final aparece como Simulado de educação financeira. As regras específicas da competição ficam nas orientações internas e no encaminhamento da escola, sem transformar o nome do curso numa marca de olimpíada.

| Classificação | O que organiza | Exemplo |
|---|---|---|
| Perfil pedagógico | Linguagem, apoios, repertório observado e forma de participação | Construtor: 9 a 10 anos |
| Dificuldade dentro da faixa | Relações que a tarefa exige e autonomia possível após o ensino | Básico, intermediário e avançado |
| Nível oficial da prova | Ano ou etapa de matrícula, conforme regulamento | Anos Iniciais: 3º a 5º; N1: 6º a 7º; N2: 8º a 9º; N3: Ensino Médio |

O avançado do Construtor aprofunda a análise própria dessa faixa; não é um curso do Ensino Médio antecipado. Leitura, rapidez, duração e necessidade de apoio motor não determinam por si a dificuldade do raciocínio financeiro. Idade orienta a apresentação; matrícula encaminha à prova; evidência observada orienta os apoios.

## Cursos e encaminhamento

| Perfil | Curso | Aulas | Encaminhamento |
|---|---|---:|---|
'''
for p,c in zip(PROFILES,courses):plan+=f"| {p['name']} • {p['ages']} | {p['title']} | {len(c['lessons'])} | {p['level']} |\n"
plan+='''
O Realizador foi incluído porque consta no guia fornecido. O nome aparece como proposto no próprio guia. Seu curso é formação financeira para adultos e pode apoiar estudantes da EJA; não presume que sejam pais ou professores. A faixa não equivale automaticamente ao Nível 3.

## A estrutura do curso

Cada aula reúne duas partes conceituais relacionadas. Cada parte tem objetivo, fala integral, exemplo resolvido, direção visual e referência editorial. O material de consulta reproduz a explicação. Na produção, números, grupos e linhas de tempo entram progressivamente; a pessoa não precisa ouvir uma explicação enquanto lê um texto longo diferente.

A carga de estudo será definida após gravação e ensaio. Como referência de produção, a soma das falas pode ser dividida por uma taxa de leitura de 120 a 150 palavras por minuto e acrescida dos intervalos visuais. Isso não define atenção, capacidade ou duração obrigatória por idade. Tempo de prática e apoio é individual.

O aluno pode responder por fala, desenho, demonstração, escrita ou comunicação assistida. O adulto pode ler ou operar o aparelho sem escolher a resposta. Para todos, é importante separar dificuldade de leitura, de cálculo, de compreensão do conceito e de operação.

## Práticas curtas dentro dos cursos

| Perfil | Relações que ganham uma experiência | Papel |
|---|---|---|
| Faísca | Saldo; meta visível; prazo de acesso | Dar suporte concreto à conversa teórica |
| Explorador | Saldo; metade/porcentagem; mudança da base dos juros; prazo | Mostrar relações que poderiam ficar abstratas |
| Construtor | Mudança da base dos juros; prazo de acesso | Preparar a comparação antes do cálculo mais formal |
| Inventor | Mudança da base dos juros | Conferir o sentido da tabela antes da fórmula |
| Arquiteto, Visionário, Realizador | Exemplos resolvidos e verificações breves | Priorizar compreensão e análise; outras experiências dependem das dúvidas observadas |

Não se pede dinheiro real, mesada, compra, conta bancária ou exposição de renda. A experiência de espera não mede caráter nem prevê sucesso futuro. Uma criança não assume responsabilidade pelo sustento da família. Solidariedade pode aparecer como escolha contextual, inclusive de tempo e cuidado, sem doação obrigatória.

## As três bibliotecas por faixa

| Biblioteca | Tipo de exigência | Exemplo no mesmo assunto |
|---|---|---|
| Básica | Reconhecer, representar e resolver uma relação já demonstrada, com apoio disponível | Identificar entradas e saídas e encontrar o saldo de uma situação simples |
| Intermediária | Selecionar informação e aplicar a relação em outra situação, comparando alternativas | Rever o orçamento quando uma despesa muda e explicar a escolha |
| Avançada | Combinar relações ensinadas, justificar por critérios e reconhecer limites | Comparar planos com preço, prazo e imprevisto, sem usar recurso futuro antes de recebê-lo |

Os três conjuntos retomam os três macrotemas em profundidade apropriada. Não reservar renda fixa ou variável apenas para o avançado. Avançar não significa apenas aumentar números, reduzir apoio de leitura ou acrescentar exercícios iguais. Na apresentação, manter os nomes amigáveis; o vínculo com a OLITEF é metadado interno.

Uma composição editorial inicial pode usar seis núcleos em cada biblioteca: dinheiro e instituições; consumo e orçamento; matemática financeira; economia; renda fixa; renda variável. Nos pequenos, esses núcleos aparecem em histórias e escolhas concretas. Nos maiores, incluem cálculo, comparação e limites do modelo. A proporção de tempo do curso depende da necessidade de ensino; não precisa copiar a proporção de questões da prova.

## Simulado e revisão

Nos Anos Iniciais, o simulado proposto acompanha 15 questões, sendo 8 de educação financeira básica, 5 de renda fixa e 2 de renda variável. Nos níveis 1 a 3, acompanha 20, distribuídas em 10, 8 e 2. São modelos editoriais para futura autoria, não provas oficiais novas.

Nos Anos Iniciais, a distribuição de dificuldade é: MA01 com 4 fáceis, 2 médias e 2 difíceis; MA02 com 3 fáceis, 1 média e 1 difícil; MA03 com 2 fáceis. Nos demais níveis: MA01 com 5 fáceis, 3 médias e 2 difíceis; MA02 com 3 fáceis, 3 médias e 2 difíceis; MA03 com 2 fáceis. O tempo máximo oficial é de 90 ou 100 minutos, respectivamente. Durante o estudo, pausas e consulta continuam disponíveis; a simulação das condições é uma etapa identificada.

O simulado inclui cinco alternativas e uma correta. A prova não permite calculadora ou consulta. Para estudantes do 3º ano, o regulamento permite leitura em voz alta pelo aplicador, sem dicas ou interpretação adicional. Necessidades de acesso e condições de participação precisam ser combinadas com a escola. O simulado não deve retirar apoios de acesso autorizados.

As famílias de questões de avaliação ficam separadas das usadas para treino. O banco local chamado avaliação formativa contém 12 itens por nível, e não equivale sozinho ao modelo oficial de 20 questões. É possível usá-lo formativamente; para simulado completo, é necessário compor e revisar outro conjunto. Faísca encerra com desafio de compreensão, sem nota ou formato de competição. Explorador ainda no 2º ano também pode continuar na iniciação sem simulado oficial.

Depois da tentativa, registrar: assunto, tipo de erro, explicação, apoio usado e uma nova aplicação. Classificar um erro como leitura, cálculo, modelo, conceito ou interpretação da alternativa é mais útil do que repetir uma pontuação. Um acerto isolado pode ter sido palpite. Pedir uma explicação ou variação ajuda a conferir.

## Encaminhamento e acompanhamento

Antes do curso, observar uma situação pequena: reconhecer uma entrada, comparar dois preços ou indicar o que sobra. Essa conversa pode acontecer na apresentação ou com o apoio familiar, sem colocar um teste bloqueador antes do primeiro item da trilha.

Durante o curso, manter marcadores de retomada e consulta opcional. Nas bibliotecas, usar as evidências para sugerir uma atividade seguinte e uma revisão específica. Critério editorial sugerido para avançar: resolver duas variações de famílias diferentes e explicar uma delas com o apoio registrado. Esse critério é uma proposta de acompanhamento, não requisito oficial ou regra já implantada.

O progresso pode ser registrado em cinco campos: objetivo; situação e dados; apoio; ação ou justificativa observada; próximo passo. Registrar prática e observação separadamente de tempo de vídeo. Compreensão, leitura e operação não se fundem numa única nota de capacidade.

## Organização editorial proposta

Chaves sugeridas: `olitef-{faixa}-fundamentos`, `olitef-{faixa}-basico`, `olitef-{faixa}-intermediario`, `olitef-{faixa}-avancado` e `olitef-{faixa}-simulado`. Para Faísca, usar `desafio-final` no lugar de simulado. Essas chaves identificam a proposta; não são recursos publicados nem substituem identificadores existentes.

Manter em cada atividade: faixa pedagógica; dificuldade na faixa; macrotema; conceito; ano de prova compatível quando aplicável; pré-requisitos; apoios; família do problema; tipo de evidência; posição na trilha e referência editorial. A mesma faixa pode conter pessoas de séries diferentes; a escolha de simulado confirma a matrícula.

Os roteiros não dependem de novas interfaces, compras, programação de jogos ou montagem no Estúdio. Experiências propostas podem usar os formatos de atividade disponíveis, desde que preservem o objetivo, a alternativa de acesso e a devolutiva descritos. A implementação deve conferir o contrato real do formato escolhido.

## O que está pronto e o que vem depois

Estão preparados os sete cursos em texto integral, os roteiros de produção e falas por aula, a matriz de conteúdos, o estudo das fontes e a proposta de reorganização das bibliotecas com identificadores reais. As propostas de experiências são especificações pedagógicas, acompanhadas de uma alternativa com objetos ou imagens; não são recursos interativos implementados.

Gravação, edição, escuta dos áudios, ensaio com alunos, autoria das lacunas das bibliotecas, composição dos simulados completos e publicação na plataforma são etapas posteriores. Este pacote não altera o aplicativo nem publica trilhas. O relatório de bibliotecas distingue reaproveitamento, adaptação e conteúdo a criar.
'''
plan+='\n**Fonte das regras de prova:** '+link('S01','Regulamento oficial 2027, seções6 a 7')+'.\n'
(BASE/'00-Projeto-pedagogico.md').write_text(plan,encoding='utf-8')

report='''# Estudo das fontes e decisões pedagógicas

Sistema Zero • consulta e extração em 12 de dezembro de 2026

## O conjunto estudado

A pesquisa reuniu os cadernos dos estudantes de 2026 dos níveis 1, 2 e 3; as provas e gabaritos de 2024 e 2025 dos três níveis; os três simulados oficiais de 2025; o regulamento de 2027 e a comparação com o de 2026. O caderno dos professores de 2024 foi consultado como referência de explicação e mediação, sem transferir suas regras antigas para a edição nova. Os gabaritos de 2026 foram conferidos como gabaritos, sem inventar os enunciados ausentes.

O PDF complementar fornecido foi lido integralmente: 49 páginas. O guia pedagógico é amplo e contém anexos curriculares. A leitura para esta tarefa priorizou a orientação de uso, os sete perfis, Matemática, leitura/comunicação, competências cognitivas, socioemocionais e condições de apoio relevantes ao ensino financeiro. Não se atribui ao guia uma organização de cursos que ele próprio deixa para decisão posterior.

O inventário em `pesquisa/inventario.json` registra URL, número de páginas e hash dos PDFs obtidos. Há arquivos de premiação e notas de corte no mesmo acervo, mas eles não fundamentam o conteúdo do curso. Os arquivos extraídos ficam preservados para consulta e não são distribuídos como conteúdo autoral do Sistema Zero.

## O que é confirmado para 2027

O regulamento inclui estudantes do 3º ao 5º ano num nível novo, além de N1, N2 e N3. Mantém os macrotemas educação financeira básica, renda fixa e renda variável. O novo nível tem 15 questões; os demais têm 20. O detalhamento de número, dificuldades e condições está no projeto pedagógico.

**Limite da evidência:** não foi localizado no acervo público consultado um caderno específico de 2027 dos Anos Iniciais ou uma tabela oficial detalhada de microtemas por 3º, 4º e 5º ano. O conteúdo dessas faixas neste pacote é uma proposta pedagógica conservadora baseada nos macrotemas confirmados e nos materiais oficiais disponíveis, ajustada ao guia. Não se apresenta essa adaptação como programa detalhado já publicado pela organização. A conferência deve ser refeita quando esse material específico aparecer.

## O que os cadernos e provas revelam

Os três cadernos de 2026 compartilham os mesmos grandes conceitos. Varia a aproximação com a vida e há seções narrativas e de empreendedorismo. Não seria fiel afirmar que renda variável só é assunto do Ensino Médio ou que o N1 trata apenas de orçamento. As provas N1 de 2024 a 2025 incluem juros, economia, produtos financeiros e riscos.

O conteúdo foi desdobrado em 28 unidades autorais: dinheiro; pagamentos e instituições; necessidades; orçamento; preços; metas; porcentagem; descontos; juros simples; juros compostos; crédito; inflação; Selic; PIB; poupar; riscos; renda fixa; indexadores; poupança; títulos públicos; emissores; garantias; ações; bolsa e fundos; retorno real; valor no tempo; ofertas digitais; leitura de prova. Retorno real e equivalência temporal são aprofundamentos explicitamente identificados; não se convertem em exigência formal para todos os pequenos.

As questões mudam a operação pedida: algumas exigem reconhecer uma instituição; outras calcular, ordenar, comparar afirmações ou escolher segundo objetivo e prazo. Por isso o curso explica critérios, e as bibliotecas precisam variar famílias de problema. A matriz de questões usa referências, sem reproduzir os enunciados oficiais ou treinar apenas a letra do gabarito.

## Leitura crítica do PDF complementar

| Páginas do PDF | Contribuição aproveitada | Tratamento no curso |
|---|---|---|
| 6 a 10 | Dinheiro em situações concretas; representação de recursos limitados | Histórias e fichas fictícias; sem mesada obrigatória ou compra real |
| 11 a 16 | Desejos, necessidades e objetivos visíveis | Contexto e finalidade; sem moralizar desejos ou avaliar a espera como traço da criança |
| 18 a 20 | Compartilhamento de recursos, tempo e cuidado | Possibilidade contextual, sem doação obrigatória ou exposição familiar |
| 21 a 25 | Meta de poupança e progresso visível | Corrigir exemplo numérico e separar aporte de rendimento |
| 26 a 31 | Organizar orçamento com representações | Usar dados fictícios; apoio antes de exigir; não pedir contas reais da família |
| 32 a 34 | Reconhecer compras por impulso | Comparar escolhas sem transformar recompensa familiar em retorno de investimento |
| 36 a 39 | Reserva para imprevistos | Relação entre finalidade e acesso; sem transferir despesas essenciais para a criança |
| 40 a 46 | Pressão social e compras digitais | Situações fictícias e critérios; não dar cartão nem pedir cadastro para praticar |
| 47 a 49 | Reconhecer serviços bancários e dados pessoais | Adaptar ao Brasil e distinguir conta, pagamento, produto e proteção |

Na página22, o texto afirma que um dólar por semana dos oito aos dezesseis anos supera três mil dólares. Sem rendimento e sem outros aportes, 1 × 52 × 8 = 416 dólares. A quantia declarada não decorre dos dados. O curso substitui por contas verificáveis e explicita quando há rendimento.

As páginas3 e14 fazem afirmações amplas sobre hábitos aos sete anos e resultados futuros de crianças que esperam recompensas. O material não oferece ali suporte suficiente para transformá-las em diagnósticos ou promessas. O curso não as reproduz. O guia de perfis orienta observar condições, apoios e ações e evita aniversário como teste de capacidade. A espera não é usada como prova de maturidade, sucesso futuro ou valor pessoal.

Há ainda uma inconsistência de recorte: o sumário apresenta a Parte III como 13+, enquanto a abertura da parte na página35 diz 16+. As faixas do curso vêm do guia do Sistema Zero, não desse recorte. A autoria e a instituição responsável pelo PDF não foram identificadas com segurança na capa ou nos metadados; o arquivo é citado pelo título e pelo caminho fornecido, sem atribuição inventada.

## Ajustes de precisão no conteúdo financeiro

- Separar Pix, dinheiro e saldo; o Pix é meio/sistema de pagamento, não fonte de renda ou produto de investimento.
- Explicar a história da moeda sem uma sequência universal obrigatória de escambo, sal, metal e Pix. A associação histórica do sal não prova que foi o primeiro dinheiro de todas as sociedades.
- Na conta de dividir um valor, explicitar o número total de pessoas. O caderno N1 tem um exemplo de pizza cuja redação menciona a pessoa e três amigos, mas a conta divide por três; o curso usa quantidade inequívoca.
- Definir PIB com bens e serviços finais e mencionar os limites do indicador. Não afirmar que crescimento sempre melhora igualmente a vida de todas as famílias.
- Usar inflação como nível geral de preços, não alta isolada de um produto. Diferenciar nominal, líquido e real e verificar os períodos.
- Compor inflação e taxa real por fatores quando a pergunta pede valor exato. A soma das taxas é uma aproximação.
- Interpretar porcentagem do CDI sem tratá-la como porcentagem direta do capital e identificar a conta simplificada de um período.
- A regra da poupança depende do cenário e da data dos depósitos. Não declarar pagamento diário ao cliente como se fosse a data de aniversário.
- Renda fixa pode ter risco de crédito, de mercado e de liquidez. Regra prefixada não impede oscilação em venda antecipada.
- A garantia do FGC tem produtos elegíveis e limites por instituição/conglomerado, além de teto global. Não é um limite separado por produto ou proteção contra qualquer perda.
- Cooperativas têm FGCoop. RDC e RDB são instrumentos diferentes. Não atribuir ao FGC a proteção de qualquer ativo vendido num aplicativo de banco.
- Educa+ e RendA+ têm pagamentos por períodos definidos, com devolução do investimento e rendimentos. Não são renda perpétua nem garantia de vaga em instituição de ensino.
- Incluir Tesouro Reserva, já presente no caderno de 2026, distinguindo suas condições das de Tesouro Selic e dos demais títulos.
- Dividendos e rendimentos de fundos não são fixos e garantidos. ETF e BDR precisam ser analisados pelos ativos subjacentes; existem ETFs de renda fixa.

## Fontes técnicas de conferência

- [Banco Central: remuneração dos depósitos de poupança](https://www.bcb.gov.br/estatisticas/remuneradepositospoupanca).
- [FGC: sobre a garantia](https://www.fgc.org.br/pt-br/sobre-garantia-fgc).
- [Tesouro Direto: Tesouro Reserva](https://www.tesourodireto.com.br/tesouro-reserva).
- [Tesouro Nacional: lançamento do Tesouro Reserva](https://www.gov.br/tesouronacional/pt-br/noticias/tesouro-nacional-b3-e-bb-lancam-tesouro-reserva-com-operacao-24h-nos-7-dias-da-semana).
- [CVM/Portal do Investidor: fundos de índice](https://www.gov.br/investidor/pt-br/investir/tipos-de-investimentos/etfs).

As taxas dos exemplos são hipotéticas, não cotações. Detalhes operacionais devem ser conferidos novamente antes da gravação e da publicação.

## Fontes oficiais consultadas

'''
labels={'S01':'Regulamento OLITEF2027','S02':'Regulamento OLITEF2026','S06':'Prova2024 N1 e gabarito','S07':'Prova2024 N2 e gabarito','S08':'Prova2024 N3 e gabarito','S10':'Simulado2025 N1','S11':'Simulado2025 N2','S12':'Simulado2025 N3','S13':'Caderno2026 N1','S14':'Caderno2026 N2','S15':'Caderno2026 N3','S16':'Prova2025 N1 e gabarito','S17':'Prova2025 N2 e gabarito','S18':'Prova2025 N3 e gabarito','S19':'Gabaritos2026, sem enunciados','S21':'Caderno dos professores2024, referência histórica'}
for k,label in labels.items():report+=f"- {k}: {link(k,label)} • {S[k]['pages']} páginas.\n"
report+='''
Fontes locais fornecidas:

- `C:/Users/tocha/Downloads/735139218-Financial-Education-for-Kids.pdf`: Financial Education for Kids, 49 páginas; sem atribuição autoral segura identificada.
- `C:/Users/tocha/Downloads/Guia_Perfis_Pedagogicos_Sistema_Zero (1).docx`: guia de perfis, edição de6 de dezembro de2026.

Referências do projeto consultadas: diretrizes pedagógicas e de voz das aulas; roteiro e módulos do curso para pais Transformando o vilão em aliado; catálogo, classificações e trilhas da Missão Saber. A decisão do usuário de priorizar curso teórico e separar bibliotecas prevalece sobre o formato de montagem de jogos.
'''
(BASE/'01-Estudo-das-fontes.md').write_text(report,encoding='utf-8')

matrix='''# Matriz de conteúdos por perfil e nível

Sistema Zero • 12 de dezembro de 2026

## Como ler

A coluna oficial informa a família do conteúdo encontrada nos materiais publicados, não uma lista detalhada de 2027 dos Anos Iniciais. Para esse novo nível, o vínculo oficial confirmado é com os três macrotemas. A seleção e profundidade por perfil abaixo são propostas pedagógicas do Sistema Zero.

Faísca trabalha uma base anterior à participação usual. Explorador e Construtor usam representações concretas e reconhecimento de função; a passagem para cálculo depende de ensino e observação. Inventor, Arquiteto e Visionário cobrem os três macrotemas dos respectivos níveis escolares usuais. Realizador usa linguagem adulta e define o encaminhamento escolar separadamente.

## Cobertura das partes do curso

| Unidade | Referência de conteúdo | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
|---|---|---|---|---|---|---|---|---|
'''
for key,t in TOPICS.items():
    locations=[]
    for p,c in zip(PROFILES,courses):
        hits=[f"A{x+1:02d}/P{y+1}" for x,l in enumerate(c['lessons']) for y,a in enumerate(l['parts']) if a['topic']==key]
        locations.append(', '.join(hits) or 'Base posterior')
    matrix+=f"| {t['title']} | {t['macro']} | "+' | '.join(locations)+' |\n'
matrix+='''
## Exigência por faixa

| Perfil | Representação principal | Uma evidência financeira | Apoio preservado |
|---|---|---|---|
| Faísca | Objetos, histórias e escolhas visuais | Aponta o que ficou depois de uma troca | Adulto lê e pode operar seguindo a decisão |
| Explorador | Imagem, áudio, quantidades e sequências curtas | Compara duas condições visíveis e explica uma escolha | Leitura compartilhada, contagem e exemplo visível |
| Construtor | Tabelas pequenas, dinheiro e porcentagens usuais | Confere preço, saldo ou prazo e revisa um plano | Uma representação por vez e consulta ao exemplo |
| Inventor | Tabela, fatores e expressões ensinadas | Distingue capital, juros, montante e tipo de risco | Bases retomadas com linguagem juvenil |
| Arquiteto | Comparação de cenários e mudança de base | Justifica alternativa por dados e indica contraexemplo | Modelo de justificativa e representação concreta |
| Visionário | Modelos, fluxos e hipóteses | Integra custo, retorno real, prazo e risco | Consulta, síntese e retomada de fundamentos |
| Realizador | Caso relevante, modelo e revisão | Aplica critério e reconhece limite numa situação nova | Propósito negociado e alternativas de comunicação |

## Vínculos curriculares de apoio

O guia relaciona Matemática à progressão de números e operações, dinheiro, frações, porcentagens, relações, dados e modelos. Exemplos de consulta: EF03MA24 (equivalência de valores monetários), EF04MA25 (compra, venda, troco e desconto), EF05MA06 (porcentagens usuais), EF06MA13 e EF07MA02 (porcentagens), EF09MA05 (percentuais sucessivos), EM13MAT203 e EM13MAT303 (recursos de planejamento e comparação de juros simples e compostos). Os códigos foram conferidos no anexo do guia e no catálogo curricular do projeto. São vínculos parciais: concluir um curso não demonstra automaticamente toda a habilidade.

Separar o acesso ao enunciado do conceito avaliado. Apoio à leitura pode manter íntegro o raciocínio financeiro. Não usar quietude, contato visual, rapidez ou ausência de frustração como prova de competência. A exigência passa a crescer por relações e condições, não apenas por números maiores.
'''
(BASE/'02-Matriz-de-conteudos.md').write_text(matrix,encoding='utf-8')

# Catálogo real: referências, faixas e dificuldade da curadoria, sem soluções.
ACERVO=REPO/'docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/acervo'
idx=json.loads((ACERVO/'indice.json').read_text(encoding='utf-8'))
finance_skills={'precos','orcamento','orcamento-n2','porcentagem','porcentagem-n2','juros','inflacao','investimentos','renda-fixa','renda-variavel','equivalencia-temporal','modelos-financeiros','cenarios'}
units=[];mixed=[]
for f in sorted((REPO/'docs/aulas-interativas').glob('*/bibliotecas/missao-saber/missao-saber-acervo-*.json')):
    data=json.loads(f.read_text(encoding='utf-8'))
    for a in data['activities']:
        content=a['content'];learning=content.get('learning',{});skills=learning.get('skillKeys',[])
        if not finance_skills.intersection(skills):continue
        record=content.get('record',{});cl=record.get('pedagogicalClassifications',[])
        for classification in cl:
            row=dict(key=a['key'],sourceNamespace=a['sourceNamespace'],title=content['title'],sourceFile=str(f.relative_to(REPO)).replace('\\','/'),sourceLibrary=data['key'],skills=skills,classification=classification,sourceKind=learning.get('sourceKind'),prerequisites=learning.get('prerequisiteKeys',[]))
            difficulty=classification.get('difficulty',{})
            row['band']=classification['ageBand'];row['from']=difficulty.get('from');row['to']=difficulty.get('to')
            units.append(row)

levels={'basic':'basico','intermediate':'intermediario','advanced':'avancado'}
stats={};plans=[]
for p in PROFILES:
    stats[p['slug']]={}
    for src,dest in levels.items():
        rows=[u for u in units if u['band']==p['slug'] and u['from']==src and u['to']==src and u['classification'].get('status')=='reviewed']
        stats[p['slug']][dest]=len(rows)
        topics=list(dict.fromkeys(a['topic'] for c in courses if c['profile']==p['slug'] for l in c['lessons'] for a in l['parts']))
        friendly={'basico':'Básico','intermediario':'Intermediário','avancado':'Avançado'}[dest]
        allocation=dict(schemaVersion=1,key=f"olitef-{p['slug']}-{dest}",title=f"Educação financeira • {p['name']} • {friendly}",internalAlignment='OLITEF2027',state='proposta-editorial-sem-publicacao',ageBand=p['slug'],difficultyWithinBand=src,examLevelDeterminedBy='matricula-escolar',existingActivityReferences=rows,coverageTopics=topics,gapsNeedAuthoring=['dinheiro e sistema financeiro','Selic e PIB','produtos e garantias em profundidade própria da faixa'],note='A presença na curadoria não confirma disponibilidade publicada nem cobertura integral. Revisar os itens e sua relação com o curso antes de importar; fontes com soluções não são conteúdo público.')
        if not rows:allocation['authoringState']='sem-atividade-financeira-ja-curada-para-este-recorte'
        else:allocation['authoringState']='reaproveitamento-parcial-e-complementacao'
        (PLANS/f"olitef-{p['slug']}-{dest}.json").write_text(json.dumps(allocation,ensure_ascii=False,indent=2),encoding='utf-8');plans.append(allocation)
mixed=[u for u in units if u['from']!=u['to']]
(PLANS/'atividades-com-faixa-de-dificuldade.json').write_text(json.dumps(mixed,ensure_ascii=False,indent=2),encoding='utf-8')
(PLANS/'indice.json').write_text(json.dumps(dict(state='proposta-editorial-sem-publicacao',counts=stats,source=idx['source'],proposedLibraries=[p['key'] for p in plans],mixedDifficultyCount=len(mixed)),ensure_ascii=False,indent=2),encoding='utf-8')

biblio='''# Integração das bibliotecas às trilhas

Sistema Zero • inventário local de12 de dezembro de2026

## O que foi encontrado

O catálogo consultado fica em `docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/acervo/`. A captura declara origem em8 de dezembro de2026. Os arquivos são editoriais; sua presença não confirma que a atividade está publicada e acessível na conta do aluno.

Foram examinados as trilhas existentes, as referências das atividades e suas classificações pedagógicas. A seleção abaixo reúne habilidades diretamente relacionadas ao preparatório. Não inclui toda atividade de Matemática como se fosse conteúdo financeiro. Frações, proporção e leitura de dados podem entrar como apoio após seleção específica.

A dificuldade foi lida de `pedagogicalClassifications`, por faixa e tema. Não foi deduzida do sufixo numérico, do ano escolar, da extensão ou da necessidade de leitura. Atividades com intervalo de dificuldade ficam separadas para decidir se são divididas ou mantidas num único destino com justificativa.

## Quantidades já classificadas por recorte

Estes números contam referências editoriais de atividades/unidades, incluindo retomadas e investigações quando presentes, não questões individuais, bibliotecas publicadas ou cobertura completa.

| Faixa | Básico | Intermediário | Avançado |
|---|---:|---:|---:|
'''
for p in PROFILES:
    d=stats[p['slug']];biblio+=f"| {p['name']} | {d['basico']} | {d['intermediario']} | {d['avancado']} |\n"
biblio+=f"\nHá ainda {len(mixed)} referências com intervalo de dificuldade, separadas no arquivo de consulta. Elas não foram duplicadas silenciosamente entre bibliotecas.\n"
biblio+='''
## Três lacunas importantes das trilhas atuais

`olitef-n1` aponta para frações, porcentagem, preços, orçamento e probabilidade. A prova N1 também exige economia e investimentos. O curso cobre esses conceitos, mas a prática precisa ser ampliada; não basta renomear a trilha existente.

`olitef-n2` aponta para proporção, porcentagem-n2, juros, orçamento-n2, inflação e investimentos. Há base de comparação, mas é necessário conferir cobertura de instituições, produtos e garantias, que não se comprova apenas pelo nome investimentos.

`olitef-n3` aponta para modelos-financeiros, equivalência-temporal, renda-fixa, renda-variável e cenários. Há material diretamente relacionado, mas ainda é preciso ligar atividades às explicações e conferir economia e Sistema Financeiro Nacional. Uma trilha mais formal não substitui automaticamente retomada de base.

## Destino sugerido

Os 21 arquivos JSON em `planejamento-bibliotecas/` propõem uma biblioteca por faixa e dificuldade e preservam namespace, key, arquivo de origem e classificação das referências existentes. Não contêm gabaritos nem importam ou publicam atividade. Faísca e Realizador não têm recorte financeiro já curado encontrado nessa seleção; zero não significa impossibilidade de aprender nem ausência de qualquer material útil no projeto.

Explorador e Construtor também precisam de autoria financeira própria. Não se deve mover atividades de Inventor, Arquiteto ou Visionário apenas trocando o rótulo da faixa. Primeiro ajustar representação, linguagem, pré-requisitos, apoios e critérios e depois fazer uma nova classificação.

## Matriz de autoria para completar cada biblioteca

| Assunto | Básico | Intermediário | Avançado |
|---|---|---|---|
| Dinheiro e instituições | Relacionar dinheiro, pagamento e serviço | Escolher a instituição por uma necessidade | Comparar afirmações e identificar informação ausente |
| Orçamento e escolhas | Representar uma entrada e uma saída | Rever o saldo após uma mudança | Comparar planos com restrições e justificar |
| Preços e metas | Comparar quantidades equivalentes | Incluir condição de oferta e prazo | Combinar custo, objetivo e alteração de cenário |
| Matemática financeira | Reconhecer parte, capital e acréscimo | Aplicar a relação ensinada em nova situação | Combinar relações e conferir a base e o período |
| Economia | Distinguir preços, juros e produção | Relacionar um indicador ao caso | Avaliar o limite de uma conclusão |
| Renda fixa | Identificar emissor e regra | Relacionar produto a prazo e acesso | Comparar risco, retorno e proteção no cenário |
| Renda variável | Distinguir participação e dívida | Comparar oscilação e fluxos | Analisar cenário sem prometer ganho ou extrapolar passado |

Nos pequenos, relação financeira avançada pode ser uma comparação com uma condição nova e justificativa oral, não uma fórmula com taxas. Em adultos, o básico mantém o respeito e pode usar fatos cotidianos sem pressupor escolaridade. Cada tarefa nova deve ensinar suas operações antes de avaliar a relação.

Para iniciar a composição, propor pelo menos duas famílias diferentes por núcleo e por dificuldade; a quantidade final depende da variedade e da cobertura, não de uma meta uniforme de exercícios. Separar famílias reservadas de avaliação das usadas no treino. A expansão para os níveis não exige retirar apoio de acesso.

## Referências entre partes do curso e prática existente

| Parte conceitual | Referências reais candidatas | Tratamento |
|---|---|---|
'''
for k,t in TOPICS.items():
    refs=t['libraries'];biblio+=f"| {t['title']} | "+(', '.join(f'`{x}`' for x in refs) if refs else 'Autoria dedicada a completar')+' | Conferir faixa, dificuldade e pré-requisito antes de vincular |\n'
biblio+='''
Uma referência pode cobrir apenas parte da explicação. A relação acima é candidata, não equivalência automática de objetivo. O arquivo JSON de cada recorte permite conferir a localização e a classificação atual. Uma atividade já acessível em outra biblioteca deve conservar identidade e histórico quando houver suporte a referência; cópia com novo rótulo não é uma reorganização suficiente.

## Etapas para implantação posterior

- Conferir quais referências estão publicadas, disponíveis à audiência e cobertas pela licença da trilha.
- Revisar a aderência entre cada questão, o perfil e o objetivo do curso; validar as soluções e as devolutivas.
- Autorizar as adaptações e criar as lacunas de conteúdo; classificar novamente o material alterado.
- Compor as três bibliotecas por faixa, sem misturar atividade reservada de avaliação ao treino.
- Criar um simulado por nível escolar elegível; variar famílias e conferir distribuição e regras.
- Ensaiar com participantes das faixas, registrar barreiras de acesso e compreensão e revisar antes de publicar.

Estas etapas não foram executadas no aplicativo. O pacote contém a curadoria proposta e os cursos; não declara as lacunas como atividades prontas.
'''
(BASE/'03-Bibliotecas-e-trilhas.md').write_text(biblio,encoding='utf-8')

# Indexação temática das165 questões oficiais sem reproduzir seus enunciados.
qmap={
'S06':['juros-compostos','selic','necessidades','pagamentos','juros-compostos','titulos-publicos','orcamento','metas','titulos-publicos','cdb','garantias','risco','risco','bolsa','bolsa'],
'S07':['necessidades','dinheiro','necessidades','pagamentos','pagamentos','juros-compostos','metas','orcamento','renda-fixa','titulos-publicos','renda-fixa','titulos-publicos','indexadores','bolsa','bolsa'],
'S08':['orcamento','necessidades','pagamentos','juros-compostos','metas','juros-compostos','inflacao','titulos-publicos','selic','risco','indexadores','garantias','bolsa','bolsa'],
'S10':['precos','inflacao','orcamento','dinheiro','pagamentos','credito','pib','orcamento','porcentagem','inflacao','renda-fixa','risco','risco','cdb','garantias','titulos-publicos','indexadores','cdb','renda-fixa','acoes'],
'S11':['pagamentos','descontos','pagamentos','porcentagem','metas','descontos','juros-compostos','necessidades','orcamento','pagamentos','cdb','digital','risco','digital','risco','titulos-publicos','valor-tempo','garantias','risco','bolsa'],
'S12':['selic','credito','poupar','credito','credito','metas','pib','credito','selic','pib','titulos-publicos','poupanca','titulos-publicos','renda-fixa','titulos-publicos','titulos-publicos','risco','risco','bolsa','bolsa'],
'S16':['dinheiro','pagamentos','metas','selic','orcamento','precos','juros-compostos','metas','pib','pagamentos','titulos-publicos','poupar','garantias','risco','renda-fixa','poupanca','inflacao','risco','bolsa','acoes'],
'S17':['necessidades','precos','pagamentos','credito','selic','descontos','juros-compostos','inflacao','pib','pagamentos','renda-fixa','risco','risco','indexadores','cdb','garantias','indexadores','risco','bolsa','bolsa'],
'S18':['juros-compostos','pagamentos','necessidades','metas','orcamento','descontos','pib','pib','metas','metas','renda-fixa','indexadores','titulos-publicos','poupanca','indexadores','pagamentos','indexadores','cdb','bolsa','bolsa']}
# A ordem real emS08 é Q06 meta, Q07 juros e Q08 inflação.
qmap['S08']=['orcamento','necessidades','pagamentos','juros-compostos','metas','metas','juros-compostos','inflacao','titulos-publicos','selic','risco','indexadores','garantias','bolsa','bolsa']
exam_report='''# Mapa de questões oficiais e diagnóstico de cobertura

As referências abaixo apontam o assunto principal de cada questão nas provas2024 a 2025 e simulados2025. São165 referências. Uma questão pode envolver vários conteúdos; o índice escolhe um destino de retomada e não substitui sua leitura. Não foram reproduzidos enunciados ou alternativas.

O mapa é útil para a autoria e para localizar exemplos oficiais depois do ensino. Não é uma lista de questões a expor antes de um simulado reservado nem uma previsão da prova de2027.
'''
question_rows=[]
for sid,keys in qmap.items():
    expected=15 if sid in ['S06','S07','S08'] else 20
    assert len(keys)==expected,(sid,len(keys))
    t=(PESQ/'oficiais'/f'{sid}.txt').read_text(encoding='utf-8')
    answers={int(q):a for q,a in re.findall(r'Questão\s+(\d{2})\s*[\u2013-]\s*Alternativa\s+([A-E])',t)}
    assert len(answers)==expected,(sid,len(answers))
    exam_report+=f"\n## {labels[sid]}\n\nFonte: {link(sid,labels[sid])}.\n\n| Questão | Unidade de retomada | Gabarito publicado |\n|---|---|---|\n"
    for n,k in enumerate(keys,1):
        exam_report+=f"| {n:02d} | {k} | {answers[n]} |\n"
        question_rows.append(dict(sourceId=sid,question=n,topic=k,publishedAnswer=answers[n],sourceUrl=S[sid]['url']))
exam_report+='''
## Cuidados ao usar exemplos históricos

Questões históricas podem usar simplificações, dados de época ou alternativas cuja comparação depende de hipóteses. Ao explicar, separar o gabarito publicado da generalização para a vida real. Exemplos: proteção do FGC depende de produto e limites; percentual do CDI e equivalência temporal precisam de modelo; um retorno passado não é garantido; mais liquidez não define todos os riscos.

Na prova2024 N1 Q05 e N2 Q06, a redação das lacunas e a descrição das alternativas merecem atenção à ordem dos nomes. Ensinar qual regime usa base constante e qual atualiza a base, em vez de decorar a posição da letra. Nos exemplos com gráficos ou tabelas, consultar o PDF original, porque a extração textual não conserva todas as informações visuais.

Os gabaritos de2026 disponíveis no acervo não foram convertidos em questões reconstruídas. Sem enunciado, a letra não informa o conteúdo avaliado. Não foram usados para inventar tendência de cobrança.
'''
(BASE/'04-Mapa-das-questoes-oficiais.md').write_text(exam_report,encoding='utf-8')
(PESQ/'mapa-questoes.json').write_text(json.dumps(question_rows,ensure_ascii=False,indent=2),encoding='utf-8')
print('Documentos de estudo e proposta gerados.',len(plans),'bibliotecas propostas;',len(question_rows),'questões indexadas.')

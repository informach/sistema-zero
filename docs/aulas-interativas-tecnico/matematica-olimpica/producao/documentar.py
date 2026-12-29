"""Índices de navegação, percursos e vínculo explícito entre programa e ensino."""
from pathlib import Path
import json,csv,collections
from gerar_conteudo import ROOT,BASE,COMMON,BANDS,folder,dump,write
from didatica import PROFILES

PROGRAM={
 'P':[
 ('Contagem, ordenação e valor posicional',['contar-e-comparar']),
 ('Adição, subtração e interpretação de transformações',['operacoes','contar-e-comparar']),
 ('Grupos iguais, multiplicação, divisão exata, dobro, triplo e partes',['operacoes']),
 ('Ordenação de números, letras e figuras; padrões e sequências',['sequencias-iniciais','padroes-iniciais','padroes']),
 ('Triângulos, quadrados, retângulos e propriedades reconhecíveis',['formas-e-posicoes','poligonos','geometria-plana']),
 ('Translação, reflexão e posição das figuras',['formas-e-posicoes','orientacao-espacial','simetria','geometria-plana']),
 ('Horas, minutos, relógios, semanas e meses',['calendario','tempo-e-medidas','medir-e-comparar']),
 ('Unidades de comprimento e massa',['medidas-unidades','medir-e-comparar']),
 ('Localização no plano e no espaço',['orientacao-espacial','formas-e-posicoes','coordenadas','coordenadas-em','composicao-de-figuras']),
 ('Valores associados a símbolos e figuras',['codigos','balancas','equacoes']),
 ('Contagem de caminhos',['caminhos','contagem-casos']),
 ('Cubos, blocos e pirâmides; composição plana e espacial',['composicao-de-figuras','formas-e-posicoes','espaco']),
 ('Interpretação de texto, lógica e estratégia',['problemas-com-desenho','logica','logica-n2','logica-em']),
 ],
 'E':[
 ('Cálculo com naturais e trocas até quatro ordens',['trocas-posicionais']),
 ('Multiplicador com duas ordens e produtos parciais',['multiplicar-decompor']),
 ('Divisão euclidiana, quociente e resto',['divisao-euclidiana','restos']),
 ('Codificação e correspondência entre símbolos e valores',['codigos']),
 ('Igualdades e operações que preservam equivalência',['balancas','equacoes','equacoes-em']),
 ('Triângulos, quadriláteros e hexágonos',['poligonos','geometria-plana']),
 ('Translação, reflexão, giro e propriedades conservadas',['simetria','invariantes','formas-e-posicoes']),
 ('União e interseção de conjuntos',['conjuntos']),
 ('Listagem organizada, adição e multiplicação de casos',['contagem','contagem-casos','contagem-inicial']),
 ('Perímetros, áreas e decomposições em malhas',['medidas','composicao-de-figuras','geometria-plana']),
 ('Implicação, negação e raciocínio verbal',['logica','logica-n2','logica-em']),
 ('Máximos e mínimos elementares',['extremos','funcoes']),
 ('Equilíbrio e pré-álgebra',['balancas','equacoes','equacoes-em']),
 ],
 'B':[
 ('Inteiros, sinais, racionais e reta numérica',['inteiros-racionais']),
 ('Operações aritméticas, expressões e potências',['inteiros-racionais','estruturas-numericas']),
 ('Divisibilidade e divisão com resto',['restos','divisao-euclidiana']),
 ('Igualdade, frações e porcentagem',['equacoes','fracoes','porcentagem','porcentagem-n2']),
 ('Padrões, fórmulas e recorrências',['padroes','recorrencias','funcoes']),
 ('Ângulos, triângulos e relações planas',['geometria-plana','poligonos']),
 ('Cubos, blocos, vistas e planificações',['espaco']),
 ('Lógica em tabuleiros e quadrados mágicos',['quadrados-magicos','logica','logica-n2']),
 ('Princípios de contagem combinados',['contagem-casos','combinacoes']),
 ('Garantias pelo princípio das gavetas',['gavetas']),
 ],
 'C':[
 ('Propriedades numéricas, racionais e potências',['estruturas-numericas','inteiros-racionais','reais-potencias']),
 ('Razão e proporção',['proporcao']),
 ('Ângulos e polígonos convexos',['poligonos','geometria-plana']),
 ('Áreas de retângulos, triângulos e círculos',['geometria-plana','medidas']),
 ('Transformações e relações geométricas',['semelhanca','geometria-plana']),
 ('Equações, desigualdades e sistemas lineares',['sistemas','equacoes','equacoes-em']),
 ('Combinações simples e suas aplicações',['combinacoes']),
 ('Dados e reconhecimento de algoritmos',['estatistica','algoritmos']),
 ('Plano cartesiano e equação da reta',['coordenadas','coordenadas-em','funcoes']),
 ],
 'J':[
 ('Operações com reais e radicais',['radicais','estruturas-numericas']),
 ('Funções, gráficos e equações funcionais',['funcoes','funcoes-funcionais']),
 ('Polinômios de uma variável',['polinomios']),
 ('Sequências, recorrências e indução',['recorrencias','inducao']),
 ('Combinações com repetição',['repeticao-combinatoria','combinacoes']),
 ('Geometria euclidiana plana',['geometria-plana','semelhanca','pitagoras']),
 ('Geometria analítica plana',['coordenadas-em']),
 ],
 'S':[
 ('Geometria euclidiana plana e espacial',['geometria-plana','espaco','espaco-volumes']),
 ('Geometria analítica espacial',['analitica-espacial','coordenadas-em']),
 ('Trigonometria em geometria',['trigonometria']),
 ('Combinatória geral',['combinacoes','repeticao-combinatoria']),
 ('Probabilidade',['probabilidade-em']),
 ('Lógica e argumentação matemática',['logica-em','argumentacao-em']),
 ('Equações algébricas',['equacoes-em','polinomios']),
 ]}
LEVELS={'explorador':['P'],'construtor':['P','E'],'inventor':['E','B'],'arquiteto':['B','C'],'visionario':['J','S'],'realizador':list(PROGRAM)}

def main():
    catalog=json.loads((COMMON/'catalogo-cursos.json').read_text(encoding='utf8'))
    courses={m['band']:json.loads((ROOT/m['pasta']/'curso-editorial.json').read_text(encoding='utf8')) for m in catalog}
    summary=json.loads((COMMON/'pesquisa/resumo-bibliotecas.json').read_text(encoding='utf8'))
    for band in BANDS:
        c=courses[band];out=folder(band);libs=[r for r in summary if r['faixa']==band]
        stages=[dict(ordem=1,tipo='curso',slug=c['slug'],referencia='README.md',criterio='Observar a compreensão nas verificações e retomar pré-requisitos quando necessário.')]
        for i,lib in enumerate(libs,2):stages.append(dict(ordem=i,tipo='biblioteca',slug='matematica-'+band+'-'+['basico','intermediario','avancado'][i-2],dificuldade=lib['dificuldade'],atividades=lib['total'],criterio='Acerto com apoio é registro de aprendizagem; conferir também outro caso sem pista, com apoios de acesso preservados.'))
        stages.append(dict(ordem=5,tipo='avaliacao',referencia='simulados/percursos.json',criterio='Selecionar prova pela matrícula; aplicar a tentativa reservada e revisar depois. No Faísca, observar transferência em brincadeira sem pressão competitiva.'))
        dump(out/'trilha.json',dict(tipo='plano-editorial-de-trilha',version=1,faixa=band,estado='plano-local-sem-IDs-remotos',etapas=stages))
        text=f'# Trilha de matemática: {c["nome"]}\n\n{c["provas"]}\n\nCurso → biblioteca básica → intermediária → avançada → avaliação selecionada pela matrícula. As etapas admitem retomadas; a conclusão de um bloco não obriga a avançar sem compreensão.\n\n'
        text+='## Ponto de entrada\n\n'+PROFILES[band]['entrada']+' '+PROFILES[band]['participacao']+'\n\n'
        text+='## Como escolher o próximo passo\n\nUma verificação pode revelar dificuldade de leitura, de operação da interface, de cálculo ou de relação matemática. Oferecer o apoio correspondente. Depois de uma pista, propor outro caso para observar a decisão sem a pista, mantendo recursos de acesso. Não transformar velocidade, quantidade de texto ou tempo de tela em medida de domínio.\n\n'
        text+='## Materiais e experiências\n\nO ensino completo está planejado nos vídeos; a apostila serve para consultar e relembrar. A prática principal é interativa no computador. Os arquivos PDF/Word são apoios opcionais, inclusive para quem quiser imprimir. Nenhuma etapa exige papel.\n\n- [Curso e roteiros](README.md).\n- [Composição das três bibliotecas interativas](../bibliotecas/matematica-olimpica/composicao.json).\n- Caderno de desafios em [PDF](materiais/atividades.pdf) e [Word](materiais/atividades.docx): uma página por jogo, com as três rodadas. É opcional.\n- Resoluções comentadas em [PDF](materiais/resolucoes.pdf) e [Word](materiais/resolucoes.docx).\n- [Oficinas nativas de peças](experiencias/nativas/).\n- [Laboratório local com quatro experiências](experiencias/index.html).\n- [Percursos de avaliação](simulados/percursos.json).\n- [Falas do Zappy](vozes/zappy/README.md).\n\n'
        text+='O laboratório HTML é um recurso local executável. As oficinas em JSON são atividades nativas já incluídas nas bibliotecas; o arquivo avulso oferece outra forma de importar a mesma identidade. Para incorporar os laboratórios HTML ao acompanhamento persistido da plataforma, ainda é necessário hospedar e integrar o recurso. O código de ilustrações nativas está preparado nesta frente.\n'
        if band=='realizador':text+='\n## Percursos de retomada EJA\n\nAs 68 aulas formam um acervo para seleção, não uma obrigação de percorrer tudo em linha. Para equivalência dos anos iniciais, começar por contagem, operações, códigos, tempo, medidas, caminhos e figuras. Para 6º–7º, acrescentar frações, proporção, restos, álgebra inicial, espaço e contagem. Para 8º–9º, incluir sistemas, funções, semelhança, Pitágoras e combinações. Para Ensino Médio, avançar para polinômios, recorrências, indução, trigonometria, probabilidade e geometria analítica. A necessidade observada decide a retomada; a matrícula decide o nível oficial. Os simulados compartilhados estão referenciados em `simulados/percursos.json`, com indicação da pasta que os contém.\n'
        write(out/'trilha.md',text)
    rows=[];levels=list(PROGRAM)
    for band,targets in LEVELS.items():
        own={a['id']:a for a in courses[band]['aulas']}
        for target in targets:
            for level in levels[:levels.index(target)+1]:
                for topic,keys in PROGRAM[level]:
                    matches=[own[k] for k in keys if k in own]
                    if matches:
                        refs=' | '.join('aulas/'+f'{a["numero"]:02d}-{a["id"]}.roteiro.md' for a in matches)
                        state='ensino-no-proprio-curso'
                    else:
                        # Retomada é explícita; não marcar como aula presente quando não está no curso.
                        candidates=[(b,a) for b,c in courses.items() if b in BANDS and b!='faisca' for a in c['aulas'] if a['id'] in keys]
                        assert candidates,(band,target,topic)
                        b,a=candidates[0];refs=f'../{b}/matematica-olimpica/aulas/{a["numero"]:02d}-{a["id"]}.roteiro.md';state='retomada-necessaria-conforme-diagnostico'
                    rows.append(dict(faixa=band,nivelDaProva=target,origemCumulativa=level,conteudo=topic,ensino=refs,condicao=state,pratica='../bibliotecas/matematica-olimpica/composicao.json',avaliacao='simulados/percursos.json'))
    with (COMMON/'programa-para-curso.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(rows[0]),delimiter=';');w.writeheader();w.writerows(rows)
    notes=['# Didática aplicada aos perfis pedagógicos\n','Fonte de direção: Guia de Perfis Pedagógicos Sistema Zero, arquivo fornecido pelo usuário. As decisões abaixo são aplicações editoriais, não novas regras atribuídas ao guia. A faixa orienta apresentação e apoio; o repertório observado determina a entrada e a retirada de ajuda.\n']
    for band,profile in PROFILES.items():
        notes.append('## '+BANDS[band]['nome']+'\n')
        notes += [f'- **{k.capitalize()}:** {v}' for k,v in profile.items()]
        notes.append('\nEssas decisões constam no campo `planoDidatico` de cada aula, na seção Como ensinar nesta faixa do roteiro e nas intervenções antes e depois dos exemplos.\n')
    notes+=['## Exemplo da mesma relação em apresentações diferentes\n','| Perfil | Relação entre grupos e total | Evidência procurada |','| --- | --- | --- |','| Faísca | Distribuir uma peça em cada lugar e comparar por pares. O adulto pode mover por ela. | A criança aponta o que sobrou e mostra uma nova distribuição. |','| Explorador | Contar caixas com grupos iguais, com marcas visíveis e leitura oral do comando. | Mostra o próximo grupo e relaciona a contagem ao total. |','| Construtor | Relacionar bandejas, desenho e multiplicação; completar um registro parcial e conferir pela divisão. | Explica o que representa cada número e usa as duas condições. |','| Inventor | Prever, testar quantidades pequenas, construir tabela e explicar uma regularidade. | Distingue resultado observado de uma hipótese geral. |','| Arquiteto | Comparar contagem por etapas com outra organização e justificar ausência de repetição. | Explica por que o método funciona no conjunto declarado. |','| Visionário | Declarar quando objetos, ordem e repetição distinguem resultados e justificar a contagem. | Demonstra a correspondência ou produz contraexemplo quando uma hipótese muda. |','| Realizador | Selecionar uma situação de organização significativa e reconstruir o modelo necessário com linguagem adulta. | Justifica uma decisão e aplica o método em outra situação observada. |','\n## Apresentação e acesso\n','Faísca: uma relação por página, ilustração dominante, comando curto, fonte grande e resposta por gesto, peça, fala ou desenho. Explorador: texto curto e áudio, demonstração do gesto, modelo consultável. Construtor: legenda e unidades ensinadas, plano de etapas. Inventor: hipótese e registro simples. Arquiteto: modelos de argumentos e comparação de métodos. Visionário: hipóteses, limites e escolha de estratégia com consulta. Realizador: objetivo adulto, retomar fundamentos e permitir continuidade entre sessões.\n','Os limites de texto da apostila são decisões editoriais, não tempos fixos de atenção nem diagnósticos. A fala completa fica no roteiro e no vídeo planejado; a criança não precisa ler o roteiro de produção. A calculadora pode apoiar investigação quando o cálculo não é o objetivo; a tentativa reservada segue as condições da prova.\n','## Tecnologia com propósito\n','O motor de peças confere geometria e aceita montagens alternativas válidas. A previsão e o novo caso observam a relação matemática, pois concluir uma montagem não prova por si só compreensão de área ou volume. Os laboratórios permitem variar um parâmetro e comparar resultados. O Zappy oferece instrução e pista em momentos distintos; a voz não deve resolver antes da tentativa. A rubrica aberta é revista por uma pessoa.\n','## Coerência visual dos personagens\n','[Dedé e Debinha, versões adolescentes e evolução adulta André e Débora](IDENTIDADE-E-PERSONAGENS.md). A maturação da aparência acompanha a faixa; a didática é conferida pelos critérios acima.\n']
    write(COMMON/'PERFIS-E-DIDATICA.md','\n'.join(notes))
    newcount=sum(r['novas'] for r in summary);qcount=newcount-21;lessoncount=sum(m['aulas'] for m in catalog);voicecount=sum(v['textosUnicos'] for v in json.loads((COMMON/'pesquisa/producao-zappy.json').read_text(encoding='utf8')))
    report=['# Matemática olímpica do Sistema Zero\n','Pacote editorial local para preparação Canguru, OBMEP e Mirim, organizado por perfil pedagógico. A jornada é curso teórico → prática básica → intermediária → avançada → avaliação.\n','## Comece pela faixa\n','| Público | Aulas | Curso e roteiros | Word e PDF | Trilha |','| --- | ---: | --- | --- | --- |']
    for m in catalog:
        rel=Path('../../aulas-interativas')/Path(m['pasta']).relative_to(BASE.relative_to(ROOT))
        rel=str(rel).replace('\\','/')
        report.append(f'| {m["nome"]} · {m["idade"]} | {m["aulas"]} | [Abrir]({rel}/README.md) | [Word]({rel}/materiais/apostila.docx) · [PDF]({rel}/materiais/apostila.pdf) | '+(f'[Percurso]({rel}/trilha.md)' if m['band'] in BANDS else 'Formação de mediação')+' |')
    report+=['\n## O que foi preparado\n',f'- Nove cursos, {sum(m["aulas"] for m in catalog)} aulas e {sum(m["partes"] for m in catalog)} partes de vídeo com fala completa planejada.',f'- 21 bibliotecas por faixa e dificuldade: 622 atividades existentes e {newcount} novas, sendo {qcount} questões e 21 oficinas de peças. As questões incluem variantes de famílias; não são {qcount} estratégias diferentes.','- 311 das atividades existentes são laboratórios interativos; as outras 311 compõem o acervo de perguntas.','- 16 simulados autorais com 306 questões, gabaritos separados e percursos por matrícula. Faísca tem avaliação formativa de base.','- 33 pares de documentos Word/PDF, com apostilas, cadernos de prática, resoluções e simulados. O caderno impresso reúne as questões novas; os laboratórios e as peças são praticados na plataforma.',f'- {lessoncount} ilustrações de aula e imagens de apoio a questões; Dedé e Debinha oficiais no Faísca e uma referência de evolução adolescente/adulta.','- Quatro laboratórios HTML locais e 21 oficinas já no formato nativo de peças, incluídas nas bibliotecas.',f'- Catálogos de texto do Zappy para geração com a voz do Zap no ElevenLabs; {voicecount} falas únicas por faixa antes de eventual unificação entre faixas.\n','## Direção pedagógica e de arte\n','- [Como a didática muda por perfil](PERFIS-E-DIDATICA.md).','- [Personagens e continuidade entre idades](IDENTIDADE-E-PERSONAGENS.md).','- [Prévia da evolução adolescente e adulta](assets/personagens/evolucao-adolescente-adulta-v1.png).','- [Experiências executáveis](experiencias/index.html).\n','## Pesquisa e cobertura\n','- [Estudo do acervo oficial e decisões de ensino](pesquisa/estudo-do-acervo.md).','- [Inventário das fontes](pesquisa/fontes.json).','- [Programa cumulativo Canguru → cursos e retomadas](programa-para-curso.csv).','- [O que falta nas aulas, do Construtor ao Realizador](O-QUE-FALTA-2026-12-27.md) (comparação com a BNCC e as provas).','- [Plano de aulas do Construtor: de 25 para 45](../../aulas-interativas/construtor/matematica-olimpica/PLANO-DE-AULAS-2026-12-27.md) (aprovado em 27/12/2026, em execução na staging).','- [Aula → prática nos três níveis](matriz-de-cobertura.csv).','- [Bibliotecas por faixa](pesquisa/resumo-bibliotecas.json).','- [Verificação matemática e editorial](pesquisa/verificacao-editorial.json).\n','A matriz do programa agrupa itens relacionados e preserva a cumulatividade. As linhas de retomada indicam fundamentos que devem ser ensinados ou retomados conforme o diagnóstico; não fingem que uma aula está no curso quando ela não está. Para OBMEP e Mirim, o regulamento remete à BNCC: a seleção temática desta trilha é uma curadoria pedagógica apoiada nas provas, sem atribuir ao IMPA uma lista exclusiva inventada.\n','## Produção e integração\n','O conteúdo, os roteiros e os arquivos são locais. O avatar docente continua a definir entre Helena e Júlio. Os vídeos e os áudios ElevenLabs não foram gerados; a prévia HTML usa voz do navegador. Importação remota e publicação não foram feitas. Os simulados não têm dificuldade ou corte calibrados com alunos.\n','[Orientações para produção, importação e validação](PRODUCAO-E-VALIDACAO.md). As fontes tipográficas estão em `assets/fontes/`; o PDF incorpora fontes. Para manter a mesma tipografia ao editar Word, disponibilizar as fontes do pacote no computador de edição.\n','O pacote preserva a frente OLITEF e as identidades dos itens existentes. Não substitui nem apaga bibliotecas persistidas.']
    report.insert(2,'O conteúdo completo de ensino foi escrito para os vídeos. A prática principal acontece no computador, nas bibliotecas interativas. Apostilas e cadernos PDF/Word são apoios opcionais de consulta e impressão; a trilha não exige papel.\n')
    report=[s.replace('O caderno impresso reúne as questões novas; os laboratórios e as peças são praticados na plataforma.','As questões novas têm versão digital principal e versão de apoio para impressão; os laboratórios e as peças são praticados na plataforma.') for s in report]
    report+=['\n## Diagramação a serviço da atividade\n','As resoluções de enfileirar mantêm todas as peças numa fila única. A apresentação pode mostrá-las espalhadas. Sequências conservam a ordem, e pergunta, figura e resolução são paginadas juntas quando formam uma unidade. Doze atividades de contagem do Faísca incluem organização manipulável antes da resposta numérica.','O painel auxiliar de representação oferece peças, giro, desfazer, arrasto, toque e teclado, com ampliação opcional. [Prévia do componente](experiencias/representacao.html).','[Verificação dos documentos e rodapés](pesquisa/verificacao-documentos.json). A medição de todas as páginas é complementada por inspeção visual de amostras; não equivale a uma leitura humana de cada página.\n']
    report+=['[Revisão completa e integração em staging](REVISAO-E-INTEGRACAO.md).']
    write(COMMON/'README.md','\n'.join(report)+'\n')
    dump(COMMON/'pesquisa/cobertura-do-programa.json',dict(linhas=len(rows),retomadas=sum(r['condicao']!='ensino-no-proprio-curso' for r in rows),nota='Agrupamento editorial do programa cumulativo; ver CSV para cada vínculo.'))
    print(json.dumps(dict(linhasDoPrograma=len(rows),trilhas=7,retomadas=sum(r['condicao']!='ensino-no-proprio-curso' for r in rows))))

if __name__=='__main__':main()

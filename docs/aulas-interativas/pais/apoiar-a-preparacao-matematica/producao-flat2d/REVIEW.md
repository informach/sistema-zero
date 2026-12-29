# Review pedagógico · Como acompanhar a preparação matemática (pais e responsáveis)

Revisão de 22/12/2026, no mesmo padrão das sete faixas de Matemática: didática, adequação ao público, Guia de Perfis, coesão, coerência, eficácia, eficiência, interesse e envolvimento, e a produção em flat 2D no EdiSVG. Alinhamento com o Guia e com as provas: [ALINHAMENTO.md](ALINHAMENTO.md). Acervo e ordem de produção: [README.md](README.md).

## O que estava errado

**O público estava trocado.** A fala era um resumo de formação de professores lido em voz alta: “Comece pelo que a pessoa já consegue mostrar, e ensine os pré-requisitos que faltam. Ano escolar define o nível da competição; a faixa do Sistema Zero orienta linguagem e apoios. Separe esses dois mapas.” Os casos falavam de “o aluno” e “o estudante” e de “próximo ensino”. Um pai ou uma mãe inseguros com matemática não tinham onde se reconhecer, e nada dizia que eles não precisam saber resolver.

**Não havia cena, problema nem pausa.** Os 24 clipes eram três blocos por aula: a teoria corrida (até 110 palavras sem respiro), um “caso” de uma frase só e um “aplicar” que lia em voz alta o critério de correção (“Confira sua proposta por este critério: Distingue apoio de leitura de ajuda sobre a solução…”). Nenhum clipe tinha a vez de quem assiste, nenhum mostrava uma criança tentando um problema de verdade, e o Na tela era o mesmo texto genérico nos 24 (“Ilustrar as relações e destacar os dados do exemplo…”). Não dava para desenhar um storyboard a partir disso.

**Erros de conteúdo e de fluxo.** Na aula 4, a fala dizia “O aluno marca 1 dividido por 2 mais 1 dividido por 3 é igual a 2 dividido por 5”: algarismos e barras convertidos mecanicamente, impossíveis de ouvir e de acompanhar. Todas as aulas terminavam o último vídeo com “Quando terminar, clique em Concluir aula”, mas o Faça você vinha depois. A abertura do curso não existia; o roteiro ainda dizia “A escolha do avatar docente Helena ou Júlio permanece independente” e pedia André e Débora adultos, contra a família decidida para os cursos para pais (Helena mãe, Júlio pai, Debinha 8, Dedé 12).

**As práticas davam a resposta pelo tamanho e pela caricatura.** Em 13 das 16 práticas, a resposta certa era a alternativa mais longa, e os distratores eram caricaturas que ninguém escolheria (“Pedir que arraste mais rápido”, “Qual é a resposta que eu esperava?”, “Comparar com um colega que resolveu mais rápido”). A prática servia para clicar, não para decidir.

**Provas sem conferência.** O curso falava de “prova” e “competição” sem dizer quem participa, quem inscreve nem como a família acompanha.

## O que mudou

- **Fonte nova, frase a frase com a folha** (`matematica-olimpica/producao/pais_video/`, no padrão do Realizador), ligada ao gerador por `gerar_conteudo.py --faixa pais`, com a conferência `conferir.py` e os storyboards, o `cenas.json` e os lotes de voz escritos pelo `storyboards.py`. As chaves dos 24 vídeos e os títulos das 8 aulas continuam os mesmos (nenhum vídeo estava gravado; o cadastro de staging não muda de identidade).
- **O molde de cada aula**: situação real em casa (clipe 1) → a ideia, numa frase e num desenho que volta nas outras aulas → demonstração com um problema de verdade da idade do filho (clipe 2) → pergunta com pausa → o que fazer nesta semana (clipe 3) → o Faça você. São 37 pausas de participação; cada clipe termina com a vez de quem assiste.
- **A família e a professora**: a Helena abre o curso (apresenta-se como professora e mãe, diz para que serve o curso, o Zappy pergunta o que todo pai pensa, “E se eu não souber resolver os problemas deles?”, ela responde pelo nome e diz “Vamos começar?”). O Júlio é o pai, sem fala; as ideias dele são as de muitas famílias e nenhuma é ridicularizada. A Debinha (8 anos, criança) e o Dedé (12, Inventor) vivem as cenas.
- **Problemas de verdade, da idade de cada um** (autorais, no estilo das provas, todos conferidos): a fila da merenda (nove crianças), o caderno e a caneta (a caneta custa três), a balança do gato (seis ratinhos), os números de dois algarismos com soma cinco (cinco números, o cinquenta é o esquecido), o colar (a vigésima conta é vermelha), a mesada em frações (sessenta reais), o ensaio de quatro questões em trinta minutos (o ritmo de vinte em duas horas e meia) e a prova lida por causa (cinco de geometria, quatro em branco, duas de contagem: onze erros).
- **Quem assiste não precisa saber resolver**: em todas as demonstrações, a Helena não diz a conta; mostra a pergunta que fez e o que a criança fez com ela.
- **Fatos das provas conferidos nos regulamentos de 2026** (OBMEP, OBMEP Mirim e Canguru): a inscrição é da escola, os números de questões e de tempo, a classificação por vagas, a calculadora proibida na segunda fase da OBMEP. O que não estava na fonte oficial (calculadora no Canguru) não é dito.
- **Práticas reescritas** (`praticas-adultos/pais.txt`): casos de outras famílias, diferentes dos do vídeo; distratores plausíveis (o que um pai cuidadoso faria por impulso); a resposta é a mais longa em 5 das 16 e a mais curta em 1; nenhuma repete o simulado final. O `conferir.py` recusa resposta dita no vídeo ou no apoio.
- **Linguagem**: fala sem algarismo, sem travessão, sem “pause o vídeo”; “seu filho” e “você”, nunca “os pais”; o tom é de conversa entre adultos.

## Vozes

| Quem | Onde | A fala |
| --- | --- | --- |
| Zappy | aula 1, clipe 1 (abertura) | “E se eu não souber resolver os problemas deles?” |
| Zappy | aula 3, clipe 1 | “Então é só proibir o celular?” |
| Debinha | aulas 1, 3, 5 e 8 | “Esse eu não sei fazer, mãe.” · “Deixa eu trocar tudo de novo!” · “Hoje não dá, mãe, tem aniversário da vovó!” · “O Dedé perdeu? Mas ele estudou tanto!” |
| Dedé | aulas 2, 4, 6 e 7 | “Pai, fala logo a conta, que eu tenho jogo às oito.” · “Foi falta de atenção, mãe, eu sabia fazer tudo.” · “Eu sou ruim nisso, o Lucas fez em cinco minutos.” · “Vou fazer a segunda até o fim, nem que demore.” |

Uma criança fala por aula, nunca no clipe do Zappy, na abertura ou na pausa; a Helena não repete o que foi dito. As falas de desânimo, de rótulo e de plano levam o tom da lista da casa (`[thoughtful]` ou `[confident, clear, unhurried voice]`).

## Decisões

- **Títulos das aulas mantidos**, inclusive “Erro como informação para o próximo ensino”, porque o título dá nome aos arquivos, ao cadastro e à apostila; a cara de professor saiu dos títulos dos clipes, que são os que aparecem como partes no player (“Foi só falta de atenção”, “O número que faltou”, “Nesta semana: pergunte antes de corrigir”).
- **O simulado final** (`avaliacoes-adultas/matematica-responsaveis.txt`) foi conferido e continua como estava: as dez situações batem com as aulas novas e as contas estão certas (2 × 6 e 3 × 4 têm área 12 e perímetros 16 e 14; sete dias depois de uma quinta é quinta).
- **A apostila** (`materiais/apostila.*`) continua a de antes: o curso diz que ela é apoio opcional, e regenerá-la passa pelo Word e pelos relatórios comuns das nove apostilas.

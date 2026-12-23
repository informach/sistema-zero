# Review · Educação financeira para educadores

Curso `educacao-financeira-realizador-educadores` (app Escola), para professores e educadores que trabalham educação financeira com turmas de 5 a 17 anos, na escola, no contraturno ou numa ONG, muitos sem formação em finanças: 20 aulas, um Faça você nativo com dois casos por aula e simulado final. Review de 22/12/2026, feito sobre a fonte (`roteiros/curso.json`, `praticas-adultos/*.txt`), os manifestos nativos e os roteiros. Referências: Guia de Perfis Pedagógicos (parte comum e as faixas Faísca a Visionário), BNCC (Matemática, Computação e o tema contemporâneo de educação financeira), o regulamento da OLITEF 2027 consultado no [estudo das fontes](../../../../aulas-interativas-tecnico/educacao-financeira/orientacoes/01-Estudo-das-fontes.md), as [diretrizes pedagógicas](../../../../aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md), a [linguagem comum para adultos](../../../../aulas-interativas-tecnico/DIRETRIZES-ADULTO.md), o [contrato de voz](../../../../aulas-interativas-tecnico/DIRETRIZES-VOZ-ELEVENLABS.md) e o [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md). O modelo é o review de hoje da [formação para pais](../../../pais/educacao-financeira/producao-flat2d/REVIEW.md), que usa os mesmos geradores.

Todas as correções estão na fonte e nos derivados regenerados. Ficam iguais o slug do curso, as 20 aulas, as chaves dos clipes das aulas 15 a 20, o simulado final, as três bibliotecas de casos e tudo o que é do Realizador e dos pais.

## A decisão sobre os vídeos das aulas 1 a 14

**Os dois vídeos do Realizador ficam, e cada aula ganha um terceiro vídeo próprio, Na sala, conduzido pelo Júlio.**

Os vídeos do Realizador ficam porque ensinam ao educador a base que ele precisa dominar para ensinar, na mesma sequência de temas que as turmas veem nos cursos da Faísca ao Visionário. Foram revistos hoje e falam com o adulto sem presumir renda nem papel. Regravar essa base para professores seria gravar duas vezes a mesma explicação.

Sozinhos, porém, eles não fazem uma formação de professores:

1. **Ensinam a matemática do dinheiro, não o ensino dela.** André e Débora têm salário, aluguel e corretora; nada mostra como a ideia chega a uma turma de 6, de 9 ou de 15 anos, qual erro a turma comete, que pergunta faz pensar sem dar a resposta, o que observar como evidência, nem a que habilidade da BNCC e a que macrotema da OLITEF a aula se liga.
2. **A camada do educador era uma frase genérica colada no segundo caso da prática.** Por exemplo, na aula 1: "Observe se o estudante distingue saldo, limite e meio de pagamento no caso novo." Sem etapa, sem mediação, e com pista do próprio caso.
3. **A prática das aulas 1 a 14 já resolve os casos que os vídeos deixam em aberto** (correção de hoje, comum às duas formações, em `praticas-adultos/fundamentos.py`), então o terceiro vídeo pode ensinar o papel sem competir com o caso.

O Na sala resolve os dois primeiros: um clipe de 119 a 162 s, depois dos dois do Realizador e antes do Faça você, em que o Júlio, professor do projeto de educação financeira da escola, leva a ideia da aula para as duas turmas dele, o 3º ano da Debinha e o 9º ano do Dedé. Cada Na sala tem: uma situação real na escola (a feira de trocas, a barraca da festa junina, o encarte, o banco de fichas, a notícia no celular), a ideia, a demonstração nos anos iniciais, a régua das etapas (Educação Infantil, anos iniciais, anos finais e Ensino Médio) com a habilidade da BNCC e o macrotema da OLITEF, o erro comum da turma, a pergunta de mediação que faz pensar, a evidência a observar, uma pergunta com pausa sobre a turma de quem assiste e o que fazer na próxima aula. A instrução do segundo caso da prática repete esse convite ("Na sua turma, ..."), sem pista do caso.

| Aula | Na sala | Anos iniciais (Guia, BNCC) | Anos finais e Ensino Médio (Guia, BNCC) | OLITEF |
| --- | --- | --- | --- | --- |
| 1 | O dinheiro que não se vê | Fichas que saem do pote; EF01MA19, EF02MA20, EF03MA24 | Extrato inventado com o limite à parte; fatura inventada | básica |
| 2 | O que fica para trás | Picolé ou figurinhas; EF04MA25 | Caixa da barraca dia a dia; planilha (EM13MAT203) | básica |
| 3 | A mesma quantidade e uma meta com três números | Cartaz com casas para pintar | Quanto falta por semana (EF06MA03); mesma quantidade | básica |
| 4 | A porcentagem de quê? | Metade e dobro no 3º ano; 10%, um quarto e metade no 5º (EF05MA06) | Base do desconto (EF07MA02); percentuais sucessivos (EF09MA05) | básica |
| 5 | Emprestado tem volta | Rodadas de fichas | Acréscimo simples (EF07MA02); simples e compostos (EM13MAT303) | básica |
| 6 | A parcela e o preço que sobe | O punhado de fichas leva menos picolés; EF04MA25 | Linha do tempo da compra parcelada; inflação (EM13MAT104) | básica |
| 7 | A notícia entra na aula | O preço do pão; fato e opinião no 5º ano | Pontos e por cento; taxas e índices (EM13MAT104) | básica |
| 8 | Guardado, mas à mão | Dois potes | Dinheiro novo e rendimento; prazo | básica |
| 9 | O que fica combinado | Banco da sala com data; porcentagem como parte (EF05MA06) | De que número é cada por cento, sem produto | renda fixa |
| 10 | Poupar vem antes do lugar | Dia fixo e calendário | Poupança e títulos com valores inventados, sem escolher produto | renda fixa |
| 11 | Quem guarda e quem deve | O pote, a cantina, o jogo; EF01CO07 | Quem distribui e quem deve; FGC com regras e limites | renda fixa |
| 12 | Emprestar ou ser sócio | Limonada com fichas; partilha desigual (EF05MA13) | Bolsa, índice e fundos, sem recomendar | renda variável |
| 13 | Agora ou depois | Votar e explicar a razão | Poder de compra; data comum (EM13MAT104, EM13MAT303) | fixa e variável |
| 14 | O combinado de segurança | Parar e chamar um adulto (EI03CO10, EF01CO07) | Sinais de golpe; apostas proibidas a menores; conferir refazendo o caminho | básica |

Cada orientação foi conferida contra o "Aprender a" e o "O que não presumir ou impor" da faixa citada: porcentagem só a partir do Construtor (o Guia: "Calcular 10%, 25%, 50%, 75% e 100% em situações compreensíveis"; antes, metade e dobro com fichas), acréscimos e descontos simples no Inventor, percentuais sucessivos no Arquiteto ("conferir por que percentuais nem sempre podem ser apenas somados"), juros compostos e índices no Visionário ("sem transformar a atividade em aconselhamento financeiro individual"), e, na Faísca, trocas muito simples com materiais de apoio e "parar e chamar um adulto". A OLITEF é ligada com honestidade: a prova começa no 3º ano; antes disso, o texto diz preparação de base.

## Achados e correções

### 1. As aulas 15 a 20 eram ensaios lidos, que perguntavam e respondiam na mesma frase

**Evidência.** Os doze clipes terminavam assim: "Para conferir a ideia: Uma lista de produtos estudados comprova que o aluno sabe comparar investimentos? Não. A matriz precisa incluir relações observáveis e situações de aplicação." O mesmo formato nos doze ("Trocar cem por mil numa questão torna a exigência necessariamente avançada? Não."), sem situação, personagem nem pausa, e com o Na tela genérico ("destacar somente os objetos, dados e a relação deste trecho").

**Correção.** Os doze clipes foram reescritos no molde da casa: situação real na escola, ideia, demonstração, uma pergunta sobre a turma de quem assiste com pausa de 4 s e o que fazer na próxima aula. Têm storyboard, cena, vozes e Na tela montado das mesmas linhas de cena.

### 2. Fala de equipe de produção dentro do curso do professor

**Evidência.** No clipe "Revisar o curso e produzir um plano de ensino": "Antes de gravar, confira a clareza da fala, os números e a sincronia entre a representação e a explicação. [...] Uma conferência editorial ou um teste automático não demonstra que uma criança compreendeu." e "Quais evidências faltam depois da revisão editorial dos arquivos? Gravação e escuta, revisão da edição [...]". No primeiro clipe: "A distribuição detalhada de microtemas proposta aqui é uma adaptação dos materiais disponíveis". São notas da equipe que fez o curso, e não ensino para quem dá aula.

**Correção.** O plano de ensino virou o plano do professor (as cinco peças, o dia de rever o plano, a data das fontes); a distinção entre o que a fonte confirma e o que é adaptação ficou como conselho ao professor sobre o próprio planejamento.

### 3. O módulo não falava da turma real

**Evidência.** O módulo tratava de matriz, diagnóstico, representações, contas, problemas, correção, simulado e EJA, mas não de privacidade das famílias na sala, diversidade de renda, compras em jogos, apostas, golpes nem de como falar com as famílias sobre o projeto. A educação financeira como tema contemporâneo da BNCC e os níveis da OLITEF não apareciam ligados ao planejamento.

**Correção.** O módulo foi refeito em seis aulas sobre o papel de quem ensina, sem perder nenhum tema antigo:

| Aula | Clipe 1 | Clipe 2 | Temas antigos que entram |
| --- | --- | --- | --- |
| 15 · Planejar a educação financeira na escola | Do objetivo à evidência (BNCC como tema contemporâneo, macrotemas da OLITEF, três colunas) | Diagnosticar antes de ensinar (a palavra despesa da Debinha) | Planejar pela matriz e pela evidência; Diagnosticar sem confundir barreiras |
| 16 · Do concreto ao modelo, em cada faixa | Do concreto à representação | Adaptar à faixa sem reduzir o conceito (as seis faixas do Guia) | Do concreto à representação; Adaptar a faixa sem reduzir o conceito |
| 17 · Ensinar as contas e as instituições | As contas com a ideia à vista (ganho real pelo poder de compra) | Economia e instrumentos, sem recomendar produto (o vídeo do influenciador) | Ensinar as contas financeiras; Ensinar economia e instrumentos |
| 18 · Problemas, mediação e o erro como pista | Problemas por dificuldade | Mediar sem entregar a resposta | Construir problemas por dificuldade; Mediar sem entregar a resposta |
| 19 · Avaliar: correção, simulado e olimpíada | Corrigir por relações, e não só por letras | Simulados e olimpíada, sem promessa (níveis da OLITEF 2027, sem calculadora, leitura em voz alta no 3º ano) | Corrigir por relações; Aplicar simulados e analisar o conjunto |
| 20 · A turma real: famílias, temas sensíveis e o plano | Dinheiro na sala sem expor ninguém (famílias, apostas, jogos, golpes, encaminhamento; EJA com o mesmo cuidado) | O plano de ensino e a revisão | Trabalhar com famílias e com EJA; Revisar o curso e produzir um plano de ensino |

A EJA continua numa frase (aula 20), porque o simulado final tem uma questão sobre ela e há educadores que também dão aula na EJA; o foco do curso passou a ser a turma de 5 a 17 anos. O simulado (10 questões: leitura de oferta, extrato com sinais, aumento e desconto, juros compostos, problema com decisão, proteção dos produtos, ganho real, EJA, registro de evidência e aplicação conjunta) continua coberto pelas aulas novas.

### 4. A prática das aulas 15 a 20 e a camada do educador nas aulas 1 a 14

**Problema.** Com o módulo novo, os casos de `educadores.txt` deixaram de seguir as aulas (o de EJA, "Oferecer um orçamento fictício e convidar relatos voluntários", seria respondido pelo clipe 20.1), e a coluna dos educadores de `mediacao.txt`, acrescentada ao segundo caso das aulas 1 a 14, dava pista do caso ("Observe se o estudante distingue saldo, limite e meio de pagamento" no caso que pergunta se o saldo próprio cobre duas faturas).

**Correção.** Os doze casos seguem as novas aulas, dois por aula, numa situação diferente das do vídeo: o objetivo de "porcentagem e descontos" (15), o folheto que esconde a porcentagem (15), o gráfico dos mesmos dados da tabela (16), a taxa anual tirada da mensal nos juros compostos (17), o item que quase todos erram (19), as contas de luz e de água de casa (20) e o plano que precisa mudar em maio (20), além de cinco casos antigos que continuam bons. A resposta certa deixou de ser sempre a mais longa (era em 11 dos 12; agora, só num empate). A coluna dos educadores passou a ser o convite do Na sala ("Na sua turma, ..."), sem pista do caso. O `conferir.py` recusa, na fala, a resposta de cada caso e os números dos casos das aulas 1 a 14.

### 5. Tag de voz fora da lista e apresentador a definir

**Evidência.** Os parágrafos do meio usavam `[engaging, conversational voice]`, que não está em `docs/aulas-interativas-tecnico/qa/direcoes-voz.json`; o `curso.json` dizia `"presenterAvatar": "a-definir-Helena-ou-Julio"`.

**Correção.** Uma direção da lista por parágrafo (`voiceTags`) nos 26 clipes próprios; quem conduz é o Júlio (`presenterAvatar: Júlio`, `conduz: julio` no `cenas.json`).

### 6. O caminho de geração não previa o terceiro vídeo dos educadores

- `praticas-adultos/gerar.ts` só aceitava o terceiro vídeo nos pais; agora aceita nas duas formações.
- `fontes-editoriais/construir.py` (workflow `olitef-review`) escreveria o Na tela genérico por cima do Na tela dos educadores; agora os educadores ficam de fora, como os pais.

## Personagens e vozes

- **Júlio**: o professor, voz de todos os clipes próprios; se apresenta uma vez, no Na sala da aula 1. A Helena conduz só os clipes do Realizador.
- **Debinha (8 anos, 3º ano, versão criança)**: uma frase em 7 clipes, aulas 1, 3, 5, 8, 10, 13 e 15 ([lote](../vozes/debinha-crianca-videos.elevenlabs.txt)).
- **Dedé (14 anos, 9º ano, versão Arquiteto)**: uma frase em 11 clipes, aulas 2, 4, 6, 7, 9, 11, 12, 14, 17, 18 e 19 ([lote](../vozes/dede-arquiteto-videos.elevenlabs.txt)), com tom da lista quando é aposta, objeção ou plano.
- **Zappy**: fora dos clipes próprios; abre o curso no clipe do Realizador e fica nas atividades.

Um lote por versão, porque o curso atravessa várias faixas e a voz tem a idade da turma (contrato, Elenco). Nenhuma frase deles responde à pergunta do vídeo ou do Faça você; nenhuma está na pausa; no máximo um clipe com voz deles por aula; o Júlio não repete nem conta o que eles disseram. O `zappy_no_video.py` não tem o Júlio como condutor; o `conferir.py` do curso confere a pausa, a escuta e a ausência de pose `falando` do Júlio, sem mudar o arquivo comum.

## O que continua como estava, e por quê

- **Os 28 clipes do Realizador**, sem mudança: estão certos para os dois públicos.
- **A formação para pais**: sai igual (a coluna da família de `mediacao.txt`, os casos dos pais e os manifestos deles não mudaram).
- **O simulado final, as bibliotecas de 36 casos e o nome do curso no catálogo**: tratam dos mesmos temas, agora ensinados nas aulas acima; trocar o nome mexeria no cadastro do staging.

## Conferências

`producao-flat2d/conferir.py`, `regerar_pais_educadores.py --check` (com `fundamentos.py --check` e `praticas-adultos/gerar.ts --check`), `faisca_derivados.py --check` das sete faixas, `verificar-nativo.ts`, `avaliacoes-adultas/simulados.test.ts`, `avaliacoes-adultas/cadastro.test.ts`, `packages/member-shell/tests/pratica-financeira.test.ts`, `docs/aulas-interativas-tecnico/qa/curso-para-pais.test.ts`, `packages/core/tests/aulas-realizador-financas.test.ts` e os `conferir.py` dos pais e do Realizador.

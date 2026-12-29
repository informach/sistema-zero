# Review · Educação financeira em família (pais e responsáveis)

Curso `educacao-financeira-realizador-responsaveis`, para quem cuida de crianças e adolescentes de 5 a 17 anos: 20 aulas, um Faça você nativo com dois casos por aula, simulado final e certificado. Review de 22/12/2026, feito sobre a fonte (`roteiros/curso.json`, `praticas-adultos/*.txt`), os manifestos nativos, os roteiros e as bibliotecas. Referências: Guia de Perfis Pedagógicos (parte comum e as faixas Faísca a Visionário, onde está o que cada idade aprende de dinheiro), BNCC, [Diretrizes pedagógicas](../../../../aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md), [Linguagem comum para adultos](../../../../aulas-interativas-tecnico/DIRETRIZES-ADULTO.md), [contrato de voz](../../../../aulas-interativas-tecnico/DIRETRIZES-VOZ-ELEVENLABS.md), o [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md) e a [proposta de aulas animadas](../../../../propostas/aulas-animadas-2026-12-21/index.html) (pais: Entender para aplicar; família dos cursos para pais: Helena, Júlio, Debinha de 8 e Dedé de 12). O Realizador, de onde vêm as aulas 1 a 14, tem o [review dele](../../../realizador/educacao-financeira/producao-flat2d/REVIEW.md), de hoje.

Todas as correções abaixo estão na fonte e nos derivados regenerados. Ficam iguais o slug do curso, as 20 aulas, as chaves dos clipes, o simulado final, o certificado e as três bibliotecas de casos.

## A decisão sobre os vídeos das aulas 1 a 14

**Os dois vídeos do Realizador ficam, e cada aula ganha um terceiro vídeo próprio, Em casa.**

Os vídeos do Realizador ficam porque ensinam bem o que um adulto precisa saber de dinheiro para acompanhar um filho até os 17 anos: as mesmas ideias, na mesma ordem, que a criança vê no curso da faixa dela (os cursos da Faísca ao Visionário seguem a sequência de temas do Realizador, em mais ou menos aulas: dinheiro e reserva, escolhas, metas, porcentagem, juros, parcelas e inflação, Selic, reserva e risco, renda fixa, poupança, emissores, ações, ganho real e golpes). Foram revistos hoje, falam com o adulto sem presumir renda, dívida ou papel parental e não pedem dados da casa. Regravar a base para os pais seria gravar duas vezes a mesma explicação.

Mas sozinhos eles não fazem um curso para a família, por três razões:

1. **Falam da vida de quem assiste, e não da criança.** André e Débora têm salário, aluguel, caução e corretora. Nada mostra como a ideia chega a uma criança de 5, de 8 ou de 12 anos, que é o que o curso promete na página de venda ("Desejos e necessidades", "Planejamento com valores fictícios", "Como acompanhar decisões em família", em `packages/core/src/course/parent-school.ts`).
2. **A camada da família era uma frase na instrução da prática, igual para todas as idades.** Por exemplo, na aula 1: "Peça ao jovem que conte quem recebe e quem paga em cada etapa da troca." Um "jovem" genérico, colado ao enunciado de um caso de matemática financeira de adulto, sem dizer o que muda aos 5, aos 8 ou aos 15 anos.
3. **Os vídeos terminam num caso que a prática dos pais não resolvia** (achado 1, abaixo).

O Em casa resolve os dois primeiros: um clipe de 86 a 127 s, depois dos dois do Realizador e antes do Faça você, em que a Helena, como mãe, leva a ideia da aula para a família: uma situação real em casa (a Debinha no caixa, o Dedé na vitrine, a mesada que não paga mais o lanche), a ideia, a demonstração em fichas para os pequenos e em extrato, tabela ou barra para os maiores, a régua das quatro idades (5 e 6, 7 a 10, 11 e 12, 13 a 17), uma pergunta com pausa sobre o próprio filho e o que fazer nesta semana. A instrução do segundo caso da prática repete esse convite, agora com "seu filho" e a ação da semana.

| Aula | Em casa | O que muda por idade (Guia de Perfis) |
| --- | --- | --- |
| 1 | O dinheiro que não se vê: o celular na maquininha | Fichas que saem do pote (Faísca, Explorador); extrato inventado com o limite à parte (Inventor); fatura de um mês inventado (13 a 17) |
| 2 | A pressa da vitrine: "só hoje" | Dois objetos para segurar (5 e 6); picolé ou figurinhas (8); o que fica para trás (12); entradas e saídas da semana (13 a 17) |
| 3 | Uma meta com três números: a bicicleta | Meta de poucos dias (5 e 6); papel com casas para pintar (8); quanto por semana e a conferência (12, EF06MA03); planilha (13 a 17) |
| 4 | A porcentagem de quê? A etiqueta do tênis | Metade e dobro (8); dez por cento, um quarto e metade (9 e 10, EF05MA06); desconto sobre a base (12, EF07MA02); descontos seguidos (14, EF09MA05) |
| 5 | Emprestado tem volta | Devolver o que pegou (5 e 6); juros em rodadas de fichas (8); a tabela 100, 110, 121 (12); o rotativo (15 a 17, EM13MAT303) |
| 6 | O mesmo dinheiro compra menos | O punhado de fichas que leva menos picolés (5 a 8); quantos lanches cabem na mesada (12); uma cesta de preços (13 a 17, EM13MAT104) |
| 7 | A notícia na mesa do jantar | O preço do pão (8); notícia e opinião (9 e 10); o que o número mede, pontos ou por cento (12 a 17) |
| 8 | Guardado, mas à mão | Um pote só (5 e 6); dois potes, meta e imprevistos (8); o que pus e o que ganhei (12); prazo e risco (13 a 17) |
| 9 | O que fica combinado: o banco de casa e o anúncio | Combinado desenhado (5 e 6); escrito com a data (8); de que número é cada por cento (12 a 17) |
| 10 | Poupar vem antes do lugar | O pote (5 e 6); o dia marcado (8); o caderno das semanas (12); prazos, sem escolher produto (13 a 17) |
| 11 | Quem guarda o seu dinheiro? | Onde está o pote (5 e 6); lista de três ou quatro lugares (8); envelope, cantina, jogo (12); quem deve e o FGC (13 a 17) |
| 12 | Emprestar ou ser sócio: a barraca da festa | Dividir de um jeito justo (5 e 6); limonada com fichas (8); sócio e credor (12, EF05MA13); ações que sobem e descem (13 a 17) |
| 13 | Agora ou depois: a escolha da avó | Um biscoito agora ou dois depois (5 e 6); o que os doze de depois compram (8); quanto precisa crescer (12); ganho real (13 a 17) |
| 14 | O combinado de segurança: o código no celular | Parar e chamar um adulto (5 e 6, EI03CO10 e EF01CO07); a frase de família (8); o porquê dos sinais (12 a 17) |

Cada orientação foi conferida contra o "Aprender a" e o "Cuidados com a exigência" da faixa citada: nada de porcentagem antes dos 9 anos (o Construtor é a primeira faixa com "Calcular 10%, 25%, 50%, 75% e 100%"), nada de juros com fórmula antes dos 12, nada de produto financeiro real para menores, e, na Faísca, "Ensaiar parar e chamar um adulto diante de mensagem, pedido de nome, foto ou compra", sem "transferir para a criança a responsabilidade de julgar todos os riscos".

## Achados e correções

### 1. O vídeo deixava um caso em aberto que a prática não resolvia

**Problema.** Os dois clipes do Realizador terminam montando um caso do Faça você dele e pedindo um palpite. Nos pais (e nos educadores), o Faça você das aulas 1 a 14 era outro, de `praticas-adultos/fundamentos.txt`, e a pergunta do vídeo ficava sem resposta.

**Evidência.** Aula 1, fim do clipe 1: "Agora a mostra de fotografia de uma associação de bairro: oitocentos e vinte reais em caixa, com cem reservados. [...] Antes de fazer a conta, um palpite: testando uma de cada vez, quais impressões cabem sem mexer na reserva?" Logo depois, o Faça você dos pais perguntava: "Uma feira tem três bancas. A primeira compra seu livro por R$ 20, e a terceira vende a bola por R$ 18. [...]". O mesmo nas 14 aulas.

**Correção.** A prática das aulas 1 a 14 das duas formações agora resolve os dois casos que os vídeos deixam em aberto: Explore o caso é o do clipe 1, Aplique em outro caso é o do clipe 2, com os mesmos dados, a mesma pergunta, as mesmas opções e o mesmo apoio do Faça você do Realizador. O novo `praticas-adultos/fundamentos.py` gera o `fundamentos.txt` a partir de `realizador/.../roteiros/faca-voce.json` e guarda só a terceira opção das previsões de duas opções e a devolutiva, conferidas a mão; o `regerar_pais_educadores.py` chama o script (com `--check`, recusa o arquivo fora da fonte). As 14 condições de apoio do primeiro caso (`cenarios.txt`) foram refeitas com outros números para cada caso novo. A coluna dos educadores em `mediacao.txt` continua a mesma e segue o tema de cada aula.

### 2. As aulas 15 a 20 não falavam do dinheiro da casa

**Problema.** As seis aulas próprias eram sobre a plataforma e a prova, e não sobre a vida financeira da criança. Mesada, pedidos, compra por impulso, compras em jogos, tarefas pagas, dinheiro de presente e o primeiro salário do adolescente não apareciam. A única menção à mesada era para dizer que ela não é necessária.

**Evidência.** "Os três macrotemas da preparação incluem planejamento financeiro, renda fixa e renda variável." "Depois do curso, a biblioteca básica trabalha o reconhecimento das relações e os fundamentos que a pessoa ainda precisa construir." "Na edição de dois mil e vinte e sete consultada, Anos Iniciais tem quinze questões e noventa minutos." E, na verificação: "É preciso estabelecer mesada para a criança aprender o curso? Não."

**Correção.** O módulo foi refeito em seis aulas sobre o papel de quem cuida, sem perder nenhum tema antigo (todos continuam, agora dentro de uma situação de casa):

| Aula | Clipe 1 | Clipe 2 | Temas antigos que entram |
| --- | --- | --- | --- |
| 15 · Dinheiro em casa, do tamanho de cada idade | Falar de dinheiro sem pôr a criança nas contas (as contas do Júlio, a família de dez fichas) | O que cabe em cada idade (a feira: o troco da Debinha, o quilo do Dedé) | Dinheiro sem vergonha ou obrigação; Conhecer a faixa e observar a pessoa |
| 16 · Mesada, tarefas e presentes | Mesada como treino (as figurinhas de sábado, o brinquedo de quarta) | Tarefa, presente e trabalho extra (as duas listas, o carro lavado com o pai) | novo |
| 17 · Pedidos, impulso e telas | Quando o pedido chega no caixa (sim, não, agora não, vamos planejar) | Compras dentro do jogo (moedas, caixa surpresa, senha com os adultos, apostas proibidas a menores) | Telas, anúncios e pedidos de ajuda |
| 18 · Ajudar sem tomar a decisão | Ajudar sem dar a resposta (ajuda de acesso e ajuda de resposta) | O erro como pista (a devolutiva que dá para conferir, os três níveis das atividades) | Acompanhar sem tomar a decisão; Explicar uma conta sem pular a ideia; Usar as três bibliotecas; Dar devolutiva e retomar |
| 19 · Conversas com o adolescente | Promessas de ganho fácil (regra, quem paga e risco, sem recomendar produto) | O primeiro dinheiro do adolescente (reserva primeiro, parcela, limite e código) | Conversar sobre economia e investimentos |
| 20 · Rotina, olimpíada e plano da família | Rotina possível e olimpíada sem promessa (treino e simulado; a OLITEF começa no 3º ano) | O plano da família (quatro movimentos, registro de quatro colunas) | Organizar uma rotina possível; Preparar a experiência de prova; Lidar com expectativas de resultado; Montar o plano de acompanhamento |

As três bibliotecas de casos (36 casos, `bibliotecas/atividades-de-formacao.json`), o simulado final (10 questões: orçamento, preços, percentuais, crédito, poder de compra, liquidez, segurança, conversas em família, devolutiva e acompanhamento) e o certificado ("concluiu o curso Educação financeira em família") continuam válidos: tratam dos mesmos doze temas, agora ensinados nas aulas acima.

### 3. A fala era texto escrito, sem molde, e dava a resposta da própria pergunta

**Problema.** Cada clipe das aulas 15 a 20 era um ensaio de três parágrafos lido em voz alta, sem situação, sem personagem, sem pausa, e terminava perguntando e respondendo na mesma frase. Os Na tela eram genéricos ("destacar somente os objetos, dados e a relação deste trecho").

**Evidência.** "Para conferir a ideia: O adulto leu a pergunta, e a criança apontou a resposta. O apoio invalida a decisão? Não. Registre leitura apoiada e decisão da criança; confira a compreensão em outra situação." O mesmo formato nos doze clipes.

**Correção.** Os doze clipes foram reescritos no molde da casa: situação real em casa, ideia, demonstração, uma pergunta sobre o próprio filho com pausa de 4 s e o que fazer nesta semana. Têm storyboard, cena, vozes e Na tela montado das mesmas linhas de cena (`falas.py`, `cenas_dados.py`, `gerar.py`).

### 4. Tag de voz fora da lista da casa e apresentadora a definir

**Evidência.** Todos os parágrafos do meio usavam `[engaging, conversational voice]`, que não está em `docs/aulas-interativas-tecnico/qa/direcoes-voz.json`; o `curso.json` dizia `"presenterAvatar": "a-definir-Helena-ou-Julio"`.

**Correção.** Uma direção da lista por parágrafo (`voiceTags`) em todos os 26 clipes próprios; a apresentadora é a Helena, e o Júlio entra como pai, sem fala e sem dar aula.

### 5. Casos da prática que o vídeo novo entregaria

**Problema.** Ao reescrever as aulas 15 a 20, dois casos antigos de `responsaveis.txt` passaram a ser respondidos pelo próprio vídeo: "Uma conversa sobre orçamento em casa deixa a criança preocupada com as contas. Como continuar?" (o clipe 15.1 mostra exatamente isso) e "Uma tela de jogo diz que é preciso pagar para liberar um prêmio" (o Em casa da aula 14 ensina a regra de propósito, por ser de segurança). E três temas novos não tinham caso.

**Correção.** Os doze casos seguem as novas aulas, dois por aula, sempre numa situação diferente das do vídeo: o colega "pobre" (15), o adiantamento do adolescente (16), o tênis de marca e as compras do próprio dinheiro no jogo (17), o grupo que promete dobrar o dinheiro se trouxer amigos e o celular em doze parcelas do aprendiz (19), além de seis casos antigos que continuam bons (fichas contadas duas vezes, ingresso e transporte, fichas e tabela, parcela sem a entrada, simulado cronometrado, plano ajustável). O `conferir.py` recusa, na fala de cada aula, a resposta dos seus dois casos; e recusa, no Em casa, qualquer número dos dois casos do Faça você da aula.

### 6. Dois defeitos do caminho de geração

- **A marca de retirada do certificado se perdia.** O `regerar_pais_educadores.py` regravava a aula 20 a partir do gerador quando o título mudava, e o `retireBlockKeys: ["certificado"]` (a marca de que o certificado saiu da aula 20 para o simulado final) sumia; o `simulados.test.ts` reprovava. Agora a marca passa do manifesto antigo para o novo.
- **O workflow `olitef-review` apagaria o Na tela dos pais.** O `construir.py derivados` escrevia o Na tela genérico em todo público fora das sete faixas. Agora os pais ficam de fora, como as faixas, e a primeira linha do roteiro deles é a mesma que o `gerar.ts` escreve.

## Personagens e vozes

- **Helena**: professora e mãe, voz de todos os clipes próprios.
- **Debinha (8 anos)**: uma frase em 7 clipes, aulas 1, 5, 11, 13, 16, 17 e 20 ([lote](../vozes/debinha-videos.elevenlabs.txt)).
- **Dedé (12 anos)**: uma frase em 10 clipes, aulas 2, 3, 4, 6, 7, 9, 12, 14, 18 e 19 ([lote](../vozes/dede-videos.elevenlabs.txt)), com tom da lista quando é desânimo, plano ou pressa.
- **Júlio**: o pai, sem fala. **Zappy**: fora dos clipes dos pais; abre o curso no clipe do Realizador e fica nas atividades.

Nenhuma frase deles responde à pergunta do vídeo ou do Faça você; nenhuma está na pausa; no máximo um clipe com voz deles por aula; a Helena não cita nem repete o que eles disseram (`zappy_no_video.py`, pelo `conferir.py`).

## O que continua como estava, e por quê

- **Os 28 clipes do Realizador**, sem nenhuma mudança: estão certos para os dois públicos. Os títulos das aulas 1 a 14 seguem os dele.
- **Os educadores**: saem do mesmo gerador e ganharam a mesma correção do achado 1 (a prática das aulas 1 a 14 resolve o caso do vídeo); o módulo próprio deles e a coluna de `mediacao.txt` foram revistos depois, na revisão dos educadores (vídeo "Na sala" com o Júlio, `educadores/educacao-financeira/producao-flat2d/`).
- **O nome do curso no catálogo** ("Acompanhar a aprendizagem financeira") e os slugs: trocar o nome mexe no cadastro já feito no staging; a página de venda e o certificado já usam "Educação financeira em família".

## Conferências

`producao-flat2d/conferir.py`, `regerar_pais_educadores.py --check` (com `fundamentos.py --check` e `praticas-adultos/gerar.ts --check`), `faisca_derivados.py --check` das sete faixas, `verificar-nativo.ts`, `avaliacoes-adultas/simulados.test.ts`, `packages/member-shell/tests/pratica-financeira.test.ts`, `docs/aulas-interativas-tecnico/qa/curso-para-pais.test.ts`, o `conferir.py` do Realizador e `packages/core/tests/aulas-realizador-financas.test.ts`.

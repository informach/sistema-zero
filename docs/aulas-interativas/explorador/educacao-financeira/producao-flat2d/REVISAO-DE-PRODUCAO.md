# Descobrindo o dinheiro · revisão de produção

## Conferência do curso

Aos 7 e 8 anos, primeiro se vê o que aconteceu com a ficha, depois se dá nome ao que aconteceu. Introduza cada termo com uma situação que a criança possa representar, checar e contar de volta. Use números, ilustrações e fala curta em conjunto. Trate os produtos e indicadores financeiros como exemplos para estudar. Mantenha os pagamentos e os cadastros reais sob responsabilidade do adulto.

Os roteiros e os storyboards contêm 42 clipes. Os 19 manifestos levam a 47 desafios, com dois ou três em cada aula. Os três clipes das aulas 2, 9, 15 e 16 não são um modelo para inferir a quantidade de desafios de outras aulas. Leia os casos de `roteiros/faca-voce.json` na ordem do manifesto e abra a atividade.

- O verificador de âncoras e os pré-requisitos da Vila passaram. Conferi os identificadores de ilustração usados pelos desafios. Na revisão inicial, as 19 verificações de reconstrução no servidor e os 304 testes de interface financeira passaram.
- Nas aulas 3, 4, 5, 8, 9, 11, 14 e 19, revisar a passagem para a prática antes de gravar. Na 3, a separação dos cartões da chuva vem antes dos gastos. Na 4, a comparação de preços precede o cofrinho. Na 5 há uma divisão em metades. Na 8 há parcelas antes da feira e nomes dos pagamentos no fim. Na 9 é preciso ligar os nomes ao que indicam. Na 11 há um depósito e a distinção entre plano e surpresa. Na 14, o calendário vem primeiro. A 19 começa com uma comparação que inclui o frete.
- Nas demais, cruzar a última fala com as ações e os rótulos reais. Verificar a pergunta seguinte a cada ação. Conferir o verbo usado, o resultado na tela e o tempo para a criança pensar. Para cada aula, registrar abaixo o que passou por revisão individual.
- Para refazer a 1, rode `python -B scripts/cursos/estudio/trocas_explorador.py` na raiz. A arte de cada troca sai tanto em SVG para o vídeo quanto em `trocas-vila.json` para o jogo. Confira o celular em `explorador-troca.spec.ts`. O nome do curso no estúdio é `olitef-explorador-fundamentos`. O ajuste do tempo de fala da parte 2 depende da tomada original. Reavalie a pausa se trocar a voz.

## 1 · Dinheiro, troca e Pix

- Debinha quer um livro e Dedé prefere cartas. A bola, o livro e as cartas aparecem antes da pergunta. A livraria mostra a ficha de brincadeira. A criança conta na carteira e só depois de quatro segundos Helena e Debinha mostram dois dedos.
- Na parte 2, as fichas passam entre as contas sem duplicar. A avó faz a operação. Na passagem para a atividade aparecem o livro, a conta de brincadeira e os cartões nos dois grupos. Não se mostra a resposta da pergunta sobre o jogo de cartas nem a classificação.
- Em tela de 390 × 844, testei a devolução de ficha, o pagamento incompleto, a nova tentativa e a segunda pergunta. Repeti o percurso no Pix e conferi a correção de um cartão mal classificado. Agora o grupo desativado tem nome acessível diferente da resposta. Os cartões mostram os dois objetos da troca.
- No MP4 de 160,37 s a 30 fps, o corte tem 3,29 s de silêncio. Medi −18,4 LUFS e pico de −2,6 dBTP. Conferi as duas contagens, a pausa do Pix, o final e os 46 quadros da troca com Zappy. Reabri um EdAula e dois EdSVG. O teste da atividade em celular e os 23 testes de regras financeiras e gestos passaram.

## 2 · Cédulas, moedas e troco

- O vídeo nomeia o real e apresenta exemplos de notas e moedas. Na pergunta do Zappy, compare as moedas de cinco e dez centavos. A primeira é maior e vale menos. Referências do Banco Central sobre [cédulas e moedas](https://www.bcb.gov.br/cedulasemoedas) e [diâmetros da segunda família](https://bcb.gov.br/dinheirobrasileiro/segunda-familia-moedas.html).
- A interrogação fica entre a moeda de 25 centavos e a de um real até a resposta. Só depois da pausa, Helena e Debinha abrem quatro dedos. A equivalência aparece com as quatro moedas. Na padaria, a nota de dez fica abaixo da etiqueta de seis. A contagem de sete até dez associa uma moeda a cada passo. A conferir, preço e troco somam o valor pago.
- Na leitura da etiqueta, R e cifrão aparecem separados e depois juntos. A vírgula distingue os reais dos centavos. O preço da bala tem zero reais. A atividade reaproveita a arte dos grupos e das etiquetas em seis cartões. Testei as três etapas em celular, incluindo tentativa incorreta, correção de grupo, devolução de ficha e conclusão.
- Para reproduzir a arte e as receitas, rode `python -B scripts/cursos/estudio/moedas_explorador.py` e formate as receitas com Biome. Os arquivos compartilhados da Vila precisam estar no checkout. Rode `explorador-moedas.spec.ts` e `explorador-troca.spec.ts` juntos se alterar as dimensões dos cartões.
- O arquivo final tem 195,4 s a 30 fps, −18,5 LUFS e pico de −2,6 dBTP. Cortes de 3,25 e 3,17 s. Conferi a narração nas duas passagens e no final, os 137 quadros de diálogo e a reabertura de um EdAula com três EdSVG.

## 3 · Escolher e anotar

- A Debinha quer a bola. A nuvem e a chuva mostram por que a capa precisa vir antes. Na atividade, a nuvem substitui a figura que já mostrava a criança com a solução. A rodada de pagamento agora pede que a criança toque nas moedas.
- Na folha de orçamento as oito fichas recebidas continuam registradas enquanto a carteira muda. As compras de três e duas fichas entram na coluna das despesas. A criança tem tempo para contar o que sobrou antes da conferência. O convite final antecipa as três ações da prática.
- Testei os três desafios em tela de 390 × 844 com erros, correção e conclusão em `explorador-escolhas.spec.ts`. Os 23 testes de regras e gestos passaram. Para reproduzir os desenhos e as receitas, rode `python -B scripts/cursos/estudio/escolhas_explorador.py` e formate as duas receitas com Biome. O ajuste da voz de Helena depende da tomada indicada no arquivo.
- O MP4 de 141,17 s a 30 fps tem 3,28 s de silêncio no corte, −18,4 LUFS e pico de −2,5 dBTP. Conferi a transição, o final e a animação dos 113 quadros de diálogo com Debinha e Zappy. Reabri o EdAula e os dois EdSVG.

## 4 · Comparar e planejar

- A mesma caixa de suco aparece nas duas lojas. A criança faz uma previsão antes de ouvir Zappy. O frete vem depois. As seis fichas entram no ritmo da contagem, de onze a dezesseis, ao lado do quadro. Só o resultado entra na coluna Total.
- A pergunta do cofrinho mantém os espaços sem destaque durante a espera. Helena e Dedé mostram quatro dedos na resposta. O depósito de duas fichas muda a semana e preenche duas janelas. O convite final mostra Entrega, Total e os dois botões de semana na ordem da atividade.
- O quadro agora aceita dados específicos para a segunda rodada em `painel.mudanca`. Na entrega grátis, o frete muda para zero e os totais ficam ocultos. Com uma semana sem depósito, o quadro passa de 2, 4, 6 para 2, 2, 4. A leitura em voz alta acompanha os novos dados. Testei em 390 × 844 os dois percursos, as tentativas erradas, as correções e a conclusão em `explorador-orientacoes.spec.ts`. Passaram os 23 testes de regras e gestos.
- Para reproduzir as artes do jogo e as receitas rode `python -B scripts/cursos/estudio/planos_explorador.py`. Formate as receitas e `planos-vila.json` com Biome. Ao alterar a direção, rode `gerar_storyboards.py` antes de `faisca_derivados.py --faixa explorador` para atualizar também a descrição de tela.
- O MP4 de 138 s a 30 fps tem 3,22 s de silêncio no corte, −18,4 LUFS e pico de −2,6 dBTP. Reabri um EdAula com dois EdSVG. Verifiquei os 191 quadros de diálogo com Zappy e Dedé, o áudio no corte, na contagem e na passagem para a atividade.

## 5 · Metade e desconto

- Na gincana, as oito fichas vão alternadamente para as duas equipes. O exemplo de seis desfaz a ideia de que metade é sempre quatro. A Helena, a Debinha e o Dedé mostram três dedos apenas na resposta. Conferi a forma dos dedos ampliada. O Zappy fica fora dos cartões e do texto durante a pergunta.
- No caso do carrinho, dez é o preço anterior, oito é o preço a pagar e duas fichas formam o desconto. A chamada para o jogo volta à primeira atividade. A cena mostra as fichas no azul, o toque para transferir uma ao verde, a divisão igual e só então o botão Conferir.
- A rodada nova usa `painel.mudanca` para mostrar duas fichas chegando às duas equipes com quatro em cada uma. Na outra promoção, dez fichas voltam a ficar juntas. Conferi a atividade em tela de 390 × 844, com devolução, erro, segunda tentativa, mudança dos valores e conclusão em `explorador-metade.spec.ts`. Os 19 testes de reconstrução passaram.
- Rode `python -B scripts/cursos/estudio/metade_explorador.py` e formate as receitas e `metade-vila.json` com Biome. Confira a pausa na primeira pergunta e o “Oba” do Dedé se mudar a gravação.
- O MP4 de 136,57 s a 30 fps tem 3,26 s de silêncio no corte, −18,5 LUFS e pico de −2,6 dBTP. Conferi o áudio, os 147 quadros de diálogo do Zappy e do Dedé e a reabertura do EdAula com dois EdSVG. Os cinco testes de gestos passaram, inclusive a verificação da espera para mostrar os três dedos.

## 6 · Por cento

- As fileiras ocupam o painel de dez por dez. A metade cobre cinco colunas. A cruz separa os quatro quadrantes e fica visível durante a pausa. Helena e Debinha mostram quatro dedos na resposta. O Zappy e a legenda da metade ocupam lados opostos.
- O preço de dez reais se divide em dez moedas de um real. O desconto leva uma moeda e o preço passa a nove reais. As duas barras de comprimentos diferentes mostram que a parte pintada depende do tamanho do todo.
- A prática agora desenha os painéis de 25%, 50% e 100% nos cartões. Na segunda pergunta, o painel da soma usa cores distintas sem sobreposição. Quando o preço muda, a tela troca a divisão anterior por vinte fichas em dez grupos. O teste `explorador-porcentagem.spec.ts` cobre erro, correção, leitura dos dois saldos, troca de preço e conclusão em 390 × 844.
- Para reproduzir os novos desenhos e as receitas, rode `python -B scripts/cursos/estudio/porcentagem_explorador.py` e formate as receitas e `porcentagem-vila.json` com Biome. Se a voz mudar, reveja a saída do Zappy antes do “Isso” da Helena.
- O MP4 de 136,8 s a 30 fps tem 3,16 s de silêncio no corte, −18,4 LUFS e pico de −2,5 dBTP. Ouvi as trocas de voz, a passagem de parte e o convite final. Conferi 186 quadros de diálogo no pacote reaberto com um EdAula e dois EdSVG. Os 24 testes de regras financeiras e gestos passaram.

## 7 · O tempo e os juros

- O Dedé escolhe quando devolver tudo de uma vez. Se pagar depois da primeira rodada, serão onze fichas. Se esperar duas, doze. As dez fichas azuis permanecem na mesa. A pergunta pede só as douradas, que representam os juros. Depois da pausa, Dedé e Helena mostram dois dedos.
- As trilhas usam uma taxa de brincadeira de 100% por rodada para a criança conseguir acompanhar as fichas inteiras. A de cima soma duas a cada rodada. A de baixo só dobra por causa dessa taxa. A narração deixa explícito que outra taxa muda o resultado. Para a diferença entre as bases de cálculo, consulte o [Glossário de cidadania financeira do Banco Central](https://aprendervalor.bcb.gov.br/content/cidadaniafinanceira/documentos_cidadania/Informacoes_gerais/glossario_cidadania_financeira.pdf#page=40).
- A última fala orienta a abrir primeiro as rodadas do empréstimo e só depois comparar as trilhas. O teste `explorador-juros.spec.ts` passou em 390 × 844 com os dois quadros, revelação das colunas na ordem, erro e recuperação nas quatro perguntas e conclusão.
- Para reproduzir a arte e as receitas, rode `python -B scripts/cursos/estudio/juros_explorador.py` e formate as receitas e `juros-vila.json` com Biome. Reavalie o começo de “Ué” e o alinhamento da pergunta do Zappy se trocar a tomada.
- O MP4 de 171,27 s a 30 fps tem 3,37 s de silêncio no corte, −18,4 LUFS e pico de −2,6 dBTP. Conferi as duas perguntas, a entrada de Zappy e o convite final. Os 87 quadros da troca de voz passaram no pacote reaberto com um EdAula e dois EdSVG. Os 24 testes de regras e gestos passaram.

## 8 · Parcelas e preços que mudam

- A bicicleta custa seis fichas à vista ou nove em três semanas. Só depois de mostrar a soma entram as três fichas da diferença. Uma segunda oferta tem o mesmo total nas duas modalidades. O cartão também permite parcelar. A família precisa contar com o pagamento da fatura. Consulte o [guia do Procon-SP](https://www.procon.sp.gov.br/wp-content/uploads/2020/11/EducacaoFinanceira_junho2020-1.pdf#page=23).
- Dedé troca pares de fichas por maçãs. A criança tem quatro segundos para pensar antes de ver os dois grupos de cinco. As sacolas mostram a mudança no poder de compra. A câmera abre para outras barracas antes de nomear a inflação, pois a alta de uma fruta sozinha é insuficiente. Veja a [explicação do Banco Central](https://www.bcb.gov.br/controleinflacao/oqueinflacao).
- O convite mostra na ordem os botões de 2ª e 3ª semana ao lado de Ver como, Hoje e os cartões acima dos nomes. O teste `explorador-parcelas.spec.ts` passou com toque em 390 × 844, inclusive respostas incorretas, correção das associações e conclusão. A bicicleta do jogo e a do filme usam os mesmos traços.
- Para reproduzir as ilustrações e as duas receitas, rode `python -B scripts/cursos/estudio/parcelas_explorador.py` e formate as receitas e `parcelas-vila.json` com Biome. A tomada `fala-helena-exp-fin-8` corrige “uma por semana”. Use `regravacao: true` em `dialogos` exclusivamente para uma substituição da própria locutora. A emenda preserva a voz, a legenda e a boca da professora. Se as gravações mudarem, refaça o alinhamento de “à vista”, da intervenção de Debinha e do final de “maçãs” de Zappy antes de “Olha a etiqueta”.
- O MP4 tem 161,8 s, com 3,26 s de silêncio entre partes, −18,2 LUFS e pico de −2,6 dBTP. Conferi a troca da locutora, as falas dos convidados, a pausa da feira, o corte e o convite final. Os 184 quadros de diálogo passaram novamente com o pacote reaberto, que contém dois EdSVG vinculados ao EdAula. Passaram os 24 testes de regras e gestos e o teste específico de regravação.

## 9 · Notícias de preços e de juros

- A notícia do sorvete retoma a feira da aula anterior. A cesta recebe comida, roupa, transporte e remédio. A comparação de R$ 100 e R$ 105 é uma simulação didática. Na vida real, o índice é calculado pelo IBGE e considera os pesos dos gastos das famílias. Consulte a [explicação do IBGE sobre inflação](https://www.ibge.gov.br/explica/inflacao.php).
- O maestro e os músicos introduzem a ideia de influência. As taxas de 10% e 12% são fictícias. A comparação seguinte, em fichas, é um exemplo separado de dois empréstimos de mesmo valor e prazo. Nenhuma taxa de empréstimo é calculada aplicando diretamente a Selic. As palavras “costuma” e “meta” são importantes. Veja a [explicação da taxa Selic pelo Banco Central](https://www.bcb.gov.br/controleinflacao/taxaselic).
- A terceira parte retoma a banda, contrasta a decisão do Copom com o preço do pão e mostra os controles Este mês e Depois abaixo de Ver como na visualização estreita. A notícia do jogo não antecipa mais a resposta. Os cartões usam os mesmos ícones de cesta, ponteiro e grupo do vídeo. O teste `explorador-noticias.spec.ts` passou com toque em 390 × 844, seis perguntas, erro, correção e conclusão.
- Use `python -B scripts/cursos/estudio/noticias_explorador.py` e formate as três receitas e `noticias-vila.json` com Biome. No segundo vídeo use a tomada `fala-zappy-exp-fin-9-bicho` com a direção `[curious, very clear Brazilian Portuguese, playful]`. Ao regravar, confira o som de “li” em “Selic” e recalcule os tempos das duas perguntas do Zappy.
- O MP4 de 220,7 s tem 3,18 s e 3,21 s de silêncio nos dois cortes, −18,3 LUFS e pico de −2,5 dBTP. Conferi a pronúncia, as duas emendas do Zappy, as três pausas de raciocínio e o convite. Os 133 quadros com fala do Zappy passaram no pacote reaberto com os três EdSVG e o EdAula. Os 24 testes de regras e gestos passaram.

## 10 · O que um lugar produz

- Antes da gravação, troquei a pergunta sobre o que existia ontem. Tanto a bola quanto a bicicleta já existiam. Agora a pergunta é “O que só mudou de dono?”. Vemos a bola sair da mão do Dedé e chegar às mãos do amigo. A roda com a chave representa o serviço prestado pela oficina. Na segunda parte, a criança pode lembrar do pão e do conserto antes de distinguir as três siglas.
- A comparação usa a produção final para o consumidor. Um conserto novo conta como serviço. A revenda direta entre amigos não cria outra bola. A pergunta seguinte diferencia a produção do lugar da renda de cada família. Consulte o [IBGE sobre o PIB](https://www.ibge.gov.br/explica/pib.php).
- O grupo “Só mudou de dono” e o novo desenho do conserto aparecem na atividade e na demonstração. O enunciado das notícias evita antecipar os pares. O teste `explorador-producao.spec.ts` passou com toque em 390 × 844. Ele coloca o serviço no grupo errado, verifica a indicação de erro, corrige, responde sobre as famílias e repete o percurso com notícias.
- Rode `python -B scripts/cursos/estudio/producao_vila_explorador.py` e formate as receitas e `producao-vila.json` com Biome. A fala da bicicleta usa `fala-debinha-exp-fin-10-bike` com a direção `[warm and happy, very clear natural Brazilian Portuguese]`. Confira a primeira sílaba de “minha”. A correção da Helena usa `fala-helena-exp-fin-10-sigla` e inclui a frase seguinte à resposta, com a direção `[upbeat, encouraging voice, Brazilian Portuguese]`. Confira todas as letras de IPCA e a transição para a atividade.
- O verificador editorial também detecta repetições consecutivas de oito ou mais palavras antes da gravação.
- O MP4 de 135,67 s tem 3,17 s de silêncio entre partes, −18,3 LUFS e pico de −2,6 dBTP. Conferi o início das duas falas da Debinha, o passe da bola, a pronúncia da resposta e a troca de quadros em 2min10s. O painel e Conferir saem juntos. Os 157 quadros de diálogo passaram com os dois EdSVG e o EdAula reabertos. Passaram os 24 testes de regras e gestos.

## 11 · Guardar para usar depois

- O cofrinho começa com três fichas. Duas entram e a tampa fecha. Aguarde os quatro segundos até a resposta antes de mostrar as mãos abertas. A fala “cinco” fica inteira depois da pausa. Compare o exemplo de rendimento no banco com a linha vazia do cofre.
- O dia do passeio precisa aparecer no calendário enquanto as duas caixas ainda estão visíveis. Dedé fala depois que a Helena termina “passeio”. Na tabela, destaque Amanhã, depois Dia 5 e deixe a última coluna aberta. Para retomar a ideia de ter acesso ao dinheiro quando for necessário, use a goteira. Veja a [orientação do Portal do Investidor sobre reservas](https://www.gov.br/investidor/pt-br/penso-logo-invisto/planejamento-e-gestao-de-reservas-financeiras).
- A tela passa a chamar o total de “Fichas juntas”. A pergunta seguinte mostra uma ficha a mais entrando amanhã. Na classificação, um pneu que furou de repente e uma goteira distinguem os imprevistos do passeio marcado. O teste `explorador-poupar.spec.ts` percorreu as três tarefas por toque, verificou os valores da tabela e corrigiu respostas erradas.
- Rode `python -B scripts/cursos/estudio/poupar_explorador.py` e formate as receitas com Biome. Preserve os ajustes de tempo vinculados às tomadas e confira de ouvido o limite entre as duas vozes.
- MP4 de 154,53 s, com 3,23 s de silêncio no corte, −18,5 LUFS e pico de −2,5 dBTP. Reabri o EdAula e os dois EdSVG, conferi os 76 quadros do diálogo do Dedé e ouvi a pergunta, a troca de vozes, a emenda e a instrução final. Passaram os 24 testes de regras e gestos.

## 12 · Renda fixa

- A criança compara três propostas para emprestar a bola. Só uma será escolhida. Em uma delas, sem gols, Debinha fica sem fichas. Na outra, ainda recebe duas. Substituí “Pode mudar”, que também servia para o bilhete misto, por “Só por gol”. O roteiro e os cartões agora permitem resolver a tarefa sem calcular porcentagens.
- Os gols ilustram a regra de cálculo. Na comparação com o banco, o ganho pode acompanhar uma taxa ou combinar uma taxa já definida com o IPCA. A cena da carteira vazia separa a regra do risco de não receber. Referência do [Portal do Investidor sobre as formas de remuneração](https://www.gov.br/investidor/pt-br/investir/antes-de-investir/entenda-as-caracteristicas-dos-investimentos/renda-fixa-x-renda-variavel).
- Desenhei a bola de futebol, o gol, as fichas, o cadeado, o marcador de agulha e as combinações em `bilhetes_explorador.py`. Gere as ilustrações da atividade e do estúdio com esse script. Formate as receitas com Biome. O teste `explorador-bilhetes.spec.ts` validou os dois desafios em 390 × 844, inclusive troca de grupo e correção das perguntas de risco e Selic.
- Confira “duas” e “prefixada” depois das pausas. Só mostre os dedos e as fichas após a pergunta. No segundo clipe, mostre as três opções sem escolher por quem está assistindo. Na passagem para o jogo, destaque os bilhetes, os grupos e o botão embaixo de Ver como.
- MP4 de 150,33 s a 30 fps. O corte tem 3,20 s de silêncio, o volume integrado é −18,2 LUFS e o pico é −2,6 dBTP. Conferi a demonstração dos controles, as duas pausas, o fim do vídeo e a reabertura do EdAula e dos dois EdSVG. Passaram os 24 testes de regras e gestos.

## 13 · Os números que os combinados seguem

- Use o mesmo valor em um único dia de faz de conta para comparar as partes do rendimento. Os dez e os cinco representam ganhos em fichas. Zappy pensa que o dinheiro dobra. Helena corrige mostrando duas linhas iguais. Só mude a segunda linha para 50% depois do exemplo de 100%. A [B3 explica a Taxa DI](https://borainvestir.b3.com.br/glossario/taxa-di/), a média de juros das operações entre instituições financeiras.
- A segunda pergunta do quadro trocava o valor de referência sem trocar a tabela. O novo dia agora mostra 20 nas duas linhas e oculta os ganhos. Na atividade seguinte, a criança coloca o IPCA em Preços e pode rever qualquer associação. O teste `explorador-taxas.spec.ts` em 390 × 844 percorreu os dois desafios com toques e testou o erro “100 fichas”, a correção da cesta e a conclusão.
- O gerador `taxas_explorador.py` cria o cartaz, os bancos, os gráficos, a sopa da Debinha, o painel em três estados e o destaque dos quatro cartões. Formate as receitas com Biome. Ouça a troca de voz no cartaz e na sopa. Confira se ninguém diz “Oba” antes do Zappy e se a Debinha termina “números” antes da retomada da Helena.
- MP4 de 143,67 s, 3,21 s de silêncio no corte, −18,5 LUFS e pico de −2,5 dBTP. Os percentuais são parte da tabela para saírem junto com ela. Conferi a troca em oito quadros do MP4 final, ouvi as emendas e reabri o ZIP com EdAula e dois EdSVG. Foram conferidos 84 quadros de diálogo do Zappy e 62 da Debinha. Passaram os 24 testes de regras e gestos.

## 14 · Poupança e Tesouro Nacional

- A família deposita em 5 de março. O exemplo compara retirar tudo no dia 20 com manter o valor até 5 de abril. As falas, os calendários e a consulta da atividade distinguem a data de saque da data de rendimento. Consulte o [glossário do Banco Central](https://bcb.gov.br/nor/relcidfin/glossario.html).
- A família decidiu esperar a data combinada. Cada plano tem o mesmo prazo de um título do exemplo. Evite afirmar que nunca se pode vender antes. O [Tesouro Direto explica a venda antecipada a preço de mercado](https://www.tesourodireto.com.br/data/files/D4/02/8D/39/875FB610FAC28EB6018E28A8/Entenda_tabela.pdf#page=2).
- O teste `explorador-tesouro.spec.ts` passou no modo de toque em 390 × 844. Ele abre Dia 20, depois Próximo dia 5, erra o rendimento e corrige, compara os prazos, confere a nova ilustração da família e do cofre e conclui as três associações finais.
- Rode `tesouro_explorador.py` para criar também a figura `caminhoTesouro` e formate as receitas com Biome. A mão acompanha seis trechos sem retornar ao repouso entre eles. Na pausa de quatro segundos, verifique o encontro com o cofre. Só depois aparece o dinheiro. Na volta, a seta aponta para a família.
- MP4 de 153,40 s. O corte tem 3,26 s de silêncio, −18,4 LUFS no vídeo e pico de −2,6 dBTP. Reabri o EdAula e os dois EdSVG, conferi os 112 quadros de diálogo do Zappy e ouvi a troca de vozes, as pausas, o corte e a instrução final. Os 24 testes de regras e gestos passaram.

## 15 · Tesouro Direto e CDB

- A história retoma o livro de dinossauros do Dedé. As cinco folhas com doze fichas cada representam os 60 pagamentos mensais. Na atividade, a linha Mesada mostra “Ainda não”, “Todo mês” e “Acabou”. O prazo dos pagamentos não determina o fim dos estudos nem garante uma vaga. Veja o [cálculo do Tesouro Direto para o Educa+](https://www.tesourodireto.com.br/lumis/portal/file/fileDownload.jsp?fileId=8A94D49891FCD0C7019223FD7C5C2B11).
- A avó empresta ao banco. A seta se inverte só depois que a criança escolhe quem devolve. Os cartões do jogo ganharam a seta que o enunciado mencionava. Eles distinguem o banco do cofre do governo. Veja o [glossário do Banco Central sobre o CDB](https://bcb.gov.br/content/cidadaniafinanceira/documentos_cidadania/Informacoes_gerais/glossario_cidadania_financeira.pdf#page=19).
- Na última parte, mantenha a condição de esperar até a data combinada. O jogo reaproveita os símbolos dos bilhetes da aula 12. A comparação distingue conhecer a taxa inteira de conhecer apenas a parte fixa de uma taxa que também acompanha o IPCA. Veja a [descrição dos títulos pelo Tesouro](https://www.tesourodireto.com.br/lumis/portal/file/fileDownload.jsp?fileId=8A94D4988608850F018660E32BE60FE9#page=1).
- O gerador `educa_explorador.py` usa as peças anteriores da Vila. Formate as três receitas com Biome. O teste `explorador-educa.spec.ts` em 390 × 844 passou com erros propositais na duração, na vaga, no destino do Educa+ e na pergunta sobre Selic.
- MP4 de 197,97 s com três partes e 76 legendas. Cada corte ficou com 3,22 s de silêncio. O volume é de −18,3 LUFS, com pico de −2,6 dBTP. Conferi os dois cortes, as pausas, a instrução final e os 61 quadros do diálogo do Dedé com EdAula e três EdSVG reabertos. Passaram os 24 testes de regras e gestos.

## 16 · Quem devolve e quem protege

- A palavra “ação” aparecia antes de a criança aprender o que significa. A avó compra uma fatia da fábrica. Compare a fatia com o papel que registra o empréstimo e deixe a criança dizer quem precisa devolver as fichas. Veja a explicação de [debêntures no Portal do Investidor](https://www.gov.br/investidor/pt-br/investir/tipos-de-investimentos/debentures/).
- O capacete protege a cabeça. Só depois aparece a joelheira no joelho. O mesmo contraste ajuda a distinguir o que fica dentro e fora da regra. Use os exemplos de instituições participantes e mantenha a ressalva dos limites dos [fundos garantidores explicados pelo Banco Central](https://www.bcb.gov.br/estabilidadefinanceira/Fundosgarantidores).
- Espere a resposta antes de revelar “Cooperativa”. “Coop” aparece com a mesma cor na sigla e na palavra. A mesa usa a fatia, a fábrica, o banco com moeda e a cooperativa com pessoas. O jogo pede que a criança classifique as figuras sem entregar a solução na instrução.
- Execute `python -B scripts/cursos/estudio/escudos_explorador.py` e formate as três receitas com Biome. Em `explorador-escudos.spec.ts`, testei em 390 × 844 a troca de grupo após erro, os três desafios e as perguntas sobre quem devolve, a regra e o limite.
- O MP4 de 187,83 s tem 72 legendas e −18,3 LUFS, com pico de −2,6 dBTP. Ouvi os dois cortes com 3,11 e 3,24 s de silêncio, a pergunta da sigla e as instruções finais. Reabri o EdAula com os três EdSVG. As três partes são narradas pela Helena. Passaram os 24 testes de regras e gestos.

## 17 · Ser dono de um pedacinho

- A fatia da aula anterior dá lugar à ação de uma sorveteria. O gorro indica o frio e o sol indica o verão, tanto nas linhas do preço como nas colunas do dividendo. Compare 8 e 12 com as mesmas 10 fichas. O frio não determina o preço. Veja a explicação sobre [ações e dividendos no Portal do Investidor](https://www.gov.br/investidor/pt-br/investir/tipos-de-investimentos/acoes).
- Aproxime a câmera dos pagamentos. Seis fichas cobrem três despesas e sobram três. Uma fica para a máquina e duas se dividem entre os donos. Acompanhe a que chega até Debinha. O inverno sem dividendo é o exemplo da loja. O próximo verão pode ter outro resultado.
- Os dois quadros agora têm figuras nos eixos. Mostre os botões Depois e Inverno abaixo do exemplo e troque os controles pelas perguntas após o toque. Testei as quatro tentativas incorretas, correções e conclusão em 390 × 844 com `explorador-sorveteria.spec.ts`.
- Use `python -B scripts/cursos/estudio/sorveteria_explorador.py` e formate as duas receitas e `sorveteria-vila.json` com Biome. As duas gravações da Debinha usam ajustes de tempo próprios. Confira principalmente “dona da sorveteria” e “todo mês” antes de exportar.
- MP4 de 131,4 s e 48 legendas. A pausa de corte mede 3,21 s, o volume −18,3 LUFS e o pico −2,5 dBTP. Ouvi o corte, as duas trocas de voz e as orientações. Conferi os 161 quadros de diálogo no pacote reaberto com dois EdSVG. Passaram os 24 testes de regras e gestos. A nova tentativa local do MFA reproduziu o alinhamento da primeira fala da Debinha.

## 18 · A bolsa e o placar

- A ação da sorveteria da aula 17 acompanha Debinha da porta de casa à feira. Ordene o cartão na frente das barracas e das pessoas. Mostre os dois lados da troca. Compare muitos compradores e poucos vendedores com a situação inversa. Evite dizer que renda fixa sempre permite prever o valor final. Veja [características dos investimentos no Portal do Investidor](https://www.gov.br/investidor/pt-br/investir/antes-de-investir/entenda-as-caracteristicas-dos-investimentos/).
- Quantas pessoas marcaram os três gols? Espere a resposta, mantenha o placar e mostre as duas possibilidades com as camisetas numeradas. O painel seguinte mostra o conjunto em alta e uma empresa em queda. Os 100 pontos são um exemplo. Veja a [descrição do Ibovespa pela B3](https://www.b3.com.br/pt_br/market-data-e-indices/indices/indices-amplos/ibovespa-b3.htm).
- A segunda mesa dava os pares prontos no enunciado. Agora a criança tem as perguntas, o computador e o placar. A primeira mesa tem uma pergunta curta na tela e a explicação da regra no áudio. Mantive os desenhos da ação, do CDB e do título público das aulas anteriores. Conferi as correções e o fim dos dois casos em 390 × 844 com `explorador-bolsa.spec.ts`.
- Use `python -B scripts/cursos/estudio/bolsa_explorador.py` e formate as receitas e `bolsa-vila.json`. A entrada de B3 no léxico do alinhador mantém o algarismo e a pronúncia “bê três” da gravação.
- Regravei só a última frase da Helena para deixar “placar” mais claro. No MP4 de 139,87 s, conferi a troca com Debinha, a pausa de resposta, o corte de 3,16 s e o fechamento. São 53 legendas, −18,3 LUFS e pico de −2,5 dBTP. Reabri o EdAula com dois EdSVG e validei os 78 quadros de diálogo. Os 24 testes de regras e gestos passaram.

## 19 · Ler com calma e conferir

- A última orientação antes só mencionava as fichas. Mostre o botão Frete, o Total, a comparação e a mensagem, nessa ordem. A mochila é a mesma. Em uma loja o preço com o frete passa a ser 55 e na outra é 50. Quando chega a mensagem, a tabela sai. O balão com cadeado não contém um campo de senha. Veja as orientações do [Ministério da Justiça sobre golpes](https://www.gov.br/mj/pt-br/assuntos/noticias/veja-como-se-proteger-de-golpes-na-internet-e-orientar-sua-familia/) e o [material infantil da Polícia Federal](https://www.gov.br/pf/pt-br/assuntos/guardioes-da-infancia/material-educativo/rapininha.pdf#page=7).
- Confira a fala do Zappy e o sinal de parar feito junto com a criança. A mão de Debinha fica aberta até o final da pausa. A mensagem só desaparece na volta da Helena.
- Mostre as oito fichas, mova três para o lanche, espere a escolha do lado e acompanhe a contagem. No jogo, a instrução troca “Saíram” por “Ficaram”. As fichas permanecem no lugar, com interrogação no contador a descobrir, até a conclusão. O vídeo mostra o toque, a quarta ficha indo e voltando e a posição de Conferir. Testei devolver, confirmar antes da hora, corrigir e concluir em 390 × 844.
- Gere com `python -B scripts/cursos/estudio/mochila_explorador.py` e formate as receitas e `mochila-vila.json`. Teste com `explorador-mochila.spec.ts`.
- MP4 de 162,67 s com 60 legendas. Ouvi a fala de Zappy, o corte com 3,21 s de silêncio e as instruções finais. Medi −18,4 LUFS e pico de −2,6 dBTP. Reabri o EdAula e os dois EdSVG e conferi 77 quadros de diálogo. Passaram os 24 testes de regras e gestos.

## Conferência do curso após a montagem

Os 19 MP4 totalizam 50min19s. As 19 legendas e os 19 editáveis de entrega correspondem às unidades e os 23 cortes entre partes passaram no verificador. Os 20 testes de navegador das 19 aulas passaram em uma rodada completa. Para repetir, selecione em `packages/community-kids/e2e-scenes` os testes com `manifesto=explorador/educacao-financeira` e rode `bun run --cwd packages/community-kids e2e:scenes` com esses nomes. A validação foi técnica e pedagógica, sem ensaio com crianças. A publicação deve usar os vídeos depois da edição e os manifestos atualizados.

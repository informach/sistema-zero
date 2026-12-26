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

// Treinos autônomos. Nenhum dado de correção dos casos ou da prova é enviado aqui.
const casos = [
  [
    [
      'Qual ação mantém o original na Nuvem e cria uma via de {n} páginas para abrir sem rede?',
      'Copiar e colar em Este PC',
      'Recortar e colar em Este PC',
      'Recortar move o arquivo. Teste a cópia com a conexão desligada.',
    ],
    [
      'Chegaram {n} pedidos para {m} vagas. Qual regra evita confirmar além do limite?',
      'Verificar o saldo a cada confirmação',
      'Confirmar o lote antes de contar',
      'A confirmação altera o saldo que o próximo pedido encontra.',
    ],
    [
      'Há {n} vagas. Dois atendentes confirmam uma cada, lendo o mesmo saldo inicial. Qual saldo correto deve ser gravado?',
      '{menos2}',
      '{menos1}',
      'Cada confirmação deve descontar uma vaga. A leitura desatualizada perde uma retirada.',
    ],
    [
      'O identificador {n} já existe. Como mudar o turno sem duplicar a inscrição?',
      'Atualizar a linha pelo identificador',
      'Acrescentar outra linha',
      'O filtro só altera o que se vê. A atualização altera o registro.',
    ],
    [
      'A rotina exige {n} segundos por ficha. Em {m} fichas, sem custo inicial, quanto tempo leva?',
      '{produto} segundos',
      '{soma} segundos',
      'Com duração constante, multiplique a quantidade pelo tempo por ficha.',
    ],
    [
      'O servidor ficou indisponível por {n} minutos. Qual documento ainda pode abrir?',
      'Uma cópia local completa',
      'Um atalho para a nuvem',
      'Um endereço depende do serviço. O arquivo pode estar na própria máquina.',
    ],
    [
      'Para confirmar {n} horários por telefone, qual dado dispensar?',
      'Número do documento',
      'Telefone de retorno',
      'Verifique a finalidade antes de coletar. Depois restrinja a leitura.',
    ],
    [
      'As {n} primeiras pessoas chegaram de manhã. Quem pode faltar na previsão?',
      'Quem veio à tarde',
      'Quem abriu o turno',
      'Selecionar só pelo horário exclui parte do público.',
    ],
    [
      'O texto gerado anuncia {n} aprovações. A ata registra {m}. O que divulgar?',
      '{m} com crédito à ata',
      '{n} sem conferir',
      'O texto pode misturar pedidos e aprovações. Confira o registro primário.',
    ],
    [
      'Um gerador escreve uma instrução por número de {m} até {n}, incluindo as pontas. Quantas instruções saem?',
      '{intervalo}',
      '{dif}',
      'Inclua a primeira posição na contagem.',
    ],
    [
      'O carrinho para a {n} cm ou menos. O sensor marca exatamente {n} cm. O que acontece?',
      'Para',
      'Avança',
      'O limite pertence à faixa de parada.',
    ],
    [
      'Duas versões divergem. A reserva confirma {n}h. A revisão muda a equipe e sugere {m}h sem confirmar. O que preservar?',
      'A reserva das {n}h',
      'O horário de {m}h',
      'Confira a autoridade de cada fonte para cada campo.',
    ],
    [
      'Há {n} mensagens ofensivas em um grupo. Como preservar a privacidade?',
      'Registrar e usar o canal de denúncia',
      'Repostar no mural público',
      'Evite ampliar a exposição. A equipe de moderação pode analisar o registro.',
    ],
    [
      'O cartaz mudou para {n}h. O texto ainda indica {m}h. O que resta fazer?',
      'Corrigir também a versão acessível',
      'Ampliar o cartaz',
      'Leia o aviso sem olhar a imagem.',
    ],
    [
      'Chegam {n} pedidos para {m} vagas. Que fila deve constar na proposta?',
      '{dif}',
      '{soma}',
      'Só os pedidos sem vaga ficam em espera.',
    ],
  ],
  [
    [
      'O saldo é R$ {n}0 e já há débito futuro de R$ {m}0. Quanto sobra após reservar o pagamento?',
      'R$ {dif}0',
      'R$ {n}0',
      'Desconte o compromisso mesmo antes de o débito aparecer.',
    ],
    [
      'A conta vence no dia {m}. A renda entra no dia {n}. Quando pode faltar caixa?',
      'No vencimento',
      'Só depois da entrada',
      'Ordene entradas e saídas pela data em que ocorrem.',
    ],
    [
      'Uma encomenda custa R$ {n}0 e o frete é R$ {m}0. Venda por R$ {soma}0. Qual a margem em reais antes de outros custos?',
      'Zero',
      'R$ {m}0',
      'O frete também sai do caixa.',
    ],
    [
      'O preço passou de R$ {m}0 para R$ {n}0. Qual denominador mede a alta relativa?',
      '{m}0',
      '{n}0',
      'Divida a diferença pelo preço anterior.',
    ],
    [
      'O montante é R$ {n}00 após dois períodos de 5% compostos. Qual conta volta ao início?',
      'Dividir por 1,05 duas vezes',
      'Retirar 10% do saldo final',
      'Cada período multiplica a base anterior pelo mesmo fator.',
    ],
    [
      'Após pagar os mínimos, duas dívidas iguais cobram {n}% e {m}% ao mês. Sem tarifas, onde o mesmo extra poupa mais juros no mês seguinte?',
      'Na de {n}%',
      'Na de {m}%',
      'Compare a economia de juros por real adiantado.',
    ],
    [
      'A cesta subiu {n}% e a renda {m}%. O poder de compra aumentou?',
      'Não',
      'Sim',
      'Compare os fatores de crescimento da renda e dos preços.',
    ],
    [
      'A reserva pode ser necessária em {m} dias. Qual opção, com o mesmo risco, cumpre o prazo?',
      'Resgate em um dia',
      'Resgate em {n} dias',
      'Observe a data em que o dinheiro fica acessível.',
    ],
    [
      'Um título paga R$ {n}00 no vencimento. Se a taxa exigida sobe e o prazo fica igual, o preço teórico de hoje…',
      'Cai',
      'Sobe',
      'Desconte o mesmo fluxo futuro por um fator maior.',
    ],
    [
      'Um depósito de R$ {n}00 em 30 de abril começa a contar em 1º de maio. Quando termina o primeiro ciclo mensal?',
      '1º de junho',
      '1º de maio',
      'A data-base marca o começo. Avance um mês.',
    ],
    [
      'Um fundo de pensão fechado tem {n} patrocinadores. Quem fiscaliza a entidade?',
      'Previc',
      'O distribuidor de títulos',
      'Fiscalizar a entidade é diferente de garantir um saldo.',
    ],
    [
      'Uma ação caiu R$ {n} e pagou R$ {m} por ação. Qual a perda por ação incluindo o caixa?',
      'R$ {dif}',
      'R$ {n}',
      'O recebimento reduz a perda. Conte o dividendo uma vez.',
    ],
    [
      'Com aplicação de R$ {n}00 e ganho de R$ {m}0, sobre qual valor incide o imposto do exercício?',
      'R$ {m}0',
      'R$ {n}00',
      'No modelo, separe o principal do rendimento.',
    ],
    [
      'O extrato mostra um Pix fraudulento concluído de R$ {n}0. Como pedir análise?',
      'Contestar no aplicativo oficial do banco',
      'Enviar um código ao contato da mensagem',
      'A contestação inicia análise. Confira se houve estorno no extrato.',
    ],
  ],
  [
    ['Há {n} peças e saem {m}. Quantas ficam?', '{dif}', '{soma}', 'Separe a parte retirada.'],
    [
      'O ciclo tem {m} posições. Depois de {produto} itens, qual posição vem?',
      'Primeira',
      'Última',
      'Resto zero fecha o ciclo. Avance uma posição.',
    ],
    [
      'Um triângulo gira {n} graus. Quantos lados tem agora?',
      'Três',
      'Quatro',
      'Girar conserva os lados.',
    ],
    [
      'Dois trechos seguidos medem {n} e {m}. Quanto mede o percurso?',
      '{soma}',
      '{produto}',
      'Marque o encontro dos trechos.',
    ],
    [
      'Uma faixa reta tem marcas de {m} até {n} cm. Quanto mede?',
      '{dif} cm',
      '{intervalo} cm',
      'Conte intervalos entre as marcas.',
    ],
    [
      'De frente para o norte, o destino está {n} m à direita. Ao virar para o sul sem sair do lugar, onde ele fica?',
      'À esquerda',
      'À direita',
      'O destino continua a leste. Mudou quem observa.',
    ],
    [
      'Com {n} modelos e {m} cores por modelo, quantas opções?',
      '{produto}',
      '{soma}',
      'Agrupe por modelo.',
    ],
    [
      'No turno A, {m} de {n} atendimentos atrasam. No B, {m} de {soma}. Qual taxa é maior?',
      'A',
      'B',
      'Mesmo numerador com total menor dá fração maior.',
    ],
    ['Se x + {m} = {n}, quanto vale x?', '{dif}', '{soma}', 'Retire o mesmo dos dois lados.'],
    [
      'Uma passagem bloqueada recebia {n} caminhos. Que contagens rever?',
      'As posteriores que dependem dela',
      'Apenas as anteriores',
      'Siga as setas a partir do bloqueio.',
    ],
    [
      'Dois retângulos de área {n} se juntam sem sobreposição. Área final?',
      '{dobro}',
      '{quadrado}',
      'Some as regiões sem repeti-las.',
    ],
    [
      'As listas começam em {m}, {n}. Uma alterna, outra soma {dif} a cada passo. Qual é o terceiro termo da crescente?',
      '{proximo}',
      '{m}',
      'Compare a diferença com a volta ao primeiro termo.',
    ],
    [
      'Há {m} cores. Quantas peças garantem repetição de cor?',
      '{m1}',
      '{m}',
      'No pior caso, primeiro sai uma de cada cor.',
    ],
    [
      'O relógio avança de {m}h para {n}h no mesmo dia. Quantas horas passam?',
      '{dif}',
      '{intervalo}',
      'Uma marca não é uma hora inteira.',
    ],
    [
      'Metade de {dobro} itens corresponde a quanto?',
      '{n}',
      '{m}',
      'Divida o inteiro em partes iguais.',
    ],
    [
      'A roda completa uma volta a cada {n} segundos. Em {dobro} segundos, quantas voltas?',
      'Duas',
      'Quatro',
      'A posição se repete a cada período.',
    ],
    [
      'Um retângulo mede {n} por {m}. Área?',
      '{produto}',
      '{perimetro}',
      'Contorno soma lados. Área conta quadrados.',
    ],
    [
      'Dos {n} pares enumerados, {m} são proibidos. Quantos são válidos?',
      '{dif}',
      '{n}',
      'Confira a enumeração subtraindo o complemento.',
    ],
    [
      'Todo pedido aprovado tem código. Ter o código {n} prova aprovação?',
      'Não',
      'Sim',
      'A implicação inversa exige outra regra.',
    ],
    ['Quanto é 10% de {n}0?', '{n}', '{n}0', 'Divida o total por dez.'],
    [
      'O preço é R$ {n}0. A entrada é R$ {m}0. Qual valor será financiado antes dos juros?',
      'R$ {dif}0',
      'R$ {n}0',
      'Separe a entrada. Retome as bases percentuais na aula 34.',
    ],
    [
      'Ao dividir {produto1} por {m}, qual é o resto?',
      '1',
      '0',
      'Separe {produto} em grupos completos.',
    ],
    [
      'A soma de dois pares e {n} pares adicionais é…',
      'Par',
      'Ímpar',
      'Agrupar de dois em dois não deixa sobra.',
    ],
    [
      '{produto} tem fatores {n} e {m}. Pode ser primo?',
      'Não',
      'Sim',
      'Ambos os fatores são maiores que um.',
    ],
    [
      'Uma taxa de {m} e x de consumo dão {n}. Qual equação?',
      'x + {m} = {n}',
      'x × {m} = {n}',
      'A parcela fixa se soma ao uso.',
    ],
    [
      'Uma fileira tem {m} lugares e a próxima {n}. Quantos lugares nas duas juntas?',
      '{soma}',
      '{n}',
      'O último termo não é o total.',
    ],
    [
      'O ponto ({n}, {m}) reflete no eixo vertical. O que muda?',
      'Sinal da primeira coordenada',
      'Sinal da segunda',
      'A altura continua a mesma.',
    ],
    [
      'Dois lados medem {n} e {m}, com ângulo de 90°. Área do triângulo?',
      '{metade}',
      '{produto}',
      'Divida o retângulo em dois. Para outros ângulos, reveja o seno na aula 44.',
    ],
    [
      'Uma caixa mede {m}, {n} e 2. Qual o quadrado da diagonal espacial?',
      '{diag}',
      '{base}',
      'Some os quadrados da base e depois o da altura. Reveja a aula 65.',
    ],
    [
      'Há {n} opções iniciais. Uma permite só um final e as demais permitem dois. Quantos pares?',
      '{dep}',
      '{dobro}',
      'Separe os casos antes de multiplicar.',
    ],
    [
      'Há {m} fichas verdes entre {n} fichas equiprováveis. Chance de verde?',
      '{m}/{n}',
      '1/2',
      'Conte fichas, não cores.',
    ],
    [
      'Uma transferência de {m} peças muda o total de {n}?',
      'Não',
      'Sim',
      'Cada retirada reaparece no outro grupo.',
    ],
    [
      'O par ({n}, {m}) serve para x+y={soma} e x−y={dif}?',
      'Sim',
      'Não',
      'Substitua nas duas equações. Para decaimento, reveja a aula 41.',
    ],
    [
      'Depois de cair pela metade, o saldo é {n}. Antes era…',
      '{dobro}',
      '{n}',
      'Divida pelo fator que restou.',
    ],
    [
      'Uma tarifa de R$ {n} inclui {m} usos. Mais um custa R$ 2. Quanto pagam {m1} usos?',
      'R$ {mais2}',
      'R$ {n}',
      'Somente o excedente paga o adicional.',
    ],
    [
      'O fator de escala é {m}. Por quanto multiplicar uma área?',
      '{mq}',
      '{m}',
      'A escala atua sobre duas dimensões.',
    ],
    ['Catetos {n} e {m}. Qual o quadrado da hipotenusa?', '{base}', '{soma}', 'Some os quadrados.'],
    [
      'Primeiro cargo com {n} opções. Para o segundo, sem repetir a pessoa, restam…',
      '{menos1}',
      '{n}',
      'Retire a primeira escolha.',
    ],
    [
      'Se A leva a B e B leva a C, alguém observa C em {n} casos e conclui B, depois A. Onde falha primeiro?',
      'De C para B',
      'Somente de B para A',
      'A primeira inversão já não é garantida.',
    ],
    [
      'Qual é o produto de ({n}+{m}) por ({n}−{m})?',
      '{difq}',
      '{base}',
      'Os termos mistos se cancelam na diferença de quadrados.',
    ],
    ['De {dobro} para {n}, qual é o fator?', '0,5', '2', 'Divida o novo pelo anterior.'],
    [
      'Conferir {n} casos iniciais prova a regra para todo natural?',
      'Não',
      'Sim',
      'Confira a base e justifique a passagem de um caso ao seguinte.',
    ],
    [
      'Em uma região a {n} graus de latitude, para comparar áreas, qual projeção escolher?',
      'Equivalente',
      'Uma que preserve somente ângulos',
      'Escolha a propriedade de interesse.',
    ],
    [
      'Para lados {n} e {m} com ângulo de 90°, quanto vale o termo com cosseno?',
      'Zero',
      '{produto}',
      'O cosseno de 90° é zero.',
    ],
    [
      'Entre {n} itens, {m} são frágeis. Sai um frágil sem reposição. Quantos frágeis restam?',
      '{mmenos}',
      '{m}',
      'Atualize o grupo antes do próximo sorteio.',
    ],
    [
      'O lote {n} tem uma peça defeituosa e outra boa. Qual negação de “todas funcionam” foi demonstrada?',
      'Alguma não funciona',
      'Nenhuma funciona',
      'A peça defeituosa basta como contraexemplo.',
    ],
    [
      'A meta exige {n} peças. Há {m} e só podemos redistribuir. Que prova basta?',
      'A soma é constante e menor que a meta',
      'Um arranjo não funcionou',
      'Estabeleça a regra válida para todos os arranjos.',
    ],
    ['x + {m} dá o código {n}. Qual a entrada?', '{dif}', '{soma}', 'Desfaça a adição.'],
    [
      '{n} embalagens com {m} unidades cada. Quantas unidades?',
      '{produto}',
      '{soma}',
      'Cada embalagem repete o grupo.',
    ],
    [
      'A tolerância é de {m} mm. Qual resolução distingue uma variação de {m} mm?',
      '1 mm',
      '1 cm',
      'Um centímetro tem dez milímetros. Use a escala mais fina.',
    ],
    [
      'De segunda a segunda, após {m} semanas, quantos dias decorreram?',
      '{semana}',
      '{semana1}',
      'Conte intervalos de sete dias.',
    ],
    [
      'Ao refletir B numa margem, a distância de B a um ponto de toque de coordenada {n}…',
      'É preservada',
      'Dobra',
      'O ponto da margem é fixo na reflexão.',
    ],
    [
      'Grupos de {n} e {m} pessoas têm uma em comum. Total distinto?',
      '{uniao}',
      '{soma}',
      'Retire a repetição uma vez.',
    ],
    ['{n}0 menos {m} unidades dá…', '{troca}', '{dif}0', 'Troque uma dezena por dez unidades.'],
    [
      'Quanto dá {n} × {m1} pela decomposição em {m} + 1?',
      '{produto} + {n}',
      '{produto} + 1',
      'Distribua o fator nos dois termos. Outra opção é dobrar e compensar.',
    ],
    [
      'Para {produto1} peças em caixas de {m}, quantas caixas são necessárias?',
      '{mais1}',
      '{n}',
      'A unidade restante precisa de outra caixa.',
    ],
    [
      'A volta completa é dividida em {m} ângulos iguais. Quanto mede cada um?',
      '{angulo}°',
      '{meioangulo}°',
      'Use 360 graus ao redor do vértice.',
    ],
    [
      'Uma lista tem {m}, {n} e {soma}. Qual a amplitude?',
      '{n}',
      '{soma}',
      'Subtraia o menor do maior.',
    ],
    [
      'A soma é {soma} e a diferença é {dif}. Qual é o maior número?',
      '{n}',
      '{m}',
      'Some as condições e divida por dois.',
    ],
    [
      'A linha deve somar {soma}. Já há {m} e zero. Falta…',
      '{n}',
      '{dif}',
      'Retire o que já entrou.',
    ],
    [
      'Uma regra soma {m} e depois dobra. O que desfazer primeiro?',
      'A duplicação',
      'A adição',
      'Volte na ordem inversa.',
    ],
    [
      'Se dez elevado a x é 1 seguido de {m} zeros, quanto vale x?',
      '{m}',
      '{m1}',
      'O logaritmo procura o expoente.',
    ],
    [
      'O par ({n}, {m}) soma {soma}. Qual diferença ele atende ao mesmo tempo?',
      '{dif}',
      '{soma}',
      'Verifique as duas condições.',
    ],
    [
      'Saber que f(k) = {m}k para todo inteiro determina o valor em 0,5 sem outras condições?',
      'Não',
      'Sim',
      'Meio não é inteiro. É preciso outra hipótese para estender a regra.',
    ],
    [
      'Uma reta satisfaz x=t e y=2t. No plano x={n}, qual y satisfaz as condições juntas?',
      '{dobro}',
      '{n}',
      'Registre x=t, y=2t e x fixo antes de substituir.',
    ],
    [
      'Uma caixa de base {produto} cm² e altura 2 cm tem volume de…',
      '{volume} cm³',
      '{produto} cm³',
      'Empilhe camadas de mesma área.',
    ],
    [
      'Há {n} lugares e uma peça diferente entre as demais iguais. Quantos arranjos?',
      '{n}',
      '{quadrado}',
      'Só a posição da peça diferente distingue os casos.',
    ],
    [
      'Se log₁₀ N está entre {m} e {m1}, sem atingir os extremos, quantos algarismos tem o inteiro N?',
      '{m1}',
      '{m}',
      'A contagem começa em um para a potência de expoente zero.',
    ],
  ],
] as const
// Uma aula pode atender mais de uma habilidade. Use o tema da correção para escolher a variação.
const variacoes: [string[], string[]][] = [
  [
    ['Soma de uma progressão'],
    [
      'As {m} filas têm de 2 a {dobrom} lugares, aumentando de dois em dois. Total?',
      '{pa}',
      '{dobrom}',
      'Some os extremos, multiplique pela quantidade de filas e divida por dois.',
    ],
  ],
  [
    ['Período e amplitude', 'Período de um ciclo'],
    [
      'Uma roda completa uma volta em {n} segundos. Partindo da altura média e subindo, quando a cabine atinge o primeiro pico?',
      'Após {quarto} segundos',
      'Após {n} segundos',
      'Um quarto de volta separa o centro do primeiro pico.',
    ],
  ],
  [
    ['Lei dos cossenos'],
    [
      'Os lados {m} e {n} formam 120°. O cosseno vale −0,5. Quanto vale o quadrado do lado oposto?',
      '{cos}',
      '{base}',
      'Subtraia duas vezes o produto dos lados e do cosseno.',
    ],
  ],
  [
    ['Área com o ângulo'],
    [
      'Lados {n} e {m} formam 30°. Com seno igual a 0,5, que área tem o triângulo?',
      '{area}',
      '{metade}',
      'Multiplique os lados pelo seno e divida por dois.',
    ],
  ],
  [
    ['Extremos'],
    [
      'Para levar um cabo de A a B tocando a margem, reflito B. Se o segmento até o reflexo mede {n} m e cruza a margem, qual o mínimo?',
      '{n} m',
      '{dobro} m',
      'A reflexão preserva a distância do toque ao destino.',
    ],
  ],
  [
    ['Diagonais do cubo'],
    [
      'Um cubo tem aresta {m}. Qual o quadrado da diagonal espacial?',
      '{cubo}',
      '{face}',
      'A diagonal da face usa duas dimensões. Acrescente a terceira.',
    ],
  ],
  [
    ['Escala e volume'],
    [
      'Multiplique todas as arestas por {m}. Qual o fator de volume?',
      '{mc}',
      '{mq}',
      'O fator entra nas três dimensões.',
    ],
  ],
  [
    ['Desvio e média', 'O que a média esconde'],
    [
      'A série A contém {m}, {n} e {proximo}. B repete {n} três vezes. Qual tem maior desvio padrão?',
      'A',
      'B',
      'Compare as distâncias ao centro comum.',
    ],
  ],
  [
    ['Gráficos e amostras', 'Quem respondeu à pesquisa'],
    [
      'Dos {n} turnos, apenas o primeiro respondeu à pesquisa. Qual limite registrar?',
      'Os outros turnos ficaram fora',
      'Todos os turnos estão representados',
      'Verifique quem teve oportunidade de responder.',
    ],
  ],
  [
    ['Média de gastos', 'Média e mediana'],
    [
      'A lista ordenada tem {m}, {n} e {dobro}. Qual a mediana?',
      '{n}',
      '{dobro}',
      'Em três valores ordenados use o central.',
    ],
  ],
  [
    ['Caminhos numa grade'],
    [
      'Uma casa recebe {m} caminhos do sul e {n} do oeste. Como contar as chegadas distintas?',
      '{soma}',
      '{produto}',
      'Some os grupos separados pelo último passo.',
    ],
  ],
  [
    ['Volume do cone'],
    [
      'Um cilindro tem volume {triplo}. Qual o volume de um cone de mesma base e altura?',
      '{n}',
      '{triplo}',
      'Use a terça parte.',
    ],
  ],
  [
    ['Decaimento exponencial', 'Progressão geométrica'],
    [
      'Um valor de {n}00 é multiplicado por 0,5 a cada período. Qual valor após dois períodos?',
      '{decai}',
      '{meio}',
      'O segundo fator atua sobre o saldo do primeiro período.',
    ],
  ],
  [
    ['Logaritmo e ordem de grandeza', 'Escala de potências de 10'],
    [
      'Se 10^{m} ≤ N < 10^{m1}, quantos algarismos tem o inteiro positivo N?',
      '{m1}',
      '{m}',
      'Conte também a casa das unidades.',
    ],
  ],
  [
    ['A maior área possível', 'O maior possível'],
    [
      'Um retângulo tem perímetro {perimetro}. Qual o lado do quadrado de mesmo perímetro?',
      '{lado}',
      '{soma}',
      'Divida o contorno em quatro partes iguais.',
    ],
  ],
  [
    ['Preço por quilo'],
    [
      'Se {m} kg custam R$ {produto}, quanto custa um quilo?',
      'R$ {n}',
      'R$ {soma}',
      'Divida o custo pela quantidade em quilos.',
    ],
  ],
  [
    ['Receita para mais gente', 'Receita na proporção'],
    [
      'Para {m} pessoas uso {n} porções. Para {dobrom} pessoas, mantendo a proporção, quantas porções?',
      '{dobro}',
      '{soma}',
      'Aumente a receita pelo mesmo fator.',
    ],
  ],
  [
    ['Custo total do parcelado', 'Parcelado ou à vista', 'Quanto custa parcelar'],
    [
      'Entrada de R$ {m}0 e duas parcelas de R$ {n}0. Total?',
      'R$ {parcela}0',
      'R$ {dobro}0',
      'Inclua a entrada uma vez.',
    ],
  ],
  [
    ['Juros simples'],
    [
      'Na taxa simples de 10% por mês sobre R$ {n}0, qual é o juro de dois meses?',
      'R$ {dobro}',
      'R$ {n}',
      'Os dois períodos usam o capital inicial.',
    ],
  ],
  [
    ['Quanto aplicar hoje'],
    [
      'O saldo chegou a R$ {dobro}00 após dobrar. Quanto foi aplicado?',
      'R$ {n}00',
      'R$ {dobro}00',
      'Volte dividindo pelo fator.',
    ],
  ],
  [
    ['O peso da tarifa'],
    [
      'O rendimento bruto foi R$ {n} e a tarifa R$ {m}. Ganho líquido sem outras saídas?',
      'R$ {dif}',
      'R$ {n}',
      'Desconte a tarifa antes de comparar.',
    ],
  ],
  [
    ['Aplicação com e sem imposto'],
    [
      'O ganho foi R$ {n}0. Com alíquota fictícia de 10% sobre o ganho, qual o imposto?',
      'R$ {n}',
      'R$ {n}0',
      'Calcule a décima parte apenas do rendimento.',
    ],
  ],
  [
    ['Limite do FGC'],
    [
      'No cenário fictício, dois créditos elegíveis de {n} e {m} mil estão no mesmo grupo. Qual saldo comparar com o limite do grupo?',
      '{soma} mil',
      '{n} mil',
      'Reúna os créditos do mesmo titular no grupo.',
    ],
  ],
  [
    ['Renda que muda todo mês'],
    [
      'A menor renda observada foi R$ {m}00 e a maior R$ {n}00. Qual referência é mais prudente para testar despesas fixas?',
      'R$ {m}00',
      'R$ {n}00',
      'Verifique se as despesas cabem no mês mais fraco.',
    ],
  ],
  [
    ['Quanto a queda pesa na carteira'],
    [
      'Metade da carteira caiu {n}% e o restante não variou. Qual foi a queda total?',
      '{meion}%',
      '{n}%',
      'Multiplique a variação pelo peso.',
    ],
  ],
  [
    ['Proteger a sua conta'],
    [
      'Um contato pede um código de {n} dígitos. Qual a resposta segura?',
      'Recusar e usar o canal oficial',
      'Enviar o código pela conversa',
      'Códigos de acesso não devem ser compartilhados.',
    ],
  ],
  [
    ['Ofensas e ameaças', 'Combinados de um grupo'],
    [
      'O grupo tem {n} participantes. Como tratar uma ameaça sem ampliar sua divulgação?',
      'Preservar a evidência e denunciar no canal adequado',
      'Reenviar para todo o grupo',
      'Proteja a pessoa exposta.',
    ],
  ],
  [
    ['Da regra ao programa', 'Regras de uma máquina'],
    [
      'A regra aceita no máximo {n} pedidos. O pedido {mais1} passa?',
      'Não',
      'Sim',
      'Teste os valores vizinhos do limite.',
    ],
  ],
  [
    ['Redes, corpo e atenção'],
    [
      'Recebo {n} alertas fora do horário combinado. Como preservar o período de descanso?',
      'Programar o silenciamento do grupo',
      'Deixar todas as notificações ativas',
      'Combine o horário e ajuste as permissões.',
    ],
  ],
  [
    ['Até onde o programa vai'],
    [
      'O gerador começa em {n} e soma uma unidade a cada passo. Ele alcança {m}?',
      'Não',
      'Sim',
      'A saída procurada está abaixo da entrada.',
    ],
  ],
  [
    ['Juros sobre juros', 'Juros simples e compostos'],
    [
      'R$ {n}00 crescem 10% por mês. Qual é a base do segundo mês no regime composto?',
      'R$ {mes2}',
      'R$ {n}00',
      'O primeiro rendimento passa a integrar a base.',
    ],
  ],
]
export const porTema = new Map(
  variacoes.flatMap(([temas, caso]) => temas.map((tema) => [tema, caso] as const)),
)
export function treinoRealizador(id: string, rodada: number, tema?: string | null) {
  const [curso, aula] = id.split('-').map(Number)
  const caso = (tema ? porTema.get(tema) : undefined) ?? casos[curso! - 1]?.[aula! - 1]
  if (!caso) return null
  const k = rodada % 3
  const n = [8, 12, 16][k]!,
    m = [3, 4, 6][k]!
  const valores: Record<string, number | string> = {
    dobrom: 2 * m,
    pa: m * (m + 1),
    quarto: (n / 4).toLocaleString('pt-BR'),
    cos: m * m + n * n + m * n,
    area: ((m * n) / 4).toLocaleString('pt-BR'),
    cubo: 3 * m * m,
    face: 2 * m * m,
    mc: m ** 3,
    triplo: n * 3,
    decai: n * 25,
    meio: n * 50,
    lado: ((n + m) / 2).toLocaleString('pt-BR'),
    parcela: m + 2 * n,
    meion: n / 2,
    mes2: n * 110,
    n,
    m,
    menos2: n - 2,
    menos1: n - 1,
    produto: n * m,
    soma: n + m,
    intervalo: n - m + 1,
    dif: n - m,
    dobro: 2 * n,
    quadrado: n * n,
    proximo: 2 * n - m,
    m1: m + 1,
    perimetro: 2 * (m + n),
    produto1: n * m + 1,
    metade: (n * m) / 2,
    diag: n * n + m * m + 4,
    base: n * n + m * m,
    dep: 2 * n - 1,
    mais2: n + 2,
    mq: m * m,
    difq: n * n - m * m,
    mmenos: m - 1,
    semana: 7 * m,
    semana1: 7 * m + 1,
    uniao: n + m - 1,
    troca: n * 10 - m,
    mais1: n + 1,
    angulo: 360 / m,
    meioangulo: 180 / m,
    volume: 2 * n * m,
  }
  const [pergunta, boa, outra, pista] = caso.map((s) =>
    s.replace(/\{(\w+)\}/g, (_, chave) => String(valores[chave])),
  ) as [string, string, string, string]
  const certa = (aula! + rodada + curso!) % 2
  return { pergunta, opcoes: certa ? [outra, boa] : [boa, outra], certa, pista }
}
// As questões de Computação carregam habilidades e as financeiras usam missões.
// Matemática já traz a aula correspondente no resultado corrigido.
const porQuestao = [2, 5, 5, 6, 7, 8, 9, 13, 7, 4, 3, 10, 10, 11, 12, 15, 14, 12, 13, 13]
const porMissao: Record<number, number> = {
  4: 1,
  27: 14,
  43: 1,
  11: 6,
  37: 6,
  9: 5,
  8: 4,
  25: 7,
  10: 5,
  26: 5,
  41: 10,
  29: 11,
  22: 11,
  34: 8,
  35: 13,
  32: 9,
  33: 8,
  48: 12,
  40: 12,
}
export function percursoDoErro(
  comp: boolean,
  fin: boolean,
  q: number,
  aula: number | null,
  missao?: number,
) {
  if (comp) return `1-${porQuestao[q]}`
  if (fin)
    return (
      '2-' +
      (q === 11
        ? 13
        : (porMissao[missao ?? 0] ??
          [1, 14, 1, 6, 6, 5, 4, 7, 5, 5, 10, 13, 11, 11, 8, 13, 9, 8, 12, 12][q]))
    )
  return `3-${aula}`
}

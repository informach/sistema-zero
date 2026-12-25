import type { ProvaDoRealizador } from './tipos'

/**
 * A prova intermediária do Realizador: 20 questões de escolha em 4 trechos de 5, de comparar e
 * decidir (custos, escalas, gráficos, chances e crescimento), as do protótipo aprovado e revisado
 * no canvas (https://claude.ai/artifact/99DoE3pmHYyp5LNHKcXHPh), conferidas por script
 * (`gen-real/questoes.py`): contextos adultos reais, todas com figura, "Ler em partes", a faixa da
 * estimativa (menos a da amostra, sem número a estimar) e "Onde isso aparece", a certa quatro vezes
 * em cada letra, cada errada um engano real com o porquê e o tipo, dois caminhos e um "E se…?", e
 * três com o Investigue. Números no formato brasileiro. A questão aberta é a atividade
 * `aberta.ts`, que o resultado desta prova abre. Gerado por `gen-real/portar_realizador.py`.
 */
export const INTERMEDIARIA: ProvaDoRealizador = {
  arquivo: 'intermediaria',
  titulo: 'Prova intermediária',
  pausas: [5, 10, 15],
  questoes: [
    {
      tema: 'Preço por quilo',
      aula: 49,
      treino: { nivel: 'basico', jogo: 3, caso: 'mo.realizador.multiplicar-decompor.basic.3' },
      enunciado:
        'No mercado, o arroz vem em pacote de 1 kg por R$ 6,50 ou de 5 kg por R$ 29,00. Quanto o quilo sai mais barato no pacote de 5 kg?',
      figura: {
        desenho: 'ri-01-preco-por-quilo',
        titulo: 'Preço por quilo',
        descricao:
          'Dois pacotes de arroz: 1 kg por R$ 6,50 e 5 kg por R$ 29,00; a pergunta é quanto o quilo sai a menos no pacote grande.',
        valores: {},
      },
      alternativas: ['R$ 3,50', 'R$ 5,80', 'R$ 0,70', 'R$ 22,50', 'R$ 1,30'],
      certa: 2,
      porques: {
        '0': 'Comparou 5 pacotes de 1 kg (R$ 32,50) com o de 5 kg: essa é a economia no pacote todo.',
        '1': 'R$ 5,80 é o preço do quilo no pacote grande, não a diferença.',
        '3': 'Subtraiu os preços de pacotes de tamanhos diferentes.',
        '4': 'Dividiu por 5 o preço do pacote de 1 kg.',
      },
      tipos: {
        '0': 'pergunta',
        '1': 'pergunta',
        '3': 'relacao',
        '4': 'relacao',
      },
      comoPensar:
        'No pacote de 5 kg, cada quilo sai 29,00 ÷ 5 = R$ 5,80. No de 1 kg, R$ 6,50. A diferença por quilo é 6,50 − 5,80 = R$ 0,70.',
      outroCaminho: {
        rotulo: 'pelo pacote todo',
        texto:
          '5 kg em pacotes de 1 kg custam 5 × 6,50 = R$ 32,50. O pacote grande economiza 32,50 − 29,00 = R$ 3,50 em 5 kg: 3,50 ÷ 5 = R$ 0,70 por quilo.',
      },
      eSe: {
        pergunta: 'E se o pacote de 5 kg custasse R$ 33,00?',
        resposta: 'O quilo sairia R$ 6,60: R$ 0,10 mais caro que no pacote de 1 kg.',
      },
      onde: 'Ao comparar o preço por quilo de embalagens de tamanhos diferentes na prateleira do mercado.',
      lerEmPartes: {
        sei: ['Pacote de 1 kg: R$ 6,50.', 'Pacote de 5 kg: R$ 29,00.'],
        pede: 'Quanto o quilo do pacote de 5 kg custa a menos que o do pacote de 1 kg.',
      },
      estimativa: {
        faixas: ['menos de R$ 1', 'R$ 1 a R$ 5', 'mais de R$ 5'],
        certa: 0,
      },
    },
    {
      tema: 'Receita na proporção',
      aula: 21,
      treino: { nivel: 'basico', jogo: 8, caso: 'mo.realizador.proporcao.basic.2' },
      enunciado:
        'Uma receita para 6 pessoas leva 450 g de farinha. Quantos gramas de farinha são necessários para fazer a mesma receita para 10 pessoas?',
      figura: {
        desenho: 'ri-02-receita-na-proporcao',
        titulo: 'Receita na proporção',
        descricao:
          'Uma receita para 6 pessoas com 450 g de farinha e a mesma receita para 10 pessoas, com a farinha a descobrir.',
        valores: {},
      },
      alternativas: ['750 g', '900 g', '270 g', '75 g', '4.500 g'],
      certa: 0,
      porques: {
        '1': 'Dobrou a receita. O dobro de 6 pessoas é 12, não 10.',
        '2': 'Inverteu a razão: 450 × 6 ÷ 10. Para mais pessoas, a farinha aumenta.',
        '3': '75 g é a farinha de uma pessoa.',
        '4': 'Multiplicou por 10 sem dividir por 6: seria a farinha para 60 pessoas.',
      },
      tipos: {
        '1': 'testar',
        '2': 'relacao',
        '3': 'pergunta',
        '4': 'relacao',
      },
      comoPensar:
        'Para 6 pessoas, 450 g: cada pessoa conta 450 ÷ 6 = 75 g. Para 10 pessoas, 10 × 75 = 750 g.',
      outroCaminho: {
        rotulo: 'pela razão',
        texto:
          '10 pessoas são 10/6 de 6 pessoas: 450 × 10 ÷ 6 = 750 g. Confira: 750 é pouco menos que o dobro de 450, e 10 é pouco menos que o dobro de 6.',
      },
      eSe: {
        pergunta: 'E para 9 pessoas?',
        resposta: '675 g: 9 × 75, ou 450 mais a metade de 450.',
      },
      onde: 'Ao fazer um bolo ou uma panela de arroz para mais gente do que a receita indica.',
      lerEmPartes: {
        sei: ['A receita é para 6 pessoas.', 'Ela leva 450 g de farinha.', 'Agora são 10 pessoas.'],
        pede: 'Quantos gramas de farinha a receita para 10 pessoas leva.',
      },
      estimativa: {
        faixas: ['menos de 450 g', '450 g a 1 kg', 'mais de 1 kg'],
        certa: 1,
      },
    },
    {
      tema: 'A base da porcentagem',
      aula: 20,
      treino: { nivel: 'intermediario', jogo: 7, caso: 'mo.realizador.porcentagem.intermediate.1' },
      enunciado:
        'Um produto de R$ 250 subiu 20%. No mês seguinte, teve um desconto de 20% sobre o novo preço. Quanto ele custa agora?',
      figura: {
        desenho: 'ri-03-a-base-da',
        titulo: 'A base da porcentagem',
        descricao:
          'Três caixas em sequência: R$ 250 antes, o preço depois do aumento de 20% e o preço depois do desconto de 20% sobre o novo preço; os dois últimos estão como interrogação.',
        valores: {},
      },
      alternativas: ['R$ 250', 'R$ 280', 'R$ 300', 'R$ 240', 'R$ 200'],
      certa: 3,
      porques: {
        '0': 'Achou que subir 20% e descer 20% se anulam. O desconto é sobre R$ 300: 20% de 300 são R$ 60, mais que os R$ 50 do aumento.',
        '1': 'Tirou R$ 20 em vez de 20%: 20% de R$ 300 são R$ 60.',
        '2': 'R$ 300 é o preço depois do aumento, antes do desconto.',
        '4': 'Aplicou o desconto sobre R$ 250 e deixou o aumento de fora.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'relacao',
        '2': 'pergunta',
        '4': 'testar',
      },
      comoPensar:
        'Depois do aumento: 20% de 250 são 50, e o preço vai a R$ 300. O desconto é sobre 300: 20% de 300 são 60. 300 − 60 = R$ 240.',
      outroCaminho: {
        rotulo: 'na calculadora',
        texto:
          '250 × 1,2 = 300; 300 × 0,8 = 240. Os dois passos juntos: 250 × 1,2 × 0,8 = 250 × 0,96. O preço final é 96% do antigo.',
      },
      eSe: {
        pergunta: 'E se o desconto viesse antes e o aumento depois?',
        resposta: 'Também R$ 240: 250 × 0,8 × 1,2 = 240. A ordem não muda o resultado.',
      },
      onde: 'Ao conferir uma promoção de 20% numa loja que reajustou os preços no mês anterior.',
      lerEmPartes: {
        sei: ['O preço era R$ 250.', 'Subiu 20%.', 'Depois, 20% de desconto sobre o novo preço.'],
        pede: 'O preço do produto depois dos dois passos.',
      },
      estimativa: {
        faixas: ['menos de R$ 250', 'exatamente R$ 250', 'mais de R$ 250'],
        certa: 0,
      },
    },
    {
      tema: 'Média e mediana',
      aula: 58,
      treino: { nivel: 'basico', jogo: 10, caso: 'mo.realizador.conjuntos.basic.3' },
      enunciado:
        'Num prédio, os 7 aluguéis mensais são 1.200, 900, 4.670, 980, 1.100, 950 e 1.050 reais. Qual é a mediana desses aluguéis?',
      figura: {
        desenho: 'ri-04-media-e-mediana',
        titulo: 'Média e mediana',
        descricao:
          'Sete cartões com os aluguéis na ordem do enunciado: 1.200, 900, 4.670, 980, 1.100, 950 e 1.050 reais; o de 4.670 está destacado.',
        valores: {},
      },
      alternativas: ['R$ 1.550', 'R$ 1.050', 'R$ 980', 'R$ 2.785', 'R$ 1.015'],
      certa: 1,
      porques: {
        '0': 'R$ 1.550 é a média. O aluguel de 4.670 puxa a média para cima.',
        '2': 'Pegou o 4º valor da lista sem pôr os aluguéis em ordem.',
        '3': 'Fez o meio entre o menor e o maior aluguel. A mediana olha a posição de todos.',
        '4': 'Tirou o aluguel alto antes de achar o meio: os 7 contam.',
      },
      tipos: {
        '0': 'pergunta',
        '2': 'testar',
        '3': 'relacao',
        '4': 'casos',
      },
      comoPensar:
        'Em ordem: 900, 950, 980, 1.050, 1.100, 1.200, 4.670. São 7 valores: o do meio é o 4º, R$ 1.050. Três ficam abaixo e três acima.',
      outroCaminho: {
        rotulo: 'comparando com a média',
        texto:
          'A soma é 10.850, e 10.850 ÷ 7 = 1.550: a média. Seis dos sete aluguéis ficam abaixo dela. Por isso a mediana descreve melhor o aluguel típico.',
      },
      eSe: {
        pergunta: 'E se o aluguel de 4.670 fosse 9.000?',
        resposta: 'A mediana continua R$ 1.050; a média sobe para cerca de R$ 2.169.',
      },
      onde: 'Ao ler o "aluguel típico" de um bairro num anúncio ou numa reportagem.',
      lerEmPartes: {
        sei: ['São 7 aluguéis.', 'Os valores: 1.200, 900, 4.670, 980, 1.100, 950 e 1.050 reais.'],
        pede: 'A mediana dos 7 aluguéis.',
      },
      estimativa: {
        faixas: ['menos de R$ 1.200', 'R$ 1.200 a R$ 2.000', 'mais de R$ 2.000'],
        certa: 0,
      },
    },
    {
      tema: 'Unidades na conta de luz',
      aula: 14,
      treino: {
        nivel: 'intermediario',
        jogo: 6,
        caso: 'mo.realizador.medidas-unidades.intermediate.3',
      },
      enunciado:
        'A conta de luz cobra R$ 0,80 por kWh. Um chuveiro de 5.000 W fica ligado 30 minutos por dia. Quanto ele custa em 30 dias?',
      figura: {
        desenho: 'ri-05-unidades-na-conta',
        titulo: 'Unidades na conta de luz',
        descricao:
          'Quatro cartões: chuveiro de 5.000 W, 30 minutos por dia, durante 30 dias, R$ 0,80 por kWh; o valor na conta está como interrogação.',
        valores: {},
      },
      alternativas: ['R$ 2', 'R$ 36', 'R$ 3.600', 'R$ 60.000', 'R$ 60'],
      certa: 4,
      porques: {
        '0': 'R$ 2 é o gasto de um dia.',
        '1': 'Usou 30 minutos como 0,3 hora. Meia hora é 0,5 hora.',
        '2': 'Multiplicou pelos minutos: o kWh conta horas.',
        '3': 'Usou 5.000 W como se fossem 5.000 kW. Divida por 1.000.',
      },
      tipos: {
        '0': 'pergunta',
        '1': 'relacao',
        '2': 'relacao',
        '3': 'testar',
      },
      comoPensar:
        '5.000 W = 5 kW. Meia hora por dia: 5 × 0,5 = 2,5 kWh. Em 30 dias, 75 kWh. 75 × 0,80 = R$ 60.',
      outroCaminho: {
        rotulo: 'por dia',
        texto: 'Por dia: 2,5 kWh × R$ 0,80 = R$ 2. Em 30 dias, 30 × 2 = R$ 60.',
      },
      eSe: {
        pergunta: 'E se o banho baixasse para 15 minutos?',
        resposta: 'R$ 30: metade do tempo, metade do gasto.',
      },
      onde: 'Ao ver quanto o banho de chuveiro elétrico pesa na conta de luz do mês.',
      lerEmPartes: {
        sei: [
          'Cada kWh custa R$ 0,80.',
          'O chuveiro tem 5.000 W.',
          'Fica ligado 30 minutos por dia, por 30 dias.',
        ],
        pede: 'Quanto o chuveiro custa na conta em 30 dias.',
      },
      estimativa: {
        faixas: ['menos de R$ 10', 'R$ 10 a R$ 200', 'mais de R$ 200'],
        certa: 1,
      },
    },
    {
      tema: 'Chance e o que se espera',
      aula: 31,
      treino: { nivel: 'basico', jogo: 13, caso: 'mo.realizador.probabilidade.basic.2' },
      enunciado:
        'Numa linha de produção, 1 de cada 20 peças sai com defeito. Num lote de 400 peças, o que se espera?',
      figura: {
        desenho: 'ri-06-chance-e-o',
        titulo: 'Chance e o que se espera',
        descricao:
          'Vinte quadradinhos, um deles marcado com defeito, e um lote de 400 peças; a quantidade com defeito está como interrogação.',
        valores: {},
      },
      alternativas: [
        'Exatamente 20 com defeito',
        'Cerca de 380 com defeito',
        'Nenhuma: 1 em 20 é raro',
        'Cerca de 20 com defeito',
        'Cerca de 8.000 com defeito',
      ],
      certa: 3,
      porques: {
        '0': 'A chance diz o que se espera num grupo grande, não o número exato de cada lote.',
        '1': '380 são as peças boas esperadas.',
        '2': 'Raro não é impossível: em 400 peças, os casos raros se somam.',
        '4': 'Multiplicou 400 por 20: dá mais defeitos do que peças no lote.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'pergunta',
        '2': 'relacao',
        '4': 'testar',
      },
      comoPensar:
        '400 ÷ 20 = 20. Em 400 peças, espera-se perto de 20 com defeito. Num lote pode dar 17, noutro 24: a chance fala do grupo, não garante o número exato.',
      outroCaminho: {
        rotulo: 'em porcentagem',
        texto: '1 de cada 20 é 5%. 5% de 400 = 0,05 × 400 = 20.',
      },
      eSe: {
        pergunta: 'E num lote de 60 peças?',
        resposta: 'Cerca de 3 com defeito: 60 ÷ 20. Num lote pequeno, a variação pesa mais.',
      },
      onde: 'Ao ler a taxa de defeito de um produto ou a chance de um efeito colateral na bula.',
      lerEmPartes: {
        sei: ['1 de cada 20 peças sai com defeito.', 'O lote tem 400 peças.'],
        pede: 'O que se pode esperar sobre as peças com defeito nesse lote.',
      },
      estimativa: {
        faixas: ['menos de 10', '10 a 100', 'mais de 100'],
        certa: 1,
      },
    },
    {
      tema: 'Escala e área',
      aula: 36,
      treino: { nivel: 'intermediario', jogo: 8, caso: 'mo.realizador.proporcao.intermediate.4' },
      enunciado:
        'Numa planta na escala 1:50, um quarto retangular mede 8 cm por 6 cm. Qual é a área real do quarto?',
      figura: {
        desenho: 'ri-07-escala-e-area',
        titulo: 'Escala e área',
        descricao:
          'O desenho de um quarto retangular na planta, com 8 cm e 6 cm, e a escala 1:50; a área real está como interrogação.',
        valores: {},
      },
      alternativas: ['48 m²', '0,24 m²', '14 m²', '120.000 m²', '12 m²'],
      certa: 4,
      porques: {
        '0': 'Multiplicou 8 × 6 e trocou cm por m sem usar a escala.',
        '1': 'Multiplicou a área do papel por 50. A área cresce 50 × 50.',
        '2': '14 é o contorno do quarto, em metros: 4 + 3 + 4 + 3.',
        '3': '120.000 é a área em cm². Em m², divida por 10.000.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'relacao',
        '2': 'pergunta',
        '3': 'testar',
      },
      comoPensar:
        'Cada cm do papel vale 50 cm reais. 8 cm → 400 cm = 4 m; 6 cm → 300 cm = 3 m. Área: 4 × 3 = 12 m².',
      outroCaminho: {
        rotulo: 'pela área',
        texto:
          'No papel, 8 × 6 = 48 cm². Cada cm² vira 50 × 50 = 2.500 cm²: 48 × 2.500 = 120.000 cm² = 12 m².',
      },
      eSe: {
        pergunta: 'E se a planta fosse na escala 1:100?',
        resposta: 'O quarto teria 8 m × 6 m = 48 m²: o dobro das medidas, 4 vezes a área.',
      },
      onde: 'Ao ler a planta de um apartamento antes de comprar móveis ou piso.',
      lerEmPartes: {
        sei: ['A escala é 1:50.', 'No papel, o quarto mede 8 cm por 6 cm.'],
        pede: 'A área do quarto de verdade, em m².',
      },
      estimativa: {
        faixas: ['menos de 1 m²', '1 a 50 m²', 'mais de 50 m²'],
        certa: 1,
      },
    },
    {
      tema: 'Gráfico com eixo cortado',
      aula: 8,
      treino: { nivel: 'intermediario', jogo: 10, caso: 'mo.realizador.dados.intermediate.4' },
      enunciado:
        'Um gráfico de jornal mostra as vendas subindo de 980 para 1.000 unidades, de um mês para o outro. O eixo começa em 970. Quanto as vendas cresceram, em porcentagem?',
      figura: {
        desenho: 'ri-08-grafico-com-eixo',
        titulo: 'Gráfico com eixo cortado',
        descricao:
          'Um gráfico de barras com o eixo vertical de 970 a 1.000: a barra do mês 1 chega a 980 e a do mês 2 a 1.000, e parece três vezes maior.',
        valores: {},
      },
      alternativas: ['Cerca de 2%', 'Cerca de 200%', '300%', '20%', 'Cerca de 98%'],
      certa: 0,
      porques: {
        '1': 'Comparou a altura das barras: elas começam em 970, não em 0.',
        '2': 'Leu "parece 3 vezes maior" como 300%. E o eixo foi cortado em 970.',
        '3': 'Tomou o aumento de 20 unidades como 20%. A base são as 980 unidades.',
        '4': '98% é quanto 980 é de 1.000.',
      },
      tipos: {
        '1': 'testar',
        '2': 'relacao',
        '3': 'relacao',
        '4': 'pergunta',
      },
      comoPensar:
        'O aumento é 1.000 − 980 = 20 unidades. Sobre a base de 980: 20 ÷ 980 ≈ 0,02, cerca de 2%. As barras parecem triplicar porque o eixo começa em 970.',
      outroCaminho: {
        rotulo: 'pela figura',
        texto:
          'Acima de 970, as barras têm 10 e 30 unidades: por isso uma parece 3 vezes a outra. Com o eixo começando em 0, teriam 980 e 1.000, quase iguais.',
      },
      eSe: {
        pergunta: 'E se o eixo começasse em 0?',
        resposta: 'As barras ficariam quase da mesma altura: a de 1.000 só 2% mais alta.',
      },
      onde: 'Ao ler um gráfico de jornal ou de propaganda que parece mostrar um salto.',
      lerEmPartes: {
        sei: ['As vendas foram de 980 para 1.000 unidades.', 'O eixo vertical começa em 970.'],
        pede: 'O crescimento das vendas em porcentagem, sobre o mês anterior.',
      },
      estimativa: {
        faixas: ['menos de 10%', '10% a 100%', 'mais de 100%'],
        certa: 0,
      },
    },
    {
      tema: 'Custo total do parcelado',
      aula: 34,
      treino: { nivel: 'intermediario', jogo: 7, caso: 'mo.realizador.porcentagem.intermediate.4' },
      enunciado:
        'Uma geladeira custa R$ 1.200 à vista ou 12 parcelas de R$ 125. Quanto se paga a mais no parcelado, em porcentagem do preço à vista?',
      figura: {
        desenho: 'ri-09-custo-total-do',
        titulo: 'Custo total do parcelado',
        descricao:
          'Dois cartões: à vista R$ 1.200 e parcelado em 12 vezes de R$ 125; a porcentagem a mais está como interrogação.',
        valores: {},
      },
      alternativas: ['20%', '10,4%', '25%', '125%', 'R$ 300'],
      certa: 2,
      porques: {
        '0': 'Dividiu os R$ 300 a mais pelo total parcelado, R$ 1.500. A base é o preço à vista.',
        '1': 'Comparou uma parcela com o preço à vista. Confira: as 12 parcelas somam R$ 1.500.',
        '3': '125% é o total parcelado em relação ao preço à vista. O a mais é o que passa de 100%.',
        '4': 'R$ 300 é o a mais em reais. A pergunta pede a porcentagem.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'testar',
        '3': 'relacao',
        '4': 'pergunta',
      },
      comoPensar:
        '12 × 125 = R$ 1.500 no parcelado. A mais: 1.500 − 1.200 = R$ 300. Sobre o preço à vista: 300 ÷ 1.200 = 0,25 = 25%. 25% é o a mais no total, não os juros ao mês.',
      outroCaminho: {
        rotulo: 'pela razão',
        texto: '1.500 ÷ 1.200 = 1,25: o parcelado custa 125% do preço à vista, 25% a mais.',
      },
      eSe: {
        pergunta: 'E se fossem 10 parcelas de R$ 135?',
        resposta: 'R$ 1.350 no total: 150 ÷ 1.200 = 12,5% a mais.',
      },
      onde: 'Ao comparar o custo total de uma compra à vista e parcelada.',
      lerEmPartes: {
        sei: ['À vista: R$ 1.200.', 'Parcelado: 12 parcelas de R$ 125.'],
        pede: 'Quanto o parcelado custa a mais, em porcentagem do preço à vista.',
      },
      estimativa: {
        faixas: ['menos de 15%', '15% a 50%', 'mais de 50%'],
        certa: 1,
      },
    },
    {
      tema: 'Dose por peso',
      aula: 50,
      treino: {
        nivel: 'intermediario',
        jogo: 6,
        caso: 'mo.realizador.medidas-unidades.intermediate.2',
      },
      enunciado:
        'A receita indica 2 mg do remédio por kg de peso em cada dose. A pessoa pesa 60 kg, e o frasco tem 200 mg em cada 5 mL. Quantos mL por dose?',
      figura: {
        desenho: 'ri-10-dose-por-peso',
        titulo: 'Dose por peso',
        descricao:
          'Cartões com 2 mg por kg em cada dose e pessoa de 60 kg, e um frasco com 200 mg em 5 mL; a dose em mL está como interrogação.',
        valores: {},
      },
      alternativas: ['120 mL', '3 mL', '0,6 mL', '1,5 mL', 'Cerca de 8,3 mL'],
      certa: 1,
      porques: {
        '0': '120 é a dose em mg. Falta passar para mL.',
        '2': 'Contou 200 mg em 1 mL. São 200 mg em 5 mL.',
        '3': 'Usou os 60 kg direto, sem os 2 mg por kg.',
        '4': 'Inverteu a divisão: 200 ÷ 120 × 5.',
      },
      tipos: {
        '0': 'pergunta',
        '2': 'relacao',
        '3': 'testar',
        '4': 'relacao',
      },
      comoPensar:
        'Dose: 2 × 60 = 120 mg. O frasco tem 200 mg em 5 mL, ou 40 mg em cada mL. 120 ÷ 40 = 3 mL. A dose é sempre a da receita: a conta serve para medir certo, não para decidir a dose.',
      outroCaminho: {
        rotulo: 'em tabela',
        texto: '5 mL → 200 mg; 1 mL → 40 mg; 3 mL → 120 mg.',
      },
      eSe: {
        pergunta: 'E para uma pessoa de 75 kg?',
        resposta: '3,75 mL: 150 mg ÷ 40 mg por mL.',
      },
      onde: 'Ao conferir, com a receita na mão, quantos mL dão a dose indicada. Se a conta não bater, pergunte ao farmacêutico antes de tomar ou dar o remédio.',
      lerEmPartes: {
        sei: [
          'A receita indica 2 mg por kg em cada dose.',
          'A pessoa pesa 60 kg.',
          'O frasco tem 200 mg em 5 mL.',
        ],
        pede: 'Quantos mL do frasco dão a dose indicada.',
      },
      estimativa: {
        faixas: ['menos de 1 mL', '1 a 10 mL', 'mais de 10 mL'],
        certa: 1,
      },
    },
    {
      tema: 'Área e material',
      aula: 17,
      treino: { nivel: 'intermediario', jogo: 9, caso: 'mo.realizador.area.intermediate.3' },
      enunciado:
        'Uma sala de 4,5 m por 8 m vai receber piso. Cada caixa cobre 2 m², e é bom comprar 10% a mais por causa dos recortes e das quebras. Quantas caixas comprar?',
      figura: {
        desenho: 'ri-11-area-e-material',
        titulo: 'Área e material',
        descricao:
          'Uma sala de 8 m por 4,5 m quadriculada como piso, uma caixa que cobre 2 m² e mais 10% pelos recortes e quebras; o número de caixas está como interrogação.',
        valores: {},
      },
      alternativas: ['19', '20', '18', '14', '40'],
      certa: 1,
      porques: {
        '0': 'Arredondou 19,8 para baixo: com 19 caixas, faltaria piso.',
        '2': 'Deixou de fora os 10% a mais dos recortes e quebras.',
        '3': 'Usou o contorno da sala, 25 m, no lugar da área.',
        '4': '40 é quase a área a comprar, em m², não o número de caixas.',
      },
      tipos: {
        '0': 'testar',
        '2': 'testar',
        '3': 'relacao',
        '4': 'pergunta',
      },
      comoPensar:
        'Área: 4,5 × 8 = 36 m². Com 10% a mais: 36 × 1,1 = 39,6 m². Em caixas de 2 m²: 39,6 ÷ 2 = 19,8. Não se compra parte de caixa: 20 caixas.',
      outroCaminho: {
        rotulo: 'em caixas',
        texto:
          'Sem a sobra, 36 ÷ 2 = 18 caixas. 10% de 18 caixas são 1,8: 19,8. Arredonde para cima: 20.',
      },
      eSe: {
        pergunta: 'E com 15% a mais?',
        resposta: '21 caixas: 36 × 1,15 = 41,4 m², ou 20,7 caixas.',
      },
      onde: 'Ao orçar o piso de uma reforma na loja de material de construção.',
      lerEmPartes: {
        sei: [
          'A sala mede 4,5 m por 8 m.',
          'Cada caixa cobre 2 m².',
          'Compra-se 10% a mais pelos recortes e quebras.',
        ],
        pede: 'Quantas caixas inteiras comprar.',
      },
      estimativa: {
        faixas: ['menos de 15', '15 a 30', 'mais de 30'],
        certa: 1,
      },
    },
    {
      tema: 'Custo fixo e por km',
      aula: 35,
      treino: { nivel: 'intermediario', jogo: 16, caso: 'mo.realizador.funcao.intermediate.2' },
      enunciado:
        'A locadora A cobra R$ 150 por dia, km livre. A B cobra R$ 90 por dia mais R$ 0,75 por km. Acima de quantos km rodados num dia a locadora A fica mais barata?',
      figura: {
        desenho: 'ri-12-custo-fixo-e',
        titulo: 'Custo fixo e por km',
        descricao:
          'Dois cartões: Locadora A, R$ 150 por dia e km livre; Locadora B, R$ 90 por dia mais R$ 0,75 por km.',
        valores: {},
      },
      alternativas: [
        'Acima de 200 km',
        'Acima de 120 km',
        'Acima de 45 km',
        'Acima de 80 km',
        'Nunca: a B é sempre mais barata',
      ],
      certa: 3,
      porques: {
        '0': 'Dividiu 150 por 0,75 e esqueceu os R$ 90 da diária da B.',
        '1': 'Dividiu a diária da B, 90, por 0,75. A diferença das diárias é 60.',
        '2': 'Multiplicou 60 por 0,75. Confira: com 45 km, a B custa R$ 123,75, menos que a A.',
        '4': 'A diária da B é menor, mas cada km soma R$ 0,75. Teste 100 km: a B custa R$ 165.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'relacao',
        '2': 'testar',
        '4': 'testar',
      },
      comoPensar:
        'A diferença das diárias é 150 − 90 = R$ 60. Os km da B consomem essa diferença em 60 ÷ 0,75 = 80 km. Em 80 km as duas custam R$ 150; acima disso, a A sai mais barata.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: 'B = 90 + 0,75x. Igual à A: 90 + 0,75x = 150 → 0,75x = 60 → x = 80.',
      },
      eSe: {
        pergunta: 'E se a B cobrasse R$ 0,50 por km?',
        resposta: 'Acima de 120 km: 60 ÷ 0,50.',
      },
      onde: 'Ao escolher a locadora de uma viagem: quantos km se roda por dia decide qual sai mais barata.',
      lerEmPartes: {
        sei: ['A: R$ 150 por dia, km livre.', 'B: R$ 90 por dia mais R$ 0,75 por km.'],
        pede: 'Acima de quantos km num dia a locadora A custa menos que a B.',
      },
      estimativa: {
        faixas: ['menos de 50 km', '50 a 150 km', 'mais de 150 km'],
        certa: 1,
      },
    },
    {
      tema: 'Ciclos de horários',
      aula: 51,
      treino: { nivel: 'intermediario', jogo: 4, caso: 'mo.realizador.mdc.intermediate.2' },
      enunciado:
        'Um ônibus sai do terminal a cada 25 minutos e um trem a cada 40 minutos. Os dois saíram juntos às 6h10. Quando saem juntos de novo?',
      figura: {
        desenho: 'ri-13-ciclos-de-horarios',
        titulo: 'Ciclos de horários',
        descricao:
          'Duas linhas do tempo a partir das 6h10: o ônibus a cada 25 minutos e o trem a cada 40 minutos, com as primeiras saídas marcadas.',
        valores: {},
      },
      alternativas: ['7h15', '8h10', '22h50', '6h50', '9h30'],
      certa: 4,
      porques: {
        '0': 'Somou 25 e 40 minutos. Os dois precisam completar intervalos inteiros.',
        '1': 'Tomou 200 minutos como 2 horas. São 3 h 20 min.',
        '2': 'Multiplicou 25 × 40 = 1.000 minutos. Eles se encontram antes: confira 200 minutos.',
        '3': '6h50 é só a próxima saída do trem.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'relacao',
        '2': 'testar',
        '3': 'pergunta',
      },
      comoPensar:
        'O ônibus sai a cada 25 min: 25, 50, 75, 100, 125, 150, 175, 200… O trem, a cada 40: 40, 80, 120, 160, 200… O primeiro comum é 200 min = 3 h 20 min. 6h10 + 3h20 = 9h30.',
      outroCaminho: {
        rotulo: 'pelos fatores',
        texto:
          '25 = 5 × 5 e 40 = 2 × 2 × 2 × 5. O menor múltiplo comum é 2 × 2 × 2 × 5 × 5 = 200 minutos.',
      },
      eSe: {
        pergunta: 'E se o trem saísse a cada 30 minutos?',
        resposta: 'Às 8h40: o primeiro múltiplo comum de 25 e 30 é 150 minutos.',
      },
      onde: 'Ao fazer baldeação entre um ônibus e um trem que saem em intervalos diferentes.',
      lerEmPartes: {
        sei: [
          'O ônibus sai a cada 25 minutos.',
          'O trem sai a cada 40 minutos.',
          'Saíram juntos às 6h10.',
        ],
        pede: 'O próximo horário em que os dois saem juntos.',
      },
      estimativa: {
        faixas: ['antes das 8h', 'das 8h às 12h', 'depois das 12h'],
        certa: 1,
      },
    },
    {
      tema: 'Quem respondeu à pesquisa',
      aula: 58,
      treino: { nivel: 'intermediario', jogo: 10, caso: 'mo.realizador.conjuntos.intermediate.4' },
      enunciado:
        'Uma página de academia perguntou aos seguidores se fazem exercício toda semana. Das 200 pessoas que responderam, 160 disseram sim. Uma reportagem escreveu: “80% dos brasileiros fazem exercício toda semana”. O que está errado?',
      figura: {
        desenho: 'ri-14-quem-respondeu-a',
        titulo: 'Quem respondeu à pesquisa',
        descricao:
          'À esquerda, a pergunta de uma página de academia, com 200 respostas e 160 sim; à direita, a reportagem com a manchete “80% dos brasileiros fazem exercício toda semana”.',
        valores: {},
      },
      alternativas: [
        'Quem respondeu: seguidores de academia não representam os brasileiros',
        'Nada: 160 de 200 são 80%',
        'A conta: 160 de 200 são 75%',
        'Só o tamanho: com 2.000 respostas daria certo',
        'Faltou a média de horas de exercício',
      ],
      certa: 0,
      porques: {
        '1': 'A conta está certa, mas vale só para quem respondeu. Daí não se chega aos brasileiros.',
        '2': 'Confira: 160 ÷ 200 = 0,8, que é 80%. O problema não está na conta.',
        '3': 'Mais gente do mesmo grupo repete o mesmo desvio: continuam sendo seguidores de academia que escolheram responder.',
        '4': 'A manchete fala de quantos fazem exercício, não de quanto tempo. Isso é outra pergunta.',
      },
      tipos: {
        '1': 'relacao',
        '2': 'testar',
        '3': 'casos',
        '4': 'pergunta',
      },
      comoPensar:
        'A conta está certa: 160 de 200 são 80%. O problema é quem respondeu: as 200 pessoas seguem uma página de academia e escolheram responder. Quem não segue a página, ou não quis responder, ficou de fora. O resultado vale para esse grupo, não para os brasileiros.',
      outroCaminho: {
        rotulo: 'pela população',
        texto:
          'Pergunte: quem podia responder? Só seguidores da página, que já se interessam por exercício. Para falar dos brasileiros, a amostra precisa sortear pessoas de todo o país, de todas as idades e regiões.',
      },
      eSe: {
        pergunta: 'E se a pergunta fosse feita a 200 pessoas sorteadas em todo o país?',
        resposta:
          'Aí o resultado poderia descrever os brasileiros, com uma margem de erro: o sorteio dá a todos a mesma chance de responder.',
      },
      onde: 'Ao ler uma pesquisa em notícia ou rede social: quem respondeu, e quem ficou de fora?',
      lerEmPartes: {
        sei: [
          'Uma página de academia perguntou aos seguidores.',
          '200 pessoas responderam; 160 disseram sim.',
          'A reportagem falou de “80% dos brasileiros”.',
        ],
        pede: 'O que impede a conclusão da reportagem.',
      },
    },
    {
      tema: 'Volume em litros',
      aula: 66,
      treino: { nivel: 'intermediario', jogo: 6, caso: 'mo.realizador.regua.intermediate.3' },
      enunciado:
        'Uma caixa d’água mede 1,2 m por 1 m por 0,8 m. Uma pessoa que mora sozinha gasta cerca de 160 litros por dia. Cheia, quantos dias a caixa dura sem reabastecer?',
      figura: {
        desenho: 'ri-15-volume-em-litros',
        titulo: 'Volume em litros',
        descricao:
          'Uma caixa d’água em forma de bloco, com 1,2 m, 1 m e 0,8 m, e o gasto de uma pessoa, 160 litros por dia; os dias estão como interrogação.',
        valores: {},
      },
      alternativas: ['7,5 dias', '60 dias', '6 dias', 'Cerca de 0,006 dia', '960 dias'],
      certa: 2,
      porques: {
        '0': 'Usou só a base, 1,2 × 1: faltou a altura de 0,8 m.',
        '1': 'Usou 1 m³ = 10.000 L. São 1.000 L.',
        '3': 'Dividiu 0,96 m³ por 160 L sem passar m³ para litros. Confira: 0,006 dia é menos de 10 minutos.',
        '4': '960 é a capacidade em litros, não os dias.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'relacao',
        '3': 'testar',
        '4': 'pergunta',
      },
      comoPensar:
        'Volume: 1,2 × 1 × 0,8 = 0,96 m³. Cada m³ tem 1.000 L: 960 L. 960 ÷ 160 = 6 dias.',
      outroCaminho: {
        rotulo: 'em decímetros',
        texto: '12 dm × 10 dm × 8 dm = 960 dm³, e 1 dm³ = 1 L: 960 L. 960 ÷ 160 = 6.',
      },
      eSe: {
        pergunta: 'E se a pessoa gastasse 120 litros por dia?',
        resposta: '8 dias: 960 ÷ 120.',
      },
      onde: 'Ao se preparar para um dia de falta de água ou escolher o tamanho de uma caixa d’água.',
      lerEmPartes: {
        sei: [
          'A caixa mede 1,2 m × 1 m × 0,8 m.',
          'Quem mora ali, sozinho, gasta cerca de 160 L por dia.',
        ],
        pede: 'Quantos dias a água da caixa cheia dura.',
      },
      estimativa: {
        faixas: ['menos de 2 dias', '2 a 20 dias', 'mais de 20 dias'],
        certa: 1,
      },
    },
    {
      tema: 'Triângulo retângulo',
      aula: 37,
      treino: { nivel: 'basico', jogo: 23, caso: 'mo.realizador.pitagoras.basic.2' },
      enunciado:
        'Uma escada de 5 m está apoiada numa parede reta, com o pé no chão plano, a 1,4 m da parede. A que altura da parede chega o topo da escada?',
      figura: {
        desenho: 'ri-16-triangulo-retangulo',
        titulo: 'Triângulo retângulo',
        descricao:
          'Uma escada de 5 m apoiada numa parede, com o pé a 1,4 m dela; a altura na parede está como interrogação.',
        valores: {},
      },
      alternativas: ['3,6 m', '6,4 m', 'Cerca de 5,2 m', '23,04 m', '4,8 m'],
      certa: 4,
      porques: {
        '0': 'Subtraiu as medidas: 5 − 1,4. No triângulo retângulo, valem os quadrados.',
        '1': 'Somou as medidas. A altura nunca passa do comprimento da escada.',
        '2': 'Somou os quadrados. Confira: a altura ficaria maior que a escada.',
        '3': 'Faltou a raiz: 23,04 é a altura ao quadrado. Confira: 23 m com uma escada de 5 m não dá.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'relacao',
        '2': 'testar',
        '3': 'testar',
      },
      comoPensar:
        'Parede, chão e escada formam um triângulo retângulo; a escada é o lado maior. 5² = 1,4² + h²: 25 = 1,96 + h², h² = 23,04, h = 4,8 m.',
      outroCaminho: {
        rotulo: 'na calculadora',
        texto:
          '5 × 5 − 1,4 × 1,4 = 23,04 e √23,04 = 4,8. Confira: 4,8 é menor que 5, como tem de ser.',
      },
      eSe: {
        pergunta: 'E com o pé a 3 m da parede?',
        resposta: '4 m: 25 − 9 = 16, e √16 = 4.',
      },
      onde: 'Ao posicionar uma escada com segurança: a regra prática põe o pé a cerca de 1/4 da altura de apoio (para 4,8 m, perto de 1,2 m; aqui está a 1,4 m).',
      lerEmPartes: {
        sei: [
          'A escada mede 5 m.',
          'O pé fica a 1,4 m da parede.',
          'A parede é reta e o chão é plano: formam um ângulo reto.',
        ],
        pede: 'A altura da parede em que o topo da escada encosta.',
      },
      estimativa: {
        faixas: ['menos de 4 m', '4 a 5 m', 'mais de 5 m'],
        certa: 1,
      },
    },
    {
      tema: 'Juros sobre juros',
      aula: 62,
      treino: { nivel: 'intermediario', jogo: 7, caso: 'mo.realizador.porcentagem.intermediate.2' },
      enunciado:
        'Uma dívida de R$ 2.000 no cheque especial cresce 7% ao mês sobre o total, sem pagamentos. Em que mês ela passa a ser mais que o dobro?',
      figura: {
        desenho: 'ri-17-juros-sobre-juros',
        titulo: 'Juros sobre juros',
        descricao:
          'Colunas de uma dívida que começa em R$ 2.000 e cresce 7% ao mês: 2.140 e 2.290; uma linha marca o dobro, R$ 4.000.',
        valores: {},
      },
      alternativas: ['No 10º mês', 'No 15º mês', 'No 11º mês', 'No 29º mês', 'No 12º mês'],
      certa: 2,
      porques: {
        '0': 'No 10º mês a dívida é R$ 3.934: ainda não passou de R$ 4.000.',
        '1': 'Usou juros simples: R$ 140 por mês sobre os R$ 2.000 iniciais.',
        '3': 'Dividiu 2 por 0,07. Os juros se somam ao total a cada mês.',
        '4': 'Contou o mês de hoje como o 1º.',
      },
      tipos: {
        '0': 'testar',
        '1': 'relacao',
        '3': 'relacao',
        '4': 'casos',
      },
      comoPensar:
        'Mês a mês, × 1,07: 2.140, 2.290, 2.450, 2.622, 2.805, 3.001, 3.212, 3.436, 3.677, 3.934, 4.210. No 10º ainda faltam R$ 66; no 11º passa de R$ 4.000.',
      outroCaminho: {
        rotulo: 'pela regra dos 72',
        texto:
          'A regra prática dá 72 ÷ 7 ≈ 10,3 meses para dobrar: passa no 11º mês. A conta confirma: R$ 3.934 no 10º e R$ 4.210 no 11º.',
      },
      eSe: {
        pergunta: 'E se fossem 8% ao mês, o teto do cheque especial?',
        resposta: 'No 10º mês: no 9º a dívida chega a R$ 3.998, a R$ 2 do dobro.',
      },
      onde: 'Ao comparar o cheque especial com outras dívidas: parado, ele passa do dobro em menos de um ano.',
      lerEmPartes: {
        sei: [
          'A dívida começa em R$ 2.000.',
          'Cresce 7% ao mês sobre o total.',
          'Não há pagamentos.',
        ],
        pede: 'O primeiro mês em que a dívida passa de R$ 4.000.',
      },
      estimativa: {
        faixas: ['menos de 6 meses', '6 a 12 meses', 'mais de 12 meses'],
        certa: 1,
      },
      investigue: {
        kind: 'compound-doubling',
        label: 'taxa ao mês (%)',
        min: 1,
        max: 20,
        value: 7,
        params: {
          ruleOf: 72,
        },
        thousands: 'dot',
      },
    },
    {
      tema: 'A maior área possível',
      aula: 11,
      treino: { nivel: 'intermediario', jogo: 9, caso: 'mo.realizador.extremos.intermediate.1' },
      enunciado:
        'Uma pessoa tem 32 m de tela para cercar uma horta retangular encostada num muro, que fecha um dos lados. Qual é a maior área que a horta pode ter?',
      figura: {
        desenho: 'ri-18-a-maior-area',
        titulo: 'A maior área possível',
        descricao:
          'Um muro em cima e uma tela em três lados de um retângulo; os dois lados que saem do muro medem x.',
        valores: {},
      },
      alternativas: ['64 m²', '128 m²', 'Cerca de 114 m²', '120 m²', '256 m²'],
      certa: 1,
      porques: {
        '0': 'Cercou os quatro lados, sem usar o muro: um quadrado de 8 m.',
        '2': 'Fez os três lados iguais. Não é o melhor formato.',
        '3': 'Testou larguras de 6 m ou de 10 m e parou. Entre elas, a área é maior.',
        '4': 'Um quadrado de 16 m usaria 48 m de tela nos três lados.',
      },
      tipos: {
        '0': 'relacao',
        '2': 'testar',
        '3': 'casos',
        '4': 'testar',
      },
      comoPensar:
        'Chame de x os dois lados que saem do muro; o da frente fica 32 − 2x. Teste: x = 6 dá 6 × 20 = 120; x = 8 dá 8 × 16 = 128; x = 10 dá 10 × 12 = 120. O maior é 128 m², com x = 8.',
      outroCaminho: {
        rotulo: 'em tabela',
        texto:
          'x = 7: 7 × 18 = 126. x = 8: 128. x = 9: 9 × 14 = 126. A área sobe até x = 8 e depois desce: o máximo fica em 8, um quarto da tela.',
      },
      eSe: {
        pergunta: 'E sem o muro, com tela nos quatro lados?',
        resposta: '64 m²: um quadrado de 8 m de lado.',
      },
      onde: 'Ao cercar uma horta, um canil ou um canteiro com o material contado.',
      lerEmPartes: {
        sei: [
          'São 32 m de tela.',
          'A horta é retangular.',
          'O muro fecha um lado; a tela, os outros três.',
        ],
        pede: 'A maior área que a horta pode ter com essa tela.',
      },
      estimativa: {
        faixas: ['menos de 100 m²', '100 a 200 m²', 'mais de 200 m²'],
        certa: 1,
      },
      investigue: {
        kind: 'fence-area',
        label: 'largura (m)',
        min: 1,
        max: 15,
        value: 6,
        params: {
          fence: 32,
        },
        thousands: 'dot',
      },
    },
    {
      tema: 'Acréscimo fixo ou por fator',
      aula: 26,
      treino: { nivel: 'avancado', jogo: 7, caso: 'mo.realizador.fracoes.advanced.4' },
      enunciado:
        'Um negócio tem 200 clientes. No plano A, ganha 70 clientes por mês. No B, cresce 20% ao mês sobre o total. Em que mês o B passa o A?',
      figura: {
        desenho: 'ri-19-acrescimo-fixo-ou',
        titulo: 'Acréscimo fixo ou por fator',
        descricao:
          'Dois planos: A soma 70 clientes por mês; B cresce 20% ao mês sobre o total. Hoje são 200 clientes.',
        valores: {},
      },
      alternativas: [
        'Nunca: 70 é mais que 20% de 200',
        'No 6º mês',
        'No 4º mês',
        'No 7º mês',
        'No 8º mês',
      ],
      certa: 3,
      porques: {
        '0': 'Os 20% são do total de cada mês, que cresce. No 7º mês, 20% já passam de 100 clientes.',
        '1': 'No 6º mês, o B tem 597 e o A tem 620: ainda não passou.',
        '2': 'Dividiu 70 por 20 (3,5) e arredondou. As duas regras precisam ser testadas mês a mês.',
        '4': 'Contou um mês a mais: no 7º o B já tem 717, mais que os 690 do A.',
      },
      tipos: {
        '0': 'relacao',
        '1': 'testar',
        '2': 'relacao',
        '4': 'casos',
      },
      comoPensar:
        'Mês a mês, A: 270, 340, 410, 480, 550, 620, 690. B: 240, 288, 346, 415, 498, 597, 717. No 6º mês o B ainda perde (597 contra 620); no 7º passa (717 contra 690). Nenhum negócio cresce 20% ao mês por muito tempo: o modelo serve para alguns meses, não para sempre.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto:
          'A = 200 + 70n e B = 200 · 1,2ⁿ. Em n = 6: 620 contra 597,2. Em n = 7: 690 contra 716,6.',
      },
      eSe: {
        pergunta: 'E se o plano A ganhasse 100 clientes por mês?',
        resposta:
          'O B só passaria no 10º mês: 1.238 contra 1.200. No 9º, ainda 1.032 contra 1.100.',
      },
      onde: 'Ao comparar um reajuste fixo em reais com um reajuste em porcentagem (salário, aluguel, mensalidade).',
      lerEmPartes: {
        sei: [
          'Hoje: 200 clientes.',
          'Plano A: mais 70 clientes por mês.',
          'Plano B: mais 20% ao mês sobre o total.',
        ],
        pede: 'O primeiro mês em que o plano B tem mais clientes que o A.',
      },
      estimativa: {
        faixas: ['até o 5º mês', 'do 6º ao 12º mês', 'depois do 12º mês'],
        certa: 1,
      },
      investigue: {
        kind: 'linear-vs-factor',
        label: 'meses',
        min: 0,
        max: 24,
        value: 6,
        params: {
          start: 200,
          add: 70,
          ratePercent: 20,
          names: ['plano A', 'plano B'],
        },
        thousands: 'dot',
      },
    },
    {
      tema: 'Chance depois de um teste',
      aula: 45,
      treino: {
        nivel: 'intermediario',
        jogo: 13,
        caso: 'mo.realizador.condicional.intermediate.1',
      },
      enunciado:
        'Num lote, 2% das peças têm defeito. Um teste aponta 90% das defeituosas e, por engano, 5% das boas. Se uma peça foi apontada, qual é a chance de ter defeito?',
      figura: {
        desenho: 'ri-20-chance-depois-de',
        titulo: 'Chance depois de um teste',
        descricao:
          'Um diagrama: o lote se divide em 2% com defeito e 98% boas; o teste aponta 90% das primeiras e, por engano, 5% das outras.',
        valores: {},
      },
      alternativas: ['Cerca de 27%', '90%', '2%', 'Cerca de 6,7%', '1,8%'],
      certa: 0,
      porques: {
        '1': '90% é a chance de apontar uma peça com defeito. A pergunta parte da peça apontada.',
        '2': 'Ignorou o resultado do teste: 2% vale antes de testar.',
        '3': '6,7% é a chance de uma peça qualquer ser apontada.',
        '4': 'Dividiu as 18 defeituosas apontadas por todas as 1.000 peças, não só pelas 67 apontadas.',
      },
      tipos: {
        '1': 'relacao',
        '2': 'testar',
        '3': 'pergunta',
        '4': 'relacao',
      },
      comoPensar:
        'Pense em 1.000 peças: 20 com defeito, e o teste aponta 18 delas. Das 980 boas, aponta 49 por engano. São 67 apontadas, e 18 têm defeito: 18 ÷ 67 ≈ 27%. Por isso vale testar de novo a peça apontada antes de jogar fora.',
      outroCaminho: {
        rotulo: 'em símbolos',
        texto: '0,02 · 0,9 = 0,018 e 0,98 · 0,05 = 0,049. Chance = 0,018 ÷ (0,018 + 0,049) ≈ 0,27.',
      },
      eSe: {
        pergunta: 'E se o teste apontasse só 1% das boas por engano?',
        resposta: 'Cerca de 65%: 18 ÷ (18 + 9,8).',
      },
      onde: 'Ao entender o resultado positivo de um exame de triagem ou de um teste de qualidade.',
      lerEmPartes: {
        sei: [
          '2% das peças têm defeito.',
          'O teste aponta 90% das defeituosas.',
          'Aponta, por engano, 5% das boas.',
        ],
        pede: 'A chance de uma peça apontada ter defeito de verdade.',
      },
      estimativa: {
        faixas: ['menos de 10%', '10% a 50%', 'mais de 50%'],
        certa: 1,
      },
    },
  ],
}

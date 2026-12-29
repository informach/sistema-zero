/**
 * A folha "Calculadora e consulta" das provas do Realizador (a mesma nas provas e na questão
 * aberta) e as dicas da segunda volta por motivo de ter pulado, do protótipo aprovado
 * (`gen-real/questoes.py` e `sim.py`). O player tem a sua cópia; o gerador usa estas nas falas do
 * Zappy.
 */
export const CONSULTA_DO_REALIZADOR: readonly Readonly<{
  id: string
  titulo: string
  texto: string
}>[] = [
  {
    id: 'porcentagem',
    titulo: 'Porcentagem: a base',
    texto:
      'p% de um valor = valor × p ÷ 100. Antes, pergunte: p% de quê? Aumento de p%: × (1 + p/100). Desconto de p%: × (1 − p/100).',
  },
  {
    id: 'fracoes',
    titulo: 'Frações e decimais',
    texto: '1/2 = 0,5 = 50% · 1/4 = 0,25 = 25% · 1/10 = 0,1 = 10%. "1 de cada 10" é a fração 1/10.',
  },
  {
    id: 'unidades',
    titulo: 'Unidades',
    texto:
      '1 m = 100 cm · 1 kg = 1.000 g · 1 g = 1.000 mg · 1 L = 1.000 mL · 1 h = 60 min · 1 kW = 1.000 W · kWh = kW × horas',
  },
  {
    id: 'area-volume',
    titulo: 'Área e volume',
    texto:
      'Retângulo: área = comprimento × largura (m²). Bloco: volume = comprimento × largura × altura (m³). 1 m³ = 1.000 L.',
  },
  {
    id: 'proporcao',
    titulo: 'Proporção e escala',
    texto:
      'Grandezas proporcionais crescem juntas: ache o valor de 1 unidade e multiplique. Escala 1:50: 1 cm no papel = 50 cm reais; a área muda 50 × 50.',
  },
  {
    id: 'media-mediana',
    titulo: 'Média e mediana',
    texto:
      'Média = soma ÷ quantidade. Mediana = o valor do meio, com os dados em ordem. Um valor muito alto puxa a média, não a mediana.',
  },
  {
    id: 'juros',
    titulo: 'Juros simples e compostos',
    texto:
      'Simples: o juro é sempre sobre o valor inicial. Compostos: sobre o total do mês anterior; em n meses, × (1 + i)ⁿ.',
  },
  {
    id: 'probabilidade',
    titulo: 'Probabilidade',
    texto:
      'Chance = casos favoráveis ÷ casos possíveis. Diz o que se espera num grupo grande, não o que acontece com certeza em cada caso. Para chances em etapas, imagine 1.000 casos e conte quantos caem em cada grupo.',
  },
  {
    id: 'grafico',
    titulo: 'Leitura de gráfico e de pesquisa',
    texto:
      'Confira onde o eixo começa, a escala, a unidade, a fonte e quem foi contado. Eixo cortado aumenta a diferença na figura.',
  },
  {
    id: 'equacao',
    titulo: 'Equação do 1º grau',
    texto:
      'Desfaça as operações na ordem inversa: 3x + 5 = 20 → 3x = 15 → x = 5. Confira trocando x pelo valor achado.',
  },
  {
    id: 'funcao-afim',
    titulo: 'Função afim',
    texto:
      'Custo = valor fixo + preço por unidade × quantidade. Taxa de R$ 10 e R$ 2 por item: 5 itens custam 10 + 2 × 5 = R$ 20.',
  },
  {
    id: 'pitagoras',
    titulo: 'Triângulo retângulo',
    texto:
      'Os dois lados que formam o canto reto (catetos) e o maior, em frente a ele (hipotenusa): hipotenusa² = cateto² + cateto². Exemplo: 3, 4 e 5.',
  },
  {
    id: 'calculadora',
    titulo: 'Calculadora: confira a ordem de grandeza',
    texto:
      'Antes de digitar, estime. Se o resultado sai 10 ou 1.000 vezes maior ou menor que a estimativa, procure a unidade ou a conta trocada.',
  },
]

export const DICAS_DA_SEGUNDA_VOLTA: Readonly<
  Record<'caminho' | 'conta' | 'pensar' | 'sem', string>
> = {
  caminho: 'Abra a consulta ou teste um caso pequeno: o que o enunciado dá e o que pede?',
  conta:
    'Estime antes e risque as que fogem da faixa. Talvez baste a conta que decide entre as que sobram.',
  pensar: 'Tente outro caminho: uma tabela, um desenho na figura ou a conta de trás para a frente.',
  sem: 'Risque o que não faz sentido e escolha entre as que sobram: aqui, errar não desconta.',
}

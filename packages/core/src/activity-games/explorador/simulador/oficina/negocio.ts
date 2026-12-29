import { barraca, eventoDoDia } from './cenarios'
export const pedidos: string[][] = [
  ['maçã', 'maçã'],
  ['banana', 'uva'],
  ['uva', 'maçã', 'banana'],
]
export const pistas = [
  {
    clima: 'Dia de sol',
    base: 10,
    meta: 10,
    taxa: 1,
    nota: 'Com sol, 10 pessoas querem limonada a R$ 3. Se o preço subir, menos gente vai comprar.',
  },
  {
    clima: 'Chuva leve',
    base: 6,
    meta: 6,
    taxa: 1,
    nota: 'A chuva diminuiu o movimento. Hoje, 6 pessoas querem pagar R$ 3. Ajuste a produção para evitar sobras.',
  },
  {
    clima: 'Festa no parque',
    base: 14,
    meta: 12,
    taxa: 2,
    nota: 'Na festa, 14 pessoas pagariam R$ 3. O limão ficou mais caro e cada copo custa R$ 2 para preparar.',
  },
]
export const eventos = [
  {
    nome: 'Feira criativa',
    publico: 120,
    base: 60,
    taxa: 2,
    alvo: 60,
    nota: 'Sem divulgação, 60 pessoas alugariam um copo por R$ 5. Selecione um preço no gráfico para testar outra estratégia.',
  },
  {
    nome: 'Cinema ao ar livre',
    publico: 90,
    base: 40,
    taxa: 2,
    alvo: 40,
    nota: 'A previsão de chuva reduziu o público. A equipe estima 40 aluguéis a R$ 5. O custo de transporte continua igual.',
  },
  {
    nome: 'Festival de música',
    publico: 180,
    base: 100,
    taxa: 3,
    alvo: 100,
    nota: 'A procura aumentou para 100 aluguéis a R$ 5. O fornecedor reajustou a higienização para R$ 3 por copo preparado.',
  },
]
export const pistaDoDia = (dia: number) => (dia < 3 ? pistas[dia]! : barraca(dia))
export const eventoDaVez = (dia: number) => (dia < 3 ? eventos[dia]! : eventoDoDia(dia))
/** "R$ 1.200", "−R$ 40". */
export const dinheiro = (n: number) =>
  `${n < 0 ? '−' : ''}R$ ${String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, '.')}`
export type Plano = { quantidade: number; preco: number; divulgar: boolean }
export type Resultado = ReturnType<typeof simular>
export const soma = (lista: Resultado[], k: 'vendas' | 'receita' | 'lucro' | 'custo') =>
  lista.reduce((s, v) => s + v[k], 0)
export function demanda(pista: (typeof eventos)[number], preco: number, divulgar: boolean) {
  return Math.min(pista.publico, pista.base + (5 - preco) * 10 + (divulgar ? 20 : 0))
}
export function simular(vision: boolean, dia: number, plano: Plano, caixa: number) {
  const { quantidade, preco, divulgar } = plano
  const pista = vision ? eventoDaVez(dia) : pistaDoDia(dia)
  const extras = vision ? 40 + (divulgar ? 50 : 0) : 0
  const custo = quantidade * pista.taxa + extras
  const procura = vision
    ? demanda(eventoDaVez(dia), preco, divulgar)
    : Math.max(0, pista.base + (3 - preco) * 2)
  const vendas = Math.min(quantidade, procura)
  const sobra = quantidade - vendas
  const receita = vendas * preco
  const lucro = receita - custo
  const meta = vendas >= ('alvo' in pista ? pista.alvo : pista.meta) && lucro > 0 && sobra === 0
  const fim = caixa + lucro
  const equilibrio = Math.ceil(custo / preco)
  return { ...plano, custo, procura, vendas, sobra, receita, lucro, meta, fim, equilibrio, extras }
}
export function leitura(v: boolean, r: Resultado) {
  if (r.lucro <= 0)
    return r.lucro === 0
      ? 'Você cobriu os custos. Para ter lucro, a receita precisa superar os gastos.'
      : 'A receita ficou abaixo do custo. Teste um lote menor ou um preço que cubra os gastos.'
  if (!r.meta && r.vendas === r.procura && !r.sobra && v && !r.divulgar)
    return 'Todos os copos foram alugados, mas faltou atingir a meta. Compare o custo de divulgar o evento com o de reduzir o preço e ajuste a capacidade.'
  if (r.sobra)
    return v
      ? 'Parte do lote ficou parada. Reduza a capacidade ou atraia mais clientes para aproveitar melhor os recursos.'
      : 'Sobrou limonada. Prepare menos copos ou reduza o preço para atrair mais pessoas.'
  if (r.vendas < r.procura && r.meta)
    return v
      ? 'Meta atingida! Parte do público ainda ficou sem copo. Avalie se vale aumentar a capacidade.'
      : 'Você atingiu a meta! Ainda havia clientes na fila. Veja se há espaço para preparar mais copos.'
  if (r.vendas < r.procura)
    return v
      ? 'A procura superou a capacidade. Um lote maior pode evitar filas, se couber no orçamento.'
      : 'Faltou limonada para alguns clientes. Confira a previsão de público antes de preparar os copos.'
  if (!r.meta)
    return 'Você teve lucro, mas atendeu poucas pessoas. Experimente baixar o preço para aumentar a procura.'
  return v
    ? 'A capacidade acompanhou a procura e a receita cobriu os custos. Você alcançou a meta de impacto.'
    : 'Você preparou a quantidade certa, atendeu a meta de clientes e ainda teve lucro!'
}

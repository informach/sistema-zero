import { z } from 'zod'

/** Um registrador numérico, sem código do aluno no interpretador. Zero termina. */
export const operadores = [
  'somar',
  'subtrair',
  'multiplicar',
  'dividir',
  'resto',
  'definir',
  'menor',
  'maior',
  'igual',
  'par',
  'guardar',
  'recuperar',
  'acumular',
  'comparar',
  'estado',
  'mudarEstado',
  'chamar',
  'voltar',
  'somarRetorno',
  'ler',
  'proximo',
  'temItem',
  'emitir',
] as const
const destino = z.number().int().min(0).max(10)
const no = z.tuple([z.enum(operadores), z.number().int().min(-999).max(999), destino, destino])
export type NoFluxo = z.infer<typeof no>
export const decisao = (op: NoFluxo[0]) =>
  ['menor', 'maior', 'igual', 'par', 'comparar', 'estado', 'temItem'].includes(op)
export const rede = z
  .array(no)
  .max(10)
  .refine(
    (lista) =>
      lista.every(
        ([op, n, a, b]) =>
          a <= lista.length && b <= lista.length && (!['dividir', 'resto'].includes(op) || n !== 0),
      ),
    'Confira o destino das setas e o divisor.',
  )
export const contratoFluxo = z
  .strictObject({
    entradas: z
      .array(z.number().int().min(-999).max(999))
      .min(1)
      .max(8)
      .refine((xs) => new Set(xs).size === xs.length, 'Use entradas diferentes.'),
    inicial: rede,
    listas: z
      .array(z.array(z.number().int().min(-999).max(999)).max(12))
      .max(8)
      .optional(),
    exige: z.enum(['chamar', 'emitir', 'mudarEstado']).optional(),
  })
  .refine(
    (c) => !c.listas || c.listas.length === c.entradas.length,
    'Forneça uma lista por entrada.',
  )
export function lerRede(texto: string) {
  try {
    const result = rede.safeParse(JSON.parse(texto))
    return result.success ? result.data : null
  } catch {
    return null
  }
}
export const segundaSeta = (op: NoFluxo[0]) => decisao(op) || op === 'chamar'
export const usaNumero = (op: NoFluxo[0]) =>
  ![
    'par',
    'guardar',
    'recuperar',
    'acumular',
    'comparar',
    'voltar',
    'somarRetorno',
    'ler',
    'proximo',
    'temItem',
    'emitir',
  ].includes(op)
export function percorrer(nos: readonly NoFluxo[], entrada: number, lista: readonly number[] = []) {
  let memoria = 0,
    estado = 0,
    indice = 0
  const pilha: { origem: number; retorno: number }[] = []
  const saida: number[] = []

  let proximo = 1,
    valor = entrada
  const passos: {
    bloco: number
    antes: number
    valor: number
    proximo: number
    ramo?: boolean
    memoria: number
    estado: number
    indice: number
    pilha: number[]
    saida: number[]
  }[] = []
  const vistos = new Set<string>()
  while (proximo) {
    const bloco = proximo
    const item = nos[bloco - 1]
    if (!item) return { passos, erro: 'Inclua um bloco para começar.' }
    const [op, n, sim, nao] = item
    const chave = JSON.stringify([bloco, valor, memoria, estado, indice, pilha])
    if (vistos.has(chave))
      return {
        passos,
        erro:
          'O bloco ' +
          bloco +
          ' recebeu o mesmo valor outra vez. Mude a operação ou a seta para sair da repetição.',
      }
    if (passos.length >= 80)
      return { passos, erro: 'Já foram 80 passos. Revise a condição de saída.' }
    vistos.add(chave)
    const antes = valor
    let ramo: boolean | undefined
    let ir = sim
    switch (op) {
      case 'guardar':
        memoria = valor
        break
      case 'recuperar':
        valor = memoria
        break
      case 'acumular':
        memoria += valor
        break
      case 'comparar':
        ramo = valor === memoria
        break
      case 'estado':
        ramo = estado === n
        break
      case 'mudarEstado':
        estado = n
        break
      case 'temItem':
        ramo = indice < lista.length
        break
      case 'ler':
        if (indice >= lista.length)
          return { passos, erro: 'A lista acabou. Verifique se há item antes de ler.' }
        valor = lista[indice]!
        break
      case 'proximo':
        indice++
        break
      case 'emitir':
        saida.push(valor)
        break
      case 'chamar':
        if (!sim || pilha.length >= 16)
          return { passos, erro: 'Confira o destino e a condição de parada da chamada.' }
        pilha.push({ origem: valor, retorno: nao })
        valor += n
        break
      case 'somarRetorno':
      case 'voltar': {
        const quadro = pilha.pop()
        if (!quadro) {
          ir = 0
          break
        }
        if (op === 'somarRetorno') valor += quadro.origem
        ir = quadro.retorno
        break
      }
      case 'somar':
        valor += n
        break
      case 'subtrair':
        valor -= n
        break
      case 'multiplicar':
        valor *= n
        break
      case 'dividir':
        valor /= n
        break
      case 'resto':
        valor %= n
        break
      case 'definir':
        valor = n
        break
      case 'menor':
        ramo = valor < n
        break
      case 'maior':
        ramo = valor > n
        break
      case 'igual':
        ramo = valor === n
        break
      case 'par':
        ramo = valor % 2 === 0
        break
    }
    if (!Number.isFinite(valor) || Math.abs(valor) > 1e6 || Math.abs(memoria) > 1e6)
      return { passos, erro: `O valor saiu do limite. Confira o bloco ${bloco}.` }
    proximo = ramo === false ? nao : ir
    passos.push({
      bloco,
      antes,
      valor,
      proximo,
      memoria,
      estado,
      indice,
      pilha: pilha.map((p) => p.origem),
      saida: [...saida],
      ...(ramo === undefined ? {} : { ramo }),
    })
  }
  if (pilha.length)
    return { passos, erro: 'Há chamadas abertas. Inclua um retorno antes de terminar.' }
  return { passos, valor, saida, estado }
}

export function editarFluxo(
  fluxo: z.infer<typeof contratoFluxo> | undefined,
  v: Record<string, string>,
  comando: string,
  dado: string,
) {
  if (!fluxo) return 'Esta missão não tem fluxograma.'
  if (comando === 'fluxo') {
    const nos = lerRede(dado)
    if (!nos) return 'Confira o divisor e religue as setas.'
    v.fluxo = JSON.stringify(nos)
    delete v.executou
    delete v.caminhos
    delete v.estrutura
    for (const i of fluxo.entradas.keys()) {
      delete v[`resultado:${i}`]
      delete v[`lista:${i}`]
      delete v[`estado:${i}`]
    }
    return ''
  }
  const nos = lerRede(v.fluxo ?? JSON.stringify(fluxo.inicial)) ?? []
  if (!nos.length || !/^\d$/.test(dado)) return 'Monte o fluxo e escolha uma entrada.'
  const entrada = fluxo.entradas[Number(dado)]
  if (entrada === undefined) return 'Use uma entrada da missão.'
  const r = percorrer(nos, entrada, fluxo.listas?.[Number(dado)])
  if ('erro' in r) return r.erro ?? 'Confira o fluxo.'
  if (fluxo.exige && r.passos.some((p) => nos[p.bloco - 1]?.[0] === fluxo.exige))
    v.estrutura = 'sim'
  v[`lista:${dado}`] = r.saida.join(',')
  v[`estado:${dado}`] = String(r.estado)
  v[`resultado:${dado}`] = String(r.valor)
  v[`primeiro:${dado}`] ??= String(r.valor)
  v.executou = dado
  if (r.passos.some((p) => p.ramo !== undefined)) v.caminhos = 'sim'
  return ''
}

export const rotulosFluxo: Record<NoFluxo[0], string> = {
  somar: 'Somar',
  subtrair: 'Subtrair',
  multiplicar: 'Multiplicar por',
  dividir: 'Dividir por',
  resto: 'Resto por',
  definir: 'Trocar por',
  menor: 'Menor que',
  maior: 'Maior que',
  igual: 'Igual a',
  par: 'É par',
  guardar: 'Guardar na memória',
  recuperar: 'Ler memória',
  acumular: 'Acumular na memória',
  comparar: 'Igual à memória',
  estado: 'Estado igual a',
  mudarEstado: 'Ir ao estado',
  chamar: 'Chamar com variação',
  voltar: 'Retornar',
  somarRetorno: 'Somar e retornar',
  ler: 'Ler item',
  proximo: 'Avançar na lista',
  temItem: 'Há item',
  emitir: 'Enviar à saída',
}

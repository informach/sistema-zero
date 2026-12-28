import { z } from 'zod'
import { card, cardSolution } from '../comum'
import { defineExplorador, xnotYet, xok } from './base'

export const apps = [
  'Arquivos',
  'Navegador',
  'Texto',
  'Desenho',
  'Slides',
  'Planilha',
  'Calculadora',
  'Mensagens',
  'Ajustes',
  'Lixeira',
  'Laboratório',
  'Mercado',
  'Banco',
  'Jornal',
  'Investimentos',
] as const
const id = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/)
const text = z.string().trim().min(1).max(220)
const command = z.tuple([z.string().min(1).max(44), z.string().max(480)])
const app = z.enum(apps)
const mechanic = z.literal('simulador')
const file = z.object({
  id,
  name: text,
  folder: id,
  kind: z.enum(['pasta', 'texto', 'imagem', 'projeto', 'slides', 'tabela', 'som', 'link']),
  body: z.string().max(600),
})
export type VirtualFile = z.infer<typeof file>
const page = z.object({
  id,
  title: text,
  author: text,
  date: text,
  body: text,
  tags: text,
  source: id,
  ad: z.boolean().optional(),
})
const field = z.object({ id, label: text, choices: z.array(text).min(2).max(12) })
const schema = z.strictObject({
  mechanic,
  version: z.literal(1),
  id,
  band: z.enum([
    'faisca',
    'explorador',
    'construtor',
    'inventor',
    'arquiteto',
    'visionario',
    'realizador',
  ]),
  title: text,
  goal: text,
  help: text,
  apps: z.array(app).min(1).max(15),
  files: z.array(file).max(18),
  pages: z.array(page).max(16),
  fields: z.array(field).max(8),
  model: z.enum([
    'desktop',
    'pesquisa',
    'geometria',
    'temperatura',
    'votos',
    'tabela',
    'loja',
    'orcamento',
    'juros',
    'bolsa',
    'banco',
    'jornal',
  ]),
  data: z.array(z.number().int().min(-1000000).max(1000000)).max(60),
  labels: z.array(text).max(16),
  card: card.optional(),
})
export const simConfig = schema.readonly()
export type SimConfig = z.infer<typeof simConfig>
export type Command = z.infer<typeof command>
export const simPlay = z.strictObject({ mechanic, id, steps: z.array(command).max(240) }).readonly()
const rule = z.strictObject({
  key: z.string().min(1).max(44),
  accept: z.array(z.string().max(200)).min(1).max(24),
  hint: text,
})
export const simSolution = z
  .strictObject({
    mechanic,
    id,
    rules: z.array(rule).min(1).max(24),
    example: z.array(command).min(1).max(180),
    explanation: text,
    card: cardSolution.optional(),
  })
  .readonly()
export function norm(s: string) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
function matches(word: string, term: string) {
  if (word.includes(term)) return true
  if (term.length < 4 || Math.abs(word.length - term.length) > 1) return false
  let i = 0,
    j = 0,
    miss = 0
  while (i < word.length && j < term.length) {
    if (word[i] === term[j]) {
      i++
      j++
      continue
    }
    if (++miss > 1) return false
    if (word.length >= term.length) i++
    if (term.length >= word.length) j++
  }
  return miss + Math.abs(word.length - i - (term.length - j)) <= 1
}
export function buscar(c: SimConfig, q: string) {
  const termos = norm(q)
    .split(' ')
    .filter(
      (s) =>
        s.length > 1 &&
        !['de', 'do', 'da', 'na', 'no', 'em', 'que', 'os', 'as', 'para'].includes(s),
    )
  return c.pages
    .map((p) => {
      const words = norm(`${p.title} ${p.tags} ${p.author} ${p.body}`).split(' ')
      return {
        p,
        score: termos.reduce(
          (a, s) =>
            a + (words.some((w) => matches(w, s)) ? (norm(p.title).includes(s) ? 3 : 1) : 0),
          0,
        ),
      }
    })
    .filter((x) => x.score)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p)
}
export function iniciar(c: SimConfig) {
  return {
    files: c.files.map((f) => ({ ...f })),
    values: {} as Record<string, string>,
    seen: [] as string[],
    results: [] as string[],
    clip: [] as string[],
    cut: false,
    trash: {} as Record<string, string>,
    serial: 0,
  }
}
export type Machine = ReturnType<typeof iniciar>
const validName = (name: string) =>
  !!name.trim() &&
  !Array.from(name).some((ch) => ch.charCodeAt(0) < 32) &&
  name.length <= 48 &&
  !/[<>:"/\\|?*]/.test(name) &&
  !/^\.+$/.test(name)
export function executar(c: SimConfig, s: Machine, [key, value]: Command) {
  const v = s.values
  if (
    key === 'nome' &&
    c.apps.some((a) => ['Texto', 'Desenho', 'Slides'].includes(a) && value.startsWith(`${a}|`)) &&
    value.length <= 60
  ) {
    const index = value.indexOf('|')
    v[`nomeEditor:${value.slice(0, index)}`] = value.slice(index + 1)
    return ''
  }
  // Um toque na malha é uma ação só, inclusive ao retomar e desfazer.
  if (key === 'canteiro' && c.model === 'geometria' && /^(0|[1-9]\d?)$/.test(value)) {
    const i = Number(value)
    v.lado = String((i % 10) + 1)
    v.altura = String(Math.floor(i / 10) + 1)
    return ''
  }
  if (key === 'pago' && !value && c.model === 'banco') {
    delete v.pago
    return ''
  }
  if (key === 'favorito' && s.seen.includes(value)) {
    const k = `fav:${value}`
    v[k] = v[k] ? '' : 'sim'
    return ''
  }
  if (key === 'formato' && c.apps.includes('Texto') && ['normal', 'forte'].includes(value)) {
    v.formato = value
    return ''
  }
  if (key === 'rascunho:Desenho' && !/^[0-3]{64}$/.test(value)) return 'Use a grade do desenho.'
  if (
    key.startsWith('rascunho:') &&
    c.apps.some(
      (a) => key === `rascunho:${a}` && ['Texto', 'Desenho', 'Slides', 'Mensagens'].includes(a),
    )
  ) {
    v[key] = value
    return ''
  }
  const [action = '', target = ''] = key.split(':')
  const find = (k: string) => s.files.find((f) => f.id === k)
  const allowed = (a: (typeof apps)[number]) => c.apps.includes(a)
  const alive = (f: VirtualFile) => {
    let x: VirtualFile | undefined = f
    let depth = 0
    while (x) {
      if (++depth > 36 || x.folder === 'lixo' || (x.folder === 'nuvem' && v.net === 'off'))
        return false
      x = find(x.folder)
    }
    return true
  }
  const folder = (k: string) =>
    k === 'pc' ||
    (k === 'nuvem' && v.net !== 'off') ||
    s.files.some((f) => f.id === k && f.kind === 'pasta' && alive(f))
  const taken = (name: string, k: string, except = '') =>
    s.files.some(
      (f) => f.id !== except && f.folder === k && f.name.toLowerCase() === name.toLowerCase(),
    )
  const f = find(target)
  if (
    key === 'excluir' &&
    value.includes(',') &&
    allowed('Arquivos') &&
    new Set(value.split(',')).size === value.split(',').length
  ) {
    const items = value.split(',').map(find)
    if (!items.every((x) => x && alive(x))) return 'Selecione os arquivos de novo.'
    for (const a of items)
      if (a) {
        s.trash[a.id] = a.folder
        a.folder = 'lixo'
      }
    return ''
  }
  if (key === 'traco' && allowed('Desenho')) {
    if (!/^[0-9a-f]{2}[0-3]$/.test(value)) return 'Use a grade do desenho.'
    const pos = Number.parseInt(value.slice(0, 2), 16)
    if (pos >= 64) return 'Use a grade do desenho.'
    const pic = v['rascunho:Desenho'] ?? '0'.repeat(64)
    v['rascunho:Desenho'] = pic.slice(0, pos) + value[2] + pic.slice(pos + 1)
    return ''
  }
  if (action === 'renomear' && f && taken(value.trim(), f.folder, target))
    return 'Esse nome já está em uso. Escolha outro.'
  if ((action === 'renomear' || action === 'nova') && !validName(value))
    return 'Use um nome com letras ou números, sem barras.'
  if (key === 'enviar') {
    if (v.net === 'off') return 'Ligue a internet em Ajustes para enviar.'
    if (!value.trim()) return 'Escreva um recado antes de enviar.'
    if (!v.anexo || !find(v.anexo) || !alive(find(v.anexo)!))
      return 'Escolha o arquivo em Anexar arquivo.'
  }
  if (action === 'salvar' && !folder(target))
    return 'Escolha uma pasta disponível. Sem internet, use Este PC.'
  if (key === 'pix' && (!Number(value) || Number(value) > (c.data[0] ?? 0)))
    return 'Digite um valor maior que zero e que caiba no saldo.'
  if (key.includes(':') && !key.startsWith('campo:') && key.split(':').length !== 2)
    return 'Confira a ação.'
  if (
    key.startsWith('acesso:') &&
    allowed('Arquivos') &&
    f &&
    alive(f) &&
    f.folder === 'nuvem' &&
    ['Só eu', 'Leitura', 'Edição'].includes(value)
  ) {
    v[key] = value
    v.acesso = value
  } else if (
    key === 'endereco' &&
    allowed('Navegador') &&
    v.net !== 'off' &&
    c.pages.some((p) => p.id === value)
  ) {
    if (!s.seen.includes(value)) s.seen.push(value)
    v.pagina = value
  } else if (key === 'busca' && allowed('Navegador') && v.net !== 'off' && value.length <= 80) {
    s.results = buscar(c, value).map((p) => p.id)
    v.busca = value
  } else if (key === 'pagina' && s.results.includes(value) && v.net !== 'off') {
    if (!s.seen.includes(value)) s.seen.push(value)
    v.pagina = value
  } else if (key === 'citar' && s.seen.includes(value)) {
    const list = (v.citar || '').split(',').filter(Boolean)
    v.citar = (list.includes(value) ? list.filter((a) => a !== value) : [...list, value].slice(-2))
      .sort()
      .join(',')
  } else if (key === 'net' && allowed('Ajustes') && ['on', 'off'].includes(value)) v.net = value
  else if (key === 'saida' && allowed('Ajustes') && ['Caixas', 'Fones'].includes(value))
    v.saida = value
  else if (action === 'campo' && c.fields.some((t) => t.id === target && t.choices.includes(value)))
    v[key] = value
  else if (key === 'abrir' && find(value)) {
    const a = find(value)!
    if (
      !alive(a) ||
      a.kind === 'pasta' ||
      ((a.kind === 'link' || a.folder === 'nuvem') && v.net === 'off')
    )
      return 'Este arquivo precisa de conexão.'
    v.aberto = a.id
    const editor =
      a.kind === 'texto'
        ? 'Texto'
        : a.kind === 'projeto'
          ? 'Desenho'
          : a.kind === 'slides'
            ? 'Slides'
            : null
    if (editor) v[`nomeEditor:${editor}`] = a.name
    if (a.kind === 'texto') {
      v['rascunho:Texto'] = a.body
      v.formato = v[`formato:${a.name}`] ?? 'normal'
    }
    if (a.kind === 'slides') v['rascunho:Slides'] = a.body
    if (a.kind === 'projeto') v['rascunho:Desenho'] = a.body
    if (v.net === 'off') {
      v.offline = a.body
      v.arquivoOffline = a.id
    }
    if (a.kind === 'projeto') v.editavel = a.name
  } else if ((key === 'copiar' || key === 'recortar') && allowed('Arquivos')) {
    const ids = value.split(',')
    if (
      !ids.every((i) => {
        const x = find(i)
        return x && alive(x) && x.kind !== 'pasta'
      })
    )
      return 'Selecione os arquivos.'
    s.clip = ids
    s.cut = key === 'recortar'
  } else if (key === 'colar' && folder(value) && s.clip.length) {
    if (!s.cut && s.files.length + s.clip.length > 36) return 'A pasta está cheia.'
    for (const i of s.clip) {
      const item = find(i)
      if (!item || !alive(item)) return 'Copie um arquivo primeiro.'
      if (s.cut && item.folder === value) continue
      let name = item.name
      for (let j = 2; taken(name, value); j++) name = `${item.name.slice(0, 40)} (${j})`
      if (s.cut) {
        item.folder = value
        item.name = name
      } else s.files.push({ ...item, id: `novo-${++s.serial}`, name, folder: value })
      v[s.cut ? 'moveu' : 'copiou'] = i
    }
    if (s.cut) s.clip = []
  } else if (
    action === 'nova' &&
    allowed('Arquivos') &&
    folder(target) &&
    validName(value) &&
    s.files.length < 36
  ) {
    if (taken(value.trim(), target)) return 'Já existe uma pasta com esse nome.'
    s.files.push({
      id: `novo-${++s.serial}`,
      kind: 'pasta',
      name: value.trim(),
      folder: target,
      body: '',
    })
  } else if (
    action === 'renomear' &&
    f &&
    alive(f) &&
    validName(value) &&
    !taken(value.trim(), f.folder, target)
  ) {
    f.name = value.trim()
    if (v.aberto === f.id) delete v.aberto
  } else if (key === 'excluir' && find(value) && alive(find(value)!)) {
    const a = find(value)!
    s.trash[a.id] = a.folder
    a.folder = 'lixo'
  } else if (key === 'restaurar' && find(value)?.folder === 'lixo') {
    const a = find(value)!,
      k = s.trash[a.id]!
    a.folder = folder(k) ? k : 'pc'
    if (taken(a.name, a.folder, a.id)) a.name += ' (recuperado)'
    v.restaurou = a.id
  } else if (action === 'salvar' && folder(target) && s.files.length < 36) {
    const [kind, name, ...parts] = value.split('|')
    if (
      !name ||
      !validName(name) ||
      !['texto', 'projeto', 'imagem', 'slides', 'tabela'].includes(kind!)
    )
      return 'Escolha outro nome.'
    const body = parts.join('|')
    if (
      !allowed(
        kind === 'texto'
          ? 'Texto'
          : kind === 'slides'
            ? 'Slides'
            : kind === 'tabela'
              ? 'Planilha'
              : 'Desenho',
      )
    )
      return 'Abra o aplicativo certo.'
    if (!body.trim()) return 'Crie o conteúdo antes de salvar.'
    if (
      (kind === 'projeto' || kind === 'imagem') &&
      (!/^[0-3]{64}$/.test(body) || !/[123]/.test(body))
    )
      return 'Pinte alguns quadradinhos antes de salvar.'
    if (
      kind === 'slides' &&
      (body.split('~').length !== 2 || body.split('~').some((t) => !t.trim()))
    )
      return 'Preencha os dois slides antes de salvar.'
    const old = s.files.find(
      (x) => x.folder === target && x.name.toLowerCase() === name.toLowerCase(),
    )
    if (old && old.kind !== kind) return 'Use outro nome para manter a versão editável.'
    if (kind === 'texto') v[`formato:${name}`] = v.formato ?? 'normal'
    if (old) old.body = body
    else
      s.files.push({
        id: `novo-${++s.serial}`,
        folder: target,
        kind: kind as VirtualFile['kind'],
        name,
        body,
      })
    v[`salvo-${kind}`] = name
    if (v.net === 'off' && target === 'pc' && kind === 'texto') v.escreveuOffline = body
    if (kind === 'texto' && body.trim().length >= 8) v.escreveu = 'sim'
  } else if (key === 'baixar' && s.seen.includes(value) && s.files.length < 36) {
    const p = c.pages.find((x) => x.id === value)!
    if (!taken(p.title, 'pc'))
      s.files.push({
        id: `novo-${++s.serial}`,
        kind: 'texto',
        folder: 'pc',
        name: p.title,
        body: p.body,
      })
  } else if (
    key === 'acesso' &&
    ['Só eu', 'Leitura', 'Edição'].includes(value) &&
    allowed('Arquivos')
  )
    v.acesso = value
  else if (key === 'anexo' && find(value) && alive(find(value)!)) v.anexo = value
  else if (
    key === 'enviar' &&
    allowed('Mensagens') &&
    value.trim() &&
    v.anexo &&
    find(v.anexo) &&
    alive(find(v.anexo)!)
  ) {
    v.enviado = value
    v.enviadoId = v.anexo
    v.remessa = find(v.anexo)!.body
  } else if (
    key === 'pix' &&
    allowed('Banco') &&
    value === String(Number(v.pago)) &&
    Number(value) > 0 &&
    Number(value) <= (c.data[0] ?? 0) &&
    !v.pix
  )
    v.pix = value
  else if (
    key === 'apresentar' &&
    s.files.some(
      (x) =>
        x.kind === 'slides' &&
        x.body === value &&
        x.body.split('~').filter((t) => t.trim()).length >= 2 &&
        alive(x),
    )
  ) {
    v.apresentar = 'sim'
    v.apresentado = value
  } else if (
    allowed('Planilha') &&
    Number(target) < c.labels.length &&
    /^cel:[0-9]{1,2}$/.test(key) &&
    /^-?[0-9]{0,6}([,.][0-9]{0,2})?$/.test(value)
  )
    v[key] = value.replace(',', '.')
  else if (
    key === 'voto' &&
    c.model === 'votos' &&
    String(c.data[Number(v.total || 0)]) === value &&
    Number(v.total || 0) < c.data.length
  ) {
    v.total = String(Number(v.total || 0) + 1)
  } else if (key === 'voto') return 'Procure a coluna com o nome da resposta.'
  else if (
    ((key === 'pago' && c.model === 'banco') ||
      (key === 'quantidade' && c.model === 'loja' && Number(value) >= 1 && Number(value) <= 5) ||
      (key === 'produto' && c.model === 'loja' && Number(value) <= 1) ||
      (key === 'mes' && c.model === 'bolsa' && Number(value) >= 1 && Number(value) <= 3) ||
      (key === 'linha' &&
        ['temperatura', 'jornal'].includes(c.model) &&
        Number(value) < c.labels.length) ||
      (key === 'periodos' && ['juros', 'orcamento'].includes(c.model) && Number(value) <= 8) ||
      (key === 'grafico' && allowed('Planilha') && Number(value) >= 1 && Number(value) <= 3) ||
      (['lado', 'altura'].includes(key) &&
        c.model === 'geometria' &&
        Number(value) >= 1 &&
        Number(value) <= 10)) &&
    /^\d{1,6}$/.test(value)
  ) {
    v[key] = value
    if (key === 'produto' && Number(v.quantidade ?? 1) === 1) v[`comparou:${value}`] = 'sim'
    if (key === 'produto' || key === 'quantidade') v.caixas = v.quantidade ?? '1'
    if (key === 'mes' || key === 'linha') v[`${key}:${value}`] = 'sim'
  } else return 'Essa ação não está disponível. Confira o nome e o destino.'
  return ''
}
export function reproduzir(c: SimConfig, steps: readonly Command[]) {
  const s = iniciar(c)
  for (const cmd of steps) if (executar(c, s, cmd)) return null
  return s
}
function corrigir(c: SimConfig, s: Machine, rules: readonly z.infer<typeof rule>[]) {
  const v = { ...s.values }
  if (c.model === 'temperatura' && c.labels.some((_, i) => !v[`linha:${i}`]))
    return { hint: 'Abra os três dias e compare a diferença entre a mínima e a máxima.' }
  if (
    v.arquivoOffline &&
    !s.files.some((f) => f.id === v.arquivoOffline && f.folder === 'pc' && f.body === v.offline)
  )
    delete v.offline
  if (
    v.apresentar &&
    !s.files.some((f) => f.kind === 'slides' && f.folder !== 'lixo' && f.body === v.apresentado)
  )
    delete v.apresentar
  if (
    v.escreveu &&
    !s.files.some(
      (f) =>
        f.kind === 'texto' &&
        f.folder !== 'lixo' &&
        f.name === v['salvo-texto'] &&
        f.body.trim().length >= 8,
    )
  )
    delete v.escreveu
  const nomes = s.files.filter((f) => f.kind === 'pasta' && f.folder === 'pc')
  for (const f of s.files) {
    if (f.folder === 'lixo') continue
    const pasta = nomes.find((p) => p.id === f.folder)
    if (f.folder !== 'pc' && f.folder !== 'nuvem' && !pasta) continue
    v[`local:${f.id}`] = pasta?.name ?? f.folder
    if (pasta || !v[`destino:${f.body}`]) v[`destino:${f.body}`] = pasta?.name ?? f.folder
    v[`nome:${f.id}`] = f.name
    if (f.body.trim()) v[`criou:${f.kind}`] = 'sim'
    if (f.kind === 'texto') v[`texto:${norm(f.name)}`] = f.body
    if (f.kind === 'projeto' && /^[0-3]{64}$/.test(f.body) && /[123]/.test(f.body)) v.pintou = 'sim'
    if (
      f.kind === 'imagem' &&
      /[123]/.test(f.body) &&
      s.files.some((d) => d.kind === 'projeto' && d.body === f.body && d.folder === 'pc')
    )
      v.exportou = 'sim'
  }
  const citadas = c.pages.filter((p) => v.citar?.split(',').includes(p.id))
  if (citadas.length === 2 && new Set(citadas.map((p) => p.source)).size === 2)
    v.independentes = 'sim'
  return rules.find(
    (r) =>
      !r.accept.some(
        (a) =>
          v[r.key] !== undefined &&
          (r.key.startsWith('cel:')
            ? v[r.key]!.trim() !== '' && Number(a) === Number(v[r.key])
            : r.key.startsWith('campo:') || r.key === 'citar'
              ? a === v[r.key]
              : norm(a) === norm(v[r.key]!)),
      ),
  )
}
export const simLogica = defineExplorador(
  { config: simConfig, play: simPlay, solution: simSolution },
  {
    label: 'Laboratório virtual',
    guide: {
      skill: 'Testar uma estratégia e conferir o resultado.',
      home: 'Use os controles da missão e compare as tentativas.',
    },
    configIssue(c) {
      if (new Set(c.apps).size !== c.apps.length || c.data.some((x) => !Number.isFinite(x)))
        return [['apps'], 'Revise os aplicativos.']
      if (c.model === 'temperatura' && (!c.labels.length || c.data.length !== c.labels.length * 2))
        return [['data'], 'Informe mínima e máxima por dia.']
      if (c.model === 'tabela' && (!c.labels.length || c.labels.length !== c.data.length))
        return [['data'], 'Informe um valor por linha.']
      if (c.model === 'votos' && (!c.data.length || c.data.some((x) => !c.labels[x])))
        return [['data'], 'Revise as respostas.']
      if (c.fields.some((f) => new Set(f.choices).size !== f.choices.length))
        return [['fields'], 'Diferencie as alternativas.']
      if (c.model === 'jornal' && c.labels.length < 2)
        return [['labels'], 'Inclua pelo menos duas edições.']
      const modelApp: Partial<Record<SimConfig['model'], SimConfig['apps'][number]>> = {
        tabela: 'Planilha',
        jornal: 'Jornal',
        votos: 'Laboratório',
        temperatura: 'Laboratório',
        geometria: 'Laboratório',
        banco: 'Banco',
        orcamento: 'Banco',
        juros: 'Investimentos',
        bolsa: 'Investimentos',
        loja: 'Mercado',
      }
      const minimum: Partial<Record<SimConfig['model'], number>> = {
        loja: 3,
        bolsa: 3,
        orcamento: 2,
        juros: 2,
        banco: 1,
      }
      if (c.data.length < (minimum[c.model] ?? 0))
        return [['data'], 'Faltam valores para executar esta simulação.']
      const required = modelApp[c.model]
      if (required && !c.apps.includes(required))
        return [['apps'], `Inclua o aplicativo ${required}.`]
      const ids = [...c.files, ...c.pages, ...c.fields].map((x) => x.id)
      if (
        c.card ||
        new Set(ids).size !== ids.length ||
        ids.some((i) => ['pc', 'lixo', 'nuvem'].includes(i) || i.startsWith('novo-')) ||
        c.files.some(
          (f) =>
            !['pc', 'nuvem'].includes(f.folder) &&
            !c.files.some(
              (d) => d.id === f.folder && d.kind === 'pasta' && ['pc', 'nuvem'].includes(d.folder),
            ),
        )
      )
        return [['id'], 'Revise as identidades e as pastas.']
      if (c.model === 'pesquisa' && (!c.apps.includes('Navegador') || c.pages.length < 2))
        return [['pages'], 'Faltam fontes para a pesquisa.']
      return null
    },
    solutionIssue(c, s) {
      const final = reproduzir(c, s.example)
      return s.card || c.id !== s.id || !final || corrigir(c, final, s.rules)
        ? 'O exemplo não resolve esta missão.'
        : null
    },
    initialPlay: (c) => ({ mechanic: 'simulador', id: c.id, steps: [] }),
    playIssue: (c, p) =>
      p.id !== c.id || JSON.stringify(p).length > 7400 || !reproduzir(c, p.steps)
        ? 'A tentativa não pertence a este cenário.'
        : null,
    hasCheckButton: () => true,
    answered: (_, p) => p.steps.length > 0,
    evaluate(c, s, p) {
      const state = reproduzir(c, p.steps)
      const erro = state && corrigir(c, state, s.rules)
      if (!state || erro)
        return xnotYet(erro?.hint ?? 'Revise a tentativa.', 'Revise a missão.', ['ajustar'])
      return xok(s.explanation, c.title)
    },
  },
)

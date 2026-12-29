import { matches, norm, numero } from './busca'
import type { PassoDaMissao, RegraDaMissao, SimConfig } from './contrato'
import {
  coresDaMissao,
  formatoDoCanteiro,
  type Machine,
  type MachineFile,
  marcados,
  quantosSlides,
  raizDe,
} from './maquina'
import { conferirOficina, diaDaOficina, inicioDaOficina } from './oficina'
import { contagemDosVotos, painelDe } from './painel'

const RABISCO = /^[0-9]+$/
const temTinta = (f: MachineFile) => RABISCO.test(f.body) && /[1-9]/.test(f.body)

/**
 * O que dá para dizer do computador agora, em pares de chave e valor. É a mesma lista para a tela
 * (os passos da missão), para as regras da resposta e para quem escreve a missão:
 *
 * - `em:<arquivo>:<lugar>`: há uma cópia dele nesse lugar (`pc`, `nuvem`, o id da pasta ou o nome da
 *   pasta que a criança criou, sem acento: `em:fotos:expedicao`).
 * - `tem:<nome>:<lugar>`: há um arquivo ou uma pasta com esse nome ali (`tem:notas:nuvem`). É como se
 *   fala do que a criança criou.
 * - `nome:<arquivo>`, `versao:<arquivo>`, `acesso:<arquivo>`: como ele está.
 * - `pegou:`, `copiou:`, `moveu:`, `voltou:`, `abriu:<arquivo>`: já aconteceu.
 * - `semRede:<arquivo>`: abriu com a internet desligada e continua em Este PC.
 * - `viu:<página>`, `fontes` (quantas citadas), `independentes`.
 * - `campo:<pergunta>`: a resposta. `respondeu`: todas.
 * - Laboratórios: `area`, `volta`, `testou:6x4`, `testes`, `plantou`, `marcou`, `guardou`,
 *   `separou`, `total`, `somou:<loja>`, `pix`, `recebeu`, `periodos`, `mes:<n>`, `linha:<n>`.
 * - Editores: `escreveu:<linha>`, `frase`, `slide:<n>`, `igual` (o desenho copiado), `pintou`,
 *   `coloriu` (duas cores ou mais), `exportou`, `criou:<tipo>`, `texto:<nome>`, `tabela` (as fichas passadas), `apresentar`.
 */
export function fatos(c: SimConfig, s: Machine): Record<string, string> {
  const v: Record<string, string> = { ...s.values }
  if (
    v.arquivoOffline &&
    !s.files.some((f) => f.id === v.arquivoOffline && raizDe(s, f) === 'pc' && f.body === v.offline)
  )
    delete v.offline
  if (
    v.apresentar &&
    v.apresentado !== 'historia' &&
    !(c.slides?.choices && v.apresentado === v['rascunho:Slides']) &&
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
  for (const chave of Object.keys(v))
    if (chave.startsWith('semRede:')) {
      const aberto = s.files.find((f) => f.id === v[chave])
      if (!aberto || raizDe(s, aberto) !== 'pc') delete v[chave]
      else v[chave] = 'sim'
    }

  /* ── os arquivos ── */
  const pastas = s.files.filter((f) => f.kind === 'pasta' && f.folder === 'pc')
  for (const f of s.files) {
    if (f.folder === 'lixo') {
      v[`em:${f.origin}:lixo`] = 'sim'
      continue
    }
    const pasta = s.files.find((p) => p.id === f.folder && p.kind === 'pasta')
    if (pasta?.folder === 'lixo') continue
    const lugar = !pasta
      ? f.folder
      : pasta.origin === pasta.id && pasta.id.startsWith('novo-')
        ? norm(pasta.name).replaceAll(' ', '-')
        : pasta.id
    v[`em:${f.origin}:${lugar}`] = 'sim'
    v[`tem:${norm(f.name).replaceAll(' ', '-')}:${lugar}`] = 'sim'
    v[`nome:${f.id}`] = f.name
    if (
      f.origin !== f.id &&
      lugar === 'pc' &&
      v[`reaberta:${f.id}`] === f.name &&
      s.files.some(
        (o) => o.id === f.origin && o.body === f.body && o.folder === 'nuvem' && o.name !== f.name,
      )
    )
      v[`revisao:${f.origin}`] = f.name
    if (f.versions) v[`versao:${f.origin}`] ??= f.versions[0]?.id ?? ''
    // As chaves das missões que comparam pelo conteúdo do arquivo.
    const conhecida = pastas.find((p) => p.id === f.folder)
    if (f.folder !== 'pc' && f.folder !== 'nuvem' && !conhecida) continue
    v[`local:${f.id}`] = conhecida?.name ?? f.folder
    if (conhecida || !v[`destino:${f.body}`]) v[`destino:${f.body}`] = conhecida?.name ?? f.folder
    if (f.body.trim()) v[`criou:${f.kind}`] = 'sim'
    if (f.kind === 'texto') v[`texto:${norm(f.name)}`] = f.body
    if (f.kind === 'projeto' && temTinta(f)) v.pintou = 'sim'
    // Exportar é da criança: a imagem que já veio na missão não conta, mesmo igual ao projeto.
    if (
      v['salvo-imagem'] &&
      f.kind === 'imagem' &&
      temTinta(f) &&
      s.files.some((d) => d.kind === 'projeto' && d.body === f.body && d.folder === 'pc')
    )
      v.exportou = 'sim'
  }

  /* ── as páginas ── */
  for (const k of s.seen) v[`viu:${k}`] = 'sim'
  const citadas = c.pages.filter((p) => marcados(v, 'citar').includes(p.id))
  if (citadas.length) v.fontes = String(citadas.length)
  if (citadas.length === 2 && new Set(citadas.map((p) => p.source)).size === 2)
    v.independentes = 'sim'

  /* ── os editores ── */
  const linhas = (v['rascunho:Texto'] ?? '').split('\n')
  c.write?.lines?.forEach((comeco, i) => {
    const escrita = (linhas[i] ?? '').slice(comeco.length).trim()
    if (escrita.split(/\s+/).length >= 2 && escrita.length >= 6) v[`escreveu:${i}`] = 'sim'
  })
  if (c.write?.blocks && v.blocos)
    v.frase = marcados(v, 'blocos')
      .map((i) => c.write?.blocks?.[Number(i)] ?? '')
      .join(' ')
  const telas = (v['rascunho:Slides'] ?? '').split('~')
  for (let i = 0; i < quantosSlides(c); i++)
    if ((telas[i] || c.slides?.ready?.[i] || '').trim()) v[`slide:${i}`] = 'sim'
  const pintura = v['rascunho:Desenho'] ?? ''
  if (/[1-9]/.test(pintura)) {
    v.rabiscou = 'sim'
    v.cores = String(coresDaMissao(c).filter((_, i) => pintura.includes(String(i + 1))).length)
    if (Number(v.cores) > 1) v.coloriu = 'sim'
    if (c.draw?.model && pintura === c.draw.model) v.igual = 'sim'
  }

  /* ── o laboratório ── */
  const p = painelDe(c)
  const agora = Number(v.periodos ?? 0)
  if (p?.tipo === 'canteiro' && p.modo === 'medir') {
    const [a, b] = [Number(v.lado ?? 1), Number(v.altura ?? 1)]
    v.area = String(a * b)
    v.volta = String(2 * (a + b))
    v.formato = formatoDoCanteiro(v)
    if (v.testes) v.testes = String(marcados(v, 'testes').length)
  }
  if (p?.tipo === 'canteiro' && p.modo === 'plantar')
    v.plantou = String(marcados(v, 'flores').length)
  if (p?.tipo === 'clima' && v.marcas) v.marcou = v.marcas
  if (p?.tipo === 'cofre') v.guardou = String(marcados(v, 'moedas').length)
  if (p?.tipo === 'notas')
    v.separou = String(marcados(v, 'notas').reduce((t, i) => t + (p.notas[Number(i)] ?? 0), 0))
  if (p?.tipo === 'votos') {
    const registrados = Number(v.total || 0)
    if (registrados >= p.fila.length) v.contou = 'sim'
    contagemDosVotos(p, registrados).forEach((n, i) => {
      v[`votos:${i}`] = String(n)
    })
  }
  if (p?.tipo === 'semanas') v.juntou = String(p.inicio + p.porSemana * agora)
  if (p?.tipo === 'tabela' && p.preencher) {
    const coluna = p.coluna - 1
    if (
      p.linhas.every((l, i) => {
        const posto = v[`cel:${i}`]
        return posto?.trim() && Number(posto) === l.valores[coluna]
      })
    )
      v.tabela = 'sim'
  }
  if (c.fields.length && c.fields.every((f) => v[`campo:${f.id}`])) v.respondeu = 'sim'
  return v
}

/** Compara o que a criança fez com o que vale. Números valem pelo valor: "-3" não é "3". */
export function confere(chave: string, vale: string, tem: string | undefined) {
  // "nao": o que o pedido proíbe não aconteceu ("em:senhas:nuvem" só existe quando foi para lá).
  if (tem === undefined) return vale === 'nao'
  if (chave.startsWith('cel:')) return tem.trim() !== '' && Number(vale) === Number(tem)
  // O desenho é uma fila de algarismos: como número, dois desenhos parecidos virariam o mesmo.
  if (/^(campo|rascunho):/.test(chave) || chave === 'citar') return vale === tem
  // "~passarinho|ave": o nome que a criança escreveu tem uma dessas palavras ("Meu pasarinho").
  if (chave.startsWith('nome:') && vale.startsWith('~')) {
    const palavras = norm(tem).split(' ')
    return vale
      .slice(1)
      .split('|')
      .some((pedida) => palavras.some((p) => p.length > 2 && matches(p, norm(pedida))))
  }
  const [a, b] = [numero(vale), numero(tem)]
  if (a !== null && b !== null) return a === b
  return norm(vale) === norm(tem) && (norm(vale) !== '' || vale === tem)
}

/** A primeira coisa que ainda falta, ou nada quando a missão está certa. */
export function oQueFalta(
  c: SimConfig,
  s: Machine,
  rules: readonly RegraDaMissao[],
): { hint: string; key?: string; tem?: string } | undefined {
  const v = fatos(c, s)
  if (!c.steps && c.model === 'temperatura' && c.labels.some((_, i) => !v[`linha:${i}`]))
    return { hint: 'Abra todos os dias e compare a diferença entre a mínima e a máxima.' }
  if (c.flow?.entradas.some((_, i) => v[`resultado:${i}`] === undefined))
    return { hint: 'Teste o programa com cada entrada e observe os resultados.' }
  const falta = rules.find((r) => !r.accept.some((vale) => confere(r.key, vale, v[r.key])))
  // A rodada é obrigatória mesmo em uma missão com outras ações e perguntas, e quem diz o que rever
  // são as escolhas da pessoa.
  if (
    typeof c.workshop === 'object' &&
    v.oficina !== 'sim' &&
    (!falta || falta.key === 'oficina')
  ) {
    const dia = diaDaOficina(c.workshop)
    const { fala } = conferirOficina(c.band, dia, v.plano ?? inicioDaOficina(c.band, dia))
    return { key: 'oficina', hint: fala.filter(Boolean).join(' ') }
  }
  if (!falta && c.typing && v.digitou !== 'sim')
    return { key: 'digitou', hint: 'Digite o texto até a última letra.' }
  if (!falta) return undefined
  const tem = v[falta.key]
  const engano = falta.when?.find((w) => confere(falta.key, w.is, tem))
  return { hint: engano?.say ?? falta.hint, key: falta.key, ...(tem === undefined ? {} : { tem }) }
}

const passoFeito = (passo: PassoDaMissao, v: Record<string, string>) =>
  passo.done.every(({ key, is }) =>
    is === undefined ? v[key] !== undefined && v[key] !== '' : confere(key, is, v[key]),
  )

/**
 * O passo em que a criança está. `atual` é o primeiro que falta; com todos feitos, é a quantidade
 * deles, e o Zappy manda conferir.
 */
export function passosDaMissao(c: SimConfig, s: Machine) {
  const passos = c.steps ?? []
  const v = fatos(c, s)
  const feitos = passos.map((p) => passoFeito(p, v))
  const falta = feitos.indexOf(false)
  const atual = falta < 0 ? passos.length : falta
  return { passos, feitos, atual, passo: passos[atual] ?? null }
}

import { existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { z } from 'zod'
import { EDISVG_APP } from '../lib/edisvg'
import { composicao, type Shot, tipos } from './camera'
import { type Entry, clipId as id } from './catalogo'
import { ehRosto, rostos } from './expressoes'
import { CURSOS_DA_CENA_VIVA, gestosDoRoteiro, isSpark, margemDeEdicao } from './faisca'
import { art, kit, read, sha, work } from './kit'
import { lengths, type Sound } from './som'

// A conferência editorial das receitas roda também no checkout isolado do Sistema Zero.
// Sem o motor externo, só os gestos do roteiro local e as poses explícitas são conhecidos.
// Para a montagem, o motor completo e o alinhador de fala continuam obrigatórios.
const acting = join(EDISVG_APP, '../../packages/edi-motion/src/acting.ts')
const motor = existsSync(acting) ? await import(pathToFileURL(acting).href) : null
const voz = motor ? await import('./voz') : null
const gestures = motor ? motor.gestures : gestosDoRoteiro
const time = z.union([
  z.number().nonnegative(),
  z.string().min(1),
  z.strictObject({
    fala: z.string().min(1),
    vez: z.int().positive().optional(),
    fim: z.boolean().optional(),
    offset: z.number().default(0),
  }),
])
const span = { de: time.optional(), ate: time.optional() }
const location = { x: z.number(), y: z.number(), escala: z.number().positive().max(8).default(1) }
const motion = z.strictObject({
  em: time,
  x: z.number(),
  y: z.number(),
  duracao: z.number().positive().default(0.55),
  arco: z.number().default(0),
  // Proporção do desenho original ao fim do trecho. O destino continua sendo o canto superior esquerdo.
  proporcao: z.number().positive().max(1).optional(),
  graus: z.number().min(-360).max(360).optional(),
  encaixarCom: z.strictObject({ ator: id, x: z.number(), y: z.number() }).optional(),
})
// Cada palavra inicia um trecho. Se a contagem for mais rápida que a prevista,
// encurte os intervalos e os deslocamentos temporais juntos, sem mudar o trajeto.
export function ajustarAoRitmoDaFala(
  movimentos: z.output<typeof motion>[],
  tempo: (t: z.output<typeof time>) => number,
  fim: number,
) {
  const trechos: {
    inicio: number
    passos: (z.output<typeof motion> & { em: Exclude<z.output<typeof time>, string | number> })[]
  }[] = []
  for (const m of movimentos) {
    const em = m.em
    if (typeof em !== 'object' || em.offset < 0)
      throw Error('O movimento precisa de uma fala com deslocamento não negativo.')
    const anterior = trechos.at(-1)?.passos[0]?.em
    if (
      !anterior ||
      anterior.fala !== em.fala ||
      anterior.vez !== em.vez ||
      anterior.fim !== em.fim
    )
      trechos.push({ inicio: tempo({ ...em, offset: 0 }), passos: [] })
    trechos.at(-1)!.passos.push({ ...m, em })
  }
  return trechos.flatMap(({ inicio, passos }, i) => {
    const janela = (trechos[i + 1]?.inicio ?? fim) - inicio
    if (janela <= 0) throw Error('Confira a ordem das falas do movimento.')
    const ultimo = passos.at(-1)!
    const duracao = ultimo.em.offset + ultimo.duracao
    if (duracao <= janela) return passos
    // Pequena folga para que o arredondamento de ponto flutuante não cruze a próxima fala.
    const escala = (janela * 0.9999) / duracao
    return passos.map((m) => ({
      ...m,
      em: { ...m.em, offset: m.em.offset * escala },
      duracao: m.duracao * escala,
    }))
  })
}
const artItem = z.strictObject({
  id,
  arte: id,
  ...span,
  ...location,
  mover: z.array(motion).default([]),
  ajustarAoRitmoDaFala: z.literal(true).optional(),
  pulsar: z.array(time).default([]),
  frente: z.boolean().default(false),
  fundoIntegral: z.literal(true).optional(),
  // A mão que toca na tela entra e sai pela borda do quadro. Só vale para ela.
  bordaLivre: z.literal(true).optional(),
  giro: z
    .array(z.strictObject({ de: time, ate: time, voltasPorSegundo: z.number().positive().max(3) }))
    .min(1)
    .optional(),
  entradaX: z.number().optional(),
  entrada: z.enum(['fixa', 'crescer']).optional(),
  tracarS: z.number().positive().optional(),
  // Troca de quadro no mesmo lugar: aparece e some de uma vez.
  seca: z.literal(true).optional(),
  textoPx: z.number().positive().optional(),
  silenciosa: z.boolean().optional(),
  // Acontece durante a pausa em que a criança faz junto (`junto` no evento do storyboard).
  junto: z.literal(true).optional(),
  // A arte em primeiro plano inclui os dedos que envolvem o objeto.
  pegada: z.strictObject({ ator: id, x: z.number(), y: z.number() }).optional(),
  oscilar: z
    .strictObject({
      em: time,
      ciclos: z.int().positive().max(24),
      periodo: z.number().min(0.14).max(2),
      graus: z.number().min(-120).max(120),
    })
    .optional(),
})
/** Quem espera a resposta pode fazer cara de curiosidade e o gesto de “e agora?”, com as duas mãos. Nada que aponte um lado. */
const expectativa = ['olhar', 'piscar', 'pensar', 'escuta', 'e-agora', ...Object.keys(rostos)]
export const recipe = z.strictObject({
  versao: z.literal(1),
  // Piscar e balançar a cabeça continuam na pausa: quem espera não vira estátua.
  esperaViva: z.literal(true).optional(),
  cenario: id,
  retomada: z.strictObject({ arte: id, em: time, duracao: z.number().min(0.2).max(2) }).optional(),
  iris: time.optional(),
  som: z
    .strictObject({
      palma: z.number().min(0).max(1).default(1),
      abelha: z.number().min(0).max(1).default(1),
      ambiente: z.enum(['jardim', 'noite', 'nenhum']).default('nenhum'),
      volume: z.number().min(0).max(1).default(0.8),
      efeitos: z
        .array(
          z.strictObject({
            em: time,
            efeito: z.enum([
              'passarinho',
              'madeira',
              'toque-mesa',
              'motivo-tres-notas',
              'passo',
              'jardim',
              'abelha',
              'tecido',
              'gole',
              'vidro',
              'trilha',
              'sinal',
              'pedra',
              'chuva',
              'clique',
              'caixinha',
              'vento',
              'palma-do-jogo',
              'sino-do-jogo',
              'sino-sol-do-jogo',
              'bichinho-do-jogo',
            ]),
            volume: z.number().min(0).max(1),
            junto: z.literal(true).optional(),
          }),
        )
        .optional(),
    })
    .prefault({}),
  // Compatibilidade com as receitas que já vinham sem assinatura visual.
  marca: z.literal(false).default(false),
  paleta: id.default('blue'),
  abertura: z
    .strictObject({ ator: id, ate: time, x: z.number(), zoom: z.number().min(1).max(3) })
    .optional(),
  atores: z
    .array(
      z.strictObject({
        id,
        ...location,
        ...span,
        susto: time.optional(),
        retornos: z.array(z.strictObject({ de: time, ate: time, ...location })).default([]),
      }),
    )
    .min(1),
  tratamentoVoz: z
    .strictObject({
      sha256: z.string().regex(/^[a-f0-9]{64}$/),
      tempos: z
        .array(z.tuple([z.number().nonnegative(), z.number().nonnegative()]))
        .min(3)
        .optional(),
      intervalosDeAcao: z
        .array(z.tuple([z.number().positive(), z.number().positive().max(5)]))
        .max(24)
        .optional(),
      silenciar: z
        .array(z.tuple([z.number().nonnegative(), z.number().positive()]))
        .min(1)
        .optional(),
    })
    .optional(),
  dialogos: z
    .array(
      z.strictObject({
        ator: id,
        fala: z.string().min(1),
        vez: z.int().positive().optional(),
        tomada: id,
        // O próprio narrador pode corrigir uma frase sem criar outra boca no elenco.
        regravacao: z.literal(true).optional(),
        retiming: z
          .array(z.tuple([z.number().nonnegative(), z.number().nonnegative()]))
          .min(2)
          .optional(),
      }),
    )
    .default([]),
  situacoes: z.array(z.strictObject({ acao: z.string().min(4), ilustracao: id })).default([]),
  pecas: z.array(artItem).min(1),
  gestos: z
    .array(
      z.strictObject({
        ator: id,
        em: time,
        pose: z
          .string()
          .refine(
            (v) =>
              gestures.includes(v) ||
              ehRosto(v) ||
              [
                'olhar',
                'piscar',
                'pensar',
                'surpresa',
                'comemorar',
                'pular',
                'passo-e-volta',
                'bater-asas',
                'pulo-com-a-mao',
                'vestir-meia',
                'calcar-tenis',
                'joinha-cima',
                'joinha-baixo',
                'mao-pare',
                'mao-direita',
                'mostrar-dois',
                'mostrar-tres',
                'mostrar-quatro',
                'dedos-andando',
                'bracos-abertos',
                'e-agora',
                'telhado',
                'dar-mao-d',
                'dar-mao-e',
                'pressionar',
                'abracar',
                'palmas-juntas',
              ].includes(v),
            'Pose não cadastrada',
          ),
        alvo: id.optional(),
        segundos: z.number().positive().optional(),
        // Só para a professora: a boca que fica no silêncio até o fim do gesto.
        boca: z.literal('O').optional(),
        // Só nas expressões: segundos até a boca dela aparecer, mesmo no meio da fala (“feliz, triste…”).
        bocaApos: z.number().nonnegative().optional(),
        // Na pausa de fazer junto, qualquer gesto. Na de descobrir, só o rosto e o olhar.
        junto: z.literal(true).optional(),
      }),
    )
    .default([]),
  camera: z
    .array(
      z.strictObject({
        ...span,
        alvo: id,
        plano: z.enum(tipos).optional(),
        compor: z.array(composicao).optional(),
        entradaS: z.number().min(0).max(2).optional(),
        saidaS: z.number().min(0).max(2).optional(),
        // A câmera pode trocar de plano na pausa de fazer junto. Na de pensar, continua parada.
        junto: z.literal(true).optional(),
        centroX: z.number().min(0).max(1920).optional(),
        centroY: z.number().min(0).max(1080).optional(),
        zoom: z.number().min(1).max(4),
      }),
    )
    .default([]),
})
export type Recipe = z.output<typeof recipe>
export { catalog, type Entry } from './catalogo'
export const pathSVG = (id: string, actor = false) => {
  const file = join(art, actor ? 'prototipos' : '../estudio', id + '.svg')
  return actor || existsSync(file) ? file : join(art, 'ilustracoes', id + '.svg')
}
// A boca oficial do Zappy (três peças) em dez aberturas, uma por visema. O desenho não muda: só a
// escala em torno do centro da boca, como na animação "Boca falando" do projeto oficial.
const zappyMouths: Record<string, [number, number]> = {
  rest: [1, 0.15],
  MBP: [0.92, 0.12],
  A: [1, 1],
  E: [1.04, 0.7],
  I: [1.08, 0.5],
  O: [0.72, 0.95],
  U: [0.55, 0.65],
  FV: [0.9, 0.32],
  L: [0.95, 0.62],
  SZ: [1.02, 0.38],
}
export function zappyArt(source: string) {
  const at = (id: string) => source.indexOf('<g data-edi-object="node-' + id)
  const [mouth, teeth, arm] = [at('ec50a863'), at('62c1048b'), at('db571583')] as const
  if (mouth < 0 || teeth < mouth || arm < teeth) throw Error('Zappy sem a boca oficial')
  const poses = Object.entries(zappyMouths).map(
    ([pose, [sx, sy]]) =>
      `<g id="zappy-boca-${pose}"${pose === 'rest' ? '' : ' opacity="0"'}><g transform="translate(250.5 276.8) scale(${sx} ${sy}) translate(-250.5 -276.8)">` +
      source.slice(mouth, sy < 0.2 ? teeth : arm) +
      '</g></g>',
  )
  const xml = (source.slice(0, mouth) + poses.join('') + source.slice(arm))
    .replace('data-edi-object="node-f2046240', 'id="zappy-asa-d" data-edi-object="node-f2046240')
    .replace('data-edi-object="node-bd2fad76', 'id="zappy-asa-e" data-edi-object="node-bd2fad76')
  // Os data-* do acervo não existem no leitor do EdiSVG.
  return xml.replace(/ data-[a-z-]+="[^"]*"/g, '')
}
export function inspect(e: Entry, r: Recipe) {
  if (
    ![
      'faisca',
      'explorador',
      'construtor',
      'inventor',
      'arquiteto',
      'visionario',
      'realizador',
    ].includes(e.faixa)
  )
    throw Error('Faixa inválida')
  const role = e.papel === 'pais' || e.papel === 'educador'
  if (role && e.faixa !== 'realizador') throw Error('Perfil adulto requer Realizador')
  const youth = ['faisca', 'explorador', 'construtor'].includes(e.faixa) ? 'crianca' : e.faixa
  if (!role)
    for (const actor of r.atores) {
      // A turma do Explorador é o Dedé de 12 anos com a Debinha de 8, como nos cursos de pais.
      if (
        /^(dede|debinha)-/.test(actor.id) &&
        !actor.id.endsWith('-' + youth) &&
        !(e.faixa === 'explorador' && actor.id === 'dede-inventor')
      )
        throw Error('Idade incompatível com ' + actor.id)
      if (['andre', 'debora'].includes(actor.id) && e.faixa !== 'realizador')
        throw Error('Personagem adulto em perfil de aluno incompatível')
    }
  const { profile } = kit(e.faixa, e.papel, e.area, r.paleta as Parameters<typeof kit>[3])
  const editorial =
    /^(?:situar|marca|logo|logotipo|cabecalho|rodape|numero-aula|numero-parte|titulo-aula|sistema-zero)$/
  if (
    editorial.test(r.cenario) ||
    (r.retomada && editorial.test(r.retomada.arte)) ||
    r.pecas.some((p) => editorial.test(p.arte) || editorial.test(p.id))
  )
    throw Error('Mantenha a identificação da aula e da plataforma fora do vídeo')
  if (!profile.colors.action) throw Error('Paleta desconhecida')
  const cast = r.atores.map((a) => a.id),
    names = [...cast, ...r.pecas.map((p) => p.id)]
  if (
    names.length !== new Set(names).size ||
    names.some((n) => ['camera', 'marca', 'cenario', 'retomada', 'iris'].includes(n))
  )
    throw Error('Identificador repetido ou reservado')
  if (
    !cast.includes(e.c.locutor) ||
    cast.some((a) => !e.c.elenco.includes(a)) ||
    e.c.elenco.some((a: string) => !cast.includes(a))
  )
    throw Error('Atores divergentes do roteiro')
  if (r.gestos.some((g) => !cast.includes(g.ator) || g.ator === 'zappy'))
    throw Error('Gesto sem rig humano')
  if (
    r.gestos.some(
      (g) =>
        (g.alvo && !names.includes(g.alvo)) ||
        ((g.pose === 'olhar' || g.pose === 'pressionar' || g.pose.startsWith('apontar-')) &&
          !g.alvo),
    )
  )
    throw Error('Alvo de atuação ausente')
  for (const d of r.dialogos)
    if (!cast.includes(d.ator) || (d.ator === e.c.locutor) !== !!d.regravacao)
      throw Error('Confira o elenco e quem regravou a fala de ' + d.ator)
  for (const v of e.c.eventos)
    if (
      v.pose === 'falando' &&
      v.alvo !== e.c.locutor &&
      !r.dialogos.some((d) => d.ator === v.alvo && d.fala === v.ancora)
    )
      throw Error(`Falta a fala de ${v.alvo} em dialogos: ${v.ancora}`)
  if (r.camera.some((c) => !names.includes(c.alvo))) throw Error('Alvo da câmera ausente')
  for (const shot of r.camera) {
    const ids = shot.compor?.flatMap((v) => v.ids) ?? []
    if (ids.some((id) => !names.includes(id)) || new Set(ids).size !== ids.length)
      throw Error('Peça ausente ou duplicada na composição de ' + shot.alvo)
    if (shot.compor?.some((v) => v.ocultar && v.ids.includes(shot.alvo)))
      throw Error('A câmera não pode esconder o próprio alvo')
  }
  const assets = Object.fromEntries(
    [
      ...new Set([
        pathSVG(r.cenario),
        ...(r.retomada ? [pathSVG(r.retomada.arte)] : []),
        ...r.pecas.map((p) => pathSVG(p.arte)),
        ...cast.map((a) => pathSVG(a, true)),
      ]),
    ].map((f) => [f.split(/[\\/]/).slice(-2).join('/'), sha(read(f))]),
  )
  const dependencies = {
    roteiro: e.hash,
    direcao: sha(JSON.stringify(e.c)),
    receita: sha(JSON.stringify(r)),
    identidade: profile.revision,
    assets,
  }
  return { profile, dependencies }
}
type Key = [number, number]
type Hands = {
  actor: (who: string, x: number, y: number, s: number, start: number, end: number) => string
  draw: (
    id: string,
    xml: string,
    x: number,
    y: number,
    s: number,
    start: number,
    end: number,
    deslizar?: boolean,
    tracarS?: number,
    seca?: boolean,
  ) => string
  gesture: (
    t: number,
    pose: string,
    actor: string,
    aim?: { x: number; y: number },
    seconds?: number,
    mouthAfter?: number,
  ) => void
  key: (id: string, prop: string, points: Key[]) => void
  wings: (from: number, to: number) => void
  shots: Shot[]
}
export function prepare(e: Entry, r: Recipe, out: string, draft: boolean) {
  if (!motor || !voz) throw new Error('A montagem exige o motor EdiSVG e o alinhador de fala.')
  const { focusBox } = motor
  const meta = inspect(e, r)
  const stops = e.c.eventos.filter((v: any) => v.pausaS)
  const margin = margemDeEdicao(e)
  const voice = voz.narrar(
    e.take,
    out,
    e.texto,
    stops,
    draft ? (e.c.duracaoEstimadaS ?? Math.max(5, e.texto.split(/\s+/).length / 2.5)) : undefined,
    r.dialogos,
    (isSpark(e) || (e.faixa === 'explorador' && !CURSOS_DA_CENA_VIVA.includes(e.curso))) &&
      !!e.c.duracaoEstimadaS,
    margin,
    e.curso === 'olitef-faisca-fundamentos' ||
      e.faixa === 'explorador' ||
      e.faixa === 'construtor' ||
      e.faixa === 'inventor' ||
      (e.faixa === 'realizador' && e.papel === 'aluno') ||
      e.curso === 'computacao-visionario' ||
      e.curso === 'computacao-arquiteto' ||
      CURSOS_DA_CENA_VIVA.includes(e.curso) ||
      (e.curso === 'matematica-olimpica-faisca' && e.c.aula >= 3),
    r.tratamentoVoz,
  )
  const { at, duration } = voice
  // As pausas saem na ordem da fala; `junto` marca aquelas em que a criança faz com os personagens.
  const naOrdem = [...stops].sort(
    (a: any, b: any) => at(a.ancora, a.ocorrencia, true) - at(b.ancora, b.ocorrencia, true),
  )
  const pauses = (
    JSON.parse(read(join(out, 'pausas.json'))) as { start: number; end: number }[]
  ).map((p, i) => ({ ...p, junto: !!naOrdem[i]?.junto, viva: !!r.esperaViva }))
  const time = (v: z.output<typeof time> | undefined, fallback = 0) => {
    const t =
      v === undefined
        ? fallback
        : typeof v === 'number'
          ? v + margin
          : typeof v === 'string'
            ? at(v)
            : at(v.fala, v.vez, v.fim) + v.offset
    if (!Number.isFinite(t) || t < 0 || t > duration + 0.001)
      throw Error('Tempo inválido ' + JSON.stringify(v))
    return t
  }
  const warnings: string[] = []
  if (!r.situacoes.length) warnings.push('Indique a situação e a ilustração que a demonstra')
  for (const s of r.situacoes) {
    const p = r.pecas.find((o) => o.id === s.ilustracao)
    if (!p || /^(agenda|caderno|pergunta|plano|fim|mesada|incognita|opcoes|.*-txt)$/.test(p.arte))
      warnings.push('Falta uma ilustração para ' + s.acao)
  }
  const guests = r.dialogos
    .filter((d) => !d.regravacao)
    .map((d) => ({
      actor: d.ator,
      from: Math.floor(at(d.fala, d.vez) * 30),
      to: Math.ceil(at(d.fala, d.vez, true) * 30),
    }))
  const check = (start: number, end: number, id: string, junto?: boolean, pose?: string) => {
    if (start >= end) throw Error('Intervalo vazio em ' + id)
    const livre = (p: (typeof pauses)[number]) =>
      junto && (p.junto || (!!pose && expectativa.includes(pose)))
    if (pauses.some((p) => start < p.end - 0.02 && end > p.start + 0.02 && !livre(p)))
      throw Error(
        'Ação durante o tempo de resposta em ' +
          id +
          ' ' +
          start.toFixed(2) +
          '-' +
          end.toFixed(2) +
          ' (pausas: ' +
          pauses.map((p) => p.start.toFixed(2) + '-' + p.end.toFixed(2)).join(', ') +
          ')',
      )
  }
  const sounds: Sound[] = []
  function cue(efeito: Sound['efeito'], t: number, volume: number, junto?: boolean) {
    const quadro = Math.round(t * 30)
    if (!volume || sounds.some((v) => v.efeito === efeito && v.quadro === quadro)) return
    const start = quadro / 30,
      end = start + lengths[efeito]
    if (end > duration || pauses.some((p) => start < p.end && end > p.start && !(junto && p.junto)))
      throw Error('Som fora da cena ou na pausa de resposta: ' + efeito)
    sounds.push({ efeito, quadro, volume })
  }
  function compose(api: Hands) {
    if (r.som.ambiente !== 'nenhum') cue(r.som.ambiente, margin + 0.24, r.som.volume)
    for (const fx of r.som.efeitos ?? []) cue(fx.efeito, time(fx.em), fx.volume, fx.junto)
    const boxes = new Map<
      string,
      { x: number; y: number; width: number; height: number; start: number; end: number }
    >()
    const positions = new Map<string, { t: number; x: number; y: number; ratio: number }[]>()
    const svg = (name: string, actor = false) =>
      read(pathSVG(name, actor)).replaceAll(
        '#1b5cf3',
        actor ? '#1b5cf3' : meta.profile.colors.action,
      )
    api.draw('cenario', svg(r.cenario), 0, 0, 1, 0, duration)
    if (r.retomada) {
      const from = time(r.retomada.em)
      const to = from + r.retomada.duracao
      if (to > duration - margin) throw Error('Retomada fora do clipe')
      check(from, to, 'retomada')
      const layer = api.draw('retomada', svg(r.retomada.arte), 0, 0, 1, 0, duration)
      api.key(layer, 'opacity', [
        [0, 100],
        [from, 100],
        [to, 0],
      ])
    }
    // Um ator pode voltar depois de um corte. Os gestos e as falas devem
    // caber em uma aparição completa, sem atravessar o intervalo entre elas.
    const aparicoes = new Map<string, number[][]>()
    for (const obj of [
      ...r.pecas.filter((p) => !p.frente),
      ...r.atores,
      ...r.pecas.filter((p) => p.frente),
    ]) {
      const start = time(obj.de),
        end = time(obj.ate, duration)
      if (start >= end) throw Error('Duração inválida ' + obj.id)
      const junto = 'junto' in obj && obj.junto
      if (start > 0) check(start, start + 0.38, obj.id, junto)
      if (end < duration) check(end - 0.18, end, obj.id, junto)
      const actor = !('arte' in obj)
      if (actor && obj.susto !== undefined && obj.id !== 'zappy')
        throw Error('O recuo de voo é exclusivo do Zappy')
      const xml =
        obj.id === 'zappy'
          ? zappyArt(svg('zappy', true))
          : actor
            ? svg(obj.id, true)
            : svg(obj.arte)
      const box = xml
        .match(/viewBox="([^"]+)"/)?.[1]
        ?.split(/[ ,]+/)
        .map(Number)
      if (!box?.[2] || !box[3]) throw Error('SVG sem viewBox em ' + obj.id)
      const b = {
        x: obj.x - (actor ? 240 * obj.escala : 0),
        y: obj.y,
        width: box[2] * obj.escala,
        height: box[3] * obj.escala,
        start,
        end,
      }
      boxes.set(obj.id, b)
      positions.set(obj.id, [{ t: start, x: b.x, y: b.y, ratio: 1 }])
      if (actor && obj.id !== 'zappy') {
        const actorNode = api.actor(obj.id, obj.x, obj.y, obj.escala, start, end)
        let lastExit = end
        const spans = [[start, end]]
        for (const appearance of obj.retornos) {
          const i = time(appearance.de),
            j = time(appearance.ate)
          if (i < lastExit || j <= i + 0.42) throw Error('Retorno inválido de ' + obj.id)
          check(i, i + 0.18, obj.id)
          check(j - 0.18, j, obj.id)
          api.key(actorNode, 'opacity', [
            [i, 0],
            [i + 0.18, 100],
            [j - 0.18, 100],
            [j, 0],
          ])
          for (const [axis, value] of [
            ['x', appearance.x - obj.x],
            ['y', appearance.y - obj.y],
            ['sx', appearance.escala / obj.escala],
            ['sy', appearance.escala / obj.escala],
          ] as const)
            api.key(actorNode, axis, [
              [lastExit, axis.startsWith('s') ? 1 : 0],
              [i, value],
              [j, value],
            ])
          spans.push([i, j])
          lastExit = j
        }
        aparicoes.set(obj.id, spans)
        for (const g of guests.filter((g) => g.actor === obj.id))
          if (!spans.some(([i, j]) => g.from / 30 >= i! && g.to / 30 <= j!))
            throw Error('Fala fora de cena ' + obj.id)
        if (r.abertura?.ator === obj.id) {
          const t = time(r.abertura.ate)
          if (start !== 0 || t < 0.5 || t + 0.4 > end) throw Error('Ator fora da abertura')
          check(t - 0.5, t + 0.4, obj.id)
          for (const [prop, initial, final] of [
            ['x', r.abertura.x - obj.x, 0],
            ['sx', r.abertura.zoom, 1],
            ['sy', r.abertura.zoom, 1],
          ] as const)
            api.key(actorNode, prop, [
              [0, initial],
              [t - 0.5, initial],
              [t + 0.4, final],
            ])
        }
        continue
      }
      const trace = actor ? undefined : obj.tracarS
      if (trace) {
        if (start + trace > end - 0.18) throw Error('Traçado fora da cena em ' + obj.id)
        check(start, start + trace, obj.id)
      }
      const node = api.draw(
        obj.id,
        xml,
        b.x,
        b.y,
        obj.escala,
        start,
        end,
        actor || (!obj.entrada && !trace),
        trace,
        actor ? undefined : obj.seca,
      )
      if (actor) {
        if (obj.susto !== undefined) {
          const t = time(obj.susto)
          if (
            t < start + 0.82 ||
            t + 0.52 > end ||
            guests.some((g) => g.actor === obj.id && g.from / 30 < t + 0.52 && g.to / 30 > t)
          )
            throw Error('Reserve o recuo do Zappy entre a entrada e a fala')
          check(t, t + 0.52, obj.id)
          api.key(node, 'x', [
            [t, 0],
            [t + 0.16, obj.x > 960 ? 46 : -46],
            [t + 0.52, 0],
          ])
          api.key(node, 'y', [
            [t, 0],
            [t + 0.16, -64],
            [t + 0.52, 0],
          ])
          api.wings(t, t + 0.52)
        }
        // Entrada curta, com desaceleração, pouso e asas independentes da boca.
        if (
          start > 0 &&
          end - start > 0.9 &&
          !pauses.some((p) => p.start < start + 0.82 && p.end > start)
        ) {
          const sign = obj.x > 960 ? 1 : -1
          api.key(node, 'x', [
            [start, sign * 300],
            [start + 0.38, sign * 64],
            [start + 0.76, 0],
          ])
          api.key(node, 'y', [
            [start, 75],
            [start + 0.38, -16],
            [start + 0.76, 0],
          ])
          api.wings(start, start + 0.76)
        }
        for (const g of guests.filter((g) => g.actor === obj.id)) {
          const from = g.from / 30,
            to = g.to / 30
          if (from < start || to > end) throw Error('Fala fora de cena ' + obj.id)
          api.wings(from, to)
          if (
            from > start + 0.82 &&
            to - from > 0.45 &&
            !pauses.some((p) => p.start < to && p.end > from)
          )
            api.key(node, 'y', [
              [from, 0],
              [from + 0.18, -Math.min(26, obj.y)],
              [from + 0.44, 0],
            ])
        }
        continue
      }
      if (obj.arte === 'abelha' && !obj.silenciosa) cue('abelha', start, r.som.abelha)
      if (obj.giro) {
        if (
          obj.entrada !== 'fixa' ||
          obj.mover.length ||
          obj.oscilar ||
          obj.fundoIntegral ||
          obj.pegada
        )
          throw Error('Separe o rotor da base e fixe sua posição em ' + obj.id)
        let angle = 0
        let last = start
        for (const faixa of obj.giro) {
          const a = time(faixa.de)
          const z = time(faixa.ate)
          if (a < last || z > end) throw Error('Giro fora de cena ou sobreposto em ' + obj.id)
          check(a, z, obj.id, junto)
          const next = angle + (z - a) * 360 * faixa.voltasPorSegundo
          if (next > 10000) throw Error('Divida o giro em trechos menores')
          api.key(node, 'rotation', [
            [a, angle],
            [z, next],
          ])
          last = z
          angle = next
        }
      }
      if (obj.entrada === 'crescer') {
        if (
          obj.mover.length ||
          obj.entradaX !== undefined ||
          obj.oscilar ||
          obj.pegada ||
          trace ||
          start + 0.38 > end - 0.18
        )
          throw Error('Separe a entrada em escala do movimento em ' + obj.id)
        check(start, start + 0.38, obj.id)
        // A origem importada fica no canto superior. Compensar a escala mantém o centro fixo.
        const sizes: Key[] = [
          [start, 0.52],
          [start + 0.23, 1.06],
          [start + 0.38, 1],
        ]
        for (const [axis, size] of [
          ['x', b.width],
          ['y', b.height],
        ] as const) {
          api.key(node, 's' + axis, sizes)
          api.key(
            node,
            axis,
            sizes.map(([t, s]) => [t, ((1 - s) * size) / 2]),
          )
        }
      }
      const movimentos = obj.ajustarAoRitmoDaFala
        ? ajustarAoRitmoDaFala(obj.mover, time, end)
        : obj.mover
      const grip = obj.pegada
      if (grip) {
        const person = boxes.get(grip.ator)
        if (
          !person ||
          !r.atores.some((a) => a.id === grip.ator) ||
          grip.ator === 'zappy' ||
          !obj.frente ||
          person.start !== start ||
          person.end !== end ||
          obj.oscilar ||
          obj.entradaX !== undefined ||
          obj.pulsar.length
        )
          throw Error('A pegada acompanha a entrada e a saída do personagem em ' + obj.id)
        const wrist = (x: number, y: number) => ({
          x: x + grip.x * obj.escala,
          y: y + grip.y * obj.escala,
        })
        api.gesture(start, 'segurar-d', grip.ator, wrist(obj.x, obj.y), 0)
        for (const m of movimentos) {
          if (m.arco || m.graus !== undefined || m.encaixarCom)
            throw Error('Use trechos retos para conduzir a pegada')
          api.gesture(time(m.em) + m.duracao, 'segurar-d', grip.ator, wrist(m.x, m.y), m.duracao)
        }
        if (end < duration) api.gesture(end, 'soltar-d', grip.ator)
      }
      if (obj.oscilar) {
        const { ciclos, periodo, graus } = obj.oscilar
        const t = time(obj.oscilar.em),
          finish = t + ciclos * periodo
        if (t < start || finish > end) throw Error('Oscilação fora de cena em ' + obj.id)
        check(t, finish, obj.id)
        api.key(
          node,
          'rotation',
          Array.from({ length: 2 * ciclos + 1 }, (_, i) => [
            t + (i * periodo) / 2,
            i % 2 ? graus : 0,
          ]),
        )
      }
      // O cenário e o filtro de luz cobrem o quadro. Objetos e texto continuam acima das legendas.
      const fundo = !actor && obj.fundoIntegral
      if (
        fundo &&
        (b.x !== 0 ||
          b.y !== 0 ||
          b.width !== 1920 ||
          b.height !== 1080 ||
          obj.entrada !== 'fixa' ||
          obj.entradaX !== undefined ||
          obj.textoPx ||
          obj.mover.length ||
          obj.pulsar.length ||
          obj.oscilar ||
          obj.tracarS ||
          obj.pegada)
      )
        throw Error('O fundo integral precisa ser uma camada fixa de 1920 × 1080 em ' + obj.id)
      if (
        !obj.bordaLivre &&
        (b.x < 0 || b.y < 0 || b.x + b.width > 1920 || b.y + b.height > (fundo ? 1080 : 950))
      )
        warnings.push(obj.id + ': fora da área protegida')
      if (obj.textoPx && (obj.textoPx * obj.escala * 360) / 1920 < 12)
        warnings.push(obj.id + ': texto menor que 12 px no celular')
      if (obj.entradaX !== undefined) {
        check(start, start + 0.7, obj.id)
        api.key(node, 'x', [
          [start, obj.entradaX - obj.x],
          [start + 0.7, 0],
        ])
      }
      if (obj.pulsar.length && obj.mover.length)
        throw Error('Separe o pulso do movimento em ' + obj.id)
      for (const cue of obj.pulsar) {
        const t = time(cue)
        if (t - 0.12 < start || t + 0.32 > end) throw Error('Pulso fora da cena')
        check(t - 0.12, t + 0.32, obj.id, junto)
        api.key(node, 'y', [
          [t - 0.12, 0],
          [t, -24],
          [t + 0.32, 0],
        ])
      }
      let ratio = 1
      if (
        obj.mover.some((m) => m.proporcao !== undefined) &&
        (obj.pegada ||
          obj.oscilar ||
          obj.giro ||
          obj.entradaX !== undefined ||
          obj.mover.some((m) => m.encaixarCom || m.graus !== undefined))
      )
        throw Error('Use a redução de imagem sem giro ou pegada em ' + obj.id)
      let last = start,
        angle = 0,
        dx = 0,
        dy = 0
      for (const m of movimentos) {
        const a = time(m.em),
          z = a + m.duracao
        // Por exemplo, 3.99 + 0.36 ultrapassa 4.35 por arredondamento binário.
        if (a < last - 1e-9 || z > end + 1e-9)
          throw Error('Movimentos sobrepostos ou fora do intervalo em ' + obj.id)
        check(a, z, obj.id, junto)
        if (
          !obj.bordaLivre &&
          (m.x < 0 ||
            m.y < 0 ||
            m.x + b.width * (m.proporcao ?? ratio) > 1920 ||
            m.y + b.height * (m.proporcao ?? ratio) > 950 ||
            Math.min(obj.y + dy, m.y) - m.arco < 0)
        )
          throw Error('Trajeto fora da área segura ' + obj.id)
        const nx = m.x - obj.x,
          ny = m.y - obj.y
        const xs: Key[] = [[a, dx]],
          ys: Key[] = [[a, dy]]
        if (m.arco) {
          xs.push([(a + z) / 2, (dx + nx) / 2])
          ys.push([(a + z) / 2, (dy + ny) / 2 - m.arco])
        }
        xs.push([z, nx])
        ys.push([z, ny])
        const touch = m.encaixarCom
        if (touch) {
          const actor = r.atores.find((v) => v.id === touch.ator)
          if (
            !actor ||
            actor.id === 'zappy' ||
            obj.frente ||
            a - 0.25 < Math.max(start, time(actor.de)) ||
            z + 0.32 > Math.min(end, time(actor.ate, duration)) ||
            m.duracao < 0.4
          )
            throw Error('Reserve espaço para a mão alcançar e soltar ' + obj.id)
          check(a - 0.25, z + 0.32, obj.id)
          // A mão acompanha o bloco antes de soltá-lo. A rotação é em torno da origem da arte.
          for (const [j, [t, x]] of xs.entries()) {
            const rad =
              ((angle + ((m.graus ?? angle) - angle) * ((t - a) / m.duracao)) * Math.PI) / 180
            api.gesture(
              t,
              'encaixar-d',
              actor.id,
              {
                x: obj.x + x + obj.escala * (touch.x * Math.cos(rad) - touch.y * Math.sin(rad)),
                y:
                  obj.y +
                  ys[j]![1] +
                  obj.escala * (touch.x * Math.sin(rad) + touch.y * Math.cos(rad)),
              },
              j ? t - xs[j - 1]![0] : 0.25,
            )
          }
          api.gesture(z + 0.32, 'repouso', actor.id)
        }
        api.key(node, 'x', xs)
        api.key(node, 'y', ys)
        if (m.graus !== undefined) {
          if (obj.oscilar) throw Error('Separe a rotação do trajeto da oscilação em ' + obj.id)
          api.key(node, 'rotation', [
            [a, angle],
            [z, m.graus],
          ])
          angle = m.graus
        }
        if (m.proporcao !== undefined) {
          for (const key of ['sx', 'sy'] as const)
            api.key(node, key, [
              [a, ratio],
              [z, m.proporcao],
            ])
          ratio = m.proporcao
        }
        positions.get(obj.id)!.push({ t: z, x: m.x, y: m.y, ratio })
        last = z
        dx = nx
        dy = ny
      }
    }
    if (r.iris !== undefined) {
      const t = time(r.iris)
      if (t < 0.45 || t + 0.45 > duration) throw Error('Sem margem para a íris')
      check(t - 0.45, t + 0.45, 'íris')
      const mask = api.draw(
        'iris',
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2400 2400"><circle cx="1200" cy="1200" r="1200" fill="#ffcd53"/><circle cx="1200" cy="1200" r="1112" fill="#fff5db"/></svg>',
        -240,
        -660,
        1,
        0,
        duration,
        false,
      )
      const aperture: Key[] = [
        [0, 0],
        [t - 0.45, 0],
        [t - 0.11, 1],
        [t + 0.11, 1],
        [t + 0.45, 0],
      ]
      for (const axis of ['x', 'y']) {
        api.key(mask, 's' + axis, aperture)
        api.key(
          mask,
          axis,
          aperture.map(([at, v]) => [at, 1200 * (1 - v)]),
        )
      }
    }
    for (const g of r.gestos) {
      const t = time(g.em),
        box = boxes.get(g.ator)!
      const intervalos = aparicoes.get(g.ator) ?? [[box.start, box.end]]
      if (!intervalos.some(([a, b]) => t >= a! && t + (g.segundos ?? 0) <= b!))
        throw Error('Gesto fora de cena ' + g.ator)
      check(t - 0.22, t, g.ator, g.junto, g.pose)
      if (g.pose === 'telhado') check(t - 0.64, t, g.ator, g.junto)
      if (g.pose === 'dedos-andando') check(t, t + 0.88, g.ator, g.junto)
      // Os pés voltam ao chão antes de os braços descerem.
      if (g.pose === 'pular' && (!g.segundos || g.segundos < 0.55))
        throw Error('Reserve ao menos 0,55 s para o gesto pular')
      if (g.pose === 'passo-e-volta') {
        if (!g.segundos || g.segundos < 1.6 || g.ator === 'zappy')
          throw Error('O passo de ida e volta precisa de pernas e pelo menos 1,6 s')
        check(t, t + g.segundos, g.ator, g.junto)
      }
      if (g.pose === 'palmas-juntas') {
        if (!g.segundos || g.segundos < 1)
          throw Error('Reserve ao menos um segundo para juntar as palmas')
        check(t - 0.41, t + g.segundos, g.ator, g.junto)
      }
      if (g.pose === 'palma') cue('palma', t, r.som.palma, g.junto)
      if (['bater-asas', 'pulo-com-a-mao', 'vestir-meia', 'calcar-tenis'].includes(g.pose)) {
        if (!g.segundos || g.segundos < 1)
          throw Error('Reserve ao menos um segundo para o gesto ' + g.pose)
        check(t - 0.22, t + g.segundos, g.ator, g.junto)
      }
      let pose = g.pose
      let aim: { x: number; y: number } | undefined
      if (g.alvo) {
        const b = boxes.get(g.alvo)!
        const pos = positions
          .get(g.alvo)!
          .filter((v) => v.t <= t)
          .at(-1)
        if (!pos || t >= b.end) throw Error('O alvo ainda não está em cena: ' + g.alvo)
        // A ponta fica junto da borda para não cobrir o rosto ou o preço do objeto.
        const press = pose === 'pressionar'
        if (pose === 'apresentar' || press)
          pose =
            pos.x + (b.width * pos.ratio) / 2 > box.x + box.width / 2 ? 'apontar-d' : 'apontar-e'
        const offset = press ? 0.5 : pose === 'apontar-d' ? 0.16 : pose === 'apontar-e' ? 0.84 : 0.5
        aim = {
          x: pos.x + b.width * pos.ratio * offset,
          y: pos.y + b.height * pos.ratio * (offset === 0.5 ? 0.5 : 0.63),
        }
      }
      api.gesture(t, pose, g.ator, aim, g.segundos, g.bocaApos)
      if (g.boca) {
        if (g.ator !== 'helena' || !g.segundos)
          throw Error('A boca do gesto é da professora e precisa de duração')
        api.holdMouth(t, g.segundos, g.boca)
      }
      if (ehRosto(g.pose) && (!g.segundos || g.segundos < 0.5))
        throw Error('A expressão precisa de ao menos meio segundo: ' + g.pose)
      if (
        g.segundos &&
        !ehRosto(g.pose) &&
        !['piscar', 'olhar', 'pensar', 'surpresa'].includes(g.pose)
      ) {
        check(t + g.segundos - 0.22, t + g.segundos, g.ator, g.junto, g.pose)
        api.gesture(t + g.segundos, 'repouso', g.ator)
      }
    }
    let until = 0
    for (const c of r.camera) {
      const start = time(c.de),
        end = time(c.ate, duration),
        entrada = c.entradaS ?? (start === 0 ? 0 : 0.5),
        saida = c.saidaS ?? (end === duration ? 0 : 0.38),
        b = boxes.get(c.alvo)!
      const ator = r.atores.find((a) => a.id === c.alvo)
      const retorno = ator?.retornos.find((a) => start >= time(a.de) && end <= time(a.ate))
      if (
        start - entrada < until - 0.001 ||
        end + saida > duration + 0.001 ||
        start >= end ||
        (!retorno && (start < b.start || end > b.end))
      )
        throw Error('Plano inválido ' + c.alvo)
      check(start - entrada, start + 1 / 30, c.alvo, c.junto)
      check(end, end + Math.max(1 / 30, saida), c.alvo, c.junto)
      const pos = positions
        .get(c.alvo)!
        .filter((v) => v.t <= start)
        .at(-1)!
      const view =
        c.centroY === undefined
          ? focusBox(
              {
                ...b,
                x: pos.x,
                y: pos.y,
                width: b.width * pos.ratio,
                height: b.height * pos.ratio,
              },
              c.zoom,
            )
          : { x: 0, y: 0, scale: c.zoom, captionOverlap: false }
      if (c.centroY === undefined && view.captionOverlap)
        warnings.push(c.alvo + ': enquadramento na área de legenda')
      const zoom = c.centroY === undefined ? view.scale : c.zoom
      const center = c.centroX ?? 960 - view.x / view.scale
      const y = c.centroY ?? 540 - view.y / view.scale
      const group = c.compor?.find((v) => v.ids.includes(c.alvo))
      const s = group?.escala ?? 1
      const actor = retorno ?? ator
      const left = (actor ? actor.x - 100 * actor.escala : pos.x) * s + (group?.dx ?? 0)
      const right = left + (actor ? 200 * actor.escala : b.width * pos.ratio) * s
      const top = (actor ? actor.y + 45 * actor.escala : pos.y) * s + (group?.dy ?? 0)
      const bottom = top + (actor ? 190 * actor.escala : b.height * pos.ratio) * s
      if (
        center < 960 / zoom - 0.001 ||
        center > 1920 - 960 / zoom + 0.001 ||
        y < 540 / zoom - 0.001 ||
        y > 1080 - 540 / zoom + 0.001 ||
        left < center - 960 / zoom ||
        right > center + 960 / zoom ||
        top < y - 540 / zoom ||
        bottom > y + 540 / zoom
      )
        throw Error('Câmera corta o alvo ' + c.alvo)
      api.shots.push({
        de: start,
        ate: end,
        entrada,
        saida,
        zoom,
        x: center,
        y,
        alvo: c.alvo,
        plano: c.plano ?? 'detalhe',
        compor: c.compor ?? [],
      })
      until = end + saida
    }
  }
  return { e, r, out, draft, voice, compose, sounds, guests, warnings, pauses, ...meta }
}
export type Plan = ReturnType<typeof prepare>
export function available(e: Entry) {
  return (
    ['.txt', '.mp3', '.json'].every((ext) => existsSync(join(work, e.take + ext))) &&
    statSync(join(work, e.take + '.mp3')).size > 0
  )
}

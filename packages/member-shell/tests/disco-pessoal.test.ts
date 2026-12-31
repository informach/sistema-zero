import { expect, mock, test } from 'bun:test'
import { gzipSync } from 'node:zlib'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import { conciliar, equivalentes, vazio } from '../src/components/simulador/pessoal/conciliar'
import { criar, type Disco } from '../src/components/simulador/pessoal/modelo'
import { type Folha, gravarItem, item, listar } from '../src/components/simulador/realizador/modelo'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { rotaDoDisco } = await import('../src/server/disco-pessoal')
const aluno: SessionUser = {
  id: crypto.randomUUID(),
  firstName: '',
  lastName: '',
  role: 'member',
  email: '',
  status: 'active',
  activeProfile: { accountId: crypto.randomUUID() },
  sessionExpiresAt: new Date(Date.now() + 120000).toISOString(),
}
const adulto = { ...aluno, activeProfile: undefined }
const desenho = criar('Desenho', [], {
  marcas: [{ tipo: 'Pincel', cor: '#008558', pontos: [1, 2, 3, 4], espessura: 4, camada: 0 }],
})
const disco = { arquivos: [desenho], pastas: ['A'] }
function montar(banda: AgeBand = 'realizador', usuario: SessionUser | null = aluno, adult = false) {
  const objetos = new Map<string, { versao: string; bytes: Buffer }>()
  const rotas = rotaDoDisco(
    adult ? 'adult' : 'kids',
    async () => usuario,
    async () => banda,
    {
      async ler(k, anterior) {
        const obj = objetos.get(k) ?? { versao: 'novo', bytes: null }
        return obj.versao === anterior ? null : obj
      },
      async gravar(input, tag) {
        if ((objetos.get(input.key)?.versao ?? 'novo') !== tag) return false
        objetos.set(input.key, {
          versao: '"' + crypto.randomUUID() + '"',
          bytes: Buffer.from(input.body),
        })
        return true
      },
    },
  )
  async function pedir(d?: Disco, tag = 'novo', perfil = aluno.id, faixa = banda) {
    const metodo = d ? 'PUT' : 'GET'
    const req = new Request('https://exemplo.invalid/api/meu-computador', {
      method: metodo,
      headers: {
        'x-sz-viewer': perfil,
        'x-sz-faixa': faixa,
        ...(d ? { 'content-type': 'application/gzip', 'x-sz-revisao': tag } : {}),
      },
      body: d ? new Uint8Array(gzipSync(JSON.stringify(d))) : undefined,
    })
    return rotas[metodo](req)
  }
  return {
    objetos,
    pedir,
    mudar: (f: AgeBand) => {
      banda = f
    },
  }
}
for (const banda of AGE_BANDS)
  test('Gravação e leitura privada por perfil em ' + banda, async () => {
    const { pedir, objetos } = montar(banda)
    expect((await pedir(disco)).status).toBe(204)
    expect(await (await pedir()).json()).toEqual(disco)
    expect((await pedir(undefined, 'novo', 'outro')).status).toBe(403)
    expect(
      (await pedir(undefined, 'novo', aluno.id, banda === 'faisca' ? 'realizador' : 'faisca'))
        .status,
    ).toBe(403)
    expect(objetos.size).toBe(1)
  })
test('Família e Kids têm espaços distintos, mesmo no caso de ids coincidentes', async () => {
  const familia = montar('realizador', adulto, true),
    kids = montar()
  for (const app of [familia, kids]) expect((await app.pedir(disco)).status).toBe(204)
  expect([...familia.objetos.keys()]).not.toEqual([...kids.objetos.keys()])
})
test('Sessões sem acesso não leem nem gravam', async () => {
  for (const sessao of [
    null,
    adulto,
    { ...aluno, sessionExpiresAt: undefined },
    { ...aluno, act: { sub: 'teste', mode: 'readonly' as const } },
    { ...aluno, status: 'inactive' },
  ]) {
    const { pedir, objetos } = montar('realizador', sessao)
    expect((await pedir()).ok).toBe(false)
    expect((await pedir(disco)).ok).toBe(false)
    expect(objetos.size).toBe(0)
  }
})
test('O servidor rejeita escrita simultânea, remoção definitiva e arquivos inválidos', async () => {
  const { pedir } = montar()
  const duas = await Promise.all([pedir(disco), pedir(disco)])
  expect(duas.map((r) => r.status).sort()).toEqual([204, 409])
  const v = (await pedir()).headers.get('x-sz-revisao')!
  expect((await pedir(vazio, v)).status).toBe(422)
  expect((await pedir({ ...disco, arquivos: [desenho, desenho] }, v)).status).toBe(422)
  expect((await pedir({ ...disco, arquivos: [{ ...desenho, lixo: true }] }, v)).status).toBe(204)
  expect((await pedir(disco, v)).status).toBe(409)
  expect((await (await pedir()).json()).arquivos[0].lixo).toBe(true)
})
test('As duas edições sobrevivem ao conflito e ao reenvio. A ordem não exige nova gravação', () => {
  const a = { ...disco, arquivos: [{ ...desenho, nome: 'A' }] },
    b = { ...disco, arquivos: [{ ...desenho, nome: 'B' }] }
  const r = conciliar(disco, a, b)
  expect(r.disco.arquivos.map((f) => f.nome)).toEqual(['A • cópia em conflito', 'B'])
  expect(r.conflitos.get(desenho.id)).toBe(r.disco.arquivos[0]!.id)
  expect(conciliar(b, r.disco, r.disco).conflitos.size).toBe(0)
  expect(equivalentes(r.disco, { ...r.disco, arquivos: r.disco.arquivos.slice().reverse() })).toBe(
    true,
  )
})
test('Discos antigos diferentes se somam e os vínculos persistem. A lixeira não ressuscita no aparelho atrasado', () => {
  const texto = criar('Texto', [desenho], { imagem: desenho.id })
  const r = conciliar(vazio, disco, { arquivos: [texto], pastas: ['B'] })
  expect(r.disco.arquivos).toEqual([texto, desenho])
  expect(r.disco.pastas).toEqual(['B', 'A'])
  const conta = { ...disco, arquivos: [{ ...desenho, lixo: true }] }
  expect(conciliar(disco, disco, conta).disco).toEqual(conta)
})

test('A mesma criança avança pelas sete faixas, sem trocar o disco nem perder a lixeira e o histórico', async () => {
  const { pedir, objetos, mudar } = montar('faisca')
  const documento = { ...desenho, versoes: [{ data: 1, dados: desenho.dados }] }
  const guardado: Disco = {
    arquivos: [documento, { ...criar('Desenho', []), lixo: true }],
    pastas: ['Arte'],
  }
  expect((await pedir(guardado)).status).toBe(204)
  for (const f of AGE_BANDS) {
    mudar(f)
    const leitura = await pedir()
    expect(await leitura.json()).toEqual(guardado)
    const novo = criar('Desenho', guardado.arquivos)
    guardado.arquivos.push(novo)
    expect((await pedir(guardado, leitura.headers.get('x-sz-revisao')!)).status).toBe(204)
  }
  expect(objetos.size).toBe(1)
  expect(await (await pedir()).json()).toEqual(guardado)
})

test('Migra todas as faixas uma vez, até quando dois dispositivos chegam juntos. Mantém os originais e os vínculos', async () => {
  const { pedir, objetos, mudar } = montar('inventor')
  const texto = criar('Texto', [], { imagem: desenho.id, texto: 'Meu desenho' })
  const outras = { arquivos: [texto], pastas: ['B'] }
  const caminho = (f: string) =>
    `meu-computador/v1/${process.env.RAILWAY_ENVIRONMENT_ID ?? 'local'}/kids/${aluno.id}/${f}.json.gz`
  for (const [f, d] of [
    ['faisca', disco],
    ['explorador', outras],
  ] as const)
    objetos.set(caminho(f), { versao: '"abc"', bytes: gzipSync(JSON.stringify(d)) })
  const originais = new Map(objetos)
  const leituras = await Promise.all([pedir(), pedir()])
  const junto = { arquivos: [desenho, texto], pastas: ['A', 'B'] }
  for (const r of leituras) expect(await r.json()).toEqual(junto)
  expect(objetos.size).toBe(3)
  mudar('faisca')
  const reduzido = await pedir()
  expect(await reduzido.json()).toEqual({ ...disco, pastas: junto.pastas })
  const tag = reduzido.headers.get('x-sz-revisao')!
  expect((await pedir(junto, tag)).status).toBe(422)
  expect(
    (await pedir({ arquivos: [{ ...desenho, id: texto.id }, desenho], pastas: junto.pastas }, tag))
      .status,
  ).toBe(422)
  const editado = { ...desenho, nome: 'Arte revisada' }
  expect((await pedir({ arquivos: [editado], pastas: junto.pastas }, tag)).status).toBe(204)
  mudar('realizador')
  expect(await (await pedir()).json()).toEqual({ ...junto, arquivos: [editado, texto] })
  for (const [k, v] of originais) expect(objetos.get(k)).toEqual(v)
})
test('Uma falha em origem antiga impede consolidar só parte do acervo', async () => {
  const { pedir, objetos } = montar('explorador')
  objetos.set(
    `meu-computador/v1/${process.env.RAILWAY_ENVIRONMENT_ID ?? 'local'}/kids/${aluno.id}/faisca.json.gz`,
    { versao: '"abc"', bytes: Buffer.from('interrompido') },
  )
  expect((await pedir()).status).toBe(503)
  expect((await pedir(disco)).status).toBe(503)
  expect(objetos.size).toBe(1)
})

test('Realizador preserva o conteúdo rico, as versões e os arquivos antigos ao sincronizar', async () => {
  const { pedir } = montar()
  const pasta = crypto.randomUUID()
  const html = '<p><strong>Pesquisa</strong></p>'
  const folhas: Folha[] = [
    { name: 'Dados', rows: [['20'], ['15'], ['=SOMA(A1:A2)']], format: { A3: { bold: true } } },
    { name: 'Notas', rows: [], format: {} },
  ]
  const quadros = [
    { title: 'Pesquisa', body: 'Resultado', image: '', notes: 'Ler os dados', layout: 1, theme: 2 },
  ]
  let local: Disco = gravarItem(disco, {
    id: pasta,
    name: 'Projetos',
    parent: '',
    type: 3,
    time: 1,
    data: null,
    versions: [],
  })
  for (const tipo of ['Texto', 'Planilha', 'Slides'] as const) {
    const arquivo = item(criar(tipo, []))
    const data = tipo === 'Texto' ? html : tipo === 'Planilha' ? folhas : quadros
    local = gravarItem(local, {
      ...arquivo,
      parent: pasta,
      star: true,
      data,
      plain: 'Pesquisa',
      versions: [{ time: 2, data }],
    })
  }
  expect((await pedir(local)).status).toBe(204)
  const salvo: Disco = await (await pedir()).json()
  expect(salvo).toEqual(JSON.parse(JSON.stringify(local)))
  const lidos = listar(salvo)
  expect(lidos.find((f) => f.id === pasta)?.name).toBe('Projetos')
  expect(lidos.find((f) => f.type === 1)?.versions[0]?.data).toEqual(folhas)
  expect(salvo.arquivos.find((f) => f.tipo === 'Slides')?.dados.paginas?.[0]?.notas).toBe(
    'Ler os dados',
  )
  expect(salvo.arquivos.find((f) => f.tipo === 'Desenho')).toEqual(desenho)
})

test('Referências de planilhas antigas acompanham a numeração nova, sem mudar o original', () => {
  const grade = [['Preço'], ['10'], ['20'], ['=MÉDIA(A1:A2)']]
  const doc = item(criar('Planilha', [], { grade }))
  expect(doc.data).toEqual([
    { name: 'Página 1', rows: [['Preço'], ['10'], ['20'], ['=MÉDIA(A2:A3)']], format: {} },
  ])
  expect(grade[3]).toEqual(['=MÉDIA(A1:A2)'])
})

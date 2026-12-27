import { describe, expect, test } from 'bun:test'
import { CURSOS } from '../faixa-explorador-cena-viva'
import { CLIPES as FAISCA } from '../faixa-faisca-cena-viva-videos'
import { type Batida, BLOCOS, type Bloco, FUNCAO, GAVETAS, type Gaveta, type Parte } from './gestos'
import { FALAS } from './index'

/**
 * A receita para explicar um bloco (DIRETRIZES-PEDAGOGICAS.md). Ela existe porque os primeiros roteiros da
 * trilha só davam nome às coisas ("ponho o Ao tocar"), e uma criança de 7 anos que nunca programou não sabia
 * onde tocar, o que o bloco era nem o que tinha acontecido.
 */
const VEZ = 'Agora é a sua vez!'
const batida = (p: Parte): p is Batida => typeof p !== 'string'
const palavras = (texto: string) => texto.split(/\s+/).filter(Boolean).length
const fala = (partes: readonly Parte[]) =>
  partes
    .map((p) => (batida(p) ? p.diz : p))
    .filter((t) => !t.startsWith('['))
    .join(' ')
const blocoDe = (b: Batida) =>
  (Object.keys(BLOCOS) as Bloco[]).find((nome) =>
    b.imagem.startsWith(`A mão toca no bloco ${nome}. `),
  )!
const gavetaDe = (b: Batida) => b.alvo!.replace('gaveta-', '') as Gaveta

const PARTES = FALAS.flatMap(({ slug, clipes }) =>
  clipes.map((clipe, i) => {
    const corte = clipe.partes.findIndex((p) => batida(p) && p.diz === VEZ)
    return {
      nome: `${slug} p0${i + 1} ${clipe.titulo}`,
      slug,
      titulo: clipe.titulo,
      partes: clipe.partes,
      metades:
        corte < 0 ? [clipe.partes] : [clipe.partes.slice(0, corte), clipe.partes.slice(corte)],
      montagem: corte >= 0,
    }
  }),
)
const poe = (partes: readonly Parte[]) =>
  partes.filter(batida).filter((b) => b.funcao === FUNCAO.toca)

describe('a receita para explicar um bloco', () => {
  test('cada bloco sai de uma gaveta aberta, dita pela cor e pela figura, na demonstração e na vez da criança', () => {
    const faltas: string[] = []
    for (const { nome, metades } of PARTES)
      for (const [m, metade] of metades.entries()) {
        let aberta: Gaveta | null = null
        const ditas = new Set<Gaveta>()
        for (const b of metade.filter(batida)) {
          if (b.funcao === FUNCAO.abre) {
            aberta = gavetaDe(b)
            const { cor, figura } = GAVETAS[aberta]
            if (!(b.diz.includes('gaveta') && b.diz.includes(cor)))
              faltas.push(`${nome} (${m + 1}): sem a cor em “${b.diz}”`)
            if (!ditas.has(aberta) && !b.diz.includes(figura))
              faltas.push(`${nome} (${m + 1}): sem a figura da gaveta em “${b.diz}”`)
            ditas.add(aberta)
          }
          if (b.funcao === FUNCAO.toca && BLOCOS[blocoDe(b)].gaveta !== aberta)
            faltas.push(
              `${nome} (${m + 1}): “${b.diz}” sem abrir a gaveta ${BLOCOS[blocoDe(b)].gaveta}`,
            )
        }
      }
    expect(faltas).toEqual([])
  })

  test('o nome e o desenho do bloco são ditos nas duas metades', () => {
    const faltas: string[] = []
    for (const { nome, metades } of PARTES)
      for (const [m, metade] of metades.entries()) {
        const dita = fala(metade)
        for (const b of poe(metade)) {
          const bloco = blocoDe(b)
          // O ícone do Andar mostra duas pegadas. "Pezinhos" também identifica o próprio desenho.
          const descricao = bloco === 'Andar' ? dita.replace(/\bpezinhos\b/g, 'pegadas') : dita
          for (const palavra of [bloco, BLOCOS[bloco].figura])
            if (!descricao.includes(palavra))
              faltas.push(`${nome} (${m + 1}): ${bloco} sem “${palavra}”`)
        }
      }
    expect(faltas).toEqual([])
  })

  test('a criança monta os mesmos blocos que viu, na mesma ordem', () => {
    for (const { nome, metades, montagem } of PARTES) {
      if (
        !montagem ||
        CURSOS.some((c) => c.passos.at(-1)!.titulo === nome.replace(/^\S+ p0\d /, ''))
      )
        continue
      const [mostrou, vez] = metades.map((metade) => poe(metade).map(blocoDe))
      expect({ nome, vez }).toEqual({ nome, vez: mostrou })
    }
  })

  test('na primeira vez, a fala diz o que o bloco faz; e cada parte traz no máximo um bloco novo', () => {
    const vistos = new Set<Bloco>()
    const faltas: string[] = []
    for (const { nome, metades } of PARTES) {
      const demonstracao = metades[0]!
      const novos = [...new Set(poe(demonstracao).map(blocoDe))].filter((b) => !vistos.has(b))
      for (const b of novos) vistos.add(b)
      // O primeiro programa da trilha precisa de um "quando" e de uma ação para alguma coisa acontecer.
      if (novos.length > (vistos.size === 2 ? 2 : 1)) faltas.push(`${nome}: ${novos.join(', ')}`)
      const explica = demonstracao.filter(batida).filter((b) => b.funcao === FUNCAO.faz).length
      if (explica < novos.length) faltas.push(`${nome}: não diz o que faz ${novos.join(', ')}`)
    }
    expect(faltas).toEqual([])
  })
})

describe('a fala, a seta e o movimento dizem a mesma direção', () => {
  const DIRECOES = /para (cima|baixo|a direita|a esquerda)/g
  test('cada passo tem uma direção só, e a imagem mostra a mesma', () => {
    const faltas: string[] = []
    for (const { nome, partes } of PARTES)
      for (const b of partes.filter(batida)) {
        const ditas = [...new Set([...b.diz.matchAll(DIRECOES)].map(([, d]) => d!))]
        if (ditas.length > 1) faltas.push(`${nome}: duas direções em “${b.diz}”`)
        const vistas = [...new Set([...b.imagem.matchAll(DIRECOES)].map(([, d]) => d!))]
        if (ditas.length === 1 && vistas.length && !vistas.includes(ditas[0]!))
          faltas.push(`${nome}: “${b.diz}” e a imagem vai para ${vistas.join(', ')}`)
      }
    expect(faltas).toEqual([])
  })

  test('no palco 2D ninguém anda “para o lado” nem “para a frente”', () => {
    const ruins = PARTES.filter(({ slug }) => CURSOS.find((c) => c.slug === slug)!.palco === '2d')
      .flatMap(({ nome, partes }) => partes.filter(batida).map((b) => ({ nome, diz: b.diz })))
      .filter(({ diz }) => /para o lado|para a frente|para trás/i.test(diz))
    expect(ruins).toEqual([])
  })
})

test('nenhuma parte de montar explica menos que a da Faísca', () => {
  const daFaisca = FAISCA.filter((c) => c.fala.includes(VEZ))
    .map((c) => palavras(c.fala.replace(/\[[^\]]+\]/g, '')))
    .sort((a, b) => a - b)
  const meio = daFaisca[Math.floor(daFaisca.length / 2)]!
  const curtas = PARTES.filter((p) => p.montagem)
    .map(({ nome, partes }) => ({ nome, palavras: palavras(fala(partes)) }))
    .filter((p) => p.palavras < meio)
  expect({ meio, curtas }).toEqual({ meio, curtas: [] })
})

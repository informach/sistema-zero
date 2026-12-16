import { describe, expect, it } from 'bun:test'
import type { ProjectAsset } from '#core'
import {
  bytesDoDataUrl,
  combinaComABusca,
  contarTipos,
  dataCurta,
  detalheDoDesenho,
  estadoDoItem,
  itemDaCriacao,
  itemDaEquipe,
  itemDoDesenho,
  nomeLegivel,
  noProjeto,
  novoNaGaleria,
  ordenar,
  passaNoUso,
  tamanhoDoDesenho,
  tamanhoDoProjeto,
  tamanhoLegivel,
  UM_DIA_MS,
} from './trazerModel'

const asset = (over: Partial<ProjectAsset>): ProjectAsset =>
  ({
    id: 'a1',
    name: 'dragao-verde',
    kind: 'image',
    dataUrl: 'data:image/png;base64,AAAA',
    source: 'library',
    ...over,
  }) as ProjectAsset

describe('trazerModel', () => {
  it('nome legível troca hífen e sublinhado por espaço', () => {
    expect(nomeLegivel('dragao-verde_2')).toBe('dragao verde 2')
    expect(nomeLegivel('---')).toBe('---')
  })

  it('a busca ignora acento, caixa e hífen, em vários campos', () => {
    expect(combinaComABusca(['céu-de-tarde'], 'CEU tarde')).toBe(true)
    expect(combinaComABusca(['nave'], 'ceu')).toBe(false)
    expect(combinaComABusca(['nave', 'Ana'], 'ana')).toBe(true)
    expect(combinaComABusca(['nave'], '   ')).toBe(true)
  })

  it('ordena por novos, antigos e nome (sem mexer na lista de entrada)', () => {
    const lista = [
      { name: 'b-arvore', updatedAt: 1 },
      { name: 'a-casa', updatedAt: 3 },
      { name: 'c-dado', updatedAt: 2 },
    ]
    expect(ordenar(lista, 'novos').map((i) => i.name)).toEqual(['a-casa', 'c-dado', 'b-arvore'])
    expect(ordenar(lista, 'antigos').map((i) => i.name)).toEqual(['b-arvore', 'c-dado', 'a-casa'])
    expect(ordenar(lista, 'nome').map((i) => i.name)).toEqual(['a-casa', 'b-arvore', 'c-dado'])
    expect(lista[0]?.name).toBe('b-arvore')
  })

  it('conta os tipos para as fichas', () => {
    const contagem = contarTipos(['personagem', 'cenario', 'personagem'] as const, (t) => t)
    expect(contagem.get('personagem')).toBe(2)
    expect(contagem.get('cenario')).toBe(1)
  })

  it('"mudou" só com libRevision e a galeria mais nova; sem revisão, só "no projeto"', () => {
    const semRevisao = [asset({ libId: 'personal:d1' })]
    const antiga = [asset({ libId: 'personal:d1', libRevision: 5 })]
    expect(noProjeto({ id: 'd1', updatedAt: 9 }, [])).toBe('fora')
    expect(noProjeto({ id: 'd1', updatedAt: 9 }, semRevisao)).toBe('no-projeto')
    expect(noProjeto({ id: 'd1', updatedAt: 9 }, antiga)).toBe('mudou')
    expect(noProjeto({ id: 'd1', updatedAt: 5 }, antiga)).toBe('no-projeto')
  })

  it('"Novo" é de fora do jogo e das últimas 24 horas', () => {
    const agora = 10 * UM_DIA_MS
    expect(novoNaGaleria(agora - 1000, 'fora', agora)).toBe(true)
    expect(novoNaGaleria(agora - UM_DIA_MS, 'fora', agora)).toBe(false)
    expect(novoNaGaleria(agora - 1000, 'no-projeto', agora)).toBe(false)
    expect(novoNaGaleria(undefined, 'fora', agora)).toBe(false)
    expect(novoNaGaleria(agora + 5000, 'fora', agora)).toBe(false)
  })

  it('mede o data URL em bytes (base64 e texto) e escreve o tamanho', () => {
    expect(bytesDoDataUrl('data:image/png;base64,AAAA')).toBe(3)
    expect(bytesDoDataUrl('data:image/png;base64,AAA=')).toBe(2)
    expect(bytesDoDataUrl('data:image/svg+xml,%3Csvg%3E')).toBe(5)
    expect(tamanhoLegivel(6200)).toBe('6 KB')
    expect(tamanhoLegivel(3_100_000)).toBe('3,1 MB')
    expect(tamanhoLegivel(300)).toBe('1 KB')
  })

  it('data curta: hoje com hora, ontem, dia/mês e o ano quando é outro', () => {
    const agora = new Date(2026, 11, 16, 15, 0).getTime()
    expect(dataCurta(new Date(2026, 11, 16, 14, 2).getTime(), agora)).toBe('hoje, 14:02')
    expect(dataCurta(new Date(2026, 11, 15, 9, 0).getTime(), agora)).toBe('ontem')
    expect(dataCurta(new Date(2026, 11, 12).getTime(), agora)).toBe('12/12')
    expect(dataCurta(new Date(2025, 0, 3).getTime(), agora)).toBe('03/01/2025')
  })

  it('detalhes e tamanhos do desenho saem dos campos opcionais da galeria', () => {
    const base = { id: 'd', name: 'x', style: 'pixel' as const, updatedAt: 1, thumbDataUrl: null }
    expect(detalheDoDesenho({ ...base, role: 'sprite', frames: 4 })).toBe('4 quadros')
    expect(detalheDoDesenho({ ...base, role: 'tileset', tiles: 24 })).toBe('24 peças')
    expect(detalheDoDesenho({ ...base, role: 'tilemap', cols: 40, rows: 22 })).toBe('40 × 22')
    expect(detalheDoDesenho({ ...base, role: 'background', width: 1180, height: 600 })).toBe(
      '1180 × 600',
    )
    expect(detalheDoDesenho({ ...base, role: 'sprite' })).toBeNull()
    expect(tamanhoDoDesenho({ ...base, role: 'sprite', width: 64, height: 64 })).toBe(
      '64 × 64 cada',
    )
    expect(tamanhoDoDesenho({ ...base, role: 'tilemap', cols: 40, rows: 22 })).toBe('40 × 22 peças')
  })

  it('o filtro "Usado em" só conhece o jogo aberto', () => {
    expect(passaNoUso('fora', 'qualquer')).toBe(true)
    expect(passaNoUso('fora', 'este')).toBe(false)
    expect(passaNoUso('mudou', 'este')).toBe(true)
    expect(passaNoUso('no-projeto', 'nenhum')).toBe(false)
  })

  it('cartões das três fontes e o estado de cada um', () => {
    const d = itemDoDesenho({
      id: 'd1',
      name: 'dragao',
      role: 'sprite',
      style: 'pixel',
      updatedAt: 9,
      thumbDataUrl: null,
      frames: 2,
    })
    expect(d).toMatchObject({
      key: 'pinta:d1',
      tipo: 'personagem',
      pixel: true,
      detalhe: '2 quadros',
    })
    const m = itemDaCriacao({
      id: 'm1',
      name: 'nave',
      kind: 'model',
      updatedAt: 1,
      thumbDataUrl: null,
      bytes: 41_000,
    })
    expect(m).toMatchObject({ tipo: 'modelo', detalhe: '41 KB' })
    const e = itemDaEquipe({
      id: 'e1',
      name: 'arvore',
      kind: 'drawing',
      thumbDataUrl: null,
      byName: 'Ana',
      missionTitle: 'Floresta',
    })
    expect(e).toMatchObject({ fonte: 'equipe', tipo: 'desenho', libId: undefined, byName: 'Ana' })
    expect(estadoDoItem(e, [asset({ libId: 'personal:e1' })])).toBe('fora')
    expect(estadoDoItem(d, [asset({ libId: 'personal:d1', libRevision: 1 })])).toBe('mudou')
  })

  it('soma o tamanho do projeto pela medida dada', () => {
    expect(tamanhoDoProjeto([asset({}), asset({ id: 'a2' })], () => 10)).toBe(20)
  })
})

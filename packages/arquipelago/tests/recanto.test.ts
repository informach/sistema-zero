import { expect, test } from 'bun:test'
import {
  type RascunhoRecanto,
  RecantoSchema,
  tarefaDoRecanto,
} from '@sistemazero/arquipelago-contracts/recanto'
import type { Estado, Faixa } from '../src/aventura/contratos'
import { locaisDaAventura } from '../src/aventura/ilhas/geografia'
import { atlas } from '../src/aventura/patio/atlas'
import {
  encontro,
  ganchos,
  nomeDoRecanto,
  pontoDoRecanto,
  vistasDoRecanto,
} from '../src/aventura/recanto/planta'
import { prepararRecanto } from '../src/aventura/recanto/sessao'

function sessao(faixa: Faixa) {
  const estado = {} as Estado
  const pessoa = { ...encontro }
  const dialogo = {
    open: false,
    dataset: { painel: '' },
    close() {
      this.open = false
    },
  }
  let aceita = true
  const recanto = prepararRecanto({
    estado,
    faixa,
    pessoa,
    leitura: false,
    dlg: dialogo as unknown as HTMLDialogElement,
    podeJogar: () => true,
    modal(painel) {
      dialogo.dataset.painel = painel
      dialogo.open = true
    },
    salvar: () => aceita,
    toast() {},
    redesenhar() {},
    reduzir: () => true,
  })
  return {
    estado,
    pessoa,
    dialogo,
    comando: (v: string) => recanto.comando('recanto', v),
    recusarSalvamento() {
      aceita = false
    },
    aceitarSalvamento() {
      aceita = true
    },
  }
}

test('o mapa mantém os índices do Pátio e do Recanto mesmo com a arte do Pátio ausente', () => {
  expect(locaisDaAventura[0]![16]).toBeUndefined()
  expect(atlas.locais[0]![16]?.[0]).toBe('Pátio do Sol')
  expect(atlas.locais[0]![pontoDoRecanto]?.[0]).toBe(nomeDoRecanto)
  expect(locaisDaAventura[0]![pontoDoRecanto]?.[0]).toBe(nomeDoRecanto)
})

for (const faixa of Object.keys(tarefaDoRecanto) as Faixa[]) {
  test('Luzes do Mirante valida a montagem e as vistas de ' + faixa, () => {
    const { estado, pessoa, dialogo, comando } = sessao(faixa)
    const tarefa = tarefaDoRecanto[faixa]
    comando('comecar')
    expect(estado.recanto).toBeUndefined()
    comando('conversar')
    comando('comecar')
    expect(dialogo.open).toBe(false)
    comando('luz-curva')
    expect(estado.recanto?.rascunho?.luzes).toEqual(faixa === 'inventor' ? ['sombra'] : [])
    Object.assign(pessoa, vistasDoRecanto[tarefa.vistas[0]])
    comando('ver-' + tarefa.vistas[0])
    expect(estado.recanto?.rascunho?.vistas).toEqual([])
    if (faixa === 'inventor') {
      Object.assign(pessoa, ganchos.sombra)
      comando('luz-sombra')
    }
    for (const id of tarefa.luzes) {
      Object.assign(pessoa, ganchos[id])
      comando('luz-' + id)
    }
    expect(estado.recanto?.rascunho?.luzes).toEqual([...tarefa.luzes])
    for (const lado of tarefa.vistas) {
      Object.assign(pessoa, vistasDoRecanto[lado])
      comando('ver-' + lado)
      comando('ver-' + lado)
    }
    expect(estado.recanto?.rascunho?.vistas).toEqual([...tarefa.vistas])
    Object.assign(pessoa, encontro)
    comando('conversar')
    comando('guardar')
    expect(estado.recanto?.rascunho).toBeUndefined()
    expect(estado.recanto?.entrega).toMatchObject({
      faixa,
      luzes: [...tarefa.luzes],
      vistas: [...tarefa.vistas],
    })
    expect(RecantoSchema.safeParse(estado.recanto).success).toBe(true)
  })
}

test('o serviço reprova uma entrega que simula a conferência com luzes erradas ou lado ausente', () => {
  const incompleta: RascunhoRecanto = {
    faixa: 'inventor',
    luzes: ['curva', 'retorno'],
    vistas: ['mirante'],
  }
  expect(RecantoSchema.safeParse({ versao: 1, entrega: incompleta }).success).toBe(false)
  expect(
    RecantoSchema.safeParse({
      versao: 1,
      entrega: { ...incompleta, luzes: ['curva', 'sombra'], vistas: ['mirante', 'moinho'] },
    }).success,
  ).toBe(false)
  expect(
    RecantoSchema.safeParse({
      versao: 1,
      entrega: { ...incompleta, luzes: ['curva', 'curva'], vistas: ['mirante', 'moinho'] },
    }).success,
  ).toBe(false)
})

test('recusar um salvamento mantém o último registro e alterar uma luz invalida a verificação', () => {
  const { estado, pessoa, comando, recusarSalvamento, aceitarSalvamento } = sessao('faisca')
  comando('conversar')
  comando('comecar')
  Object.assign(pessoa, ganchos.curva)
  recusarSalvamento()
  comando('luz-curva')
  expect(estado.recanto?.rascunho?.luzes).toEqual([])
  aceitarSalvamento()
  comando('luz-curva')
  Object.assign(pessoa, vistasDoRecanto.mirante)
  comando('ver-mirante')
  expect(estado.recanto?.rascunho?.vistas).toEqual(['mirante'])
  Object.assign(pessoa, ganchos.curva)
  comando('luz-curva')
  expect(estado.recanto?.rascunho).toMatchObject({ luzes: [], vistas: [] })
})

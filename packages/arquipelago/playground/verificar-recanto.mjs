import assert from 'node:assert/strict'
import { tarefaDoRecanto } from '@sistemazero/arquipelago-contracts/recanto'
import {
  chegada,
  encontro,
  ganchos,
  ramalDoRecanto,
  vistasDoRecanto,
} from '../src/aventura/recanto/planta.ts'

export async function verificarRecanto(p, seq, foto, faixa) {
  const tarefa = tarefaDoRecanto[faixa]
  const naTela = (id) => p.locator('#dial [data-id="recanto:' + id + '"]')
  const noDialogo = (id) => p.locator('dialog[open] [data-id="recanto:' + id + '"]')
  const guardar = () => p.evaluate(() => dados()?.recanto)
  console.log('Recanto: mapa', faixa)
  await seq('map mapTab:0')
  const item = p.locator('[data-id="place:17"]')
  await item.getByText(/Recanto do Mirante/).waitFor()
  assert.equal(await item.isEnabled(), true)
  await foto('mapa-' + faixa)
  await item.click()
  console.log('Recanto: entrada pelo mapa')
  await naTela('conversar').waitFor()
  await foto('recanto-' + faixa)
  console.log('Recanto: conversa disponível')
  await seq('missoes explorarMissoes')
  await p.locator('dialog[open] [data-id="objetivo:luzesMirante"]').waitFor()
  await seq('close')
  console.log('Recanto: conversa')
  await naTela('conversar').click()
  await noDialogo('comecar').click()
  await p.waitForFunction((f) => dados()?.recanto?.rascunho?.faixa === f, faixa)
  assert.equal((await guardar()).entrega, undefined)

  // O ponto inicial é injetado no salvamento sintético. Toda ação usa o HUD e o cliente normal.
  async function em(local, yaw = 0) {
    await p.evaluate(
      async ({ x, z, yaw, faixa }) => {
        dados().pos = [x, z, yaw]
        await start(faixa)
      },
      { ...local, yaw, faixa },
    )
    await p.locator('#load').waitFor({ state: 'detached', timeout: 120000 })
  }
  // Invocar um botão local fora do alcance não deve alterar o progresso.
  await p.locator('#dial').evaluate((dial) => {
    const b = document.createElement('button')
    b.dataset.id = 'recanto:luz-curva'
    dial.append(b)
    b.click()
    b.remove()
  })
  assert.deepEqual((await guardar()).rascunho.luzes, faixa === 'inventor' ? ['sombra'] : [])

  if (faixa === 'inventor') {
    await em(ganchos.sombra)
    await naTela('luz-sombra').click()
    await p.waitForFunction(() => dados()?.recanto?.rascunho?.luzes.length === 0)
  }
  for (const id of tarefa.luzes) {
    console.log('Recanto: luz', id)
    await em(ganchos[id])
    await naTela('luz-' + id).click()
    await p.waitForFunction((nome) => dados()?.recanto?.rascunho?.luzes.includes(nome), id)
  }
  for (const lado of tarefa.vistas) {
    console.log('Recanto: conferência', lado)
    await em(vistasDoRecanto[lado], lado === 'mirante' ? Math.PI : 0)
    await naTela('ver-' + lado).waitFor()
    await foto('chegada-' + lado + '-' + faixa, 500)
    await naTela('ver-' + lado).click()
    await p.waitForFunction((nome) => dados()?.recanto?.rascunho?.vistas.includes(nome), lado)
  }
  await em(chegada, Math.PI / 2)
  console.log('Recanto: conversa')
  await naTela('conversar').click()
  await noDialogo('guardar').click()
  await p.waitForFunction(() => !!dados()?.recanto?.entrega)
  assert.deepEqual((await guardar()).entrega.vistas, [...tarefa.vistas])
  assert.equal((await guardar()).rascunho, undefined)
  await p
    .locator('dialog[open]')
    .getByText('A Lia conferiu os pontos de chegada.', { exact: false })
    .waitFor()
  await foto('diario-' + faixa)
  await seq('close')

  if (process.env.PERCURSO) {
    // Percurso jogado. O teclado avança o passo de física do cliente, sem redefinir
    // a posição entre os pontos de entrada, curva, recuo e saída.
    await em(vistasDoRecanto.mirante, 0)
    const fotoChegada = process.env.VIS ? foto : async () => {}
    const passo = p.getByText('+1 passo', { exact: true })
    await p.getByText('Pausar', { exact: true }).first().click()
    const coletar = async () => {
      const baixando = p.waitForEvent('download')
      await p.getByText('Exportar', { exact: true }).first().click()
      return JSON.parse(
        await (await import('node:fs/promises')).readFile(await (await baixando).path(), 'utf8'),
      ).registros.at(-1)
    }
    const avancar = async (n) =>
      passo.evaluate(async (b, n) => {
        for (let i = 0; i < n; i++) {
          b.click()
          await new Promise((ok) => requestAnimationFrame(ok))
        }
      }, n)
    await avancar(3)
    const chegar = async ([x, z]) => {
      for (let tentativa = 0; tentativa < 18; tentativa++) {
        const {
          p: [px, , pz],
        } = await coletar()
        const dx = x - px,
          dz = z - pz
        if (Math.hypot(dx, dz) < 1.05) return
        // Com yaw=0, W/S variam Z e A/D variam X. Prioriza o eixo de maior distância.
        const emX = Math.abs(dx) > Math.abs(dz)
        const delta = emX ? dx : dz
        const tecla = emX ? (dx > 0 ? 'd' : 'a') : dz > 0 ? 's' : 'w'
        await p.keyboard.down(tecla)
        try {
          await avancar(Math.min(35, 4 + Math.floor(Math.abs(delta) * 10)))
        } finally {
          await p.keyboard.up(tecla)
        }
        await avancar(8)
      }
      const ultimo = await coletar()
      throw Error('O avatar não chegou ao ponto ' + [x, z] + ' a partir de ' + ultimo.p)
    }
    const rota = [...ramalDoRecanto.pontos]
    for (const pontos of [rota, rota.toReversed()]) {
      for (const q of pontos) await chegar(q)
      await fotoChegada((pontos === rota ? 'ida-' : 'volta-') + faixa)
    }
    await chegar([encontro.x, encontro.z])
    console.log('OK ramal caminhado nos dois sentidos', faixa)
  }
  console.log('OK Recanto e registro no Diário', faixa)
}

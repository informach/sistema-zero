import assert from 'node:assert/strict'
import {
  condicoes,
  iniciarRascunho,
  quantidade,
  rumoDoVento,
  sinalDeNico,
} from '@sistemazero/arquipelago-contracts/correspondencia'

export async function verificarCorrespondencia(p, seq, foto, faixa, reversao) {
  const abrir = async (id) => {
    const entrada = p.locator('#dial [data-id="oficinaNico:' + id + '"]')
    await entrada.waitFor({ timeout: 90000 })
    await entrada.click()
  }
  const botao = (id) => p.locator('dialog[open] [data-id="oficinaNico:' + id + '"]')
  const pressionar = (id) => (process.env.VIS ? botao(id).click() : seq('oficinaNico:' + id))
  const registro = () => p.evaluate(() => dados()?.correspondencia)
  const jogar = async (id, destino, manter) => {
    await seq('map place:' + destino)
    await p.locator('#dial [data-id="oficinaNico:' + id + '"]').waitFor()
    await abrir(id)
    await foto(faixa + '-' + id + '-inicio')
    await pressionar('pista')
    await pressionar('pista')
    await pressionar('placa-0')
    await pressionar('desfazer')
    await pressionar('reiniciar')
    // Testar a posição inicial e mostrar o erro sem concluir a atividade.
    await pressionar('testar')
    await p.locator('dialog[open]').waitFor({ state: 'hidden' })
    await p.waitForFunction((k) => !!dados()?.correspondencia?.[k]?.primeira, id)
    assert.equal((await registro())[id].entrega, undefined)
    if (manter) {
      await abrir(id)
      await pressionar('placa-0')
      await seq('close')
      await p.waitForFunction(
        (k) => dados()?.correspondencia?.[k]?.rascunho?.placas[0][0] === 2,
        id,
      )
      await p.evaluate((f) => start(f), faixa)
      await p.locator('#load').waitFor({ state: 'detached' })
      await abrir(id)
      assert.match(await botao('placa-0').textContent(), /Direita/)
      await seq('close')
    }
    await abrir(id)
    await pressionar('reiniciar')
    for (let i = 0; i < condicoes(id, faixa); i++) {
      const n = quantidade(faixa)
      const valores = iniciarRascunho(id, faixa).placas[i]
      const alvo = id === 'vento' ? rumoDoVento(faixa, i) : sinalDeNico
      for (let j = 0; j < n; j++) {
        for (let k = 0; k < (alvo[j] + 3 - valores[j]) % 3; k++) await seq('oficinaNico:placa-' + j)
      }
      await pressionar('testar')
      await p.locator('dialog[open]').waitFor({ state: 'hidden' })
      await foto(faixa + '-' + id + '-teste-' + i)
      await abrir(id)
    }
    await pressionar('guardar')
    await p.waitForFunction((k) => !!dados()?.correspondencia?.[k]?.entrega, id)
    assert.equal(await botao('guardar').count(), 0)
    await seq('close')
  }
  if (faixa === 'faisca') {
    await jogar('cais', 5, false)
    assert.equal((await registro()).vento, undefined)
    await jogar('vento', 4, false)
  } else {
    await jogar('vento', 4, faixa === 'construtor')
    assert.equal((await registro()).cais, undefined)
    await jogar('cais', 5, false)
  }
  await seq('book correspondenciaDiario')
  assert.equal(await p.getByText('Solução guardada', { exact: true }).count(), 2)
  await p.getByText('O desenho chegou ao Nico', { exact: true }).waitFor()
  await foto(faixa + '-diario')
  await seq('close map place:5')
  await p.locator('#dial [data-id=activity]').first().waitFor()
  assert.equal(await p.locator('#dial [data-id="oficinaNico:cais"]').count(), 1)
  if (reversao) {
    const salvo = await registro()
    await p.evaluate(([f, a]) => start(f, a), [faixa, reversao])
    await p.locator('#dial button').first().waitFor({ timeout: 90000 })
    await seq('map place:7')
    await p.waitForFunction(() => dados()?.pos?.[0] < -90)
    assert.deepEqual(await registro(), salvo)
    console.log('OK reversão com as duas entregas', faixa)
  }
  console.log('OK correspondência', faixa)
}

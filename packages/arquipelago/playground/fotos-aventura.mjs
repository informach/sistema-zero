// Apenas homologação local. O desenho WebGL tem de estar ligado para essas fotos.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { resolve } from 'node:path'
export async function poses(p, seq, faixa, pasta, modelo) {
  const pausar = p.getByText('Pausar', { exact: true })
  // A primeira compilação de shaders pode bloquear a fila de entrada no renderizador por software.
  await pausar.evaluate((b) => b.click(), undefined, { timeout: 180000 })
  const diretorio = resolve(pasta, faixa, modelo)
  fs.mkdirSync(diretorio, { recursive: true })
  const foto = async (nome, modo, acao, n = 15) => {
    await seq(acao)
    await p.getByText('+1 passo', { exact: true }).evaluate(async (botao, n) => {
      for (let i = 0; i < n; i++) {
        botao.click()
        await new Promise((ok) => requestAnimationFrame(ok))
      }
    }, n)
    const captura = p.waitForEvent('download', { timeout: 65000 })
    await p.getByText('Fotos da pose', { exact: true }).evaluate((b) => b.click())
    const arquivo = await captura
    const caminho = resolve(diretorio, nome + '.png')
    await arquivo.saveAs(caminho)
    assert.ok(
      arquivo.suggestedFilename().startsWith('pose-' + modelo + '-' + modo + '-'),
      arquivo.suggestedFilename(),
    )
    const png = fs.readFileSync(caminho)
    assert.equal(png.readUInt32BE(16), 3 * png.readUInt32BE(20))
    assert.ok(png.length > 3000)
    console.log('OK pose', faixa, modelo, nome, arquivo.suggestedFilename())
  }
  await foto('cama', 'móvel', 'cuidados usarMovel:0')
  await foto('sofa', 'móvel', 'levantar cuidados usarMovel:2')
  await foto('canoa', 'sail', 'levantar map place:5 activity')
  await foto('sela', 'carrossel', 'exitride map place:2 parque estacao:carrossel embarcar cavalo:0')
  await foto('salto', 'pulo', 'exitride parque estacao:pulo embarcar', 25)
  await foto('barco', 'barco', 'exitride parque estacao:barco embarcar')
  await foto('trono', 'trono', 'exitride map place:9 sala:patio castelo sala:real sentar')
  await foto('escada', 'escada', 'exitride castelo sala:escada subir', 30)
}

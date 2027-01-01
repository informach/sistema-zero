import assert from 'node:assert/strict'

// R10. Observe o upload real, inclusive no modo funcional que suprime draw calls.
// Uma viagem rápida não pode mascarar um envio tardio em máquinas mais potentes.
export async function observarTerrenos(p) {
  await p.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype
    const enviar = gl.texSubImage2D
    const vistos = new WeakSet()
    let mapas = 0
    let envios = 0
    let tardios = 0
    gl.texSubImage2D = function (...args) {
      const fonte = args.at(-1)
      if (
        this.canvas.id === 'view' &&
        fonte instanceof HTMLCanvasElement &&
        fonte.width === 3072 &&
        fonte.height === 3072
      ) {
        envios++
        if (!vistos.has(fonte)) mapas++
        vistos.add(fonte)
        if (!this.canvas.getRootNode().querySelector('#load')) tardios++
      }
      return enviar.apply(this, args)
    }
    window.finalizarTerrenos = () => {
      gl.texSubImage2D = enviar
      delete window.finalizarTerrenos
      return { mapas, envios, tardios }
    }
  })
  return async () => {
    const resultado = await p.evaluate(() => window.finalizarTerrenos())
    assert.deepEqual(resultado, { mapas: 2, envios: 2, tardios: 0 })
    console.log('OK R10', JSON.stringify(resultado))
  }
}

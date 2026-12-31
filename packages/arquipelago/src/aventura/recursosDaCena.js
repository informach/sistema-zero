// Ruídos curtos por contato. A distância efetivamente percorrida determina os passos.
export function efeitosLocais(signal) {
  let som,
    ativo = false,
    distancia = 0,
    ruido,
    ultimo = -1
  signal.addEventListener(
    'abort',
    () => {
      if (som) void som.close()
    },
    { once: true },
  )
  const retomar = () => {
    if (ativo && som && som.state !== 'running' && som.state !== 'closed' && !signal.aborted)
      void som.resume().catch(() => {
        ativo = false
      })
  }
  if (typeof document !== 'undefined') {
    document.addEventListener(
      'visibilitychange',
      () => {
        if (!document.hidden) retomar()
      },
      { signal },
    )
    document.addEventListener('pointerdown', retomar, { signal })
    document.addEventListener('keydown', retomar, { signal })
  }
  return {
    get ativo() {
      return ativo
    },
    alternar() {
      if (!globalThis.AudioContext) return false
      som ??= new AudioContext()
      if (!ruido) {
        ruido = som.createBuffer(1, Math.ceil(som.sampleRate * 0.21), som.sampleRate)
        const canal = ruido.getChannelData(0)
        for (let i = 0; i < canal.length; i++) canal[i] = Math.random() * 2 - 1
      }
      ativo = !ativo
      distancia = 0
      if (ativo) retomar()
      else void som.suspend().catch(() => {})
      return true
    },
    tocar(d, apoio, agua, transicao) {
      if (!ativo || som.state !== 'running') return
      distancia += apoio || agua ? d : 0
      if (!transicao && distancia < (agua ? 1.7 : 0.94)) return
      distancia = 0
      const inicio = som.currentTime
      if (!transicao && inicio - ultimo < 0.12) return
      ultimo = inicio
      const fonte = som.createBufferSource(),
        volume = som.createGain(),
        filtro = som.createBiquadFilter()
      fonte.buffer = ruido
      filtro.type = 'bandpass'
      filtro.frequency.value = agua || transicao ? 1320 : 305
      volume.gain.setValueAtTime(0, inicio)
      volume.gain.linearRampToValueAtTime(0.14, inicio + 0.009)
      volume.gain.exponentialRampToValueAtTime(0.0001, inicio + (agua || transicao ? 0.2 : 0.11))
      fonte.connect(filtro).connect(volume).connect(som.destination)
      fonte.start()
    },
  }
}
// No encerramento, o dono do avatar libera as peças. Em uma perda de
// contexto, elas continuam em cena e precisam descartar só os vínculos
// da GPU anterior, inclusive texturas de ossos e malhas compartilhadas.
export function liberarCena(scene, files, motivo = 'saida') {
  const descartar = new Set()
  scene.traverse((obj) => {
    if (obj.isSkinnedMesh) {
      if (motivo !== 'contexto-perdido') return
      if (obj.skeleton) descartar.add(obj.skeleton)
    }
    if (obj.geometry) descartar.add(obj.geometry)
    if (obj.material)
      for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        descartar.add(m)
        for (const valor of Object.values(m)) if (valor?.isTexture) descartar.add(valor)
      }
    if (obj.isInstancedMesh) obj.dispose()
  })
  for (const f of Object.values(files)) for (const geom of f.frames) descartar.add(geom)
  for (const recurso of descartar) recurso.dispose()
}

import { gameDocument, levelNames } from '../../src/components/kids/construtor/matematica/tela'

// O mesmo documento isolado da biblioteca. O tamanho aqui é a área livre depois das barras.
const quadro = document.createElement('iframe')
quadro.sandbox = 'allow-scripts'
quadro.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0'
document.body.append(quadro)
window.niveis = Object.keys(levelNames)
window.abrir = async (nivel) => {
  const canal = new MessageChannel()
  window.envios = []
  canal.port1.onmessage = ({ data }) => {
    if (data.type === 'submit') window.envios.push(data.answer)
  }
  window.falhar = () => canal.port1.postMessage({ error: true })
  window.quase = () =>
    canal.port1.postMessage({ passed: false, feedback: 'Observe os dois lados.' })
  quadro.onload = () => {
    quadro.contentWindow.postMessage(
      { jogo: 1, progress: null, stored: true, narracao: false, completed: [], labs: [] },
      '*',
      [canal.port2],
    )
  }
  quadro.srcdoc = await gameDocument(new AbortController().signal, nivel)
}

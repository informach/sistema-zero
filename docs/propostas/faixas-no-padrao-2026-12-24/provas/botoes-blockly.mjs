/** Prova: os botões grandes da proposta (centralizar, aumentar, diminuir, lixeira) nos controles NATIVOS do Blockly 12.5.1, o do app.
    Nada é desenhado por cima: o Blockly continua dono da posição, do toque, do zoom, da tampa e da lixeira que devolve o bloco.
      node provas/botoes-blockly.mjs <pasta das fotos> */
import { readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { ico } from '../gen/t9-kit.mjs'
const R = resolve(import.meta.dirname, '../../../..'), req = createRequire(resolve(R, 'packages/studio/package.json')), { chromium } = req('@playwright/test')
const B = realpathSync(resolve(R, 'packages/studio/node_modules/blockly')), S = process.argv[2] ?? '.'
const D = Object.fromEntries(['mira', 'lupaMais', 'lupaMenos', 'trash-2'].map((k) => [k, ico(k, 24).replace(/^<svg[^>]*>|<\/svg>$/g, '')]))
/* O que entra no app: em blockly/workspaceControls.ts, no lugar de dressZoomButtons. T = lado do botão da faixa. */
const veste = (ws, T, D) => {
  const NS = 'http://www.w3.org/2000/svg', z = ws.zoomControls_, t = ws.trashcan
  const face = (g, d, w, h, x = 0, y = 0) => { const f = document.createElementNS(NS, 'g'); f.setAttribute('class', 'sz-botao'); f.setAttribute('transform', `translate(${x},${y})`)
    f.innerHTML = `<rect class="degrau" x="0" y="4" width="${w}" height="${h}" rx="16"/><rect class="cara" width="${w}" height="${h}" rx="16"/><g class="sinal" transform="translate(${(w - 26) / 2},${(h - 26) / 2}) scale(${26 / 24})">${d}</g>`; g.append(f) }
  // Zoom e centralizar: as medidas são campos da própria instância. O Blockly posiciona com elas.
  z.WIDTH = z.HEIGHT = T; z.SMALL_SPACING = z.LARGE_SPACING = 9
  face(z.zoomResetGroup, D.mira, T, T); face(z.zoomInGroup, D.lupaMais, T, T); face(z.zoomOutGroup, D.lupaMenos, T, T)
  // Lixeira: a caixa nativa tem 47 x 60. O botão entra alinhado aos outros pela direita; o alvo do arraste é o do Blockly.
  face(t.svgGroup, D['trash-2'], T, T, 47 - T, 60 - T)
  const perto = (on) => t.svgGroup.classList.toggle('perto', on), e = t.onDragEnter, s = t.onDragExit, d = t.onDrop
  t.onDragEnter = function (x) { perto(1); return e.call(this, x) }; t.onDragExit = function (x) { perto(0); return s.call(this, x) }; t.onDrop = function (x) { perto(0); return d.call(this, x) }
  ws.resize() }
const html = `<!doctype html><meta charset=utf8><style>body{margin:0}#b{position:absolute;inset:0}.blocklySvg{background:#eaf0f8!important}.blocklyMainBackground{fill:transparent!important;stroke:none!important}
.blocklyZoom>image,.blocklyTrash>image{opacity:0}.blocklyTrash{opacity:1!important}
.sz-botao .degrau{fill:#b9c6d9;stroke:#b9c6d9;stroke-width:4}.sz-botao .cara{fill:#fff;stroke:#d6deea;stroke-width:4}.sz-botao .sinal{color:#0f1a33;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.sz-botao{cursor:pointer}.blocklyTrash.perto .cara{fill:#ffe0dd;stroke:#cf3f36}.blocklyTrash.perto .sinal{color:#a32018}</style><div id=b></div>
<script>${readFileSync(resolve(B, 'blockly.min.js'), 'utf8').replaceAll('</script', '<\\/script')}</script>`
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 808, height: 820 }, hasTouch: true }), erros = []
p.on('pageerror', (e) => erros.push(e.message)); await p.setContent(html)
await p.evaluate(() => { Blockly.defineBlocksWithJsonArray([{ type: 'andar', message0: 'Andar', previousStatement: null, nextStatement: null, colour: 217 }])
  window.ws = Blockly.inject('b', { sounds: false, renderer: 'zelos', media: 'https://invalido.test/', toolboxPosition: 'start', zoom: { controls: true, wheel: true, startScale: 1.15, minScale: .4, maxScale: 1.8 }, move: { scrollbars: true, drag: true, wheel: true }, trashcan: true,
    toolbox: { kind: 'categoryToolbox', contents: [{ kind: 'category', name: 'Mover', colour: 217, contents: [{ kind: 'block', type: 'andar' }] }] } })
  const b = ws.newBlock('andar'); b.initSvg(); b.render(); b.moveBy(120, 120) })
await p.evaluate(`(${veste})(ws, 52, ${JSON.stringify(D)})`)
const caixa = (s) => p.locator(s).first().boundingBox(), meio = async (s) => { const c = await caixa(s); return [c.x + c.width / 2, c.y + c.height / 2] }
const R1 = [], diz = (n, ok, x = '') => { R1.push(ok); console.log(ok ? 'ok  ' : 'NAO ', n, x) }
const escala = () => p.evaluate(() => ws.scale), blocos = () => p.evaluate(() => ws.getAllBlocks().length)
for (const [n, s] of [['centralizar', '.blocklyZoomReset .cara'], ['aumentar', '.blocklyZoomIn .cara'], ['diminuir', '.blocklyZoomOut .cara'], ['lixeira', '.blocklyTrash .cara']]) { const c = await caixa(s); diz(`tamanho de ${n}`, c.width >= 52 && c.height >= 52, `${Math.round(c.width)}x${Math.round(c.height)} em ${Math.round(c.x)},${Math.round(c.y)}`) }
const cs = await Promise.all(['.blocklyZoomReset .cara', '.blocklyZoomIn .cara', '.blocklyZoomOut .cara', '.blocklyTrash .cara'].map(caixa))
diz('em ordem, sem um cobrir o outro', cs.every((c, i) => !i || c.y >= cs[i - 1].y + cs[i - 1].height))
await p.screenshot({ path: `${S}/blockly-1.png` })
/* Toque no canto do botão, longe da figura de 32 px: prova que o alvo cresceu. */
const canto = async (s) => { const c = await caixa(s); await p.touchscreen.tap(c.x + c.width - 7, c.y + c.height - 7); await p.waitForTimeout(250) }
const e0 = await escala(); await canto('.blocklyZoomIn .cara'); const e1 = await escala(); diz('aumentar, tocando no canto', e1 > e0, `${e0.toFixed(2)} -> ${e1.toFixed(2)}`)
await canto('.blocklyZoomOut .cara'); await canto('.blocklyZoomOut .cara'); const e2 = await escala(); diz('diminuir, tocando no canto', e2 < e1, `${e1.toFixed(2)} -> ${e2.toFixed(2)}`)
await canto('.blocklyZoomReset .cara'); await p.waitForTimeout(400); const e3 = await escala(); diz('centralizar volta ao tamanho do começo', Math.abs(e3 - e0) < .01, e3.toFixed(2))
/* Arrastar o bloco até a lixeira. */
const [bx, by] = await meio('.blocklyBlockCanvas .blocklyDraggable'), [tx, ty] = await meio('.blocklyTrash .cara')
await p.mouse.move(bx, by); await p.mouse.down(); await p.mouse.move(bx + 40, by + 40, { steps: 4 }); await p.mouse.move(tx, ty, { steps: 14 }); await p.waitForTimeout(250)
diz('a lixeira acende com o bloco em cima', await p.evaluate(() => document.querySelector('.blocklyTrash').classList.contains('perto'))); await p.screenshot({ path: `${S}/blockly-2.png` })
await p.mouse.up(); await p.waitForTimeout(300); diz('soltar na lixeira tira o bloco', (await blocos()) === 0)
await canto('.blocklyTrash .cara'); await p.waitForTimeout(400); const abriu = await p.evaluate(() => ws.trashcan.contentsIsOpen()); diz('tocar na lixeira mostra o que foi tirado', abriu); await p.screenshot({ path: `${S}/blockly-3.png` })
await p.setViewportSize({ width: 660, height: 740 }); await p.evaluate(() => { ws.trashcan.closeFlyout(); Blockly.svgResize(ws) }); await p.waitForTimeout(300)
const c2 = await caixa('.blocklyTrash .cara'); diz('no tablet eles se ajeitam sozinhos', c2.x + c2.width < 660 && c2.y + c2.height < 740, `${Math.round(c2.x)},${Math.round(c2.y)}`)
diz('sem erro no console', erros.length === 0, erros.join(' | ')); await nav.close(); process.exit(R1.every(Boolean) ? 0 : 1)

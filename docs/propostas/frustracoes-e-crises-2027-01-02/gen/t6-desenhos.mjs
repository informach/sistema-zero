/** As sessenta e duas figuras do Agora e depois, separadas por momento, com menino, menina, rapaz e moça. */
import { tela } from './base.mjs'
import { MOMENTOS, nome, quadro } from './figuras.mjs'

const prancha = (quem) => (w) =>
  `<div class="tela" style="width:${w}px;background:#fff;padding:36px;box-sizing:border-box;display:grid;gap:34px">${MOMENTOS.map(([t, l]) => `<section style="display:grid;gap:16px"><h2 style="font-size:28px;color:#142d53">${t}</h2><ul style="list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:22px 20px">${l.map((d) => `<li style="display:grid;gap:9px;align-content:start">${quadro(d, quem, 'border-radius:20px')}<b style="font-size:19px;line-height:1.2;color:#142d53;text-align:center">${nome(d)}</b></li>`).join('')}</ul></section>`).join('')}</div>`
tela(
  'RotMenino',
  'As 62 figuras, com menino',
  1440,
  prancha('m2'),
  'Cada figura mostra a criança no meio da ação: a água caindo, a colher na boca, a escova com espuma.\nO fundo muda de cor. Isso ajuda a achar rápido, mas ninguém precisa da cor pra entender.',
)
tela(
  'RotMenina',
  'As mesmas figuras, com menina',
  1440,
  prancha('f3'),
  'São as mesmas cenas. Muda só quem aparece. Por isso a figura que a criança aprendeu continua igual em todos os aparelhos.',
)
tela(
  'RotRapaz',
  'Com rapaz',
  1440,
  prancha('t1'),
  'Pra adolescente, as cores são mais calmas, a roupa muda e o ursinho sai da cama. A cena continua a mesma.',
)
tela('RotMoca', 'Com moça', 1440, prancha('u2'))
tela(
  'RotSemNomeC',
  'Sem o nome, no tamanho do celular',
  390,
  (w) =>
    `<div class="tela cel" style="width:${w}px;background:#fff;padding:18px;box-sizing:border-box;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px">${MOMENTOS.flatMap(
      ([, l]) => l,
    )
      .map((d, i) => quadro(d, ['m1', 'f2', 'm3', 'f1', 'm2', 'f3'][i % 6], 'border-radius:12px'))
      .join('')}</div>`,
  'Olhe uma por uma e diga o que é. Se alguma der dúvida, ela muda.',
)

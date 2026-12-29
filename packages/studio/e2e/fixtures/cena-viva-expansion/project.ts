import { normalizeSZIR, SZIRV2Schema } from '../../../src/ir'
import { parseJS } from '../../../src/parsers/js'
import { buildProjectFromIR } from '../../../src/projects/projectFromIR'

/** Um programa fechado: contagem, decisão, espera pela luz e dois sinais distintos. */
export function cenaVivaExpansionProject(palco: '2d' | '3d') {
  const source = `SZCenaViva.cena({
  palco: "${palco}",
  inicio: "pronta:noite",
  elenco: [
    { quem: "pronta:gato", coluna: 1, linha: 2 },
    { quem: "pronta:peixe", coluna: 3, linha: 2 },
    { quem: "pronta:estrela", coluna: 5, linha: 2 },
    { quem: "pronta:lampada", coluna: 4, linha: 0 },
  ],
  roteiros: [
    {
      quando: "comecar", quem: "pronta:gato", com: [],
      fazer: function (eu) {
        eu.iniciarEstrelas(1);
        eu.luz("apagar");
        eu.repetirAte("luz-acesa", function () { eu.esperar(1); });
        eu.se("luz-acesa", function () { eu.enviarSinal("sol"); });
      },
    },
    {
      quando: "tocar", quem: "pronta:gato", com: [],
      fazer: function (eu) { eu.acrescentarEstrelas(1); },
    },
    {
      quando: "tocar", quem: "pronta:peixe", com: [],
      fazer: function (eu) { eu.retirarEstrelas(1); },
    },
    {
      quando: "tocar", quem: "pronta:estrela", com: [],
      fazer: function (eu) { eu.reiniciarEstrelas(); },
    },
    {
      quando: "tocar", quem: "pronta:lampada", com: [],
      fazer: function (eu) { eu.luz("acender"); },
    },
    {
      quando: "sinal", quem: "pronta:peixe", com: ["sol"],
      fazer: function (eu) {
        eu.se("estrelas-2", function () { eu.cara("feliz"); });
      },
    },
    {
      quando: "sinal", quem: "pronta:estrela", com: ["lua"],
      fazer: function (eu) { eu.cara("triste"); },
    },
  ],
});`
  const ir = SZIRV2Schema.parse(
    normalizeSZIR({
      html: [],
      css: [],
      js: parseJS(source),
      extensions: [{ extensionId: 'cena-viva' }],
    }),
  )
  return buildProjectFromIR(`Luz, estrelas e sinais ${palco}`, ir)
}

// Como os outros fixtures de importação: Bun resolve os #imports e os codecs reais;
// o runner Node do Playwright recebe apenas documentos, sem carregar o editor Blockly.
if (import.meta.main)
  process.stdout.write(
    JSON.stringify({ '2d': cenaVivaExpansionProject('2d'), '3d': cenaVivaExpansionProject('3d') }),
  )

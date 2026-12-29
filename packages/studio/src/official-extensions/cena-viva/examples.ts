import type { ExtensionExample } from '#extensions'
import { normalizeSZIR, SZIRV2Schema } from '../../ir'
import { parseJS } from '../../parsers/js'
import { CENA_STATE_EXAMPLE_SOURCES } from './stateExamples'

/**
 * Exemplos da vitrine da Cena Viva. O primeiro é o programa fotografado no editor real para a
 * proposta (prancha E1); os outros mostram repetir e notas, luz e cenas. A IR sai do parser real a
 * partir do código abaixo, como a Ponte faria; `__tests__/examples.test.ts` garante que cada um
 * lê sem código avançado, abre nos chapéus e volta igual.
 */
export interface CenaExampleSource {
  name: string
  description: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  concepts: readonly string[]
  source: string
}

const EXAMPLE_SOURCES: readonly CenaExampleSource[] = [
  {
    name: 'Um programa na Cena Viva',
    description:
      'O gato anda, pula, sorri e fala quando a bandeira é tocada; tocado, sobe três vezes batendo palma. A estrela some ao encostar no gato e conta no placar; com três estrelas, o gato comemora e o jogo acaba.',
    difficulty: 'beginner',
    concepts: ['evento', 'sequência', 'repetição', 'contagem'],
    source: `SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:praia",
  elenco: [
    { quem: "pronta:gato", coluna: 1, linha: 2 },
    { quem: "pronta:estrela", coluna: 4, linha: 1 },
  ],
  roteiros: [
    {
      quando: "comecar",
      quem: "pronta:gato",
      com: [],
      fazer: function (eu) {
        eu.andar("direita", 2);
        eu.pular();
        eu.cara("feliz");
        eu.falar("fala-1");
      },
    },
    {
      quando: "tocar",
      quem: "pronta:gato",
      com: [],
      fazer: function (eu) {
        eu.repetir(3, function () {
          eu.andar("cima", 1);
          eu.som("palma");
        });
        eu.cara("surpreso");
      },
    },
    {
      quando: "encostar",
      quem: "pronta:estrela",
      com: ["pronta:gato"],
      fazer: function (eu) {
        eu.estrela();
        eu.mostrar("sumir");
      },
    },
    {
      quando: "juntar",
      quem: "pronta:gato",
      com: ["3"],
      fazer: function (eu) {
        eu.cara("feliz");
        eu.fim();
      },
    },
  ],
});`,
  },
  {
    name: 'Dança dos sinos',
    description:
      'O peixe dança para um lado e para o outro sem parar, e a estrela toca uma música de sinos que se repete. Troque a ordem dos sinos e ouça a música mudar.',
    difficulty: 'beginner',
    concepts: ['repetição', 'padrão', 'música'],
    source: `SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:floresta",
  elenco: [
    { quem: "pronta:peixe", coluna: 2, linha: 1 },
    { quem: "pronta:estrela", coluna: 4, linha: 2 },
  ],
  roteiros: [
    {
      quando: "comecar",
      quem: "pronta:peixe",
      com: [],
      fazer: function (eu) {
        eu.repetir("sempre", function () {
          eu.andar("direita", 1);
          eu.esperar(1);
          eu.andar("esquerda", 1);
          eu.esperar(1);
        });
      },
    },
    {
      quando: "comecar",
      quem: "pronta:estrela",
      com: [],
      fazer: function (eu) {
        eu.repetir(2, function () {
          eu.nota("do");
          eu.nota("mi");
          eu.nota("sol");
          eu.nota("mi");
        });
      },
    },
  ],
});`,
  },
  {
    name: 'Acende e apaga',
    description:
      'Começa no escuro. Toque na lâmpada e a luz acende; quando a luz acende, o gato aparece feliz. Toque no gato e a luz apaga de novo.',
    difficulty: 'beginner',
    concepts: ['estado', 'evento', 'luz e sombra'],
    source: `SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:noite",
  elenco: [
    { quem: "pronta:lampada", coluna: 4, linha: 0 },
    { quem: "pronta:gato", coluna: 1, linha: 2 },
  ],
  roteiros: [
    {
      quando: "comecar",
      quem: "pronta:gato",
      com: [],
      fazer: function (eu) {
        eu.luz("apagar");
        eu.mostrar("sumir");
      },
    },
    {
      quando: "tocar",
      quem: "pronta:lampada",
      com: [],
      fazer: function (eu) {
        eu.luz("acender");
      },
    },
    {
      quando: "acender",
      quem: "pronta:gato",
      com: [],
      fazer: function (eu) {
        eu.mostrar("aparecer");
        eu.cara("feliz");
      },
    },
    {
      quando: "tocar",
      quem: "pronta:gato",
      com: [],
      fazer: function (eu) {
        eu.luz("apagar");
        eu.mostrar("sumir");
      },
    },
  ],
});`,
  },
  {
    name: 'Minha historinha',
    description:
      'Uma história em começo, meio e fim: na praia o gato fica triste, vai até o peixe e a cena muda para a floresta, onde ele fica feliz. No fim, comemoração.',
    difficulty: 'intermediate',
    concepts: ['sequência', 'cenas', 'emoções'],
    source: `SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:praia",
  elenco: [
    { quem: "pronta:gato", coluna: 0, linha: 2 },
    { quem: "pronta:peixe", coluna: 4, linha: 2 },
  ],
  roteiros: [
    {
      quando: "cena",
      quem: "pronta:gato",
      com: ["pronta:praia"],
      fazer: function (eu) {
        eu.cara("triste");
        eu.esperar(2);
        eu.irAte("pronta:peixe");
        eu.mudarCena("pronta:floresta");
      },
    },
    {
      quando: "cena",
      quem: "pronta:gato",
      com: ["pronta:floresta"],
      fazer: function (eu) {
        eu.cara("feliz");
        eu.pular();
        eu.esperar(1);
        eu.fim();
      },
    },
  ],
});`,
  },
]

export const CENA_EXAMPLE_SOURCES = [...EXAMPLE_SOURCES, ...CENA_STATE_EXAMPLE_SOURCES]

export const cenaVivaExamples: readonly ExtensionExample[] = CENA_EXAMPLE_SOURCES.map(
  (example, index) => ({
    name: example.name,
    experience: 'game',
    description: example.description,
    difficulty: example.difficulty,
    concepts: example.concepts,
    genre: 'história e jogo',
    recommendedOrder: index + 1,
    featured: index === 0,
    ir: SZIRV2Schema.parse(
      normalizeSZIR({
        html: [],
        css: [],
        js: parseJS(example.source),
        extensions: [{ extensionId: 'cena-viva' }],
      }),
    ),
  }),
)

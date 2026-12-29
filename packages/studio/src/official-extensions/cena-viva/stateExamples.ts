import type { CenaExampleSource } from './examples'

/** Uma relação por exemplo, com uma escolha que muda o resultado e pode ser testada. */
export const CENA_STATE_EXAMPLE_SOURCES: readonly CenaExampleSource[] = [
  {
    name: 'Pula com a luz',
    description:
      'Toque no gato antes e depois de acender a lâmpada. Troque a figura do Se para escolher em qual situação ele pula.',
    difficulty: 'beginner',
    concepts: ['condição', 'estado', 'previsão'],
    source: `SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:noite",
  elenco: [
    { quem: "pronta:gato", coluna: 1, linha: 2 },
    { quem: "pronta:lampada", coluna: 4, linha: 1 },
  ],
  roteiros: [
    {
      quando: "comecar", quem: "pronta:gato", com: [],
      fazer: function (eu) { eu.luz("apagar"); },
    },
    {
      quando: "tocar", quem: "pronta:lampada", com: [],
      fazer: function (eu) { eu.luz("acender"); },
    },
    {
      quando: "tocar", quem: "pronta:gato", com: [],
      fazer: function (eu) {
        eu.se("luz-acesa", function () { eu.pular(); });
      },
    },
  ],
});`,
  },
  {
    name: 'A luz manda parar',
    description:
      'O gato pula até você acender a lâmpada. Escolha outra ação para repetir; depois experimente começar com a luz acesa.',
    difficulty: 'beginner',
    concepts: ['repetição até condição', 'estado', 'previsão'],
    source: `SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:noite",
  elenco: [
    { quem: "pronta:gato", coluna: 1, linha: 2 },
    { quem: "pronta:lampada", coluna: 4, linha: 1 },
  ],
  roteiros: [
    {
      quando: "comecar", quem: "pronta:gato", com: [],
      fazer: function (eu) {
        eu.luz("apagar");
        eu.repetirAte("luz-acesa", function () {
          eu.pular();
          eu.esperar(1);
        });
        eu.cara("feliz");
      },
    },
    {
      quando: "tocar", quem: "pronta:lampada", com: [],
      fazer: function (eu) { eu.luz("acender"); },
    },
  ],
});`,
  },
  {
    name: 'Monte seu céu',
    description:
      'Escolha com quantas estrelas começar. O gato acrescenta, o peixe retira e a estrela volta ao começo. Tente formar outra quantidade.',
    difficulty: 'beginner',
    concepts: ['contagem', 'valor inicial', 'acrescentar e retirar'],
    source: `SZCenaViva.cena({
  palco: "2d",
  inicio: "pronta:noite",
  elenco: [
    { quem: "pronta:gato", coluna: 1, linha: 2 },
    { quem: "pronta:peixe", coluna: 3, linha: 2 },
    { quem: "pronta:estrela", coluna: 5, linha: 2 },
  ],
  roteiros: [
    {
      quando: "comecar", quem: "pronta:gato", com: [],
      fazer: function (eu) { eu.iniciarEstrelas(1); },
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
  ],
});`,
  },
  {
    name: 'Chame o amigo',
    description:
      'Na mesa 3D, toque no gato para chamar o peixe. Escolha o mesmo sinal nos dois blocos; depois troque só um deles e teste o que muda.',
    difficulty: 'beginner',
    concepts: ['sinal', 'comunicação entre personagens', 'correspondência'],
    source: `SZCenaViva.cena({
  palco: "3d",
  inicio: "pronta:praia",
  elenco: [
    { quem: "pronta:gato", coluna: 1, linha: 2 },
    { quem: "pronta:peixe", coluna: 4, linha: 2 },
  ],
  roteiros: [
    {
      quando: "tocar", quem: "pronta:gato", com: [],
      fazer: function (eu) { eu.enviarSinal("sol"); },
    },
    {
      quando: "sinal", quem: "pronta:peixe", com: ["sol"],
      fazer: function (eu) {
        eu.pular();
        eu.cara("feliz");
      },
    },
  ],
});`,
  },
]

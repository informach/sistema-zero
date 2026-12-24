/**
 * Os toques que a Helena manda em "Agora é a sua vez!", parte por parte, na trilha de jogos do
 * Explorador. Quem os faz é o `passos-cena-viva.mjs` (FAIXA=explorador); quem confere, o
 * `conferir-passos-explorador.ts`.
 */
const g = (nome, bloco) => ['gaveta', nome, bloco]
const quem = (nome) => ['personagem', nome]
const rodar = ['bandeira']
const REPETIR = 'Repetir e decidir'
const ANDAR = 'sz_cv_andar'

export const PASSOS = {
  'o-robo-explorador': [
    [g('Quando', /Começar/), g('Mover', /Andar/), ['campo', ANDAR, 0, 0, 'cima'], rodar],
    [g('Mover', /Andar/), ['campo', ANDAR, 1, 1, 'quatro'], rodar],
    [g('Mover', /Andar/), ['campo', ANDAR, 2, 0, 'baixo'], g('Som', /Som/), rodar],
    [
      ['comeco'],
      ['arrastar', 4, 2, 3, 2],
      rodar,
      ['campo', ANDAR, 1, 1, 'três'],
      rodar,
      g('Mover', /Pular/),
      rodar,
    ],
  ],
  'cade-o-passaro': [
    [quem('cachorro'), g('Quando', /tocar/i), g('Som', /Som/), rodar, ['tocar', 1, 2]],
    [quem('pássaro'), g('Quando', /tocar/i), g('Mover', /Pular/), rodar, ['tocar', 4, 2]],
    [
      quem('pássaro'),
      g('Quando', /Começar/),
      g('Jeito', /Aparecer/),
      ['campo', 'sz_cv_mostrar', 0, 0, 'sumi'],
      rodar,
    ],
    [['bloco', 'sz_cv_mostrar'], g(REPETIR, /Esperar/), g('Jeito', /Aparecer/), rodar],
    [['bloco', 'sz_cv_pular'], g('Jeito', /Carinha/), rodar],
  ],
  'o-peixe-vai-e-volta': [
    [g('Quando', /Começar/), g(REPETIR, /Repetir/), g('Mover', /Andar/), rodar],
    [
      g('Mover', /Andar/),
      ['campo', ANDAR, 1, 0, 'esquerda'],
      rodar,
      ['levar', ANDAR, ANDAR, 1, 0],
      rodar,
    ],
    [
      g('Jeito', /Virar/),
      ['levar', 'sz_cv_virar', ANDAR, 0, 0],
      g('Jeito', /Virar/),
      ['levar', 'sz_cv_virar', ANDAR, 1, 1],
      rodar,
    ],
    [g('Som', /Tocar/), g('Som', /Tocar/), ['campo', 'sz_cv_nota', 1, 0, 'sol'], rodar],
    [['campo', 'sz_cv_repetir', 0, 0, 'três'], rodar],
  ],
  'guarda-estrelas': [
    [quem('estrela'), g('Quando', /tocar/i), g('Cena', /Mais/), rodar, ['tocar', 3, 1]],
    [quem('pássaro'), g('Quando', /tocar/i), g('Cena', /Menos/), rodar],
    [
      quem('gato'),
      g('Quando', /Começar/),
      g('Cena', /Começar/),
      ['campo', 'sz_cv_iniciar_estrelas', 0, 0, /^uma/],
      rodar,
    ],
    [
      g('Quando', /Juntar/),
      ['campo', 'sz_frame_cv_juntar', 0, 1, 'três'],
      g('Som', /Som/),
      g('Cena', /Fim/),
      rodar,
    ],
    [['campo', 'sz_cv_retirar_estrelas', 0, 0, 'duas'], rodar],
  ],
  'decola-foguete': [
    [
      quem('lâmpada'),
      g('Quando', /Começar/),
      g('Jeito', /acend/i),
      ['campo', 'sz_cv_luz', 0, 0, 'apaga'],
      rodar,
    ],
    [quem('lâmpada'), g('Quando', /tocar/i), g('Jeito', /acend/i), rodar, ['tocar', 1, 1]],
    [quem('pássaro'), g('Quando', /acender/i), g('Jeito', /Carinha/), rodar, ['tocar', 1, 1]],
    [
      quem('foguete'),
      g('Quando', /tocar/i),
      g(REPETIR, /^\s*Se\b/),
      g('Mover', /Andar/),
      ['campo', ANDAR, 0, 0, 'cima'],
      ['campo', ANDAR, 0, 1, 'três'],
      rodar,
      ['tocar', 1, 1],
      ['tocar', 4, 3],
    ],
    [
      quem('pássaro'),
      g('Quando', /Começar/),
      g(REPETIR, /até/),
      g('Mover', /Pular/),
      rodar,
      ['tocar', 1, 1],
    ],
    [['campo', ANDAR, 0, 1, 'duas'], rodar],
  ],
  'o-resgate-do-sapo': [
    [
      quem('sapo'),
      g('Quando', /tocar/i),
      g('Som', /Som/),
      g('Cena', /Enviar/),
      ['campo', 'sz_cv_enviar_sinal', 0, 0, 'cora'],
      rodar,
      ['tocar', 1, 2],
    ],
    [
      quem('robô'),
      g('Quando', /Receber/),
      ['campo', 'sz_frame_cv_sinal', 0, 1, 'cora'],
      g('Mover', /Ir\s*até/),
      ['campo', 'sz_cv_ir_ate', 0, 0, 'sapo'],
      rodar,
      ['tocar', 1, 2],
    ],
    [
      quem('robô'),
      g('Quando', /Encostar/),
      ['campo', 'sz_frame_cv_encostar', 0, 1, 'sapo'],
      g('Cena', /Mudar/),
      ['campo', 'sz_cv_mudar_cena', 0, 0, 'floresta'],
      rodar,
      ['tocar', 1, 2],
    ],
    [
      quem('sapo'),
      g('Quando', /Na\s*cena/),
      ['campo', 'sz_frame_cv_cena', 0, 1, 'floresta'],
      g('Mover', /Pular/),
      rodar,
      ['tocar', 1, 2],
    ],
    [['bloco', 'sz_cv_pular'], g('Jeito', /Carinha/), rodar],
  ],
  'o-foguete-na-mesa-3d': [
    [
      quem('foguete'),
      g('Quando', /Começar/),
      g('Mover', /Andar/),
      ['campo', ANDAR, 0, 0, 'subir'],
      ['campo', ANDAR, 0, 1, 'duas'],
      rodar,
    ],
    [g('Mover', /Andar/), ['campo', ANDAR, 1, 1, 'quatro'], rodar],
    [
      g('Mover', /Andar/),
      ['campo', ANDAR, 2, 0, 'descer'],
      ['campo', ANDAR, 2, 1, 'duas'],
      rodar,
      ['espera', 3000],
    ],
    [
      quem('foguete'),
      g('Quando', /Encostar/),
      g('Cena', /Ganhar/),
      g('Som', /Som/),
      g('Cena', /Fim/),
      rodar,
      ['espera', 3500],
    ],
    [rodar],
  ],
  'meu-jogo-de-explorador': [
    [quem(/her[oó]i/), g('Quando', /tocar/i), g('Mover', /Andar/), rodar, ['tocar', 0, 2]],
    [
      quem('estrela'),
      g('Quando', /Encostar/),
      ['campo', 'sz_frame_cv_encostar', 0, 1, 'her'],
      g('Cena', /Ganhar/),
      g('Mover', /Andar/),
      ['campo', ANDAR, 1, 1, 'duas'],
      rodar,
      ['tocar', 0, 2],
    ],
    [
      quem(/her[oó]i/),
      g('Quando', /Juntar/),
      ['campo', 'sz_frame_cv_juntar', 0, 1, 'três'],
      g('Jeito', /Carinha/),
      g('Som', /Som/),
      g('Cena', /Fim/),
      rodar,
    ],
    [['cenario', 'praia'], rodar],
  ],
}

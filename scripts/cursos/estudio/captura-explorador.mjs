/**
 * A aula de jogos do Explorador, no player de verdade, em desenhos: o Estúdio expandido de cada parte,
 * o "Começar" tracejado da mesa vazia, as gavetas, os blocos, os menus, o palco e a janela do envio. Quem vira SVG do acervo é
 * o `arte_explorador.py`.
 *
 *   bun packages/community-kids/e2e-scenes/fixtures/aula-cena-viva/serve.ts
 *   node scripts/cursos/estudio/captura-explorador.mjs .cache/estudio-aulas/explorador.json [curso]
 *
 * Mudou o editor ou a tela da aula, rode de novo.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { desenhar } from './desenho-da-tela.mjs'

const { chromium } = createRequire(resolve('packages/studio/package.json'))('@playwright/test')
const base = process.env.AULA_CENA_VIVA ?? 'http://127.0.0.1:5208'
const [saida = '.cache/estudio-aulas/explorador.json', so] = process.argv.slice(2)
/** A tela em que o palco e os blocos ficam lado a lado, com o palco grande. */
const TELA = { width: 1366, height: 965 }

const anda = (seta, casas) => `eu.andar("${seta}", ${casas});`
const robo = (passos, foguete = [4, 2]) =>
  `SZCenaViva.cena({\n  palco: "2d",\n  inicio: "pronta:floresta",\n  elenco: [\n    { quem: "pronta:robo", coluna: 0, linha: 2 },\n    { quem: "pronta:cachorro", coluna: 2, linha: 2 },\n    { quem: "pronta:foguete", coluna: ${foguete[0]}, linha: ${foguete[1]} },\n  ],\n  roteiros: [\n    {\n      quando: "comecar",\n      quem: "pronta:robo",\n      com: [],\n      fazer: function (eu) {\n${passos.map((p) => `        ${p}`).join('\n')}\n      },\n    },\n  ],\n});\n`
const PALMA = 'eu.som("palma");'

const CURSOS = {
  'meu-jogo-de-explorador': {
    pronto: 'conheca-o-jogo',
    partes: ['passo-1', 'passo-2', 'passo-3', 'do-seu-jeito'],
    segunda: ['passo-2', 'passo-3', 'do-seu-jeito'],
    comEnvio: 'do-seu-jeito',
    gavetas: ['Quando', 'Mover', 'Jeito', 'Som', 'Cena'],
    programas: [],
    toques: {
      parte: 'passo-1',
      passos: [
        { quem: 'meu-heroi' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_tocar', nome: 'um-0', foto: 'Quando-heroi' },
        { gaveta: 'Mover', bloco: 'sz_cv_andar', nome: 'um-1' },
        { reabrir: 'passo-2', etapa: 1 },
        { quem: 'estrela' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_encostar', nome: 'dois-2', foto: 'Quando-estrela' },
        { menu: 'heroi', bloco: 'sz_frame_cv_encostar', campo: 1, escolhe: 9, nome: 'heroi-2' },
        { gaveta: 'Cena', bloco: 'sz_cv_estrela', nome: 'dois-3' },
        { gaveta: 'Mover', bloco: 'sz_cv_andar', nome: 'dois-4' },
        { menu: 'casas', bloco: 'sz_cv_andar', campo: 1, escolhe: 1, nome: 'foge-4' },
        { reabrir: 'passo-3', etapa: 2 },
        { quem: 'meu-heroi' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_juntar', nome: 'tres-5' },
        { menu: 'meta', bloco: 'sz_frame_cv_juntar', campo: 1, escolhe: 2, nome: 'meta-5' },
        { gaveta: 'Jeito', bloco: 'sz_cv_cara', nome: 'tres-6' },
        { gaveta: 'Som', bloco: 'sz_cv_som', nome: 'tres-7' },
        { gaveta: 'Cena', bloco: 'sz_cv_fim', nome: 'tres-8' },
        { reabrir: 'do-seu-jeito', etapa: 3 },
        { quem: 'praia' },
        { reabrir: 'do-seu-jeito', etapa: 3, subir: [238] },
        { bloco: 'sz_cv_andar', selecionar: true },
        { gaveta: 'Jeito', bloco: 'sz_cv_tamanho', nome: 'extra-9', foto: 'Jeito-extra' },
      ],
    },
  },
  'o-foguete-na-mesa-3d': {
    pronto: 'conheca-o-jogo',
    partes: ['passo-1', 'passo-2', 'passo-3', 'passo-4', 'do-seu-jeito'],
    segunda: ['passo-4', 'do-seu-jeito'],
    comEnvio: 'do-seu-jeito',
    gavetas: ['Quando', 'Mover', 'Som', 'Cena'],
    programas: [],
    toques: {
      parte: 'passo-1',
      passos: [
        { quem: 'foguete' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_comecar', nome: 'um-0' },
        { gaveta: 'Mover', bloco: 'sz_cv_andar', nome: 'um-1' },
        { menu: 'alturas', bloco: 'sz_cv_andar', escolhe: 4, nome: 'alto-1' },
        { menu: 'sobe', bloco: 'sz_cv_andar', campo: 1, escolhe: 1, nome: 'alto2-1' },
        { gaveta: 'Mover', bloco: 'sz_cv_andar', nome: 'dois-2' },
        { menu: 'passos', bloco: 'sz_cv_andar', campo: 1, escolhe: 3, nome: 'direita-2' },
        { reabrir: 'passo-3', etapa: 2, aula: 1 },
        { gaveta: 'Mover', bloco: 'sz_cv_andar', nome: 'tres-3' },
        { menu: 'volta', bloco: 'sz_cv_andar', escolhe: 5, nome: 'baixo-3' },
        { menu: 'desce', bloco: 'sz_cv_andar', campo: 1, escolhe: 1, nome: 'baixo2-3' },
        { quem: 'foguete' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_encostar', nome: 'quatro-4' },
        { gaveta: 'Cena', bloco: 'sz_cv_estrela', nome: 'quatro-5' },
        { gaveta: 'Som', bloco: 'sz_cv_som', nome: 'quatro-6' },
        { gaveta: 'Cena', bloco: 'sz_cv_fim', nome: 'quatro-7' },
        { reabrir: 'do-seu-jeito', etapa: 4 },
        { selecionar: true, bloco: 'sz_cv_andar' },
        { gaveta: 'Mover', bloco: 'sz_cv_andar', nome: 'extra-8' },
        { menu: 'frente', bloco: 'sz_cv_andar', escolhe: 3, nome: 'fim-8' },
        { selecionar: true, bloco: 'sz_frame_cv_comecar' },
        { gaveta: 'Som', bloco: 'sz_cv_nota', nome: 'nota-9', inserir: 'sz_frame_cv_comecar' },
      ],
    },
  },

  'o-robo-explorador': {
    pronto: 'conheca-o-jogo',
    partes: ['passo-1', 'passo-2', 'passo-3', 'do-seu-jeito'],
    comEnvio: 'do-seu-jeito',
    gavetas: ['Quando', 'Mover', 'Som'],
    /** Os toques da aula: o lugar de cada bloco na gaveta, onde o primeiro cai na mesa e o recado de quantas mudanças. */
    encaixa: [
      ['Quando', 'sz_frame_cv_comecar', 'comecar'],
      ['Mover', 'sz_cv_andar', 'andar'],
      ['Mover', 'sz_cv_andar'],
      ['Som', 'sz_cv_som', 'som'],
      ['Mover', 'sz_cv_pular', 'pular'],
    ],
    /** Cada programa mostra os blocos num estado. O menu abre no bloco Andar de número `n` (0 é o primeiro). */
    programas: [
      { nome: 'um', codigo: robo([anda('direita', 1)]), menus: [['setas-1', 0, 0]] },
      {
        nome: 'dois',
        codigo: robo([anda('cima', 1), anda('direita', 1)]),
        menus: [['casas-2', 1, 1]],
      },
      {
        nome: 'tres',
        codigo: robo([anda('cima', 1), anda('direita', 4), anda('direita', 1), PALMA]),
        menus: [['setas-3', 2, 0]],
      },
      {
        nome: 'chega',
        codigo: robo([anda('cima', 1), anda('direita', 4), anda('baixo', 1), PALMA]),
        menus: [['setas-baixo-3', 2, 0]],
      },
      {
        // O foguete ficou uma casa mais perto: o quatro vira três.
        nome: 'conta',
        codigo: robo([anda('cima', 1), anda('direita', 4), anda('baixo', 1), PALMA], [3, 2]),
        menus: [['casas-quatro-2', 1, 1]],
      },
      {
        nome: 'perto',
        codigo: robo([anda('cima', 1), anda('direita', 3), anda('baixo', 1), PALMA], [3, 2]),
        menus: [],
      },
      {
        nome: 'jeito',
        codigo: robo([anda('cima', 1), anda('direita', 4), anda('cima', 1), PALMA], [4, 0]),
        menus: [],
      },
      {
        // O desafio extra: o robô pula na chegada, antes do som.
        nome: 'pulo',
        codigo: robo(
          [anda('cima', 1), anda('direita', 4), anda('cima', 1), 'eu.pular();', PALMA],
          [4, 0],
        ),
        menus: [],
      },
    ],
  },
  'o-resgate-do-sapo': {
    pronto: 'conheca-o-jogo',
    partes: ['passo-1', 'passo-2', 'passo-3', 'passo-4', 'passo-5', 'passo-6', 'do-seu-jeito'],
    segunda: ['passo-4', 'passo-5', 'passo-6', 'do-seu-jeito'],
    comEnvio: 'do-seu-jeito',
    gavetas: ['Quando', 'Mover', 'Som', 'Jeito', 'Cena'],
    programas: [],
    toques: {
      parte: 'passo-1',
      passos: [
        { quem: 'sapo' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_tocar', nome: 'um-0', foto: 'Quando-sapo' },
        { gaveta: 'Som', bloco: 'sz_cv_som', nome: 'um-1' },
        { menu: 'som', bloco: 'sz_cv_som', escolhe: 2, nome: 'bicho-1' },
        { gaveta: 'Cena', bloco: 'sz_cv_enviar_sinal', nome: 'um-2' },
        { menu: 'envia', bloco: 'sz_cv_enviar_sinal', escolhe: 2, nome: 'manda-2' },
        { quem: 'robô' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_sinal', nome: 'dois-3', foto: 'Quando-robo' },
        { menu: 'recebe', bloco: 'sz_frame_cv_sinal', campo: 1, escolhe: 2, nome: 'ouve-3' },
        { gaveta: 'Som', bloco: 'sz_cv_som', nome: 'dois-4' },
        { menu: 'sino', bloco: 'sz_cv_som', escolhe: 1, nome: 'sino-4' },
        { selecionar: true, bloco: 'sz_cv_som' },
        { gaveta: 'Mover', bloco: 'sz_cv_ir_ate', nome: 'tres-5' },
        { menu: 'ate', bloco: 'sz_cv_ir_ate', escolhe: 4, nome: 'sapo-5' },
        { reabrir: 'passo-4', etapa: 3 },
        { quem: 'robô' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_encostar', nome: 'quatro-6', foto: 'Quando-robo' },
        { menu: 'outro', bloco: 'sz_frame_cv_encostar', campo: 1, escolhe: 4, nome: 'junto-6' },
        { gaveta: 'Som', bloco: 'sz_cv_som', nome: 'quatro-7' },
        { selecionar: true, bloco: 'sz_cv_som' },
        { gaveta: 'Cena', bloco: 'sz_cv_mudar_cena', nome: 'cinco-8' },
        { menu: 'muda', bloco: 'sz_cv_mudar_cena', escolhe: 1, nome: 'mata-8' },
        { quem: 'sapo' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_cena', nome: 'seis-9' },
        { menu: 'lugar', bloco: 'sz_frame_cv_cena', campo: 1, escolhe: 1, nome: 'casa-9' },
        { gaveta: 'Mover', bloco: 'sz_cv_pular', nome: 'seis-10' },
        { reabrir: 'do-seu-jeito', etapa: 6, subir: [594] },
        { selecionar: true, bloco: 'sz_cv_pular' },
        { gaveta: 'Jeito', bloco: 'sz_cv_cara', nome: 'sete-11' },
        { quem: 'robô' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_cena', nome: 'extra-12' },
        { menu: 'festa', bloco: 'sz_frame_cv_cena', campo: 1, escolhe: 1, nome: 'mais-12' },
        { gaveta: 'Som', bloco: 'sz_cv_som', nome: 'extra-13' },
      ],
    },
  },
  'decola-foguete': {
    pronto: 'conheca-o-jogo',
    partes: ['passo-1', 'passo-2', 'passo-3', 'passo-4', 'passo-5', 'do-seu-jeito'],
    segunda: ['passo-4', 'passo-5', 'do-seu-jeito'],
    comEnvio: 'do-seu-jeito',
    gavetas: ['Quando', 'Mover', 'Som', 'Jeito', 'Repetir e decidir'],
    programas: [],
    toques: {
      parte: 'passo-1',
      passos: [
        { quem: 'lâmpada' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_comecar', nome: 'um-0', foto: 'Quando-lampada' },
        { gaveta: 'Jeito', bloco: 'sz_cv_luz', nome: 'um-1' },
        { menu: 'luz', bloco: 'sz_cv_luz', escolhe: 1, nome: 'apaga-1' },
        { quem: 'lâmpada' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_tocar', nome: 'dois-2' },
        { gaveta: 'Jeito', bloco: 'sz_cv_luz', nome: 'dois-3' },
        { quem: 'pássaro' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_acender', nome: 'tres-4', foto: 'Quando-passaro' },
        { gaveta: 'Jeito', bloco: 'sz_cv_cara', nome: 'tres-5' },
        { menu: 'cara', bloco: 'sz_cv_cara', escolhe: 0, nome: 'feliz-5' },
        { reabrir: 'passo-4', etapa: 3 },
        { quem: 'foguete' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_tocar', nome: 'quatro-6', foto: 'Quando-foguete' },
        { gaveta: 'Repetir e decidir', bloco: 'sz_cv_se', nome: 'quatro-7' },
        { gaveta: 'Mover', bloco: 'sz_cv_andar', nome: 'quatro-8', medirPai: 'sz_cv_se' },
        { menu: 'seta', bloco: 'sz_cv_andar', escolhe: 2, nome: 'cima-8' },
        { menu: 'casas', bloco: 'sz_cv_andar', campo: 1, escolhe: 2, nome: 'tres-8' },
        { quem: 'pássaro' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_comecar', nome: 'cinco-9' },
        { gaveta: 'Repetir e decidir', bloco: 'sz_cv_repetir_ate', nome: 'cinco-10' },
        { gaveta: 'Mover', bloco: 'sz_cv_pular', nome: 'cinco-11', medirPai: 'sz_cv_repetir_ate' },
        { reabrir: 'do-seu-jeito', etapa: 5, subir: [530, 280] },
        { menu: 'altura', bloco: 'sz_cv_andar', campo: 1, escolhe: 1, nome: 'dois-8' },
        { selecionar: true, bloco: 'sz_cv_se' },
        { gaveta: 'Repetir e decidir', bloco: 'sz_cv_se', nome: 'extra-12' },
        { menu: 'cond', bloco: 'sz_cv_se', escolhe: 1, nome: 'escuro-12' },
        { gaveta: 'Som', bloco: 'sz_cv_som', nome: 'extra-13', medirPai: 'sz_cv_se' },
      ],
    },
  },
  'guarda-estrelas': {
    pronto: 'conheca-o-jogo',
    partes: ['passo-1', 'passo-2', 'passo-3', 'passo-4', 'passo-5', 'do-seu-jeito'],
    segunda: ['passo-3', 'passo-4', 'passo-5', 'do-seu-jeito'],
    comEnvio: 'do-seu-jeito',
    gavetas: ['Quando', 'Som', 'Cena'],
    programas: [],
    toques: {
      parte: 'passo-1',
      passos: [
        { quem: 'estrela' },
        {
          gaveta: 'Quando',
          bloco: 'sz_frame_cv_tocar',
          nome: 'um-0',
          foto: 'Quando-estrela',
        },
        { gaveta: 'Cena', bloco: 'sz_cv_acrescentar_estrelas', nome: 'um-1' },
        { quem: 'pássaro' },
        {
          gaveta: 'Quando',
          bloco: 'sz_frame_cv_tocar',
          nome: 'dois-2',
          foto: 'Quando-passaro',
        },
        { gaveta: 'Cena', bloco: 'sz_cv_retirar_estrelas', nome: 'dois-3' },
        {
          menu: 'perda',
          bloco: 'sz_cv_retirar_estrelas',
          escolhe: 1,
          nome: 'perde-3',
        },
        {
          menu: 'volta',
          bloco: 'sz_cv_retirar_estrelas',
          escolhe: 0,
          nome: 'volta-3',
        },
        { quem: 'gato' },
        {
          gaveta: 'Quando',
          bloco: 'sz_frame_cv_comecar',
          nome: 'tres-4',
          foto: 'Quando-gato',
        },
        { gaveta: 'Cena', bloco: 'sz_cv_iniciar_estrelas', nome: 'tres-5' },
        {
          menu: 'inicio',
          bloco: 'sz_cv_iniciar_estrelas',
          escolhe: 1,
          nome: 'uma-5',
        },
        { quem: 'gato' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_juntar', nome: 'quatro-6' },
        {
          menu: 'meta',
          bloco: 'sz_frame_cv_juntar',
          campo: 1,
          escolhe: 2,
          nome: 'tres-6',
        },
        { gaveta: 'Som', bloco: 'sz_cv_som', nome: 'quatro-7' },
        { selecionar: true, bloco: 'sz_cv_som' },
        { gaveta: 'Cena', bloco: 'sz_cv_fim', nome: 'cinco-8' },
        { quem: 'gato' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_tocar', nome: 'extra-9' },
        { gaveta: 'Cena', bloco: 'sz_cv_reiniciar_estrelas', nome: 'extra-10' },
      ],
    },
  },
  'o-peixe-vai-e-volta': {
    pronto: 'conheca-o-jogo',
    partes: ['passo-1', 'passo-2', 'passo-3', 'passo-4', 'do-seu-jeito'],
    segunda: ['passo-3', 'passo-4', 'do-seu-jeito'],
    comEnvio: 'do-seu-jeito',
    gavetas: ['Quando', 'Mover', 'Som', 'Jeito', 'Repetir e decidir'],
    programas: [],
    toques: {
      parte: 'passo-1',
      passos: [
        { gaveta: 'Quando', bloco: 'sz_frame_cv_comecar', nome: 'um-0' },
        { gaveta: 'Repetir e decidir', bloco: 'sz_cv_repetir', nome: 'um-1' },
        { gaveta: 'Mover', bloco: 'sz_cv_andar', nome: 'um-2', medir: 'ida' },
        { gaveta: 'Mover', bloco: 'sz_cv_andar', nome: 'dois-3' },
        {
          menu: 'seta',
          bloco: 'sz_cv_andar',
          escolhe: 1,
          nome: 'volta-3',
          inserir: 'sz_cv_andar',
          indice: 0,
          medir: 'dupla',
        },
        {
          gaveta: 'Jeito',
          bloco: 'sz_cv_virar',
          nome: 'tres-4',
          inserir: 'sz_cv_andar',
          indice: 0,
          medir: 'vira',
        },
        {
          gaveta: 'Jeito',
          bloco: 'sz_cv_virar',
          nome: 'tres-5',
          inserir: 'sz_cv_andar',
          indice: 1,
          medir: 'nado',
        },
        { gaveta: 'Som', bloco: 'sz_cv_nota', nome: 'quatro-6' },
        { gaveta: 'Som', bloco: 'sz_cv_nota', nome: 'quatro-7' },
        { menu: 'sino', bloco: 'sz_cv_nota', escolhe: 2, nome: 'azul-7' },
        { menu: 'vezes', bloco: 'sz_cv_repetir', escolhe: 1, nome: 'mais-1' },
        { gaveta: 'Jeito', bloco: 'sz_cv_desenho', nome: 'pose-8' },
        {
          menu: 'pose',
          bloco: 'sz_cv_desenho',
          escolhe: 1,
          nome: 'cauda-8',
          inserir: 'sz_cv_andar',
          indice: 0,
          medir: 'muda',
        },
        {
          gaveta: 'Jeito',
          bloco: 'sz_cv_desenho',
          nome: 'pose-9',
          inserir: 'sz_cv_andar',
          indice: 1,
          medir: 'alterna',
        },
      ],
    },
  },
  'cade-o-passaro': {
    pronto: 'conheca-o-jogo',
    partes: ['passo-1', 'passo-2', 'passo-3', 'passo-4', 'do-seu-jeito'],
    segunda: ['passo-3', 'passo-4', 'do-seu-jeito'],
    comEnvio: 'do-seu-jeito',
    gavetas: ['Quando', 'Mover', 'Som', 'Jeito', 'Repetir e decidir'],
    programas: [],
    /** Os programas nascem de toques, um passo por vez: assim cada bloco fica onde o Estúdio o põe para a criança. */
    toques: {
      parte: 'passo-1',
      passos: [
        { quem: 'cachorro' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_tocar', nome: 'um-0' },
        { gaveta: 'Som', bloco: 'sz_cv_som', nome: 'um-1' },
        { menu: 'som', bloco: 'sz_cv_som', escolhe: 2, nome: 'bicho-1' },
        { quem: 'pássaro' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_tocar', nome: 'dois-2', foto: 'Quando-passaro' },
        { gaveta: 'Mover', bloco: 'sz_cv_pular', nome: 'dois-3' },
        { quem: 'pássaro' },
        { gaveta: 'Quando', bloco: 'sz_frame_cv_comecar', nome: 'tres-4' },
        { gaveta: 'Jeito', bloco: 'sz_cv_mostrar', nome: 'tres-5' },
        { menu: 'olho', bloco: 'sz_cv_mostrar', escolhe: 1, nome: 'some-5' },
        { selecionar: true, bloco: 'sz_cv_mostrar' },
        { gaveta: 'Repetir e decidir', bloco: 'sz_cv_esperar', nome: 'volta-6' },
        { gaveta: 'Jeito', bloco: 'sz_cv_mostrar', nome: 'volta-7' },
        { selecionar: true, bloco: 'sz_cv_pular' },
        { gaveta: 'Jeito', bloco: 'sz_cv_cara', nome: 'cara-8' },
        { menu: 'cara', bloco: 'sz_cv_cara', escolhe: 3, nome: 'susto-8' },
        { menu: 'espera', bloco: 'sz_cv_esperar', escolhe: 2, nome: 'longo-6' },
        { selecionar: true, bloco: 'sz_cv_esperar' },
        { gaveta: 'Mover', bloco: 'sz_cv_andar', nome: 'extra-9', inserir: 'sz_cv_esperar' },
      ],
    },
  },
}
const MESA = '.blocklyWorkspace .blocklyBlockCanvas'
const FORA = [
  '.blocklyBlockCanvas',
  '.blocklyBubbleCanvas',
  '.blocklyFlyout',
  '.blocklyScrollbarHorizontal',
  '.blocklyScrollbarVertical',
  '.blocklyMainWorkspaceScrollbar',
  '.blocklyWidgetDiv',
  '.blocklyDropDownDiv',
  '.blocklyTooltipDiv',
  '.blocklyTrash',
  '.sz-cv-fantasma',
  'iframe',
  '[data-fora-da-captura]',
]

const navegador = await chromium.launch()
async function pagina(busca, projeto = true) {
  const p = await navegador.newPage({ viewport: TELA, hasTouch: true })
  p.setDefaultTimeout(12000)
  if (projeto && busca.curso === 'meu-jogo-de-explorador') {
    // No ensaio local a criança ainda não enviou nada. Use o exemplo da Helena no mesmo espaço.
    const heroi = readFileSync('art/aulas/estudio/explorador-cv-pinta-normal.svg', 'utf8')
    await p.route('**/art-slots', (r) => r.fulfill({ json: { slots: [] } }))
    await p.route(/\/(aula\.json\?|api\/members\/lessons\/.*\/studio-context)/, async (r) => {
      const response = await r.fetch()
      const json = await response.json()
      const projeto =
        json.configuration?.initialProject ??
        json.blocks?.find((b) => b.key === 'projeto')?.content.initialProject
      const vaga = projeto?.assets?.find((a) => a.name === 'meu-heroi')
      if (vaga) vaga.dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(heroi)
      await r.fulfill({ response, json })
    })
  }
  await p.goto(`${base}/?${new URLSearchParams(busca)}`, { timeout: 60000 })
  const pronta = projeto ? p.getByRole('treeitem').first() : p.locator('iframe').first()
  await pronta.waitFor({ timeout: 60000 })
  await p.waitForTimeout(1800)
  await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' })
  // A bandeira do jogo pulsa por código, dentro da página dele.
  for (const f of p.frames())
    await f.evaluate(() => {
      for (const a of document.getAnimations()) a.cancel()
    })
  // O botão do ensaio e a linha solta do rodapé não são da tela da criança.
  await p.evaluate(() => {
    for (const el of document.querySelectorAll('button, p, a'))
      if (
        /^(Sair do ensaio|Envie o seu projeto para concluir a aula\.)$/.test(el.textContent.trim())
      )
        el.setAttribute('data-fora-da-captura', '')
  })
  return p
}
const ler = (p, o) => {
  if (p.url().includes('curso=meu-jogo-de-explorador')) {
    const figura = readFileSync('art/aulas/estudio/explorador-cv-pinta-normal.svg', 'utf8')
    o.original = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(figura)
  }
  return p.evaluate(desenhar, o)
}
const quadro = (p) =>
  p.frames().find((f) => f !== p.mainFrame() && f.url() !== 'about:blank') ?? p.frames().at(-1)
const parar = async (p) => {
  await quadro(p).locator('button').nth(1).click({ force: true })
  await p.waitForTimeout(500)
}
const expandir = async (p) => {
  await p.getByRole('button', { name: 'Expandir', exact: true }).tap()
  await p.waitForTimeout(700)
  const dica = p.getByRole('button', { name: 'Esconder', exact: true })
  if (await dica.count()) await dica.tap()
  await p.waitForTimeout(400)
  // Expandido, o Estúdio cobre a aula inteira: só ele entra no desenho.
  await p.getByRole('button', { name: 'Verificar projeto' }).evaluate((el) => {
    el.closest('.fixed.inset-0').setAttribute('data-estudio', '')
    let lista = [...document.querySelectorAll('*')].findLast(
      (e) => e.childElementCount === 0 && e.textContent.trim() === 'Personagens',
    )
    while (lista && !/auto|scroll|hidden|clip/.test(getComputedStyle(lista).overflowY))
      lista = lista.parentElement
    lista?.setAttribute('data-lista', '')
    // O cartão do editor tem os cantos redondos e corta o que passa deles.
    let cartao = document.querySelector('.injectionDiv')
    while (
      cartao &&
      !(
        cartao.offsetWidth > 1200 &&
        /px/.test(getComputedStyle(cartao).borderRadius) &&
        Number.parseFloat(getComputedStyle(cartao).borderRadius)
      )
    )
      cartao = cartao.parentElement
    cartao?.setAttribute('data-cartao', '')
    // O nome comprido acaba em reticências na tela: o desenho lê o texto, e ele precisa acabar igual.
    for (const el of document.querySelectorAll('[data-estudio] *')) {
      const no = el.childNodes.length === 1 && el.firstChild.nodeType === 3 ? el.firstChild : null
      if (!no || getComputedStyle(el).textOverflow !== 'ellipsis') continue
      const inteiro = no.data
      for (let n = inteiro.length; n && el.scrollWidth > el.clientWidth; n--)
        no.data = `${inteiro.slice(0, n - 1).trimEnd()}...`
    }
  })
}
const lugar = async (alvo) => {
  const { x, y, width: w, height: h } = await alvo.boundingBox()
  return { x, y, w, h, d: [] }
}
const palco = async (p) => {
  const moldura = await p.locator('iframe').first().boundingBox()
  const lido = await quadro(p).evaluate(desenhar, { seletor: 'body' })
  return Object.assign(lido, { dx: moldura.x, dy: moldura.y })
}
/** Lê um elemento só, sem os blocos encaixados nele. */
const soEle = async (p, alvo) => {
  await alvo.evaluate((el) => el.setAttribute('data-captura', ''))
  const lido = await ler(p, {
    seletor: '[data-captura]',
    fora: ['[data-captura] .blocklyDraggable'],
  })
  await alvo.evaluate((el) => el.removeAttribute('data-captura'))
  return lido
}

async function daParte(curso, c, parte) {
  const pecas = {}
  const p = await pagina({ curso, parte, aula: c.segunda?.includes(parte) ? 2 : 1 })
  const envio = parte === c.comEnvio
  // Na aula inteira, Enviar só existe na última parte.
  if (!envio)
    await p.evaluate(() => {
      for (const b of document.querySelectorAll('button'))
        if (b.textContent.trim() === 'Enviar meu projeto') b.style.display = 'none'
    })
  await expandir(p)
  if (!envio)
    await p.evaluate(() => {
      for (const b of document.querySelectorAll('button'))
        if (b.textContent.trim() === 'Enviar meu projeto') b.style.display = 'none'
    })
  await parar(p)
  pecas[`base-${parte}`] = await ler(p, {
    seletor: '[data-estudio]',
    fora: [...FORA, '[data-sz-selo-do-jogo]'],
    recortar: ['[data-lista]', '[data-cartao]'],
  })
  pecas['botao-verificar'] = await lugar(p.getByRole('button', { name: 'Verificar projeto' }))
  if (envio) {
    pecas['botao-enviar'] = await lugar(p.getByRole('button', { name: 'Enviar meu projeto' }))
    await p.getByRole('button', { name: 'Enviar meu projeto' }).tap()
    await p.waitForTimeout(700)
    const janela = p.getByRole('dialog').filter({ hasText: 'Enviar o seu projeto?' }).last()
    await janela.evaluate((el) => el.setAttribute('data-janela', ''))
    // O convite cinza da caixinha não é texto da página: entra por cima dela, no mesmo lugar.
    await p.locator('#studio-teacher-message').evaluate((el) => {
      const c = getComputedStyle(el)
      const r = el.getBoundingClientRect()
      const convite = document.createElement('div')
      convite.textContent = el.placeholder
      convite.style.cssText = `position:fixed;margin:0;white-space:nowrap;font:${c.font};line-height:${c.lineHeight};color:${getComputedStyle(el, '::placeholder').color}`
      el.closest('[data-janela]').append(convite)
      const { x, y } = convite.getBoundingClientRect()
      const [px, py] = [c.borderLeftWidth, c.borderTopWidth].map(Number.parseFloat)
      convite.style.translate = `${r.x + px + Number.parseFloat(c.paddingLeft) - x}px ${r.y + py + Number.parseFloat(c.paddingTop) - y}px`
    })
    pecas.envio = await ler(p, { seletor: '[data-janela]' })
    pecas['pergunta-do-envio'] = await lugar(janela.getByText('Como foi montar o seu jogo?'))
    pecas['caixa-do-envio'] = await lugar(p.locator('#studio-teacher-message'))
    pecas['botao-confirmar'] = await lugar(
      janela.getByRole('button', { name: 'Enviar', exact: true }),
    )
  }
  if (parte === c.partes[0]) {
    pecas['selo-parado'] = await ler(p, { seletor: '[data-sz-selo-do-jogo]' })
    pecas.palco = await palco(p)
    // A mãozinha do Estúdio fica de fora: no vídeo quem toca é a mão da professora.
    pecas.fantasma = await ler(p, {
      seletor: '.sz-cv-fantasma',
      fora: ['.sz-cv-fantasma__mao'],
    })
    for (const [i, nome] of ['rodar', 'parar', 'comeco'].entries())
      pecas[`botao-${nome}`] = await lugar(quadro(p).locator('button').nth(i))
    await quadro(p).locator('button').first().click({ force: true })
    await p.waitForTimeout(500)
    pecas['selo-rodando'] = await ler(p, { seletor: '[data-sz-selo-do-jogo]' })
    pecas.lixeira = await lugar(p.getByRole('button', { name: 'Lixeira', exact: true }))
    for (const g of c.gavetas) {
      await p.getByRole('treeitem', { name: g, exact: true }).tap()
      await p.waitForTimeout(450)
      pecas[`escolhida-${g}`] = await lugar(
        p
          .locator('.blocklyToolboxSelected .sz-cv-gaveta, .sz-cv-gaveta.blocklyToolboxSelected')
          .first(),
      )
      const indice = await p
        .locator('.blocklyFlyout')
        .evaluateAll((l) => l.findIndex((e) => e.getBoundingClientRect().width > 0))
      pecas[`gaveta-${g}`] = await ler(p, { seletor: '.blocklyFlyout', indice })
      await p.touchscreen.tap(600, 830)
      await p.waitForTimeout(250)
    }
  }
  await p.close()
  return pecas
}
async function doPrograma(curso, { nome, codigo, menus }) {
  const pecas = {}
  const p = await pagina({ curso, parte: 'do-seu-jeito', codigo })
  await expandir(p)
  await parar(p)
  const blocos = p.locator(`${MESA} .blocklyDraggable`)
  const tipos = await blocos.evaluateAll((l) =>
    l.map((e) => [
      [...e.classList].find((c) => c.startsWith('sz_')),
      !!e.closest('.blocklyFlyout'),
    ]),
  )
  let vez = 0
  for (const [i, [tipo, naGaveta]] of tipos.entries())
    if (!naGaveta) pecas[`bloco-${nome}-${vez++}-${tipo}`] = await soEle(p, blocos.nth(i))
  for (const [menu, n, campo] of menus) {
    const bloco = p.locator(`${MESA} g.sz_cv_andar`).nth(n)
    // O bloco de baixo mora dentro do de cima: valem só os campos do próprio bloco.
    await bloco.evaluate((el) => {
      for (const c of document.querySelectorAll('[data-campo]')) c.removeAttribute('data-campo')
      for (const c of el.querySelectorAll('.blocklyDropdownField'))
        if (c.closest('.blocklyDraggable') === el) c.setAttribute('data-campo', '')
    })
    const campos = p.locator('[data-campo]')
    pecas[`campo-seta-${menu}`] = await lugar(campos.nth(0))
    pecas[`campo-casas-${menu}`] = await lugar(campos.nth(1))
    await campos.nth(campo).tap()
    await p.waitForTimeout(450)
    pecas[`menu-${menu}`] = await ler(p, { seletor: '.blocklyDropDownDiv' })
    const itens = p.locator(
      '.blocklyDropDownDiv [role="menuitem"], .blocklyDropDownDiv [role="option"], .blocklyDropDownDiv [role="gridcell"], .blocklyDropDownDiv button',
    )
    for (let i = 0; i < (await itens.count()); i++) {
      const el = itens.nth(i)
      const rotulo = await el.evaluate((e) =>
        (e.getAttribute('aria-label') || e.textContent).trim(),
      )
      pecas[`item-${menu}-${i}-${rotulo}`] = await lugar(el)
    }
  }
  await p.close()
  return pecas
}
const ITENS =
  '.blocklyDropDownDiv [role="menuitem"], .blocklyDropDownDiv [role="option"], .blocklyDropDownDiv [role="gridcell"], .blocklyDropDownDiv button'
async function abrirGaveta(p, nome) {
  await p.getByRole('treeitem', { name: nome, exact: true }).tap()
  await p.waitForTimeout(450)
  const escolhida = await lugar(
    p
      .locator('.blocklyToolboxSelected .sz-cv-gaveta, .sz-cv-gaveta.blocklyToolboxSelected')
      .first(),
  )
  const indice = await p
    .locator('.blocklyFlyout')
    .evaluateAll((l) => l.findIndex((e) => e.getBoundingClientRect().width > 0))
  return { escolhida, indice }
}
/** Monta os programas da aula tocando na tela, como a criança, e lê cada bloco no lugar em que ele ficou. */
async function porToques(curso, { parte, passos }) {
  const pecas = {}
  let p = await pagina({ curso, parte })
  await expandir(p)
  pecas.cena = await lugar(quadro(p).locator('.sz-palco__cena'))
  await parar(p)
  async function medirGrupos(nome) {
    if (!['o-resgate-do-sapo', 'o-foguete-na-mesa-3d', 'meu-jogo-de-explorador'].includes(curso))
      return
    // A mesa acompanha o bloco inserido. Na retomada os grupos podem vir numa coluna só.
    for (const [i, b] of (
      await p.locator(MESA + ' g.blocklyDraggable:not(.blocklyFlyout *)').all()
    ).entries()) {
      pecas['pos-' + nome + '-' + i] = await lugar(b.locator('.blocklyPath').first())
    }
  }
  for (const passo of passos) {
    if (passo.reabrir) {
      await p.close()
      p = await pagina({ curso, parte: passo.reabrir, aula: passo.aula ?? 2, etapa: passo.etapa })
      await expandir(p)
      await parar(p)
      await medirGrupos(passo.reabrir)
      for (const altura of passo.subir ?? []) {
        await p.mouse.move(654, 800)
        await p.mouse.down()
        await p.mouse.move(654, 800 - altura, { steps: 18 })
        await p.mouse.up()
        await p.waitForTimeout(400)
      }
      if (passo.subir) await medirGrupos('rolada')
      continue
    }
    if (passo.quem) {
      const alvo = p.locator(`.sz-cena-arrumacao [aria-label="${passo.quem}"]`).first()
      pecas[`personagem-${passo.quem}`] = await lugar(alvo)
      await alvo.tap()
      await p.waitForTimeout(500)
      pecas[`arrumacao-${passo.quem}`] = await ler(p, { seletor: '.sz-cena-arrumacao' })
      continue
    }
    // A gaveta fechada guarda cópias dos blocos: valem só os da mesa.
    const naMesa = p.locator(
      `xpath=//*[contains(@class,"${passo.bloco}")][not(ancestor::*[contains(@class,"blocklyFlyout")])]`,
    )
    if (passo.selecionar) {
      await naMesa.last().tap({ position: { x: 36, y: 32 } })
      await p.waitForTimeout(400)
      continue
    }
    if (passo.menu) {
      const campo = naMesa
        .last()
        .locator('.blocklyDropdownField')
        .nth(passo.campo ?? 0)
      pecas[`campo-${passo.menu}`] = await lugar(campo)
      await campo.tap()
      await p.waitForTimeout(450)
      pecas[`menu-${passo.menu}`] = await ler(p, { seletor: '.blocklyDropDownDiv' })
      const itens = p.locator(ITENS)
      for (let i = 0; i < (await itens.count()); i++)
        pecas[`item-${passo.menu}-${i}`] = await lugar(itens.nth(i))
      await itens.nth(passo.escolhe).tap()
    } else {
      const { escolhida, indice } = await abrirGaveta(p, passo.gaveta)
      const naGaveta = p.locator('.blocklyFlyout').nth(indice).locator(`g.${passo.bloco}`).first()
      if (passo.foto) {
        pecas[`escolhida-${passo.foto}`] = escolhida
        pecas[`gaveta-${passo.foto}`] = await ler(p, { seletor: '.blocklyFlyout', indice })
      }
      pecas[`pega-${passo.nome}`] = await lugar(naGaveta.locator('.blocklyPath').first())
      await naGaveta.tap()
    }
    // O bloco novo pisca com o contorno de escolhido: um toque na mesa vazia tira.
    await p.waitForTimeout(700)
    await p.touchscreen.tap(600, 780)
    await p.waitForTimeout(400)
    if (passo.inserir) {
      const abaixo = p
        .locator(`${MESA} g.${passo.inserir}:not(.blocklyFlyout *)`)
        .nth(passo.indice ?? -1)
      const de = await lugar(naMesa.last().locator('.blocklyPath').first())
      const ate = await lugar(abaixo.locator('.blocklyPath').first())
      pecas[`origem-${passo.nome}`] = de
      const x = de.x + 32
      const y = de.y + 34
      const fx = ate.x + 32
      const fy = ate.y + ate.h + 25
      await p.mouse.move(x, y)
      await p.mouse.down()
      await p.mouse.move(x + 130, y - 55, { steps: 14 })
      await p.mouse.move(fx, fy, { steps: 19 })
      await p.waitForTimeout(380)
      await p.mouse.up()
      await p.waitForTimeout(850)
      await p.screenshot({ path: `${saida}.png` })
      const fim = await lugar(naMesa.last().locator('.blocklyPath').first())
      if (Math.abs(fim.y - fy + 34) > 4) throw Error(`Confira o encaixe de ${passo.nome}`)
    }
    if (passo.medirPai) {
      // A cavidade do Se ou Repetir até cresce quando recebe o comando.
      const pai = p.locator(`${MESA} g.${passo.medirPai}:not(.blocklyFlyout *)`).last()
      pecas[`bloco-pai-${passo.nome}`] = await soEle(p, pai)
    }
    if (passo.medir) {
      const volta = p.locator(`${MESA} g.sz_cv_repetir:not(.blocklyFlyout *)`).first()
      pecas[`repetir-${passo.medir}`] = await soEle(p, volta)
      pecas[`numero-${passo.medir}`] = await lugar(volta.locator('.blocklyDropdownField').first())
    }
    if (
      curso === 'meu-jogo-de-explorador' ||
      curso === 'o-foguete-na-mesa-3d' ||
      passo.nome.endsWith('-6') ||
      Number(passo.nome.split('-').at(-1)) > 6
    )
      await medirGrupos(passo.nome)
    pecas.entrada ??= await lugar(naMesa.last().locator('.blocklyPath').first())
    pecas[`bloco-${passo.nome}-${passo.bloco}`] = await soEle(p, naMesa.last())
  }
  await p.close()
  return pecas
}
/** Toca nos blocos como a criança: guarda onde cada um mora na gaveta e o recado que muda a cada toque. */
async function daMesa(curso, c) {
  const pecas = {}
  const p = await pagina({ curso, parte: c.partes[0] })
  await expandir(p)
  pecas.cena = await lugar(quadro(p).locator('.sz-palco__cena'))
  pecas['aviso-0'] = await ler(p, { seletor: '[data-sz-uma-mudanca]' })
  for (const [i, [gaveta, bloco, nome]] of c.encaixa.entries()) {
    const { indice } = await abrirGaveta(p, gaveta)
    const alvo = p.locator('.blocklyFlyout').nth(indice).locator(`g.${bloco}`).first()
    if (nome) pecas[`pega-${nome}`] = await lugar(alvo.locator('.blocklyPath').first())
    await alvo.tap({ position: { x: 60, y: 40 } })
    await p.waitForTimeout(800)
    if (!i) {
      // A gaveta fechada guarda cópias dos blocos: vale só o da mesa.
      const naMesa = p.locator(
        `xpath=//*[contains(@class,"${bloco}")][not(ancestor::*[contains(@class,"blocklyFlyout")])]/*[contains(@class,"blocklyPath")]`,
      )
      pecas.entrada = await lugar(naMesa.first())
    }
    pecas[`aviso-${i + 1}`] = await ler(p, { seletor: '[data-sz-uma-mudanca]' })
  }
  await p.close()
  return pecas
}
async function doPronto(curso, c) {
  const p = await pagina({ curso, parte: c.pronto }, false)
  await p.locator('iframe').first().waitFor()
  await quadro(p).locator('canvas').first().waitFor({ state: 'visible', timeout: 45000 })
  await p.waitForTimeout(900)
  const pecas = { pronto: await palco(p) }
  if (!pecas.pronto.d.length) throw new Error('Palco vazio na abertura de ' + curso)
  pecas['cena-pronta'] = await lugar(quadro(p).locator('canvas').first())
  pecas['pronto-rodar'] = await lugar(quadro(p).locator('button').first())
  await p.close()
  return pecas
}

const tudo = so && existsSync(saida) ? JSON.parse(readFileSync(saida, 'utf8')) : {}
for (const [curso, c] of Object.entries(CURSOS)) {
  if (so && so !== curso) continue
  const lidas = await Promise.all([
    ...c.partes.map((parte) => daParte(curso, c, parte)),
    doPronto(curso, c),
    ...(c.encaixa ? [daMesa(curso, c)] : []),
  ])
  lidas.push(...(await Promise.all(c.programas.map((x) => doPrograma(curso, x)))))
  if (c.toques) lidas.push(await porToques(curso, c.toques))
  if (curso === 'o-resgate-do-sapo') {
    // Depois de enviar o coração, a faixa do sinal muda o tamanho útil do palco.
    for (const pronto of [true, false]) {
      const p = pronto
        ? await pagina({ curso, parte: c.pronto }, false)
        : await pagina({ curso, parte: 'passo-2', etapa: 1 })
      if (!pronto) await expandir(p)
      await quadro(p).locator('button').first().tap({ force: true })
      const jogo = quadro(p).locator('canvas').first()
      const { x, y, w, h } = await lugar(jogo)
      await p.touchscreen.tap(x + w / 4, y + (h * 2.5) / 4)
      await quadro(p).getByText('Sinal enviado', { exact: false }).first().waitFor()
      const id = pronto ? 'pronto-teste' : 'palco-teste'
      lidas.push({ [id]: await palco(p), ['cena-' + id]: await lugar(jogo) })
      await p.close()
    }
  }
  if (curso === 'decola-foguete') {
    // O teste de luz é exibido na primeira avaliação e reduz a altura útil do palco.
    for (const pronto of [true, false]) {
      const p = pronto
        ? await pagina({ curso, parte: c.pronto }, false)
        : await pagina({ curso, aula: 2, parte: 'do-seu-jeito', etapa: 5 })
      if (!pronto) await expandir(p)
      await quadro(p).locator('button').first().tap()
      await quadro(p).getByText('Último teste', { exact: false }).first().waitFor()
      const id = pronto ? 'pronto-teste' : 'palco-teste'
      lidas.push({
        [id]: await palco(p),
        ['cena-' + id]: await lugar(quadro(p).locator('canvas').first()),
      })
      await p.close()
    }
  }
  if (curso === 'guarda-estrelas') {
    // Quando há um valor inicial, o indicador ocupa uma linha e muda a escala do palco.
    const p = await pagina({ curso, aula: 2, parte: 'do-seu-jeito', etapa: 5 })
    await expandir(p)
    await quadro(p).getByRole('button', { name: /Rodar/ }).first().tap()
    await quadro(p).getByText('Começou com', { exact: false }).first().waitFor()
    lidas.push({
      'palco-inicial': await palco(p),
      'cena-inicial': await lugar(quadro(p).locator('.sz-palco__cena')),
    })
    await p.close()
  }
  tudo[curso] = Object.assign({}, ...lidas)
  for (const [n, v] of Object.entries(tudo[curso]))
    console.log(n, v ? `${v.d.length} [${[v.x, v.y, v.w, v.h].map(Math.round)}]` : 'nada')
}
await navegador.close()
mkdirSync(dirname(resolve(saida)), { recursive: true })
writeFileSync(saida, JSON.stringify(tudo))

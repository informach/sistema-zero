/**
 * Os objetivos da parte "A peça no jogo" (Aula 2 do extra "Minha primeira peça"). A Aula 1 não
 * tem objetivo de projeto: a parte do Molda fecha com o modelo enviado (`submissionUpToDate` no
 * bloco de Molda), e quem confere o teto de triângulos é o servidor.
 *
 * - Montagem (blocos): em Ao iniciar, o objeto `peca` nasce com o modelo `minha-peca` (a vaga de
 *   arte) e vai para algum lugar com "Colocar o objeto peca em x y z"; em A cada quadro, "Mover
 *   peca com gravidade (chão: base)" a faz pousar na base, qualquer que seja a forma (o porquê
 *   está no `LUGAR_DA_PECA` de `minha-peca-projeto.ts`).
 * - Execução (o executor de verdade, Chromium com WebGL): o objeto `peca` aparece com o modelo
 *   `minha-peca` CARREGADO (`userData.sz.modelLoaded`, que o Jogo 3D só liga quando o GLB vira a
 *   forma do objeto; antes disso ele é o cubo de reserva). O executor só começa depois de os
 *   modelos carregarem (`__szModelosPendentes`), então meio segundo basta.
 * - Extra: o herói vai até a peça (o robô de navegação 3D, `approachObject3d`) e a mensagem do
 *   canto deixa de ser a dica das setas.
 *
 * O projeto de entrada NÃO cumpre nenhum obrigatório (não tem a peça), e o gabarito cumpre todos,
 * inclusive o extra (`minha-peca.test.ts` na estrutura; `minha-peca-browser.ts` na execução).
 */
import type { SectionProjectCheck } from '../../../packages/core/src/learning/section-progression'
import { CHAO_3D, DICA_DO_CANTO, LUGAR_DA_PECA, OBJETO_PECA, VAGA_PECA } from './minha-peca-projeto'

export const pecaCriada: SectionProjectCheck = {
  id: 'peca-criada',
  label: `Em Ao iniciar, o objeto ${OBJETO_PECA} é criado com o modelo ${VAGA_PECA}.`,
  hint: `Abra Jogo 3D, Objetos e Criar, e encaixe Criar o objeto com o modelo em Ao iniciar. Troque o nome nave por ${OBJETO_PECA} e o modelo por ${VAGA_PECA}.`,
  rule: {
    type: 'usesBlock',
    blockType: 'sz_g3d_create_model_file',
    area: 'start',
    fields: { NAME: OBJETO_PECA, MODEL: VAGA_PECA },
  },
}

export const pecaNoLugar: SectionProjectCheck = {
  id: 'peca-no-lugar',
  label: `Em Ao iniciar, o bloco Colocar o objeto põe a ${OBJETO_PECA} no lugar.`,
  hint: `Abra Jogo 3D, Objetos e Posição, giro e tamanho, e encaixe Colocar o objeto logo abaixo da criação da ${OBJETO_PECA}. Escolha ${OBJETO_PECA} e escreva x ${LUGAR_DA_PECA.x}, y ${LUGAR_DA_PECA.y} e z ${LUGAR_DA_PECA.z}.`,
  rule: {
    type: 'usesBlock',
    blockType: 'sz_g3d_set_position',
    area: 'start',
    fields: { OBJ: OBJETO_PECA },
  },
}

export const pecaNaBase: SectionProjectCheck = {
  id: 'peca-na-base',
  label: `Em A cada quadro, a ${OBJETO_PECA} cai com a gravidade até a base.`,
  hint: `Abra Jogo 3D, Movimento e Andar com o teclado, e encaixe Mover com gravidade em A cada quadro da cena, abaixo do bloco do herói. Escolha ${OBJETO_PECA} no primeiro nome e base no chão.`,
  rule: {
    type: 'usesBlock',
    blockType: 'sz_g3d_apply_gravity',
    area: 'loops',
    fields: { OBJ: OBJETO_PECA, GROUND: 'base' },
  },
}

export const pecaCarregada: SectionProjectCheck = {
  id: 'peca-carregada',
  label: `No jogo, a ${OBJETO_PECA} aparece com a forma que você fez no Molda.`,
  hint: `Confira se o modelo do bloco é ${VAGA_PECA}. Se ${VAGA_PECA} não aparecer na lista, volte à Aula 1, envie o seu modelo e abra esta aula de novo.`,
  rule: {
    type: 'behavior',
    steps: [{ action: 'wait', ms: 500 }],
    checkpoints: [
      {
        afterStep: 0,
        expect: {
          target: { kind: 'value', path: `${OBJETO_PECA}.userData.sz.modelFile` },
          compare: 'equals',
          value: VAGA_PECA,
        },
      },
    ],
    expect: {
      target: { kind: 'value', path: `${OBJETO_PECA}.userData.sz.modelLoaded` },
      compare: 'equals',
      value: true,
    },
  },
}

export const acheiAPeca: SectionProjectCheck = {
  id: 'achei-a-peca',
  optional: true,
  label: 'Extra: quando o herói encosta na peça, a mensagem do canto muda.',
  hint: `Abra Jogo 3D e Encostar, e encaixe Quando encostar em Quando acontecer. Escolha heroi e ${OBJETO_PECA}, e dentro dele escreva uma mensagem nova no canto de cima, à esquerda. A ${OBJETO_PECA} precisa cair até a base.`,
  rule: {
    type: 'behavior',
    steps: [
      {
        action: 'approachObject3d',
        actorPath: 'heroi',
        targetPath: OBJETO_PECA,
        walkable: CHAO_3D,
        timeoutMs: 7500,
      },
      { action: 'wait', ms: 600 },
    ],
    expect: { target: { kind: 'text' }, compare: 'notContains', value: DICA_DO_CANTO },
  },
}

export const minhaPecaChecks: SectionProjectCheck[] = [
  pecaCriada,
  pecaNoLugar,
  pecaNaBase,
  pecaCarregada,
  acheiAPeca,
]

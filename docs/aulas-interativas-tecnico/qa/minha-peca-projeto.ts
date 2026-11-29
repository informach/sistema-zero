/**
 * Os projetos do extra "Minha primeira peça" (Construtor), o primeiro contato com o Molda: a peça
 * nasce no bloco de Molda da Aula 1 e vai para uma cena 3D preparada no bloco de Estúdio da Aula 2.
 *
 * - Aula 1 · o bloco de Molda começa VAZIO (`start: {kind: 'empty'}`), com o nome do modelo
 *   `minha-peca` e a vaga de arte de mesmo nome. Não há documento no manifesto: ele nasce no
 *   navegador da criança (`@sistemazero/molda/scene-document`).
 * - Aula 2 · a cena é o exemplo "Meu herói do Molda" do Estúdio (`meuHeroiMoldaExample`, com o
 *   herói `heroi-do-molda` e as animações Acenar e Esticar), mais uma base dourada no chão. O
 *   exemplo foi trazido para o degrau `iniciante-3d` dos cursos: "Mostrar a cena inteira" no lugar
 *   da câmera atrás do herói, "Fazer andar com as setas" com "Animar: parado toca, andando toca" no
 *   lugar do Se com "está se movendo" (intermediário), e o fundo de cor no lugar do céu em degradê
 *   (intermediário). O herói continua pulando com o Espaço e caindo no chão pela gravidade. A criança cria o objeto `peca` com o modelo
 *   `minha-peca` e o põe em cima da base. O projeto inicial NÃO tem o modelo `minha-peca`
 *   (quem o traz é a vaga de arte: o host põe nos materiais do jogo, como `model3d` com
 *   `source: 'lesson-art'`; um `add` com um nome que o jogo já tem colidiria).
 *
 * O gabarito traz um modelo de exemplo com o mesmo nome, para o Admin conferir e testar: um
 * foguete feito com as peças da faixa básica do Molda (cilindro, cone, bola e duas rampas, uma
 * delas girada), montado pelos comandos puros do Molda e exportado em GLB sem navegador
 * (`encodeSceneFile`, o mesmo codificador que o Molda usa no worker de exportação para o Estúdio).
 * Ids e datas fixos: o GLB sai igual a cada geração.
 */

import { encodeSceneFile } from '../../../packages/molda/src/export/sceneFile'
import {
  createLessonSceneDocument,
  readSceneDocument,
  sceneToJson,
  sceneTriangleCount,
} from '../../../packages/molda/src/lesson/sceneDocument'
import { addScenePrimitive } from '../../../packages/molda/src/scene/commands'
import type { MoldaSceneDocument } from '../../../packages/molda/src/scene/document'
import { addScenePrimitiveNear } from '../../../packages/molda/src/scene/placement'
import { buildWorkspaceStateFromIR } from '../../../packages/studio/src/blockly/workspaceState'
import {
  createEmptyProject,
  type Project,
  type ProjectAsset,
} from '../../../packages/studio/src/core/project'
import { generateProjectFiles } from '../../../packages/studio/src/generators/project'
import { normalizeSZIR } from '../../../packages/studio/src/ir'
import { HEROI_DO_MOLDA_GLB } from '../../../packages/studio/src/official-extensions/game-3d/exampleAssets'
import { gameThreeDManifest } from '../../../packages/studio/src/official-extensions/game-3d/manifest'
import { parseJS } from '../../../packages/studio/src/parsers/js'

export const MINHA_PECA_CURSO = 'jornada-construtor-extra-3'
export const MINHA_PECA_PREFIXO = 'minha-peca'
export const MINHA_PECA_PASTA = 'construtor/minha-primeira-peca'
/** O nome do modelo no Molda, a vaga de arte e o nome do modelo 3D nos materiais do jogo. */
export const VAGA_PECA = 'minha-peca'
/** O objeto que a criança cria no jogo com o modelo da vaga. */
export const OBJETO_PECA = 'peca'
/** O herói do exemplo "Meu herói do Molda" (o único modelo 3D do projeto inicial). */
export const MODELO_DO_HEROI = 'heroi-do-molda'
/** O teto de triângulos do bloco de Molda: folgado para uma peça de formas simples. */
export const TRIANGULOS_DA_PECA = 2000
/** O texto do canto, que o desafio extra troca quando o herói encosta na peça. */
export const DICA_DO_CANTO = 'Setas ou WASD: andar. Espaço: pular.'
export const ACHEI = 'Achei a minha peça!'

/**
 * A base dourada (uma placa baixinha no chão, a caixa de medidas livres do iniciante 3D) e o lugar
 * de onde a peça cai em cima dela. A base é baixa de propósito: o encontro do Jogo 3D confere as
 * caixas também na altura, e a caixa do herói do exemplo é rasa (medida no executor: de 0 a 0,19).
 * Num pedestal alto, o herói nunca encostaria na peça.
 *
 * ⚠️ A peça CAI até a base ("Mover peca com gravidade (chão: base)" em A cada quadro), e não fica
 * no y que a criança escreve. O Jogo 3D encaixa o modelo pelo lado MAIOR (tamanho 2) e põe o
 * CENTRO da caixa dele no ponto do "Colocar o objeto", então só um modelo tão alto quanto largo
 * encosta no chão parado em y 1. Uma peça larga e baixa (Caixa e Cone lado a lado, como a oficina
 * monta: meia altura 0,47) ficava flutuando de 0,53 a 1,47, acima da base, e o herói nunca a
 * alcançava (o extra reprovava com "O alvo está fora da altura alcançada pelo personagem"). Com a
 * gravidade, qualquer forma pousa no topo da base (0,1) e o pé dela fica na altura do herói. Em
 * y 2 a peça começa um pouco acima e cai: a criança vê a gravidade agir.
 */
export const BASE = { x: 4, z: -3, lado: 2.4, altura: 0.1 } as const
export const LUGAR_DA_PECA = { x: 4, y: 2, z: -3 } as const
export const TAMANHO_DA_PECA = 2
/** O chão da cena (o retângulo verde) e por onde o robô do executor anda: a área de andar do herói. */
export const CHAO = { largura: 20, fundo: 14 } as const
export const CHAO_3D = [
  {
    minX: -(CHAO.largura / 2 - 1),
    maxX: CHAO.largura / 2 - 1,
    minZ: -(CHAO.fundo / 2 - 1),
    maxZ: CHAO.fundo / 2 - 1,
  },
]

/** O bloco de Molda da Aula 1. */
export const BLOCO_DO_MOLDA = {
  kind: 'molda',
  start: { kind: 'empty' },
  modelName: VAGA_PECA,
  purpose: 'submission',
  allowTools: 'basic',
  maxTriangles: TRIANGULOS_DA_PECA,
  artSlot: { name: VAGA_PECA },
} as const

// ── A peça de exemplo (o foguete) ─────────────────────────────────────────────

/** Cores da paleta inicial do Molda: 1 branco, 2 vermelho, 9 azul-claro. */
const COR = { branco: 1, vermelho: 2, azul: 9 } as const
const CRIADO_EM = Date.UTC(2026, 10, 29, 12)
type Peca = {
  kind: 'cylinder' | 'cone' | 'sphere' | 'wedge'
  nome: string
  cor: number
  em: [number, number, number]
  tamanho: [number, number, number]
  /** Meia volta em torno do eixo Y (a segunda aleta é a primeira girada). */
  meiaVolta?: boolean
}
const FOGUETE: Peca[] = [
  { kind: 'cylinder', nome: 'Corpo', cor: COR.branco, em: [0, 1.6, 0], tamanho: [0.6, 1.2, 0.6] },
  { kind: 'cone', nome: 'Ponta', cor: COR.vermelho, em: [0, 3.4, 0], tamanho: [0.6, 0.6, 0.6] },
  { kind: 'sphere', nome: 'Janela', cor: COR.azul, em: [0, 2.1, 0.5], tamanho: [0.25, 0.25, 0.25] },
  { kind: 'wedge', nome: 'Aleta', cor: COR.vermelho, em: [0.8, 0.6, 0], tamanho: [0.2, 0.6, 0.4] },
  {
    kind: 'wedge',
    nome: 'Aleta 2',
    cor: COR.vermelho,
    em: [-0.8, 0.6, 0],
    tamanho: [0.2, 0.6, 0.4],
    meiaVolta: true,
  },
]

/** O foguete de exemplo, montado pelos comandos do Molda e conferido pelo leitor estrito. */
export function moldaDaPeca(): MoldaSceneDocument {
  let n = 0
  const id = () => `foguete-${String(++n).padStart(3, '0')}`
  let doc = createLessonSceneDocument({
    start: { kind: 'empty' },
    modelName: VAGA_PECA,
    id: 'minha-peca-referencia',
  })
  for (const p of FOGUETE) {
    doc = addScenePrimitive(doc, p.kind, p.nome, id)
    const node = doc.nodes.at(-1)!
    doc = {
      ...doc,
      nodes: doc.nodes.map((x) =>
        x.id === node.id
          ? {
              ...x,
              transform: {
                kind: 'trs' as const,
                translation: p.em,
                rotation: p.meiaVolta ? [0, 1, 0, 0] : [0, 0, 0, 1],
                scale: p.tamanho,
              },
            }
          : x,
      ),
      materials: doc.materials.map((m) =>
        node.kind === 'mesh' && m.id === node.materialId
          ? { ...m, baseColor: { kind: 'palette' as const, index: p.cor } }
          : m,
      ),
    }
  }
  const read = readSceneDocument({ ...doc, createdAt: CRIADO_EM, updatedAt: CRIADO_EM })
  if (read.status !== 'valid')
    throw Error(`O foguete não é um modelo válido do Molda: ${read.status}`)
  if (sceneTriangleCount(read.document) > TRIANGULOS_DA_PECA)
    throw Error('O foguete passou do teto de triângulos do bloco')
  return read.document
}

/**
 * Uma peça LARGA e baixa, como a oficina monta quando a criança só clica em Caixa e depois em
 * Cone (`addScenePrimitiveNear`: a segunda forma nasce AO LADO da primeira, no chão). Depois do
 * encaixe do Jogo 3D (lado maior = tamanho), ela fica com menos da metade da altura do foguete:
 * é o modelo que prova que o encontro do extra não depende da forma.
 */
export function moldaDaPecaLarga(): MoldaSceneDocument {
  let n = 0
  const id = () => `larga-${String(++n).padStart(3, '0')}`
  let doc = createLessonSceneDocument({
    start: { kind: 'empty' },
    modelName: VAGA_PECA,
    id: 'minha-peca-larga',
  })
  doc = addScenePrimitiveNear(doc, 'box', 'Caixa', [], id)
  doc = addScenePrimitiveNear(doc, 'cone', 'Cone', [], id)
  const read = readSceneDocument({ ...doc, createdAt: CRIADO_EM, updatedAt: CRIADO_EM })
  if (read.status !== 'valid') throw Error(`A peça larga não é um modelo válido: ${read.status}`)
  return read.document
}

/** O modelo de exemplo como o Molda o guarda e envia (a entrega do bloco). */
export const moldaDaPecaJson = () => sceneToJson(moldaDaPeca())

/** O GLB do foguete (ou da peça larga), pelo mesmo codificador da exportação do Molda para o Estúdio. */
export async function glbDaPeca(qual: 'foguete' | 'larga' = 'foguete'): Promise<Uint8Array> {
  const doc = qual === 'larga' ? moldaDaPecaLarga() : moldaDaPeca()
  const result = await encodeSceneFile(doc, { allowLosses: false, animatedPaint: true })
  return result.bytes
}

/** O modelo como a vaga de arte o põe nos materiais do jogo (o host faz isso na aula). */
export async function pecaDeExemplo(qual: 'foguete' | 'larga' = 'foguete'): Promise<ProjectAsset> {
  return {
    id: `lesson-art-${VAGA_PECA}`,
    name: VAGA_PECA,
    kind: 'model3d',
    source: 'lesson-art',
    dataUrl: `data:model/gltf-binary;base64,${Buffer.from(await glbDaPeca(qual)).toString('base64')}`,
    originalFileName: `${VAGA_PECA}.glb`,
  }
}

// ── A cena 3D da Aula 2 ──────────────────────────────────────────────────────

const HEROI: ProjectAsset = {
  id: 'example-heroi-do-molda',
  name: MODELO_DO_HEROI,
  kind: 'model3d',
  dataUrl: HEROI_DO_MOLDA_GLB,
  originalFileName: `${MODELO_DO_HEROI}.glb`,
  source: 'library',
  libId: 'example-heroi-do-molda',
}

/**
 * O programa do exemplo "Meu herói do Molda", com a base dourada. No gabarito, a peça que cai em
 * cima da base e o desafio extra: quando o herói encosta na peça, a mensagem do canto muda.
 */
export function fonteDaCena(qual: 'inicio' | 'gabarito'): string {
  const g = qual === 'gabarito'
  const { x, y, z } = LUGAR_DA_PECA
  return `const cena = SZGame3D.createFullscreenScene("#7dd3fc");
const chao = SZGame3D.createBlock(cena, { width: ${CHAO.largura}, height: 1, depth: ${CHAO.fundo}, color: "#4ade80" });
SZGame3D.setPosition(chao, 0, -0.5, 0);
const base = SZGame3D.createBlock(cena, { width: ${BASE.lado}, height: ${BASE.altura}, depth: ${BASE.lado}, color: "#fbbf24" });
SZGame3D.setPosition(base, ${BASE.x}, ${BASE.altura / 2}, ${BASE.z});
${g ? `const ${OBJETO_PECA} = SZGame3D.createModelFile(cena, "${VAGA_PECA}", ${TAMANHO_DA_PECA});\nSZGame3D.setPosition(${OBJETO_PECA}, ${x}, ${y}, ${z});\n` : ''}const heroi = SZGame3D.createModelFile(cena, "${MODELO_DO_HEROI}", 2);
SZGame3D.setPosition(heroi, 0, 1.5, 0);
SZGame3D.walkArea(heroi, ${-(CHAO.largura / 2 - 0.5)}, ${CHAO.largura / 2 - 0.5}, ${-(CHAO.fundo / 2 - 0.5)}, ${CHAO.fundo / 2 - 0.5});
SZGame3D.walkAnimations(heroi, "Acenar", "Esticar");
SZGame3D.frameScene(cena, ${CHAO.largura}, 6, ${CHAO.fundo});
SZGame3D.hudText("top-left", ${JSON.stringify(DICA_DO_CANTO)});
SZGame3D.onKey("Space", () => {
  SZGame3D.jump(heroi, 6);
  SZGame3D.playEffect("jump");
});
${g ? `SZGame3D.onTouch(heroi, ${OBJETO_PECA}, () => {\n  SZGame3D.hudText("top-left", ${JSON.stringify(ACHEI)});\n});\n` : ''}SZGame3D.animate(cena, () => {
  SZGame3D.topDown(heroi, 4);
  SZGame3D.applyGravity(heroi, chao);
${g ? `  SZGame3D.applyGravity(${OBJETO_PECA}, base);\n` : ''}});
`
}

/** O espaço entre as áreas no canvas (a linha mais longa é a da base). */
const COLUNAS_DAS_AREAS = 760

/** O projeto da Aula 2: o de entrada (sem a peça) ou o gabarito (com o foguete nos materiais). */
export async function montarProjetoMinhaPeca(qual: 'inicio' | 'gabarito'): Promise<Project> {
  const ir = normalizeSZIR({
    html: [],
    css: [],
    js: parseJS(fonteDaCena(qual)),
    extensions: [{ extensionId: 'game-3d' }],
  })
  const nome = 'Minha peça no jogo'
  return {
    ...createEmptyProject(`minha-peca-${qual === 'inicio' ? 'inicio' : 'referencia'}`, nome),
    createdAt: 0,
    updatedAt: 0,
    ir,
    blocksState: buildWorkspaceStateFromIR(ir, { colGap: COLUNAS_DAS_AREAS }),
    files: generateProjectFiles({ ir, projectName: nome }),
    assets: qual === 'inicio' ? [HEROI] : [HEROI, await pecaDeExemplo()],
    installedExtensions: [{ id: 'game-3d', version: gameThreeDManifest.version, installedAt: 0 }],
  }
}

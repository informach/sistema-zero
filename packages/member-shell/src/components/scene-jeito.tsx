'use client'

import type {
  JeitoSceneId,
  SceneAction,
  SceneCast,
  SceneState,
} from '@sistemazero/core/learning/scene'
import type { ComponentType } from 'react'
import {
  JeitoAparenciaRegraControls,
  JeitoAparenciaRegraStage,
} from './scene-jeito-aparencia-regra'
import { JeitoCamadasControls, JeitoCamadasStage } from './scene-jeito-camadas'
import { JeitoFolhaQuadrosControls, JeitoFolhaQuadrosStage } from './scene-jeito-folha-quadros'
import {
  JeitoPedrasAnimadasControls,
  JeitoPedrasAnimadasStage,
} from './scene-jeito-pedras-animadas'
import { JeitoPixelGradeControls, JeitoPixelGradeStage } from './scene-jeito-pixel-grade'
import { JeitoQuadrosControls, JeitoQuadrosStage } from './scene-jeito-quadros'
import {
  JeitoVersaoPublicadaControls,
  JeitoVersaoPublicadaStage,
} from './scene-jeito-versao-publicada'
import { JeitoVetorFormasControls, JeitoVetorFormasStage } from './scene-jeito-vetor-formas'

/**
 * ⭐ O REGISTRO das telas das cenas `jeito-*` (O Jogo do Meu Jeito reescrito, 29/11/2026): o palco e
 * a bancada de cada cena. O `ExplorationStage` e o `LessonSceneControls` despacham por aqui, cada
 * um numa linha só que não muda mais (o `Record` reprova a cena nova sem tela).
 *
 * Cena nova: `scene-jeito-<nome>.tsx` (palco + bancada, copie `scene-jeito-folha-quadros.tsx`), uma
 * linha AQUI, a tela livre em `scene-livre/jeito.ts` e os exemplos da faixa em
 * `scene-jeito-amostras.ts`.
 * ⚠️ Só componentes declarados com `function`: este objeto é montado na carga do módulo, e as telas
 * importam o `exploration-stage` (que importa este arquivo). Função declarada já existe no ciclo;
 * uma `const` ainda não.
 */
export interface TelaDoJeito {
  Palco: ComponentType<{ state: SceneState; cast?: SceneCast }>
  Bancada: ComponentType<{ state: SceneState; dispatch: (action: SceneAction) => void }>
}

export const TELAS_DO_JEITO: Readonly<Record<JeitoSceneId, TelaDoJeito>> = {
  'jeito-folha-quadros': { Palco: JeitoFolhaQuadrosStage, Bancada: JeitoFolhaQuadrosControls },
  'jeito-aparencia-regra': {
    Palco: JeitoAparenciaRegraStage,
    Bancada: JeitoAparenciaRegraControls,
  },
  'jeito-versao-publicada': {
    Palco: JeitoVersaoPublicadaStage,
    Bancada: JeitoVersaoPublicadaControls,
  },
  'jeito-pixel-grade': { Palco: JeitoPixelGradeStage, Bancada: JeitoPixelGradeControls },
  'jeito-quadros': { Palco: JeitoQuadrosStage, Bancada: JeitoQuadrosControls },
  'jeito-pedras-animadas': {
    Palco: JeitoPedrasAnimadasStage,
    Bancada: JeitoPedrasAnimadasControls,
  },
  'jeito-vetor-formas': { Palco: JeitoVetorFormasStage, Bancada: JeitoVetorFormasControls },
  'jeito-camadas': { Palco: JeitoCamadasStage, Bancada: JeitoCamadasControls },
  // ⭐ A próxima cena `jeito-*` AQUI.
}

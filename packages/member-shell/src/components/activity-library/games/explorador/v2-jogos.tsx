'use client'

import type { ExploradorFiguras, ExploradorJogos } from './tipos'
import { CodigosCartao, CodigosJogo } from './v2-codigos'
import { GirosCartao, GirosJogo } from './v2-giros'
import { MedidasCartao, MedidasJogo } from './v2-medidas'
import { NivelarCartao, NivelarJogo } from './v2-nivelar'

/**
 * Explorador Avançado · acampamento 2: Medir e organizar (V05–V08). Arquivo do agente deste acampamento: só
 * ele mexe aqui e nos `v2-*.tsx`. Cada mecânica liga o seu componente; sem componente, o jogo
 * ainda não tem tela. Peças comuns do Avançado: `PlacaConferir` com os rótulos da placa
 * (`placa-conferir.tsx`: “Vale sempre” / “Não vale”) e `PainelPorque` (`porque.tsx`).
 */
export const V2_JOGOS: ExploradorJogos = {
  medidas: MedidasJogo,
  giros: GirosJogo,
  codigos: CodigosJogo,
  nivelar: NivelarJogo,
}

/** As figuras dos cartões A–E deste acampamento. */
export const V2_FIGURAS: ExploradorFiguras = {
  medidas: (config) => (config.card ? <MedidasCartao config={config} /> : null),
  giros: (config) => (config.card ? <GirosCartao config={config} /> : null),
  codigos: (config) => (config.card ? <CodigosCartao config={config} /> : null),
  nivelar: (config) => (config.card ? <NivelarCartao config={config} /> : null),
}

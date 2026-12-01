'use client'

import { FOLHA_DA_NAVE, NAVE_FOGO } from '@sistemazero/core/learning/scene'

// ⚠️ O enquadramento COMUM (560 × 300): as sete cenas nasceram de novo neste lote, e cena nova herda
// o `SCENE_VIEW` em vez de escolher o seu (`tests/scene-identity.test.ts`).

/**
 * O ATELIÊ de O Jogo do Meu Jeito, redesenhado no lote 5 do Raio-X (16/09/2026, G4).
 *
 * ⭐⭐ As sete cenas de desenho são a PONTE entre a aula e o Pinta, e o desenho não era o da aula: o
 * Dino do Corre Dino ANDAVA entre os quadros (a Aula 3 chama isso de erro), o espelho tinha um eixo
 * que o Pinta não tem, a pedra de pixel tinha outra silhueta que a de vetor, a folha era de 64 × 64
 * com quatro Dinos, a sombra "da mesma cor" era verde-oliva. Aqui o desenho É o da aula:
 * - a NAVE 32 × 32 com o fogo pequeno e o grande (`frames`, `onion-skin`, `sheet-vs-sprite`), com o
 *   corpo sempre igual e só o fogo mudando;
 * - a grade 16 × 16 com o MEIO fixo e os dois espelhos do Pinta (`symmetry`);
 * - a MESMA curva em vetor e rasterizada em 16 × 16, numa lupa só (`pixel-vector`);
 * - a pedra do asteroide sobre o xadrez do "Sem cor" (`fill-stroke`) e a bola em três tons de azul
 *   (`shading`).
 *
 * ⚠️⚠️ Nenhuma delas desenha papel do ELENCO (`SCENE_ROLES` do core as lista vazias): o desenho é o
 * que a criança fez no Pinta, e não uma figura que troca de curso para curso.
 * ⚠️ As réguas (o tamanho do fogo, as marcas do espelho, a lupa, o recorte) moram no core
 * (`atelie.ts`): o motor, a faixa e este palco dizem a mesma coisa.
 * ⚠️ Rótulo dentro do SVG com 18 unidades ou mais: num celular de 360 px o palco encolhe a ~60%, e os
 * rótulos de 11 e 12 viravam 6 px (relatório g4).
 */

type Retangulo = readonly [number, number, number, number]

/* ── A nave 32 × 32 ───────────────────────────────────────────────────────────────────────────── */

/** O casco da nave na grade de 32: bico, cabeça, corpo e as duas asas. Simétrico em volta do 16. */
const CASCO: readonly Retangulo[] = [
  [15, 2, 2, 3],
  [13, 5, 6, 4],
  [11, 9, 10, 11],
  [5, 13, 6, 5],
  [21, 13, 6, 5],
]
/** As pontas vermelhas (o bico e as pontas das asas). */
const ALETAS: readonly Retangulo[] = [
  [15, 2, 2, 1],
  [5, 11, 2, 2],
  [25, 11, 2, 2],
]
const JANELA: Retangulo = [14, 8, 4, 5]

/** O fogo de `tamanho` linhas saindo do corpo na linha 20: largo, depois mais fino na ponta. */
function linhasDoFogo(tamanho: number): { fogo: Retangulo[]; miolo: Retangulo[] } {
  const fogo: Retangulo[] = []
  const miolo: Retangulo[] = []
  for (let r = 0; r < tamanho; r++) {
    const y = NAVE_FOGO.saida + r
    const resto = tamanho - r
    fogo.push(resto === 1 ? [15, y, 2, 1] : resto === 2 ? [14, y, 4, 1] : [13, y, 6, 1])
    if (r < Math.ceil(tamanho / 2)) miolo.push([15, y, 2, 1])
  }
  return { fogo, miolo }
}

const caminho = (retangulos: readonly Retangulo[]) =>
  retangulos.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}Z`).join('')

/** O corpo da nave, na origem da grade de 32. ⚠️ Pintado UMA vez: ele não muda entre os quadros. */
function CorpoDaNave() {
  return (
    <g data-corpo-da-nave>
      <path className="text-primary" fill="currentColor" d={caminho(CASCO)} />
      <path className="fill-scene-fin" d={caminho(ALETAS)} />
      <path className="fill-scene-window" d={caminho([JANELA])} />
    </g>
  )
}

/** O contorno de fora do fogo de `tamanho` linhas: desce pela direita e sobe pela esquerda. */
function contornoDoFogo(tamanho: number) {
  const { fogo } = linhasDoFogo(tamanho)
  const [x0 = 0, y0 = 0] = fogo[0] ?? []
  let d = `M${x0} ${y0}`
  for (const [x, y, w] of fogo) d += `H${x + w}V${y + 1}`
  for (const [x, y] of [...fogo].reverse()) d += `H${x}V${y}`
  return `${d}Z`
}

/** O fogo de uma nave, com `tamanho` linhas (`NAVE_FOGO.pequeno` ou `grande`, ou o do fantasma). */
function FogoDaNave({ tamanho, fantasma = false }: { tamanho: number; fantasma?: boolean }) {
  const { fogo, miolo } = linhasDoFogo(tamanho)
  if (fantasma)
    return (
      /* ⚠️⚠️ O fantasma é SÓ o contorno tracejado do fogo 1, POR CIMA do fogo 2 inteiro. No Pinta ele
         fica por baixo, mas lá o quadro novo costuma ter quadradinhos vazios; aqui o fogo 2 é sempre
         maior que o 1 e o cobriria inteiro. ⚠️⚠️ E SEM preenchimento (consertos do review da onda B do
         lote 5, A2): o claro a 55% cobria o começo do fogo 2, o laranja só aparecia embaixo dele, e a
         imagem lia "o fogo 2 é o 1 que DESCEU", o erro que a Aula 3 manda desfazer. */
      <g data-fogo={tamanho} data-fantasma>
        <path
          className="fill-none stroke-scene-a"
          d={contornoDoFogo(tamanho)}
          strokeWidth="2.5"
          strokeDasharray="5 3"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    )
  return (
    <g data-fogo={tamanho}>
      <path className="fill-scene-flame" d={caminho(fogo)} />
      <path className="fill-scene-flame-core" d={caminho(miolo)} />
    </g>
  )
}

/** A nave inteira de um quadro, na origem da grade de 32. */
function NaveDoQuadro({ quadro }: { quadro: number }) {
  return (
    <>
      <FogoDaNave tamanho={quadro === 2 ? NAVE_FOGO.grande : NAVE_FOGO.pequeno} />
      <CorpoDaNave />
    </>
  )
}

/* ── sheet-vs-sprite ──────────────────────────────────────────────────────────────────────────── */

/**
 * A folha de 64 × 32: a nave do quadro 1 (fogo pequeno) e a do quadro 2 (fogo grande).
 * ⚠️ Exportada para a folha de quadros do Meu Jeito (`scene-jeito-folha-quadros.tsx`, 29/11/2026),
 * que mostra o MESMO desenho no jogo: lá, `fundo={false}` tira o papel (a imagem no jogo é
 * transparente fora da nave).
 */
export function FolhaDaNave({ fundo = true }: { fundo?: boolean } = {}) {
  return (
    <>
      {fundo && (
        <rect
          className="fill-scene-card"
          width={FOLHA_DA_NAVE.largura}
          height={FOLHA_DA_NAVE.altura}
        />
      )}
      <NaveDoQuadro quadro={1} />
      <g transform={`translate(${FOLHA_DA_NAVE.quadro} 0)`}>
        <NaveDoQuadro quadro={2} />
      </g>
    </>
  )
}

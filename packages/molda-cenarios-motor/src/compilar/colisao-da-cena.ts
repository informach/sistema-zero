import type { PacoteCompilado } from '@sistemazero/molda-cenarios-core/compilar'
import { type AguaDeCenario, prepararConsultaDaAgua } from '@sistemazero/molda-cenarios-core/v2'
import { Box3, Matrix4, Vector3 } from 'three'
import { lerGlb, type ModeloCarregado } from '../modelos'
import { type CampoDeColisao, limitesDoCampo } from '../teste/campo'
import { type FonteDeColisao, MundoDoTeste } from '../teste/colisoes'
import { conferirConteudoCompilado } from './conteudo'

/**
 * A COLISÃO de uma cena compilada, sem desenhar nada (Multiplayer, MP-36 e MP-38, 28/12/2026): o
 * mesmo chão e as mesmas paredes em que o jogo individual anda, para o kernel da partida.
 *
 * Os triângulos saem do MESMO caminho do `carregarCenaNoThree` na carga inteira (`'tudo'`): os
 * arquivos de colisão lidos pelo `lerGlb`, cada parte com a matriz da colisão vezes a da parte, e o
 * `MundoDoTeste` montado com elas, sem colisores externos nem mar externo. Só não carrega os nós
 * desenhados, as texturas nem a água animada. O relevo em campo (plano "Mundos de 2 km") volta à
 * parte, como alturas: o kernel o recebe como heightfield, que custa muito menos que triângulos.
 *
 * Nada aqui muda o jogo individual: é um módulo à parte, que o runtime da cena não importa.
 */
export interface ColisaoDaCena {
  /** Os triângulos das colisões (sem o relevo em campo), nove números por triângulo, em metros. */
  readonly triangulos: Float64Array
  /** O relevo em campo, ou `null` (o terreno de sempre já vem nos triângulos). */
  readonly campo: CampoDeColisao | null
  /** A caixa de tudo o que colide (triângulos e campo); vazia numa cena sem colisão. */
  readonly volume: Box3
  /**
   * O chão mais baixo do `MundoDoTeste` (`limiteInferior`, a mesma conta do jogo individual: a caixa
   * das fontes de colisão e do campo), ou `null` numa cena sem colisão. O Mundo 3D resgata quem cai
   * 100 m abaixo dele (MP-38, 29/12/2026).
   */
  readonly limiteInferior: number | null
  /**
   * As águas da cena, como o jogo individual as consulta (`AguasDoTeste`, a lista inteira da cena;
   * quem lê filtra as escondidas, as sem nado e as cachoeiras, como ele). MP-38, 29/12/2026.
   */
  readonly aguas: readonly AguaDeCenario[]
  /**
   * A lâmina de cada rio, os MESMOS triângulos em que o jogo consulta o nível dele
   * (`prepararConsultaDaAgua(...).superficie`): posições (x, nível, z) e índices.
   */
  readonly laminas: readonly {
    readonly id: string
    readonly posicoes: readonly number[]
    readonly indices: readonly number[]
  }[]
}

/** O teto da consulta de triângulos do `MundoDoTeste` (a mesma régua dele). */
export const TRIANGULOS_DA_COLISAO_MAXIMO = 100_000

/**
 * Lê a colisão da cena. Lança com a frase do problema (pacote inválido, triângulos demais para a
 * consulta) antes de devolver qualquer coisa.
 */
export async function lerColisaoDaCena(
  pacote: PacoteCompilado,
  sinal: AbortSignal,
): Promise<ColisaoDaCena> {
  sinal.throwIfAborted()
  const conferido = await conferirConteudoCompilado(pacote.cena, pacote.arquivos, sinal),
    dados = conferido.cena
  const campo: CampoDeColisao | null =
    dados.terreno?.relevo && conferido.terreno
      ? {
          origem: dados.terreno.origem,
          passo: dados.terreno.passo,
          colunas: dados.terreno.colunas,
          linhas: dados.terreno.linhas,
          alturas: conferido.terreno.alturas,
          ...(conferido.terreno.buracos ? { buracos: conferido.terreno.buracos } : {}),
        }
      : null
  const modelos = new Map<string, ModeloCarregado>()
  let mundo: MundoDoTeste | null = null
  try {
    for (const c of dados.colisoes) {
      sinal.throwIfAborted()
      if (modelos.has(c.arquivo)) continue
      const bytes = pacote.arquivos.get(c.arquivo)
      if (!bytes) throw Error('A cena compilada não tem um arquivo de colisão.')
      modelos.set(c.arquivo, await lerGlb(bytes.slice().buffer))
    }
    const fontes: FonteDeColisao[] = []
    for (const c of dados.colisoes) {
      const matriz = new Matrix4().fromArray(c.matriz)
      for (const p of modelos.get(c.arquivo)!.partes)
        fontes.push({
          ...(c.entidade ? { objeto: c.entidade } : {}),
          geometria: p.geometria,
          matriz: matriz.clone().multiply(p.matriz),
        })
    }
    mundo = new MundoDoTeste(fontes)
    const tudo = new Box3(new Vector3(-1e7, -1e7, -1e7), new Vector3(1e7, 1e7, 1e7))
    const triangulos = mundo.triangulosNaCaixa(tudo, TRIANGULOS_DA_COLISAO_MAXIMO)
    const volume = new Box3()
    for (let i = 0; i < triangulos.length; i += 3)
      volume.expandByPoint(new Vector3(triangulos[i], triangulos[i + 1], triangulos[i + 2]))
    if (campo) {
      let min = Number.POSITIVE_INFINITY,
        max = Number.NEGATIVE_INFINITY
      for (let i = 0; i < campo.alturas.length; i++) {
        const h = campo.alturas[i] as number
        if (h < min) min = h
        if (h > max) max = h
      }
      volume.expandByPoint(new Vector3(campo.origem.x, min, campo.origem.z))
      volume.expandByPoint(
        new Vector3(
          campo.origem.x + campo.colunas * campo.passo,
          max,
          campo.origem.z + campo.linhas * campo.passo,
        ),
      )
    }
    // O jogo individual monta o `MundoDoTeste` com o campo (`runtime-three.ts`): o limite dele é a
    // caixa das fontes unida à do campo (`teste/colisoes.ts`).
    const fundoDasFontes = mundo.limiteInferior,
      fundoDoCampo = campo ? limitesDoCampo(campo).min.y : null,
      limiteInferior =
        fundoDasFontes === null
          ? fundoDoCampo
          : fundoDoCampo === null
            ? fundoDasFontes
            : Math.min(fundoDasFontes, fundoDoCampo)
    return {
      triangulos,
      campo,
      volume,
      limiteInferior,
      aguas: structuredClone(dados.aguas),
      laminas: dados.aguas.flatMap((agua) => {
        if (agua.tipo !== 'rio') return []
        const superficie = prepararConsultaDaAgua(agua).superficie
        return superficie
          ? [
              {
                id: agua.id,
                posicoes: Array.from(superficie.posicoes),
                indices: Array.from(superficie.indices),
              },
            ]
          : []
      }),
    }
  } finally {
    mundo?.descartar()
    for (const m of modelos.values()) m.descartar()
  }
}

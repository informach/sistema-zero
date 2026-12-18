/**
 * As versões na tela do Visionário em pixel (18/12/2026, plano §A): o protótipo guardado ao passar
 * para a arte final e os estudos do "Começar por aqui", em cima das versões do formato
 * (`core/pixelVersions.ts`). Funções PURAS, as mesmas regras do vetor (`passarParaArte` em
 * `../visionario.ts`, `abrirEstudo`/`sairDoEstudo` em `../arquiteto.ts`), com os mesmos nomes de
 * versão. Cada uma devolve o desenho novo (um commit = um Desfazer) ou `null`.
 */
import { restorePixelVersion, savePixelVersion } from '../../../../core/pixelVersions'
import type { PixelLayeredAsset } from '../../../../core/project'
import { ARQUITETO_COPY as C } from '../arquitetoCopy'
import { comVisionario } from '../visionario'
import { VISIONARIO_COPY as V } from '../visionarioCopy'

/**
 * "Passar para a arte final": guarda a versão "Protótipo" e escreve `fase`/`prototipoVersao`, num
 * desenho só. `null` quando as versões não comportam o protótipo.
 */
export function passarParaArteNoPixel<A extends PixelLayeredAsset>(
  asset: A,
  options: { now: number; id: string },
): A | null {
  const salvo = savePixelVersion(asset, {
    name: V.nomeDoPrototipo,
    now: options.now,
    id: options.id,
    why: V.porqueDoPrototipo,
  })
  if (!salvo) return null
  return comVisionario(salvo, { fase: 'arte', prototipoVersao: options.id })
}

/** Abrir um estudo: guarda o desenho de agora numa versão temporária ("Antes do estudo de …"). */
export function abrirEstudoNoPixel<A extends PixelLayeredAsset>(
  asset: A,
  titulo: string,
  options: { now: number; id: string },
): A | null {
  return savePixelVersion(asset, {
    name: C.antesDoEstudo(titulo),
    now: options.now,
    id: options.id,
    why: C.porqueDoEstudo,
  })
}

/**
 * "Voltar ao desenho": o desenho volta ao de antes do estudo; o estudo fica em Versões com o nome
 * dele ("Estudo de …") e a versão temporária sai. `null` se a temporária sumiu.
 */
export function sairDoEstudoNoPixel<A extends PixelLayeredAsset>(
  asset: A,
  estudoId: string,
  titulo: string,
  options: { now: number; newId: string },
): A | null {
  const voltou = restorePixelVersion(asset, estudoId, options)
  if (!voltou) return null
  const versions = (voltou.versions ?? [])
    .filter((versao) => versao.id !== estudoId)
    .map((versao) =>
      versao.id === options.newId ? { ...versao, name: C.nomeDoEstudo(titulo) } : versao,
    )
  const { versions: _antes, ...resto } = voltou
  return (versions.length ? { ...resto, versions } : resto) as A
}

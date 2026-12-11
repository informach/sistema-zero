import type { OrigemDoPost, TipoDeOrigem } from '@sistemazero/core/mural/origem'
import type { ProjectAsset } from './projectAssets'

/** Uma linha do "De onde veio": a chave do texto e quantos recursos ela conta. */
export interface OrigemDoProjeto {
  chave:
    | 'share.origin.pinta'
    | 'share.origin.molda'
    | 'share.origin.lesson'
    | 'share.origin.library'
    | 'share.origin.upload'
    | 'share.origin.licensed'
    | 'share.origin.recorded'
  count: number
}

/**
 * De onde vieram os recursos do projeto (proposta visual do Construtor, 11/12/2026, prancha P10):
 * os desenhos do Pinta e os modelos do Molda da criança, a arte da aula, a biblioteca do Estúdio,
 * os arquivos enviados (com licença contada à parte) e os sons gravados. Só o que o projeto já
 * guarda em cada recurso; nada é adivinhado pelo nome do arquivo.
 */
export function origensDoProjeto(assets: readonly ProjectAsset[] | undefined): OrigemDoProjeto[] {
  const conta = new Map<OrigemDoProjeto['chave'], number>()
  const soma = (chave: OrigemDoProjeto['chave']) => conta.set(chave, (conta.get(chave) ?? 0) + 1)
  for (const asset of assets ?? []) {
    if (asset.capture === 'microphone') soma('share.origin.recorded')
    else if (asset.source === 'lesson-art') soma('share.origin.lesson')
    else if (asset.libOrigin === 'pinta') soma('share.origin.pinta')
    else if (asset.libOrigin === 'molda') soma('share.origin.molda')
    else if (asset.license) soma('share.origin.licensed')
    else if (asset.source === 'library') soma('share.origin.library')
    else soma('share.origin.upload')
  }
  const ordem: OrigemDoProjeto['chave'][] = [
    'share.origin.pinta',
    'share.origin.molda',
    'share.origin.lesson',
    'share.origin.library',
    'share.origin.licensed',
    'share.origin.upload',
    'share.origin.recorded',
  ]
  return ordem.flatMap((chave) => {
    const count = conta.get(chave)
    return count ? [{ chave, count }] : []
  })
}

/**
 * A origem como dado do post (o que a publicação manda ao host): o tipo é o sufixo da chave
 * `share.origin.*`. Desde 11/12/2026 ela não vai mais colada na descrição.
 */
export function origemParaOPost(origens: readonly OrigemDoProjeto[]): OrigemDoPost {
  return origens.map((origem) => ({ tipo: TIPO_DA_CHAVE[origem.chave], quantidade: origem.count }))
}

const TIPO_DA_CHAVE: Record<OrigemDoProjeto['chave'], TipoDeOrigem> = {
  'share.origin.pinta': 'pinta',
  'share.origin.molda': 'molda',
  'share.origin.lesson': 'lesson',
  'share.origin.library': 'library',
  'share.origin.upload': 'upload',
  'share.origin.licensed': 'licensed',
  'share.origin.recorded': 'recorded',
}

/** O separador que os posts antigos usavam entre a descrição da criança e o "De onde veio". */
export const ORIGEM_SEPARADOR = '\n\n'

/**
 * Tira de uma descrição já publicada o "De onde veio" que o diálogo juntava até 11/12/2026: o post
 * antigo atualizado sai com a descrição limpa e a origem como dado.
 */
export function semOrigem(descricao: string, prefixo: string): string {
  const marca = `${ORIGEM_SEPARADOR}${prefixo}`
  const i = descricao.lastIndexOf(marca)
  return i >= 0 ? descricao.slice(0, i) : descricao
}

/**
 * O "O que você fez e testou" do Inventor (proposta visual de 11/12/2026, prancha P11): uma linha
 * depois do "Como jogar", dentro dos 280 caracteres do post. Na volta ao diálogo, a linha é separada
 * de novo para cada campo receber o seu texto.
 */
export const TESTEI_SEPARADOR = '\nTestei: '

export function juntarTestei(comoJogar: string, testei: string): string {
  const texto = testei.trim()
  return texto ? `${comoJogar.trim()}${TESTEI_SEPARADOR}${texto}` : comoJogar.trim()
}

export function separarTestei(descricao: string): { comoJogar: string; testei: string } {
  const i = descricao.lastIndexOf(TESTEI_SEPARADOR)
  return i >= 0
    ? { comoJogar: descricao.slice(0, i), testei: descricao.slice(i + TESTEI_SEPARADOR.length) }
    : { comoJogar: descricao, testei: '' }
}

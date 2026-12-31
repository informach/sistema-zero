import type { FerramentaDeCriar } from '@/lib/criar'

const exemplos: Record<FerramentaDeCriar, readonly [arquivo: string, descricao: string]> = {
  pensa: ['825a73660197a65d', 'Um plano para organizar personagens, desafios e regras.'],
  pinta: ['bd70473837c5ad76', 'Um cenário de praia com sol e estrela feito com formas simples.'],
  molda: ['8e9b839d809e653f', 'Uma casa em três dimensões montada peça por peça.'],
  estudio: ['6853576ed4a4d4f8', 'Blocos que movimentam um gato na praia para coletar estrelas.'],
  sonora: ['ed0895aab330b72b', 'Uma melodia no sintetizador, com uma nota em cada passo.'],
  'meu-computador': [
    '97e8db2037f5e405',
    'O programa Arquivos aberto, com os documentos deste computador.',
  ],
}
export function ExemploFerramenta({ tipo }: { tipo: FerramentaDeCriar }) {
  const [arquivo, descricao] = exemplos[tipo]
  return (
    <img
      loading="lazy"
      src={`/criar/${arquivo}.webp`}
      width={1440}
      height={820}
      className="max-h-[55dvh] w-full rounded-xl border border-border object-contain"
      alt={descricao}
    />
  )
}

import { Comeco, desde, Grade, passo, VerMais } from '@sistemazero/member-shell/components/kids'
import { Palette } from 'lucide-react'
import Link from 'next/link'
import type { DadosDoInicio } from '@/lib/inicio'
import { CartaoDaCriacao } from '../criar/cartao-da-criacao'
import { NaoAbriu } from '../moldura/nao-abriu'
import { Parte } from '../moldura/parte'
import { ToolArt } from '../tool-art'

/** As últimas criações da pessoa: 3 até o Construtor, 4 depois; 2 no tablet e no celular. */
export function MinhasCriacoes({
  faixa,
  criacoes,
  criacoesFalharam,
  semNenhuma = false,
}: Pick<DadosDoInicio, 'faixa' | 'criacoes' | 'criacoesFalharam'> & {
  /** A Faísca convida para a primeira criação. */
  semNenhuma?: boolean
}) {
  if (!criacoes.length && !criacoesFalharam && !semNenhuma) return null
  const quantas = passo(faixa, { faisca: 3, inventor: 4 }) as 3 | 4
  return (
    <Parte
      id="inicio-criacoes"
      titulo="Minhas criações"
      ouvir={desde(faixa, 'construtor') ? null : ['Minhas criações.']}
      lado={
        criacoes.length ? (
          // No celular da Faísca, quem leva a todas é o Criar, logo acima.
          <VerMais
            como={Link}
            href="/criar"
            prefetch={false}
            className={faixa === 'faisca' ? 'max-sm:hidden' : undefined}
          >
            Ver todas
          </VerMais>
        ) : null
      }
    >
      {criacoes.length ? (
        <Grade
          colunas={quantas}
          noTablet={2}
          className={faixa === 'faisca' ? 'max-sm:grid-cols-2' : undefined}
        >
          {criacoes.slice(0, quantas).map((criacao, i) => (
            <li
              key={`${criacao.href}|${criacao.title}`}
              className={i < 2 ? undefined : 'max-lg:hidden'}
            >
              <CartaoDaCriacao criacao={criacao} />
            </li>
          ))}
        </Grade>
      ) : criacoesFalharam ? (
        <NaoAbriu
          titulo="Suas criações não vieram agora"
          frase="Elas continuam guardadas."
          nivel="h3"
        />
      ) : (
        <Comeco
          como={Link}
          href="/criar"
          prefetch={false}
          nome="Faça sua primeira criação"
          icone={Palette}
          cor="roxo"
          arte={<ToolArt tool="pinta" />}
        />
      )}
      {desde(faixa, 'visionario') && criacoes.length ? (
        <p className="kz-apoio">
          Trabalhos que estão só neste aparelho ficam nas galerias das ferramentas.
        </p>
      ) : null}
    </Parte>
  )
}

'use client'

import { Botao, desde, Foto, Ladrilho, Recado } from '@sistemazero/member-shell/components/kids'
import { Lock, Play } from 'lucide-react'
import Link from '@/components/kids/learning-link'
import type { AulaDoCurso } from '@/lib/curso'
import { capaDoCurso } from '../curso/capa'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useFaixa } from '../moldura/faixa'
import { voltarPara } from '../nav'

/**
 * A aula que ainda espera outra. Até o Explorador e do Arquiteto em diante o botão vai direto para a
 * aula que falta; no Construtor e no Inventor ele volta ao curso.
 *
 * O texto conta o que acontece e não dá ordem: a aula de antes pode ter um bloco "em breve", e ninguém
 * consegue terminar essa hoje.
 */
export function AulaTrancada({
  curso,
  aula,
  antes,
}: {
  curso: { readonly href: string; readonly titulo: string; readonly capa: string | null }
  aula: Pick<AulaDoCurso, 'numero' | 'titulo'> | null
  /** A aula que abre esta. */
  antes: (Pick<AulaDoCurso, 'numero' | 'titulo'> & { readonly href: string }) | null
}) {
  const faixa = useFaixa() ?? 'construtor'
  const crianca = !desde(faixa, 'construtor')
  const titulo = !crianca
    ? 'Aula trancada'
    : !antes || !aula
      ? 'Esta aula abre quando você terminar a de antes'
      : faixa === 'faisca'
        ? `Antes, termine “${antes.titulo}”`
        : `A aula ${aula.numero} abre quando você terminar a aula ${antes.numero}`
  const frase = crianca
    ? null
    : 'Uma aula de cada vez. Esta aula abre quando você concluir a anterior. Confira o que falta nela.'
  const direto = crianca || desde(faixa, 'arquiteto') ? antes : null
  const botao = !direto
    ? 'Voltar ao curso'
    : faixa === 'faisca'
      ? 'Ir para a aula'
      : crianca
        ? `Voltar para a aula ${direto.numero}`
        : 'Ir para a aula anterior'
  return (
    <>
      <AltoDaPagina
        titulo={aula?.titulo ?? curso.titulo}
        frase={aula ? curso.titulo : null}
        fala={[aula?.titulo ?? curso.titulo]}
        voltar={voltarPara(curso.href, 'o curso')}
      />
      <Recado
        titulo={titulo}
        figura={
          <span className="relative block w-100 flex-none">
            <Foto src={capaDoCurso(curso.capa)} className="saturate-[.35]" />
            <Ladrilho
              icone={Lock}
              cor="noite"
              className="absolute inset-0 m-auto [--kz-lado:calc(var(--fx-toque-g)*1.1)]"
            />
          </span>
        }
        ouvir={[`${titulo}.`, frase ?? '']}
        acoes={
          <Botao
            papel="seguir"
            grande
            icone={Play}
            como={Link}
            href={direto?.href ?? curso.href}
            prefetch={false}
          >
            {botao}
          </Botao>
        }
      >
        {frase}
      </Recado>
    </>
  )
}

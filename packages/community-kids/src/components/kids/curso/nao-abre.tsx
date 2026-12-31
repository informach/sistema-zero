'use client'

import { Botao, desde, Recado } from '@sistemazero/member-shell/components/kids'
import { ArrowLeft, CircleHelp, Route } from 'lucide-react'
import Link from 'next/link'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { PedirAjuda } from '../moldura/pedir-ajuda'
import { palavraDaVolta } from './volta'

/** Um curso fechado ou que não existe: outra etapa da trilha e quem ajuda na idade da pessoa. */
export function CursoNaoAbre({
  voltar,
  semAcesso = false,
}: {
  semAcesso?: boolean
  voltar: { readonly href: string; readonly label: string }
}) {
  const faixa = useFaixa() ?? 'construtor'
  const crianca = !desde(faixa, 'construtor')
  const jovem = desde(faixa, 'arquiteto')
  const titulo =
    faixa === 'explorador' ? 'Este curso ainda não abre para você' : 'Este curso não abre agora'
  const frase = semAcesso
    ? 'Você pode escolher outra etapa da trilha.'
    : crianca
      ? 'Mostre esta tela para um adulto.'
      : `Você pode escolher outra etapa da trilha. ${
          jovem
            ? 'Se achar que deveria abrir, veja em Como fazer.'
            : 'Se precisar de ajuda, chame um adulto.'
        }`
  const saida = (papel: 'seguir' | 'outro') => (
    <Botao
      papel={papel}
      grande
      icone={faixa === 'faisca' ? Route : ArrowLeft}
      como={Link}
      href={voltar.href}
      prefetch={false}
    >
      {palavraDaVolta(faixa, voltar)}
    </Botao>
  )
  return (
    <>
      <AltoDaPagina titulo={null} fala={null} voltar={voltar} />
      <Recado
        nivel="h1"
        titulo={titulo}
        figura={crianca ? <Familia arte="adulto" faixa={faixa} /> : undefined}
        ouvir={[`${titulo}.`, frase]}
        acoes={
          semAcesso ? (
            <>
              <PedirAjuda topic="course" />
              {saida('outro')}
            </>
          ) : crianca ? (
            <>
              <ChamarAdulto grande />
              {saida('outro')}
            </>
          ) : (
            <>
              {saida('seguir')}
              {jovem ? (
                <Botao
                  papel="outro"
                  grande
                  icone={CircleHelp}
                  como={Link}
                  href="/como-fazer"
                  prefetch={false}
                >
                  Como fazer
                </Botao>
              ) : (
                <ChamarAdulto grande />
              )}
            </>
          )
        }
      >
        {frase}
      </Recado>
    </>
  )
}

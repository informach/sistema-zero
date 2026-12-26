'use client'

import { Desenho, tinta, Zappy } from '@sistemazero/member-shell/components/kids'
import { Users } from 'lucide-react'
import Link from 'next/link'
import { PeDaPorta, QuemEEsse } from './porta'

/** A primeira tela de quem ainda não entrou: a criança segue aqui, o responsável vai ao Família. */
export function QuemVaiEntrar({ crianca, responsavel }: { crianca: string; responsavel: string }) {
  const pergunta = 'Quem vai entrar?'
  const frase = 'Escolha o seu espaço na Comunidade dos Criadores.'
  return (
    <>
      <QuemEEsse
        dois
        id="entry-title"
        titulo={pergunta}
        frase={frase}
        ouvir={[pergunta, frase]}
        cartoes={
          <>
            <li>
              <Link href={crianca} className="kz-entrada__cartao" style={tinta('azul')}>
                <span className="kz-entrada__figura">
                  <Zappy pose="happy" />
                </span>
                <span className="kz-entrada__texto">
                  <strong className="kz-titulo">Eu sou criador(a)</strong>
                  <span>Entre para continuar seus cursos.</span>
                </span>
              </Link>
            </li>
            <li>
              <a href={responsavel} className="kz-entrada__cartao">
                <span className="kz-entrada__figura kz-entrada__figura--noite">
                  <Desenho icone={Users} />
                </span>
                <span className="kz-entrada__texto">
                  <strong className="kz-titulo">Eu sou responsável</strong>
                  <span>Preparar o acesso e acompanhar os filhos no Sistema Zero Família.</span>
                </span>
              </a>
            </li>
          </>
        }
      />
      <PeDaPorta voltar={null} ajuda="Preciso de ajuda para entrar" />
    </>
  )
}

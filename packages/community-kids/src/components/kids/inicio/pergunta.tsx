'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { KidsPlatformPreferences } from '@sistemazero/core/kids-platform'
import { desde, Escolhas, Nota, useInterativo } from '@sistemazero/member-shell/components/kids'
import { ListOrdered } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { experienciaDe, guardarExperiencia, perguntaDaFaixa } from '@/lib/onde-comecar'
import { savePlatformPreference } from '@/lib/save-platform-preference'
import { TEMAS_DO_INVENTOR, type TemaDoInventor, temaDoInventor } from '@/lib/temas-do-inventor'
import { Parte } from '../moldura/parte'

/** Uma pergunta curta que guarda a resposta na conta e refaz a sugestão da página. */
function Pergunta<T extends string>({
  id,
  titulo,
  frase,
  opcoes,
  resposta,
  comOuvir = false,
  viewerId,
  guardar,
}: {
  id: string
  titulo: string
  frase: string
  opcoes: readonly { valor: T; nome: string; frase?: string }[]
  resposta: T | undefined
  comOuvir?: boolean
  viewerId: string
  guardar: (valor: T) => Omit<KidsPlatformPreferences, 'version'>
}) {
  const router = useRouter()
  const pronta = useInterativo()
  const [escolhida, setEscolhida] = useState(resposta)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState(false)
  const responder = async (valor: T) => {
    if (salvando) return
    const antes = escolhida
    setEscolhida(valor)
    setErro(false)
    setSalvando(true)
    try {
      await savePlatformPreference(viewerId, guardar(valor))
      router.refresh()
    } catch {
      setEscolhida(antes)
      setErro(true)
    } finally {
      setSalvando(false)
    }
  }
  return (
    <Parte
      id={id}
      titulo={titulo}
      ouvir={comOuvir ? [titulo, frase, ...opcoes.map(({ nome }) => `${nome}.`)] : null}
    >
      <p className="kz-apoio">{frase}</p>
      <Escolhas
        desligada={!pronta || salvando}
        ladoALado
        rotulo={titulo}
        escolhidas={escolhida ? [escolhida] : []}
        onEscolher={(valor) => void responder(valor)}
        opcoes={opcoes.map(({ valor, nome, frase }) => ({
          id: valor,
          texto: frase ? (
            <>
              <b>{nome}</b>
              <span className="kz-apoio">{frase}</span>
            </>
          ) : (
            nome
          ),
        }))}
      />
      <p role="status" className={erro ? 'font-black' : 'sr-only'}>
        {erro ? 'Não conseguimos guardar agora. Tente de novo.' : ''}
      </p>
    </Parte>
  )
}

/** O que a pessoa já fez. A Faísca não tem a pergunta. */
export function PerguntaDaExperiencia({
  faixa,
  viewerId,
  preferencias,
}: {
  faixa: AgeBand
  viewerId: string | null
  preferencias: { priorBlocks?: boolean; priorCode?: boolean }
}) {
  const pergunta = perguntaDaFaixa(faixa)
  if (!pergunta || !viewerId) return null
  return (
    <Pergunta
      {...pergunta}
      id="inicio-experiencia"
      viewerId={viewerId}
      resposta={experienciaDe(preferencias)}
      comOuvir={!desde(faixa, 'construtor')}
      guardar={(valor) => guardarExperiencia(faixa, valor)}
    />
  )
}

/** O tema do primeiro projeto do Inventor, com as três partes que ele dá ao projeto. */
export function PerguntaDoTema({
  viewerId,
  tema,
}: {
  viewerId: string | null
  tema: TemaDoInventor | undefined
}) {
  if (!viewerId) return null
  const escolhido = temaDoInventor(tema)
  return (
    <>
      <Pergunta
        id="inicio-tema"
        titulo="Qual tema você quer?"
        frase="O tema dá nome e peças ao primeiro projeto. A trilha é a mesma."
        opcoes={TEMAS_DO_INVENTOR.map(({ valor, titulo }) => ({ valor, nome: titulo }))}
        viewerId={viewerId}
        resposta={tema}
        guardar={(projectTheme) => ({ projectTheme })}
      />
      {escolhido ? (
        <Nota icone={ListOrdered} cor="roxo" tingida>
          <b className="block">{escolhido.projeto}, em três partes, uma de cada vez:</b>
          {escolhido.partes.map((parte, i) => `${i + 1}. ${parte}.`).join(' ')}
        </Nota>
      ) : null}
    </>
  )
}

'use client'

import {
  Botao,
  type CorDeFuncao,
  desde,
  Janela,
  tinta,
} from '@sistemazero/member-shell/components/kids'
import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import {
  type StudyProfile,
  studyDeviceViewSchema,
} from '@sistemazero/member-shell/lib/study-access'
import { KeyRound, User, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useFaixa } from './faixa'

// Fechar também leva à entrada: continuar nesta página guardaria no nome de quem não está mais aqui.
const irParaAEntrada = () => window.location.assign('/perfis')

/** Passou do tempo: nada mudou de dono, só é preciso entrar outra vez. */
export function EntrarDeNovo() {
  const titulo = 'Entre de novo para continuar'
  const frase = 'Faz tempo que você entrou. O que você fez está guardado.'
  return (
    <Janela
      semX
      titulo={titulo}
      frase={frase}
      pose="speaking"
      ouvir={[`${titulo}.`, frase]}
      onFechar={irParaAEntrada}
      acoes={(fechar) => (
        <Botao papel="seguir" icone={KeyRound} onClick={fechar}>
          Entrar
        </Botao>
      )}
    />
  )
}

const CORES: readonly CorDeFuncao[] = ['azul', 'teal', 'roxo', 'laranja']

/** Quem já entrou neste aparelho e ainda pode entrar sem código novo. */
function useQuemUsaAqui(ler: boolean): readonly StudyProfile[] {
  const [perfis, setPerfis] = useState<readonly StudyProfile[]>([])
  useEffect(() => {
    if (!ler) return
    let vivo = true
    fetch('/api/study/device', { cache: 'no-store', signal: AbortSignal.timeout(10_000) })
      .then((resposta) => (resposta.ok ? resposta.json() : null))
      .then((corpo) => {
        const lido = studyDeviceViewSchema.safeParse(corpo)
        if (vivo && lido.success) setPerfis(lido.data.profiles.filter((perfil) => perfil.available))
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [ler])
  return perfis
}

/**
 * Outra pessoa entrou em outra janela do navegador. Até o Explorador, tocar no rosto já escolhe quem
 * vai usar (o número secreto continua valendo); do Construtor em diante, o caminho de volta ao
 * próprio perfil.
 */
export function PerfilMudou() {
  const faixa = useFaixa()
  const escolheRosto = faixa !== null && !desde(faixa, 'construtor')
  const perfis = useQuemUsaAqui(escolheRosto)
  if (!escolheRosto) {
    const titulo = 'O perfil mudou em outra aba'
    const frase =
      'Para não misturar as criações, abra de novo com o seu perfil. O que já foi guardado continua guardado.'
    return (
      <Janela
        semX
        titulo={titulo}
        frase={frase}
        pose="thinking"
        ouvir={[`${titulo}.`, frase]}
        onFechar={irParaAEntrada}
        acoes={(fechar) => (
          <Botao papel="seguir" icone={User} onClick={fechar}>
            Continuar com meu perfil
          </Botao>
        )}
      />
    )
  }
  const titulo = faixa === 'faisca' ? 'Outra criança entrou aqui' : 'Outra pessoa entrou aqui'
  const frase = 'Quem vai usar agora? O que cada um fez continua guardado.'
  const comRostos = perfis.length > 1
  return (
    <Janela
      semX
      titulo={titulo}
      frase={frase}
      pose="thinking"
      ouvir={[`${titulo}.`, frase]}
      onFechar={irParaAEntrada}
      acoes={
        comRostos
          ? undefined
          : (fechar) => (
              <Botao papel="seguir" icone={Users} onClick={fechar}>
                Escolher quem vai usar
              </Botao>
            )
      }
    >
      {comRostos ? (
        <ul className="kz-rostos">
          {perfis.map((perfil, indice) => (
            <li key={perfil.id}>
              <a
                href={`/login/aluno?perfil=${encodeURIComponent(perfil.id)}`}
                style={tinta(CORES[indice % CORES.length] ?? 'azul')}
              >
                <UserAvatar
                  avatarUrl={perfil.photoUrl ?? null}
                  firstName={perfil.name}
                  size="xl"
                  tone="menu"
                  className="kz-rostos__foto"
                />
                <span className="kz-nome">{perfil.name}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </Janela>
  )
}

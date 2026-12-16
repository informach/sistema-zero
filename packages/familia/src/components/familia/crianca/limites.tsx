'use client'

import type { PermissoesDaFamilia } from '@sistemazero/member-shell/lib/arquipelago-contracts'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import Link from 'next/link'
import { useState } from 'react'
import { ChildLimits } from '@/app/(app)/minha-familia/_components/child-limits'
import { familyHref } from '@/app/(app)/minha-familia/parent-routes'
import { StudyDeviceManager } from '@/components/familia/parents/study-device-manager'
import type { ArquipelagoDaCrianca, CriancaPagina, LimitesDaCrianca } from '@/lib/crianca-data'
import { limiteRotulo } from '@/lib/crianca-tempo'
import type { Read } from '@/lib/home-data'
import { LinhaDaChave, NaoDeuParaLer } from './partes'

/**
 * A aba "Limites e aparelhos" (prancha CriancaLimites). Quem decide pela criança
 * (`manage_consents`) vê o tempo, as chaves e o Arquipélago; quem organiza
 * (`organize_activities`) vê os aparelhos. Quem só organiza vê só os aparelhos.
 */
export function LimitesAba({ pagina }: { pagina: CriancaPagina }) {
  const { crianca, permissoes } = pagina
  const limites: LimitesDaCrianca = pagina.limites ?? {
    controles: null,
    uso: null,
    aparelhos: null,
    arquipelago: null,
    irmaos: [],
  }
  const aparelhos = limites.aparelhos ? (
    <StudyDeviceManager
      profileId={crianca.id}
      name={crianca.name}
      accountId={pagina.contaId}
      inicial={limites.aparelhos}
      escola={pagina.escola !== null}
      band={crianca.band}
      photoUrl={crianca.photoUrl}
    />
  ) : null
  const arquipelago = limites.arquipelago ? (
    <NoArquipelago
      perfilId={crianca.id}
      nome={crianca.name}
      leitura={limites.arquipelago}
      irmaos={limites.irmaos}
      aluno={pagina.aluno}
    />
  ) : null
  if (!limites.controles)
    return (
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          {aparelhos}
          {arquipelago}
        </div>
        {permissoes.decide ? null : (
          <p className="sz-flat text-[0.9rem]">
            O tempo por dia e as chaves de {crianca.name} ficam com quem decide pela criança. Para
            mudar, peça ao responsável principal.
          </p>
        )}
      </div>
    )
  return (
    <ChildLimits
      profileId={crianca.id}
      name={crianca.name}
      readUsage={permissoes.semana}
      multiplayerControls={pagina.multiplayerControls}
      inicial={{ controles: limites.controles, uso: limites.uso }}
      aparelhos={aparelhos}
      arquipelago={arquipelago}
    />
  )
}

/**
 * "No Arquipélago" (prancha CriancaLimites): a regra de visitas e fotos desta criança. O tempo
 * livre por dia é da família inteira e fica em Minha família. Com o serviço que ainda não grava
 * por criança (`porCrianca` falso), a chave muda a regra da família e a frase diz isso.
 */
function NoArquipelago({
  perfilId,
  nome,
  leitura,
  irmaos,
  aluno,
}: {
  perfilId: string
  nome: string
  leitura: Read<ArquipelagoDaCrianca> | { state: 'fechado' }
  irmaos: readonly string[]
  aluno?: string
}) {
  const [permissoes, setPermissoes] = useState<PermissoesDaFamilia | null>(
    leitura.state === 'ok' ? leitura.value.permissoes : null,
  )
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const porCrianca = leitura.state === 'ok' && leitura.value.porCrianca

  async function mudar(chave: keyof PermissoesDaFamilia, ligada: boolean) {
    if (!permissoes || salvando) return
    const antes = permissoes
    const novas = { ...permissoes, [chave]: ligada }
    setPermissoes(novas)
    setSalvando(true)
    setErro('')
    try {
      const response = await sessionFetch('/api/familia/arquipelago/permissoes', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(porCrianca ? { ...novas, perfilId } : novas),
      })
      if (!response.ok) throw new Error('permissões não salvas')
    } catch {
      setPermissoes(antes)
      setErro('Não deu para salvar agora. A escolha de antes continua valendo.')
    } finally {
      setSalvando(false)
    }
  }

  const irmao = irmaos.length === 1 ? irmaos[0] : null
  return (
    <section
      aria-labelledby="limites-arquipelago"
      className="sz-card flex min-w-0 flex-col gap-1 p-5 max-md:p-4"
    >
      <div className="mb-1.5 flex flex-col gap-0.5">
        <h2 id="limites-arquipelago" className="sz-h2">
          No Arquipélago
        </h2>
        {leitura.state === 'ok' ? (
          <span className="text-[0.85rem] text-muted-foreground">
            O jogo de {nome}. O tempo livre por dia (
            {limiteRotulo(leitura.value.limiteDiarioMinutos)}) vale para todas as crianças e fica em{' '}
            <Link
              href={familyHref(aluno)}
              prefetch={false}
              className="font-bold text-(--link) underline-offset-4 hover:underline"
            >
              Minha família
            </Link>
            .
          </span>
        ) : null}
      </div>
      {leitura.state === 'fechado' ? (
        <p className="text-[0.9rem] text-muted-foreground">
          O Arquipélago Vagalume ainda não abriu para a sua família. Quando abrir, as visitas e as
          fotos de {nome} se escolhem aqui.
        </p>
      ) : leitura.state === 'falhou' || !permissoes ? (
        <NaoDeuParaLer>As visitas e as fotos continuam como estavam.</NaoDeuParaLer>
      ) : (
        <>
          {irmaos.length > 0 ? (
            <LinhaDaChave
              first
              titulo={irmao ? `Visitas de ${irmao}` : 'Visitas dos irmãos'}
              frase={
                permissoes.visitasDeIrmaos
                  ? `Ligado: ${irmao ?? 'os irmãos'} ${irmao ? 'pode' : 'podem'} entrar na ilha de ${nome} e comparar recordes.`
                  : `Desligado: ${irmao ?? 'os irmãos'} não ${irmao ? 'entra' : 'entram'} na ilha de ${nome}.`
              }
              on={permissoes.visitasDeIrmaos}
              disabled={salvando}
              onChange={(on) => void mudar('visitasDeIrmaos', on)}
            />
          ) : null}
          <LinhaDaChave
            first={irmaos.length === 0}
            titulo="Visitas de outras crianças"
            frase={
              permissoes.visitasDeOutrasCriancas
                ? `Ligado: crianças de outras famílias, com o convite de vocês, podem visitar a ilha de ${nome}.`
                : `Desligado: só a família visita a ilha de ${nome}.`
            }
            on={permissoes.visitasDeOutrasCriancas}
            disabled={salvando}
            onChange={(on) => void mudar('visitasDeOutrasCriancas', on)}
          />
          <LinhaDaChave
            titulo="Fotos no Clube"
            frase={
              permissoes.fotosNoClube
                ? `Ligado: ${nome} pode mandar fotos do jogo. A equipe olha cada foto antes de aparecer.`
                : `Desligado: ${nome} não manda fotos do jogo para o Clube.`
            }
            on={permissoes.fotosNoClube}
            disabled={salvando}
            onChange={(on) => void mudar('fotosNoClube', on)}
          />
          {porCrianca ? null : (
            <p className="border-border border-t pt-3 text-[0.85rem] text-muted-foreground">
              Por enquanto, estas escolhas valem para todas as crianças da família.
            </p>
          )}
          {erro ? (
            <p role="alert" className="font-bold text-(--erro) text-[0.9rem]">
              {erro}
            </p>
          ) : null}
        </>
      )}
    </section>
  )
}

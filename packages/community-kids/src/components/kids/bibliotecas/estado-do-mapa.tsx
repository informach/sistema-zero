'use client'

import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import { Botao, Espera, Placa, Recado, Voltar } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { BarraDoJogo, LugarDoJogo, TelaDoMapa } from '@sistemazero/ui/kids/jogo'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { useRelogioDaEspera } from '../moldura/esperas'
import { MapaNaoAbriu } from '../moldura/nao-abriu'
import { MATERIAS, NOME_DO_NIVEL } from './dados'
import type { PropsDoMapaDasBibliotecas } from './mapa-das-bibliotecas'

type Dados = Pick<PropsDoMapaDasBibliotecas, 'titulo' | 'faixa' | 'materia' | 'nivel' | 'voltar'>

const demora = 'Está demorando um pouco'
const estrelas = 'Suas estrelas estão guardadas. Você pode esperar ou tentar de novo.'

function Abrindo({ voltar }: Pick<Dados, 'voltar'>) {
  const { demorando, jaVista } = useRelogioDaEspera()
  if (!demorando) return <Espera ouvir={null} titulo="Abrindo o mapa" jaVista={jaVista} />
  return (
    <Recado
      titulo={demora}
      ouvir={[demora, estrelas]}
      acoes={
        <>
          <Botao papel="denovo" onClick={() => window.location.reload()}>
            Tentar de novo
          </Botao>
          <Botao como={Link} icone={ArrowLeft} href={voltar.href} prefetch={false} papel="outro">
            {voltar.label}
          </Botao>
        </>
      }
    >
      {estrelas}
    </Recado>
  )
}

/** Mantém a volta e a placa da biblioteca durante a leitura, inclusive se o desenho falhar. */
export function EstadoDoMapa({
  titulo,
  faixa,
  materia,
  nivel,
  voltar,
  falha,
}: Dados & { falha?: () => void }) {
  const { nome, cor } = MATERIAS[materia]
  return (
    <TelaDoMapa
      materia={materia}
      aria-label={titulo}
      className="kz-mapa-pendente"
      barra={
        <BarraDoJogo
          rotulo="Este mapa"
          voltar={<Voltar como={Link} href={voltar.href} rotulo={voltar.label} />}
          placa={
            <Placa
              nome={titulo}
              cor={cor}
              lugar={
                <LugarDoJogo
                  materia={nome}
                  faixa={AGE_BAND_DEFINITIONS[faixa].defaultName}
                  nivel={NOME_DO_NIVEL[nivel]}
                />
              }
            />
          }
        >
          <ZappyOuvirButton
            textos={[titulo, falha ? 'O mapa não abriu agora.' : 'Abrindo o mapa.']}
            compacto
          />
        </BarraDoJogo>
      }
    >
      <div className="kz-mapa-pendente__mar">
        {falha ? (
          <MapaNaoAbriu voltar={voltar.href} tentarDeNovo={falha} />
        ) : (
          <div className="kz-no-lugar">
            <Abrindo voltar={voltar} />
          </div>
        )}
      </div>
    </TelaDoMapa>
  )
}

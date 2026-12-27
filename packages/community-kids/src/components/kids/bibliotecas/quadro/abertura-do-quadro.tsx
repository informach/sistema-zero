import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import { Botao, Janela, Placa, Recado, Voltar } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  BarraDoJogo,
  LugarDoJogo,
  Palco,
  ParaOAdulto,
  Rodadas,
  TelaDoJogo,
} from '@sistemazero/ui/kids/jogo'
import { Map as Mapa } from 'lucide-react'
import { EsperaKids } from '../../moldura/esperas'
import { MATERIAS, NOME_DO_NIVEL, type ParadaDoJogo } from '../dados'
import type { PropsDoMapaDasBibliotecas } from '../mapa-das-bibliotecas'

type Dados = Pick<PropsDoMapaDasBibliotecas, 'faixa' | 'materia' | 'nivel'> & {
  jogo: ParadaDoJogo
  falhou: boolean
  voltar: () => void
  tentar: () => void
  adulto: () => void
}

export function AberturaDoQuadro({
  faixa,
  materia,
  nivel,
  jogo,
  falhou,
  voltar,
  tentar,
  adulto,
}: Dados) {
  const pequeno = faixa === 'faisca'
  const titulo = pequeno ? 'O jogo não começou' : 'O jogo não abriu'
  const frase = pequeno
    ? 'Pode ser a internet.'
    : 'Pode ser a internet. O que você fez está guardado.'
  const acoes = (
    <>
      <Botao papel="denovo" onClick={tentar}>
        Tentar de novo
      </Botao>
      <Botao papel="outro" icone={Mapa} onClick={voltar}>
        Voltar ao mapa
      </Botao>
    </>
  )
  if (pequeno && falhou)
    return (
      <Janela
        titulo={titulo}
        frase={frase}
        alerta
        onFechar={voltar}
        pose="thinking"
        ouvir={[titulo, frase]}
        acoes={acoes}
      />
    )
  return (
    <TelaDoJogo
      className="kz-jogo-pendente"
      barra={
        <BarraDoJogo
          voltar={<Voltar como="button" type="button" rotulo="Voltar ao mapa" onClick={voltar} />}
          placa={
            <Placa
              cor="azul"
              nome={jogo.nome}
              lugar={
                <LugarDoJogo
                  materia={MATERIAS[materia].nome}
                  faixa={AGE_BAND_DEFINITIONS[faixa].defaultName}
                  nivel={NOME_DO_NIVEL[nivel]}
                />
              }
            />
          }
          rodadas={
            falhou ? null : (
              <Rodadas
                feitas={[1, 2, 3].map((n) => n <= (jogo.estrelas ?? 0))}
                agora={jogo.rodada ?? 1}
              />
            )
          }
        >
          {!pequeno && falhou ? (
            <ParaOAdulto registro={faixa === 'realizador'} onClick={adulto} />
          ) : null}
          {['arquiteto', 'visionario', 'realizador'].includes(faixa) ? (
            <ZappyOuvirButton textos={falhou ? [titulo, frase] : ['Abrindo o jogo.']} compacto />
          ) : null}
        </BarraDoJogo>
      }
    >
      <Palco
        lugar={
          falhou
            ? faixa === 'explorador'
              ? 'atelie'
              : faixa === 'construtor'
                ? 'praca'
                : 'lab'
            : undefined
        }
      >
        {falhou ? (
          <div className="kz-no-lugar kz-impedimento">
            <Recado falha titulo={titulo} ouvir={[titulo, frase]} acoes={acoes}>
              {frase}
            </Recado>
          </div>
        ) : (
          <EsperaKids ferramenta="jogo" lugar="parte" tentarDeNovo={tentar} />
        )}
      </Palco>
    </TelaDoJogo>
  )
}

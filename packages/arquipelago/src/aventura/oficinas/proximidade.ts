import { marcas } from '../bilhetes'
import { salasDoSol } from '../caminhoDoSol'
import { vinculos } from '../caminhosIris'
import type { Estado, Ponto } from '../contratos'
import { locais } from '../expedicoes'
import { atualizarTrecho } from '../interface/conteudo'
import type { diario } from '../interface/diario'
import type { Diario } from '../interface/tipos'
import { ponteAberta } from '../jornada'
import type { paginasDoDiario } from './paginas'
export function pistasDoMapa({
  dica,
  b,
  go,
  g,
  previa,
  paginas,
  leitura,
}: Pick<Diario, 'b' | 'go'> & {
  dica: HTMLElement
  g: Estado
  previa: ReturnType<typeof diario>['previa']
  paginas: ReturnType<typeof paginasDoDiario>
  leitura: boolean
}) {
  const { mapa, pagina, liberado } = paginas
  let perto: number | string = -1,
    localSolar = '',
    localDeEntrada = ''
  function proximidade(
    u: Ponto,
    livreParaJogar: boolean,
    local: string,
    sala: string,
    torre: boolean,
    caminhada: number | null,
  ) {
    localSolar = sala
    if (!livreParaJogar || leitura) {
      if (!dica.hidden) dica.hidden = true
      return
    }
    if (caminhada !== null) {
      const passo = salasDoSol[caminhada]!
      const chegou = sala === passo.sala
      const chave = 'castelo-' + caminhada + sala
      if (dica.hidden) dica.hidden = false
      if (chave !== perto) {
        perto = chave
        atualizarTrecho(
          dica,
          (chegou ? go('tocarSol', passo.acao, 'star') : b('irSol', passo.pista, 'compass')) +
            b('pausarSol', 'Pausar', 'pause'),
        )
      }
      return
    }
    if (torre) {
      if (!dica.hidden) dica.hidden = true
      return
    }
    const eco = marcas.findIndex(
      ([x, z], j) => (j < 3 || ponteAberta(g)) && Math.hypot(u.x - x, u.z - z) < 6.4,
    )
    if (eco !== -1) {
      const chave = 'eco' + eco
      if (dica.hidden) dica.hidden = false
      if (chave !== perto) {
        perto = chave
        atualizarTrecho(
          dica,
          b(
            'lerEco:' + eco,
            ((mapa().bilhetes ?? 0) & (1 << eco) ? 'Reler · ' : 'Investigar · ') + marcas[eco]![2],
            'star',
          ),
        )
      }
      return
    }
    if (Math.hypot(u.x - 13, u.z - 32.8) < 8.8) {
      if (dica.hidden) dica.hidden = false
      if (perto !== 'praca') {
        perto = 'praca'
        atualizarTrecho(
          dica,
          b('montarPraca', 'Estreia dos Lumis', 'sparkles') +
            b('abrirProjeto:2', 'Festa das margens', 'star'),
        )
      }
      return
    }
    let r = Infinity,
      j = -1
    for (const [i, l] of locais.entries()) {
      const d = Math.hypot(u.x - l.x, u.z - l.z)
      if (d < r && d < (i === 0 ? 25 : 14) && liberado(i)) {
        j = i
        r = d
      }
    }
    const [ilha = -1, destino = -1] = local.split(':').map(Number)
    const vinculo = vinculos[ilha]?.[destino]
    const casa = local === '0:0' || local === '1:0'
    const porLocal = j < 0 && vinculo !== undefined && liberado(vinculo)
    if (porLocal) j = vinculo
    const dobra = (local === '1:2' || local === '1:9') && !!pagina(0).atual && liberado(1)
    const chave = local + '/' + j + '/' + porLocal + dobra
    const ocultar = j < 0 && !casa && !dobra
    if (dica.hidden !== ocultar) dica.hidden = ocultar
    if (chave !== perto) {
      perto = chave
      localDeEntrada = local
      const ultima = mapa().ultima
      atualizarTrecho(
        dica,
        casa
          ? b(
              'boasVindas',
              ultima === undefined
                ? 'Escolher aventura'
                : previa(pagina(ultima)) + 'Continuar aventura',
              ultima === undefined ? 'book-open' : '',
            )
          : j < 0
            ? ''
            : b(
                (porLocal ? 'pistaLocal:' : 'abrirProjeto:') + j,
                locais[j]!.nome,
                locais[j]!.icone,
              ),
      )
      if (dobra) dica.innerHTML += b('abrirProjeto:1', 'Dobra de Íris', 'star')
    }
  }

  return {
    proximidade,
    invalidar() {
      perto = -1
    },
    get perto() {
      return perto
    },
    get sala() {
      return localSolar
    },
    get entrada() {
      return localDeEntrada
    },
  }
}

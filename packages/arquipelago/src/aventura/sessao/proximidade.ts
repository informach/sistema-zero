import type * as T from 'three'
import { nomes, trecho } from '../aguas'
import type * as C from '../contratos'

import type { criarMovimento } from '../fisica/locomocao'
import type { historia } from '../historia'
import { sites } from '../ilhas/geografia'
import { type abrirLivro, esconderijos } from '../jornada'
import { embarqueProximo } from '../parque/exploracao'
import { atracoes, pontoDeVisita } from '../passeios'
import { type abrirSinais, lugares } from '../sinais'
import type { TrilhaDaMissao, VistaDasIlhas } from './estado-da-cena'
import type {
  AtividadeAtual,
  Descobertas,
  IndicadoresLocais,
  RotinaDoJogador,
} from './estado-do-jogador'
import { abs, hypot } from './matematica'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  descobertas: Descobertas
  indicadores: IndicadoresLocais
  rotina: RotinaDoJogador
  trilha: TrilhaDaMissao
  visao: VistaDasIlhas
  bz: number
  ez: number
  g: ReturnType<typeof restaurarProgresso>
  island: (z?: number) => 0 | 1
  livro: ReturnType<typeof abrirLivro>
  macas: T.Mesh[]
  mov: ReturnType<typeof criarMovimento>
  offset: (i: number) => number
  roteiro: ReturnType<typeof historia>
  save: () => boolean
  sinais: ReturnType<typeof abrirSinais>
  toast: (t: string) => void
  user: C.Jogador
  atualizarPomar: () => void
  detectarSalto: (i: number) => boolean
  renderHUD: () => void
}
export function prepararProximidade({
  atividade,
  descobertas,
  indicadores,
  rotina,
  trilha,
  visao,
  bz,
  ez,
  g,
  island,
  livro,
  macas,
  mov,
  offset,
  roteiro,
  save,
  sinais,
  toast,
  user,
  atualizarPomar,
  detectarSalto,
  renderHUD,
}: Dependencias) {
  function proximity(force = false) {
    force ||= mov.mudouAgua
    mov.mudouAgua = false
    let d = 1e5,
      site = '',
      i = island(),
      label = '',
      tok = -1,
      pet = -1
    sites[i]!.forEach(([name, x, z], j) => {
      const f = hypot(user.x - x, user.z - z - offset(i))
      if (f < d) {
        d = f
        site = i + ':' + j
        label = name
      }
    })
    if (d > 12) site = ''
    const animalPerto = lugares.findIndex(
      ({ segredo: [x, z] }, k) =>
        sinais.acesos.includes(k) && hypot(x - user.x, z + offset(k >> 1) - user.z) < 3.2,
    )
    if (animalPerto !== descobertas.lembrancaPerto) {
      descobertas.lembrancaPerto = animalPerto
      force = true
    }
    if (site !== indicadores.atSite) roteiro.limparDica()
    descobertas.localSinal = site === i + ':13' ? 2 * i : site === i + ':14' ? 2 * i + 1 : -1
    if (indicadores.challenge && site !== '0:7') {
      indicadores.challenge = 0
      toast('Sua cesta ficou guardada no pomar.')
    }
    if (!indicadores.challenge && macas.some((o) => o.visible)) atualizarPomar()
    const maca = indicadores.challenge && macas[g.fruit]?.position
    const perto =
      !!maca &&
      hypot(maca.x - user.x, maca.z - user.z) < (rotina.cuidados.diversao > 20 ? 3.6 : 2.45)
    if (perto !== indicadores.frutaPerto) {
      indicadores.frutaPerto = perto
      force = true
    }
    const folha =
      esconderijos.find(
        ([j, x, z]) => !livro.paginas.includes(j) && hypot(user.x - x, user.z - z) < 3,
      )?.[0] ?? -1
    if (folha !== descobertas.paginaPerto) {
      descobertas.paginaPerto = folha
      force = true
    }
    if (!atividade.mission && !atividade.ride && detectarSalto(i)) force = true
    if (d > 27) label = i ? 'Bosque dos Bichos' : 'Ilha Faísca'
    if (!atividade.mission && !atividade.ride && g.phase === 5 && user.z <= ez) {
      g.phase = 6
      force = true
      save()
    }
    if (mov.molhado) label = nomes[trecho(user.x, user.z)]!
    else if (user.z < bz && user.z > ez && abs(user.x) < 3) {
      label = 'Ponte do Bosque'
      site = ''
    }
    trilha.tokens.forEach(({ x, z }, j) => {
      if (!g.found.includes(j) && hypot(x - user.x, z - user.z) < 7) tok = j
    })
    visao.pals.forEach(({ x, z }, j) => {
      if (hypot(x - user.x, z - user.z) < 10) pet = j
    })
    const embarque = embarqueProximo(user.x, user.z, user.y)
    const acao = embarque?.acao ?? ''
    const local = atividade.naTorre
      ? user.x < 104
        ? 'mirante'
        : 'passarela'
      : (embarque?.id ?? pontoDeVisita(user.x, user.z, !!g.castelo))
    if (local && !mov.molhado) {
      label = local === 'parque' || atracoes.some((a) => a.id === local) ? 'Parque' : 'Castelo'
    }
    if (local !== indicadores.localAtual || acao !== indicadores.acaoParque) {
      indicadores.acaoParque = acao
      indicadores.localAtual = local
      force = true
    }
    if (
      force ||
      site !== indicadores.atSite ||
      label !== indicadores.nearLabel ||
      tok !== indicadores.nearToken ||
      pet !== indicadores.nearPet
    ) {
      indicadores.nearLabel = label
      indicadores.atSite = site
      indicadores.nearToken = tok
      indicadores.nearPet = pet
      renderHUD()
    }
  }

  return { proximity }
}

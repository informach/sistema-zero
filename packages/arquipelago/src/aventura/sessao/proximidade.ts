import type { Jogador } from '../contratos'
import type { criarMovimento } from '../fisica/locomocao'
import type { Livro } from '../jornada'
import { oficinaPerto } from '../missoes/correspondencia/locais'
import { avaliarEntorno, chegouAoBosque } from '../regras/entorno'
import type { Sinais } from '../sinais'
import type {
  AtividadeAtual,
  Descobertas,
  IndicadoresLocais,
  RotinaDoJogador,
} from './estado-do-jogador'
import type { restaurarProgresso } from './progresso'

interface Dependencias {
  atividade: AtividadeAtual
  descobertas: Descobertas
  indicadores: IndicadoresLocais
  rotina: Pick<RotinaDoJogador, 'cuidados'>
  regiao: Parameters<typeof avaliarEntorno>[0]
  g: ReturnType<typeof restaurarProgresso>
  island: (z?: number) => 0 | 1
  livro: Livro
  mov: ReturnType<typeof criarMovimento>
  roteiro: { limparDica(): void }
  save: () => boolean
  sinais: Sinais
  toast: (t: string) => void
  user: Jogador
  atualizarPomar: () => void
  detectarSalto: (i: number) => boolean
  acaoLocal?: () => string | undefined
  renderHUD: () => void
}
export function prepararProximidade({
  atividade,
  descobertas,
  indicadores,
  rotina,
  regiao,
  g,
  island,
  livro,
  mov,
  roteiro,
  save,
  sinais,
  toast,
  user,
  atualizarPomar,
  detectarSalto,
  acaoLocal,
  renderHUD,
}: Dependencias) {
  let desafioAnterior = 0
  let ultimaAcao: string | undefined
  let oficinaAnterior: ReturnType<typeof oficinaPerto>
  function proximity(force = false) {
    const i = island()
    const { site, label, tok, pet, animal, folha, frutaPerto, local, acao } = avaliarEntorno(
      regiao,
      user,
      i,
      {
        encontrados: g.found,
        acesos: sinais.acesos,
        paginas: livro.paginas,
        fruta: indicadores.challenge ? g.fruit : null,
        diversao: rotina.cuidados.diversao,
        naTorre: atividade.naTorre,
        molhado: mov.molhado,
        castelo: !!g.castelo,
      },
    )
    const oficina = oficinaPerto(user)
    const recanto = acaoLocal?.()
    force ||=
      oficina !== oficinaAnterior ||
      recanto !== ultimaAcao ||
      mov.mudouAgua ||
      animal !== descobertas.lembrancaPerto ||
      folha !== descobertas.paginaPerto ||
      frutaPerto !== indicadores.frutaPerto ||
      local !== indicadores.localAtual ||
      acao !== indicadores.acaoParque
    oficinaAnterior = oficina
    ultimaAcao = recanto
    mov.mudouAgua = false
    descobertas.lembrancaPerto = animal
    descobertas.paginaPerto = folha
    indicadores.frutaPerto = frutaPerto
    indicadores.localAtual = local
    indicadores.acaoParque = acao
    if (site !== indicadores.atSite) roteiro.limparDica()
    descobertas.localSinal = site === i + ':13' ? 2 * i : site === i + ':14' ? 2 * i + 1 : -1
    if (indicadores.challenge && site !== '0:7') {
      indicadores.challenge = 0
      toast('Sua cesta ficou guardada no pomar.')
    }
    if (desafioAnterior && !indicadores.challenge) atualizarPomar()
    desafioAnterior = indicadores.challenge
    if (!atividade.mission && !atividade.ride) {
      if (detectarSalto(i)) force = true
      if (chegouAoBosque(g.phase, user.z, regiao.fim)) {
        g.phase = 6
        force = true
        save()
      }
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

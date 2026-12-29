import {
  type FotosNoClubeDoJogador,
  LIMITE_DIARIO_PADRAO_MINUTOS,
  PERMISSOES_PADRAO,
  type PedidoDePermissoes,
  type PermissoesDaFamilia,
  type PermissoesDaFamiliaPorCrianca,
  POSICOES_DA_JORNADA,
  type SemanaDaCrianca,
  type SemanaDaFamilia,
  VERSAO_DAS_FOTOS_NO_CLUBE,
} from '@sistemazero/arquipelago-contracts'
import type { Logger } from '@sistemazero/core/logging'
import { decidirAcesso, type PoliticaDeAcesso } from '../domain/acesso'
import type { RepositorioDoJogadorNosDesafios } from '../domain/desafios.port'
import type { RepositorioDaFamilia } from '../domain/familia.port'
import type { Jogador, Responsavel } from '../domain/jogador'
import type { RepositorioDoJogo } from '../domain/repositorio.port'
import {
  criacoesDaSemana,
  desafiosDaSemana,
  diasDeVoltaAoCurso,
  type Janela,
  janelaDaSemana,
} from '../domain/semana-da-familia'
import type { DireitoAoJogo } from './direito-ao-jogo'
import {
  AcessoBloqueadoError,
  CriancaForaDaFamiliaError,
  DireitoIndisponivelError,
  SomenteLeituraError,
} from './erros'
import type { LeiturasDosMembros } from './leituras-dos-membros'
import { permissoesDe } from './permissoes-efetivas'
import type { ModoDosDesafios } from './servico-dos-desafios'

/**
 * A família no Arquipélago para a área dos pais (28/10/2026, fase1-18): a semana de cada criança e
 * as permissões de visita. Quem é o responsável vem do gateway; os perfis vêm do repasse dos pais,
 * mas só os que o próprio serviço viu jogar NESTA conta são lidos (`perfisDaConta`).
 */
export class ServicoDaFamilia {
  private readonly agora: () => Date

  constructor(
    private readonly deps: {
      familia: RepositorioDaFamilia
      jogo: Pick<RepositorioDoJogo, 'lerLimite'>
      desafios: Pick<RepositorioDoJogadorNosDesafios, 'conclusoes'>
      politica: PoliticaDeAcesso
      modoDosDesafios: ModoDosDesafios
      leituras: LeiturasDosMembros
      logger: Logger
      agora?: () => Date
      /**
       * O direito positivo ao jogo (P1-03): só a criança coberta "vê o jogo" na semana; cobertura
       * indisponível recusa a leitura com424, sem afirmar falta de licença. Ausente (testes sem
       * Members), conserva o comportamento das fixtures isoladas.
       */
      direito?: Pick<DireitoAoJogo, 'daFamilia' | 'daConta'>
    },
  ) {
    this.agora = deps.agora ?? (() => new Date())
  }

  async semana(responsavel: Responsavel, perfis: readonly string[]): Promise<SemanaDaFamilia> {
    const agora = this.agora()
    const janela = janelaDaSemana(agora)
    const limite =
      (await this.deps.jogo.lerLimite(responsavel.contaId)) ?? LIMITE_DIARIO_PADRAO_MINUTOS
    // As crianças que veem o jogo: a mesma decisão de quando cada uma abre o jogo, com o direito
    // positivo de cada perfil (P1-03). Só pergunta quando a política já deixaria alguém.
    const pelaPolitica = perfis.filter(
      (id) => decidirAcesso(this.deps.politica, criancaDa(responsavel, id)).liberado,
    )
    const cobertos =
      pelaPolitica.length > 0 && this.deps.direito
        ? await this.deps.direito.daFamilia(responsavel, pelaPolitica)
        : undefined
    if (cobertos === null) throw new DireitoIndisponivelError()
    const veem =
      cobertos === undefined ? pelaPolitica : pelaPolitica.filter((id) => cobertos.has(id))
    const base = { inicio: janela.inicio, fim: janela.fim, limiteDiarioMinutos: limite }
    if (veem.length === 0)
      return { ...base, algumaCriancaVe: false, criancas: [], aindaSemJogo: [] }
    const daConta = new Set(await this.deps.familia.perfisDaConta(responsavel.contaId, veem))
    const jogaram = veem.filter((id) => daConta.has(id))
    // Meia-noite UTC do primeiro dia vem antes da de São Paulo; o dia certo é filtrado depois.
    const desde = new Date(`${janela.inicio}T00:00:00Z`)
    const [tempos, aparencias, sessoes] = await Promise.all([
      this.deps.familia.tempoNaJanela(jogaram, janela.inicio, janela.fim),
      this.deps.familia.aparenciasNaJanela(jogaram, desde, agora),
      this.deps.familia.sessoesNaJanela(jogaram, desde, agora),
    ])
    const aulas = await this.aulasDepoisDeJogar(sessoes, agora)
    const criancas = await Promise.all(
      jogaram.map(
        async (id): Promise<SemanaDaCrianca> => ({
          perfilId: id,
          desafios: await this.desafios(responsavel, id, janela),
          objetos: criacoesDaSemana(aparencias.get(id) ?? [], janela),
          tempoLivre: tempos.get(id) ?? { segundos: 0, dias: 0 },
          voltaAoCurso: aulas
            ? { dias: diasDeVoltaAoCurso(sessoes.get(id) ?? [], aulas.get(id) ?? [], janela) }
            : null,
        }),
      ),
    )
    return {
      ...base,
      algumaCriancaVe: true,
      criancas,
      aindaSemJogo: veem.filter((id) => !daConta.has(id)),
    }
  }

  /**
   * A regra da família e, com `porCrianca` (`?porCrianca=1`, 16/12/2026), as crianças com escolha
   * própria. Sem ele, só os três campos: as telas de antes leem com o esquema estrito.
   */
  async lerPermissoes(
    responsavel: Responsavel,
    porCrianca = false,
  ): Promise<PermissoesDaFamilia | PermissoesDaFamiliaPorCrianca> {
    const [familia, criancas] = await Promise.all([
      this.deps.familia.lerPermissoes(responsavel.contaId),
      porCrianca ? this.deps.familia.lerPermissoesDasCriancas(responsavel.contaId) : [],
    ])
    const regra = familia ?? { ...PERMISSOES_PADRAO }
    return porCrianca ? { ...regra, porCrianca: criancas } : regra
  }

  /**
   * Fotos no Clube (N08b): a criança lê só esta permissão, a que vale para ELA (a escolha dela ou a
   * da família, 16/12/2026). Adulto e conta sem escolha guardada: desligado. Quem não vê o jogo
   * recebe o bloqueio de sempre.
   */
  async fotosNoClube(jogador: Jogador): Promise<FotosNoClubeDoJogador> {
    const decisao = decidirAcesso(this.deps.politica, jogador)
    if (!decisao.liberado) throw new AcessoBloqueadoError(decisao.motivo)
    if (jogador.publico !== 'kids' || jogador.contaId === null)
      return { versao: VERSAO_DAS_FOTOS_NO_CLUBE, fotosNoClube: false }
    const p = await permissoesDe(this.deps.familia, jogador.contaId, jogador.id)
    return { versao: VERSAO_DAS_FOTOS_NO_CLUBE, fotosNoClube: p.fotosNoClube }
  }

  /**
   * Com `perfilId` (16/12/2026), grava só daquela criança, depois de conferir que ela é da família
   * da sessão, e devolve a leitura com `porCrianca`. Sem ele, a regra da família, como antes. O
   * `porCrianca` que vier no corpo é ignorado (quem devolve o que leu com um interruptor trocado).
   */
  async gravarPermissoes(
    responsavel: Responsavel,
    pedido: PedidoDePermissoes,
    porCrianca = false,
  ): Promise<PermissoesDaFamilia | PermissoesDaFamiliaPorCrianca> {
    if (responsavel.somenteLeitura) throw new SomenteLeituraError()
    const tres: PermissoesDaFamilia = {
      visitasDeIrmaos: pedido.visitasDeIrmaos,
      visitasDeOutrasCriancas: pedido.visitasDeOutrasCriancas,
      fotosNoClube: pedido.fotosNoClube,
    }
    if (pedido.perfilId !== undefined) {
      await this.exigirCriancaDaFamilia(responsavel, pedido.perfilId)
      await this.deps.familia.gravarPermissoesDaCrianca(
        responsavel.contaId,
        { perfilId: pedido.perfilId, ...tres },
        this.agora(),
      )
      return this.lerPermissoes(responsavel, true)
    }
    const gravada = await this.deps.familia.gravarPermissoes(
      responsavel.contaId,
      tres,
      this.agora(),
    )
    if (!porCrianca) return gravada
    return {
      ...gravada,
      porCrianca: await this.deps.familia.lerPermissoesDasCriancas(responsavel.contaId),
    }
  }

  /**
   * A criança é desta família: já jogou nesta conta (o próprio serviço viu) ou o Members diz que o
   * perfil é do responsável da sessão. Sem como provar (Members fora): 424, nunca grava.
   */
  private async exigirCriancaDaFamilia(responsavel: Responsavel, perfilId: string) {
    const jogou = await this.deps.familia.perfisDaConta(responsavel.contaId, [perfilId])
    if (jogou.length > 0) return
    if (!this.deps.direito) throw new CriancaForaDaFamiliaError()
    const daConta = await this.deps.direito.daConta(responsavel, perfilId)
    if (daConta === null) throw new DireitoIndisponivelError()
    if (!daConta) throw new CriancaForaDaFamiliaError()
  }

  /**
   * Os desafios da semana: `null` quando a criança não tem desafios (desligados, ou só a equipe).
   * Sem a jornada (Members fora), conta os aprovados e deixa "de ilhas anteriores" sem número.
   */
  private async desafios(
    responsavel: Responsavel,
    perfilId: string,
    janela: Janela,
  ): Promise<SemanaDaCrianca['desafios']> {
    const { modoDosDesafios } = this.deps
    const abertos =
      modoDosDesafios === 'aberto' || (modoDosDesafios === 'equipe' && responsavel.equipe)
    if (!abertos) return null
    const conclusoes = await this.deps.desafios.conclusoes(perfilId, 'kids')
    return desafiosDaSemana(conclusoes, janela, await this.posicao(responsavel, perfilId))
  }

  /**
   * As aulas concluídas de quem jogou, do fim da primeira sessão até agora (uma ida ao Members
   * para a família toda). `null` = sem a leitura dos cursos: a linha não aparece para os pais.
   */
  private async aulasDepoisDeJogar(
    sessoes: Map<string, Date[]>,
    agora: Date,
  ): Promise<Map<string, Date[]> | null> {
    if (!this.deps.leituras.ligadas()) return null
    const fins = [...sessoes.values()].flat()
    if (fins.length === 0) return new Map()
    const de = new Date(Math.min(...fins.map((f) => f.getTime())))
    try {
      return await this.deps.leituras.aulasConcluidas([...sessoes.keys()], de, agora)
    } catch (erro) {
      this.deps.logger.warn('arquipelago.familia.cursos_indisponiveis', {
        erro: erro instanceof Error ? erro.name : 'desconhecido',
      })
      return null
    }
  }

  private async posicao(responsavel: Responsavel, perfilId: string): Promise<number | null> {
    if (responsavel.equipe) return POSICOES_DA_JORNADA
    if (!this.deps.leituras.ligadas()) return null
    try {
      return (await this.deps.leituras.jogador(criancaDa(responsavel, perfilId))).posicao
    } catch (erro) {
      this.deps.logger.warn('arquipelago.familia.jornada_indisponivel', {
        erro: erro instanceof Error ? erro.name : 'desconhecido',
      })
      return null
    }
  }
}

/** A criança como ela entra no jogo: perfil do Kids, conta da família, papel da conta. */
function criancaDa(responsavel: Responsavel, perfilId: string): Jogador {
  return {
    id: perfilId,
    publico: 'kids',
    contaId: responsavel.contaId,
    equipe: responsavel.equipe,
    somenteLeitura: false,
  }
}

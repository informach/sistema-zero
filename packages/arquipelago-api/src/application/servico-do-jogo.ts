import {
  type Acesso,
  aparenciaDaGaleria,
  type ComandoSessaoTempo,
  diaDeSaoPaulo,
  type GravarSalvamento,
  type LeituraDoLimiteDaFamilia,
  LIMITE_DIARIO_PADRAO_MINUTOS,
  migrarSalvamento,
  normalizarLimiteDiario,
  type RespostaSessaoTempo,
  SALVAMENTO_MAX_BYTES,
  type Salvamento,
  type SalvamentoGuardado,
  type TempoRegistrado,
} from '@sistemazero/arquipelago-contracts'
import {
  algumaCriancaVe,
  type Decisao,
  decidirAcesso,
  type PoliticaDeAcesso,
} from '../domain/acesso'
import type { Jogador, Responsavel } from '../domain/jogador'
import type { RepositorioDoJogo, SalvamentoNoBanco } from '../domain/repositorio.port'
import type { RepositorioSessoesTempo } from '../domain/repositorio-sessoes-tempo.port'
import type { DireitoAoJogo } from './direito-ao-jogo'
import {
  AcessoBloqueadoError,
  AparenciaNaoCompradaError,
  DireitoIndisponivelError,
  SalvamentoGrandeDemaisError,
  SalvamentoIlegivelError,
  SessaoTempoNaoPermitidaError,
  SomenteLeituraError,
} from './erros'

export type ResultadoDeGravar =
  | { ok: true; guardado: SalvamentoGuardado }
  | { ok: false; atual: SalvamentoGuardado }

const NADA_GUARDADO: SalvamentoGuardado = { revisao: 0, salvamento: null, atualizadoEm: null }

/** Os casos de uso do serviço do jogo. Sem HTTP e sem SQL: só regra. */
export class ServicoDoJogo {
  constructor(
    private readonly repo: RepositorioDoJogo,
    private readonly politica: PoliticaDeAcesso,
    private readonly agora: () => Date = () => new Date(),
    private readonly sessoesTempo?: RepositorioSessoesTempo,
    /** As aparências da galeria já pagas (29/10/2026); sem ela, nenhuma da galeria é aceita. */
    private readonly aparenciasPagas?: (jogador: Jogador) => Promise<ReadonlySet<string>>,
    /**
     * O direito positivo ao jogo (P1-03): `/acesso` e o cartão dos pais leem aqui. As outras rotas
     * do jogo passam pela porta da borda HTTP (`exigirDireito`, em `interfaces/http/direito.ts`).
     */
    private readonly direito?: Pick<DireitoAoJogo, 'comDireito' | 'daFamilia'>,
    /** Somente para a troca da partida de testes das ilhas em homologação. */
    private readonly inicioDasIlhas?: Date,
  ) {}

  async acesso(jogador: Jogador): Promise<Acesso> {
    const decisao = await this.decidirComDireito(jogador)
    const [limite, usado] = await Promise.all([
      this.limiteDe(jogador),
      this.repo.lerTempo(jogador.id, diaDeSaoPaulo(this.agora())),
    ])
    return {
      ...decisao,
      limiteDiarioMinutos: limite,
      usadoHojeSegundos: usado,
      contabilizaTempo: jogador.publico === 'kids' && !jogador.somenteLeitura,
      somenteLeitura: jogador.somenteLeitura,
    }
  }

  async lerSalvamento(jogador: Jogador): Promise<SalvamentoGuardado> {
    this.exigirLiberado(jogador)
    await this.marcarDia(jogador)
    const linha = await this.repo.lerSalvamento(jogador.id)
    return linha ? paraGuardado(linha, this.inicioDasIlhas) : NADA_GUARDADO
  }

  async gravarSalvamento(jogador: Jogador, pedido: GravarSalvamento): Promise<ResultadoDeGravar> {
    this.exigirLiberado(jogador)
    if (jogador.somenteLeitura) throw new SomenteLeituraError()
    if (new TextEncoder().encode(JSON.stringify(pedido.salvamento)).length > SALVAMENTO_MAX_BYTES) {
      throw new SalvamentoGrandeDemaisError()
    }
    await this.conferirGaleria(jogador, pedido.salvamento)
    const r = await this.repo.gravarSalvamento({
      jogadorId: jogador.id,
      publico: jogador.publico,
      revisaoBase: pedido.revisaoBase,
      salvamento: pedido.salvamento,
      agora: this.agora(),
      contaId: jogador.publico === 'kids' ? jogador.contaId : null,
    })
    if (r.ok) {
      await this.marcarDia(jogador)
      return { ok: true, guardado: paraGuardado(r.guardado) }
    }
    return {
      ok: false,
      atual: r.atual ? paraGuardado(r.atual, this.inicioDasIlhas) : NADA_GUARDADO,
    }
  }

  /**
   * O dia de jogo do adulto (lacunas, 01/11/2026): abrir ou gravar o jogo marca o dia. O Kids já
   * tem o tempo do dia; o suporte só olha.
   */
  private async marcarDia(jogador: Jogador) {
    if (jogador.publico !== 'adulto' || jogador.somenteLeitura) return
    const agora = this.agora()
    await this.repo.marcarDiaDeJogo?.(jogador.id, jogador.publico, diaDeSaoPaulo(agora), agora)
  }

  async registrarTempo(
    jogador: Jogador,
    segundos: number,
    eventoId: string,
    diaDoEvento: string,
  ): Promise<TempoRegistrado> {
    this.exigirLiberado(jogador)
    const limite = await this.limiteDe(jogador)
    const agora = this.agora()
    const dia = diaDeSaoPaulo(agora)
    // Suporte olhando não gasta o tempo da criança.
    let usado = jogador.somenteLeitura
      ? await this.repo.lerTempo(jogador.id, dia)
      : await this.repo.somarTempo(jogador.id, diaDoEvento, segundos, agora, eventoId)
    if (diaDoEvento !== dia) usado = await this.repo.lerTempo(jogador.id, dia)
    return {
      usadoHojeSegundos: usado,
      limiteDiarioMinutos: limite,
      acabou: limite !== null && usado >= limite * 60,
    }
  }

  async comandarSessaoTempo(
    jogador: Jogador,
    comando: ComandoSessaoTempo,
  ): Promise<RespostaSessaoTempo> {
    this.exigirLiberado(jogador)
    if (jogador.somenteLeitura) throw new SomenteLeituraError()
    if (jogador.publico !== 'kids' || !jogador.contaId) throw new SessaoTempoNaoPermitidaError()
    if (!this.sessoesTempo) throw new Error('Repositório de sessões não configurado')
    const agora = this.agora()
    const resultado = await this.sessoesTempo.executar({
      ...comando,
      jogadorId: jogador.id,
      contaId: jogador.contaId,
      agora,
    })
    return {
      ...resultado,
      servidorEm: agora.toISOString(),
      vencimento: resultado.vencimento?.toISOString() ?? null,
    }
  }

  /**
   * O limite da família e se alguma das crianças vê o jogo. `perfis` são os perfis da conta, que o
   * BFF dos pais leu no Auth; a decisão é a mesma de quando cada criança abre o jogo.
   */
  async lerLimiteDaFamilia(
    responsavel: Responsavel,
    perfis: readonly string[],
  ): Promise<LeituraDoLimiteDaFamilia> {
    const limite = (await this.repo.lerLimite(responsavel.contaId)) ?? LIMITE_DIARIO_PADRAO_MINUTOS
    // Só a criança com direito ao jogo vê (P1-03); só pergunta com o jogo ligado.
    const cobertos =
      this.politica.modo !== 'desligado' && perfis.length > 0 && this.direito
        ? await this.direito.daFamilia(responsavel, perfis)
        : undefined
    if (cobertos === null) throw new DireitoIndisponivelError()
    return {
      limiteDiarioMinutos: limite,
      algumaCriancaVe: algumaCriancaVe(this.politica, {
        contaId: responsavel.contaId,
        equipe: responsavel.equipe,
        perfis,
        ...(cobertos === undefined ? {} : { cobertos }),
      }),
    }
  }

  /**
   * A decisão com o direito positivo ao jogo: só pergunta ao Members quando o resto da política já
   * liberou (jogo desligado ou fora da lista não gasta leitura). Indisponível nunca libera.
   */
  private async decidirComDireito(jogador: Jogador): Promise<Decisao> {
    const decisao = decidirAcesso(this.politica, jogador)
    if (!decisao.liberado || !this.direito) return decisao
    const lido = await this.direito.comDireito(jogador)
    if (lido.direito === 'indisponivel') throw new DireitoIndisponivelError()
    return decidirAcesso(this.politica, lido)
  }

  async gravarLimiteDaFamilia(responsavel: Responsavel, minutos: number): Promise<number> {
    if (responsavel.somenteLeitura) throw new SomenteLeituraError()
    return this.repo.gravarLimite(
      responsavel.contaId,
      normalizarLimiteDiario(minutos),
      this.agora(),
    )
  }

  /**
   * Aparência da galeria só entra paga e no objeto dela: o jogo nunca a ganha de graça escrevendo
   * no salvamento. Sem nenhuma da galeria, nada é lido. As que já estavam guardadas foram
   * conferidas quando entraram: só as novas vão ao Members (§6.28, A16), e o salvamento de todo
   * dia não depende dele.
   */
  private async conferirGaleria(jogador: Jogador, salvamento: Salvamento): Promise<void> {
    const pedidas = new Set<string>()
    for (const [objeto, p] of Object.entries(salvamento.projetos)) {
      for (const a of p?.aparencias ?? []) {
        if (a.origem !== 'galeria') continue
        if (aparenciaDaGaleria(a.id)?.objeto !== objeto) throw new AparenciaNaoCompradaError()
        pedidas.add(a.id)
      }
    }
    if (pedidas.size === 0) return
    for (const id of await this.galeriaJaGuardada(jogador)) pedidas.delete(id)
    if (pedidas.size === 0) return
    const pagas = this.aparenciasPagas ? await this.aparenciasPagas(jogador) : new Set<string>()
    for (const id of pedidas) if (!pagas.has(id)) throw new AparenciaNaoCompradaError()
  }

  /** As aparências da galeria do salvamento guardado, cada uma no seu objeto. */
  private async galeriaJaGuardada(jogador: Jogador): Promise<Set<string>> {
    const ja = new Set<string>()
    const linha = await this.repo.lerSalvamento(jogador.id)
    const guardado = linha ? migrarSalvamento(linha.dados) : null
    for (const [objeto, p] of Object.entries(guardado?.projetos ?? {})) {
      for (const a of p?.aparencias ?? [])
        if (a.origem === 'galeria' && aparenciaDaGaleria(a.id)?.objeto === objeto) ja.add(a.id)
    }
    return ja
  }

  private exigirLiberado(jogador: Jogador): void {
    const decisao = decidirAcesso(this.politica, jogador)
    if (!decisao.liberado) throw new AcessoBloqueadoError(decisao.motivo)
  }

  /** Kids: o que a família escolheu, ou 30 minutos. Adulto: sem limite. */
  private async limiteDe(jogador: Jogador): Promise<number | null> {
    if (jogador.publico !== 'kids' || !jogador.contaId) return null
    return (await this.repo.lerLimite(jogador.contaId)) ?? LIMITE_DIARIO_PADRAO_MINUTOS
  }
}

function paraGuardado(linha: SalvamentoNoBanco, inicioDasIlhas?: Date): SalvamentoGuardado {
  // A leitura não escreve no banco. A primeira gravação da nova aventura usa a
  // mesma revisão, inclusive depois de um conflito entre dois aparelhos.
  let dados = linha.dados
  if (
    inicioDasIlhas &&
    linha.atualizadoEm < inicioDasIlhas &&
    dados &&
    typeof dados === 'object' &&
    'aventura' in dados
  ) {
    const { aventura: _teste, ...resto } = dados
    dados = resto
  }
  const salvamento = migrarSalvamento(dados)
  if (!salvamento) throw new SalvamentoIlegivelError()
  return { revisao: linha.revisao, salvamento, atualizadoEm: linha.atualizadoEm.toISOString() }
}

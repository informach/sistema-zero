import { oficinasDoNico } from '@sistemazero/arquipelago-contracts/correspondencia'
import {
  concluiuRecanto,
  luzesCorretas,
  tarefaDoRecanto,
} from '@sistemazero/arquipelago-contracts/recanto'
import type { Estado, Faixa } from '../contratos'
import { propostas } from '../faixas'
import { sites } from '../ilhas/geografia'
import {
  animais,
  convites,
  filaDeConvidados,
  type Livro,
  locaisDosBichos,
  paginas,
  ponteAberta,
  tarefa,
} from '../jornada'
import { encontro, nomeDoRecanto, pontoDoRecanto, vistasDoRecanto } from '../recanto/planta'
import { lugares, proximo, type Sinais } from '../sinais'
import { oficinas as correio } from './correspondencia/locais'

export const situacoes = ['A fazer', 'Em andamento', 'Pronta para concluir', 'Concluída'] as const
export type Situacao = 0 | 1 | 2 | 3
export type Patio = { descoberto: boolean; concluidos: number; insigniaRecolhida: boolean }
export type Oficina = {
  nome: string
  ilha: number
  x: number
  z: number
  icone: string
  convite: string
}
export type Objetivo = {
  id: string
  grupo: string
  titulo: string
  texto: string
  dica: string
  icone: string
  ilha: number
  ponto: number
  estado: Situacao
  etapa?: string
  bloqueio?: string
  acao?: string
  alvo?: { x: number; z: number }
  repetir?: boolean
  rascunho?: boolean
}
export type Dados = {
  g: Pick<
    Estado,
    | 'phase'
    | 'correspondencia'
    | 'recanto'
    | 'dirs'
    | 'mode'
    | 'signal'
    | 'weather'
    | 'etapa'
    | 'livro'
    | 'pets'
    | 'found'
    | 'brinquedos'
    | 'castelo'
    | 'mapa'
    | 'fruit'
    | 'free'
    | 'pos'
  >
  livro: Livro
  sinais: Sinais
  faixa: Faixa
  patio?: Patio
  oficinas?: readonly Oficina[]
}
// Os locais das oficinas são fixos. Reaproveitar o vínculo com a região no mapa.
const regioes = new WeakMap<Oficina, number>()
function regiao(l: Oficina) {
  const memo = regioes.get(l)
  if (memo !== undefined) return memo
  let ponto = 0,
    menor = Infinity
  for (const [k, [, x, z]] of sites[l.ilha]!.entries()) {
    const dist = Math.hypot(x - l.x, z - 700 * l.ilha - l.z)
    if (dist < menor) {
      menor = dist
      ponto = k
    }
  }
  regioes.set(l, ponto)
  return ponto
}
export const regioesPaginas = [
  [0, 12],
  [0, 6],
  [0, 11],
  [1, 12],
  [1, 1],
  [1, 3],
] as const
export function nomeLocal(o: Objetivo) {
  if (o.ilha === 0 && o.ponto === pontoDoRecanto) return nomeDoRecanto
  return o.ponto === 16 ? 'Pátio do Sol' : (sites[o.ilha]?.[o.ponto]?.[0] ?? 'Diário')
}
export function capi({ g, faixa }: Dados): Objetivo {
  const p = g.phase
  const pequenos = propostas[faixa].tamanho === 0
  const titulos = [
    'Encontre a Capi',
    'Um filhote perdido',
    'Abra o Livro Dourado',
    'Guie o filhote',
    'Acenda o Farol',
    'Atravesse a ponte',
    'Ponte aberta',
  ]
  const passos = [
    'Fale com ela na praça.',
    'O Cinza apagou as placas.',
    'Veja o desenho da Íris.',
    pequenos ? 'Leve o filhote ao abrigo.' : 'Teste as placas até o abrigo.',
    'Leve a primeira luz até lá.',
    'O Bosque espera por você.',
    'Você já pode visitar o Bosque.',
  ]
  const pistas = [
    'Procure a Capi ao lado da placa com uma estrela.',
    'Escolha Ajudar a Capi.',
    'Abra o livro para testar as placas.',
    propostas[faixa].objetivo,
    'Na base do Farol, use Acender para reconstruir a ponte.',
    'Na ponte, escolha Atravessar.',
    'Você pode refazer a trilha sem fechar a ponte.',
  ]
  return {
    id: 'capi',
    grupo: 'História',
    titulo: titulos[p]!,
    texto: passos[p]!,
    dica: pistas[p]!,
    icone: p === 4 ? 'sun' : 'paw-print',
    ilha: 0,
    ponto: p <= 3 ? 1 : p === 4 ? 8 : 10,
    estado: p === 6 ? 3 : p === 4 ? 2 : p ? 1 : 0,
    etapa: p >= 5 ? 'Ponte aberta' : (p < 3 ? 1 : p === 3 ? 2 : 3) + ' de 3',
    acao: p === 6 ? 'caminho' : undefined,
  }
}
function festa({ g, livro, faixa }: Dados): Objetivo {
  const t = tarefa(g, livro, faixa)
  const fila = filaDeConvidados(livro, faixa).length
  const n = convites[faixa].ordem.length
  const colheu = livro.colheitas.some(Boolean)
  const foto = g.pets.length > 0
  const base: Objetivo = {
    id: 'festa',
    grupo: 'Piquenique',
    ilha: 1,
    ponto: 10,
    icone: 'apple',
    titulo: 'Arrume a mesa',
    texto: 'Leve a cesta ao piquenique.',
    dica: 'Na toalha, escolha Arrumar a mesa para reunir os bichos.',
    estado: 2,
    etapa: '4 de 4',
  }
  if (t === 'ponte')
    return {
      ...base,
      estado: 0,
      titulo: 'O Piquenique da Capi',
      texto: 'Reúna os bichos do Bosque.',
      bloqueio: 'Abra a ponte com a Capi.',
      etapa: 'Depois da ponte',
    }
  if (t === 'festa')
    return {
      ...base,
      estado: 3,
      titulo: 'Piquenique pronto',
      texto: 'Os amigos estão reunidos.',
      acao: 'jornada',
    }
  if (t === 'horta')
    return {
      ...base,
      ilha: 0,
      ponto: 3,
      icone: 'sprout',
      titulo: 'Encha a cesta',
      texto: 'Colha na Horta da Íris.',
      dica: livro.canteiros.some((c) => c?.etapa === 2)
        ? 'Colha o que já cresceu.'
        : livro.canteiros.some(Boolean)
          ? 'Regue o canteiro e colha o alimento.'
          : 'Plante no canteiro, regue e colha.',
      estado: foto || livro.canteiros.some(Boolean) || fila ? 1 : 0,
      etapa: '1 de 4',
    }
  if (t === 'foto')
    return {
      ...base,
      ponto: locaisDosBichos[2]!,
      icone: 'camera',
      titulo: 'Fotografe um bicho',
      texto: 'Procure o coelho na Vila.',
      dica: 'Chegue perto de qualquer bicho do Bosque e escolha Fotografar.',
      estado: colheu ? 1 : 0,
      etapa: '2 de 4',
    }
  if (t === 'convites')
    return {
      ...base,
      icone: 'paw-print',
      titulo: 'Convide os bichos',
      texto: fila + ' de ' + n + ' na fila.',
      dica: convites[faixa].pista,
      estado: 1,
      etapa: '3 de 4',
      acao: 'convites',
    }
  return base
}
function dicaDoPatio(sala: number, faixa: Faixa) {
  if (sala === 8) return 'Primeiro o azul no losango. Depois o roxo no triângulo. Passe com o sol.'
  if (sala === 4) return 'Abra a trava. Depois dê a volta para ficar atrás do sol.'
  const tamanho = propostas[faixa].tamanho
  if (tamanho === 0) return 'Fique atrás do bloco e empurre. A seta da Dica mostra o lado.'
  if (tamanho === 1)
    return 'Procure espaço atrás do bloco antes de empurrar. Use Desfazer se precisar.'
  return 'Planeje o último empurrão primeiro. Reserve espaço para ficar atrás de cada bloco.'
}
export function catalogo(d: Dados) {
  const { g, livro, sinais, patio, oficinas } = d
  const lista: Objetivo[] = [capi(d), festa(d)]
  for (const [j, l] of lugares.entries()) {
    const ilha = j >> 1,
      aceso = sinais.acesos.includes(j),
      atual = sinais.lugares[j],
      peca = atual && !aceso ? proximo(atual, j) : -1
    lista.push({
      id: 'sinal' + j,
      grupo: 'Sinais',
      ilha,
      ponto: 13 + (j % 2),
      titulo: l.nome,
      texto: 'Restaure o sinal da Íris.',
      icone: l.icone,
      estado: aceso ? 3 : sinais.lugares[j] ? 1 : 0,
      dica:
        peca < 0
          ? l.inicio
          : 'Avance a peça ' + ['da esquerda', 'do meio', 'da direita'][peca] + ' uma vez.',
      repetir: aceso,
    })
    lista.push({
      id: 'lembranca' + j,
      grupo: 'Lembranças',
      ilha,
      ponto: l.visita,
      titulo: l.bicho,
      texto: 'Encontre a lembrança.',
      icone: 'paw-print',
      dica: l.pista,
      estado: sinais.lembrancas.includes(j) ? 3 : 0,
      bloqueio: aceso ? undefined : 'Restaure o sinal em ' + l.nome + '.',
    })
  }
  for (const [j, [titulo, dica]] of paginas.entries()) {
    const [ilha, ponto] = regioesPaginas[j]!
    lista.push({
      id: 'pagina' + j,
      grupo: 'Livro Dourado',
      ilha,
      ponto,
      titulo,
      icone: 'book-open',
      texto: 'Encontre a página da Íris.',
      dica,
      estado: livro.paginas.includes(j) ? 3 : j % 3 === 0 && livro.saltos[ilha] ? 1 : 0,
    })
  }
  const quatro = sinais.acesos.length === 4
  const completa = !!sinais.bandeira && sinais.lembrancas.length === 4 && livro.paginas.length === 6
  lista.push({
    id: 'bandeira',
    grupo: 'História',
    ilha: 0,
    ponto: 8,
    icone: 'flag',
    titulo: 'Crie a bandeira',
    texto: 'Volte ao Farol.',
    dica: 'Escolha uma forma e uma cor para sua bandeira.',
    estado: sinais.bandeira ? 3 : 2,
    bloqueio: !ponteAberta(g)
      ? 'Abra a ponte com a Capi.'
      : !quatro
        ? 'Acenda os quatro sinais.'
        : undefined,
  })
  lista.push({
    id: 'carta',
    grupo: 'História',
    ilha: 0,
    ponto: 8,
    icone: 'book-open',
    titulo: 'A carta inteira',
    texto: 'Leia a carta da Íris.',
    dica: 'Veja como os desenhos se transformaram em caminhos.',
    acao: 'cartaFinal',
    estado: completa ? 3 : 0,
    bloqueio: completa ? undefined : 'Reúna a bandeira, quatro lembranças e seis páginas.',
  })
  if (patio)
    lista.push({
      id: 'patio',
      grupo: 'Pátio do Sol',
      ilha: 0,
      ponto: 16,
      icone: 'sun',
      titulo:
        patio.concluidos === 9 ? 'Mirante do Sol' : 'Sala ' + (patio.concluidos + 1) + ' de 9',
      texto: patio.insigniaRecolhida
        ? 'Insígnia conquistada!'
        : patio.concluidos === 9
          ? 'Suba e pegue seu prêmio.'
          : patio.descoberto
            ? 'Continue ao norte do Pomar.'
            : 'Ao norte do Pomar.',
      dica:
        patio.concluidos === 9
          ? 'Suba a escada e desça pelo escorregador.'
          : dicaDoPatio(patio.concluidos + 1, d.faixa),
      estado: patio.insigniaRecolhida ? 3 : patio.concluidos === 9 ? 2 : patio.descoberto ? 1 : 0,
      repetir: patio.insigniaRecolhida,
    })
  lista.push(
    {
      id: 'parque',
      grupo: 'Exploração',
      ilha: 0,
      ponto: 2,
      icone: 'ferris-wheel',
      titulo: 'Parque de diversões',
      texto: (g.brinquedos?.length ?? 0) + ' de 9 atrações.',
      dica: 'Procure as setas e embarque em cada brinquedo.',
      estado: g.brinquedos?.length === 9 ? 3 : g.brinquedos?.length ? 1 : 0,
      repetir: true,
    },
    {
      id: 'castelo',
      grupo: 'Exploração',
      ilha: 0,
      ponto: 9,
      icone: 'castle',
      titulo: 'Castelo do Sol',
      texto: 'Descubra o tesouro.',
      dica: 'Procure a passagem do castelo.',
      estado: g.castelo === 2 ? 3 : g.castelo ? 1 : 0,
    },
  )
  for (const [j, nome] of animais.entries()) {
    const foto = g.pets.includes(j)
    lista.push({
      id: 'foto' + j,
      grupo: 'Fotos dos bichos',
      ilha: 1,
      ponto: locaisDosBichos[j]!,
      icone: 'camera',
      titulo: nome,
      texto: foto ? 'Foto no Diário.' : 'Fotografe este bicho.',
      dica: 'Aproxime-se de ' + nome + ' e escolha Fotografar.',
      estado: foto ? 3 : 0,
    })
  }
  for (const [j, l] of oficinas?.entries() ?? []) {
    const p = g.mapa?.paginas.find((p) => p.id === j)
    const rascunho = !!p?.rascunho
    const ponto = regiao(l)
    lista.push({
      id: 'oficina' + j,
      grupo: j < 12 ? 'Expedições' : j < 18 ? 'Álbum de campo' : 'Segredos',
      ilha: l.ilha,
      ponto,
      titulo: l.nome,
      icone: l.icone,
      texto: rascunho
        ? 'Continuar meu rascunho'
        : p?.atual
          ? 'Estreia guardada'
          : 'Descubra a oficina.',
      dica: l.convite,
      acao: 'abrirProjeto:' + j,
      rascunho,
      estado: p?.atual ? 3 : rascunho ? 1 : 0,
      repetir: true,
      alvo: { x: l.x, z: l.z },
    })
  }
  for (const id of oficinasDoNico) {
    const local = correio[id],
      f = g.correspondencia?.[id]
    lista.push({
      id,
      titulo: local.titulo,
      grupo: 'O correio da Faísca',
      ilha: 0,
      ponto: local.ponto,
      icone: local.icone,
      texto: f?.entrega
        ? 'Conquista no Diário.'
        : f?.rascunho?.faixa === d.faixa
          ? 'Continue o teste.'
          : local.convite,
      dica:
        id === 'vento'
          ? 'Procure a bancada e as três guias ao lado do Moinho.'
          : 'Procure as placas de formas e o barco a leste da praia da canoa.',
      estado: f?.entrega ? 3 : f?.rascunho ? 1 : 0,
      repetir: true,
      alvo: local.entrada,
      acao: 'oficinaNico:' + id,
    })
  }
  const tarefa = tarefaDoRecanto[d.faixa]
  const iluminacao = g.recanto?.rascunho?.faixa === d.faixa ? g.recanto.rascunho : undefined
  const finalizado = iluminacao ? concluiuRecanto(iluminacao) : false
  const lado =
    iluminacao && luzesCorretas(iluminacao)
      ? tarefa.vistas.find((v) => !iluminacao.vistas.includes(v))
      : undefined
  lista.push({
    id: 'luzesMirante',
    grupo: 'Trilhas da Faísca',
    titulo: 'Luzes do Mirante',
    icone: 'lightbulb',
    ilha: 0,
    ponto: pontoDoRecanto,
    texto: finalizado
      ? 'Volte à Lia para registrar no Diário.'
      : iluminacao
        ? lado
          ? 'Confira deste lado da estrada.'
          : tarefa.pedido
        : g.recanto?.entrega
          ? 'A sinalização está no Diário.'
          : 'Encontre a Lia junto à mesa coberta.',
    dica: tarefa.pista,
    estado: finalizado ? 2 : iluminacao ? 1 : g.recanto?.entrega ? 3 : 0,
    alvo: lado ? vistasDoRecanto[lado] : encontro,
    repetir: true,
  })
  for (const o of lista) if (o.ilha && !ponteAberta(g)) o.bloqueio = 'Abra a ponte com a Capi.'
  return lista
}
export function selecionar(lista: Objetivo[], fixada?: string) {
  const escolha = lista.find((o) => o.id === fixada && !o.bloqueio && (o.estado !== 3 || o.repetir))
  return (
    escolha ??
    lista.find((o) => o.estado !== 3 && !o.bloqueio) ??
    lista.find((o) => o.id === 'carta')!
  )
}

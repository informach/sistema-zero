import { animar, familias, ordens, proxima, tem, valor } from '../autoria'
import { escolherCaminho, passoSolar, salasDoSol } from '../caminhoDoSol'
import { locais } from '../expedicoes'
import { atracoes } from '../passeios'
import type { Painel } from './painel'

export function cena({
  e,
  d,
  n,
  id,
  linha,
  botao,
  testar,
  mudar,
  escolher,
  bits,
  paginas,
  projeto,
  expor,
  externo,
  caminhar,
}: Painel<9 | 10 | 11 | 22>) {
  if (id === 9 || id === 22) {
    const etapa = d.etapa
    if (escolherCaminho({ e, d, linha, botao, caminhar })) {
      e.concluido = false
      const sala = salasDoSol[passoSolar(d)]
      return [sala.pista, n < 3 ? sala.pista : sala.curta]
    }
    if (etapa === 0)
      linha(
        escolher('angulo', ['Oeste', 'Torre', 'Praia']),
        testar('Refletir', () => {
          if (d.angulo !== 1) {
            animar(e, 'O feixe não alcançou a janela. Procure a torre.')
            return
          }
          d.etapa = 1
          d.achados = 0
          animar(e, 'No salão, o feixe desenhou parte de uma estrela. Vá à biblioteca.')
        }),
      )
    if (etapa === 1)
      linha(
        botao(
          'livro',
          'Abrir livro vazado',
          () => {
            d.etapa = 2
            e.recado = 'Na biblioteca, encontre o recorte da torre.'
          },
          false,
          'book-open',
          true,
        ),
      )
    if (etapa === 2)
      linha(
        escolher('molde', ['Estrela', 'Seta', 'Lua']),
        testar('Levar ao mirante', () => {
          if (d.molde !== 0) {
            e.recado = 'As pontas não encaixam na janela do salão.'
            return
          }
          d.etapa = 3
          e.recado = 'Faça a roda da praça caber na janela do molde.'
        }),
      )
    if (etapa === 3)
      linha(
        botao('girar', 'Girar molde', () => mudar('torre', (d.torre + 1) % 3), false, 'rotate-cw'),
        botao('alinhar', 'Mover visor', () => mudar('janela', (d.janela + 1) % 3), false, 'move'),
        testar('Projetar no pátio', () => {
          if (d.torre !== 1 || d.janela !== 1) {
            e.recado = d.janela !== 1 ? 'Centralize o visor na roda.' : 'Gire a ponta para o alto.'
            return
          }
          d.etapa = 4
          animar(e, 'A sombra revelou o palco do Sol. Ele vai aparecer em cada estreia.', true)
        }),
      )
    if (etapa === 4) linha(escolher('finale', ['Estrela', 'Seta', 'Lua']))
    if (etapa === 4)
      linha(
        botao('voltar', 'Voltar ao espelho', () => mudar('etapa', 0), false, 'undo-2'),
        botao(
          'palco',
          'Levantar o palco',
          () => animar(e, 'O espetáculo pode começar.', true),
          false,
          'sun',
          true,
        ),
      )
    return [
      [
        'Gire o espelho da curva leste.',
        'Siga o feixe até o salão.',
        'Que figura está faltando?',
        'Alinhe o recorte com a roda.',
        'A sombra chegou ao pátio.',
      ][etapa],
      'Torre, estrela, visor central e ponta para cima.',
    ]
  }
  if (id === 10) {
    const k = (['ceu', 'ritmo', 'fim'] as const)[e.selecionado]!
    const selecionadas = proxima(d)
    linha(
      ordens[d.ordem]!.map((j, i) =>
        botao(
          'ato' + j,
          i + 1 + ' · ' + atracoes[selecionadas[j]!]!.nome,
          () => {
            e.selecionado = j
            e.recado = ''
          },
          e.selecionado === j,
          atracoes[selecionadas[j]!]!.icone,
        ),
      ),
      botao(
        'ordem',
        'Trocar ordem',
        () => {
          mudar('ordem', (d.ordem + 1) % 6)
          d.ensaio = 0
        },
        false,
        'shuffle',
      ),
    )
    linha(
      familias[e.selecionado]!.map((x, i) =>
        botao(
          k + i,
          atracoes[x]!.nome,
          () => {
            mudar(k, i)
            d.ensaio = 0
          },
          d[k] === i,
        ),
      ),
      botao(
        'solo',
        'Só este ato',
        () => {
          e.solo = e.selecionado
          e.pausa = false
          animar(e, atracoes[selecionadas[e.selecionado]!]!.nome + ' em cena.')
        },
        false,
        'play',
      ),
    )
    const pontos = ['Praça', 'Roda', 'Castelo']
    linha(
      botao(
        'luz',
        tem(d.fontes, e.selecionado) ? 'Apagar foco' : 'Acender foco',
        () => {
          mudar('fontes', d.fontes ^ (1 << e.selecionado))
          d.ensaio = 0
        },
        false,
        'sun',
      ),
      botao('dia', d.dia ? 'Entardecer' : 'Dia', () => mudar('dia', 1 - d.dia), false, 'moon'),
      botao(
        'pulso',
        ['Lento', 'Médio', 'Rápido'][d.pulso]!,
        () => mudar('pulso', (d.pulso + 1) % 3),
        false,
        'timer',
      ),
      botao(
        'pausa',
        e.pausa ? 'Continuar' : 'Congelar',
        () => {
          e.pausa = !e.pausa
        },
        e.pausa,
        'pause',
      ),
    )
    linha(
      pontos.map((v, i) =>
        botao(
          'ver' + i,
          v + (tem(d.ensaio, i) ? ' ✓' : ''),
          () => {
            e.visor = i
            e.recado = 'Vista da ' + v + '. Confira o ensaio.'
          },
          e.visor === i,
        ),
      ),
      testar('Ensaiar', () => {
        e.solo = -1
        e.pausa = false
        const luz = [0, 1, 2].filter((i) => tem(d.fontes, i)).length
        if (!luz || (n >= 5 && luz !== 2)) {
          animar(
            e,
            n >= 5
              ? 'Use só dois focos para os três atos.'
              : 'Acenda um foco para iluminar a praça.',
          )
          return
        }
        d.ensaio |= 1 << e.visor
        const vistas = [0, 1, 2].filter((i) => tem(d.ensaio, i)).length
        const ok = vistas >= (n >= 5 ? 3 : n >= 2 ? 2 : 1)
        animar(
          e,
          ok ? 'Estreia pronta. A ordem muda o final.' : 'Faça outro ensaio de um ponto diferente.',
          ok,
        )
      }),
    )
    externo?.(linha, botao)
    return [
      'Monte os três atos. Escolha cada brinquedo e ensaie.',
      n >= 5
        ? 'Apague um foco. Teste da praça, da roda e do castelo.'
        : 'Troque a ordem, congele e compare os pontos de vista.',
    ]
  }
  const obras = paginas.filter((p) => p.atual && p.id !== 11)
  linha(
    [0, 1, 2].map((i) =>
      botao(
        'quadro' + i,
        d.ensaio & (1 << i)
          ? locais[valor(d, 'quadro' + i)]!.nome + (tem(d.versoes, i) ? ' · Estreia' : ' · Atual')
          : 'Quadro ' + (i + 1),
        () => {
          e.selecionado = i
          e.exposicao = null
          e.recado = ''
        },
        e.selecionado === i,
        'palette',
      ),
    ),
  )
  linha(
    obras.map((p) =>
      botao(
        'pendurar' + p.id,
        locais[p.id]!.nome,
        () => {
          mudar('quadro' + e.selecionado, p.id)
          d.versoes &= ~(1 << e.selecionado)
          e.exposicao = null
          d.ensaio |= 1 << e.selecionado
          e.selecionado = (e.selecionado + 1) % 3
        },
        false,
        locais[p.id]!.icone,
      ),
    ),
  )
  const atual = valor(d, 'quadro' + e.selecionado)
  linha(
    tem(d.ensaio, e.selecionado) &&
      obras.some((p) => p.id === atual && p.primeira) &&
      botao(
        'versaoParede',
        tem(d.versoes, e.selecionado) ? 'Pendurar atual' : 'Pendurar estreia',
        () => mudar('versoes', d.versoes ^ (1 << e.selecionado)),
        tem(d.versoes, e.selecionado),
        'palette',
      ),
    obras.length < 3 &&
      !e.visitante &&
      botao(
        'criar',
        'Criar uma obra',
        () => projeto([0, 3, 6].find((i) => !obras.some((p) => p.id === i)) ?? 0),
        false,
        'plus',
      ),
    !e.visitante &&
      tem(d.ensaio, e.selecionado) &&
      botao('comparar', 'Ver antes e depois', () => expor(atual), false, 'eye'),
    botao(
      'bandeira',
      'Minha bandeira',
      () => {
        e.bandeira = ((e.bandeira || 0) % 3) + 1
        e.recado = ['Morada', 'Farol', 'Dirigível'][e.bandeira - 1]!
      },
      false,
      'flag',
    ),
    testar('Expor', () => {
      const ids = [d.quadro0, d.quadro1, d.quadro2]
      if (
        d.ensaio !== 7 ||
        new Set(
          ids.map((v, i) => {
            const p = obras.find((p) => p.id === v)
            const k = tem(d.versoes, i) ? 'primeira' : 'atual'
            return v + JSON.stringify(p?.desenhos?.[k] ?? p?.[k])
          }),
        ).size !== 3 ||
        !ids.every((i) => obras.some((p) => p.id === i))
      ) {
        e.recado = 'Escolha três obras ou versões diferentes do seu acervo.'
        return
      }
      e.bandeira = 0
      animar(e, 'Íris deixou o lápis. Este segundo mapa é seu.', true)
    }),
  )
  return [
    'Pendure três obras. Para expor duas versões, escolha a mesma obra em dois quadros e mude um para a estreia.',
    'Escolha um quadro e depois uma obra. Você pode guardar o museu incompleto.',
  ]
}

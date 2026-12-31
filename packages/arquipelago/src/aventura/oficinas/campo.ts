import { animar } from '../autoria'
import type { Painel } from './painel'

export function campo({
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
}: Painel<12 | 14 | 15 | 16 | 17 | 18 | 19 | 20>) {
  switch (id) {
    case 12:
      linha(
        botao(
          'pena',
          'Seguir a pena',
          () => {
            mudar('juncos', 1)
            e.recado = 'A pena girou perto das folhas. Os patinhos estão escondidos.'
          },
          false,
          'wind',
        ),
        escolher('visor', ['Banco', 'Margem', 'Juncos']),
      )
      linha(
        testar('Observar', () => {
          d.filhotes = d.juncos && d.visor === 2 ? 1 : 0
          animar(
            e,
            d.filhotes
              ? 'O pato voltou com dois filhotes. A canoa ainda tem passagem.'
              : 'O pato ouviu passos. Procure o esconderijo da pena.',
            !!d.filhotes,
          )
        }),
      )
      return ['Uma pena gira junto ao lago.', 'Siga a pena e use o visor atrás dos juncos.']
    case 14:
    case 20: {
      const alvo = id === 14 ? 3 : 5
      linha(bits('telhado', ['Folha oeste', 'Folha do meio', 'Folha leste']))
      linha(
        botao(
          'chuva',
          d.chuva ? 'Parar chuva' : 'Fazer chover',
          () => mudar('chuva', 1 - d.chuva),
          !!d.chuva,
          'droplet',
        ),
        testar(id === 14 ? 'Chamar o coelho' : 'Ver os brotos', () => {
          d.seco = Number(!!d.chuva && (d.telhado & alvo) === alvo)
          animar(
            e,
            !d.chuva
              ? 'Teste com chuva.'
              : !d.seco
                ? 'Uma poça ainda molha o caminho.'
                : id === 14
                  ? 'Um segundo coelho cruzou pelo caminho seco!'
                  : 'Os brotos viraram uma cobertura na entrada da vila.',
            !!d.seco,
          )
        }),
      )
      return [
        id === 14 ? 'Ligue as pegadas ao redor da poça.' : 'Proteja os dois brotos da chuva.',
        id === 14 ? 'Cubra o oeste e o meio.' : 'Cubra as duas pontas.',
      ]
    }
    case 15:
      linha(
        escolher('posto', ['Trilha', 'Banco', 'Pedra'], () => {
          d.espera = 0
        }),
        botao(
          'esperar',
          'Ficar imóvel',
          () => {
            d.espera = d.posto ? Math.min(3, d.espera + 1) : 0
            animar(
              e,
              [
                'Os passos assustaram o cervo.',
                'As orelhas se levantaram.',
                'Ele olhou em volta.',
                'O cervo voltou a pastar.',
              ][d.espera]!,
            )
          },
          false,
          'eye',
        ),
      )
      linha(
        testar(
          'Registrar o gesto',
          () => {
            d.gesto = Number(d.espera === 3)
            animar(
              e,
              d.gesto ? 'Você registrou a volta ao pasto.' : 'Espere até o cervo abaixar a cabeça.',
              !!d.gesto,
            )
          },
          'camera',
        ),
      )
      return [
        'Observe de longe. O que se move primeiro?',
        'Escolha o banco ou a pedra. Fique imóvel por três observações.',
      ]
    case 16:
      linha(
        botao(
          'petala',
          'Seguir pétala ' + Math.min(3, d.petalas + 1),
          () => {
            mudar('petalas', Math.min(3, d.petalas + 1))
            e.recado =
              d.petalas < 3 ? 'Outra pétala caiu mais adiante.' : 'O rastro termina sob o toldo.'
          },
          false,
          'flower-2',
        ),
        botao(
          'toldo',
          'Girar toldo',
          () => mudar('sombra', (d.sombra + 1) % 3),
          false,
          'rotate-cw',
        ),
        testar('Olhar tronco', () => {
          d.tronco = Number(d.petalas === 3 && d.sombra === 2)
          animar(
            e,
            d.tronco
              ? 'O panda seguiu a sombra. O tronco tem uma lua!'
              : 'O panda ainda está na frente do desenho.',
            !!d.tronco,
          )
        }),
      )
      return [
        'Para onde as pétalas levaram o panda?',
        'Siga três pétalas e vire o toldo para o lado direito.',
      ]
    case 17:
      linha(escolher('entrada', ['Pela toalha', 'Pela cerca', 'Pelo lago']))
      linha(
        escolher('saida', ['Voltar', 'Cercado', 'Grupo']),
        testar('Soltar ovelha', () => {
          d.volta = Number(d.entrada === 1 && d.saida === 2)
          animar(
            e,
            d.volta
              ? 'Ela contornou a toalha e chegou ao grupo.'
              : d.entrada !== 1
                ? 'A toalha está no caminho.'
                : 'A segunda placa levou para longe dos amigos.',
            !!d.volta,
          )
        }),
      )
      return [
        'Use duas placas para contornar a toalha.',
        'Passe pela cerca e vire em direção ao grupo.',
      ]
    case 18:
      linha(bits('molhado', ['Molhar pedra A', 'Molhar pedra B']))
      linha(
        botao('pato', 'Pato', () => mudar('rastro', 1), d.rastro === 1, 'waves'),
        botao('sapo', 'Sapo', () => mudar('rastro', 2), d.rastro === 2, 'paw-print'),
        testar('Comparar', () => {
          d.pegada = Number(d.molhado === 3 && d.rastro === 2)
          animar(
            e,
            d.pegada
              ? 'A segunda pegada é do sapo! O desenho vai para a cabana.'
              : 'Molhe as duas pedras. Compare os dedos da segunda pegada.',
            !!d.pegada,
          )
        }),
      )
      return ['Quem atravessou depois do pato?', 'Veja os dedos abertos do sapo na segunda pedra.']
    case 19:
      linha(
        botao(
          'banco',
          d.banco ? 'Levantar' : 'Sentar no banco',
          () => {
            mudar('banco', 1 - d.banco)
            e.visor = d.banco ? 1 : 0
          },
          !!d.banco,
          'eye',
        ),
        botao(
          'girar',
          'Girar visor',
          () => mudar('angulo', (d.angulo + 1) % 3),
          false,
          'rotate-cw',
        ),
        testar(
          'Fotografar',
          () => {
            d.lua = Number(d.banco && d.angulo === 1)
            animar(
              e,
              d.lua ? 'Os arcos fecharam a lua no reflexo.' : 'Uma metade ficou fora do visor.',
              !!d.lua,
            )
            if (d.lua) e.fotoPendente = 4
          },
          'camera',
        ),
      )
      return ['Feche a lua entre os dois arcos.', 'Sente no banco e centralize o reflexo.']
  }
}

import { expect, test } from 'bun:test'
import {
  enderecoDaAtividade,
  origemDoMapa,
  voltaDuranteAbertura,
} from '../../src/components/kids/explorador/volta-ao-mapa'

const trilha = '00000000-0000-4000-8000-000000000001'
const biblioteca = '00000000-0000-4000-8000-000000000002'

test('Voltar durante a abertura leva à mesma biblioteca e trilha da parada', () => {
  const href = enderecoDaAtividade(
    biblioteca,
    { activityId: 'a', revisionId: 'b' },
    origemDoMapa(trilha),
  )
  const busca = new URL(href, 'https://teste.invalid').searchParams
  expect(voltaDuranteAbertura(busca)).toEqual({
    href: `/trilhas/${trilha}/biblioteca/${biblioteca}`,
    label: 'Voltar ao mapa',
  })
  busca.set('de', 'inicio')
  expect(voltaDuranteAbertura(busca)?.href).toBe('/')
})
test('a espera não cria uma volta a partir de origens ou identificadores não reconhecidos', () => {
  expect(voltaDuranteAbertura(new URLSearchParams({ biblioteca, de: '//outro' }))).toBeNull()
  expect(
    voltaDuranteAbertura(new URLSearchParams({ biblioteca: '../', de: origemDoMapa(trilha) })),
  ).toBeNull()
  expect(voltaDuranteAbertura(new URLSearchParams())).toBeNull()
})

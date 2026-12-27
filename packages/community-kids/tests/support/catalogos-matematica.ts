import architectAdvanced from '../../src/components/kids/construtor/matematica/arquiteto-avancado.json'
import architect from '../../src/components/kids/construtor/matematica/arquiteto-basico.json'
import architectIntermediate from '../../src/components/kids/construtor/matematica/arquiteto-intermediario.json'
import advanced from '../../src/components/kids/construtor/matematica/avancado.json'
import basico from '../../src/components/kids/construtor/matematica/casos.json'
import intermediate from '../../src/components/kids/construtor/matematica/intermediario.json'
import inventor from '../../src/components/kids/construtor/matematica/inventor.json'
import inventorAdvanced from '../../src/components/kids/construtor/matematica/inventor-avancado.json'
import inventorIntermediate from '../../src/components/kids/construtor/matematica/inventor-intermediario.json'
import realizadorAdvanced from '../../src/components/kids/construtor/matematica/realizador-avancado.json'
import realizador from '../../src/components/kids/construtor/matematica/realizador-basico.json'
import realizadorIntermediate from '../../src/components/kids/construtor/matematica/realizador-intermediario.json'
import visionaryAdvanced from '../../src/components/kids/construtor/matematica/visionario-avancado.json'
import visionary from '../../src/components/kids/construtor/matematica/visionario-basico.json'
import visionaryIntermediate from '../../src/components/kids/construtor/matematica/visionario-intermediario.json'

export const catalogues = {
  'realizador-basico': realizador,
  'realizador-intermediario': realizadorIntermediate,
  'realizador-avancado': realizadorAdvanced,
  'visionario-basico': visionary,
  'visionario-intermediario': visionaryIntermediate,
  'visionario-avancado': visionaryAdvanced,
  'arquiteto-avancado': architectAdvanced,
  'arquiteto-basico': architect,
  'arquiteto-intermediario': architectIntermediate,
  'inventor-avancado': inventorAdvanced,
  'inventor-intermediario': inventorIntermediate,
  inventor,
  intermediario: intermediate,
  avancado: advanced,
}

export function idsDosCatalogos() {
  return Object.fromEntries(
    Object.entries(catalogues).map(([nivel, casos]) => [
      nivel,
      [...new Set(casos.map((c) => c.id))],
    ]),
  )
}
if (import.meta.main) {
  await Bun.write(
    new URL(
      '../../src/components/kids/construtor/matematica/ids-basico.generated.json',
      import.meta.url,
    ),
    JSON.stringify(idsDoBasico()) + '\n',
  )
  await Bun.write(
    new URL(
      '../../src/components/kids/construtor/matematica/ids-matematica.generated.json',
      import.meta.url,
    ),
    JSON.stringify(idsDosCatalogos()) + '\n',
  )
}
export function idsDoBasico() {
  return [...new Set(basico.map((c) => c.id))]
}

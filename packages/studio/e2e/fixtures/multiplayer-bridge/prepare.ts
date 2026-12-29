import { fixture } from '../../../../multiplayer-client/tests/support/bridge-fixture'
import rules from '../../../../multiplayer-sim/tests/fixtures/2d-race.json'

const { context, one } = await fixture()
process.stdout.write(JSON.stringify({ context, rules, snapshot: one }))

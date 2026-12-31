import aceite from '../../../packages/studio/playwright.aceite-staging.config'

export default {
  ...aceite,
  testDir: '.',
  testMatch: 'arquipelago.pw.mts',
}

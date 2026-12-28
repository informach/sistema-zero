import fs from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

export async function montar(entry) {
  const app = resolve('packages/community-kids')
  const cssPath = resolve(app, 'src/app/globals.css')
  const tail = Bun.resolveSync('@tailwindcss/postcss', app)
  const postcss = createRequire(tail)('postcss')
  const tailwind = (await import(tail)).default
  const bundle = await Bun.build({
    entrypoints: [`${import.meta.dir}/${entry}`],
    target: 'browser',
    plugins: [
      {
        name: 'react',
        setup(build) {
          build.onResolve({ filter: /^react\// }, (args) => ({
            path: Bun.resolveSync(args.path, app),
          }))
        },
      },
    ],
    minify: true,
    define: { 'process.env': '{"NODE_ENV":"production"}' },
  })
  if (!bundle.success) throw Error(bundle.logs.join('\n'))
  const styles = await postcss([tailwind({ base: app })]).process(
    (await Bun.file(cssPath).text()).replace(
      '@import "tailwindcss";',
      '@import "tailwindcss" source(none); @source "../../../member-shell/src/components/activity-library";',
    ),
    { from: cssPath },
  )
  const dir = 'docs/aulas-interativas/construtor/simuladores/'
  const data = [],
    labels = new Map()
  for (const f of fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.json'))) {
    const a = JSON.parse(fs.readFileSync(dir + f))
    if (a.kind === 'library')
      for (const entry of a.activities)
        for (const x of entry.content.variants[0].steps) {
          const t = x.workspace.interaction
          labels.set(t.config.id, entry.content.title.split(' · ').at(-1))
          data.push(t)
        }
    else
      for (const x of a.blocks.find((b) => b.key === 'faca-voce').content.activity.momentos)
        if (x.interaction.config.mechanic === 'simulador') data.push(x.interaction)
  }

  return { data, labels, css: styles.css, js: await bundle.outputs[0].text(), app }
}

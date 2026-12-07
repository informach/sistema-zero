import { resolve } from 'node:path'
const app = resolve(import.meta.dir, '..')
const tailwindPath = Bun.resolveSync('@tailwindcss/postcss', app)
const { default: tailwind } = await import(tailwindPath)
const postcss = (await import(Bun.resolveSync('postcss', tailwindPath))).default
const cssPath = resolve(app, 'src/app/globals.css')
const out = await postcss([tailwind({ base: app })]).process(await Bun.file(cssPath).text(), { from: cssPath })
await Bun.write(`${process.argv[2]}/kids.css`, out.css)
console.log('css', out.css.length)

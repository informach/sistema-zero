import { createRequire } from 'node:module'
import { resolve } from 'node:path'
const app = resolve(import.meta.dir, '../../community-kids')
const postcss = createRequire(Bun.resolveSync('@tailwindcss/postcss', app))('postcss')
const tailwind = createRequire(Bun.resolveSync('@tailwindcss/postcss', app))('@tailwindcss/postcss')
const cssPath = resolve(app, 'src/app/globals.css')
const styles = await postcss([tailwind()]).process(await Bun.file(cssPath).text(), { from: cssPath })
const bundle = await Bun.build({ entrypoints: [resolve(import.meta.dir, 'fixture.tsx')], target: 'browser', define: { 'process.env.NODE_ENV': JSON.stringify('production') } })
if (!bundle.success) throw new Error(bundle.logs.join('\n'))
const js = bundle.outputs.find(o => o.path.endsWith('.js')), css = bundle.outputs.find(o => o.path.endsWith('.css'))
Bun.serve({hostname: '127.0.0.1', port: 5299, fetch(request) { const path = new URL(request.url).pathname; if(path==='/client.js') return new Response(js);if(path==='/app.css') return new Response(styles.css,{headers:{'Content-Type':'text/css'}});if(path==='/studio.css')return new Response(css??'',{headers:{'Content-Type':'text/css'}}); if(path!=='/')return new Response(null,{status:404});return new Response('<!doctype html><html><head><link rel="stylesheet" href="/app.css"><link rel="stylesheet" href="/studio.css"></head><body><div id="root"></div><script type="module" src="/client.js"></script></body></html>',{headers:{'Content-Type':'text/html'}})}})
console.log('Incident fixture ready')

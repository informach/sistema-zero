import { createRequire } from 'node:module'; import { readdirSync, writeFileSync } from 'node:fs'
const require=createRequire((new URL('../../../../',import.meta.url).pathname.replace(/^\/(\w:)/,'$1'))+'packages/funnel/package.json'); const {chromium}=require('playwright')
const O=new URL('../',import.meta.url).pathname.replace(/^\/(\w:)/,'$1')
writeFileSync(O+'folha.html',`<body style="margin:8px;display:grid;grid-template-columns:repeat(7,1fr);gap:8px;font:12px sans-serif;background:#cdd">${readdirSync(O+'assets').map(f=>`<div><img src="assets/${f}" style="width:100%;height:120px;object-fit:contain"><br>${f}</div>`).join('')}`)
const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1400,height:900}});await pg.goto('file:///'+O+'folha.html');await pg.screenshot({path:O+'folha.png',fullPage:true});await b.close()

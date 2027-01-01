import {execFileSync} from 'node:child_process'
import {test,expect,type Page} from '@playwright/test'
// Códigos físicos do X11. A conversão em letra, acento ou tecla morta ocorre no sistema.
function teclas(texto:string){
const codigos:number[]=[]
const mapa=new Map<string,number>()
for(const [inicio,linha] of [[10,'1234567890-'],[24,'qwertyuiop´'],[38,'asdfghjklç~'],[52,'zxcvbnm,.;'],[65,' ']] as const){
 for(const [i,c] of [...linha].entries()) mapa.set(c,inicio+i)
}
const acentos:Record<string,string>={'\u0301':'´','\u0303':'~','\u0302':'^','\u0300':'`'}
const shift:Record<string,string>={'^':'~','`':'´',':':';','$':'4'}
function apertar(c:string){
 const codigo=mapa.get(shift[c]??c.toLowerCase())
 if(!codigo) throw Error('tecla sem código')
 const maiuscula=!!shift[c]||c!==c.toLowerCase()
 if(maiuscula)codigos.push(50)
 codigos.push(codigo,-codigo)
 if(maiuscula)codigos.push(-50)
}
for(const letra of texto){
 const [base,marca]=letra.normalize('NFD')
 if(marca&&acentos[marca]){apertar(acentos[marca]);apertar(base!)}
 else apertar(letra)
}
execFileSync('python3',['-c',`
import ctypes as C,sys
x=C.CDLL('libX11.so.6')
t=C.CDLL('libXtst.so.6')
x.XOpenDisplay.restype=C.c_void_p
d=C.c_void_p(x.XOpenDisplay(None))
assert d.value
for code in map(int,sys.argv[1:]):
 t.XTestFakeKeyEvent(d,abs(code),int(code>0),10)
x.XSync(d,0)
x.XCloseDisplay(d)
`,...codigos.map(String)])
}
test('Layout de teclado ABNT2 no Chromium',async({page})=>{
await page.setContent('<main tabindex="0">Teste</main>')
await page.locator('main').focus()
await page.evaluate(()=>{
 window.addEventListener('keydown',(e)=>{
 document.body.dataset.teclas=(document.body.dataset.teclas||'')+e.key+'-'+e.code+' '
 e.preventDefault()
 })
})
teclas('Áãêçà:$')
await page.waitForTimeout(500)
const resultado=await page.locator('body').getAttribute('data-teclas')
console.log('Layout ABNT2',resultado)
expect(resultado).toContain('Dead-BracketLeft')
expect(resultado).toContain('Dead-Quote')
expect(resultado).toContain('ç-Semicolon')
})

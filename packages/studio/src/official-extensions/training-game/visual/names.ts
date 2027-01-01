import drawings from '../drawings.json' with { type: 'json' }
import lexicon from '../lexicon.json' with { type: 'json' }
import common from './common.json' with { type: 'json' }

// Indexação fora do iframe. Não usamos as pistas como nomes (p. ex. "asa" não é avião).
const keys: Record<string, string> = Object.create(null)
for (const [id, { name }] of Object.entries(lexicon)) {
  const key = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^(os?|as?) /, '')
  keys[key] ??= id
}
for (const id of Object.keys(common)) keys[id] = id
Object.assign(keys, {
  'cacho de uva': 'uva',
  'cacho de banana': 'banana',
  'fatia de melancia': 'melancia',
  'fatia de pizza': 'pizza',
  'pedaco de bolo': 'bolo',
  'pedaco de queijo': 'queijo',
  'caixa de leite': 'leite',
  'copo de leite': 'leite',
  'pao frances': 'pao',
  'espiga de milho': 'milho',
  rato: 'ratinho',
  mala: 'viagem',
  malinha: 'viagem',
  aviao: 'aviao',
  cesta: 'cestinha',
  tenis: 'tenis',
  bloco: 'blocos',
  camiseta: 'camiseta',
  flor: 'flor',
  circulo: 'circulo',
  quadrado: 'quadrado',
  triangulo: 'triangulo',
})
// O catálogo repete a moldura em mais de 200 SVGs. No motor, cada desenho
// carrega só o miolo e o índice da moldura, inclusive o fill específico do grupo.
const frames: string[] = []
const shapes = Object.fromEntries(
  Object.entries({ ...drawings, ...common }).map(([id, svg]) => {
    const prefix = svg.match(/^<svg[^>]+><g[^>]+>/)?.[0]
    if (!prefix || !svg.endsWith('</g></svg>')) throw Error('Moldura desconhecida: ' + id)
    if (!frames.includes(prefix)) frames.push(prefix)
    return [id, [frames.indexOf(prefix), svg.slice(prefix.length, -10)]]
  }),
)
export function dictionarySource(family: boolean) {
  return (
    'var JT_NAMES=' +
    JSON.stringify(family ? {} : keys) +
    ', JT_IMAGES=' +
    JSON.stringify(family ? {} : shapes) +
    ', JT_FRAMES=' +
    JSON.stringify(family ? [] : frames) +
    ';' +
    String.raw`
function plain(v){return String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');}
function singular(word){
 if(word==='paes')return 'pao';if(word==='frances'||word==='franceses')return 'frances';if(word==='tenis'||word==='lapis')return word;
 return word.replace(/oes$/,'ao').replace(/ais$/,'al').replace(/res$/,'r').replace(/s$/,'');
}
var colours={azul:'#438cf5',vermelho:'#eb524b',verde:'#38b880',rosa:'#ff89b6',laranja:'#ff9449',amarelo:'#ffcf44',roxo:'#9565ee',preto:'#334155',branco:'#ffffff'};
function pieceName(text){
 var key=plain(text),name='',size=.82,colour='',id, words=[];
 var assets=window.__SZGAME_ASSETS||{};
 var local=Object.keys(assets).find(function(k){return plain(k)===key;});
 if(local)return {project:local,size:size};
 if(/^[+-]?\d+([.,]\d+)?$/.test(key))return {size:size};
 if(/\bde laranjas?\b/.test(key))return {size:size};
 key.replace(/^(o|a|as|os) /,'').split(' ').forEach(function(word){
  var w=singular(word),colourKey=w==='rosa'||w==='laranja'?w:w.replace(/a$/,'o');
  if(/^(mini|pequen[oa]|pequen(in)*(inh)[oa])$/.test(w))size=.56;
  else if(/^medi[oa]$/.test(w))size=.78;
  else if(w==='grande')size=1;
  else if(w==='gigante'||w==='enorme')size=1.15;
  else if(Object.hasOwnProperty.call(colours,colourKey))colour=colours[colourKey];
  else words.push(w);
 });
 if(!words.length&&/^(?:.* )?laranjas?(?: |$)/.test(key)){words.push('laranja');colour='';}
 name=words.join(' ');
 var small={malinha:'mala',ratinho:'rato',carrinho:'carro',vaquinha:'vaca',porquinho:'porco',macaquinho:'macaco'};
 var diminutive=Object.prototype.hasOwnProperty.call(small,name);
 if(diminutive)name=small[name];
 var variants=[name,name.replace(/inh([ao])$/,'$1'),name.replace(/zinh[oa]$/,'')];
 for(var i=0;i<variants.length;i++){
 var n=variants[i];if(!/^(manga|bota|banco)$/.test(n)&&Object.prototype.hasOwnProperty.call(JT_NAMES,n)){id=JT_NAMES[n];if(size===.82&&(i>0||diminutive))size=.56;break;}
 }
 return {id:id,size:size,colour:colour,motion:/^(aviao|helicoptero|foguete|passarinho|balao|pipa)$/.test(name)?'fly':/^(carro|trem|onibus|moto|barco)$/.test(name)?'ride':'jump'};
}
function choiceName(text){
 var d=pieceName(text);if(d.id||d.project)return d;
 var t=plain(text);
 if(t==='escrevo o endereco')return {id:'casa'};
 if(/\b(contar|conversar|falar|pergunto)\b/.test(t))return {id:'fala'};
 if(/\b(treino|corrida|correr)\b/.test(t))return {id:'corrida'};
 var words=t.split(' ');for(var i=1;i<words.length;i++){var x=pieceName(words[i]);if(x.id||x.project)return x;}
 return d;
}
function artFor(d){
 var id=d.id,art=JT_IMAGES[id],base=art?JT_FRAMES[art[0]]+art[1]+'</g></svg>':SVG[id],colour=d.colour||'#558cff';
 var shapes={circulo:'<circle cx="54" cy="44" r="39"/>',quadrado:'<rect x="15" y="5" width="78" height="78" rx="9"/>',triangulo:'<path d="M54 6L99 81H9Z"/>',camiseta:'<path d="M33 7Q54 25 75 7L103 26 88 45 79 39V83H29V39L20 45 5 26Z"/>'};
 if(Object.prototype.hasOwnProperty.call(shapes,id))return '<svg viewBox="0 0 108 88" stroke="#142d53" stroke-width="4" fill="'+colour+'">'+shapes[id]+'</svg>';
 if(!base)return '';
 if(d.colour&&id==='maca'){
 var shade='#'+colour.slice(1).replace(/../g,function(x){return ('0'+Math.floor(parseInt(x,16)*.73).toString(16)).slice(-2);});
 base=base.split('#C93B3F').join(shade);
 }
 var fills={maca:'#F0524A',uva:'#9565EE',sorvete:'#FF9EC0',viagem:'#ff9657',mochila:'#5aa1fa',bola:'#446ade',carro:'#ffce55',blocos:'#fdbe52',balao:'#F76B61'};
 if(d.colour&&fills[id])base=base.split(fills[id]).join(colour);
 if(d.colour&&id==='flor')base=base.replace(/fill="#[a-f0-9]{6}"/i,'fill="'+colour+'"');
 return base.replace(/<svg[^>]*>/,function(s){return s.replace(/ (width|height)="[^"]*"/g,'');});
}
function token(parent,d){
 var t=el('span','jt-art');
 if(d.project)ART.paint(t,d.project,d.project);
 else t.innerHTML=artFor(d);
 if(t.firstChild)parent.appendChild(t);
 if(d.colour&&!/^(maca|uva|sorvete|viagem|mochila|bola|carro|blocos|balao|camiseta|flor|quadrado|circulo|triangulo)$/.test(d.id)){var dot=el('span','jt-colour');dot.style.background=d.colour;parent.appendChild(dot);}
 return t;
}
ART.pieceName=pieceName;
`
  )
}

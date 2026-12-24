import { svgDataUrl } from './art'
import { CENA_ZAPPY_SHEET, zappyFaceLayers } from './zappyArt'

// O nome "zappy" sozinho não identifica a folha. Um desenho do aluno pode ter o mesmo nome.
function sheetSignature(url: string) {
  let n = 0
  for (let i = 0; i < url.length; i++) n = (n * 31 + url.charCodeAt(i)) | 0
  return n
}
const sheet = svgDataUrl(CENA_ZAPPY_SHEET)

/**
 * Coordenadas locais dos SVGs, antes da rotação ou do espelhamento. A troca acontece uma
 * vez por desenho e expressão. Não levamos dezenas de cópias de cada SVG para a prévia.
 */
export const cenaFaces2DSource = `
  var Z_LAYERS = ${JSON.stringify(zappyFaceLayers)};
  var zappySheet;
  function officialZappy() {
    if (zappySheet !== undefined) return zappySheet;
    var url = ASSETS.zappy, n = 0;
    if (!url || url.length !== ${sheet.length}) return zappySheet = false;
    for (var i = 0; i < url.length; i++) n = (n * 31 + url.charCodeAt(i)) | 0;
    return zappySheet = n === ${sheetSignature(sheet)};
  }
  // Centro dos olhos, altura, meia distância, escala, altura da boca, largura relativa.
  var FEATURES = {
    gato:[6,2,10,1,16,1], cachorro:[6,-2,9,.93,22,.75], sapo:[2,-11,14,.85,12,1.4],
    peixe:[-14,-3,0,.78,4,.68], passaro:[10,-4,0,1.12,6,1],
    estrela:[3,-2,6,.6,7,.65], lampada:[4,-9,6.5,.72,2,.72], robo:[5,-1,10,1,14,1],
    foguete:[0,-8,5,.52,5,.62], zappy:[0,0,47,5,46,3.6]
  };
  function faceParts(id, frame, face) {
    var f = FEATURES[id], happy = face === 'feliz', sad = face === 'triste', mad = face === 'bravo';
    var catBlink = id === 'gato' && frame === 2, robot = id === 'robo';
    var zappy = id === 'zappy', ink = zappy ? '#fff2db' : '#101d38';
    var pupil = robot && frame === 2 ? '#08678b' : '#101d38';
    function group(x,y,s,body) {
      return '<g transform="translate('+x+' '+y+') scale('+s+')" fill="#101d38" stroke-linecap="round" stroke-linejoin="round">'+body+'</g>';
    }
    function line(d,w) {
      return '<path d="'+d+'" stroke="'+ink+'" stroke-width="'+w+'" fill="none"/>';
    }
    function eye(dir) {
      var brow = sad ? 'M-5 -7Q-1 -6 4 -10' : mad ? 'M-5 -8L5 -4' : 'M-4 -8Q0 -11 4 -8';
      var inside = robot ? '<rect x="-4" y="-4" width="8" height="8" rx="1" fill="'+pupil+'"/>' :
        '<circle r="'+(sad || mad ? 4 : 5.7)+'" fill="white"/><circle cx="0.7" r="'+(sad || mad ? 3.8 : 3.2)+'"/>';
      if (zappy) inside = '<ellipse rx="5.7" ry="7" fill="#fff2db"/><ellipse cx="'+(dir*1.4)+'" rx="3.3" ry="4.6"/>';
      var lid = happy ? line('M-4.5 1Q0 -6 4.5 1',3.5) :
        (zappy ? group(0,-2,1,line(brow,1.8)) : line(brow,2.9)) + (catBlink ? line('M-4 1H4',3) : inside + '<circle cx="-0.6" cy="-1.4" r="1.2" fill="white"/>');
      if (sad && dir === 1) lid += '<path d="M-4 3Q-9 10 -4 10Q0 10 -4 3" fill="#238dd9" stroke="#e5faff" stroke-width="1"/>';
      return group(f[0]-dir*f[2], f[1], (dir*f[3])+' '+f[3], lid);
    }
    var eyes = eye(1) + (f[2] ? eye(-1) : '');
    if (zappy) eyes += '<ellipse cy="21" rx="11" ry="5" fill="#fba418"/>';
    var smile = '<path d="M-8 -2Q0 1 8 -2C7 10 -7 10 -8 -2Z"/><path d="M-5 4Q0 1 5 4Q0 10 -5 4" fill="#ff7587"/>';
    var mouth = happy ? smile : sad ? line('M-7 3Q0 -5 7 3',3.5) : mad ?
      line('M-7 2L-3 -1H3L7 2',3.6) : '<ellipse rx="4.5" ry="5.8"/>';
    if (id === 'passaro') {
      mouth = '<path d="M23 0L38 '+(sad ? 11 : 5)+'L23 '+(!sad && !mad ? 16 : 11)+'Z" fill="#ffae16"/>' +
        line(happy ? 'M24 5Q28 12 36 6' : sad ? 'M24 6L33 9' : mad ? 'M24 6H35' : 'M24 5L33 6L24 10',2);
    } else {
      var x = id === 'peixe' ? -21 : id === 'cachorro' ? 8 : f[0];
      if (zappy && !sad && !mad) mouth = '<g fill="#7d2b35" stroke="#fff2db" stroke-width="1.5">'+mouth+'</g>';
      if (id === 'cachorro' && frame === 2 && happy) mouth += '<path d="M-4 3V6A4 4 0 0 0 4 6V3" fill="#ff798b"/>';
      mouth = group(x, f[4], f[5], mouth);
    }
    if (id === 'foguete') eyes = '<ellipse cy="-8" rx="11" ry="8" fill="#68cdf6" stroke="#7585a1" stroke-width="1.5"/>' + eyes;
    return [eyes,mouth];
  }
  function expressionUrl(url, name, frame, face) {
    frame = frame === 2 ? 2 : 1;
    var prefix = url.slice(0, url.indexOf(',') + 1), svg = decodeURIComponent(url.slice(prefix.length));
    var parts = faceParts(name === 'zappy' ? name : name.slice(7), frame, face);
    if (name === 'zappy') {
      var spans = Z_LAYERS[frame-1], first = spans[0], last = spans[1];
      svg = svg.slice(0,first[0]) + groupZappy(parts,frame) + svg.slice(first[1],last[0]) + svg.slice(last[1]);
    } else {
      var at = svg.indexOf("<g id='cara'>");
      if (at < 0) return url;
      svg = svg.slice(0,at) + parts.join('') + svg.slice(svg.indexOf('</g>',at) + 4);
    }
    return prefix + encodeURIComponent(svg);
  }
  function groupZappy(parts,frame) {
    return '<g transform="translate('+(frame===1 ? '246 233' : '249 215')+') rotate(-3)">'+parts.join('')+'</g>';
  }
`

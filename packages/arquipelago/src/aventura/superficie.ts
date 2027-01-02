import * as T from 'three'
import caustica from './agua_caustica.webp'
import espuma from './agua_espuma.webp'
import normal from './agua_ondas_normal.webp'
import {
  amostraDaAgua,
  centroDoRio,
  distanciaDaPassarela,
  LAGO,
  MAR,
  perfilDaAgua,
  rio,
} from './aguas'
import { limitarFaixas } from './apresentacao/faixas'
import type * as C from './contratos'
import { AMPLITUDE_MAXIMA_DO_MAR, setoresDoMar } from './malha-do-mar'

const vertice = `
uniform float tempo, forca;
attribute float fundo;
varying vec3 mundo;
varying float profundidade;
void main(){
 vec3 p=position;
 float h=forca*(.068*sin(.46*p.x+.31*p.z+1.37*tempo)+.045*sin(.62*p.z-.23*p.x-1.13*tempo));
 p.y+=h;
 profundidade=fundo+h;
 mundo=p;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragmento = `
uniform float tempo, forca, noite, impulso;
uniform sampler2D relevo, borda, fundoLuz;
uniform vec4 rastro;
uniform vec3 anel;
varying vec3 mundo;
varying float profundidade;
void main(){
 vec2 p=mundo.xz;
 float d=max(0.,profundidade);
 vec3 olho=normalize(cameraPosition-mundo);
 float distancia=length(cameraPosition-mundo);
 vec2 a=texture2D(relevo,p*.078+tempo*vec2(.023,.017)).rg-.5;
 vec2 b=texture2D(relevo,p.yx*.145+tempo*vec2(-.019,.031)).gr-.5;
 vec2 ondula=(a+b)*max(.76,forca);
 vec3 n=normalize(vec3(ondula.x*2.7+.042*cos(.46*p.x+.31*p.y+tempo*1.37),1.,ondula.y*2.7));
 float reflexo=pow(1.-max(0.,dot(n,olho)),3.);
 vec3 ceu=vec3(.42,.82,.97);
 vec3 rasa=vec3(.095,.84,.76);
 vec3 funda=vec3(.012,.26,.62);
 vec3 agua=mix(rasa,funda,smoothstep(0.,8.2,d));
 vec2 giro=p*.126+ondula*.45;
 float sol=texture2D(fundoLuz,giro+vec2(.02,.015)*tempo).r;
 sol+=texture2D(fundoLuz,giro.yx-vec2(.019,.012)*tempo).g;
 agua+=vec3(.37,.55,.38)*smoothstep(.035,.42,sol)*(1.-smoothstep(1.,5.4,d));
 // No centro do lago a luz de fundo já se extinguiu. Mantém a leitura da superfície.
 float crista=.5+.5*sin(1.4*p.x+.74*p.y+tempo*1.64+5.*ondula.y);
 agua+=vec3(.14,.23,.24)*smoothstep(.16,.64,sol)*(.42+.58*crista);
 agua=mix(agua,ceu,.07+.57*reflexo);
 float brilho=max(0.,dot(n,normalize(olho+normalize(vec3(.48,.76,.41)))));
 agua+=vec3(.95,.94,.63)*pow(brilho,110.);
 // Fora destes limites, os smoothsteps de espuma já retornam zero.
 // As folgas incluem a faixa do ruído e o deslocamento das ondas.
 vec2 q=p-rastro.xy;
 vec2 delta=forca<.8?(p-vec2(-93.5,-779.4))*vec2(.31,1.):p-vec2(-48.25,119.);
 bool costa=d<1.;
 bool rastroPerto=impulso>0. && dot(q,q)<64.;
 bool quedaPerto=dot(delta,delta)<10.89;
 float espuma=0.;
 if(costa || rastroPerto || quedaPerto){
  float ruido=texture2D(borda,giro*.84+vec2(.02,-.017)*tempo).r;
  if(costa){
   float linha=d+ruido*.43+.065*sin(tempo*1.8+p.x);
   espuma=1.-smoothstep(.28,.46,linha);
   espuma+=.76*(1.-smoothstep(.022,.13,abs(linha-.68-.115*sin(tempo*1.7+p.y*.27))))*smoothstep(.25,.48,ruido);
  }
  if(rastroPerto){
   float tras=dot(-q,rastro.zw);
   float lateral=abs(dot(q,vec2(rastro.w,-rastro.z)));
   float esteira=1.-smoothstep(.035,.32,abs(lateral-(.46+.24*tras)+.25*(ruido-.5)));
   espuma+=esteira*impulso*smoothstep(-.4,1.4,tras)*(1.-smoothstep(1.8,7.,tras))*(.4+ruido);
   float popa=length(vec2(lateral,tras-1.55));
   espuma+=.47*impulso*(1.-smoothstep(.017,.164,abs(popa-.75-mod(tempo*1.52,1.65))))*smoothstep(1.,2.2,tras);
  }
  if(quedaPerto){
   float queda=length(delta)+.72*ruido;
   espuma+=1.-smoothstep(.65,2.25,queda);
   espuma+=.36*(1.-smoothstep(0.,.26,abs(queda-1.-mod(tempo*1.36,2.))));
  }
 }
 if(anel.z<1.){
  float raio=length(p-anel.xy);
  espuma+=(1.-smoothstep(.016,.094,abs(raio-.32-anel.z*1.85)))*(1.-smoothstep(.2,1.,anel.z));
 }
 agua=mix(agua,vec3(.87,.985,1.),min(1.,espuma));
 agua=mix(agua,vec3(.48,.81,.94),smoothstep(34.,170.,distancia)*(1.-float(isOrthographic)));
 agua*=mix(vec3(1.),vec3(.22,.38,.57),noite);
 gl_FragColor=vec4(agua,.67+.29*smoothstep(.1,1.9,d)+.04*min(1.,espuma));
 #include <colorspace_fragment>
}`

// Recorta a malha do mar em torno das ilhas. Os vértices da borda se
// prolongam até o horizonte sem aumentar a tesselação em mar aberto.
type Superficie = { lago: boolean; g: T.BufferGeometry }
// Somente dados de CPU até todas as profundidades estarem prontas.
// O material e seus mapas passam a pertencer à cena ao instalar o conjunto.
export function* prepararFundos(land: C.Terreno) {
  const geometrias: Superficie[] = []
  let pronto = false
  let temporaria: T.PlaneGeometry | undefined
  try {
    for (const lago of [false, true]) {
      const g = lago
        ? new T.PlaneGeometry(63, 48, 80, 64)
        : new T.PlaneGeometry(640, 1340, 256, 536)
      g.rotateX(-Math.PI / 2)
      g.translate(lago ? -92 : 0, lago ? LAGO : MAR, lago ? -762 : -350)
      const p = g.getAttribute('position')
      temporaria = g
      yield 'plano-agua'
      const fundos = new Float32Array(p.count)
      for (let j = 0; j < p.count; j++) {
        if (j && j % 4096 === 0) yield 'profundidade'
        let x = p.getX(j),
          z = p.getZ(j)
        if (!lago) {
          if (Math.abs(x) > 319) x *= 3
          if (z > 319 || z < -1019) z += Math.sign(z) * 640
          p.setX(j, x)
          p.setZ(j, z)
        }
        fundos[j] = Math.max(-3, Math.min(9, p.getY(j) - land(x, z)))
      }
      yield 'profundidade'
      if (!lago) {
        for (const setor of setoresDoMar(g, fundos)) {
          if (setor) geometrias.push({ lago, g: setor })
          yield 'setor-mar'
        }
        g.dispose()
        temporaria = undefined
        continue
      }
      // Descarta os triângulos totalmente enterrados no interior da ilha.
      if (!g.index) throw Error('Malha de água sem índices')
      const indices = g.index.array
      let n = 0
      for (let j = 0; j < indices.length; j += 3) {
        const a = indices[j]!,
          b = indices[j + 1]!,
          c = indices[j + 2]!
        if (Math.max(fundos[a]!, fundos[b]!, fundos[c]!) < -1) continue
        indices[n++] = a
        indices[n++] = b
        indices[n++] = c
      }
      g.setDrawRange(0, n)
      g.setAttribute('fundo', new T.BufferAttribute(fundos, 1))

      geometrias.push({ lago, g })
      temporaria = undefined
      yield 'indices-agua'
    }
    pronto = true
    return geometrias
  } finally {
    temporaria?.dispose()
    if (!pronto) for (const { g } of geometrias) g.dispose()
  }
}
export function montarAgua({
  geometrias,
  scene,
  land,
  mesh,
  shape,
  solid,
  cube,
  atualizar,
}: {
  geometrias: Superficie[]
  scene: T.Scene
  land: C.Terreno
  mesh: C.Mesh
  shape: C.Shape
  solid: C.Solido
  cube: C.Cubo
  atualizar: () => void
}) {
  const mapas = [normal, espuma, caustica].map((path) => {
    const m = new T.TextureLoader().load(new URL(path, import.meta.url).href, atualizar)
    m.wrapS = m.wrapT = T.RepeatWrapping
    return m
  })
  const uni = {
    tempo: { value: 0 },
    noite: { value: 0 },
    impulso: { value: 0 },
    rastro: { value: new T.Vector4() },
    anel: { value: new T.Vector3(0, 0, 2) },
    relevo: { value: mapas[0] },
    borda: { value: mapas[1] },
    fundoLuz: { value: mapas[2] },
  }
  const materialDaAgua = (forca: number) =>
    new T.ShaderMaterial({
      uniforms: { ...uni, forca: { value: forca } },
      vertexShader: vertice,
      fragmentShader: fragmento,
      transparent: true,
      depthWrite: false,
    })
  const mar = materialDaAgua(1)
  const aguaDoLago = materialDaAgua(0.48)
  let superficieDoLago: T.Mesh | undefined
  for (const { lago, g } of geometrias) {
    const o = mesh(g, lago ? aguaDoLago : mar, 0, 0, 0)
    o.renderOrder = 1
    o.castShadow = false
    limitarFaixas(o, AMPLITUDE_MAXIMA_DO_MAR)
    if (lago) superficieDoLago = o
  }
  const queda = new T.ShaderMaterial({
    uniforms: uni,
    transparent: true,
    side: T.DoubleSide,
    vertexShader: `
 varying vec2 v;
 void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 varying vec2 v;
 uniform float tempo,noite;
 uniform sampler2D borda;
 void main(){
 float f=texture2D(borda,vec2(v.x*2.,v.y*.32+tempo*.49)).r;
 float espuma=smoothstep(.5,.8,f)+.8*(1.-smoothstep(0.,.2,v.y));
 gl_FragColor=vec4(mix(vec3(.15,.77,.92),vec3(.88,.99,1.),min(1.,espuma))*(1.-noite*.55),.91);
 #include <colorspace_fragment>
 }`,
  })
  function cascata(x: number, y: number, z: number, w: number, h: number) {
    const geo = new T.PlaneGeometry(w, h, 32, 16)
    const p = geo.getAttribute('position')
    for (let j = 0; j < p.count; j++) {
      const t = p.getY(j) / h + 0.5
      p.setZ(j, 1.65 * Math.sqrt(Math.max(0, 1 - t)) + 0.08 * Math.sin(p.getX(j) * 11))
    }
    const cortina = mesh(geo, queda, x, y + h * 0.5, z)
    cortina.castShadow = false
    // A cortina arqueada avança 1,65 m à frente das pedras.
    solid(x, z + 0.45, w + 1, 2.15, 0, false, y - 1, h + 1)
    for (let j = -1; j <= 1; j++) {
      const r = x + j * w * 0.54
      const tam = j ? h * 1.14 : h
      shape('stone', r, y - 0.64, z - 2.25, tam, j * 0.25)
      solid(r, z - 2.25, w * 0.45, 3.7, 0, false, y - 1, tam)
    }
  }
  cascata(-93.5, LAGO - 0.24, -781.1, 10.5, 9.3)
  cascata(centroDoRio(119), MAR - 0.29, 117.3, 6, 6.85)
  const ponte = new T.Group()
  scene.add(ponte)
  ponte.position.set(rio.x, rio.altura - 0.16, rio.z)
  ponte.rotation.y = rio.angulo
  const matTabua = new T.BoxGeometry(1.08, 0.32, 4.6)
  const tabuas = new T.InstancedMesh(matTabua, new T.MeshLambertMaterial({ color: 0xbd7440 }), 39)
  const m = new T.Matrix4()
  for (let j = 0; j < 39; j++) tabuas.setMatrixAt(j, m.makeTranslation((j - 19) * 1.1, 0, 0))
  tabuas.receiveShadow = true
  ponte.add(tabuas)
  const piso = solid(rio.x, rio.z, 42.9, 4.6, rio.angulo, false, rio.altura - 0.24, 0.32)
  for (const lado of [-1, 1]) {
    cube(ponte, 0, 1.14, lado * 2.15, 42, 0.16, 0.17, 0xffc466)
    const dz = lado * 2.15
    solid(
      rio.x + Math.sin(rio.angulo) * dz,
      rio.z + Math.cos(rio.angulo) * dz,
      41,
      0.23,
      rio.angulo,
      false,
      4.24,
      1.16,
    )
    for (let j = -5; j <= 5; j++) {
      cube(ponte, j * 4, 0.56, dz, 0.23, 1.6, 0.23, 0x914823)
      if (Math.abs(j) === 5) shape('lampiao', j * 4, 1.37, dz, 0.68, 0, ponte)
      if (Math.abs(j) === 3) {
        cube(ponte, j * 4, -2.82, dz, 0.63, 5.8, 0.63, 0x774329)
        const apoio = ponte.localToWorld(new T.Vector3(j * 4, 0, dz))
        solid(apoio.x, apoio.z, 0.63, 0.63, rio.angulo, false, -1.62, 5.58)
      }
    }
  }
  const gota = new T.SphereGeometry(0.036, 6, 4)
  const respingos = new T.InstancedMesh(gota, new T.MeshBasicMaterial({ color: 0xe1fbff }), 28)
  respingos.frustumCulled = false
  scene.add(respingos)
  let anterior = false,
    passou = -10,
    ultimo = -10
  let ondular: ((x: number, z: number, idade: number) => void) | undefined
  function animar({
    u,
    t,
    reduzir,
    noite,
    molhado,
    barco,
    velocidade,
    aerea,
    gotas = 28,
  }: {
    u: Omit<C.Jogador, 'vy'>
    t: number
    reduzir: boolean
    noite: boolean
    molhado: boolean
    barco: boolean
    velocidade: number
    aerea: number | undefined
    gotas?: number
  }) {
    const agora = reduzir ? 0 : t
    if (superficieDoLago)
      superficieDoLago.visible = aerea === 1 || Math.hypot(u.x + 92, u.z + 762) < 148

    uni.tempo.value = agora
    uni.noite.value = +noite
    const desliza = molhado || barco
    const passo = barco ? 1 : 0.52
    uni.impulso.value = desliza && !reduzir ? Math.min(passo, velocidade * 0.28) : 0
    uni.rastro.value.set(u.x, u.z, Math.sin(u.angle), Math.cos(u.angle))
    // Uma mudança de destino não produz respingos no meio da terra ou no barco.
    if (!molhado) {
      ultimo = passou = -10
    }
    if (molhado && (!anterior || (!reduzir && velocidade > 0.3 && t - ultimo > 0.89))) {
      if (molhado !== anterior) passou = t
      ultimo = t
      uni.anel.value.set(u.x, u.z, 0)
    }
    anterior = molhado
    uni.anel.value.z = reduzir ? 2 : t - ultimo
    ondular?.(uni.anel.value.x, uni.anel.value.y, uni.anel.value.z)
    const idade = t - passou
    respingos.visible = !reduzir && (idade < 0.61 || (desliza && velocidade > 0.55))
    if (respingos.visible) {
      const agua = amostraDaAgua(perfilDaAgua(u.x, u.z), u.x, u.z, t, u.y)
      const h = agua.altura
      const entrou = idade < 0.61
      const dx = Math.sin(u.angle),
        dz = Math.cos(u.angle)
      respingos.count = gotas
      for (let j = 0; j < gotas; j++) {
        const fase = (j * 0.618) % 1
        const k = entrou
          ? Math.max(0, (idade / 0.61 - fase * 0.31) / (1 - fase * 0.31))
          : (t * 2.3 + fase) % 1
        // Entrada em arco e, em movimento, dois rastros baixos ao lado do casco ou dos braços.
        const r = 0.43 + k * (0.32 + 0.52 * fase)
        const lado = (j % 2 ? 1 : -1) * ((barco ? 0.61 : 0.4) + k * 0.24)
        const cauda = (barco ? 0.62 : 0.27) + k * (barco ? 1.74 : 0.68)
        const x = entrou ? r * Math.cos(j * 2.4) : lado * dz - cauda * dx
        const z = entrou ? r * Math.sin(j * 2.4) : -lado * dx - cauda * dz
        const alcance = entrou ? 0.19 + fase * 0.35 : 0.09 + fase * 0.12
        m.makeTranslation(
          u.x + x + k * 0.26 * agua.corrente.x,
          h + 4 * k * (1 - k) * alcance,
          u.z + z + k * 0.26 * agua.corrente.z,
        )
        respingos.setMatrixAt(j, m)
      }
      respingos.instanceMatrix.needsUpdate = true
    }
  }
  // Baixa a câmera antes da travessia, mantendo a ponte e os pilares na cena.
  function enquadrar(cam: T.PerspectiveCamera, u: Omit<C.Jogador, 'vy'>) {
    if (Math.abs(u.x - rio.x) > 28 || Math.abs(u.z - rio.z) > 32) return
    const c = cam.position
    const peso = 1 - T.MathUtils.smoothstep(distanciaDaPassarela(u.x, u.z), 11, 19)
    if (peso <= 0) return
    const altura = Math.min(c.y, 2.72)
    const x = c.x - u.x,
      z = c.z - u.z
    let r = 1
    while (r > 0.34 && land(u.x + x * r, u.z + z * r) > altura - 0.72) r -= 0.08
    c.x = u.x + x * (1 - peso * (1 - r))
    c.z = u.z + z * (1 - peso * (1 - r))
    c.y += (altura - c.y) * peso
  }
  return {
    piso,
    conectarParque: (
      parque: Pick<ReturnType<typeof import('./brinquedos').construirParque>, 'mapas' | 'ondular'>,
    ) => {
      parque.mapas(mapas[0]!, mapas[2]!)
      ondular = parque.ondular
    },
    enquadrar,
    animar,
    soltar() {
      for (const m of mapas) m.dispose()
    },
  }
}

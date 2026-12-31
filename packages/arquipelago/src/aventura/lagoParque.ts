import * as T from 'three'
import { alturaLocalDoParque, LAGUINHO } from './aguas'
import { apoioLocal } from './parque/referencial'

// Coordenadas do espelho d'água relativas ao centro da bacia.
// A CPU lê o mesmo campo de alturas que desloca os vértices.
export function alturaLago(x: number, z: number, t: number) {
  return alturaLocalDoParque(x, z, t)
}
export function lagoDoBarco(parque: T.Object3D, barco: T.Group) {
  const uni = {
    tempo: { value: 0 },
    nadador: { value: new T.Vector4(0, 0, 0, 0) },
    sulco: { value: new T.Vector4() },
    intensidade: { value: 0 },
    normalAgua: new T.Uniform(null as T.Texture | null),
    luzAgua: new T.Uniform(null as T.Texture | null),
  }
  const geo = new T.RingGeometry(0.0001, LAGUINHO.raio, 80, 30).rotateX(-Math.PI / 2)
  const mat = new T.ShaderMaterial({
    uniforms: uni,
    vertexShader: `
 uniform float tempo;
 varying vec2 p;
 varying vec3 mundo;
 void main(){
 p=position.xz;
 float h=.058*sin(1.3*p.x+.78*p.y+1.81*tempo)+.039*sin(2.16*p.y-.54*p.x-1.28*tempo);
 vec4 m=modelMatrix*vec4(position+vec3(0.,h,0.),1.);
 mundo=m.xyz;
 gl_Position=projectionMatrix*viewMatrix*m;
 }`,
    fragmentShader: `
 varying vec2 p;
 varying vec3 mundo;
 uniform float tempo,intensidade;
 uniform sampler2D normalAgua,luzAgua;
 uniform vec4 sulco,nadador;
 void main(){
 vec2 uv=p*.165;
 vec2 onda=texture2D(normalAgua,uv+vec2(.041,.023)*tempo).rg+texture2D(normalAgua,uv.yx*1.4-vec2(.019,.044)*tempo).gr-1.;
 vec3 N=normalize(vec3(onda.x*2.2+.075*cos(1.3*p.x+.78*p.y+1.81*tempo),1.,onda.y*2.2+.084*cos(2.16*p.y-.54*p.x-1.28*tempo)));
 vec3 v=normalize(cameraPosition-mundo);
 float r=length(p);
 float luz=texture2D(luzAgua,uv+.27*onda+vec2(.025,.016)*tempo).r;
 float ref=pow(max(0.,dot(N,normalize(v+vec3(.44,.8,.4)))),64.);
 vec3 cor=mix(vec3(.015,.32,.72),vec3(.035,.83,.79),smoothstep(1.2,7.,r));
 cor+=vec3(.28,.4,.32)*smoothstep(.02,.47,luz)+vec3(.86,.84,.65)*ref;
 cor=mix(cor,vec3(.65,.94,1.),.46*pow(1.-max(0.,dot(v,N)),2.));
 // Esteira curva, orientada pelo arco já percorrido, sem espuma à frente do casco.
 vec2 q=p-sulco.xy;
 float recuo=4.45*atan(-dot(q,sulco.zw),dot(p,sulco.xy)/4.45);
 float d=abs(r-4.45);
 float esteira=1.-smoothstep(.04,.28,abs(d-(.88+.14*recuo)+onda.x*.53));
 float espuma=intensidade*esteira*smoothstep(-.85,.96,recuo)*(1.-smoothstep(1.3,6.2,recuo));
 float distancia=length(p-nadador.xy);
 float anel=1.-smoothstep(.03,.13,abs(distancia-.32-1.24*nadador.z));
 espuma+=anel*nadador.w*(1.-smoothstep(.2,1.,nadador.z));
 espuma+=smoothstep(6.55,6.92,r+.1*sin(4.*p.x+tempo)+onda.y*.26);
 gl_FragColor=vec4(mix(cor,vec3(.9,1.,1.),clamp(espuma,0.,1.)),1.);
 #include <colorspace_fragment>
 }`,
  })
  const plano = new T.Mesh(geo, mat)
  plano.name = 'água-do-barquinho'
  plano.position.set(LAGUINHO.x, LAGUINHO.linha, LAGUINHO.z)
  parque.add(plano)
  const banco = new T.Object3D(),
    pos = new T.Vector3(),
    rot = new T.Quaternion()
  banco.name = 'encaixe-barquinho'
  banco.position.set(0, 1.23, 0.14)
  barco.add(banco)
  function navegar(
    f: number,
    t = 0,
    reduzir = false,
    velocidade = 1,
  ): [number, number, number, number, number, T.Quaternion] {
    const a = f * 2 * Math.PI,
      dx = Math.cos(a),
      dz = -Math.sin(a),
      x = -LAGUINHO.orbita * dz,
      z = LAGUINHO.orbita * dx
    const tempo = reduzir ? 0 : t
    const altura = (frente: number, lado: number) =>
      alturaLago(x + frente * dx + lado * dz, z + frente * dz - lado * dx, tempo)
    const proa = altura(1.36, 0),
      popa = altura(-1.36, 0),
      dir = altura(0, 0.83),
      esq = altura(0, -0.83)
    barco.position.set(LAGUINHO.x + x, (proa + popa + dir + esq) / 4 - 0.74, LAGUINHO.z + z)
    barco.rotation.set(
      reduzir ? 0 : Math.atan2(popa - proa, 2.72),
      a + Math.PI / 2,
      reduzir ? 0 : Math.atan2(dir - esq, 1.66),
      'YXZ',
    )
    uni.tempo.value = tempo
    uni.sulco.value.set(x, z, dx, dz)
    uni.intensidade.value = reduzir ? 0 : velocidade
    apoioLocal(parque, banco, pos, rot)
    return [pos.x, pos.y, pos.z, a + Math.PI / 2, 0, rot]
  }
  return {
    navegar,
    ondular(x: number, z: number, idade: number) {
      uni.nadador.value.set(
        x - LAGUINHO.x,
        z - LAGUINHO.z,
        idade,
        idade >= 0 && idade < 1 ? 0.88 : 0,
      )
    },
    mapas(normal: T.Texture, caustica: T.Texture) {
      uni.normalAgua.value = normal
      uni.luzAgua.value = caustica
    },
  }
}

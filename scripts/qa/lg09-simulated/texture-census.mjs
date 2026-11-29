// Read-only inventory of textures referenced by the actual renderer and compiled uniforms.
// Logical allocation upper bound only: excludes driver overhead and does not certify physical VRAM.
export function logicalTextureBytes(record){
 const {width,height,depth=1,bytesPerComponent,mipmaps}=record
 for(const value of [width,height,depth,bytesPerComponent])if(!Number.isSafeInteger(value)||value<=0)throw Error('Invalid texture dimensions or component size')
 let texels=0,w=width,h=height,d=depth
 do{texels+=w*h*d;if(!mipmaps)break;w=Math.max(1,Math.floor(w/2));h=Math.max(1,Math.floor(h/2));d=Math.max(1,Math.floor(d/2))}while(w>1||h>1||d>1)
 if(mipmaps&&(width>1||height>1||depth>1))texels++ // final1x1x1 level
 const bytes=texels*4*bytesPerComponent
 if(!Number.isSafeInteger(bytes))throw Error('Unsafe texture size')
 return bytes
}
export function textureCensus(byteBound){
 const q=window.__qaJogoE,renderer=q.cena.renderer,scene=q.cena.scene
 const candidates=new Set(),seen=new Set(),materials=new Set(),issues=[]
 const add=value=>{
  if(!value||typeof value!=='object'||seen.has(value))return;seen.add(value)
  if(value.isTexture){candidates.add(value);return}
  if(Array.isArray(value)){for(const v of value)add(v);return}
  if('value'in value)add(value.value)
 }
 add(scene.background);add(scene.environment)
 scene.traverse(object=>{
  const list=Array.isArray(object.material)?object.material:object.material?[object.material]:[]
  for(const material of list){
   materials.add(material)
   for(const value of Object.values(material))add(value)
   for(const value of Object.values(renderer.properties.get(material).uniforms??{}))add(value)
  }
  for(const key of ['map','mapPass']){const target=object.shadow?.[key];if(target){add(target.texture);add(target.depthTexture);add(target.textures)}}
 })
 const handles=new Map()
 for(const t of candidates){
  const props=renderer.properties.get(t)
  if(!props.__webglTexture)continue
  if(handles.has(props.__webglTexture))continue
  const images=Array.isArray(t.image)?t.image:[t.image],levels=[]
  let bytes=0
  for(const image of images){
   if(t.isCompressedTexture||t.isCompressedArrayTexture||t.isDataArrayTexture||t.isData3DTexture){issues.push('Compressed texture unsupported:'+t.uuid);continue}
   const width=Number(image?.width),height=Number(image?.height),depth=Number(image?.depth??1)
   const bytesPerComponent=({1009:1,1010:1,1011:2,1012:2,1013:4,1014:4,1015:4,1016:2,1017:2,1018:2,1019:2,1020:4})[t.type]
   try{const level={width,height,depth,bytesPerComponent,mipmaps:!!t.generateMipmaps||t.mipmaps?.length>1};bytes+=byteBound(level);levels.push(level)}
   catch(error){issues.push(String(error)+':'+t.uuid)}
  }
  handles.set(props.__webglTexture,{uuid:t.uuid,type:t.type,format:t.format,internalFormat:t.internalFormat??null,levels,bytes,customUniformMaterials:[...materials].filter(m=>Object.entries(renderer.properties.get(m).uniforms??{}).some(([name,v])=>/^mcnSolo/.test(name)&&v.value===t)).length})
 }
 const textures=[...handles.values()],rendererTextures=renderer.info.memory.textures
 if(textures.length!==rendererTextures)issues.push('Inventory '+textures.length+' differs from renderer '+rendererTextures)
 if(!textures.length||textures.some(t=>!(t.bytes>0)))issues.push('Missing positive texture allocation')
 return{rendererTextures,inventoryTextures:textures.length,estimatedLogicalUpperBoundBytes:textures.reduce((n,t)=>n+t.bytes,0),textures,issues,complete:issues.length===0,
  scope:'Read-only logical texture allocation upper bound from renderer handles, scene materials, compiled uniforms, scene background/environment and shadow targets. Four channels per component; includes mipmaps. Excludes driver overhead and is not physical VRAM.'}
}

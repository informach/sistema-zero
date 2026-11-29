import{test}from'node:test'
import assert from'node:assert/strict'
import{logicalTextureBytes}from'./texture-census.mjs'
test('known1024 RGBA8 base texture is4MiB',()=>assert.equal(logicalTextureBytes({width:1024,height:1024,bytesPerComponent:1,mipmaps:false}),4194304))
test('exact full mip chain reaches1x1 without fractional levels',()=>assert.equal(logicalTextureBytes({width:4,height:4,bytesPerComponent:1,mipmaps:true}),84))
test('1x1 mipmapped texture is counted once',()=>assert.equal(logicalTextureBytes({width:1,height:1,bytesPerComponent:1,mipmaps:true}),4))
test('float channels and non-power-of-two levels stay conservative',()=>assert.equal(logicalTextureBytes({width:3,height:2,bytesPerComponent:4,mipmaps:true}),112))
test('invalid or unsafe allocations cannot pass',()=>{for(const width of [0,-1,NaN,Infinity,1.1,Number.MAX_SAFE_INTEGER])assert.throws(()=>logicalTextureBytes({width,height:1024,bytesPerComponent:1,mipmaps:true}))})

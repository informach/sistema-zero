import { describe, expect, test } from 'bun:test'
import vm from 'node:vm'
import { gameTwoDMultiplayerRuntime } from '../multiplayerRuntime'
import { gameTwoDRuntime } from '../runtime'

/** Executes the actual engine. No simulated engine or server is provided. */
function runtime(optIn = true) {
  const context = vm.createContext({})
  vm.runInContext(
    `
    window=globalThis;
    addEventListener=function(){};
    const frames=new Map();let nextFrame=0;
    requestAnimationFrame=function(fn){const id=++nextFrame;frames.set(id,fn);return id};
    cancelAnimationFrame=function(id){frames.delete(id)};
    function advanceFrame(time){const jobs=[...frames.values()];frames.clear();for(const job of jobs)job(time)};
    const canvas={width:320,height:480,style:{},setAttribute(){},hasAttribute(){return false},getContext(){return drawing}};
    const drawing={canvas,setTransform(){},clearRect(){}};
    document={addEventListener(){},hidden:false,querySelector(){return canvas},getElementById(){return {}}};
    const warnings=[],errors=[];
    console={warn:(message)=>warnings.push(message),error:(message)=>errors.push(message),log(){}};
    let nativeHost=null, registrations=0;
    window.__SZSTUDIO_RUNTIME_INSPECTORS=Object.create(null);
    ${
      optIn
        ? `Object.defineProperty(window,'__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP',{
      value:Object.freeze({registerGame2d(value){nativeHost=value;registrations++}}),
      configurable:true
    });`
        : ''
    }
  `,
    context,
  )
  vm.runInContext(optIn ? gameTwoDMultiplayerRuntime : gameTwoDRuntime, context)
  // Negative cases must fail if the feature is absent, rather than counting a null method as refusal.
  if (optIn) expect(vm.runInContext('typeof nativeHost?.bind', context)).toBe('function')
  return { run: (code: string) => vm.runInContext(code, context), context }
}

describe('private native presentation of game-2d', () => {
  test('stage metrics never create a detached canvas during head preparation', () => {
    const { run } = runtime()
    expect(run('typeof nativeHost.stageSize')).toBe('function')
    expect(run('nativeHost.stageSize()')).toBeNull()
    expect(run(`SZGame2D.setupStage(480,360);JSON.stringify(nativeHost.stageSize())`)).toBe(
      '{"width":480,"height":360}',
    )
    expect(
      run(
        'Object.isFrozen(nativeHost.stageSize()) && Object.getPrototypeOf(nativeHost.stageSize())===null',
      ),
    ).toBe(true)
    expect(run('nativeHost.dispose();nativeHost.stageSize()')).toBeNull()
  })

  test('the first presentation frame waits for the body and then adopts its existing canvas', () => {
    const { run } = runtime()
    expect(run('typeof nativeHost.present')).toBe('function')
    expect(
      run(`(() => {
      let queries=0;document.querySelector=()=>{queries++;return canvas};
      nativeHost.present(()=>{},()=>{},()=>{});advanceFrame(0);
      const before=[queries,nativeHost.stageSize()];
      document.body={style:{},appendChild(){}};document.readyState='loading';advanceFrame(20);
      const parsing=[queries,nativeHost.stageSize()];
      document.readyState='interactive';advanceFrame(40);advanceFrame(60);
      return JSON.stringify([before,parsing,queries,nativeHost.stageSize()]);
    })()`),
    ).toBe('[[0,null],[0,null],1,{"width":320,"height":480}]')
  })

  test('confirmed native poses can resolve the parsed stage without waiting for a visible animation frame', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      let queries=0;document.querySelector=()=>{queries++;return canvas};
      document.body={style:{},appendChild(){}};document.readyState='loading';
      const parsing=[queries,nativeHost.stageSize()];
      document.readyState='interactive';
      const ready=nativeHost.stageSize();
      return JSON.stringify([parsing,queries,ready]);
    })()`),
    ).toBe('[[0,null],1,{"width":320,"height":480}]')
  })

  test('a private presentation phase surrounds authored drawing once per physical frame', () => {
    const { run } = runtime()
    expect(run('typeof nativeHost.present')).toBe('function')
    expect(
      run(`(() => {
      SZGame2D.setupStage(480,360);const order=[];
      nativeHost.present(()=>order.push('prepare'),()=>order.push('paint'),()=>order.push('error'));
      SZGame2D.gameLoop(()=>order.push('author'),'author');
      advanceFrame(0);order.length=0;advanceFrame(100);
      return JSON.stringify(order);
    })()`),
    ).toBe('["prepare","author","author","author","author","author","paint"]')
  })

  test('presentation alone does not advance the child simulation and survives its pause', () => {
    const { run } = runtime()
    expect(run('typeof nativeHost.present')).toBe('function')
    expect(
      run(`(() => {
      SZGame2D.setupStage(480,360);let painted=0;
      const read=__SZSTUDIO_RUNTIME_INSPECTORS['game-2d:observation']();
      nativeHost.present(()=>{},()=>painted++,()=>{});
      advanceFrame(0);advanceFrame(40);SZGame2D.pauseGame();advanceFrame(60);
      const result=[painted,read.lifecycle().frame,read.lifecycle().paused];
      nativeHost.dispose();advanceFrame(80);result.push(painted,frames.size);
      return JSON.stringify(result);
    })()`),
    ).toBe('[3,0,true,3,0]')
  })

  test('stale phase cleanup cannot erase its replacement and renderer errors belong to the owner', () => {
    const { run } = runtime()
    expect(run('typeof nativeHost.present')).toBe('function')
    expect(
      run(`(() => {
      SZGame2D.setupStage(480,360);let old=0,current=0,reported=0;
      const stop=nativeHost.present(()=>{},()=>old++,()=>{});
      nativeHost.present(()=>{},()=>{current++;throw Error('presentation')},()=>reported++);
      stop();advanceFrame(0);advanceFrame(30);
      const read=__SZSTUDIO_RUNTIME_INSPECTORS['game-2d:observation']();
      return JSON.stringify([old,current,reported,read.lifecycle().errors,frames.size]);
    })()`),
    ).toBe('[0,1,1,0,0]')
  })

  test('closing a native binding notifies its owner once, after releasing pose and camera', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      const sprite=SZGame2D.createSprite({x:1,y:2});let notices=0;let restored=false;
      let binding=nativeHost.bind(sprite,()=>{ notices++;sprite.x=91;restored=sprite.x===91;binding.release(); });
      nativeHost.follow(binding);binding.retire();binding.release();binding.retire();
      return JSON.stringify([notices,restored]);
    })()`),
    ).toBe('[1,true]')
  })

  test('execution reset refuses every old native sprite even without an authored start handler', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      const bound=SZGame2D.createSprite(), unbound=SZGame2D.createSprite();let notices=0;
      const binding=nativeHost.bind(bound,()=>{notices++});nativeHost.reset();
      let denied=0;for(const sprite of [bound,unbound])try{nativeHost.bind(sprite)}catch{denied++}
      const current=SZGame2D.createSprite();nativeHost.bind(current).release();
      return JSON.stringify([notices,denied]);
    })()`),
    ).toBe('[1,2]')
  })
  test('is delivered once to the bootstrap, without adding an authored API', () => {
    const { run } = runtime()
    expect(run(`registrations`)).toBe(1)
    expect(run(`typeof nativeHost.bind`)).toBe('function')
    expect(run(`Object.isFrozen(nativeHost) && Object.getPrototypeOf(nativeHost)===null`)).toBe(
      true,
    )
    expect(run(`'bindMultiplayer' in SZGame2D || 'nativePresentation' in SZGame2D`)).toBe(false)
  })

  test('ordinary sprites keep their movement without the trusted opt-in', () => {
    const { run } = runtime(false)
    expect(
      run(`const sprite=SZGame2D.createSprite({x:4,y:8,vx:2,vy:3});
      SZGame2D.applyVelocity(sprite); JSON.stringify([sprite.x,sprite.y,nativeHost])`),
    ).toBe('[6,11,null]')
  })

  test('rejects forged objects and proxies without evaluating a property', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      let touched=0;
      const real=SZGame2D.createSprite();
      const fake=Object.defineProperty({},'x',{get(){touched++;throw Error('read')}});
      const proxy=new Proxy(real,{get(){touched++;throw Error('read')},getOwnPropertyDescriptor(){touched++;throw Error('read')}});
      let refused=0;
      for(const value of [fake,proxy,null])try{nativeHost.bind(value)}catch{refused++}
      return JSON.stringify([refused,touched]);
    })()`),
    ).toBe('[3,0]')
  })

  test('refuses authored accessors and sealed fields before changing the sprite', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      let touched=0, refused=0;
      const a=SZGame2D.createSprite({x:7});
      Object.defineProperty(a,'y',{get(){touched++;return 8},configurable:true});
      const b=SZGame2D.createSprite({x:9});Object.freeze(b);
      for(const value of [a,b])try{nativeHost.bind(value)}catch{refused++}
      return JSON.stringify([refused,touched,Object.getOwnPropertyDescriptor(a,'x').value]);
    })()`),
    ).toBe('[2,0,7]')
  })

  test('the confirmed pose is the sprite pose and local physics cannot move it', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      const s=SZGame2D.createSprite({x:0,y:0,vx:9,vy:3});const b=nativeHost.bind(s);
      b.apply({x:12,y:24,w:30,h:40,angle:0.5});
      s.x=90;s.y=99;s.w=80;s.angle=5;s.vx=12;s.vy=30;
      SZGame2D.applyVelocity(s);SZGame2D.applyGravity(s);
      return JSON.stringify([s.x,s.y,s.w,s.h,s.angle,s.vx,s.vy,warnings.length]);
    })()`),
    ).toBe('[12,24,30,40,0.5,0,0,1]')
  })

  test('a malicious pose is refused atomically without invoking getters', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      const s=SZGame2D.createSprite({x:4,y:7});const b=nativeHost.bind(s);let reads=0,refused=0;
      for(const p of [{x:9,y:Infinity,w:10,h:10,angle:0},
        {x:9,y:8,w:-1,h:10,angle:0},
        {get x(){reads++;return 9},y:8,w:10,h:10,angle:0}])try{b.apply(p)}catch{refused++}
      return JSON.stringify([refused,reads,s.x,s.y]);
    })()`),
    ).toBe('[3,0,4,7]')
  })

  test('local code cannot replace the position guard, even if it freezes the sprite', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      const s=SZGame2D.createSprite();const b=nativeHost.bind(s);let refused=false;
      try{Object.defineProperty(s,'x',{value:999})}catch{refused=true}
      Object.freeze(s);b.apply({x:2,y:3,w:4,h:5,angle:0});
      return JSON.stringify([refused,s.x,s.y]);
    })()`),
    ).toBe('[true,2,3]')
  })

  test('release is idempotent and restores local movement at the last confirmed pose', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      const s=SZGame2D.createSprite();const b=nativeHost.bind(s);
      b.apply({x:10,y:20,w:4,h:5,angle:0});b.release();b.release();
      s.vx=2;s.vy=3;SZGame2D.applyVelocity(s);let refused=false;
      try{b.apply({x:9,y:8,w:4,h:5,angle:0})}catch{refused=true}
      return JSON.stringify([s.x,s.y,refused]);
    })()`),
    ).toBe('[12,23,true]')
  })

  test('another binding cannot take a live sprite, and releasing the old one cannot affect the new one', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      const s=SZGame2D.createSprite();const a=nativeHost.bind(s);let refused=false;
      try{nativeHost.bind(s)}catch{refused=true}
      a.release();const b=nativeHost.bind(s);a.release();
      b.apply({x:7,y:8,w:9,h:10,angle:0});s.x=999;
      return JSON.stringify([refused,s.x,s.y]);
    })()`),
    ).toBe('[true,7,8]')
  })

  test('destroyed sprites and their binding are permanently refused, without retaining capacity', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      let refused=0;
      for(let i=0;i<200;i++){
        const s=SZGame2D.createSprite();const b=nativeHost.bind(s);SZGame2D.destroySprite(s);
        try{b.apply({x:0,y:0,w:1,h:1,angle:0})}catch{refused++}
        try{nativeHost.bind(s)}catch{refused++}
      }
      return refused;
    })()`),
    ).toBe(400)
  })

  test('restart invalidates old native references while new sprites receive the new generation', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      let sprite; SZGame2D.onStart(()=>{sprite=SZGame2D.createSprite({x:4,y:7})});
      const old=sprite, a=nativeHost.bind(old);SZGame2D.restart();let refused=0;
      try{nativeHost.bind(old)}catch{refused++}
      try{a.apply({x:1,y:2,w:3,h:4,angle:0})}catch{refused++}
      const b=nativeHost.bind(sprite);b.apply({x:12,y:24,w:30,h:40,angle:0});
      return JSON.stringify([refused,sprite.x,sprite.y,errors.length]);
    })()`),
    ).toBe('[2,12,24,0]')
  })

  test('native bindings retain their intrinsics after author code alters prototypes', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      const s=SZGame2D.createSprite();const a=nativeHost.bind(s);
      const trap=()=>{throw Error('Authored intrinsic was called')};
      WeakMap.prototype.get=trap;WeakMap.prototype.set=trap;
      WeakSet.prototype.has=trap;Set.prototype.add=trap;Set.prototype.delete=trap;Set.prototype.forEach=trap;
      Object.defineProperties=trap;Object.getOwnPropertyDescriptor=trap;Object.hasOwn=trap;
      Object.create=trap;Object.freeze=trap;Number.isFinite=trap;Function.prototype.bind=trap;
      a.apply({x:1,y:2,w:3,h:4,angle:0});a.release();const b=nativeHost.bind(s);
      b.apply({x:12,y:24,w:30,h:40,angle:0});nativeHost.dispose();
      return JSON.stringify([s.x,s.y]);
    })()`),
    ).toBe('[12,24]')
  })

  test('native descriptors never consult authored prototype getters', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      let reads=0,refused=0;
      for(const name of ['get','set','value','writable','enumerable','configurable']){
        const sprite=SZGame2D.createSprite();
        const descriptor=Object.create(null);
        descriptor.configurable=true;descriptor.get=function(){reads++;return undefined};
        Object.defineProperty(Object.prototype,name,descriptor);
        try {
          const binding=nativeHost.bind(sprite);
          binding.apply({x:12,y:24,w:30,h:40,angle:0});binding.release();
        } catch {refused++} finally {delete Object.prototype[name]}
      }
      return JSON.stringify([reads,refused]);
    })()`),
    ).toBe('[0,0]')
  })

  test('native observation reads confirmed fields without allowing authored getters', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      const s=SZGame2D.createSprite({x:4,y:7});const b=nativeHost.bind(s);
      b.apply({x:12,y:24,w:30,h:40,angle:0.5});
      const inspect=__SZSTUDIO_RUNTIME_INSPECTORS['game-2d:observation']();
      const position=inspect.spritePosition(s),bounds=inspect.spriteBounds(s),contact=inspect.contactBounds(s);
      let reads=0;const authored=SZGame2D.createSprite();
      Object.defineProperty(authored,'x',{get(){reads++;return 999}});
      const refused=inspect.spritePosition(authored)===null;
      b.release();s.x=18;const released=inspect.spritePosition(s);
      return JSON.stringify([position,bounds,contact?.rawX,refused,reads,released.x]);
    })()`),
    ).toBe(
      '[{"x":12,"y":24,"projected":false},{"projected":false,"bounds":{"x":12,"y":24,"w":30,"h":40}},12,true,0,18]',
    )
  })

  test('dispose releases only its native bindings and rejects further use', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      const s=SZGame2D.createSprite({x:4,y:7});const b=nativeHost.bind(s);
      nativeHost.dispose();nativeHost.dispose();s.x=18;let refused=0;
      try{nativeHost.bind(s)}catch{refused++}
      try{b.apply({x:1,y:2,w:3,h:4,angle:0})}catch{refused++}
      return JSON.stringify([refused,s.x]);
    })()`),
    ).toBe('[2,18]')
  })
})

describe('native presentation lifetime and camera', () => {
  test('retiring a shared sprite hides its authored draw without destroying it', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      let paints=0;drawing.fillRect=function(){paints++};
      const sprite=SZGame2D.createSprite({x:4,y:7});const binding=nativeHost.bind(sprite);
      SZGame2D.drawSprite(drawing,sprite);binding.retire();binding.retire();
      sprite.opacity=1;sprite.vx=2;SZGame2D.applyVelocity(sprite);
      SZGame2D.drawSprite(drawing,sprite);
      return JSON.stringify([paints,sprite.x]);
    })()`),
    ).toBe('[1,6]')
  })

  test('rebinding restores drawing and an old retirement cannot hide the new binding', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      let paints=0;drawing.fillRect=function(){paints++};
      const sprite=SZGame2D.createSprite();const old=nativeHost.bind(sprite);old.retire();
      const current=nativeHost.bind(sprite);old.retire();old.release();
      current.apply({x:8,y:9,w:10,h:11,angle:0});SZGame2D.drawSprite(drawing,sprite);
      current.release();SZGame2D.drawSprite(drawing,sprite);
      return JSON.stringify([paints,sprite.x]);
    })()`),
    ).toBe('[2,8]')
  })

  test('following uses the confirmed center and preserves the latest local camera intention', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      const sprite=SZGame2D.createSprite();const binding=nativeHost.bind(sprite);
      binding.apply({x:100,y:200,w:20,h:20,angle:0});
      SZGame2D.setCamera(2,3);const release=nativeHost.follow(binding);
      const active=[SZGame2D.cameraX(),SZGame2D.cameraY()];
      SZGame2D.setCamera(7,8);const still=[SZGame2D.cameraX(),SZGame2D.cameraY()];
      release();release();return JSON.stringify([active,still,[SZGame2D.cameraX(),SZGame2D.cameraY()]]);
    })()`),
    ).toBe('[[-50,-30],[-50,-30],[7,8]]')
  })

  test('a previous camera release cannot detach a newer target and retirement restores local view', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      const one=nativeHost.bind(SZGame2D.createSprite()),two=nativeHost.bind(SZGame2D.createSprite());
      one.apply({x:100,y:200,w:20,h:20,angle:0});two.apply({x:200,y:300,w:20,h:20,angle:0});
      SZGame2D.setCamera(4,5);const old=nativeHost.follow(one);nativeHost.follow(two);old();
      const active=[SZGame2D.cameraX(),SZGame2D.cameraY()];two.retire();
      return JSON.stringify([active,[SZGame2D.cameraX(),SZGame2D.cameraY()]]);
    })()`),
    ).toBe('[[50,70],[4,5]]')
  })

  test('camera refuses forged and retired bindings before reading authored properties', () => {
    const { run } = runtime()
    expect(run('typeof nativeHost.follow')).toBe('function')
    expect(
      run(`(() => {
      const binding=nativeHost.bind(SZGame2D.createSprite());binding.retire();
      let reads=0,refused=0;
      const forged=new Proxy({},{get(){reads++;throw Error('read')}});
      for(const candidate of [forged,binding])try{nativeHost.follow(candidate)}catch{refused++}
      return JSON.stringify([refused,reads]);
    })()`),
    ).toBe('[2,0]')
  })

  test('disposing releases the camera and returns retired sprites to local drawing', () => {
    const { run } = runtime()
    expect(
      run(`(() => {
      let paints=0;drawing.fillRect=function(){paints++};
      const sprite=SZGame2D.createSprite(),hidden=nativeHost.bind(sprite);hidden.retire();
      const target=nativeHost.bind(SZGame2D.createSprite());nativeHost.follow(target);
      SZGame2D.setCamera(0,0);nativeHost.dispose();SZGame2D.drawSprite(drawing,sprite);
      return JSON.stringify([paints,SZGame2D.cameraX(),SZGame2D.cameraY()]);
    })()`),
    ).toBe('[1,0,0]')
  })
})

test('native camera releases on actual destruction and restart without retaining a previous selection', () => {
  const { run } = runtime()
  expect(
    run(`(() => {
    const sprite=SZGame2D.createSprite(),binding=nativeHost.bind(sprite);
    binding.apply({x:100,y:200,w:20,h:20,angle:0});SZGame2D.setCamera(7,8);
    const old=nativeHost.follow(binding);SZGame2D.destroySprite(sprite);
    const afterDestroy=[SZGame2D.cameraX(),SZGame2D.cameraY()];
    let next=SZGame2D.createSprite();SZGame2D.onStart(function(){next=SZGame2D.createSprite()});
    nativeHost.follow(nativeHost.bind(next));SZGame2D.restart();old();
    const afterRestart=[SZGame2D.cameraX(),SZGame2D.cameraY()];
    const current=nativeHost.bind(next);current.apply({x:100,y:200,w:20,h:20,angle:0});
    nativeHost.follow(current);old();
    return JSON.stringify([afterDestroy,afterRestart,[SZGame2D.cameraX(),SZGame2D.cameraY()]]);
  })()`),
  ).toBe('[[7,8],[0,0],[-50,-30]]')
})

test('retired sprites in groups cannot be painted until explicitly rebound', () => {
  const { run } = runtime()
  expect(
    run(`(() => {
    let paints=0;drawing.fillRect=function(){paints++};
    const sprite=SZGame2D.createSprite();const group=SZGame2D.createGroup();
    SZGame2D.addToGroup(group,sprite);const binding=nativeHost.bind(sprite);binding.retire();
    SZGame2D.drawGroup(drawing,group);SZGame2D.drawGroupByY(drawing,group);
    nativeHost.bind(sprite);SZGame2D.drawGroup(drawing,group);
    return paints;
  })()`),
  ).toBe(1)
})

test('restart retires old shared drawings even when the authored program retains their references', () => {
  const { run } = runtime()
  expect(
    run(`(() => {
    let paints=0;drawing.fillRect=function(){paints++};
    const old=SZGame2D.createSprite(),retired=SZGame2D.createSprite();
    nativeHost.bind(old);nativeHost.bind(retired).retire();
    let current;SZGame2D.onStart(function(){current=SZGame2D.createSprite()});
    SZGame2D.restart();SZGame2D.drawSprite(drawing,old);SZGame2D.drawSprite(drawing,retired);
    nativeHost.bind(current);SZGame2D.drawSprite(drawing,current);
    const during=paints;nativeHost.dispose();SZGame2D.drawSprite(drawing,old);
    return JSON.stringify([during,paints]);
  })()`),
  ).toBe('[1,2]')
})

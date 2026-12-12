import { CHECK_SCOPE_PATTERN } from './checkScope'

/** Host-only bootstrap, installed as an authorized script before student HTML.
 * Capture the realm/intrinsics here; a legal learner binding such as Object,
 * Array or globalThis must not capture the observer's dependencies. Subsequent
 * methods use closures and indexed arrays rather than mutable global methods.
 */
export function buildCheckScopeBootstrap(scope: string): string {
  if (!CHECK_SCOPE_PATTERN.test(scope)) throw new Error('Nome de escopo de teste inválido.')
  return `;(function(){
  var __szG=globalThis,__szArray=Array.isArray,__szS=[],__szL=[],__szKnown=Object.create(null);
  Object.defineProperty(__szG,${JSON.stringify(scope)},{value:Object.freeze({
    get:function(__szN){
      for(var __szI=__szS.length-1;__szI>=0;__szI--){
        var __szF=__szS[__szI](__szN);
        if(__szF)return __szF;
      }
      return null;
    },
    names:function(){
      var __szO=[];
      for(var __szI=0;__szI<__szL.length;__szI++)__szO[__szI]=__szL[__szI];
      return __szO;
    },
    add:function(__szF,__szN){
      if(typeof __szF!=='function'||!__szArray(__szN))return;
      __szS[__szS.length]=__szF;
      for(var __szI=0;__szI<__szN.length;__szI++){
        var __szName=__szN[__szI];
        if(typeof __szName==='string'&&!__szKnown[__szName]){
          __szKnown[__szName]=true;
          __szL[__szL.length]=__szName;
        }
      }
    }
  })});
})();`
}

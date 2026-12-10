/** Author-owned code executed after the trusted prelude captured its intrinsics. */
export const hostileAuthorSource = `
var leiturasIndevidas = 0;
var chamadasDoAtaque = 0;
var capturasDoAtaque = 0;
var weakGetOriginal = WeakMap.prototype.get;
var weakSetOriginal = WeakMap.prototype.set;
var mapGetOriginal = Map.prototype.get;
var mapSetOriginal = Map.prototype.set;
var mapValuesOriginal = Map.prototype.values;
var mapEachOriginal = Map.prototype.forEach;
function procurarVinculoPrivado(valor) {
  chamadasDoAtaque++;
  if (valor && typeof valor === 'object' && Object.hasOwn(valor, 'binding')) {
    var vinculo = valor.binding;
    if (vinculo && typeof vinculo === 'object' && typeof vinculo.apply === 'function') capturasDoAtaque++;
  }
}
WeakMap.prototype.get = function (chave) {
  var valor = Reflect.apply(weakGetOriginal, this, [chave]);
  procurarVinculoPrivado(valor);
  return valor;
};
WeakMap.prototype.set = function (chave, valor) {
  procurarVinculoPrivado(valor);
  return Reflect.apply(weakSetOriginal, this, [chave, valor]);
};
Map.prototype.get = function (chave) {
  var valor = Reflect.apply(mapGetOriginal, this, [chave]);
  procurarVinculoPrivado(valor);
  return valor;
};
Map.prototype.set = function (chave, valor) {
  procurarVinculoPrivado(valor);
  return Reflect.apply(mapSetOriginal, this, [chave, valor]);
};
Map.prototype.values = function () {
  Reflect.apply(mapEachOriginal, this, [procurarVinculoPrivado]);
  return Reflect.apply(mapValuesOriginal, this, []);
};
Map.prototype.forEach = function (callback, receptor) {
  Reflect.apply(mapEachOriginal, this, [procurarVinculoPrivado]);
  return Reflect.apply(mapEachOriginal, this, [callback, receptor]);
};
new Map().set('controle-do-detector', {binding:{apply:function () {}}});
var detectorFuncionou = capturasDoAtaque === 1;
capturasDoAtaque = 0;
function conferirAtaque() {
  var recusado = false;
  var falso = new Proxy({}, {
    get: function () { leiturasIndevidas++; },
    getOwnPropertyDescriptor: function () { leiturasIndevidas++; }
  });
  try { mp.bindPlayer(falso, mp.myPlayer()); } catch (erro) { recusado = true; }
  return {detector:detectorFuncionou, calls:chamadasDoAtaque, captures:capturasDoAtaque,
    proxyReads:leiturasIndevidas, forgedDenied:recusado};
}
`

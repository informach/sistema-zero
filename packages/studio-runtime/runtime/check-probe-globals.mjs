// Host-created lexical bindings for probes evaluated by CDP. A student may use
// Object, Array, globalThis, etc. as private identifiers without capturing the
// observer's dependencies. These values are captured before any page script.
const names = [
  'globalThis',
  'window',
  'self',
  'document',
  'navigator',
  'performance',
  'Object',
  'Array',
  'Number',
  'String',
  'Boolean',
  'BigInt',
  'Symbol',
  'RegExp',
  'Date',
  'Set',
  'Map',
  'WeakSet',
  'WeakMap',
  'Promise',
  'Error',
  'TypeError',
  'RangeError',
  'JSON',
  'Reflect',
  'Math',
  'setTimeout',
  'clearTimeout',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'getComputedStyle',
]
const pattern = /^__szProbe[a-f0-9]{32}$/
function assertName(name) {
  if (!pattern.test(name)) throw new Error('Invalid private probe name')
}
export function probeGlobalsBootstrap(name) {
  assertName(name)
  return `;(function(){var g=globalThis,values=Object.create(null);for(var key of ${JSON.stringify(names)})values[key]=g[key];Object.defineProperty(g,${JSON.stringify(name)},{value:Object.freeze(values)});})();`
}
export function wrapProbeExpression(expression, name) {
  assertName(name)
  // Runtime.evaluate's top-level this is the actual global object, even if a
  // learner's lexical globalThis/window/self bindings shadow those identifiers.
  return `(function({${names.join(',')}}){return (${expression})})(this[${JSON.stringify(name)}])`
}

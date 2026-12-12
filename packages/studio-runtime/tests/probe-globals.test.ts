import { expect, test } from 'bun:test'
import { createContext, runInContext } from 'node:vm'
import { createExecutionObservationCodec } from '../../core/src/learning/execution-observation'
import { probeGlobalsBootstrap, wrapProbeExpression } from '../runtime/check-probe-globals.mjs'

const name = '__szProbe0123456789abcdef0123456789abcdef'

test('CDP expressions retain pristine lexical globals after valid learner declarations', () => {
  const realm = createContext({})
  runInContext('window=this;self=this;', realm)
  runInContext(probeGlobalsBootstrap(name), realm)
  runInContext(
    'let Object=5;const Array=2;let globalThis=9;let Number=4;let JSON=7;let Set=3;let Error=1;',
    realm,
  )
  const observed = runInContext(
    wrapProbeExpression(
      `(${createExecutionObservationCodec.toString()})().encode({value:16,list:[1,2]},20000)`,
      name,
    ),
    realm,
  )
  expect(createExecutionObservationCodec().decode(observed)).toEqual({ value: 16, list: [1, 2] })
  expect(runInContext('Object+Array+globalThis', realm)).toBe(16)
  expect(runInContext(`Object.getOwnPropertyNames(this)`, createContext({}))).not.toContain(name)
})

test('capture is private, immutable and rejects non-private property names', () => {
  const realm = createContext({})
  runInContext(probeGlobalsBootstrap(name), realm)
  expect(runInContext(`Object.keys(this).includes(${JSON.stringify(name)})`, realm)).toBe(false)
  expect(() => runInContext(`'use strict';this[${JSON.stringify(name)}]=1;`, realm)).toThrow()
  expect(() => probeGlobalsBootstrap('Object')).toThrow()
  expect(() => wrapProbeExpression('1', 'Object')).toThrow()
})

"""Execute the exact kernel artifact with fuel and memory limits, no WASI imports.

Only synthetic local replay files are accepted by the invoking qualification CLI.
The authoritative frame contains secrets and must never be sent to a game client.
"""
from __future__ import annotations
import hashlib
import importlib.metadata
import json
from pathlib import Path
import sys
import time
import wasmtime

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from python.bindings_generated import parse_kernel_init, parse_kernel_step_result, parse_prediction_init  # noqa: E402


class Session:
    def __init__(self, engine, module, plan, prediction_init=None):
        self.store = wasmtime.Store(engine)
        self.poisoned = False
        self.store.set_limits(memory_size=plan['memoryBytes'], instances=1, memories=1)
        self.store.set_fuel(plan['setupFuel'])
        self.instance = wasmtime.Instance(self.store, module, [])
        self.exports = self.instance.exports(self.store)
        self.memory = self.exports['memory']
        self.plan = plan
        assert self.memory.data_len(self.store) == plan['memoryBytes']
        assert self.exports['sz_abi_version'](self.store) == 1
        assert self.exports['sz_dimension_mask'](self.store) == 12
        operation = 'sz_prediction_init' if prediction_init is not None else 'sz_init'
        self.initial_output, self.initial_fuel = self.call(operation, json.dumps(prediction_init if prediction_init is not None else plan['init'], separators=(',', ':')).encode())

    def call(self, name, payload=None, fuel=None):
        if self.poisoned:
            raise RuntimeError('A trapped kernel instance cannot be reused.')
        self.store.set_fuel(fuel if fuel is not None else self.plan['setupFuel'])
        if payload is not None:
            assert len(payload) <= self.exports['sz_buffer_capacity'](self.store)
            pointer = self.exports['sz_buffer_ptr'](self.store)
            assert 0 <= pointer <= self.memory.data_len(self.store) - len(payload)
            self.memory.write(self.store, payload, pointer)
        try:
            status = self.exports[name](self.store, *([] if payload is None else [len(payload)]))
        except wasmtime.Trap:
            self.poisoned = True
            raise
        consumed = (fuel if fuel is not None else self.plan['setupFuel']) - self.store.get_fuel()
        assert status == 0, (name, status)
        pointer = self.exports['sz_output_ptr'](self.store)
        size = self.exports['sz_output_len'](self.store)
        assert 0 <= size <= 2 * 1024 * 1024
        assert 0 <= pointer <= self.memory.data_len(self.store) - size
        return bytes(self.memory.read(self.store, pointer, pointer+size)), consumed

    def close(self):
        try:
            if not self.poisoned:
                self.call('sz_dispose')
        finally:
            self.store.close()


def main():
    artifact, plan_file, output = map(Path, sys.argv[1:])
    assert importlib.metadata.version('wasmtime') == '51.0.0'
    plan = json.loads(plan_file.read_text(encoding='utf-8'))
    parse_kernel_init(plan['init'])
    kernel = artifact.read_bytes()
    assert hashlib.sha256(kernel).hexdigest() == plan['init']['kernelHash']
    config = wasmtime.Config()
    config.consume_fuel = True
    config.wasm_relaxed_simd = False
    config.wasm_simd = False
    engine = wasmtime.Engine(config)
    module = wasmtime.Module(engine, kernel)
    assert not module.imports
    session = Session(engine, module, plan)
    initial_fuel = session.initial_fuel
    initial_public = json.loads(session.initial_output)
    def make_predictor(public):
        init = {'version': 1, 'kernelHash': plan['init']['kernelHash'], 'rulesHash': plan['init']['rulesHash'], 'rules': plan['init']['rules'], 'playerSlot': 1, 'seatEpoch': 1, 'snapshot': public}
        parse_prediction_init(init)
        return Session(engine, module, plan, init)
    predictor = make_predictor(initial_public) if plan['prediction'] else None
    prediction_initializations = [predictor.initial_fuel] if predictor is not None else []
    started = time.perf_counter()
    hashes, checkpoints, timings, fuels = [], [], [], []
    prediction_hashes, prediction_fuels, prediction_timings = [], [], []
    try:
        for frame in plan['frames']:
            payload = json.dumps(frame, separators=(',', ':')).encode()
            start = time.perf_counter()
            try:
                raw, fuel = session.call('sz_step', payload, plan['tickFuel'])
            except wasmtime.Trap as error:
                raise RuntimeError(f"Kernel trap at tick {frame['tick']}: {error.trap_code}") from error
            timings.append((time.perf_counter()-start)*1000)
            fuels.append(fuel)
            hashes.append(hashlib.sha256(raw).hexdigest())
            if predictor is not None:
                prediction_frame = {'tick': frame['tick'], 'input': next((i for i in frame['inputs'] if i['playerSlot'] == 1), None)}
                start = time.perf_counter()
                predicted, prediction_fuel = predictor.call('sz_prediction_step', json.dumps(prediction_frame, separators=(',', ':')).encode(), plan['tickFuel'])
                prediction_timings.append((time.perf_counter()-start)*1000)
                prediction_fuels.append(prediction_fuel)
                prediction_hashes.append(hashlib.sha256(predicted).hexdigest())
                if frame['tick'] % 15 == 0:
                    predictor.call('sz_prediction_accept', json.dumps(json.loads(raw)['publicState'], separators=(',', ':')).encode())
            if frame['tick'] in plan['checkpoints']:
                parse_kernel_step_result(json.loads(raw))
                checkpoint, _ = session.call('sz_checkpoint')
                checkpoints.append(hashlib.sha256(checkpoint).hexdigest())
                replacement = Session(engine, module, plan)
                try:
                    restored_public, _ = replacement.call('sz_restore', checkpoint)
                except BaseException:
                    replacement.close()
                    raise
                session.close()
                session = replacement
                if predictor is not None:
                    predictor.close()
                    predictor = make_predictor(json.loads(restored_public))
                    prediction_initializations.append(predictor.initial_fuel)
        checkpoint, _ = session.call('sz_checkpoint')
        checkpoints.append(hashlib.sha256(checkpoint).hexdigest())
        memory_locked = False
        try:
            session.memory.grow(session.store, 1)
        except wasmtime.WasmtimeError:
            memory_locked = True
        assert memory_locked, 'The memory maximum must reject growth.'
    finally:
        session.close()
        if predictor is not None:
            predictor.close()
    # A real simulation step traps at insufficient fuel. Never call back into
    # the trapped Rust RefCell or reuse the poisoned instance, even to dispose.
    exhausted = Session(engine, module, plan)
    fuel_trapped = False
    try:
        exhausted.call('sz_step', json.dumps(plan['frames'][0]).encode(), 100)
    except wasmtime.Trap as error:
        fuel_trapped = error.trap_code == wasmtime.TrapCode.OUT_OF_FUEL
    finally:
        exhausted.store.close()
    assert fuel_trapped
    report = {
        'hashes': hashes, 'checkpointHashes': checkpoints, 'ticks': len(hashes),
        'predictionHashes': prediction_hashes,
        'initializationFuel': initial_fuel,
        'maxPredictionInitializationFuel': max(prediction_initializations) if prediction_initializations else None,
        'predictionTickP95Ms': sorted(prediction_timings)[int(len(prediction_timings)*.95)] if prediction_timings else None,
        'maxPredictionTickFuel': max(prediction_fuels) if prediction_fuels else None,
        'elapsedMs': (time.perf_counter()-started)*1000,
        'tickP95Ms': sorted(timings)[int(len(timings)*.95)],
        'maxTickFuel': max(fuels), 'memoryBytes': plan['memoryBytes'],
        'memoryLocked': memory_locked, 'fuelTrapped': fuel_trapped,
        'wasmtime': importlib.metadata.version('wasmtime'),
        'python': sys.version.split()[0],
    }
    output.write_text(json.dumps(report), encoding='utf-8')
    print(json.dumps({key: value for key, value in report.items() if key not in ('hashes', 'checkpointHashes', 'predictionHashes')}))


if __name__ == '__main__':
    main()

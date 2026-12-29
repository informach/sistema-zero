"""Os limites do contrato da partida, os mesmos da plataforma.

Gerado por packages/multiplayer-python/scripts/gerar.ts a partir do Core. Não edite à mão.
"""
LIMITES = {
    'actionEntityReferenceWords': 4,
    'actionReferenceWordBits': 16,
    'authoritativeHz': 30,
    'competitiveRewindMs': 200,
    'controlActionBurst': 5,
    'controlActionsPerSecond': 5,
    'inputBurst': 10,
    'inputsPerPlayerPerSecond': 30,
    'kernelSetupFuel': 100000000,
    'kernelTickFuel': 10000000,
    'maxActionIdChars': 64,
    'maxActionValues': 16,
    'maxConnectionSendQueueBytes': 262144,
    'maxControlEnvelopeBytes': 4096,
    'maxEffectsPerTick': 10512,
    'maxEntities': 128,
    'maxKernelStepBytes': 65536,
    'maxNumericMagnitude': 1000000,
    'maxPendingCommandsPerRoom': 32,
    'maxQueuedInputsPerPlayer': 64,
    'maxUint32': 4294967295,
    'playersPerRoom': 4,
    'reconnectMs': 60000,
    'referenceSnapshotHz': 1,
}

# Os limites do `sz` do navegador (PYTHON_MULTIPLAYER_LIMITS do Estúdio).
LIMITES_DA_AUTORIA = {
    'json_nodes': 40000,
    'text_chars': 262144,
    'depth': 64,
    'handlers': 64,
    'events': 10512,
    'wire_chars': 1572864,
    'players': 4,
}

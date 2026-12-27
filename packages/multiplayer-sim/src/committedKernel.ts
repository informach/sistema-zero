/**
 * O kernel qualificado que acompanha o repositório (`kernel/`), servido pelos apps em
 * `public/multiplayer/` para o simulador local do editor. O CI confere que o arquivo é idêntico ao
 * build reproduzível e ao `wasmHash` de `packages/multiplayer/compatibility.lock.json`; quem baixa
 * confere o hash antes de compilar. Trocar o kernel é gerar de novo, qualificar e atualizar os três.
 */
export const COMMITTED_KERNEL_HASH =
  'a6b955bce657e2eda97a5f8eeabeea00551d7e9a741e452504d9f8ee33a8dfce'

export const COMMITTED_KERNEL_FILE = `multiplayer_sim-${COMMITTED_KERNEL_HASH}.wasm`

/** Caminho público, relativo à origem do app, onde o build copia o kernel. */
export const COMMITTED_KERNEL_PUBLIC_PATH = `/multiplayer/${COMMITTED_KERNEL_FILE}`

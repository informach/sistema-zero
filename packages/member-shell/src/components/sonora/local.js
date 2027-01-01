const cache = new Map()
export const memoria = {
  getItem(key) {
    try {
      return cache.get(key) ?? localStorage.getItem(key)
    } catch {
      return cache.get(key)
    }
  },
  setItem(key, value) {
    cache.set(key, value)
    try {
      localStorage.setItem(key, value)
    } catch {
      /* A preferência fica na memória da sessão. */
    }
  },
}

export const localStorageTokenSet = (key: string, payload: unknown) => {
  localStorage.setItem(key, JSON.stringify(payload))
}

export const localStorageTokenGet = (key: string) => {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    try {
      return JSON.parse(raw)
    } catch {
      return raw
    }
  } catch {
    return null
  }
}

export const localStorageTokenRemove = (key: string) => {
  try {
    localStorage.removeItem(key)
  } catch {
    // no-op
  }
}


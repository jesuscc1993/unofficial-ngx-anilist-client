export class LocalStorage {
  static setItem<T = string>(key: string, json: T) {
    const isSet =
      !(Array.isArray(json) && json.length === 0) &&
      json !== undefined &&
      json !== null;

    if (!isSet) {
      LocalStorage.removeItem(key);
      return;
    }

    try {
      localStorage.setItem(key, LocalStorage.encode(json));
    } catch (error) {
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        console.warn(error.message);
      } else {
        throw error;
      }
    }
  }

  static getItem<T = string>(key: string, fallback?: T): T | undefined {
    const jsonString = localStorage.getItem(key);
    return jsonString ? LocalStorage.decode<T>(jsonString) : fallback;
  }

  static removeItem(key: string) {
    localStorage.removeItem(key);
  }

  static clear() {
    localStorage.clear();
  }

  static encode<T = string>(value: T): string {
    return JSON.stringify(value);
  }

  static decode<T = string>(value: string): T | undefined {
    return value ? (JSON.parse(value) as T) : undefined;
  }

  static clearExpired() {
    Object.keys(localStorage)
      .filter((key) => key.startsWith('@ttl-'))
      .forEach((ttlKey) => {
        const expiresAt = Number(LocalStorage.getItem(ttlKey));
        if (!expiresAt || expiresAt <= Date.now()) {
          const cacheKey = ttlKey.replace('@ttl-', '@cache-');
          LocalStorage.removeItem(cacheKey);
          LocalStorage.removeItem(ttlKey);
        }
      });
  }
}

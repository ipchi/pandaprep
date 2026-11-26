// Strong reads and conditional writes keep room skins and scores atomic across instances.
export function makeBlobsDb(store) {
  return {
    get(key) { return store.get(key, { type: 'json', consistency: 'strong' }); },
    async keys(prefix = '') {
      const keys = [];
      // Listing inherits the store's strong consistency and consumes every page.
      for await (const page of store.list({ prefix, paginate: true })) {
        keys.push(...page.blobs.map(blob => blob.key));
      }
      return keys.sort();
    },
    async change(key, fn, initial = null) {
      for (let retry = 0; retry < 16; retry++) {
        const row = await store.getWithMetadata(key, { type: 'json', consistency: 'strong' });
        const previous = row ? row.data : structuredClone(initial);
        const before = JSON.stringify(previous);
        const next = await fn(previous);
        if (next == null) return null;
        if (row && JSON.stringify(next) === before) return next;
        const result = await store.setJSON(key, next, row ? { onlyIfMatch: row.etag } : { onlyIfNew: true });
        if (result.modified) return next;
        await new Promise(resolve => setTimeout(resolve, Math.min(250, 5 * 2 ** retry) * (.5 + Math.random())));
      }
      throw Object.assign(new Error('Xona bir vaqtda yangilanmoqda. Qayta urinib ko‘ring.'), { status: 409 });
    }
  };
}

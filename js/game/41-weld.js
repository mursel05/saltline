const SLWeld = (() => {
  const WORTH_IT = 0.95;

  const isFloat = (array) => array instanceof Float32Array;
  const comparable = (attribute) => !attribute.isInterleavedBufferAttribute && !(attribute.array instanceof Float64Array);

  function dropNegativeZeros(array) {
    if (isFloat(array)) for (let i = 0; i < array.length; i++) array[i] += 0;
  }

  function uniqueVertices(attributes, count) {
    const columns = attributes.map(({ array, itemSize }) => ({ words: isFloat(array) ? new Uint32Array(array.buffer, array.byteOffset, array.length) : array, size: itemSize }));
    const slots = 2 ** Math.ceil(Math.log2(count * 2));
    const table = new Int32Array(slots).fill(-1);
    const remap = new Uint32Array(count);
    const kept = new Uint32Array(count);
    let unique = 0;

    const hash = (v) => {
      let h = 0;
      for (const { words, size } of columns)
        for (let i = v * size, end = i + size; i < end; i++) {
          h = Math.imul(h ^ words[i], 0x9e3779b1);
          h ^= h >>> 15;
        }
      return h & (slots - 1);
    };
    const same = (a, b) => {
      for (const { words, size } of columns) for (let i = 0; i < size; i++) if (words[a * size + i] !== words[b * size + i]) return !1;
      return !0;
    };

    for (let v = 0; v < count; v++) {
      let slot = hash(v);
      while (table[slot] >= 0 && !same(kept[table[slot]], v)) slot = (slot + 1) & (slots - 1);
      if (table[slot] < 0) {
        table[slot] = unique;
        kept[unique++] = v;
      }
      remap[v] = table[slot];
    }
    return { remap, kept: kept.subarray(0, unique) };
  }

  function weldGeometry(T, geometry) {
    const entries = Object.entries(geometry.attributes);
    const count = geometry.attributes.position.count;
    if (!count || Object.keys(geometry.morphAttributes).length || !entries.every(([, a]) => comparable(a))) return geometry;
    entries.forEach(([, a]) => dropNegativeZeros(a.array));
    const { remap, kept } = uniqueVertices(entries.map(([, a]) => a), count);
    if (kept.length > count * WORTH_IT) return geometry;

    const out = new T.BufferGeometry();
    for (const [name, a] of entries) {
      const array = new a.array.constructor(kept.length * a.itemSize);
      for (let i = 0; i < kept.length; i++) for (let k = 0; k < a.itemSize; k++) array[i * a.itemSize + k] = a.array[kept[i] * a.itemSize + k];
      out.setAttribute(name, new T.BufferAttribute(array, a.itemSize, a.normalized));
    }
    const corners = geometry.index ? geometry.index.count : count;
    const index = new (kept.length > 65535 ? Uint32Array : Uint16Array)(corners);
    for (let i = 0; i < corners; i++) index[i] = remap[geometry.index ? geometry.index.array[i] : i];
    out.setIndex(new T.BufferAttribute(index, 1));
    geometry.groups.forEach((g) => out.addGroup(g.start, g.count, g.materialIndex));
    return out;
  }

  function weld(T, group) {
    for (const mesh of group.children) if (mesh.isMesh && !mesh.isSkinnedMesh && !mesh.isInstancedMesh) mesh.geometry = weldGeometry(T, mesh.geometry);
    return group;
  }

  return { weld, weldGeometry };
})();

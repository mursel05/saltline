const SLLevelCells = (() => {
  const CELL = 8;
  const SIDE = 256;
  const SMALL_GAP = 240;
  const LOOSE = -1;

  const frustum = new ut.Frustum();
  const view = new ut.Matrix4();
  const spread = Uint16Array.from({ length: SIDE }, (_, v) => {
    let bits = 0;
    for (let b = 0; b < 8; b++) bits |= ((v >> b) & 1) << (2 * b);
    return bits;
  });
  let gl = null;
  let multiDraw = null;
  let boxes = [];
  let meshes = [];
  let seen = [];
  let enabled = true;

  const column = (middle) => Math.min(SIDE - 1, Math.max(0, Math.floor(middle / CELL) + SIDE / 2));

  function cellOfEachTriangle({ attributes, index }, found) {
    const at = attributes.position.array;
    const corners = index.array;
    const cellOf = new Int32Array(corners.length / 3).fill(LOOSE);
    for (let t = 0; t < cellOf.length; t++) {
      const a = corners[t * 3] * 3;
      const b = corners[t * 3 + 1] * 3;
      const c = corners[t * 3 + 2] * 3;
      const minX = Math.min(at[a], at[b], at[c]);
      const minY = Math.min(at[a + 1], at[b + 1], at[c + 1]);
      const minZ = Math.min(at[a + 2], at[b + 2], at[c + 2]);
      const maxX = Math.max(at[a], at[b], at[c]);
      const maxY = Math.max(at[a + 1], at[b + 1], at[c + 1]);
      const maxZ = Math.max(at[a + 2], at[b + 2], at[c + 2]);
      if (Math.max(maxX - minX, maxY - minY, maxZ - minZ) > CELL) continue;
      const cell = spread[column((minX + maxX) / 2)] + 2 * spread[column((minZ + maxZ) / 2)];
      cellOf[t] = cell;
      found[cell] ||= new ut.Box3();
      const { min, max } = found[cell];
      min.set(Math.min(min.x, minX), Math.min(min.y, minY), Math.min(min.z, minZ));
      max.set(Math.max(max.x, maxX), Math.max(max.y, maxY), Math.max(max.z, maxZ));
    }
    return cellOf;
  }

  function sortByCell(mesh, cellOf, placeOf) {
    const { index } = mesh.geometry;
    const starts = new Uint32Array(boxes.length + 2);
    const place = (t) => (cellOf[t] === LOOSE ? 0 : placeOf[cellOf[t]]);
    for (let t = 0; t < cellOf.length; t++) starts[place(t) + 1] += 3;
    for (let i = 1; i < starts.length; i++) starts[i] += starts[i - 1];
    const next = starts.slice();
    const old = index.array.slice();
    for (let t = 0; t < cellOf.length; t++) {
      const to = next[place(t)];
      index.array[to] = old[t * 3];
      index.array[to + 1] = old[t * 3 + 1];
      index.array[to + 2] = old[t * 3 + 2];
      next[place(t)] += 3;
    }
    index.needsUpdate = true;
    const bytes = index.array.BYTES_PER_ELEMENT;
    const type = bytes === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    const size = boxes.length + 1;
    const entry = { mesh, starts, bytes, type, ranges: 1, offsets: new Int32Array(size), counts: new Int32Array(size) };
    mesh.onAfterRender = (renderer) => entry.ranges > 1 && drawOtherRanges(entry, renderer.info.render);
    return entry;
  }

  function build(level, renderer) {
    gl = renderer.getContext();
    multiDraw = gl.getExtension("WEBGL_multi_draw");
    const { children } = level.root.getObjectByName("level-merged");
    const solid = children.filter((o) => o.isMesh && !o.isInstancedMesh && !o.material.transparent && o.geometry.index);
    const found = [];
    const cells = solid.map((mesh) => cellOfEachTriangle(mesh.geometry, found));
    const placeOf = new Uint16Array(SIDE * SIDE);
    boxes = [];
    found.forEach((box, cell) => (placeOf[cell] = boxes.push(box)));
    meshes = solid.map((mesh, i) => sortByCell(mesh, cells[i], placeOf));
    seen = new Uint8Array(boxes.length + 1).fill(1);
  }

  function drawOtherRanges({ ranges, offsets, counts, type }, info) {
    multiDraw.multiDrawElementsWEBGL(gl.TRIANGLES, counts, 1, type, offsets, 1, ranges - 1);
    info.calls++;
    for (let i = 1; i < ranges; i++) info.triangles += counts[i] / 3;
  }

  function showRangesInView(entry) {
    const { mesh, starts, bytes, offsets, counts } = entry;
    let ranges = 0;
    let first = 0;
    let end = 0;
    for (let place = 0; place < seen.length; place++) {
      const start = starts[place];
      if (!seen[place] || starts[place + 1] === start) continue;
      if (!ranges || (multiDraw && start - end > SMALL_GAP)) {
        first = start;
        offsets[ranges++] = first * bytes;
      }
      end = starts[place + 1];
      counts[ranges - 1] = end - first;
    }
    entry.ranges = ranges;
    mesh.visible = ranges > 0;
    ranges && mesh.geometry.setDrawRange(offsets[0] / bytes, counts[0]);
  }

  function showAll() {
    for (const entry of meshes) {
      entry.ranges = 1;
      entry.mesh.visible = true;
      entry.mesh.geometry.setDrawRange(0, Infinity);
    }
  }

  function showInView({ projectionMatrix, matrixWorldInverse }) {
    if (!enabled) return showAll();
    frustum.setFromProjectionMatrix(view.multiplyMatrices(projectionMatrix, matrixWorldInverse));
    boxes.forEach((box, i) => (seen[i + 1] = frustum.intersectsBox(box) ? 1 : 0));
    meshes.forEach(showRangesInView);
  }

  return {
    build,
    showAll,
    showInView,
    get enabled() {
      return enabled;
    },
    set enabled(v) {
      enabled = v;
    },
  };
})();

import * as THREE from 'three'

// Deterministic pseudo-random so the board is the same on every load
function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const range = (p, a, b) => clamp((p - a) / (b - a))
const ease = (t) => 1 - Math.pow(1 - t, 3)

const BOARD_W = 6
const BOARD_D = 4
const TOP = 0.06

export function createBoardScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)

  scene.add(new THREE.HemisphereLight(0xdfe7e2, 0x0b120d, 0.9))
  const key = new THREE.DirectionalLight(0xffffff, 2.2)
  key.position.set(4, 8, 5)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0x9fdc5a, 0.8)
  rim.position.set(-6, 3, -5)
  scene.add(rim)

  const root = new THREE.Group()
  scene.add(root)

  // ---------- Board ----------
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x173a12, roughness: 0.55, metalness: 0.1 })
  const board = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W, 0.12, BOARD_D), boardMat)
  root.add(board)
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x79d900, transparent: true, opacity: 0.35 })
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(board.geometry), edgeMat)
  board.add(edges)

  // mounting holes
  const holeMat = new THREE.MeshStandardMaterial({ color: 0xa6adb2, metalness: 0.9, roughness: 0.3 })
  for (const [x, z] of [[-2.75, -1.75], [2.75, -1.75], [-2.75, 1.75], [2.75, 1.75]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 24), holeMat)
    ring.rotation.x = -Math.PI / 2
    ring.position.set(x, TOP + 0.002, z)
    root.add(ring)
  }

  // ---------- Traces ----------
  const traceMat = new THREE.MeshStandardMaterial({
    color: 0x3f7f22, metalness: 0.6, roughness: 0.35, emissive: 0x79d900, emissiveIntensity: 0,
  })
  const padMat = new THREE.MeshStandardMaterial({ color: 0xc9cfd2, metalness: 0.95, roughness: 0.25, emissive: 0x79d900, emissiveIntensity: 0 })
  const segGeo = new THREE.BoxGeometry(1, 0.012, 0.035)
  segGeo.translate(0.5, 0, 0)
  const padGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.016, 16)
  const traces = []
  const rand = rng(7)
  const snap = (v) => Math.round(v / 0.2) * 0.2
  for (let i = 0; i < 34; i++) {
    let x = snap(-2.6 + rand() * 5.2)
    let z = snap(-1.7 + rand() * 3.4)
    const segs = []
    const steps = 2 + Math.floor(rand() * 3)
    let horiz = rand() > 0.5
    const start = new THREE.Vector3(x, TOP + 0.006, z)
    for (let s = 0; s < steps; s++) {
      const len = snap(0.4 + rand() * 1.6) || 0.4
      const dir = rand() > 0.5 ? 1 : -1
      let nx = x, nz = z
      if (horiz) nx = clamp(x + dir * len, -2.7, 2.7)
      else nz = clamp(z + dir * len, -1.8, 1.8)
      const L = Math.hypot(nx - x, nz - z)
      if (L > 0.05) {
        const m = new THREE.Mesh(segGeo, traceMat)
        m.position.set(x, TOP + 0.006, z)
        m.rotation.y = -Math.atan2(nz - z, nx - x)
        m.scale.x = 0.0001
        m.visible = false
        root.add(m)
        segs.push({ m, L })
      }
      x = nx; z = nz
      horiz = !horiz
    }
    const padA = new THREE.Mesh(padGeo, padMat); padA.position.copy(start)
    const padB = new THREE.Mesh(padGeo, padMat); padB.position.set(x, TOP + 0.006, z)
    padA.scale.setScalar(0.0001); padB.scale.setScalar(0.0001)
    root.add(padA, padB)
    const t0 = 0.1 + (i / 34) * 0.2
    traces.push({ segs, padA, padB, t0 })
  }

  // ---------- Components ----------
  const parts = [] // { obj, target, from, a, b }
  const addPart = (obj, x, z, a, b, lift = 2.6) => {
    obj.position.set(x, TOP + lift, z)
    obj.visible = false
    root.add(obj)
    parts.push({ obj, target: new THREE.Vector3(x, TOP, z), lift, a, b, spin: (rand() - 0.5) * 1.2 })
  }

  const metal = new THREE.MeshStandardMaterial({ color: 0xa6adb2, metalness: 0.85, roughness: 0.3 })
  const black = new THREE.MeshStandardMaterial({ color: 0x15181a, metalness: 0.2, roughness: 0.6 })
  const capBody = new THREE.MeshStandardMaterial({ color: 0x1d2a22, metalness: 0.3, roughness: 0.45 })
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xb8a98a, roughness: 0.7 })
  const resBody = new THREE.MeshStandardMaterial({ color: 0x2c3236, roughness: 0.5 })

  // Electrolytic capacitors
  const capSpots = [[2.25, -1.25, 0.18, 0.55], [2.25, -0.65, 0.18, 0.55], [1.7, -1.3, 0.13, 0.4], [-0.95, 1.35, 0.15, 0.45], [-0.45, 1.4, 0.12, 0.36], [2.4, 0.9, 0.2, 0.62]]
  capSpots.forEach(([x, z, r, h], i) => {
    const g = new THREE.Group()
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), capBody)
    body.position.y = h / 2
    const top = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 0.012, 28), metal)
    top.position.y = h + 0.006
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.005, r * 1.005, h * 0.9, 28, 1, true, 0, 0.7), new THREE.MeshStandardMaterial({ color: 0xa6adb2, roughness: 0.5, side: THREE.DoubleSide }))
    band.position.y = h / 2
    g.add(body, top, band)
    addPart(g, x, z, 0.38 + i * 0.022, 0.5 + i * 0.022)
  })
  // Ceramic caps
  ;[[-2.0, 0.4], [-1.8, 0.4], [0.9, 1.35], [1.1, 1.35], [-0.2, -1.5]].forEach(([x, z], i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.09), ceramic)
    m.position.y = 0.04
    const g = new THREE.Group(); g.add(m)
    addPart(g, x, z, 0.4 + i * 0.02, 0.52 + i * 0.02)
  })
  // Resistors (SMD rows)
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 5; c++) {
      const g = new THREE.Group()
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.11), resBody)
      b.position.y = 0.03
      const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.062, 0.112), metal)
      e1.position.set(-0.11, 0.031, 0)
      const e2 = e1.clone(); e2.position.x = 0.11
      g.add(b, e1, e2)
      addPart(g, 1.55 + c * 0.3, 0.15 + r * 0.32, 0.42 + (r * 5 + c) * 0.008, 0.54 + (r * 5 + c) * 0.008, 1.8)
    }
  }

  // Processors
  const makeChip = (w, d, h, pinsPerSide) => {
    const g = new THREE.Group()
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), black)
    body.position.y = h / 2 + 0.02
    g.add(body)
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.005, 16), new THREE.MeshStandardMaterial({ color: 0x2a2f31 }))
    dot.position.set(-w / 2 + 0.12, h + 0.023, -d / 2 + 0.12)
    g.add(dot)
    const pinGeo = new THREE.BoxGeometry(0.03, 0.02, 0.1)
    const count = pinsPerSide * 4
    const pins = new THREE.InstancedMesh(pinGeo, metal, count)
    const m4 = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    let k = 0
    for (let side = 0; side < 4; side++) {
      const len = side % 2 === 0 ? w : d
      const off = side % 2 === 0 ? d : w
      for (let i = 0; i < pinsPerSide; i++) {
        const t = -len / 2 + 0.1 + (i * (len - 0.2)) / (pinsPerSide - 1)
        let x, z, rot
        if (side === 0) { x = t; z = -off / 2 - 0.04; rot = 0 }
        if (side === 1) { x = off / 2 + 0.04; z = t; rot = Math.PI / 2 }
        if (side === 2) { x = t; z = off / 2 + 0.04; rot = 0 }
        if (side === 3) { x = -off / 2 - 0.04; z = t; rot = Math.PI / 2 }
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot)
        m4.compose(new THREE.Vector3(x, 0.012, z), q, new THREE.Vector3(1, 1, 1))
        pins.setMatrixAt(k++, m4)
      }
    }
    g.add(pins)
    return { g, body }
  }
  const cpu = makeChip(1.3, 1.3, 0.16, 14)
  addPart(cpu.g, 0.35, -0.35, 0.6, 0.72, 3.2)
  const mcu = makeChip(0.75, 0.55, 0.11, 8)
  addPart(mcu.g, -1.35, -0.95, 0.63, 0.74)
  const mem = makeChip(0.55, 0.55, 0.1, 6)
  addPart(mem.g, -0.9, 0.35, 0.65, 0.75)

  // status LED on CPU (lights at the end)
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x1f3a10, emissive: 0x79d900, emissiveIntensity: 0 })
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.06), ledMat)
  led.position.set(0.55, 0.025, 0)
  const ledGroup = new THREE.Group(); ledGroup.add(led)
  addPart(ledGroup, 1.1, -1.3, 0.66, 0.74, 1.5)

  // Connectors: pin header on left edge
  const header = new THREE.Group()
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 2.2), black)
  hb.position.y = 0.11
  header.add(hb)
  const hp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), metal, 20)
  const m4 = new THREE.Matrix4()
  for (let i = 0; i < 20; i++) {
    m4.makeTranslation((i % 2) * 0.11 - 0.055, 0.3, -1 + Math.floor(i / 2) * 0.22)
    hp.setMatrixAt(i, m4)
  }
  header.add(hp)
  addPart(header, -2.6, 0.2, 0.62, 0.74, 2.4)

  // Terminal block on top edge
  const term = new THREE.Group()
  const tb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 0.42), new THREE.MeshStandardMaterial({ color: 0x245c15, roughness: 0.55 }))
  tb.position.y = 0.21
  term.add(tb)
  for (let i = 0; i < 4; i++) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 20), metal)
    screw.position.set(-0.6 + i * 0.4, 0.43, 0.02)
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.02), black)
    hole.position.set(-0.6 + i * 0.4, 0.2, -0.215)
    term.add(screw, hole)
  }
  addPart(term, -0.6, -1.7, 0.66, 0.76, 2.4)

  // RJ-style connector on right edge
  const rj = new THREE.Group()
  const rjb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.65), metal)
  rjb.position.y = 0.25
  const rjh = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.42), black)
  rjh.position.set(0.355, 0.22, 0)
  rj.add(rjb, rjh)
  addPart(rj, 2.55, 0.05, 0.68, 0.78, 2.4)

  // ---------- State ----------
  let progress = 0
  let width = 1, height = 1
  let raf = 0
  let running = false
  let compact = false
  const clock = new THREE.Clock()
  const lookAt = new THREE.Vector3()

  function apply(p, t) {
    // board appears 0 → 0.08
    const b = ease(range(p, 0, 0.08))
    board.scale.set(0.85 + 0.15 * b, 1, 0.85 + 0.15 * b)
    edgeMat.opacity = 0.15 + 0.25 * b

    for (const tr of traces) {
      const local = range(p, tr.t0, tr.t0 + 0.1)
      const n = tr.segs.length
      tr.segs.forEach((s, i) => {
        const v = clamp(local * n - i)
        s.m.visible = v > 0
        s.m.scale.x = Math.max(0.0001, s.L * v)
      })
      tr.padA.scale.setScalar(Math.max(0.0001, ease(clamp(local * 4))))
      tr.padB.scale.setScalar(Math.max(0.0001, ease(clamp(local * 2 - 1))))
    }

    for (const part of parts) {
      const v = ease(range(p, part.a, part.b))
      part.obj.visible = v > 0.001
      part.obj.position.y = part.target.y + part.lift * (1 - v)
      part.obj.rotation.y = part.spin * (1 - v)
      part.obj.scale.setScalar(0.6 + 0.4 * v)
    }

    // final: circuits light up softly
    const glow = range(p, 0.86, 1)
    const pulse = glow > 0 ? 0.08 * Math.sin(t * 2.2) : 0
    traceMat.emissiveIntensity = glow * (0.32 + pulse * 0.6)
    padMat.emissiveIntensity = glow * 0.25
    ledMat.emissiveIntensity = glow * 2.2
    edgeMat.opacity += glow * 0.25

    // camera path
    const ang = -0.65 + p * 1.05
    const dist = (compact ? 14 : 10.2) - p * 1.2
    const elev = 8 - p * 3
    camera.position.set(Math.sin(ang) * dist, elev, Math.cos(ang) * dist)
    lookAt.set(0, 0, 0.1)
    camera.lookAt(lookAt)
    root.rotation.y = Math.sin(t * 0.25) * 0.03
    root.position.y = Math.sin(t * 0.6) * 0.03
  }

  function render() {
    apply(progress, clock.getElapsedTime())
    renderer.render(scene, camera)
  }

  function loop() {
    render()
    raf = requestAnimationFrame(loop)
  }

  return {
    setProgress(p) { progress = clamp(p) },
    resize(w, h) {
      width = Math.max(1, w); height = Math.max(1, h)
      compact = width / height < 1.2
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      render()
    },
    start() { if (!running) { running = true; loop() } },
    stop() { running = false; cancelAnimationFrame(raf) },
    renderOnce: render,
    dispose() {
      cancelAnimationFrame(raf)
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose())
      })
      renderer.dispose()
    },
  }
}

// Decide whether to run the full 3D scene
export function shouldUse3D() {
  const params = new URLSearchParams(window.location.search)
  if (params.get('forcar3d') === '1') return true
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    if (!gl) return false
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return false
    if (gl.getContextAttributes && gl.getContextAttributes()?.failIfMajorPerformanceCaveat) return false
    return true
  } catch {
    return false
  }
}

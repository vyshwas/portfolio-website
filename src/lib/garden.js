// A living valley drawn as one cloud of points. Each point wears a flower or a leaf painted
// here on a canvas; it grows in when the page opens, drifts past as the camera walks,
// softens when it is very near, and sinks into the dark when far.

import { createSky, createConstellations } from './sky.js'

const SPECIES = 8, CELL = 128, LEVELS = 3
const LENGTH = 62

function chance(seed) {
  let s = seed
  return () => (s = (s * 48271) % 2147483647) / 2147483647
}

// ---- the artwork: eight plants, each at three degrees of focus -------------------------
function paintAtlas() {
  const rnd = chance(97)
  const atlas = document.createElement('canvas')
  atlas.width = CELL * SPECIES
  atlas.height = CELL * 4
  const g = atlas.getContext('2d')
  const tile = document.createElement('canvas')
  tile.width = tile.height = CELL
  const t = tile.getContext('2d')

  const petal = (angle, length, width, inner, outer, notch = 0) => {
    t.save()
    t.rotate(angle)
    const grad = t.createLinearGradient(0, 0, length, 0)
    grad.addColorStop(0, inner)
    grad.addColorStop(1, outer)
    t.fillStyle = grad
    t.beginPath()
    t.moveTo(0, 0)
    t.bezierCurveTo(length * .3, -width, length * 1.02, -width * .85, length * (1 - notch), 0)
    t.bezierCurveTo(length * 1.02, width * .85, length * .3, width, 0, 0)
    t.fill()
    t.strokeStyle = 'rgba(255,255,255,.14)'
    t.lineWidth = 1.4
    t.beginPath(); t.moveTo(length * .2, 0); t.quadraticCurveTo(length * .5, width * .12, length * .72, 0); t.stroke()
    t.restore()
  }
  const eye = (r, color) => {
    t.fillStyle = color
    t.beginPath(); t.arc(0, 0, r, 0, 7); t.fill()
    t.fillStyle = 'rgba(255,240,190,.9)'
    for (let i = 0; i < 9; i++) { t.beginPath(); t.arc((rnd() - .5) * r * 1.5, (rnd() - .5) * r * 1.5, 1.4, 0, 7); t.fill() }
  }
  const bloom = (count, length, width, inner, outer, centre, notch) => {
    for (let i = 0; i < count; i++) petal(i / count * Math.PI * 2 + rnd() * .22, length * (.85 + rnd() * .3), width, inner, outer, notch)
    eye(length * .2, centre)
  }
  const leafShape = (x, y, angle, length, shade) => {
    t.save()
    t.translate(x, y)
    petal(angle, length, length * .36, `hsl(${shade} 40% 14%)`, `hsl(${shade + 8} 42% ${30 + rnd() * 14}%)`)
    t.restore()
  }

  const plants = [
    () => bloom(5, 38, 23, '#14307a', '#8fc4ff', '#10204a', .06),   // morpho blue
    () => bloom(6, 36, 28, '#7c1f10', '#ff8a5c', '#2a0d08', .02),   // poppy
    () => bloom(13, 39, 9, '#d98b17', '#ffe6a3', '#7a3d08', 0),     // pollen daisy
    () => { for (const [x, y] of [[-17, -10], [16, -14], [3, 15], [-14, 20], [22, 12]]) { t.save(); t.translate(x, y); bloom(5, 17, 11, '#3b1d7a', '#c3a2ff', '#2a1456', .05); t.restore() } }, // violet cluster
    () => bloom(5, 34, 21, '#6a1750', '#ff9ac9', '#ffe6a3', .16),   // pink campion
    () => { for (let i = 0; i < 5; i++) leafShape(0, 0, i * 1.26 + rnd(), 36 + rnd() * 10, 118 + rnd() * 30) },
    () => { t.strokeStyle = 'rgba(44,90,52,.55)'; t.lineWidth = 1.5; t.beginPath(); t.moveTo(-28, 24); t.quadraticCurveTo(-10, -14, 26, -26); t.stroke(); for (let i = 0; i < 7; i++) { const k = i / 7, x = -30 + 60 * k, y = 27 - 56 * k; leafShape(x, y, -2.2 + rnd() * .4, 20, 130 + rnd() * 24); leafShape(x, y, .6 + rnd() * .4, 20, 100 + rnd() * 30) } },
    () => { for (let i = 0; i < 13; i++) leafShape((rnd() - .5) * 16, 34, -1.57 + (rnd() - .5) * 1.5, 42 + rnd() * 22, 90 + rnd() * 60) },
  ]

  plants.forEach((draw, col) => {
    t.clearRect(0, 0, CELL, CELL)
    t.save(); t.translate(CELL / 2, CELL / 2); t.scale(.74, .74); draw(); t.restore()
    for (let level = 0; level < LEVELS; level++) {
      g.save()
      g.beginPath(); g.rect(col * CELL, level * CELL, CELL, CELL); g.clip()
      g.filter = level ? `blur(${level * level * 1.9 + 1.4}px)` : 'none'
      g.drawImage(tile, col * CELL, level * CELL)
      g.restore()
    }
  })
  return atlas
}

// ---- the land: where every plant stands -------------------------------------------------
function plant(count) {
  const rnd = chance(1234)
  const noise = (x, z) => {
    const h = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz
    const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz)
    return (h(ix, iz) * (1 - sx) + h(ix + 1, iz) * sx) * (1 - sz) + (h(ix, iz + 1) * (1 - sx) + h(ix + 1, iz + 1) * sx) * sz
  }
  const rows = []
  for (let i = 0; i < count; i++) {
    const z = rnd() * LENGTH
    const u = (rnd() < .5 ? -1 : 1) * Math.pow(rnd(), .82)
    const edge = Math.abs(u)
    const bend = Math.sin(z / LENGTH * Math.PI * 4) * 1.5
    const x = u * 12.5 + bend + (rnd() - .5) * 1.1
    const y = -3.5 + Math.pow(edge, 1.72) * 6.3 + (noise(x * .45, z * .45) - .5) * 1.9 + (rnd() - .5) * .45
    // drifts: flowers gather in ribbons that run along the slopes
    // clumps leave dark soil showing between them
    const clump = noise(x * .85 + 7, z * .8)
    if (clump < .36 && rnd() < .86) continue
    const ribbon = noise(u * 6.5 + 3, z * .17) + (noise(x * 2.1, z * 2.3) - .5) * .22
    const isFlower = ribbon > .57 && rnd() < .66 && edge > .07
    let species, size
    if (isFlower) {
      species = Math.floor(noise(u * 2.6 + 11, z * .11 + 5) * 9.5 + (rnd() < .06 ? rnd() * 5 : 0)) % 5
      size = .12 + rnd() * rnd() * .3
    } else {
      species = 5 + Math.floor(rnd() * 3)
      size = .2 + rnd() * .36
      if (edge < .06 && rnd() < .55) size *= .4
    }
    // flowers stand on stalks of different heights above the leaves
    rows.push([x, y + (isFlower ? .12 + rnd() * rnd() * .8 : rnd() * rnd() * .5 - .1), z, species, size, rnd(), isFlower ? 1 : 0])
  }
  for (let i = 0; i < Math.round(count * .0035); i++)
    rows.push([(rnd() - .5) * 16, -2.5 + rnd() * 3, rnd() * LENGTH, 0, .05 + rnd() * .07, rnd(), 2])
  rows.sort((a, b) => b[2] - a[2])
  const data = new Float32Array(rows.length * 7)
  rows.forEach((row, i) => data.set(row, i * 7))
  return { data, depths: rows.map(r => r[2]) }
}

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// every so-many-th flower, spread along the whole valley
function starFlowers(data, wanted) {
  const flowers = []
  for (let i = 0; i < data.length; i += 7) if (data[i + 6] === 1 && data[i + 4] > .2 && Math.abs(data[i]) < 11) flowers.push(i)
  const stride = Math.max(1, Math.floor(flowers.length / wanted))
  return flowers.filter((_, n) => n % stride === 0).map(i => ({ x: data[i], y: data[i + 1], z: data[i + 2], seed: data[i + 5] }))
}

// where each of them is on screen right now: this mirrors the vertex shader
function locate(flowers, { travel, time, intro, scatter, lookX, lookY, lens, width, height }) {
  const aspect = width / height
  const focal = lens * (1 + scatter * .28)
  const away = scatter * scatter
  const drop = aspect < .8 ? .03 : .07
  const found = []
  for (const flower of flowers) {
    const d = ((flower.z - travel) % LENGTH + LENGTH) % LENGTH
    if (d < 4 || d > 26) continue
    const dist = d + 2.2
    let x = flower.x + Math.sin(time * .7 + flower.seed * 40 + flower.z) * .055
    let y = flower.y + Math.sin(time * .9 + flower.seed * 23) * .035
    const grow = Math.min(1, Math.max(0, (intro * 1.95 - (d / LENGTH * .75 + flower.seed * .5 + .22)) / .5))
    y -= (1 - grow) * 1.3
    const lift = away * (.5 + flower.seed * 1.6)
    ;[x, y] = [x + x * lift, y + (y + 2.5) * lift + away * flower.seed * 3]
    y -= 1.35
    const up = y * .985 + dist * .174
    const depth = dist * .985 - y * .174
    if (depth < .6) continue
    const shift = Math.min(1.4, Math.max(0, 7 / depth))
    const ndcX = x * focal / aspect / depth - lookX * .045 * shift
    const ndcY = up * focal / depth - drop - lookY * .035 * shift
    const seen = grow * smooth(4, 7, d) * (1 - smooth(17, 26, d)) * (1 - away)
    if (seen < .05 || Math.abs(ndcX) > 1 || Math.abs(ndcY) > 1) continue
    found.push({ x: (ndcX + 1) / 2 * width, y: (1 - ndcY) / 2 * height, seed: flower.seed, seen })
  }
  return found
}

const vertexSource = `
  attribute vec3 a_place;
  attribute vec4 a_plant;   // species, size, seed, kind (0 leaf, 1 flower, 2 mote)
  uniform vec2 u_res;
  uniform mediump float u_time;
  uniform float u_travel, u_intro, u_scatter, u_lens;
  uniform vec2 u_look;
  varying vec4 v_info;      // species, focus, light, kind
  varying vec2 v_turn;
  varying float v_alpha;

  void main() {
    float seed = a_plant.z, kind = a_plant.w;
    float d = mod(a_place.z - u_travel, ${LENGTH}.0);
    float dist = d + 2.2;
    vec3 p = vec3(a_place.x, a_place.y, dist);
    p.x += sin(u_time * .7 + seed * 40. + a_place.z) * .055;
    p.y += sin(u_time * .9 + seed * 23.) * .035;
    if (kind > 1.5) {
      p.x += sin(u_time * .21 + seed * 31.) * 1.4;
      p.y += mod(u_time * .22 * (.4 + seed) + seed * 7., 7.) - 3.5;
    }

    // growing in: near ground first, then the wave rolls away; flowers open after leaves
    float delay = (d / ${LENGTH}.0) * .75 + seed * .5 + step(.5, kind) * .22;
    float grow = clamp((u_intro * 1.95 - delay) / .5, 0., 1.);
    float open = grow * grow * (3. - 2. * grow) + sin(grow * 3.14159) * .18;
    p.y -= (1. - grow) * 1.3;

    // leaving: everything lifts and scatters
    float away = u_scatter * u_scatter;
    p.xy += vec2(p.x, p.y + 2.5) * away * (.5 + seed * 1.6);
    p.y += away * seed * 3.;

    // camera: a little above the stream bed, looking gently down
    p.y -= 1.35;
    float c = .985, s = .174;
    vec3 v = vec3(p.x, p.y * c + p.z * s, p.z * c - p.y * s);
    float aspect = u_res.x / u_res.y;
    float focal = u_lens * (1. + u_scatter * .28);
    vec2 ndc = vec2(v.x * focal / aspect, v.y * focal) / v.z;
    ndc.y -= mix(.07, .03, step(aspect, .8));

    // looking around: near things shift more than far ones, nothing changes size
    ndc -= u_look * vec2(.045, .035) * clamp(7. / v.z, 0., 1.4);
    float rising = 0.;
    if (kind > 1.5) {
      rising = fract(u_time * .045 * (.6 + seed) + seed * 5.);
      float pull = rising * rising * step(.45, fract(seed * 31.));
      vec2 home = vec2(0., mix(.55, .54, step(aspect, .8))) - u_look * .03;
      float turn = (1. - rising) * 5. + seed * 6.283;
      ndc = mix(ndc, home + vec2(cos(turn) / aspect, sin(turn) * .4) * .16 * (1. - rising), pull);
    }

    gl_Position = vec4(ndc, 0., v.z < .6 ? -1. : 1.);
    float focus = clamp((11.5 - dist) / 4.4, 0., 2.) + clamp((dist - 22.) / 18., 0., 1.);
    float size = a_plant.y * open * (1. + focus * .42) * 1.3;
    size *= 1. - step(1.5, kind) * rising * .55;
    gl_PointSize = min(size * focal * u_res.y * .5 / v.z * 2.05, kind > 1.5 ? 9. : 260.);

    float fog = exp(-max(0., dist - 6.) * .072);
    float patch = sin(a_place.x * .8 + a_place.z * .33) * sin(a_place.x * .37 - a_place.z * .61);
    float lit = .5 + .5 * smoothstep(-3.4, 1.2, a_place.y) + .55 * patch + (fract(seed * 13.7) - .5) * .55;
    lit = max(lit, .12);
    lit *= kind > .5 ? 1.14 : .6;
    v_info = vec4(a_plant.x, focus, kind > 1.5 ? rising : lit * fog, kind);
    float spin = seed * 6.283 + sin(u_time * (.4 + seed) + seed * 9.) * .22 + (1. - grow) * 2.2;
    if (a_plant.x > 6.5) spin = sin(u_time * .8 + seed * 9.) * .16;
    v_turn = vec2(cos(spin), sin(spin));
    v_alpha = (1. - clamp(focus - 1., 0., 1.) * .22) * step(.001, grow) * smoothstep(.0, 2.4, d) * smoothstep(${LENGTH}.0, ${LENGTH - 12}.0, d) * (1. - away);
  }
`

const fragmentSource = `
  precision mediump float;
  uniform sampler2D u_atlas;
  uniform mediump float u_time;
  varying vec4 v_info;
  varying vec2 v_turn;
  varying float v_alpha;

  vec4 cell(vec2 q, float col, float row) {
    return texture2D(u_atlas, vec2((col + q.x) / ${SPECIES}.0, (row + q.y) / 4.0));
  }
  void main() {
    if (v_info.w > 1.5) {
      float m = exp(-dot(gl_PointCoord - .5, gl_PointCoord - .5) * 22.) * v_alpha;
      // gold as pollen, white as it becomes a star
      float pulse = .55 + .45 * sin(u_time * 1.7 + v_info.y * 9. + v_info.z * 40.);
      float fade = smoothstep(0., .12, v_info.z) * smoothstep(1., .82, v_info.z);
      gl_FragColor = vec4(mix(vec3(1., .80, .42), vec3(.80, .90, 1.), v_info.z) * m * pulse * fade, 0.);
      return;
    }
    vec2 q = gl_PointCoord - .5;
    q = vec2(q.x * v_turn.x - q.y * v_turn.y, q.x * v_turn.y + q.y * v_turn.x) + .5;
    if (q.x < .035 || q.y < .035 || q.x > .965 || q.y > .965) discard;
    float col = floor(v_info.x + .5);
    float f = clamp(v_info.y, 0., 2.);
    // all three focus levels are always read: sampling inside a branch leaves seams on points
    vec4 sharp = cell(q, col, 0.), mid = cell(q, col, 1.), soft = cell(q, col, 2.);
    vec4 tex = mix(mix(sharp, mid, min(f, 1.)), soft, max(f - 1., 0.));
    float alpha = tex.a * v_alpha;
    if (alpha < .035) discard;
    // the atlas is premultiplied; far plants take on the colour of the night
    vec3 colour = tex.rgb * min(v_info.z, 1.7);
    float grey = dot(colour, vec3(.3, .55, .15));
    colour = mix(vec3(grey), colour, .88);
    colour += vec3(.010, .022, .020) * tex.a * (1. - clamp(v_info.z, 0., 1.));
    gl_FragColor = vec4(colour * v_alpha, alpha);
  }
`

export function createGarden(canvas, { still = false, onReady } = {}) {
  const gl = canvas.getContext('webgl', {
    alpha: false, antialias: false, depth: false, premultipliedAlpha: true, preserveDrawingBuffer: still,
  })
  if (!gl) return undefined
  const compile = (type, source) => {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
    return shader
  }
  const link = (vertex, fragment) => {
    const linked = gl.createProgram()
    gl.attachShader(linked, compile(gl.VERTEX_SHADER, vertex))
    gl.attachShader(linked, compile(gl.FRAGMENT_SHADER, fragment))
    // every program takes its first attribute in slot 0, so switching between them is clean
    gl.bindAttribLocation(linked, 0, 'a_place')
    gl.linkProgram(linked)
    if (!gl.getProgramParameter(linked, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(linked))
    return linked
  }
  const small = Math.min(window.innerWidth, window.innerHeight) < 700
  let program, sky, constellations
  try {
    program = link(vertexSource, fragmentSource)
    sky = createSky(gl, link, small)
    constellations = createConstellations(gl, link)
  } catch (error) {
    console.warn('Living garden unavailable; showing the still image.', error)
    return undefined
  }
  const { data, depths } = plant(small ? 42000 : 105000)
  const carriers = starFlowers(data, small ? 200 : 460)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  const slots = [['a_place', 3, 0], ['a_plant', 4, 12]].map(([name, size, offset]) => [gl.getAttribLocation(program, name), size, offset])
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintAtlas())
  // no mipmaps: point sprites pick the wrong level along their seam on some drivers
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  const at = name => gl.getUniformLocation(program, name)
  const uniforms = Object.fromEntries(['u_res', 'u_travel', 'u_time', 'u_intro', 'u_scatter', 'u_lens', 'u_look'].map(n => [n, at(n)]))

  const total = depths.length
  const state = { time: 0, intro: still ? 1 : 0, scatter: 0, goal: 0, px: 0, py: 0, tx: 0, ty: 0, pointer: null }
  let ratio = 1
  let frame = 0, last = 0, inView = true, lost = false, introDone = false

  const draw = () => {
    if (lost) return
    const travel = (state.time * .55) % LENGTH
    const look = { x: state.px, y: state.py }
    // the sky opens first; the ground follows a beat later
    sky.draw({ width: canvas.width, height: canvas.height, clock: state.time, intro: state.intro, look, burst: state.scatter })
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)   // painted far to near
    gl.useProgram(program)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    for (const [slot, size, offset] of slots) {
      gl.enableVertexAttribArray(slot)
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 28, offset)
    }
    gl.uniform2f(uniforms.u_res, canvas.width, canvas.height)
    gl.uniform1f(uniforms.u_travel, travel)
    gl.uniform1f(uniforms.u_time, state.time)
    gl.uniform1f(uniforms.u_intro, Math.max(0, (state.intro - .05) / .95))
    gl.uniform1f(uniforms.u_scatter, state.scatter)
    gl.uniform1f(uniforms.u_lens, canvas.width < canvas.height ? 1.5 : 1.95)
    gl.uniform2f(uniforms.u_look, state.px, state.py)
    // rows are stored far to near; the walk rotates which part comes first
    let low = 0, high = total
    while (low < high) { const mid = (low + high) >> 1; if (depths[mid] >= travel) low = mid + 1; else high = mid }
    if (total - low > 0) gl.drawArrays(gl.POINTS, low, total - low)
    if (low > 0) gl.drawArrays(gl.POINTS, 0, low)
    // starlight goes on top of the flowers that hold it
    const width = canvas.width / ratio, height = canvas.height / ratio
    const stars = locate(carriers, {
      travel, time: state.time, intro: Math.max(0, (state.intro - .05) / .95), scatter: state.scatter,
      lookX: state.px, lookY: state.py, lens: canvas.width < canvas.height ? 1.5 : 1.95, width, height,
    })
    constellations.draw({ width: canvas.width, height: canvas.height, ratio, clock: state.time, pointer: state.pointer, stars })
  }
  const resize = () => {
    const { width, height } = canvas.getBoundingClientRect()
    ratio = Math.min(window.devicePixelRatio || 1, 1.5)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    sky.resize(canvas.width, canvas.height)
    draw()
  }
  const tick = now => {
    frame = requestAnimationFrame(tick)
    const dt = last ? Math.min((now - last) / 1000, .05) : 0
    // the growth keeps closer to real time than the drift, so a busy moment does not hold back the words
    const grown = last ? Math.min((now - last) / 1000, .35) : 0
    last = now
    state.time += dt
    state.intro = Math.min(1, state.intro + grown / 3.5)
    if (!introDone && state.intro > .68) { introDone = true; onReady?.() }
    state.scatter += (state.goal - state.scatter) * Math.min(1, dt * 2.6)
    state.px += (state.tx - state.px) * .045
    state.py += (state.ty - state.py) * .045
    draw()
  }
  const sync = () => {
    const run = !still && inView && !document.hidden && !lost
    canvas.dataset.running = String(run)
    cancelAnimationFrame(frame)
    last = 0
    if (run) frame = requestAnimationFrame(tick)
  }

  const host = canvas.parentElement.parentElement
  const move = event => {
    const box = canvas.getBoundingClientRect()
    state.pointer = { x: event.clientX - box.left, y: event.clientY - box.top }
    // only a mouse changes the viewpoint; a finger is busy scrolling
    if (event.pointerType !== 'mouse') return
    state.tx = state.pointer.x / box.width * 2 - 1
    state.ty = 1 - state.pointer.y / box.height * 2
  }
  const leave = () => { state.tx = state.ty = 0; state.pointer = null }
  const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync() })
  const sizing = new ResizeObserver(resize)
  const contextLost = event => { event.preventDefault(); lost = true; delete canvas.dataset.active; sync() }
  host.addEventListener('pointermove', move, { passive: true })
  host.addEventListener('pointerleave', leave)
  host.addEventListener('pointercancel', leave)
  canvas.addEventListener('webglcontextlost', contextLost)
  document.addEventListener('visibilitychange', sync)
  sizing.observe(canvas)
  observer.observe(canvas)
  if (still) { state.time = 14; introDone = true; onReady?.() }
  resize()
  canvas.dataset.active = 'true'
  sync()

  return {
    scatter(on) { state.goal = on && !still ? 1 : 0 },
    destroy() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      sizing.disconnect()
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
      host.removeEventListener('pointercancel', leave)
      constellations.destroy()
      sky.destroy()
      canvas.removeEventListener('webglcontextlost', contextLost)
      document.removeEventListener('visibilitychange', sync)
      delete canvas.dataset.active
      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}

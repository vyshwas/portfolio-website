import gsap from 'gsap'

// An original, code-drawn study: a translucent bloom, leaf shadows on a pale wall,
// and bands of split light that drift across the petals.
const vertexSource = `
  attribute vec2 a_position;
  void main() { gl_Position = vec4(a_position, 0., 1.); }
`

const fragmentSource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  uniform vec2 u_res;
  uniform float u_time;
  uniform vec2 u_pointer;
  uniform vec3 u_flex[5];   // per petal: bend, ripple, twist
  uniform float u_gust;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    return .55 * noise(p) + .3 * noise(p * 2.1) + .15 * noise(p * 4.3);
  }
  vec2 turn(vec2 p, float a) {
    float c = cos(a), s = sin(a);
    return vec2(c * p.x + s * p.y, c * p.y - s * p.x);
  }

  // blue -> ice -> cream -> orange, the way a prism edge falls
  vec3 spectrum(float x) {
    vec3 c = mix(vec3(.08, .17, .42), vec3(.45, .66, .86), smoothstep(-1., -.5, x));
    c = mix(c, vec3(.93, .93, .90), smoothstep(-.5, -.1, x));
    c = mix(c, vec3(.99, .84, .62), smoothstep(0., .4, x));
    c = mix(c, vec3(.92, .45, .12), smoothstep(.35, .7, x));
    return mix(c, vec3(.36, .09, .03), smoothstep(.7, 1., x));
  }

  // p: position relative to the flower's base, in flower units
  // The petal is held at its base and free at its tip: every deformation grows along its length.
  void petal(inout vec3 col, vec2 p, float angle, float len, float wide, float seed, float lit, float px, vec3 flex) {
    vec2 q = turn(p, angle);
    float r = length(q);
    if (r > len * 1.25) return;
    float th = atan(q.y, q.x);
    th += sin(r / len * 3.2 + seed) * .09;           // the petal curls a little
    float along = clamp(r / len, 0., 1.2);
    th -= flex.x * along * along;                              // first bend: a cantilever curve
    th -= flex.y * sin(along * 4.2) * along;                   // second: an S that runs along it
    th -= sin(along * 13. - u_time * 2.6 + seed * 9. + th * 5.) * .007 * u_gust * along * along * along;  // edge flutter
    float roll = flex.z * along;                               // the blade turning on its own axis
    th -= roll * .10;
    float t = th / (wide * (1. - min(.6, abs(roll)) * .6));
    float ruffle = (noise(vec2(th * 7. + seed * 9., seed)) - .5) * .13
                 + (noise(vec2(th * 24. + seed, 3.)) - .5) * .035;
    float reach = r / (len * (1. + ruffle) * (1. - roll * roll * .28));
    float t2 = t * t;
    float d = pow(reach, 5.) + t2 * t2;
    float edge = px / len * 5.;
    float inside = 1. - smoothstep(1. - edge, 1. + edge, d);
    if (inside <= 0.) return;

    float s = r / len;
    // veins: fine ribs fanning from the base, forking and wandering, plus a few deeper folds
    float bend = noise(vec2(s * 4., th * 3. + seed)) * 2.2 + noise(vec2(s * 11., th * 13.)) * .5;
    float fine = sin(th * 230. + bend * 6. + s * 5.);
    float rib = (smoothstep(.2, 1., fine) - .3) * smoothstep(.08, .45, s)
              * (.35 + 1.3 * noise(vec2(th * 21. + seed, s * 3.)));
    float crossRib = noise(vec2(th * 55., s * 120.));
    float fold = pow(noise(vec2(th * 9. + bend * .35, seed * 5.)), 3.);

    float body = fbm(vec2(th * 3.4 + seed * 4., s * 1.7 - u_time * .015));
    float shade = smoothstep(.10, .66, body) * lit;
    shade *= smoothstep(.0, .46, s + (noise(vec2(th * 16., seed)) - .5) * .3);  // dark streaks out of the heart
    shade *= 1. - .85 * fold;
    vec3 c = mix(vec3(.030, .058, .050), vec3(.55, .69, .62), shade);
    c += rib * (.045 + .10 * shade) + (crossRib - .5) * .07 * (.3 + shade);
    c *= 1. - .3 * smoothstep(.82, 1., d) * step(.5, lit);
    c *= 1. + clamp(roll * th / wide, -.35, .35) * 1.1;      // one side turns to the light, one away

    // two bands of split light
    float drift = u_time * .07 + (u_pointer.x - .5) * .9;
    float wave = sin(th * 4.2 + seed * 2. + drift) * .085
               + (noise(vec2(th * 6. + seed, u_time * .05)) - .5) * .13;
    for (int i = 0; i < 2; i++) {
      float k = float(i);
      float centre = (i == 0 ? .64 : .30)
                   + sin(u_time * (.17 + .05 * k) + seed * 1.9 + k * 3.) * .15
                   + (u_pointer.y - .5) * .12
                   + flex.z * .30 + flex.x * .9;          // the split light slides as the blade moves
      float width = i == 0 ? .19 : .10;
      float x = (s + wave * (1. - .4 * k) - centre) / width;
      float glow = exp(-x * x * 1.5) * smoothstep(.1, .35, lit);
      glow *= smoothstep(.20, .52, noise(vec2(th * 2.6 + seed * 3. + k * 7., u_time * .06)));
      glow *= (.80 + .45 * rib + .25 * (crossRib - .5)) * (1. - .65 * fold) * (i == 0 ? 1.25 : 1.0);
      glow *= .72 + .55 * noise(vec2(th * 17. + seed, s * 2.));
      vec3 light = spectrum(clamp(-x * .95, -1., 1.));
      c = mix(c, light, clamp(glow, 0., .96));
    }
    // thin toward the rim, so the wall and its shadows show through
    float thin = .20 * smoothstep(.35, 1., s) * shade;
    col = mix(col, c + (col - .5) * thin * .6, inside * (.99 - thin * .5));
  }

  // an out-of-focus leaf shadow
  float leaf(vec2 p, vec2 at, float angle, float len, float soft) {
    angle += sin(u_time * .4 + at.x * 7. + at.y * 3.) * .05;
    vec2 q = turn(p - at, angle);
    float u = q.x / len;
    float half_ = len * .27 * sin(clamp(u, 0., 1.) * 3.14159) * (1. - .25 * u);
    float d = abs(q.y) - half_;
    d = max(d, max(-q.x, q.x - len));
    return 1. - smoothstep(-soft, soft, d);
  }
  float twig(vec2 p, vec2 a, vec2 b, float w, float soft) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
    return 1. - smoothstep(w - soft, w + soft, length(pa - ba * h));
  }

  void main() {
    vec2 frag = gl_FragCoord.xy;
    float W = u_res.x, H = u_res.y;
    bool tall = W < H * .82;
    float U = tall ? min(W * .98, H * .46) : min(H * 1.02, W * .70);
    vec2 base = tall ? vec2(W * .60, H * .06) : vec2(W * .83, H * .20);
    vec2 p = (frag - base) / U;
    float px = 1. / U;

    // the wall
    vec2 uv = frag / u_res;
    vec3 col = vec3(.0235, .0392, .0353);              // --night, #060a09
    col *= .95 + .08 * smoothstep(.0, 1., uv.y) + .05 * (fbm(frag / H * 2.2) - .5);

    // leaf shadows, kept to the flower's side so the words stay on clean wall
    float s = 0.;
    s = max(s, twig(p, vec2(.30, 1.02), vec2(-.50, .66), .010, .030) * .62);
    s = max(s, leaf(p, vec2(-.36, .73), 2.5, .26, .050) * .70);
    s = max(s, leaf(p, vec2(-.27, .76), .55, .29, .040) * .86);
    s = max(s, leaf(p, vec2(-.10, .83), 2.1, .27, .030) * .92);
    s = max(s, leaf(p, vec2(.02, .87), -.15, .30, .055) * .80);
    s = max(s, leaf(p, vec2(.48, .84), -.9, .30, .035) * .90);
    s = max(s, leaf(p, vec2(.60, .78), .25, .36, .050) * .93);
    s = max(s, leaf(p, vec2(.58, .40), -.2, .40, .060) * .75);
    s = max(s, leaf(p, vec2(.50, .08), -.85, .42, .040) * .88);
    s = max(s, twig(p, vec2(.8, .6), vec2(.3, -.05), .009, .028) * .55);
    col = mix(col, vec3(.008, .016, .014), s);

    // stem and the solid leaves under the bloom
    vec3 dark = vec3(.050, .092, .075);
    float st = twig(p, vec2(0., .02), vec2(-.07, -.55), .016, px * 2.);
    st = max(st, leaf(p, vec2(-.04, -.17), 2.75, .38, px * 3.));
    st = max(st, leaf(p, vec2(-.03, -.12), .12, .30, .018));
    col = mix(col, dark, st);

    petal(col, p, 2.18, .60, .62, 1.3, .20, px, u_flex[0]);   // shadowed back petal
    petal(col, p, 1.38, .78, .60, 4.1, 1.00, px, u_flex[1]);  // the tall lit one
    petal(col, p, .52, .70, .56, 2.2, .95, px, u_flex[2]);
    petal(col, p, 2.86, .40, .52, 6.4, .12, px, u_flex[3]);
    petal(col, p, -.22, .50, .60, 5.2, .82, px, u_flex[4]);

    // the heart
    float heart = 1. - smoothstep(.015, .11, length((p - vec2(0., .012)) * vec2(1., 1.35)));
    col = mix(col, dark, heart * .95);

    col += (hash(frag + fract(u_time) * 61.) - .5) * .028;
    gl_FragColor = vec4(col, 1.);
  }
`

// Building this shader takes seconds on some drivers. It is only attempted when the browser
// can build it in the background; otherwise the still picture underneath simply stays.
// angle and length of each petal, matching the shader
const BLADES = [[2.18, .60], [1.38, .78], [.52, .70], [2.86, .40], [-.22, .50]]

// the breeze: a slow drift with real gusts in it
const breeze = t => .30 * Math.sin(t * .34) + .20 * Math.sin(t * .15 + 2) + .85 * Math.max(0, Math.sin(t * .22) * Math.sin(t * .10 + 1)) ** 2

function createFlex() {
  const petals = BLADES.map(([angle, length], i) => ({
    angle, length, seed: i * 2.17 + .6,
    pace: Math.PI * 2 * (.66 - .42 * length),            // long petals swing slower than short ones
    x: [0, 0, 0], v: [0, 0, 0],
  }))
  const uniforms = new Float32Array(15)
  return {
    uniforms,
    step(dt, time) {
      let gust = 0
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i]
        // the gust reaches the left of the flower before the right
        const when = time - (Math.cos(p.angle) + 1) * .35
        const air = breeze(when)
        const stir = Math.sin(when * 1.3 + p.seed * 5) * .3 + Math.sin(when * 2.1 + p.seed) * .15
        const rest = [
          .050 * air * Math.sin(p.angle) + .012 * stir,
          .020 * stir * (.4 + air),
          .17 * (air - .45) * Math.cos(p.seed) + .05 * stir,
        ]
        const rate = [p.pace, p.pace * 2.7, p.pace * 1.55]
        const damping = [.26, .24, .30]                    // a little overshoot, then a quick settle
        for (let k = 0; k < 3; k++) {
          p.v[k] += (rate[k] * rate[k] * (rest[k] - p.x[k]) - 2 * damping[k] * rate[k] * p.v[k]) * dt
          p.x[k] += p.v[k] * dt
        }
        p.x[0] = Math.max(-.2, Math.min(.2, p.x[0]))
        p.x[2] = Math.max(-.65, Math.min(.65, p.x[2]))
        uniforms.set(p.x, i * 3)
        gust = Math.max(gust, air)
      }
      return Math.min(1.6, .25 + gust * .6)
    },
    // a moving pointer is a puff of air: it pushes the blades it passes over
    push(x, y, vx, vy) {
      for (const p of petals) {
        const cx = Math.cos(p.angle), cy = Math.sin(p.angle)
        const dx = x - cx * p.length * .65, dy = y - cy * p.length * .65
        const near = Math.exp(-(dx * dx + dy * dy) / .07)
        if (near < .02) continue
        const sideways = cx * vy - cy * vx                 // the part of the movement across the blade
        p.v[0] += Math.max(-.14, Math.min(.14, sideways * .045)) * near
        p.v[1] += Math.max(-.1, Math.min(.1, sideways * .025)) * near
        p.v[2] += Math.max(-.4, Math.min(.4, (vx * cx + vy * cy) * .12)) * near
      }
    },
  }
}

export function createPrismBloom(canvas, { still = false } = {}) {
  const gl = canvas.getContext('webgl', {
    alpha: false, antialias: false, depth: false, powerPreference: 'low-power',
    preserveDrawingBuffer: still,
  })
  if (!gl) return undefined
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  if (!parallel) return undefined
  let program, vertex, fragment, buffer
  let cancelled = false, waiting = 0, stop
  const release = () => {
    if (buffer) gl.deleteBuffer(buffer)
    if (program) gl.deleteProgram(program)
    if (vertex) gl.deleteShader(vertex)
    if (fragment) gl.deleteShader(fragment)
  }
  // no status is read here: reading one would wait for the build to finish
  const compile = (type, source) => {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    return shader
  }
  vertex = compile(gl.VERTEX_SHADER, vertexSource)
  fragment = compile(gl.FRAGMENT_SHADER, fragmentSource)
  program = gl.createProgram()
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)

  const start = () => {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('Animated bloom unavailable; showing the still image.', gl.getProgramInfoLog(program))
    return undefined
  }
  gl.useProgram(program)
  buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'a_position')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  const resolution = gl.getUniformLocation(program, 'u_res')
  const clock = gl.getUniformLocation(program, 'u_time')
  const pointer = gl.getUniformLocation(program, 'u_pointer')
  const flexAt = gl.getUniformLocation(program, 'u_flex[0]')
  const gustAt = gl.getUniformLocation(program, 'u_gust')
  const flex = createFlex()
  let gust = .25
  let touched = null
  // the picture itself ignores the pointer, so listen on the section around it
  const hero = canvas.closest('section') || canvas.closest('[data-bloom]') || canvas.parentElement
  const target = { x: .5, y: .5 }
  const current = { ...target }
  let bounds = hero.getBoundingClientRect()
  let inView = true
  let lost = false
  let running = false
  let elapsed = 7
  let last = 0
  const draw = () => {
    if (lost) return
    gl.uniform2f(pointer, current.x, current.y)
    gl.uniform1f(clock, elapsed)
    gl.uniform3fv(flexAt, flex.uniforms)
    gl.uniform1f(gustAt, gust)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    canvas.dataset.active = 'true'
  }
  const resize = () => {
    const { width, height } = canvas.getBoundingClientRect()
    const ratio = Math.min(window.devicePixelRatio || 1, 1.25)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(resolution, canvas.width, canvas.height)
    bounds = hero.getBoundingClientRect()
    draw()
  }
  // gsap's ticker counts in seconds
  const render = time => {
    if (last && time - last < 1 / 48) return
    const dt = last ? Math.min(time - last, 1 / 24) : 1 / 60
    elapsed += dt
    last = time
    gust = flex.step(dt, elapsed)
    current.x += (target.x - current.x) * .055
    current.y += (target.y - current.y) * .055
    draw()
  }
  const sync = () => {
    const next = !still && inView && !document.hidden && !lost
    if (next === running) return
    running = next
    canvas.dataset.running = String(next)
    if (next) { last = 0; gsap.ticker.add(render) }
    else gsap.ticker.remove(render)
  }
  const move = event => {
    if (still || (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return
    bounds = hero.getBoundingClientRect()
    target.x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width))
    target.y = 1 - Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height))
    // the same placing as the shader: the flower's base and unit size, measured from the bottom
    const box = canvas.getBoundingClientRect()
    const w = box.width, h = box.height
    const tall = w < h * .82
    const unit = tall ? Math.min(w * .98, h * .46) : Math.min(h * 1.02, w * .70)
    const x = (event.clientX - box.left - (tall ? w * .60 : w * .83)) / unit
    const y = (box.bottom - event.clientY - (tall ? h * .06 : h * .20)) / unit
    if (touched && event.timeStamp - touched.at < 120) {
      const seconds = Math.max(.016, (event.timeStamp - touched.at) / 1000)
      flex.push(x, y, (x - touched.x) / seconds, (y - touched.y) / seconds)
    }
    touched = { x, y, at: event.timeStamp }
  }
  const reset = () => { target.x = .5; target.y = .5 }
  const enter = () => { bounds = hero.getBoundingClientRect() }
  const contextLost = event => {
    event.preventDefault()
    lost = true
    delete canvas.dataset.active
    sync()
  }
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    sync()
  })
  const sizing = new ResizeObserver(resize)
  sizing.observe(canvas)
  observer.observe(hero)
  hero.addEventListener('pointerenter', enter, { passive: true })
  hero.addEventListener('pointermove', move, { passive: true })
  hero.addEventListener('pointerleave', reset)
  canvas.addEventListener('webglcontextlost', contextLost)
  document.addEventListener('visibilitychange', sync)
  resize()
  sync()
  return () => {
    gsap.ticker.remove(render)
    observer.disconnect()
    sizing.disconnect()
    hero.removeEventListener('pointerenter', enter)
    hero.removeEventListener('pointermove', move)
    hero.removeEventListener('pointerleave', reset)
    canvas.removeEventListener('webglcontextlost', contextLost)
    document.removeEventListener('visibilitychange', sync)
    delete canvas.dataset.active
    delete canvas.dataset.running
  }
  }

  const wait = () => {
    if (cancelled) return
    if (!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) waiting = setTimeout(wait, 120)
    else stop = start()
  }
  wait()
  return () => {
    cancelled = true
    clearTimeout(waiting)
    stop?.()
    release()
  }
}

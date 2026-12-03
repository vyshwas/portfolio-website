// Behind and within the garden, quietly: a hint of the Milky Way, a few stars, a small far
// galaxy whose heart is packed like a sunflower head, and starlight held by some of the flowers.

const quad = `
  attribute vec2 a_quad;
  void main() { gl_Position = vec4(a_quad, 0., 1.); }
`
const noise = `
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0., a = .5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.; a *= .5; }
    return v;
  }
`

// painted once per size into a texture: the parts of the sky that never move
const deepSource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  uniform vec2 u_size;
  ${noise}
  void main() {
    vec2 uv = gl_FragCoord.xy / u_size;
    vec2 p = (uv - .5) * vec2(u_size.x / u_size.y, 1.);
    vec3 col = mix(vec3(.022, .036, .040), vec3(.008, .010, .022), smoothstep(.1, .95, uv.y));
    // only a hint of the Milky Way
    float across = p.y - .24 - p.x * .26;
    float band = exp(-across * across * 34.);
    float cloud = fbm(p * 3.4 + 4.);
    float lane = smoothstep(.42, .68, fbm(p * 6.5 + vec2(9., 2.)));
    col += band * cloud * cloud * vec3(.062, .066, .098) * (1. - lane * .75);
    col += smoothstep(.52, .86, fbm(p * 1.8 + 31.)) * vec3(.004, .026, .022) * smoothstep(.2, .8, uv.y);
    float h = hash(floor(gl_FragCoord.xy / 1.5));
    col += step(.9985 - band * .0016, h) * (.08 + .22 * fract(h * 91.)) * vec3(.82, .88, 1.);
    gl_FragColor = vec4(col, 1.);
  }
`

const skySource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  uniform sampler2D u_deep;
  uniform vec2 u_res, u_look;
  uniform float u_clock, u_rise;
  ${noise}
  void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    float aspect = u_res.x / u_res.y;
    vec2 p = (uv - .5) * vec2(aspect, 1.);
    float px = 1. / u_res.y;
    vec3 col = texture2D(u_deep, (uv - .5) * .96 + .5 + u_look * .008).rgb;

    // a few stars that twinkle
    vec2 q = (p + u_look * .012) * 26.;
    float h = hash(floor(q));
    if (h > .955) {
      vec2 id = floor(q);
      vec2 at = vec2(hash(id + 3.1), hash(id + 7.7)) * .7 + .15;
      float d = length(fract(q) - at) / 26.;
      float tw = .5 + .5 * sin(u_clock * (.6 + h * 2.) + h * 60.);
      col += exp(-d * d / (px * px * 1.8)) * tw * .6 * u_rise * vec3(.78, .86, 1.);
    }
    gl_FragColor = vec4(col, 1.);
  }
`

const galaxyVertex = `
  attribute vec4 a_star;    // radius, angle, seed, heart
  uniform vec2 u_res, u_look;
  uniform float u_clock, u_unfurl, u_burst;
  varying vec3 v_colour;
  void main() {
    float r = a_star.x, seed = a_star.z, heart = a_star.w;
    float aspect = u_res.x / u_res.y;
    float spread = u_unfurl * u_unfurl * (3. - 2. * u_unfurl);
    float angle = a_star.y + u_clock * mix(.030, .050, heart) + (1. - spread) * (2.5 - r * 3.);
    float size = mix(.27, .19, step(aspect, .8)) * (1. + u_burst * u_burst * .5);
    vec2 p = vec2(cos(angle), sin(angle)) * r * size * (.25 + .75 * spread);
    p.y *= .40;
    p.y += (seed - .5) * .012 * (1. - r);
    p = vec2(.985 * p.x - .174 * p.y, .174 * p.x + .985 * p.y);     // a slight tilt
    p += vec2(0., mix(.275, .27, step(aspect, .8))) - u_look * .016;
    gl_Position = vec4(p.x / aspect * 2., p.y * 2., 0., 1.);
    float spark = step(.992, seed);
    gl_PointSize = (1. + seed * 1.1 + spark * 2.) * u_res.y / 900.;
    vec3 warm = vec3(1., .80, .50), ice = vec3(.55, .74, 1.), rose = vec3(.82, .58, .98);
    vec3 colour = mix(warm, mix(ice, rose, step(.7, fract(seed * 7.3))), smoothstep(.16, .52, r));
    float twinkle = .7 + .3 * sin(u_clock * (1. + seed * 4.) + seed * 80.);
    v_colour = colour * twinkle * spread * mix(.34, .15, smoothstep(.4, 1., r)) * (1. + spark);
  }
`
const galaxyFragment = `
  precision mediump float;
  varying vec3 v_colour;
  void main() {
    float m = smoothstep(.5, .05, length(gl_PointCoord - .5));
    gl_FragColor = vec4(v_colour * m, 0.);
  }
`

function stars(count) {
  let s = 5
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647
  const data = new Float32Array(count * 4)
  const heart = Math.round(count * .26)
  for (let i = 0; i < count; i++) {
    if (i < heart) {
      data.set([Math.sqrt(i / heart) * .27 + .008, i * 2.399963, rnd(), 1], i * 4)
    } else {
      const r = .2 + .8 * Math.pow(rnd(), 1.25)
      const scatter = (rnd() + rnd() + rnd() - 1.5) * (.5 + r * .35)
      data.set([r + (rnd() - .5) * .04, (i % 3) * 2.0944 + Math.log(r + .1) * 4.4 + scatter, rnd(), 0], i * 4)
    }
  }
  return data
}

export function createSky(gl, link, small) {
  const programs = {
    deep: link(quad, deepSource),
    sky: link(quad, skySource),
    galaxy: link(galaxyVertex, galaxyFragment),
  }
  const where = (program, names) => Object.fromEntries(names.map(n => [n, gl.getUniformLocation(program, n)]))
  const u = {
    deep: where(programs.deep, ['u_size']),
    sky: where(programs.sky, ['u_deep', 'u_res', 'u_look', 'u_clock', 'u_rise']),
    galaxy: where(programs.galaxy, ['u_res', 'u_look', 'u_clock', 'u_unfurl', 'u_burst']),
  }
  const triangle = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const count = small ? 2200 : 4200
  const points = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, points)
  gl.bufferData(gl.ARRAY_BUFFER, stars(count), gl.STATIC_DRAW)
  const texture = gl.createTexture()
  const frame = gl.createFramebuffer()

  const feed = (program, buffer, name, size) => {
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    const location = gl.getAttribLocation(program, name)
    gl.disableVertexAttribArray(1)
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0)
  }

  return {
    resize(width, height) {
      const scale = Math.min(1, 1280 / width)
      const w = Math.max(2, Math.round(width * scale)), h = Math.max(2, Math.round(height * scale))
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D, key, value)
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
      gl.viewport(0, 0, w, h)
      gl.disable(gl.BLEND)
      feed(programs.deep, triangle, 'a_quad', 2)
      gl.uniform2f(u.deep.u_size, w, h)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, width, height)
      gl.activeTexture(gl.TEXTURE0)
    },
    draw({ width, height, clock, intro, look, burst }) {
      gl.disable(gl.BLEND)
      feed(programs.sky, triangle, 'a_quad', 2)
      gl.uniform1i(u.sky.u_deep, 1)
      gl.uniform2f(u.sky.u_res, width, height)
      gl.uniform2f(u.sky.u_look, look.x, look.y)
      gl.uniform1f(u.sky.u_clock, clock)
      gl.uniform1f(u.sky.u_rise, Math.min(1, intro / .55))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      feed(programs.galaxy, points, 'a_star', 4)
      gl.uniform2f(u.galaxy.u_res, width, height)
      gl.uniform2f(u.galaxy.u_look, look.x, look.y)
      gl.uniform1f(u.galaxy.u_clock, clock)
      gl.uniform1f(u.galaxy.u_unfurl, Math.min(1, intro / .6))
      gl.uniform1f(u.galaxy.u_burst, burst)
      gl.drawArrays(gl.POINTS, 0, count)
    },
    destroy() {
      gl.deleteTexture(texture)
      gl.deleteFramebuffer(frame)
      gl.deleteBuffer(triangle)
      gl.deleteBuffer(points)
      Object.values(programs).forEach(program => gl.deleteProgram(program))
    },
  }
}

// Some flowers hold a speck of starlight. The pointer joins the ones near it, the way people
// have always read the sky. Drawn in the same canvas: a second layer halves the frame rate.
const markVertex = `
  attribute vec4 a_mark;    // x, y in CSS pixels, size, brightness
  uniform vec2 u_view;
  varying float v_light;
  void main() {
    gl_Position = vec4(a_mark.x / u_view.x * 2. - 1., 1. - a_mark.y / u_view.y * 2., 0., 1.);
    gl_PointSize = a_mark.z;
    v_light = a_mark.w;
  }
`
const markFragment = `
  precision mediump float;
  uniform float u_line;
  varying float v_light;
  void main() {
    float d = length(gl_PointCoord - .5);
    // a bright pin with a soft breath of light around it
    float m = u_line > .5 ? 1. : smoothstep(.2, .04, d) + exp(-d * d * 22.) * .34;
    vec3 colour = u_line > .5 ? vec3(.72, .84, .86) : vec3(1., .95, .82);
    gl_FragColor = vec4(colour * v_light * m, 0.);
  }
`

export function createConstellations(gl, link) {
  const program = link(markVertex, markFragment)
  const view = gl.getUniformLocation(program, 'u_view')
  const isLine = gl.getUniformLocation(program, 'u_line')
  const buffer = gl.createBuffer()
  const LIMIT = 400
  const dots = new Float32Array(LIMIT * 4)
  const lines = new Float32Array(LIMIT * 2 * 2 * 4)
  let strength = 0

  const put = (data, mode) => {
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
    gl.uniform1f(isLine, mode === gl.LINES ? 1 : 0)
    gl.drawArrays(mode, 0, data.length / 4)
  }

  return {
    // stars: [{ x, y, seed, seen }] in CSS pixels
    draw({ width, height, ratio, clock, pointer, stars }) {
      const w = width / ratio, h = height / ratio
      const reach = Math.min(180, w * .34)
      const near = []
      let count = 0
      for (const star of stars) {
        if (count === LIMIT) break
        const d = pointer ? Math.hypot(star.x - pointer.x, star.y - pointer.y) : Infinity
        const lit = d < reach ? (1 - d / reach) * star.seen : 0
        if (lit > .04) near.push({ x: star.x, y: star.y, lit })
        const twinkle = .5 + .5 * Math.sin(clock * (.7 + star.seed) + star.seed * 40)
        dots.set([star.x, star.y, (7 + star.seed * 6 + lit * 7) * ratio, Math.min(1, star.seen * (.18 + .46 * twinkle ** 3) + lit)], count++ * 4)
      }
      strength += ((near.length > 1 ? 1 : 0) - strength) * .1
      // each lit flower reaches for its two closest lit neighbours
      let n = 0
      near.forEach((a, i) => {
        if (n + 16 > lines.length) return
        near
          .map((b, j) => ({ b, j, d: Math.hypot(a.x - b.x, a.y - b.y) }))
          .filter(o => o.j > i && o.d > 14 && o.d < 118)
          .sort((p, q) => p.d - q.d)
          .slice(0, 2)
          .forEach(({ b }) => {
            const light = Math.min(.42, strength * Math.min(a.lit, b.lit) * .8)
            lines.set([a.x, a.y, 1, light, b.x, b.y, 1, light], n)
            n += 8
          })
      })
      gl.useProgram(program)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.disableVertexAttribArray(1)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
      gl.uniform2f(view, w, h)
      if (n) put(lines.subarray(0, n), gl.LINES)
      if (count) put(dots.subarray(0, count * 4), gl.POINTS)
    },
    destroy() {
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}

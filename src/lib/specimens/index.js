import physarum from './physarum.js'
import web from './web.js'
import membrane from './membrane.js'
import nyctinasty from './nyctinasty.js'
import echo from './echo.js'
import phyllotaxis from './phyllotaxis.js'
import turing from './turing.js'

export { W, H } from './shared.js'

// keyed by project slug. `warm` steps are run first, so a specimen never appears empty.
export const makers = {
  awara: physarum,
  nocturne: web,
  munim: membrane,
  tuck: nyctinasty,
  furnace: echo,
  'whole-fruit': phyllotaxis,
  gamut: turing,
}

export function grow(slug) {
  const specimen = makers[slug]()
  specimen.still?.()
  for (let i = 0; i < specimen.warm; i++) specimen.step()
  return specimen
}

// The same growth in small slices, so the page never freezes while an organism matures.
// Returns a function that abandons it.
export function growGently(slug, ready) {
  const specimen = makers[slug]()
  specimen.still?.()
  let done = 0, timer = 0
  const slice = () => {
    const until = performance.now() + 8
    while (done < specimen.warm && performance.now() < until) { specimen.step(); done++ }
    if (done < specimen.warm) timer = setTimeout(slice, 8)
    else ready(specimen)
  }
  timer = setTimeout(slice, 0)
  return () => clearTimeout(timer)
}

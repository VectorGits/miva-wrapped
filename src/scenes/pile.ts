import Matter from 'matter-js'

const { Engine, Bodies, Body, Composite, Events } = Matter

/** Recorded frames per second. The physics runs twice as finely so fast blocks cannot slip through each other. */
export const FPS = 60
const STEP = 1000 / FPS / 2

/** The card the blocks land in: the floor they rest on and the highest the pile should reach. */
const FLOOR = 794
const CEILING = 402
const LEFT = 4
const RIGHT = 386

export interface Pile {
  /** Size of one block, in card pixels. */
  w: number
  h: number
  /** x, y and angle of every block, frame by frame from time 0. A block that has not appeared yet sits above the card. */
  frames: Float32Array[]
  /** When each block first hits something, in seconds. */
  hits: number[]
}

/** A small seeded generator, so a student sees the same pile every time. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function* run(drops: number[], w: number, h: number, seconds: number): Generator<void, Pile & { top: number }> {
  const roll = random(drops.length * 7919)
  const engine = Engine.create({ positionIterations: 10, velocityIterations: 8, enableSleeping: true })
  engine.gravity.y = 2.6
  const fixed = { isStatic: true, friction: 0.8 }
  Composite.add(engine.world, [
    Bodies.rectangle(195, FLOOR + 100, 600, 200, fixed),
    Bodies.rectangle(LEFT - 100, 0, 200, 2400, fixed),
    Bodies.rectangle(RIGHT + 100, 0, 200, 2400, fixed),
  ])

  // Blocks in a row fall down different lanes, so two never appear on top of each other.
  const lanes = Math.max(1, Math.floor((RIGHT - LEFT) / (w * 1.15)))
  const lane = (RIGHT - LEFT) / lanes
  const bodies: (Matter_Body | null)[] = drops.map(() => null)
  const hits = drops.map(() => Infinity)
  let now = 0
  Events.on(engine, 'collisionStart', ({ pairs }) => {
    for (const { bodyA, bodyB } of pairs) {
      for (const body of [bodyA, bodyB]) {
        const i = bodies.indexOf(body)
        if (i >= 0) hits[i] = Math.min(hits[i], now)
      }
    }
  })

  const frames: Float32Array[] = []
  for (let f = 0; f <= Math.round(seconds * FPS); f++) {
    now = f / FPS
    drops.forEach((at, i) => {
      if (bodies[i] || at > now) return
      // Every other pass runs the lanes the other way, to keep the heap from leaning.
      const slot = Math.floor(i / lanes) % 2 ? lanes - 1 - (i % lanes) : i % lanes
      const x = LEFT + lane * (slot + 0.5) + (roll() - 0.5) * (lane - w)
      const body = Bodies.rectangle(x, -40, w, h, {
        angle: (roll() - 0.5) * Math.PI * 2, restitution: 0.3, friction: 0.55, frictionAir: 0.008, chamfer: { radius: 4 },
      })
      Body.setVelocity(body, { x: (roll() - 0.5) * 3, y: 7 })
      Body.setAngularVelocity(body, (roll() - 0.5) * 0.14)
      Composite.add(engine.world, body)
      bodies[i] = body
    })
    const frame = new Float32Array(drops.length * 3)
    bodies.forEach((body, i) => frame.set(body ? [body.position.x, body.position.y, body.angle] : [-200, -200, 0], i * 3))
    frames.push(frame)
    Engine.update(engine, STEP)
    Engine.update(engine, STEP)
    yield
  }
  const top = Math.min(...bodies.map((body) => body?.bounds.min.y ?? FLOOR))
  return { w, h, frames, hits: hits.map((at) => Math.min(at, seconds)), top }
}

type Matter_Body = ReturnType<typeof Bodies.rectangle>

function* fitted(drops: number[], seconds: number): Generator<void, Pile> {
  // Loose blocks fill roughly two thirds of the space they heap up in.
  let h = Math.min(40, Math.sqrt(((RIGHT - LEFT) * (FLOOR - CEILING) * 0.8) / drops.length / 1.7))
  let result = yield* run(drops, h * 1.7, h, seconds)
  for (let tries = 0; result.top < CEILING && tries < 3; tries++) {
    h *= 0.9
    result = yield* run(drops, h * 1.7, h, seconds)
  }
  return result
}

/**
 * Drops one block at each time in drops, shrinking the blocks until the settled heap fits under the ceiling.
 * Working that out takes long enough to stall an animation, so work() does a few milliseconds of it at a time
 * and returns the pile once there is one. work(Infinity) finishes on the spot.
 */
export function pilePlan(drops: number[], seconds: number) {
  const job = fitted(drops, seconds)
  let done: Pile | undefined
  return function work(budget: number): Pile | undefined {
    const until = performance.now() + budget
    while (!done && performance.now() < until) {
      const next = job.next()
      if (next.done) done = next.value
    }
    return done
  }
}

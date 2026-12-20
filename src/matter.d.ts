// matter-js ships no types. This covers the little the courses pile uses.
declare module 'matter-js' {
  interface Point { x: number; y: number }
  interface Body {
    position: Point
    angle: number
    bounds: { min: Point; max: Point }
  }
  interface Engine { world: object; gravity: Point }
  const Matter: {
    Engine: {
      create(options?: Record<string, unknown>): Engine
      update(engine: Engine, delta: number): void
    }
    Bodies: { rectangle(x: number, y: number, width: number, height: number, options?: Record<string, unknown>): Body }
    Body: {
      setVelocity(body: Body, velocity: Point): void
      setAngularVelocity(body: Body, velocity: number): void
    }
    Composite: { add(world: object, body: Body | Body[]): void }
    Events: { on(engine: Engine, name: 'collisionStart', handler: (event: { pairs: { bodyA: Body; bodyB: Body }[] }) => void): void }
  }
  export default Matter
}

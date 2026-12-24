import { BufferGeometry, Color, InstancedMesh, Material, Matrix4, Vector3 } from "three";

const matrix = new Matrix4();

/** Exponential approach, independent of the frame rate. */
export const approach = (current: number, target: number, dt: number, rate = 7) =>
  Math.abs(target - current) < 1e-3 ? target : target + (current - target) * Math.exp(-rate * dt);

/** Many copies of one shape, each with a colour that eases and a height that opens up. */
export class Part {
  readonly mesh: InstancedMesh;
  private readonly now: Color[];
  private readonly goal: Color[];
  private opened = -1;
  private settled = false;

  constructor(
    geometry: BufferGeometry,
    material: Material,
    private readonly places: Vector3[],
    private readonly base: (i: number) => Color,
    private readonly lift: (i: number) => number = () => 0,
  ) {
    this.mesh = new InstancedMesh(geometry, material, places.length);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.now = places.map((_, i) => base(i).clone());
    this.goal = places.map((_, i) => base(i).clone());
    this.now.forEach((c, i) => this.mesh.setColorAt(i, c));
  }

  /** Colour of each copy: `null` is its own colour. */
  paint(colour: (i: number) => Color | null) {
    this.goal.forEach((goal, i) => goal.copy(colour(i) ?? this.base(i)));
    this.settled = false;
  }

  /** Returns true while something still moves. */
  update(dt: number, open: number) {
    let moving = false;
    if (open !== this.opened) {
      this.places.forEach((p, i) => {
        matrix.makeTranslation(p.x, p.y + this.lift(i) * open, p.z);
        this.mesh.setMatrixAt(i, matrix);
      });
      this.mesh.instanceMatrix.needsUpdate = true;
      this.mesh.computeBoundingSphere();
      this.opened = open;
      moving = true;
    }
    if (!this.settled) {
      const k = 1 - Math.exp(-9 * dt);
      let far = 0;
      this.now.forEach((now, i) => {
        const goal = this.goal[i];
        now.lerp(goal, k);
        far = Math.max(far, Math.abs(now.r - goal.r) + Math.abs(now.g - goal.g) + Math.abs(now.b - goal.b));
        this.mesh.setColorAt(i, now);
      });
      this.mesh.instanceColor!.needsUpdate = true;
      this.settled = far < 0.004;
      moving = true;
    }
    return moving;
  }
}

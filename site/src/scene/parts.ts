import { BufferGeometry, Color, InstancedMesh, Material, Matrix4, Vector3 } from "three";

const matrix = new Matrix4();

/** Exponential approach, independent of the frame rate. */
export const approach = (current: number, target: number, dt: number, rate = 7) =>
  Math.abs(target - current) < 1e-3 ? target : target + (current - target) * Math.exp(-rate * dt);

/** Many copies of one shape.  The colour and the height of each ease towards their goals. */
export class Part {
  readonly mesh: InstancedMesh;
  private readonly now: Color[];
  private readonly goal: Color[];
  private readonly up: number[];
  private readonly upGoal: number[];
  private placed = false;
  private settled = false;

  constructor(
    geometry: BufferGeometry,
    material: Material,
    private readonly places: Vector3[],
    private readonly base: (i: number) => Color,
  ) {
    this.mesh = new InstancedMesh(geometry, material, places.length);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.up = places.map(() => 0);
    this.upGoal = places.map(() => 0);
    this.now = places.map((_, i) => base(i).clone());
    this.goal = places.map((_, i) => base(i).clone());
    this.now.forEach((c, i) => this.mesh.setColorAt(i, c));
  }

  /** Colour of each copy: `null` is its own colour. */
  paint(colour: (i: number) => Color | null) {
    this.goal.forEach((goal, i) => goal.copy(colour(i) ?? this.base(i)));
    this.settled = false;
  }

  /** Jump to a colour and ease back from it. */
  flash(i: number, colour: Color, amount = 1) {
    this.now[i].lerp(colour, amount);
    this.settled = false;
  }

  /** How far each copy stands above its place. */
  raise(height: (i: number) => number) {
    this.upGoal.forEach((_, i) => { this.upGoal[i] = height(i); });
    this.placed = this.placed && this.up.every((y, i) => y === this.upGoal[i]);
  }

  /** Returns true while something still moves. */
  update(dt: number) {
    let moving = false;
    if (!this.placed) {
      this.places.forEach((p, i) => {
        this.up[i] = approach(this.up[i], this.upGoal[i], dt, 5);
        this.mesh.setMatrixAt(i, matrix.makeTranslation(p.x, p.y + this.up[i], p.z));
      });
      this.mesh.instanceMatrix.needsUpdate = true;
      this.mesh.computeBoundingSphere();
      this.placed = this.up.every((y, i) => y === this.upGoal[i]);
      moving = true;
    }
    if (!this.settled) {
      const k = 1 - Math.exp(-7 * dt);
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

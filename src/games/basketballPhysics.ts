export type ShotConfig = { angle: number; power: number };
export type BallPoint = { t: number; x: number; y: number; vx: number; vy: number };
export type ShotResult = { points: BallPoint[]; scored: boolean; contact: 'rim' | 'backboard' | null; landingX: number };

const START = { x: 0.72, y: 1.82 };
const RING_X = 7.62;
const RING_Y = 3.05;
const GRAVITY = 9.81;
const BALL_R = 0.12;

/** Deterministic fixed-step introductory projectile model; air drag and spin are omitted. */
export function simulateShot({ angle, power }: ShotConfig): ShotResult {
  const radians = angle * Math.PI / 180;
  let x = START.x, y = START.y;
  let vx = power * Math.cos(radians), vy = power * Math.sin(radians);
  const dt = 1 / 120;
  const points: BallPoint[] = [{ t: 0, x, y, vx, vy }];
  let contact: ShotResult['contact'] = null;
  let scored = false;
  let previousX = x, previousY = y, previousVy = vy;
  for (let i = 1; i <= 1200; i++) {
    const t = i * dt;
    previousX = x; previousY = y; previousVy = vy;
    x += vx * dt;
    vy -= GRAVITY * dt;
    y += vy * dt;

    // Backboard at x=8.22 m, with a small restitution bounce.
    if (!contact && previousX < 8.1 && x >= 8.1 && y >= 2.65 && y <= 4.05) {
      x = 8.1 - BALL_R;
      vx = -vx * 0.48;
      contact = 'backboard';
    }

    // Ring opening is 0.46 m wide. A score requires a downward crossing through it.
    const crossedRing = previousX < RING_X && x >= RING_X;
    if (!scored && crossedRing && previousVy < 0 && y - BALL_R <= RING_Y + 0.03 && y + BALL_R >= RING_Y - 0.28) {
      scored = true;
    }

    // Approximate front and back rim contact; bounce out instead of awarding a basket.
    for (const rimX of [RING_X - 0.26, RING_X + 0.26]) {
      const dx = x - rimX, dy = y - RING_Y;
      if (!scored && !contact && dx * dx + dy * dy <= (BALL_R + 0.055) ** 2) {
        contact = 'rim';
        vx = -vx * 0.48;
        vy = Math.abs(vy) * 0.34;
        x = previousX;
        y = previousY;
        break;
      }
    }
    points.push({ t, x, y, vx, vy });
    if (y <= BALL_R || (x < -0.5 && vx < 0) || t > 5) break;
  }
  return { points, scored, contact, landingX: x };
}

export const BASKETBALL_CONSTANTS = { start: START, ring: { x: RING_X, y: RING_Y }, gravity: GRAVITY };

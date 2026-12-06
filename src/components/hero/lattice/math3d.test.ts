import { describe, expect, it } from "vitest";
import { damp, length3, project, rotateYawPitch, vec3 } from "./math3d";

describe("math3d", () => {
  it("rotation preserves length", () => {
    const out = vec3();
    for (let i = 0; i < 50; i++) {
      const p = vec3(Math.sin(i), Math.cos(i * 1.7), Math.sin(i * 0.3));
      rotateYawPitch(p, i * 0.37, i * -0.21, out);
      expect(length3(out)).toBeCloseTo(length3(p), 10);
    }
  });

  it("a quarter yaw maps +X to −Z", () => {
    const out = rotateYawPitch(vec3(1, 0, 0), Math.PI / 2, 0, vec3());
    expect(out.x).toBeCloseTo(0);
    expect(out.z).toBeCloseTo(-1);
  });

  it("projects the origin to the screen centre with unit scale", () => {
    const screen = { x: 0, y: 0 };
    expect(project(vec3(0, 0, 0), 4, 100, 50, 10, screen)).toBe(1);
    expect(screen).toEqual({ x: 100, y: 50 });
  });

  it("nearer points project larger; points behind the camera are rejected", () => {
    const screen = { x: 0, y: 0 };
    expect(project(vec3(1, 0, 1), 4, 0, 0, 10, screen)).toBeGreaterThan(project(vec3(1, 0, -1), 4, 0, 0, 10, screen));
    expect(project(vec3(0, 0, 5), 4, 0, 0, 10, screen)).toBe(0);
  });

  it("damp halves the distance every half-life regardless of step size", () => {
    expect(damp(0, 1, 0.5, 0.5)).toBeCloseTo(0.5);
    const stepped = damp(damp(0, 1, 0.5, 0.25), 1, 0.5, 0.25);
    expect(stepped).toBeCloseTo(0.5);
  });
});

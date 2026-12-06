import { describe, expect, it } from "vitest";
import { tokenize } from "./highlight";

describe("tokenize", () => {
  it("round-trips the source exactly", () => {
    const src = 'public class Grid { // note\n  private int width = 10; string s = "a\\"b"; }';
    expect(tokenize(src).map((t) => t.text).join("")).toBe(src);
  });

  it("classifies tokens", () => {
    const types = Object.fromEntries(tokenize('[SerializeField] private float speed = 1.5f; // c\nvar p = GetPath("x");').map((t) => [t.text, t.type]));
    expect(types["[SerializeField]"]).toBe("attr");
    expect(types["private"]).toBe("keyword");
    expect(types["1.5f"]).toBe("number");
    expect(types["// c"]).toBe("comment");
    expect(types["GetPath"]).toBe("type");
    expect(types['"x"']).toBe("string");
  });

  it("does not treat keywords inside comments or strings as code", () => {
    const tokens = tokenize('// return if\n"while"');
    expect(tokens.filter((t) => t.type === "keyword")).toHaveLength(0);
  });
});

import { describe, expect, it } from "vitest";
import { classifyNumericError, expressionsEquivalent, parseQuantity, verifyExpression, verifyNumeric } from "@/lib/practice/verify";

describe("numeric verification", () => {
  const spec = { type: "numeric" as const, value: 12500, unit: "Pa" };

  it("accepts exact and within-tolerance values", () => {
    expect(verifyNumeric(spec, "12500").correct).toBe(true);
    expect(verifyNumeric(spec, "12,550").correct).toBe(true);
    expect(verifyNumeric(spec, "1.25e4").correct).toBe(true);
    expect(verifyNumeric(spec, "1.25 × 10^4").correct).toBe(true);
  });

  it("converts compatible units", () => {
    expect(verifyNumeric(spec, "12.5 kPa").correct).toBe(true);
    expect(verifyNumeric(spec, "12.5 kpa").correct).toBe(true);
    expect(parseQuantity("3.6 km/h", "m/s").value).toBeCloseTo(1, 6);
    // "min" is also a mathjs function; as a unit it must not be read as a call.
    expect(parseQuantity("8.5 min", "minute").value).toBeCloseTo(8.5, 6);
    expect(parseQuantity("2 hr", "minute").value).toBeCloseTo(120, 6);
    expect(parseQuantity("25 1/s", "s^-1").value).toBeCloseTo(25, 6);
    expect(parseQuantity("25/s", "s^-1").value).toBeCloseTo(25, 6);
    expect(parseQuantity("3 Hz", "s^-1").value).toBeCloseTo(3, 6);
    expect(parseQuantity("90 s", "minute").value).toBeCloseTo(1.5, 6);
  });

  it("flags incompatible units as a unit error", () => {
    const r = verifyNumeric(spec, "12.5 m/s");
    expect(r.correct).toBe(false);
    expect(r.errorType).toBe("unit");
  });

  it("classifies sign, magnitude, factor-of-two and rounding errors", () => {
    expect(classifyNumericError(-12500, 12500, 0.01).errorType).toBe("sign");
    expect(classifyNumericError(125, 12500, 0.01).errorType).toBe("unit");
    expect(classifyNumericError(25000, 12500, 0.01).errorType).toBe("algebraic");
    expect(classifyNumericError(12900, 12500, 0.01).errorType).toBe("rounding");
    expect(classifyNumericError(777, 12500, 0.01).errorType).toBe("unknown");
  });

  it("recognises template misconceptions first", () => {
    const r = classifyNumericError(9.81, 12500, 0.01, [
      { value: 9.81, errorType: "conceptual", message: "You used g instead of the pressure." },
    ]);
    expect(r.errorType).toBe("conceptual");
  });

  it("treats unreadable input as invalid, not wrong", () => {
    const r = verifyNumeric(spec, "twelve");
    expect(r.invalid).toBe(true);
  });
});

describe("expression equivalence", () => {
  it("detects algebraically equivalent forms", () => {
    expect(expressionsEquivalent("2*x*cos(x^2)", "cos(x^2)*2x", ["x"]).equivalent).toBe(true);
    expect(expressionsEquivalent("(x+1)^2", "x^2+2x+1", ["x"]).equivalent).toBe(true);
    expect(expressionsEquivalent("sqrt(2*P/rho)", "(2P/rho)^(1/2)", ["P", "rho"]).equivalent).toBe(true);
  });

  it("rejects non-equivalent forms and spots negation", () => {
    const r = expressionsEquivalent("-2x", "2x", ["x"]);
    expect(r.equivalent).toBe(false);
    expect(r.negated).toBe(true);
  });

  it("supports antiderivatives up to a constant", () => {
    expect(expressionsEquivalent("x^3 + 5", "x^3", ["x"], { upToConstant: true }).equivalent).toBe(true);
  });

  it("rejects unknown symbols with a helpful message", () => {
    const r = verifyExpression({ type: "expression", expr: "2x", variables: ["x"] }, "2y");
    expect(r.invalid).toBe(true);
    expect(r.message).toMatch(/Unknown symbol/);
  });

  it("does not allow evaluating arbitrary functions", () => {
    const r = verifyExpression({ type: "expression", expr: "2x", variables: ["x"] }, "import({}, {})");
    expect(r.correct).toBe(false);
  });
});

describe("choice options", () => {
  it("are shuffled per seed, consistently, and the correct answer moves", async () => {
    const { TEMPLATES } = await import("@/content/lessons");
    const { instantiate } = await import("@/lib/practice/generate");
    const choice = TEMPLATES.filter((t) => instantiate(t, 1).answer.type === "choice");
    expect(choice.length).toBeGreaterThan(0);
    const positions = new Set<number>();
    for (const t of choice) {
      for (let seed = 1; seed <= 40; seed++) {
        const a = instantiate(t, seed).answer;
        const b = instantiate(t, seed).answer;
        expect(a).toEqual(b);
        if (a.type === "choice" && !a.ordered) positions.add(a.correctIndex);
      }
    }
    // Authors write the correct option first; learners must not see it there every time.
    expect(positions.size).toBeGreaterThan(2);
  });
});

import { describe, it, expect } from "vitest";
import { clearAttempts, takeAttempt } from "./loginLimit";

const MINUTE = 60_000;
const START = 1_000_000;

describe("takeAttempt", () => {
  it("allows five tries, then none until fifteen minutes after the first", () => {
    for (let i = 0; i < 5; i++) expect(takeAttempt("login", "five", START + i * MINUTE)).toBe(0);
    expect(takeAttempt("login", "five", START + 5 * MINUTE)).toBe(10 * MINUTE);
    expect(takeAttempt("login", "five", START + 15 * MINUTE)).toBe(0);
  });

  it("counts a try before its password is checked, so guesses sent together are limited too", async () => {
    let checked = 0;
    const guess = async () => {
      if (takeAttempt("login", "together", START) > 0) return;
      await new Promise((done) => setTimeout(done, 5));
      checked += 1;
    };
    await Promise.all(Array.from({ length: 50 }, guess));
    expect(checked).toBe(5);
  });

  it("takes other spellings of a name as the same account", () => {
    for (const name of ["Admin", "admin ", "ADMIN", " admin", "admin"]) takeAttempt("login", name, START);
    expect(takeAttempt("login", "admin", START)).toBeGreaterThan(0);
  });

  it("keeps accounts, and the two kinds of check, apart", () => {
    for (let i = 0; i < 6; i++) takeAttempt("login", "a", START);
    expect(takeAttempt("login", "b", START)).toBe(0);
    expect(takeAttempt("confirm", "a", START)).toBe(0);
  });

  it("starts over after the right password", () => {
    for (let i = 0; i < 5; i++) takeAttempt("login", "right", START);
    clearAttempts("login", "Right");
    expect(takeAttempt("login", "right", START)).toBe(0);
  });
});

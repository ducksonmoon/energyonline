import { describe, it, expect } from "vitest";
import { passwordProblem } from "./password";

describe("passwordProblem", () => {
  it("takes a good password", () => {
    expect(passwordProblem("gol-abi-7-daryache", "maryam")).toBeNull();
    expect(passwordProblem("کلاه قرمزی ۷۷", "maryam")).toBeNull();
  });

  it.each([
    ["short", "abc123xyz"],
    ["a phone number", "09121234567"],
    ["a phone number in Persian digits", "۰۹۱۲۱۲۳۴۵۶۷"],
    ["a date", "1375/05/12 "],
    ["one letter over and over", "aaaaaaaaaaaa"],
    ["the user name with something after it", "Maryam-1375x"],
    ["the shop's name", "energie1405!"],
    ["what everyone tries first", "Password!2027"],
    ["longer than bcrypt reads", "abcdefgh ".repeat(9)],
  ])("refuses %s", (_, password) => {
    expect(passwordProblem(password, "maryam")).not.toBeNull();
  });
});

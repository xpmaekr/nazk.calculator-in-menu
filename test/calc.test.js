// Run with: node test/calc.test.js
// Calc.js is a QML JS module (the .pragma line is QML-only), so strip it and
// evaluate the rest in a plain VM context.
const fs = require("fs")
const path = require("path")
const vm = require("vm")
const assert = require("assert")

const file = path.join(__dirname, "..", "Calc.js")
const source = fs.readFileSync(file, "utf8").replace(/^\s*\.pragma library\s*/, "")
const context = { console }
vm.createContext(context)
vm.runInContext(
  source + "\nthis.Calc = { looksLike, evaluate, formatNumber, result, copyCommand };",
  context
)
const Calc = context.Calc

function evalShown(expr) {
  return Calc.formatNumber(Calc.evaluate(expr))
}

let passed = 0
function check(name, fn) {
  try {
    fn()
    passed++
  } catch (error) {
    console.error("FAIL " + name)
    throw error
  }
}

check("basic addition", () => assert.strictEqual(evalShown("8+1"), "9"))
check("parentheses", () => assert.strictEqual(evalShown("(2+3)*4"), "20"))
check("power", () => assert.strictEqual(evalShown("2^10"), "1024"))
check("modulo", () => assert.strictEqual(evalShown("15%4"), "3"))
check("decimal comma", () => assert.strictEqual(evalShown("3,5*2"), "7"))
check("decimal dot", () => assert.strictEqual(evalShown("3.5*2"), "7"))
check("unary minus", () => assert.strictEqual(evalShown("-5+10"), "5"))
check("spaces", () => assert.strictEqual(evalShown("  7 / 2 "), "3.5"))
check("one third", () => assert.strictEqual(evalShown("1/3"), "0.3333333333"))
check("zero", () => assert.strictEqual(evalShown("4-4"), "0"))
check("negative zero", () => assert.strictEqual(evalShown("-0*5"), "0"))
check("large exponent keeps exponent", () => assert.strictEqual(evalShown("10^30"), "1e+30"))
check("0.1+0.2", () => assert.strictEqual(evalShown("0.1+0.2"), "0.3"))

// Math functions and constants (also present in the bundled menu).
check("sin in radians", () => assert.strictEqual(evalShown("sin(0)"), "0"))
check("deg converts degrees", () => assert.strictEqual(evalShown("sin(deg(90))"), "1"))
check("pi constant", () => assert.strictEqual(evalShown("pi*1"), "3.1415926536"))
check("sqrt and abs", () => assert.strictEqual(evalShown("sqrt(2)*abs(-3)"), "4.2426406871"))
check("atan2 semicolon args", () => assert.strictEqual(evalShown("atan2(1;1)"), "0.7853981634"))
check("min max pow", () => assert.strictEqual(evalShown("max(2;pow(2;3);min(9;10))"), "9"))
check("factorial", () => assert.strictEqual(evalShown("fact(5)"), "120"))
check("log is base 10 and ln is natural", () => assert.strictEqual(evalShown("log(100)+ln(e)"), "3"))
check("hypot", () => assert.strictEqual(evalShown("hypot(3;4)"), "5"))
check("prototype names are not constants", () => assert.strictEqual(Calc.result("toString(1)"), null))
check("unknown function rejected", () => assert.strictEqual(Calc.result("foo(1)"), null))
check("function call alone looksLike", () => assert.strictEqual(Calc.looksLike("sqrt(4)"), true))

check("result shape", () => {
  const row = Calc.result("8+1")
  assert.ok(row)
  assert.strictEqual(row.query, "8+1")
  assert.strictEqual(row.shown, "9")
  assert.strictEqual(row.label, "8+1 = 9")
  assert.strictEqual(row.detail, "Enter to copy")
})

const invalid = [
  "",
  "   ",
  "42",
  "8+",
  "+",
  "abc",
  "2+abc",
  "1/0",
  "5%0",
  "(2+3",
  "2+3)",
  "2..3",
  "2.",
  "1,2,3",
  "1e5",
  "1+2 3",
  "0x10",
  "1/0+",
  "sqrt(4",
  "unknown(4)"
]
for (const query of invalid) {
  check("rejects " + JSON.stringify(query), () => {
    assert.strictEqual(Calc.result(query), null)
  })
}

check("looksLike only accepts operators and numbers", () => {
  assert.strictEqual(Calc.looksLike("8+1"), true)
  assert.strictEqual(Calc.looksLike("42"), false)
  assert.strictEqual(Calc.looksLike("apps"), false)
  assert.strictEqual(Calc.looksLike("2 + 2"), true)
})

check("copyCommand quotes both values", () => {
  const quote = (v) => "'" + String(v).replace(/'/g, "'\\''") + "'"
  const cmd = Calc.copyCommand("9", "8+1 = 9", quote)
  assert.ok(cmd.includes("wl-copy"))
  assert.ok(cmd.includes("notify-send"))
  assert.ok(cmd.includes("'9'"))
  assert.ok(cmd.includes("'8+1 = 9'"))
})

console.log(passed + " checks passed")

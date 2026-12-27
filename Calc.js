.pragma library

// Pure arithmetic calculator shared by the plugin's menu, its service bridge
// and any other menu that wants to embed the calculator.
//
// Query rules: digits, decimal separators, parentheses, operators, spaces and
// math function/constant names ("sin(pi/4)", "atan2(1;1)", "sqrt(2)*abs(-3)").
// An expression is evaluated by a small recursive-descent parser, never
// eval() or a shell. Multi-argument functions separate arguments with ";"
// because the comma is the decimal separator.

function looksLike(query) {
  var text = String(query || "").trim()
  if (!text) return false
  // Digits, decimal separators, parentheses, operators, spaces and
  // function/constant names.
  if (!/^[0-9a-zA-Z.,;()+\-*/^% ]+$/.test(text)) return false
  return /[+\-*/^%]|\(/.test(text)
}

function evaluate(expr) {
  // Recursive-descent parser over + - * / % ^ with parentheses, unary minus,
  // a comma accepted as the decimal separator, math functions and constants.
  // No eval(). Trig works in radians; deg() converts degrees.
  var src = String(expr || "").replace(/,/g, ".")
  var pos = 0

  var calcConsts = { pi: Math.PI, e: Math.E, tau: 2 * Math.PI }
  var calcFuncs = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan,
    asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2,
    deg: function (d) { return d * Math.PI / 180 },
    sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
    exp: Math.exp, ln: Math.log, log: Math.log10, log2: Math.log2,
    floor: Math.floor, ceil: Math.ceil, round: Math.round,
    min: Math.min, max: Math.max, pow: Math.pow,
    hypot: Math.hypot, sign: Math.sign, fact: function (n) {
      n = Math.round(n)
      if (n < 0 || n > 170) return NaN
      var r = 1
      for (var k = 2; k <= n; k++) r *= k
      return r
    }
  }
  function hasOwn(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key)
  }

  function skip() {
    while (pos < src.length && src.charAt(pos) === " ") pos++
  }

  function parseExpr() {
    var value = parseTerm()
    for (;;) {
      skip()
      var op = src.charAt(pos)
      if (op !== "+" && op !== "-") return value
      pos++
      var rhs = parseTerm()
      value = op === "+" ? value + rhs : value - rhs
    }
  }

  function parseTerm() {
    var value = parseFactor()
    for (;;) {
      skip()
      var op = src.charAt(pos)
      if (op !== "*" && op !== "/" && op !== "%") return value
      pos++
      var rhs = parseFactor()
      if ((op === "/" || op === "%") && rhs === 0) throw "division by zero"
      value = op === "*" ? value * rhs : op === "/" ? value / rhs : value % rhs
    }
  }

  function parseFactor() {
    skip()
    if (src.charAt(pos) === "-") { pos++; return -parseFactor() }
    if (src.charAt(pos) === "+") { pos++; return parseFactor() }
    return parsePower()
  }

  function parsePower() {
    var base = parseAtom()
    skip()
    if (src.charAt(pos) === "^") {
      pos++
      return Math.pow(base, parseFactor())
    }
    return base
  }

  function parseAtom() {
    skip()
    if (src.charAt(pos) === "(") {
      pos++
      var value = parseExpr()
      skip()
      if (src.charAt(pos) !== ")") throw "unbalanced parentheses"
      pos++
      return value
    }
    var start = pos
    // Function or constant name?
    if (/[a-zA-Z]/.test(src.charAt(pos))) {
      while (pos < src.length && /[a-zA-Z0-9_]/.test(src.charAt(pos))) pos++
      var name = src.slice(start, pos)
      if (hasOwn(calcConsts, name)) return calcConsts[name]
      if (!hasOwn(calcFuncs, name)) throw "unknown name: " + name
      skip()
      if (src.charAt(pos) !== "(") throw "expected ( after " + name
      pos++
      var args = []
      for (;;) {
        args.push(parseExpr())
        skip()
        if (src.charAt(pos) === ";") { pos++; continue }
        break
      }
      if (src.charAt(pos) !== ")") throw "unbalanced parentheses"
      pos++
      return calcFuncs[name].apply(null, args)
    }
    while (pos < src.length && /[0-9.]/.test(src.charAt(pos))) pos++
    if (start === pos) throw "not a number"
    var token = src.slice(start, pos)
    // Reject malformed numbers such as "2..3" or "2.": parseFloat would
    // silently stop at the first bad character instead of failing.
    if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(token)) throw "not a number"
    var num = parseFloat(token)
    if (isNaN(num)) throw "not a number"
    return num
  }

  var result = parseExpr()
  skip()
  if (pos !== src.length) throw "trailing characters"
  return result
}

function formatNumber(value) {
  if (!isFinite(value)) return ""
  if (value === 0) return "0"
  var abs = Math.abs(value)
  // Avoid floating-point noise for very small/large values and keep
  // exponential output intact (stripping trailing zeroes from "1e+30"
  // would corrupt the exponent).
  if (abs >= 1e15 || abs < 1e-9) return String(Number(value.toPrecision(12)))
  var fixed = value.toFixed(10)
  if (fixed.indexOf(".") !== -1) fixed = fixed.replace(/0+$/, "").replace(/\.$/, "")
  if (fixed === "" || fixed === "-") fixed = "0"
  return fixed
}

// null when the query is not a complete arithmetic expression.
function result(query) {
  var text = String(query || "").trim()
  if (!looksLike(text)) return null
  var shown
  try { shown = formatNumber(evaluate(text)) } catch (e) { return null }
  if (!shown) return null
  return {
    query: text,
    shown: shown,
    label: text + " = " + shown,
    detail: "Enter to copy"
  }
}

// Shell command that copies `shown` to the clipboard and notifies with `label`.
// `shellQuote` is Util.shellQuote from qs.Commons, passed in so this module
// stays free of QML imports and can be unit-tested with plain node.
function copyCommand(shown, label, shellQuote) {
  var value = String(shown || "")
  var message = String(label || value)
  return "sh -c \"printf %s " + shellQuote(value) + " | wl-copy; notify-send -t 2000 Calculator " + shellQuote(message) + "\""
}

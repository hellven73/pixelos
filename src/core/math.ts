// Recursive descent arithmetic parser: never evaluates JavaScript.
export function calculate(input: string): number {
  const tokens =
    input
      .replace(/π/g, "pi")
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .match(/(?:\d*\.\d+|\d+\.?\d*)(?:e[+-]?\d+)?|[a-z]+|[^\s]/gi) || [];
  let i = 0;
  function primary(): number {
    const t = tokens[i++];
    if (t === "+") return primary();
    if (t === "-") return -primary();
    if (t === "(") {
      const n = expr();
      if (tokens[i++] !== ")") throw Error("Missing )");
      return n;
    }
    if (t === "pi") return Math.PI;
    if (t === "e") return Math.E;
    if (t && /^[a-z]+$/i.test(t)) {
      const f: Record<string, (x: number) => number> = {
        sin: Math.sin,
        cos: Math.cos,
        tan: Math.tan,
        sqrt: Math.sqrt,
        log: Math.log10,
        ln: Math.log,
        abs: Math.abs,
      };
      if (!f[t]) throw Error("Unknown function");
      return f[t](primary());
    }
    if (!t || !/^\d|^\./.test(t)) throw Error("Enter a valid expression");
    return Number(t);
  }
  function power(): number {
    let n = primary();
    if (tokens[i] === "^") {
      i++;
      n = n ** power();
    }
    if (tokens[i] === "%") {
      i++;
      n /= 100;
    }
    return n;
  }
  function term(): number {
    let n = power();
    while (tokens[i] === "*" || tokens[i] === "/") {
      const op = tokens[i++];
      const v = power();
      n = op === "*" ? n * v : n / v;
    }
    return n;
  }
  function expr(): number {
    let n = term();
    while (tokens[i] === "+" || tokens[i] === "-") {
      const op = tokens[i++];
      const v = term();
      n = op === "+" ? n + v : n - v;
    }
    return n;
  }
  const n = expr();
  if (i !== tokens.length || !Number.isFinite(n))
    throw Error("Invalid calculation");
  return Number(n.toPrecision(12));
}

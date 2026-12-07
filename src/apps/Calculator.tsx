import { useState } from "react";
import { History, Delete } from "lucide-react";
import { calculate } from "../core/math";
import { useOS } from "../core/store";
export default function Calculator() {
  const s = useOS();
  const [input, setInput] = useState("");
  const [answer, setAnswer] = useState("0");
  const [mode, setMode] = useState("standard");
  const [unit, setUnit] = useState("km-mi");
  const [value, setValue] = useState("1");
  const evalInput = () => {
    try {
      const result = calculate(input);
      setAnswer(String(result));
      useOS.setState({
        calcHistory: [`${input} = ${result}`, ...s.calcHistory].slice(0, 50),
      });
    } catch (e) {
      setAnswer((e as Error).message);
    }
  };
  const conversions: Record<
    string,
    { label: string; calc: (n: number) => number; unit: string }
  > = {
    "km-mi": {
      label: "Kilometres to miles",
      calc: (n) => n * 0.621371,
      unit: "mi",
    },
    "mi-km": {
      label: "Miles to kilometres",
      calc: (n) => n / 0.621371,
      unit: "km",
    },
    "c-f": {
      label: "Celsius to Fahrenheit",
      calc: (n) => (n * 9) / 5 + 32,
      unit: "°F",
    },
    "f-c": {
      label: "Fahrenheit to Celsius",
      calc: (n) => ((n - 32) * 5) / 9,
      unit: "°C",
    },
    "kg-lb": {
      label: "Kilograms to pounds",
      calc: (n) => n * 2.20462,
      unit: "lb",
    },
    "cm-in": {
      label: "Centimetres to inches",
      calc: (n) => n / 2.54,
      unit: "in",
    },
  };
  return (
    <div className="calculator-app">
      <main>
        <div className="segmented">
          {["standard", "scientific", "convert"].map((m) => (
            <button
              key={m}
              className={mode === m ? "selected" : ""}
              onClick={() => setMode(m)}
            >
              {m}
            </button>
          ))}
        </div>
        {mode === "convert" ? (
          <div className="unit-converter">
            <label>
              Conversion
              <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                {Object.entries(conversions).map(([id, c]) => (
                  <option value={id} key={id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Value
              <input
                type="number"
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </label>
            <output>
              {Number(conversions[unit].calc(Number(value)).toFixed(6))}{" "}
              {conversions[unit].unit}
            </output>
          </div>
        ) : (
          <>
            <input
              className="calc-input"
              aria-label="Calculation"
              placeholder="0"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") evalInput();
                if (e.key === "Escape") {
                  setInput("");
                  setAnswer("0");
                }
              }}
            />
            <output className="calc-output">{answer}</output>
            {mode === "scientific" && (
              <div className="scientific-keys">
                {[
                  "sin(",
                  "cos(",
                  "tan(",
                  "sqrt(",
                  "log(",
                  "ln(",
                  "pi",
                  "e",
                  "^",
                  "(",
                  ")",
                  "abs(",
                ].map((k) => (
                  <button key={k} onClick={() => setInput((v) => v + k)}>
                    {k}
                  </button>
                ))}
                <small>Angles in radians</small>
              </div>
            )}
            <div className="calc-keys">
              {[
                "AC",
                "%",
                "⌫",
                "/",
                "7",
                "8",
                "9",
                "*",
                "4",
                "5",
                "6",
                "-",
                "1",
                "2",
                "3",
                "+",
                "±",
                "0",
                ".",
                "=",
              ].map((k) => (
                <button
                  key={k}
                  className={
                    k === "=" ? "equals" : /[/*+\-]/.test(k) ? "operator" : ""
                  }
                  onClick={() => {
                    if (k === "=") evalInput();
                    else if (k === "AC") {
                      setInput("");
                      setAnswer("0");
                    } else if (k === "⌫") setInput((v) => v.slice(0, -1));
                    else if (k === "±") setInput((v) => "-(" + v + ")");
                    else setInput((v) => v + k);
                  }}
                >
                  {k === "*" ? "×" : k === "/" ? "÷" : k}
                </button>
              ))}
            </div>
          </>
        )}
      </main>
      <aside>
        <h3>
          <History size={16} /> History
        </h3>
        {s.calcHistory.length ? (
          <>
            <button
              className="plain-link"
              onClick={() => useOS.setState({ calcHistory: [] })}
            >
              Clear history
            </button>
            {s.calcHistory.map((h, i) => (
              <button key={i} onClick={() => setInput(h.split(" = ")[0])}>
                {h}
              </button>
            ))}
          </>
        ) : (
          <p className="muted">Your calculations will appear here.</p>
        )}
      </aside>
    </div>
  );
}

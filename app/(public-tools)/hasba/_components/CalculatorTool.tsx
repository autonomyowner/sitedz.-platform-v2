"use client";

import { useMemo, useState } from "react";
import { computeProfit, DEFAULT_INPUTS, type CalcInputs } from "../_lib/calc";
import { InputsPanel } from "./InputsPanel";
import { ResultsPanel } from "./ResultsPanel";

export function CalculatorTool() {
  const [inputs, setInputs] = useState<CalcInputs>(DEFAULT_INPUTS);
  const onChange = (patch: Partial<CalcInputs>) => setInputs((prev) => ({ ...prev, ...patch }));
  const result = useMemo(() => computeProfit(inputs), [inputs]);

  return (
    <div className="max-w-5xl mx-auto px-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl ring-1 ring-slate-200 p-5 sm:p-6">
          <InputsPanel inputs={inputs} onChange={onChange} />
        </div>
        <ResultsPanel inputs={inputs} result={result} />
      </div>
    </div>
  );
}

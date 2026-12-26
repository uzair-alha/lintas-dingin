"use client";

import { useState } from "react";
import { PROCESS_STEPS } from "@/data/coldchain";

export function ProcessTimeline() {
  const [activeIdx, setActiveIdx] = useState(0);

  return (
    <div>
      {/* Animated horizontal track on desktop */}
      <div className="relative mb-10 hidden h-[2px] w-full bg-[var(--hairline)] lg:block">
        <div
          className="absolute left-0 top-0 h-[2px] bg-[var(--accent)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ width: `${((activeIdx + 1) / PROCESS_STEPS.length) * 100}%` }}
        />
      </div>

      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {PROCESS_STEPS.map((item, idx) => {
          const active = idx === activeIdx;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => setActiveIdx(idx)}
              onMouseEnter={() => setActiveIdx(idx)}
              className={`group flex flex-col items-start justify-start rounded-xl p-6 text-left transition-colors duration-300 ${
                active
                  ? "bg-[var(--bg-stone)]"
                  : "bg-transparent hover:bg-[var(--bg-stone)]/50"
              }`}
            >
              <span
                className={`text-[36px] font-medium leading-none tracking-[-0.03em] tabular-nums transition-colors duration-300 ${
                  active ? "text-[var(--accent)]" : "text-[var(--ink-muted)]/45"
                }`}
              >
                {item.step}
              </span>
              <h3 className="mt-6 text-[19px] font-medium text-[var(--ink)]">
                {item.title}
              </h3>
              <p className="mt-2.5 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                {item.desc}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

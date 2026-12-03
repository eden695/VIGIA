import React from 'react';
import { ArrowRight } from 'lucide-react';
import { PedagogicalDiagram } from '../types';

interface PedagogicalDiagramViewProps {
  diagram: PedagogicalDiagram;
  compact?: boolean;
}

export const PedagogicalDiagramView: React.FC<PedagogicalDiagramViewProps> = ({ diagram, compact }) => {
  const items = diagram.items || [];

  return (
    <figure className={`rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F7F4EC] dark:bg-[#171A21] ${compact ? 'p-4' : 'p-6'} my-6`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div>
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#C2410C] dark:text-[#FB923C]">
            Illustration pédagogique · {diagram.type}
          </span>
          <h4 className="text-base sm:text-lg font-serif-display font-bold text-[#141414] dark:text-white mt-0.5">
            {diagram.title}
          </h4>
        </div>
      </div>

      {diagram.type === 'pyramid' ? (
        <div className="flex flex-col items-center gap-2 py-2">
          {items.map((item, idx) => {
            const widths = ['w-[58%]', 'w-[72%]', 'w-[86%]', 'w-full', 'w-full', 'w-full'];
            const wClass = widths[idx] || 'w-full';
            return (
              <div
                key={idx}
                className={`${wClass} rounded-lg px-4 py-3 text-center border transition-colors ${
                  idx === 0
                    ? 'bg-[#C2410C] text-white border-[#C2410C]'
                    : 'bg-white dark:bg-[#1F232C] text-[#141414] dark:text-stone-100 border-stone-200 dark:border-stone-700'
                }`}
              >
                <div className="text-[11px] font-mono font-semibold opacity-80">{item.metric}</div>
                <div className="text-sm font-bold">{item.label}</div>
                <div className="text-xs opacity-85 mt-0.5">{item.detail}</div>
              </div>
            );
          })}
        </div>
      ) : diagram.type === 'matrix' || diagram.type === 'comparison' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-lg bg-white dark:bg-[#1F232C] border border-stone-200 dark:border-stone-700 p-4"
            >
              <div className="text-[11px] font-mono font-semibold text-[#C2410C] dark:text-[#FB923C]">
                {item.metric}
              </div>
              <div className="text-sm font-bold text-[#141414] dark:text-white mt-1">{item.label}</div>
              <p className="text-xs text-stone-600 dark:text-stone-300 mt-1.5 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
          {items.slice(0, 4).map((item, idx) => (
            <div key={idx} className="relative flex items-stretch gap-2">
              <div className="flex-1 rounded-lg bg-white dark:bg-[#1F232C] border border-stone-200 dark:border-stone-700 p-3.5 flex flex-col">
                <div className="text-[11px] font-mono font-bold text-[#C2410C] dark:text-[#FB923C]">
                  {item.metric}
                </div>
                <div className="text-sm font-bold text-[#141414] dark:text-white mt-1">{item.label}</div>
                <p className="text-xs text-stone-600 dark:text-stone-300 mt-1.5 leading-relaxed flex-1">
                  {item.detail}
                </p>
              </div>
              {idx < Math.min(items.length, 4) - 1 && (
                <div className="hidden md:flex items-center text-stone-400">
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <figcaption className="text-xs italic text-stone-600 dark:text-stone-400 mt-4 pt-3 border-t border-stone-200/80 dark:border-stone-800">
        {diagram.caption}
      </figcaption>
    </figure>
  );
};

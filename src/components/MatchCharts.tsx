import React, { useState } from 'react';
import { ComputedInnings, Team } from '../types/cricket';

interface WormChartProps {
  inn1: ComputedInnings;
  inn2?: ComputedInnings;
  team1?: Team;
  team2?: Team;
  maxOvers: number;
}

export const WormChart: React.FC<WormChartProps> = ({ inn1, inn2, team1, team2, maxOvers }) => {
  const [hoverOver, setHoverOver] = useState<number | null>(null);

  const width = 620;
  const height = 240;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxRuns = Math.max(
    100,
    Math.ceil(
      Math.max(
        inn1.runs,
        inn2?.runs ?? 0,
        ...inn1.wormPoints.map((p) => p.runs),
        ...(inn2?.wormPoints.map((p) => p.runs) ?? [0])
      ) / 25
    ) * 25 + 10
  );

  const xScale = (over: number) => padL + (Math.min(over, maxOvers) / maxOvers) * plotW;
  const yScale = (runs: number) => padT + plotH - (runs / maxRuns) * plotH;

  const pathFor = (pts: ComputedInnings['wormPoints']) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xScale(p.over).toFixed(1)} ${yScale(p.runs).toFixed(1)}`).join(' ');

  const wicketDots = (inn: ComputedInnings, color: string) => {
    const dots: Array<{ x: number; y: number; key: string; info: string }> = [];
    let running = 0;
    let legal = 0;
    for (const ev of inn.innings.events) {
      running += ev.totalRuns;
      if (ev.isLegal) legal += 1;
      if (ev.isWicket) {
        dots.push({
          x: xScale(legal / 6),
          y: yScale(running),
          key: ev.id,
          info: `${running} (${Math.floor(legal / 6)}.${legal % 6})`,
        });
      }
    }
    return dots.map((d) => (
      <circle
        key={d.key}
        cx={d.x}
        cy={d.y}
        r={4}
        fill="#FFFFFF"
        stroke={color}
        strokeWidth={2.2}
      >
        <title>Wicket at {d.info}</title>
      </circle>
    ));
  };

  const c1 = team1?.primaryColor ?? '#0E2A47';
  const c2 = team2?.primaryColor ?? '#D49E2A';
  const yTicks = 4;

  const pointAtOver = (inn: ComputedInnings | undefined, ov: number) => {
    if (!inn) return null;
    const match = inn.overSummaries.find((o) => o.overNumber === ov);
    return match ? `${match.totalScoreAfter}/${match.totalWicketsAfter}` : null;
  };

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h4 className="text-sm font-bold text-ink">Run Progression (Worm Chart)</h4>
          <p className="text-[11px] text-ink-muted">Cumulative runs comparison · Circles mark wickets</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <span className="flex items-center gap-1.5 text-ink">
            <span className="w-3 h-0.5 rounded-full inline-block" style={{ backgroundColor: c1 }} />
            {team1?.shortName ?? 'INN 1'} ({inn1.runs}/{inn1.wickets})
          </span>
          {inn2 && (
            <span className="flex items-center gap-1.5 text-ink">
              <span className="w-3 h-0.5 rounded-full inline-block" style={{ backgroundColor: c2 }} />
              {team2?.shortName ?? 'INN 2'} ({inn2.runs}/{inn2.wickets})
            </span>
          )}
        </div>
      </div>

      <div className="relative w-full overflow-x-auto no-scrollbar">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[340px] h-auto select-none">
          {/* Horizontal grid lines */}
          {Array.from({ length: yTicks + 1 }, (_, i) => {
            const val = Math.round((maxRuns / yTicks) * i);
            const y = yScale(val);
            return (
              <g key={i}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-700/70"
                  strokeDasharray={i === 0 ? undefined : '3 3'}
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  className="fill-slate-500 dark:fill-slate-400 tabular-nums"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* X-axis over labels */}
          {Array.from({ length: Math.floor(maxOvers / 2) + 1 }, (_, i) => i * 2).map((ov) => (
            <text
              key={ov}
              x={xScale(ov)}
              y={height - 10}
              textAnchor="middle"
              fontSize="10"
              className="fill-slate-500 dark:fill-slate-400 tabular-nums"
            >
              {ov}
            </text>
          ))}

          {/* Hover vertical guideline */}
          {hoverOver !== null && (
            <line
              x1={xScale(hoverOver)}
              y1={padT}
              x2={xScale(hoverOver)}
              y2={padT + plotH}
              stroke="#D49E2A"
              strokeWidth={1.2}
              strokeDasharray="3 3"
            />
          )}

          {/* Innings 1 line */}
          <path d={pathFor(inn1.wormPoints)} fill="none" stroke={c1} strokeWidth={2.5} strokeLinejoin="round" />
          {/* Innings 2 line */}
          {inn2 && (
            <path d={pathFor(inn2.wormPoints)} fill="none" stroke={c2} strokeWidth={2.8} strokeLinejoin="round" />
          )}

          {/* Wicket markers */}
          {wicketDots(inn1, c1)}
          {inn2 && wicketDots(inn2, c2)}

          {/* Invisible hover columns */}
          {Array.from({ length: maxOvers }, (_, i) => i + 1).map((ov) => (
            <rect
              key={ov}
              x={xScale(ov - 0.5)}
              y={padT}
              width={plotW / maxOvers}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverOver(ov)}
              onMouseLeave={() => setHoverOver(null)}
            />
          ))}
        </svg>

        {hoverOver !== null && (
          <div className="absolute top-2 right-3 bg-[#081B2E] text-white text-[11px] rounded-lg px-2.5 py-1.5 shadow-md pointer-events-none">
            <div className="font-bold text-[#F7DC88] mb-0.5">After Over {hoverOver}</div>
            <div>{team1?.shortName}: {pointAtOver(inn1, hoverOver) ?? '—'}</div>
            {inn2 && <div>{team2?.shortName}: {pointAtOver(inn2, hoverOver) ?? '—'}</div>}
          </div>
        )}
      </div>
    </div>
  );
};

interface ManhattanChartProps {
  inn1: ComputedInnings;
  inn2?: ComputedInnings;
  team1?: Team;
  team2?: Team;
  maxOvers: number;
}

export const ManhattanChart: React.FC<ManhattanChartProps> = ({ inn1, inn2, team1, team2, maxOvers }) => {
  const [hovered, setHovered] = useState<{ over: number; r1?: number; w1?: number; r2?: number; w2?: number } | null>(null);

  const width = 620;
  const height = 220;
  const padL = 36;
  const padR = 12;
  const padT = 22;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxOvRuns = Math.max(
    18,
    ...inn1.overSummaries.map((o) => o.runs),
    ...(inn2?.overSummaries.map((o) => o.runs) ?? [0])
  );
  const yMax = Math.ceil(maxOvRuns / 5) * 5;

  const groupW = plotW / maxOvers;
  const barW = inn2 ? Math.max(4, groupW * 0.36) : Math.max(6, groupW * 0.6);
  const yScale = (r: number) => padT + plotH - (r / yMax) * plotH;

  const c1 = team1?.primaryColor ?? '#0E2A47';
  const c2 = team2?.primaryColor ?? '#D49E2A';

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h4 className="text-sm font-bold text-ink">Runs Per Over (Manhattan)</h4>
          <p className="text-[11px] text-ink-muted">Red dots above bars indicate wickets fallen in that over</p>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="flex items-center gap-1.5 text-ink">
            <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ backgroundColor: c1 }} />
            {team1?.shortName}
          </span>
          {inn2 && (
            <span className="flex items-center gap-1.5 text-ink">
              <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ backgroundColor: c2 }} />
              {team2?.shortName}
            </span>
          )}
        </div>
      </div>

      <div className="relative w-full overflow-x-auto no-scrollbar">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[340px] h-auto select-none">
          {[0, 0.33, 0.66, 1].map((t, i) => {
            const val = Math.round(yMax * t);
            const y = yScale(val);
            return (
              <g key={i}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-700/70"
                  strokeDasharray={i === 0 ? undefined : '3 3'}
                />
                <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="10" className="fill-slate-500 dark:fill-slate-400 tabular-nums">
                  {val}
                </text>
              </g>
            );
          })}

          {Array.from({ length: maxOvers }, (_, idx) => {
            const ov = idx + 1;
            const o1 = inn1.overSummaries.find((o) => o.overNumber === ov);
            const o2 = inn2?.overSummaries.find((o) => o.overNumber === ov);
            const gx = padL + idx * groupW;
            const center = gx + groupW / 2;

            return (
              <g
                key={ov}
                onMouseEnter={() =>
                  setHovered({ over: ov, r1: o1?.runs, w1: o1?.wickets, r2: o2?.runs, w2: o2?.wickets })
                }
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer"
              >
                <rect x={gx} y={padT} width={groupW} height={plotH} fill={hovered?.over === ov ? 'rgba(212,158,42,0.1)' : 'transparent'} />
                {o1 && (
                  <>
                    <rect
                      x={inn2 ? center - barW - 1 : center - barW / 2}
                      y={yScale(o1.runs)}
                      width={barW}
                      height={Math.max(2, padT + plotH - yScale(o1.runs))}
                      rx={2}
                      fill={c1}
                    />
                    {Array.from({ length: o1.wickets }, (_, wi) => (
                      <circle
                        key={wi}
                        cx={inn2 ? center - barW / 2 - 1 : center}
                        cy={yScale(o1.runs) - 6 - wi * 7}
                        r={3}
                        fill="#B82A25"
                      />
                    ))}
                  </>
                )}
                {o2 && (
                  <>
                    <rect
                      x={center + 1}
                      y={yScale(o2.runs)}
                      width={barW}
                      height={Math.max(2, padT + plotH - yScale(o2.runs))}
                      rx={2}
                      fill={c2}
                    />
                    {Array.from({ length: o2.wickets }, (_, wi) => (
                      <circle
                        key={wi}
                        cx={center + 1 + barW / 2}
                        cy={yScale(o2.runs) - 6 - wi * 7}
                        r={3}
                        fill="#DC2626"
                      />
                    ))}
                  </>
                )}
                <text x={center} y={height - 10} textAnchor="middle" fontSize="9.5" className="fill-slate-500 dark:fill-slate-400 tabular-nums">
                  {ov}
                </text>
              </g>
            );
          })}
        </svg>

        {hovered && (hovered.r1 !== undefined || hovered.r2 !== undefined) && (
          <div className="absolute top-1 right-2 bg-[#081B2E] text-white text-[11px] rounded-lg px-2.5 py-1.5 shadow-md pointer-events-none">
            <div className="font-bold text-[#F7DC88]">Over {hovered.over}</div>
            {hovered.r1 !== undefined && (
              <div>
                {team1?.shortName}: {hovered.r1} runs {hovered.w1 ? `(${hovered.w1}W)` : ''}
              </div>
            )}
            {hovered.r2 !== undefined && (
              <div>
                {team2?.shortName}: {hovered.r2} runs {hovered.w2 ? `(${hovered.w2}W)` : ''}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

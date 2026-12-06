"use client";

// 2층 한강 패티오 4D 연출: 그림 위에 실제 서울 시간·날씨를 덧씌운다.
// 낮(하늘 파랗게) · 노을(그림 그대로) · 밤(어둡게 + 롯데타워·다리·도시 불빛·타프 전구) · 비(타프 밖에만 빗줄기, 타프 위 빗방울, 처마 물방울, 강물 파문)
// 좌표는 모두 % (배경 그림 1024×640 기준으로 잰 값).

import type { CSSProperties } from "react";
import type { OfficeViewMode } from "./office-view";

export type Phase = "day" | "sunset" | "night";
type Rect = [number, number, number, number]; // x, y, w, h (%)

interface Geo {
  sky: Rect;
  river: Rect;
  deck: Rect; // 야외 베란다 바닥 (비가 닿는 곳)
  tarps: Rect[];
  bulbs: [number, number][];
  tower: [number, number] | null; // 롯데월드타워 꼭대기 근처
  bridgeY: number | null;
}

const GEO: Record<OfficeViewMode, Geo> = {
  "3d": {
    sky: [7.3, 3.9, 85.3, 13.6],
    river: [7.3, 17.5, 85.3, 7.5],
    deck: [8.5, 25, 41, 38],
    tarps: [
      [9, 29.5, 19, 32.5],
      [28, 29.5, 20, 32.5],
    ],
    bulbs: [
      [16.2, 37.5],
      [33.1, 37.5],
    ],
    tower: [65, 5.5],
    bridgeY: 18.8,
  },
  flat: {
    sky: [0.8, 0.8, 98.4, 11.4],
    river: [0.8, 12.2, 98.4, 7.3],
    deck: [0.8, 22, 48.6, 36],
    tarps: [
      [5, 27.5, 19.5, 28],
      [24.5, 27.5, 20.5, 28],
    ],
    bulbs: [
      [12.1, 35.8],
      [29.9, 35.8],
    ],
    tower: [67, 2],
    bridgeY: 14.5,
  },
  plan: {
    sky: [0, 0, 100, 9],
    river: [0, 9, 100, 13],
    deck: [1.25, 24, 47.5, 49],
    tarps: [[3.1, 27, 43.8, 35]],
    bulbs: [],
    tower: [66.8, 1],
    bridgeY: 13.5,
  },
};

const box = ([x, y, w, h]: Rect): CSSProperties => ({ position: "absolute", left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });

/** 비가 닿는 곳(창밖 + 야외 데크)만 보이고 타프 아래는 가리는 마스크 */
function rainMask(g: Geo): string {
  const r = ([x, y, w, h]: Rect, fill: string) => `<rect x='${x}' y='${y}' width='${w}' height='${h}' fill='${fill}'/>`;
  const band: Rect = [g.sky[0], g.sky[1], g.sky[2], g.river[1] + g.river[3] - g.sky[1]];
  // 마스크는 투명도로 읽히므로, SVG 안의 <mask>로 타프 자리를 진짜 투명하게 뚫는다
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><defs><mask id='m'>${r(band, "white")}${r(g.deck, "white")}${g.tarps.map((t) => r(t, "black")).join("")}</mask></defs><rect width='100' height='100' fill='white' mask='url(#m)'/></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

// 빗줄기 타일 (짧고 비스듬한 줄 여러 개)
const RAIN_TILE = (op: number) =>
  `url("data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='64'><g stroke='rgba(225,235,248,${op})' stroke-width='1.1' stroke-linecap='round'>` +
      [[4, 2], [18, 20], [31, 6], [42, 34], [10, 40], [26, 50], [37, 58], [2, 28]].map(([x, y]) => `<line x1='${x}' y1='${y}' x2='${x - 2.5}' y2='${y + 9}'/>`).join("") +
      `</g></svg>`,
  )}")`;

// 강 건너 도시 창문 불빛 (고정된 무작위 위치)
const CITY = Array.from({ length: 54 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12345.678;
  return { x: (a - Math.floor(a)) * 100, y: b - Math.floor(b), d: (i * 0.37) % 3 };
});

export function PatioAtmosphere({ view, phase, rain, label }: { view: OfficeViewMode; phase: Phase; rain: boolean; label?: string }) {
  const g = GEO[view];
  const band: Rect = [g.sky[0], g.sky[1], g.sky[2], g.river[1] + g.river[3] - g.sky[1]];
  const outdoor: Rect[] = [band, g.deck];
  const night = phase === "night";
  const plan = view === "plan";
  const mask = rainMask(g);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* ── 하늘·강 색 ── */}
      {phase === "day" && (
        <>
          <div style={{ ...box(g.sky), background: "linear-gradient(#7fbcf2, #cfe8fb)", mixBlendMode: "color", opacity: rain ? 0.35 : 0.75 }} />
          <div style={{ ...box(g.sky), background: "rgba(255,255,255,0.12)", mixBlendMode: "screen" }} />
          <div style={{ ...box(g.river), background: "#3f86c2", mixBlendMode: "color", opacity: 0.55 }} />
        </>
      )}
      {night && (
        <>
          <div className="absolute inset-0" style={{ background: "rgba(10,16,42,0.32)", mixBlendMode: "multiply" }} />
          {outdoor.map((r, i) => (
            <div key={i} style={{ ...box(r), background: "rgba(10,16,42,0.42)", mixBlendMode: "multiply" }} />
          ))}
          <div style={{ ...box(g.sky), background: "linear-gradient(#0b1433, #27365e)", mixBlendMode: "multiply", opacity: 0.85 }} />
        </>
      )}
      {rain && (
        <>
          <div style={{ ...box(g.sky), background: "#8e98a6", mixBlendMode: "color", opacity: 0.8 }} />
          <div style={{ ...box(band), background: "rgba(150,160,176,0.55)", mixBlendMode: "multiply" }} />
          <div className="absolute inset-0" style={{ background: "rgba(176,186,200,0.28)", mixBlendMode: "multiply" }} />
        </>
      )}

      {/* ── 강물 반짝임 ── */}
      <div
        className="atm-shimmer"
        style={{
          ...box(g.river),
          mixBlendMode: "screen",
          opacity: night ? 0.35 : rain ? 0.15 : 0.45,
          backgroundImage: "repeating-linear-gradient(90deg, transparent 0 18px, rgba(255,240,210,0.55) 18px 22px, transparent 22px 46px)",
          backgroundSize: "200% 30%",
          backgroundRepeat: "repeat",
        }}
      />

      {/* ── 불빛 (노을·밤) ── */}
      {!plan && (phase !== "day" || rain) &&
        g.bulbs.map(([x, y], i) => (
          <div
            key={i}
            className="atm-glow"
            style={{
              position: "absolute",
              left: `${x - 7}%`,
              top: `${y - 9}%`,
              width: "14%",
              height: "18%",
              background: "radial-gradient(closest-side, rgba(255,214,140,0.95), rgba(255,190,100,0.35) 45%, transparent 75%)",
              mixBlendMode: "screen",
              opacity: night ? 1 : 0.6,
              animationDelay: `${i * 0.7}s`,
            }}
          />
        ))}
      {night && (
        <>
          {g.tower && (
            <>
              <div style={{ position: "absolute", left: `${g.tower[0] - 1.1}%`, top: `${g.tower[1]}%`, width: "2.2%", opacity: 0.75, height: `${g.sky[1] + g.sky[3] - g.tower[1]}%`, background: "linear-gradient(rgba(220,235,255,0.95), rgba(150,190,255,0.35))", mixBlendMode: "screen", filter: "blur(1.5px)", clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)" }} />
              <div className="atm-blink" style={{ position: "absolute", left: `${g.tower[0] - 0.4}%`, top: `${g.tower[1] - 0.5}%`, width: "0.8%", aspectRatio: "1", borderRadius: "999px", background: "#ff4a3a", boxShadow: "0 0 6px 2px rgba(255,70,50,0.8)" }} />
            </>
          )}
          {g.bridgeY != null && (
            <div className="atm-twinkle" style={{ position: "absolute", left: `${g.sky[0]}%`, width: `${g.sky[2]}%`, top: `${g.bridgeY - 0.6}%`, height: "1.2%", backgroundImage: "radial-gradient(circle, rgba(255,220,150,1) 0 1.4px, transparent 2px)", backgroundSize: "14px 100%", mixBlendMode: "screen" }} />
          )}
          {!plan &&
            CITY.map((c, i) => (
              <span
                key={i}
                className="atm-twinkle"
                style={{
                  position: "absolute",
                  left: `${g.sky[0] + (c.x / 100) * g.sky[2]}%`,
                  top: `${g.sky[1] + g.sky[3] * (0.62 + c.y * 0.34)}%`,
                  width: 2,
                  height: 2,
                  borderRadius: 1,
                  background: i % 4 ? "#ffd98a" : "#cfe2ff",
                  boxShadow: "0 0 3px rgba(255,220,140,0.9)",
                  animationDelay: `${c.d}s`,
                }}
              />
            ))}
        </>
      )}

      {/* ── 타프 바람결 ── */}
      {g.tarps.map((t, i) => (
        <div
          key={i}
          className={rain ? "atm-sway atm-sway-fast" : "atm-sway"}
          style={{
            ...box(t),
            backgroundImage: "linear-gradient(110deg, transparent 35%, rgba(255,255,255,0.55) 50%, transparent 65%)",
            backgroundSize: "260% 100%",
            mixBlendMode: "soft-light",
            opacity: night ? 0.35 : 0.8,
            animationDelay: `${i * 1.3}s`,
          }}
        />
      ))}

      {/* ── 비 ── */}
      {rain && (
        <>
          <div className="atm-rain" style={{ position: "absolute", inset: 0, backgroundImage: `${RAIN_TILE(0.75)}, ${RAIN_TILE(0.45)}`, backgroundSize: "48px 64px, 30px 40px", WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }} />
          {/* 타프 위 빗방울 */}
          {g.tarps.flatMap((t, ti) =>
            Array.from({ length: 7 }, (_, i) => {
              const fx = ((i * 37 + ti * 13) % 90) / 100 + 0.05;
              const fy = ((i * 53 + ti * 29) % 80) / 100 + 0.08;
              return (
                <span
                  key={`${ti}-${i}`}
                  className="atm-hit"
                  style={{ position: "absolute", left: `${t[0] + t[2] * fx}%`, top: `${t[1] + t[3] * fy}%`, width: 7, height: 4, marginLeft: -3, marginTop: -2, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.75)", animationDelay: `${(i * 0.29 + ti * 0.13) % 1.6}s` }}
                />
              );
            }),
          )}
          {/* 타프 끝 처마 물방울 */}
          {g.tarps.flatMap((t, ti) =>
            [0.08, 0.5, 0.92].map((fx, i) => (
              <span
                key={`d${ti}-${i}`}
                className="atm-drip"
                style={{ position: "absolute", left: `${t[0] + t[2] * fx}%`, top: `${t[1] + t[3]}%`, width: 2, height: 5, borderRadius: 2, background: "rgba(220,235,250,0.9)", animationDelay: `${(i * 0.45 + ti * 0.3) % 1.4}s` }}
              />
            )),
          )}
          {/* 강물 파문 */}
          {Array.from({ length: 10 }, (_, i) => (
            <span
              key={`r${i}`}
              className="atm-hit"
              style={{ position: "absolute", left: `${g.river[0] + g.river[2] * (((i * 41) % 95) / 100 + 0.02)}%`, top: `${g.river[1] + g.river[3] * (((i * 23) % 70) / 100 + 0.15)}%`, width: 10, height: 4, marginLeft: -5, borderRadius: "50%", border: "1px solid rgba(235,242,250,0.6)", animationDelay: `${(i * 0.37) % 1.6}s` }}
            />
          ))}
        </>
      )}

      {label && (
        <div className="absolute right-[1.5%] top-[1.5%] rounded-full bg-black/45 px-2 py-0.5 text-[10px] text-white backdrop-blur-sm sm:text-[11px]">{label}</div>
      )}
    </div>
  );
}

"use client";
/* eslint-disable @next/next/no-img-element -- 작은 정적 webp(배경·캐릭터). Vercel 이미지 최적화 비용을 피하려고 일반 img 사용 */

import { useEffect, useMemo, useRef, useState } from "react";
import { agentAbbr, type Org } from "@/lib/chain-of-command";
import {
  ART_LAYOUT,
  ISO_LAYOUT,
  BENCHES,
  CEO_SEAT,
  COMMANDER_DESK,
  DISCUSSION_TABLE,
  INTERN_SEATS,
  INTERN_TABLE,
  MEETING_ROOM_BOX,
  MEETING_SEATS,
  MEETING_TABLE,
  OFFICE_H,
  OFFICE_W,
  PLAN_LAYOUT,
  SEAT_COUNT,
  SMALL_ROOM_BOX,
  SMALL_SEATS,
  SMALL_TABLE,
  officeScene,
  sceneCounts,
  CAFE_SPOTS,
  MASSAGE_SPOTS,
  STAIRS2_BOX,
  VERANDA_BOX,
  CINEMA_BOX,
  CINEMA_SPOTS,
  LOUNGE2_BOX,
  RIVER_H,
  type Desk,
  type Floor as FloorNo,
  type Placement,
  type Spot,
} from "@/lib/office-scene";
import { MEETING_ROOM, UNIT_COLOR, type Agent, type Task } from "@/lib/types";
import { APP_ICON } from "./commander-room";
import { ORG_NAME } from "@/lib/brand";
import { PatioAtmosphere, type Phase } from "./patio-atmosphere";

type TimeSel = "live" | Phase;
type RainSel = "live" | "on" | "off";
const PHASE_LABEL: Record<Phase, string> = { day: "☀️ 낮", sunset: "🌇 노을", night: "🌙 밤" };

const pct = (x: number, y: number) => ({
  left: `${(x / OFFICE_W) * 100}%`,
  top: `${(y / OFFICE_H) * 100}%`,
});
const unitColor = (a: Agent) => UNIT_COLOR[a.unit ?? ""] ?? "#c9a25e";

/**
 * 실시간 사무실 (1단계: 코드로 그린 도면).
 * 크래프턴풍 오픈 오피스: 짙은 카펫, 검은 책상과 모니터, 유리벽 대장실·대회의실, 탕비실, 라운지.
 */
export function OfficeView({
  org,
  agents,
  tasks,
  working,
  now,
  size,
  onOpenRoom,
  onOpenTask,
  onExpand,
  view,
  onView,
  orgName,
}: {
  org: Org;
  agents: Agent[];
  tasks: Task[];
  working: Map<string, number>;
  now: number;
  size: "mini" | "full";
  onOpenRoom?: (id: string) => void;
  onOpenTask?: (id: string) => void;
  onExpand?: () => void;
  view: OfficeViewMode; // 3d = 입체 일러스트, flat = 평면 일러스트, plan = 코드 도면
  onView?: (v: OfficeViewMode) => void;
  orgName?: string;
}) {
  const art = view !== "plan";
  const layout =
    view === "3d" ? ISO_LAYOUT : view === "flat" ? ART_LAYOUT : PLAN_LAYOUT;
  const { placements, desks } = useMemo(
    () => officeScene(org, agents, tasks, working, now, layout),
    [org, agents, tasks, working, now, layout],
  );
  const counts = sceneCounts(placements);
  const [picked, setPicked] = useState<string | null>(null);
  const full = size === "full";
  // 층: 큰 화면은 1층·2층 전환, 미니맵은 1층 + 계단에 "2층 N명"
  const [floorSel, setFloorSel] = useState<FloorNo>(1);
  const floor: FloorNo = full ? floorSel : 1;
  const stairsOf = (f: FloorNo): Spot => (f === 1 ? layout.stairs : layout.f2.stairs);
  const here = placements.filter((p) => p.floor === floor);

  // 2층 4D: 서울 실제 시간·날씨 (10분마다), 미리보기로 바꿔 볼 수도 있다
  const [wx, setWx] = useState<{ phase: Phase; raining: boolean; live: boolean } | null>(null);
  const [timeSel, setTimeSel] = useState<TimeSel>("live");
  const [rainSel, setRainSel] = useState<RainSel>("live");
  useEffect(() => {
    if (!full || floor !== 2) return;
    let stop = false;
    const load = () =>
      fetch("/api/weather")
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => !stop && j && setWx(j))
        .catch(() => {});
    void load();
    const id = setInterval(load, 10 * 60_000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [full, floor]);
  const phase: Phase = timeSel === "live" ? wx?.phase ?? "sunset" : timeSel;
  const raining = rainSel === "live" ? Boolean(wx?.raining) : rainSel === "on";
  const preview = timeSel !== "live" || rainSel !== "live";
  const atmoLabel = `${raining ? "🌧 비 · " : ""}${PHASE_LABEL[phase]} · ${preview ? "미리보기" : wx?.live ? "서울 실시간" : "시각 기준"}`;
  const pickedP = here.find((p) => p.agent.id === picked) ?? null;

  // 층을 옮기는 사람: 떠나는 층에서는 계단까지 걸어가 사라지고, 도착하는 층에서는 계단에서 나타나 자리로 간다
  const lastSeen = useRef(new Map<string, { floor: FloorNo; pos: Spot }>());
  const [ghosts, setGhosts] = useState<{ key: string; p: Placement; to: Spot }[]>([]);
  const prevMap = lastSeen.current;
  useEffect(() => {
    const leaving: { key: string; p: Placement; to: Spot }[] = [];
    for (const p of placements) {
      const o = lastSeen.current.get(p.agent.id);
      if (o && o.floor !== p.floor && o.floor === floor)
        leaving.push({ key: `${p.agent.id}:${Date.now()}`, p: { ...p, floor: o.floor, pos: o.pos }, to: o.floor === 1 ? layout.stairs : layout.f2.stairs });
    }
    lastSeen.current = new Map(placements.map((p) => [p.agent.id, { floor: p.floor, pos: p.pos }]));
    if (!leaving.length) return;
    setGhosts((g) => [...g, ...leaving]);
    const keys = new Set(leaving.map((l) => l.key));
    setTimeout(() => setGhosts((g) => g.filter((x) => !keys.has(x.key))), 2800);
  }, [placements, floor, layout]);
  const bg = floor === 1 ? (view === "3d" ? OFFICE_BG_3D : OFFICE_BG) : view === "3d" ? OFFICE_BG_2F_3D : OFFICE_BG_2F;

  const map = (
    <div
      className="relative w-full overflow-hidden rounded-xl"
      style={{ aspectRatio: `${OFFICE_W} / ${OFFICE_H}` }}
      onClick={() => setPicked(null)}
    >
      {art && (
        <img
          key={bg}
          src={bg}
          alt=""
          className="absolute inset-0 h-full w-full select-none object-cover"
          draggable={false}
        />
      )}
      {floor === 1 ? (
        <Floor desks={desks} full={full} art={art} view={view} />
      ) : (
        <>
          {art && <PatioAtmosphere view={view} phase={phase} rain={raining} label={full ? atmoLabel : undefined} />}
          <Floor2 full={full} art={art} view={view} />
          {!art && <PatioAtmosphere view={view} phase={phase} rain={raining} label={full ? atmoLabel : undefined} />}
          <Cruise view={view} />
        </>
      )}
      {full && floor === 1 && (
        <ZoneButton
          {...layout.meetingBox}
          label="대회의실 대화 열기"
          onClick={() => onOpenRoom?.(MEETING_ROOM)}
        />
      )}
      {floor === 1 && <CeoToken full={full} pos={layout.ceo} />}
      <StairsBadge
        pos={stairsOf(floor)}
        full={full}
        text={floor === 1 ? `⬆ 2층 ${counts.floor2}명` : `⬇ 1층 ${placements.length - counts.floor2}명`}
        onClick={full ? () => setFloorSel(floor === 1 ? 2 : 1) : undefined}
      />
      {ghosts
        .filter((g) => g.p.floor === floor)
        .map((g) => (
          <Token key={g.key} p={g.p} fadeTo={g.to} full={full} art={art} depth={view === "3d"} active={false} onPick={() => {}} />
        ))}
      {here.map((p) => (
        <Token
          key={p.agent.id}
          enterFrom={(() => {
            const o = prevMap.get(p.agent.id);
            return o && o.floor !== p.floor ? stairsOf(p.floor) : undefined;
          })()}
          p={p}
          full={full}
          art={art}
          depth={view === "3d"}
          active={picked === p.agent.id}
          onPick={() =>
            setPicked((id) => (id === p.agent.id ? null : p.agent.id))
          }
        />
      ))}
      {full && pickedP && (
        <AgentCard
          p={pickedP}
          tasks={tasks}
          onOpenRoom={onOpenRoom}
          onOpenTask={onOpenTask}
          onClose={() => setPicked(null)}
        />
      )}
    </div>
  );

  if (!full) {
    return (
      <button
        onClick={onExpand}
        className="block w-full text-left"
        title="크게 보기"
      >
        <div className="mb-1.5 flex items-center justify-between px-0.5 text-[11px] text-ink-2">
          <span>🏢 실시간 사무실</span>
          <span className="text-muted">
            회의 {counts.meeting} · 업무 {counts.work} · 휴식 {counts.rest}
          </span>
        </div>
        {map}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 px-1">
        <span className="text-[15px] text-ink">
          🏢 {orgName ?? ORG_NAME} 본부 사무실
        </span>
        <span className="text-xs text-muted">
          실제 업무 흐름대로 움직입니다 · 사람을 누르면 지금 하는 일
        </span>
        <div className="ml-auto flex overflow-hidden rounded-full border border-line text-xs">
          {([1, 2] as FloorNo[]).map((f) => (
            <button
              key={f}
              onClick={() => setFloorSel(f)}
              className={`px-3 py-1.5 ${floor === f ? "bg-[#f6e4c9] text-brown-2" : "bg-card text-ink-2"}`}
            >
              {f === 1 ? "🏢 1층 사무실" : `🌊 2층 한강 패티오 (${counts.floor2})`}
            </button>
          ))}
        </div>
        {onView && (
          <div className="flex overflow-hidden rounded-full border border-line text-xs">
            {VIEW_MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => onView(m.id)}
                className={`px-3 py-1.5 ${view === m.id ? "bg-[#f6e4c9] text-brown-2" : "bg-card text-ink-2"}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {floor === 2 && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 text-xs">
          <span className="text-muted">🎞️ 4D</span>
          <div className="flex overflow-hidden rounded-full border border-line">
            {(["live", "day", "sunset", "night"] as TimeSel[]).map((t) => (
              <button key={t} onClick={() => setTimeSel(t)} className={`px-2.5 py-1 ${timeSel === t ? "bg-[#f6e4c9] text-brown-2" : "bg-card text-ink-2"}`}>
                {t === "live" ? "🛰️ 실시간" : PHASE_LABEL[t]}
              </button>
            ))}
          </div>
          <button
            onClick={() => setRainSel((r) => (r === "live" ? "on" : r === "on" ? "off" : "live"))}
            className={`rounded-full border px-2.5 py-1 ${rainSel === "on" ? "border-[#9fb6cf] bg-[#e3edf7] text-[#2f5578]" : "border-line bg-card text-ink-2"}`}
          >
            🌧 비: {rainSel === "live" ? `실시간(${wx?.raining ? "옴" : "안 옴"})` : rainSel === "on" ? "켬" : "끔"}
          </button>
        </div>
      )}
      <div className="flex flex-wrap gap-1.5 text-xs">
        <Pill>🏛️ 회의 중 {counts.meeting}</Pill>
        <Pill>⌨️ 업무 중 {counts.work}</Pill>
        <Pill>☕ 휴식 {counts.rest}</Pill>
        <Pill>
          👥 출근 {placements.length}명 · 좌석 {SEAT_COUNT}석 (인턴석{" "}
          {INTERN_SEATS.length})
        </Pill>
        <Pill>
          🕘{" "}
          {new Date(now).toLocaleTimeString("ko-KR", {
            hour: "numeric",
            minute: "2-digit",
            timeZone: "Asia/Seoul",
          })}
        </Pill>
      </div>
      <div className="no-scrollbar overflow-x-auto rounded-2xl border border-line bg-[#1d1f23] p-1.5 sm:p-2">
        <div className="min-w-[640px]">{map}</div>
      </div>
      <p className="-mt-1 px-1 text-[10px] text-muted md:hidden">
        ← 옆으로 밀어서 사무실 전체 보기 →
      </p>
      <p className="px-1 text-[11px] leading-relaxed text-muted">
        파티션 없는 오픈 플로어입니다. 대장이 지시를 내리면 대장·참모가
        대회의실에, 참모가 부대원에게 일을 나눌 때는 소회의실에 모입니다.
        배정받은 부대원은 부대 공용 테이블 자기 자리로 가서 일합니다. 맡은 일이
        없으면 1층 탕비실·라운지나, 계단으로 올라가 2층 한강 패티오(안마의자·카페·타프
        베란다)에서 쉽니다. 계단 표시를 누르면 층이 바뀝니다. 대회의실을 누르면 그 대화방이 열립니다.
      </p>
    </div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-line bg-card px-2.5 py-1 text-ink-2">
      {children}
    </span>
  );
}

function ZoneButton({
  x,
  y,
  w,
  h,
  label,
  onClick,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="absolute rounded-lg transition hover:bg-white/5"
      style={{
        ...pct(x, y),
        width: `${(w / OFFICE_W) * 100}%`,
        height: `${(h / OFFICE_H) * 100}%`,
      }}
    />
  );
}

/** 사단장(사용자) 자리 표시 */
function CeoToken({
  full,
  pos,
}: {
  full: boolean;
  pos: { x: number; y: number };
}) {
  return (
    <div
      className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
      style={pct(pos.x, pos.y)}
      title="사단장"
    >
      {full ? (
        <div className="flex flex-col items-center">
          <span
            className="grid h-8 w-8 place-items-center rounded-full bg-[#fbecd2] text-[16px] shadow-md"
            style={{
              boxShadow: "0 0 0 2px #c9a25e, 0 2px 6px rgba(0,0,0,.45)",
            }}
          >
            👑
          </span>
          <span className="mt-0.5 rounded bg-[#c9a25e] px-1 text-[9px] font-semibold leading-tight text-white">
            사단장
          </span>
        </div>
      ) : (
        <span
          className="grid h-[13px] w-[13px] place-items-center rounded-full bg-[#fbecd2] text-[8px] leading-none"
          style={{ boxShadow: "0 0 0 1px #c9a25e" }}
        >
          👑
        </span>
      )}
    </div>
  );
}

/** 배경: 1층(평면·3D) / 2층 한강 패티오(평면·3D) */
const OFFICE_BG = "/office/office-bg.webp";
const OFFICE_BG_3D = "/office/office-3d.webp";
const OFFICE_BG_2F = "/office/office-2f.webp";
const OFFICE_BG_2F_3D = "/office/office-2f-3d.webp";

/** 계단 위 표시: 다른 층 인원 수, 누르면 층 이동 */
/** 한강 유람선: 강 위를 천천히 지나간다 (보기마다 강물 위치가 달라 영역을 따로 둔다, % 단위) */
const CRUISE_LANE: Record<OfficeViewMode, { left: number; top: number; width: number; height: number; boat: number }> = {
  flat: { left: 0.8, top: 0, width: 98.4, height: 19.3, boat: 6.2 },
  "3d": { left: 7.3, top: 3.9, width: 85.4, height: 17.3, boat: 4.6 },
  plan: { left: 0, top: 9, width: 100, height: 12.6, boat: 6.5 },
};

function Cruise({ view }: { view: OfficeViewMode }) {
  const L = CRUISE_LANE[view];
  return (
    <div
      className="pointer-events-none absolute overflow-hidden"
      style={{ left: `${L.left}%`, top: `${L.top}%`, width: `${L.width}%`, height: `${L.height}%` }}
      aria-hidden
    >
      <div className="cruise-boat absolute bottom-[3%]" style={{ width: `${L.boat}%`, ["--bw" as string]: `${L.boat}%` }}>
        <svg viewBox="0 0 60 24" className="cruise-bob block h-auto w-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]">
          {/* 물살 */}
          <path d="M-4 21 Q 4 19 10 21" stroke="#f4efe6" strokeWidth="1.2" fill="none" opacity="0.7" />
          <path d="M-10 22.5 Q -2 21 4 22.5" stroke="#f4efe6" strokeWidth="1" fill="none" opacity="0.45" />
          {/* 선체 */}
          <path d="M3 14 H57 L52 21.5 H9 Z" fill="#f7f4ee" />
          <path d="M5 17.5 H55.4 L54.2 19.3 H6.6 Z" fill="#26476b" />
          {/* 1층 객실 */}
          <rect x="10" y="8.5" width="38" height="5.5" rx="1" fill="#eef0f2" />
          {[13, 18, 23, 28, 33, 38, 43].map((x) => (
            <rect key={x} x={x} y="9.8" width="3.2" height="2.6" rx="0.5" fill="#ffd27a" />
          ))}
          {/* 2층 갑판 */}
          <rect x="17" y="4" width="22" height="4.5" rx="1" fill="#ffffff" />
          {[20, 25, 30, 35].map((x) => (
            <rect key={x} x={x} y="5" width="3" height="2.3" rx="0.5" fill="#ffc861" />
          ))}
          {/* 깃발 */}
          <line x1="40" y1="4.5" x2="40" y2="0.5" stroke="#555" strokeWidth="0.6" />
          <path d="M40 0.5 L44 1.6 L40 2.8 Z" fill="#d0533f" />
        </svg>
      </div>
    </div>
  );
}

function StairsBadge({ pos, text, full, onClick }: { pos: Spot; text: string; full: boolean; onClick?: () => void }) {
  const cls = `absolute z-[150] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-[#e2c49e] bg-[#fffaf2]/95 font-semibold text-brown-2 shadow ${full ? "px-2 py-0.5 text-[10px] hover:bg-[#f6e4c9]" : "px-1 text-[6px]"}`;
  // 작은 지도(미니맵)는 통째로 하나의 버튼이라, 그 안에 또 버튼을 넣으면 안 된다 (HTML 규칙 위반 → 하이드레이션 오류)
  if (!onClick) {
    return (
      <span className={cls} style={pct(pos.x, pos.y)}>
        {text}
      </span>
    );
  }
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cls}
      style={pct(pos.x, pos.y)}
      title="층 바꾸기"
    >
      {text}
    </button>
  );
}
export type OfficeViewMode = "3d" | "flat" | "plan";
export const VIEW_MODES: { id: OfficeViewMode; label: string }[] = [
  { id: "3d", label: "🧊 3D" },
  { id: "flat", label: "🎨 평면" },
  { id: "plan", label: "📐 도면" },
];
function spriteOf(a: Agent): string {
  let key = "intern";
  if (a.rank === "대장") key = "gc";
  else if (a.rank === "참모") key = a.unit === "Sapphire" ? "rc" : "lc";
  else {
    const m = a.name.match(/^([VHWIK])([LR])agent$/i);
    if (m) key = (m[1] + m[2]).toLowerCase();
  }
  return `/office/agents/${key}.webp`;
}

function Token({
  p,
  full,
  art,
  depth = false,
  active,
  onPick,
  enterFrom,
  fadeTo,
}: {
  p: Placement;
  full: boolean;
  art: boolean;
  depth?: boolean; // 3D: 뒤쪽은 작게, 앞쪽은 크게 + 앞사람이 위로
  active: boolean;
  onPick: () => void;
  enterFrom?: Spot; // 다른 층에서 올라온/내려온 사람: 계단에서 나타나 자리로
  fadeTo?: Spot; // 다른 층으로 가는 사람: 계단까지 걸어가 사라짐
}) {
  const color = unitColor(p.agent);
  const abbr = agentAbbr(p.agent);
  const [pos, setPos] = useState<Spot>(enterFrom ?? p.pos);
  const [gone, setGone] = useState(false);
  const target = fadeTo ?? p.pos;
  useEffect(() => {
    // 한 프레임 뒤에 목표로 옮겨야 CSS 이동 애니메이션이 보인다
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setPos(target);
        if (fadeTo) setGone(true);
      }),
    );
    return () => cancelAnimationFrame(id);
  }, [target.x, target.y, fadeTo]); // eslint-disable-line react-hooks/exhaustive-deps
  const scale = depth ? 0.8 + (pos.y / OFFICE_H) * 0.35 : 1;
  return (
    <div
      className="absolute -translate-x-1/2 -translate-y-1/2 transition-[left,top,opacity] duration-[2400ms] ease-in-out"
      style={{ ...pct(pos.x, pos.y), zIndex: 10 + Math.round(pos.y), opacity: gone ? 0 : 1, pointerEvents: fadeTo ? "none" : undefined }}
    >
      <div
        style={{ transform: `scale(${scale})`, transformOrigin: "50% 70%" }}
        className="transition-transform duration-[2400ms]"
      >
        {full ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPick();
            }}
            className="group relative flex flex-col items-center"
            title={`${p.agent.name} · ${p.status}`}
          >
            <span
              className={`absolute -top-5 text-[13px] leading-none drop-shadow ${p.busy ? "animate-bounce" : ""}`}
            >
              {p.icon}
            </span>
            {art ? (
              <img
                src={spriteOf(p.agent)}
                alt=""
                draggable={false}
                className={`h-9 w-9 object-contain drop-shadow-[0_3px_3px_rgba(0,0,0,0.55)] transition sm:h-10 sm:w-10 ${active ? "scale-110" : "group-hover:scale-105"}`}
              />
            ) : (
              <span
                className={`grid h-7 w-7 place-items-center rounded-full bg-[#fffaf2] text-[15px] shadow-md transition sm:h-8 sm:w-8 ${active ? "scale-110" : "group-hover:scale-105"}`}
                style={{
                  boxShadow: `0 0 0 2px ${color}, 0 2px 6px rgba(0,0,0,.45)`,
                }}
              >
                {APP_ICON[p.agent.app ?? ""] ?? "🤖"}
              </span>
            )}
            <span
              className="mt-0.5 rounded px-1 text-[9px] font-semibold leading-tight text-white"
              style={{ background: color }}
            >
              {abbr}
            </span>
          </button>
        ) : (
          <span className="relative block">
            {p.busy && (
              <span
                className="absolute inset-0 animate-ping rounded-full"
                style={{ background: color, opacity: 0.6 }}
              />
            )}
            {art ? (
              <img
                src={spriteOf(p.agent)}
                alt=""
                draggable={false}
                className="relative h-[16px] w-[16px] object-contain drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]"
              />
            ) : (
              <span
                className="relative grid h-[13px] w-[13px] place-items-center rounded-full text-[5.5px] font-bold leading-none text-white"
                style={{
                  background: color,
                  boxShadow: "0 0 0 1px rgba(255,255,255,.8)",
                }}
              >
                {abbr}
              </span>
            )}
          </span>
        )}
      </div>
    </div>
  );
}

function AgentCard({
  p,
  tasks,
  onOpenRoom,
  onOpenTask,
  onClose,
}: {
  p: Placement;
  tasks: Task[];
  onOpenRoom?: (id: string) => void;
  onOpenTask?: (id: string) => void;
  onClose: () => void;
}) {
  const left = p.pos.x > OFFICE_W * 0.6;
  const up = p.pos.y > OFFICE_H * 0.55;
  const task = p.taskLabel
    ? tasks.find((t) => `#${t.code?.match(/\d+/)?.[0]}` === p.taskLabel)
    : null;
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="absolute z-[200] w-[210px] rounded-xl border border-line bg-card p-3 text-xs shadow-xl"
      style={{
        ...pct(p.pos.x, p.pos.y),
        transform: `translate(${left ? "calc(-100% - 18px)" : "18px"}, ${up ? "calc(-100% + 8px)" : "-8px"})`,
      }}
    >
      <div className="mb-1 flex items-center gap-1.5">
        <span className="text-sm text-ink">{p.agent.name}</span>
        <span className="text-[10px] text-muted">
          {p.agent.rank} · {p.agent.unit}
        </span>
        <button
          onClick={onClose}
          className="ml-auto text-muted"
          aria-label="닫기"
        >
          ✕
        </button>
      </div>
      <div className="text-ink-2">
        {p.icon} {p.status}
      </div>
      {p.agent.activity && (
        <div className="mt-1 line-clamp-2 text-[11px] text-muted">
          {p.agent.activity}
        </div>
      )}
      <div className="mt-2 flex gap-1.5">
        <button
          onClick={() => onOpenRoom?.(p.agent.id)}
          className="rounded-full border border-line bg-card-2 px-2.5 py-1 text-[11px] text-ink-2"
        >
          💬 대화하기
        </button>
        {task && (
          <button
            onClick={() => onOpenTask?.(task.id)}
            className="rounded-full border border-line bg-card-2 px-2.5 py-1 text-[11px] text-ink-2"
          >
            📌 {p.taskLabel} 보기
          </button>
        )}
      </div>
    </div>
  );
}

/** 바닥 도면 (SVG). 좌표계 160 × 100. 파티션 없는 오픈 플로어. */
export function Floor({
  desks,
  full,
  art = false,
  view = "plan",
}: {
  desks: Desk[];
  full: boolean;
  art?: boolean;
  view?: OfficeViewMode;
}) {
  if (art) {
    // 일러스트 배경 위에는 움직이는 정보(⛔ 팻말·이름·구역 이름)만 얹는다
    return (
      <svg
        viewBox={`0 0 ${OFFICE_W} ${OFFICE_H}`}
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        {desks.map((d) => (
          <SeatShape key={d.id} d={d} full={full} art />
        ))}
        {full && <ZoneLabels view={view} />}
      </svg>
    );
  }
  const glass = {
    fill: "rgba(170,200,220,0.10)",
    stroke: "rgba(225,238,248,0.55)",
    strokeWidth: 0.5,
  };
  return (
    <svg
      viewBox={`0 0 ${OFFICE_W} ${OFFICE_H}`}
      className="absolute inset-0 h-full w-full"
      aria-hidden
    >
      <defs>
        <pattern id="carpet" width="2" height="2" patternUnits="userSpaceOnUse">
          <rect width="2" height="2" fill="#2c2f34" />
          <circle cx="0.5" cy="0.5" r="0.18" fill="#363a40" />
          <circle cx="1.5" cy="1.5" r="0.18" fill="#25282c" />
        </pattern>
        <pattern id="wood" width="6" height="3" patternUnits="userSpaceOnUse">
          <rect width="6" height="3" fill="#7b5c40" />
          <line
            x1="0"
            y1="1.5"
            x2="6"
            y2="1.5"
            stroke="#6f523a"
            strokeWidth="0.25"
          />
          <line
            x1="3"
            y1="0"
            x2="3"
            y2="1.5"
            stroke="#6f523a"
            strokeWidth="0.2"
          />
        </pattern>
        <pattern id="wood2" width="6" height="3" patternUnits="userSpaceOnUse">
          <rect width="6" height="3" fill="#94714f" />
          <line
            x1="0"
            y1="1.5"
            x2="6"
            y2="1.5"
            stroke="#856446"
            strokeWidth="0.25"
          />
        </pattern>
        <radialGradient id="glow">
          <stop offset="0%" stopColor="#9fd0ff" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#9fd0ff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 오픈 플로어 카펫 + 노출 천장 라인 조명 */}
      <rect width={OFFICE_W} height={OFFICE_H} fill="url(#carpet)" />
      <rect x="42" y="2" width="3" height="96" fill="#303338" />
      {[6, 38, 60, 92].map((y) => (
        <rect
          key={y}
          x="47"
          y={y}
          width="70"
          height="0.6"
          rx="0.3"
          fill="#f3f6fa"
          opacity="0.13"
        />
      ))}

      {/* 대회의실 (유리벽) — 상석은 사단장, 맞은편 끝은 대장 */}
      <rect
        x={MEETING_ROOM_BOX.x}
        y={MEETING_ROOM_BOX.y}
        width={MEETING_ROOM_BOX.w}
        height={MEETING_ROOM_BOX.h}
        rx="1.5"
        {...glass}
      />
      <rect
        x={MEETING_TABLE.x}
        y={MEETING_TABLE.y}
        width={MEETING_TABLE.w}
        height={MEETING_TABLE.h}
        rx="2"
        fill="#5a4535"
        stroke="#6e5644"
        strokeWidth="0.3"
      />
      <circle
        cx={CEO_SEAT.x}
        cy={CEO_SEAT.y + 0.4}
        r="2.6"
        fill="#5b4a3a"
        stroke="#c9a25e"
        strokeWidth="0.35"
      />
      {MEETING_SEATS.map((m, i) => (
        <circle
          key={i}
          cx={m.x}
          cy={m.y}
          r="2.1"
          fill="#45494f"
          stroke="#55595f"
          strokeWidth="0.2"
        />
      ))}
      <rect
        x="38.5"
        y="14"
        width="1"
        height="20"
        rx="0.4"
        fill="#e8eef4"
        opacity="0.45"
      />
      <circle cx="38" cy="46" r="1.8" fill="#3f6b45" />

      {/* 소회의실 (유리벽) — 부대 배분 회의 */}
      <rect
        x={SMALL_ROOM_BOX.x}
        y={SMALL_ROOM_BOX.y}
        width={SMALL_ROOM_BOX.w}
        height={SMALL_ROOM_BOX.h}
        rx="1.5"
        {...glass}
      />
      <circle
        cx={SMALL_TABLE.x}
        cy={SMALL_TABLE.y}
        r="7"
        fill="#5a4535"
        stroke="#6e5644"
        strokeWidth="0.3"
      />
      {SMALL_SEATS.map((m, i) => (
        <circle
          key={i}
          cx={m.x}
          cy={m.y}
          r="2"
          fill="#45494f"
          stroke="#55595f"
          strokeWidth="0.2"
        />
      ))}
      <rect
        x="5"
        y="94"
        width="9"
        height="1"
        rx="0.5"
        fill="#e8eef4"
        opacity="0.45"
      />
      <circle cx="38" cy="94" r="1.8" fill="#3f6b45" />

      {/* 부대 공용 테이블 (칸막이 없음, 마주 보고 앉음) */}
      {Object.entries(BENCHES).map(([unit, b]) => (
        <g key={unit}>
          <rect
            x={b.table.x - 2}
            y={b.table.y}
            width={b.table.w + 2}
            height={b.table.h}
            rx="1"
            fill="#1a1c1f"
            stroke={UNIT_COLOR[unit] ?? "#666"}
            strokeWidth="0.35"
          />
          <text
            x={b.table.x + b.table.w / 2}
            y={b.table.y + b.table.h / 2 + 0.9}
            fontSize="2.3"
            textAnchor="middle"
            fill={UNIT_COLOR[unit] ?? "#999"}
            opacity="0.85"
          >
            {unit} · {unit === "Vermilion" ? "좌참" : "우참"}
          </text>
        </g>
      ))}

      {/* 가운데: 대장 지휘석 + 자유 토론 테이블 + 화이트보드 */}
      <rect
        x={COMMANDER_DESK.x - 7}
        y={COMMANDER_DESK.y - 7.5}
        width="14"
        height="4.6"
        rx="0.8"
        fill="#1a1c1f"
        stroke="#c9a25e"
        strokeWidth="0.45"
      />
      <circle
        cx={DISCUSSION_TABLE.x}
        cy={DISCUSSION_TABLE.y}
        r="4.6"
        fill="#5a4535"
        stroke="#6e5644"
        strokeWidth="0.3"
      />
      {[0, 90, 180, 270].map((deg) => {
        const r = (deg * Math.PI) / 180;
        return (
          <circle
            key={deg}
            cx={DISCUSSION_TABLE.x + Math.cos(r) * 7}
            cy={DISCUSSION_TABLE.y + Math.sin(r) * 7}
            r="1.4"
            fill="#45494f"
          />
        );
      })}
      <rect
        x="95"
        y="42"
        width="1"
        height="10"
        rx="0.4"
        fill="#e9edf1"
        opacity="0.8"
      />
      <text x="97.5" y="48" fontSize="1.9" fill="#9aa3ad">
        토론
      </text>

      {/* 인턴석 */}
      <rect
        x={INTERN_TABLE.x}
        y={INTERN_TABLE.y}
        width={INTERN_TABLE.w}
        height={INTERN_TABLE.h}
        rx="1"
        fill="#1a1c1f"
        stroke="#7d8590"
        strokeWidth="0.3"
        strokeDasharray="1 0.6"
      />

      {/* 자리 (의자 + 모니터) */}
      {desks.map((d) => (
        <SeatShape key={d.id} d={d} full={full} />
      ))}

      {/* 오른쪽 아래 공용 공간: 프린터·화분 */}
      <rect x="106" y="88" width="8" height="6" rx="0.8" fill="#d6dde3" />
      <circle cx="117" cy="62" r="2" fill="#3f6b45" />
      <circle cx="47.5" cy="95" r="1.8" fill="#3f6b45" />

      {/* 탕비실 */}
      <rect x="122" y="2" width="36" height="44" rx="1.5" fill="url(#wood)" />
      <rect x="124" y="4" width="32" height="5" rx="0.8" fill="#e3ddd3" />
      <rect x="126" y="4.6" width="4" height="3.6" rx="0.5" fill="#3b3e44" />
      <rect x="131" y="4.6" width="3" height="3.6" rx="0.5" fill="#b89a6a" />
      {[136, 139, 142, 145, 148, 151].map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy="6.4"
          r="0.9"
          fill={
            ["#d96b4f", "#e7c35a", "#79b26b", "#5f9ad6", "#c47ac0", "#efe7d8"][
              i
            ]
          }
        />
      ))}
      <circle
        cx="140"
        cy="31"
        r="4.6"
        fill="#c8b493"
        stroke="#a88f6c"
        strokeWidth="0.3"
      />
      <circle cx="140" cy="31" r="1.2" fill="#e9dfcf" />
      <rect x="152" y="12" width="4" height="9" rx="0.8" fill="#d6dde3" />

      {/* 라운지 (절반) */}
      <rect x="122" y="52" width="36" height="23" rx="1.5" fill="url(#wood2)" />
      <ellipse cx="141" cy="64" rx="8" ry="5" fill="#d9b9a0" opacity="0.6" />
      <path d="M125 55 h16 v3.5 h-12.5 v12 h-3.5 z" fill="#b5584a" />
      <circle cx="153" cy="58" r="2.6" fill="#e8dcc6" />
      <circle cx="155.5" cy="72" r="1.6" fill="#3f6b45" />

      {/* 2층 계단 (나무 디딤판, 오른쪽으로 올라감) */}
      <rect x="122" y="77" width="36" height="21" rx="1.5" fill="#3a3530" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={124 + i * 3.6} y="80" width="3.2" height="15" rx="0.4" fill={`hsl(30 35% ${48 + i * 3}%)`} stroke="#2b2622" strokeWidth="0.25" />
      ))}
      <line x1="123" y1="79" x2="157" y2="79" stroke="#c9c2b8" strokeWidth="0.6" />
      <line x1="123" y1="96" x2="157" y2="96" stroke="#c9c2b8" strokeWidth="0.6" />
      <path d="M150 87.5 l4 -3 v6 z" fill="#f6efe4" opacity="0.8" />

      {/* 벽 */}
      <rect
        x="0.5"
        y="0.5"
        width={OFFICE_W - 1}
        height={OFFICE_H - 1}
        rx="2"
        fill="none"
        stroke="#8a7a66"
        strokeWidth="1"
      />
      <line
        x1="121"
        y1="2"
        x2="121"
        y2="98"
        stroke="#8a7a66"
        strokeWidth="0.6"
      />
      <line x1="122" y1="76" x2="158" y2="76" stroke="#8a7a66" strokeWidth="0.5" />

      {full && <ZoneLabels />}
    </svg>
  );
}

/** 구역 이름표 위치: 보기마다 방 위치가 달라 따로 둔다 */
const LABEL_POS: Record<
  OfficeViewMode,
  Record<"big" | "small" | "pantry" | "lounge" | "intern" | "stairs", [number, number]>
> = {
  plan: {
    big: [3.5, 5.5],
    small: [3.5, 58],
    pantry: [124, 14],
    lounge: [124, 50],
    intern: [100.5, 8],
    stairs: [124, 82],
  },
  flat: {
    big: [3.5, 5.5],
    small: [3.5, 59.5],
    pantry: [127, 12.5],
    lounge: [127, 57],
    intern: [104, 10.5],
    stairs: [126, 82],
  },
  "3d": {
    big: [11, 17.5],
    small: [12, 61],
    pantry: [121, 22.5],
    lounge: [121.5, 55],
    intern: [100, 19.5],
    stairs: [121.5, 80],
  },
};

function ZoneLabels({ view = "plan" }: { view?: OfficeViewMode }) {
  const L = LABEL_POS[view];
  return (
    <g fontSize="3" fill="#f6efe4">
      <ZoneLabel x={L.big[0]} y={L.big[1]} text="🏛️ 대회의실" />
      <ZoneLabel x={L.small[0]} y={L.small[1]} text="🗣️ 소회의실" />
      <ZoneLabel x={L.pantry[0]} y={L.pantry[1]} text="☕ 탕비실" />
      <ZoneLabel x={L.lounge[0]} y={L.lounge[1]} text="🛋️ 라운지" />
      <ZoneLabel x={L.intern[0]} y={L.intern[1]} text="🌱 인턴석" />
      <ZoneLabel x={L.stairs[0]} y={L.stairs[1]} text="🪜 2층 계단" />
    </g>
  );
}

function ZoneLabel({ x, y, text }: { x: number; y: number; text: string }) {
  return (
    <g>
      <rect
        x={x - 0.8}
        y={y - 3}
        width={text.length * 2.4 + 1.6}
        height="4.2"
        rx="2.1"
        fill="rgba(0,0,0,0.45)"
      />
      <text x={x} y={y}>
        {text}
      </text>
    </g>
  );
}

/** 공용 테이블 위 모니터 + 의자. 칸막이 없음. */
function SeatShape({
  d,
  full,
  art = false,
}: {
  d: Desk;
  full: boolean;
  art?: boolean;
}) {
  if (art) {
    const { x, y } = d.pos;
    return (
      <g>
        {d.outOfOrder && (
          <g>
            <rect
              x={x - 6}
              y={y - 2.3}
              width="12"
              height="4.6"
              rx="0.8"
              fill="#b5473a"
            />
            <text
              x={x}
              y={y + 0.9}
              fontSize={full ? 2.2 : 2.6}
              textAnchor="middle"
              fill="#fff"
            >
              {full ? "⛔ Out of Order" : "⛔"}
            </text>
          </g>
        )}
        {full && d.kind === "intern" && !d.owner && (
          <text
            x={x}
            y={y + 0.7}
            fontSize="1.7"
            textAnchor="middle"
            fill="#cfd5db"
            opacity="0.8"
          >
            빈자리
          </text>
        )}
      </g>
    );
  }
  const { x, y } = d.pos;
  const on = d.owner && !d.outOfOrder;
  // 모니터는 테이블 쪽(facing)으로 3.8 떨어진 곳
  const off = {
    up: [0, -4.6],
    down: [0, 4.6],
    left: [-4.6, 0],
    right: [4.4, 0],
  }[d.facing];
  const mx = x + off[0];
  const my = y + off[1];
  const vertical = d.facing === "left" || d.facing === "right";
  const mw = vertical ? 1.2 : 6;
  const mh = vertical ? 5 : 1.2;
  const monitorY = d.kind === "commander" ? y - 6.6 : my - mh / 2;
  const monitorX = d.kind === "commander" ? x - 3.2 : mx - mw / 2;
  return (
    <g>
      <rect
        x={monitorX}
        y={monitorY}
        width={d.kind === "commander" ? 6.4 : mw}
        height={d.kind === "commander" ? 1.2 : mh}
        rx="0.4"
        fill={on ? "#8cc4f5" : "#3f454d"}
        opacity="0.9"
      />
      {on && (
        <ellipse
          cx={d.kind === "commander" ? x : mx}
          cy={d.kind === "commander" ? y - 6 : my}
          rx="4.5"
          ry="2.6"
          fill="url(#glow)"
        />
      )}
      <circle
        cx={x}
        cy={y}
        r="2.3"
        fill={d.kind === "intern" && !d.owner ? "#3a3d43" : "#44484f"}
        stroke={d.kind === "intern" ? "#6b7280" : "none"}
        strokeWidth="0.25"
        strokeDasharray="0.8 0.5"
      />
      {d.outOfOrder && (
        <g>
          <rect
            x={x - 6}
            y={y - 2.3}
            width="12"
            height="4.6"
            rx="0.8"
            fill="#b5473a"
          />
          <text
            x={x}
            y={y + 0.9}
            fontSize={full ? 2.2 : 2.6}
            textAnchor="middle"
            fill="#fff"
          >
            {full ? "⛔ Out of Order" : "⛔"}
          </text>
        </g>
      )}
      {full && d.owner && !d.outOfOrder && (
        <text
          x={x}
          y={d.facing === "down" ? y - 3.6 : y + 5.4}
          fontSize="1.8"
          textAnchor="middle"
          fill="#8f98a3"
        >
          {d.owner.name.replace(/agent$/, "")}
        </text>
      )}
      {full && d.kind === "intern" && !d.owner && (
        <text
          x={x}
          y={y + 0.7}
          fontSize="1.7"
          textAnchor="middle"
          fill="#7d8590"
        >
          빈자리
        </text>
      )}
    </g>
  );
}

/** 2층 이름표 위치 (보기마다 다름) */
const LABEL_POS_2F: Record<OfficeViewMode, Record<"river" | "veranda" | "cinema" | "massage" | "cafe" | "stairs", [number, number]>> = {
  plan: { river: [4, 6], veranda: [4, 28.5], cinema: [4, 76.5], massage: [84, 28.5], cafe: [84, 52.5], stairs: [124, 81] },
  flat: { river: [4, 6], veranda: [4, 28.5], cinema: [3.5, 61.5], massage: [84, 25.8], cafe: [125, 51], stairs: [118, 81] },
  "3d": { river: [14, 7], veranda: [9, 33], cinema: [53, 66], massage: [86, 27.5], cafe: [122, 52], stairs: [118, 74] },
};

/** 2층 한강 패티오 도면 (SVG, 160 × 100). 일러스트 보기에서는 이름표만 얹는다. */
export function Floor2({ full, art, view }: { full: boolean; art: boolean; view: OfficeViewMode }) {
  const L = LABEL_POS_2F[view];
  const labels = full && (
    <g fontSize="3" fill="#f6efe4">
      <ZoneLabel x={L.river[0]} y={L.river[1]} text="🌊 한강 전망" />
      <ZoneLabel x={L.veranda[0]} y={L.veranda[1]} text="⛺ 타프 베란다" />
      <ZoneLabel x={L.cinema[0]} y={L.cinema[1]} text="🎬 미니 영화관" />
      <ZoneLabel x={L.massage[0]} y={L.massage[1]} text="💆 안마의자" />
      <ZoneLabel x={L.cafe[0]} y={L.cafe[1]} text="☕ 직원 카페" />
      <ZoneLabel x={L.stairs[0]} y={L.stairs[1]} text="🪜 1층 계단" />
    </g>
  );
  if (art) {
    return (
      <svg viewBox={`0 0 ${OFFICE_W} ${OFFICE_H}`} className="absolute inset-0 h-full w-full" aria-hidden>
        {labels}
      </svg>
    );
  }
  const V = VERANDA_BOX;
  const I = LOUNGE2_BOX;
  const S = STAIRS2_BOX;
  return (
    <svg viewBox={`0 0 ${OFFICE_W} ${OFFICE_H}`} className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f3c99b" />
          <stop offset="100%" stopColor="#bcd5e8" />
        </linearGradient>
        <linearGradient id="river2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5f8fb4" />
          <stop offset="100%" stopColor="#3f6f96" />
        </linearGradient>
        <pattern id="deck2" width="5" height="2.5" patternUnits="userSpaceOnUse">
          <rect width="5" height="2.5" fill="#a9825c" />
          <line x1="0" y1="2.4" x2="5" y2="2.4" stroke="#8d6a48" strokeWidth="0.25" />
        </pattern>
        <pattern id="wood2f" width="6" height="3" patternUnits="userSpaceOnUse">
          <rect width="6" height="3" fill="#8a6a4c" />
          <line x1="0" y1="1.5" x2="6" y2="1.5" stroke="#7a5c40" strokeWidth="0.25" />
        </pattern>
      </defs>

      {/* 한강 전망: 하늘 · 건너편 도시 · 강 · 다리 */}
      <rect width={OFFICE_W} height="9" fill="url(#sky2)" />
      {[[4, 5, 4], [10, 3, 6], [15, 4, 3.5], [21, 2, 7], [28, 4, 4], [34, 3, 5], [41, 5, 3], [47, 2.5, 6.5], [55, 4, 4], [62, 3, 5.5], [70, 4.5, 3], [77, 2, 7], [86, 3.5, 5], [93, 4, 4], [100, 2.5, 6.5], [108, 4, 3.5], [115, 3, 5], [123, 2, 7], [131, 4, 4], [138, 3, 5.5], [146, 4.5, 3], [152, 2.5, 6.5]].map(([x, h, w], i) => (
        <rect key={i} x={x} y={9 - h - 0.5} width={w} height={h + 0.5} fill={i % 3 ? "#5b6170" : "#4a4f5c"} />
      ))}
      {/* 남산 + N서울타워 (왼쪽) */}
      <path d="M6 9 Q 18 2.6 32 9 Z" fill="#6f8f6a" />
      <rect x="18.6" y="1.4" width="0.8" height="3.4" fill="#e8e4dc" />
      <rect x="18.1" y="2.6" width="1.8" height="0.8" rx="0.3" fill="#e8e4dc" />
      {/* 롯데월드타워 (가운데 오른쪽) */}
      <path d="M104.6 9 Q 105.6 4 106.9 0.4 Q 108.2 4 109.2 9 Z" fill="#dfe6ee" stroke="#9aa8b8" strokeWidth="0.2" />
      <line x1="106.9" y1="0.6" x2="106.9" y2="2.6" stroke="#9aa8b8" strokeWidth="0.25" />
      <rect y="9" width={OFFICE_W} height={RIVER_H - 9} fill="url(#river2)" />
      {[12, 15, 18].map((y) => (
        <line key={y} x1="0" y1={y} x2={OFFICE_W} y2={y} stroke="#cfe3f2" strokeWidth="0.25" strokeDasharray="4 6" opacity="0.6" />
      ))}
      <path d={`M0 13.5 Q 40 9.5 80 13.5 T ${OFFICE_W} 13.5`} fill="none" stroke="#e9e4da" strokeWidth="0.7" />
      <line x1="0" y1="14.2" x2={OFFICE_W} y2="14.2" stroke="#d8d2c6" strokeWidth="0.5" />
      {[20, 60, 100, 140].map((x) => (
        <line key={x} x1={x} y1="11" x2={x} y2="16" stroke="#d8d2c6" strokeWidth="0.4" />
      ))}
      {/* 난간(유리) */}
      <rect x="0" y={RIVER_H} width={OFFICE_W} height="1.6" fill="#cfe3ee" opacity="0.7" />
      <line x1="0" y1={RIVER_H} x2={OFFICE_W} y2={RIVER_H} stroke="#e9f2f7" strokeWidth="0.4" />

      {/* 왼쪽 절반: 야외 데크 베란다 + 타프 */}
      <rect x={V.x} y={V.y} width={V.w} height={V.h} fill="url(#deck2)" />
      {/* 아웃도어 소파·테이블 */}
      <rect x="8" y="44" width="18" height="5" rx="1.5" fill="#6f7f6b" />
      <rect x="38" y="44" width="18" height="5" rx="1.5" fill="#6f7f6b" />
      <circle cx="17" cy="38" r="3" fill="#d9cdb8" />
      <circle cx="47" cy="38" r="3" fill="#d9cdb8" />
      {/* 화분 (난간 쪽) */}
      {[6, 26, 46, 66].map((x) => (
        <circle key={x} cx={x} cy="27" r="1.8" fill="#4f7d4c" />
      ))}
      {/* 아래 1/3: 미니 영화관 (실내) */}
      <rect x={CINEMA_BOX.x} y={CINEMA_BOX.y} width={CINEMA_BOX.w} height={CINEMA_BOX.h} fill="#3a302c" />
      <line x1="2" y1="74.4" x2="34" y2="74.4" stroke="#6b5640" strokeWidth="1.2" />
      <line x1="44" y1="74.4" x2="78" y2="74.4" stroke="#6b5640" strokeWidth="1.2" />
      <line x1="34" y1="74.4" x2="44" y2="74.4" stroke="#cfe3ee" strokeWidth="0.8" opacity="0.85" />
      <rect x="3.5" y="78" width="2.2" height="17" rx="0.4" fill="#f4e9c8" />
      <rect x="5.7" y="78" width="6" height="17" fill="#f4e9c8" opacity="0.14" />
      {CINEMA_SPOTS.map((c, i) => (
        <g key={i}>
          <rect x={c.x - 3.4} y={c.y - 3.2} width="6.8" height="6.4" rx="1.6" fill="#b23a35" />
          <rect x={c.x - 4} y={c.y - 3.2} width="1.6" height="6.4" rx="0.6" fill="#8f2a27" />
        </g>
      ))}
      <rect x="70" y="79" width="5" height="6" rx="0.8" fill="#c8413a" stroke="#f0d27a" strokeWidth="0.4" />
      {/* 타프: 비를 막는 반투명 천막 두 장 + 기둥 */}
      <polygon points="5,30 40,27 37,58 7,62" fill="#f2ead8" opacity="0.62" stroke="#e2d6bd" strokeWidth="0.4" />
      <polygon points="40,27 75,30 73,62 37,58" fill="#ede1c9" opacity="0.62" stroke="#e2d6bd" strokeWidth="0.4" />
      {[[5, 30], [40, 27], [75, 30], [7, 62], [37, 58], [73, 62]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="0.9" fill="#3c3530" />
      ))}
      <path d="M40 27 L37 58" stroke="#d3c4a6" strokeWidth="0.4" />

      {/* 오른쪽 절반: 실내 휴게실 (안마의자 · 카페) */}
      <rect x={I.x} y={I.y} width={I.w} height={I.h} fill="url(#wood2f)" />
      <line x1="80" y1="24" x2="80" y2="58" stroke="#cfe3ee" strokeWidth="0.9" opacity="0.8" />
      <line x1="80" y1="70" x2="80" y2="98" stroke="#cfe3ee" strokeWidth="0.9" opacity="0.8" />
      {/* 안마의자 (한강을 바라봄) */}
      {MASSAGE_SPOTS.map((m, i) => (
        <g key={i}>
          <rect x={m.x - 4} y={m.y - 6} width="8" height="9" rx="2.5" fill="#3e3a37" />
          <rect x={m.x - 3} y={m.y - 7.5} width="6" height="3" rx="1.4" fill="#57524d" />
          <rect x={m.x - 4.6} y={m.y - 3} width="1.4" height="5" rx="0.6" fill="#2d2a27" />
          <rect x={m.x + 3.2} y={m.y - 3} width="1.4" height="5" rx="0.6" fill="#2d2a27" />
        </g>
      ))}
      <rect x="86" y="46" width="68" height="0.5" fill="#6b5640" />
      {/* 카페: 커피 바 · 스탠드 테이블 */}
      <rect x="86" y="52" width="34" height="5" rx="1" fill="#e3ddd3" />
      <rect x="88" y="52.6" width="4" height="3.6" rx="0.5" fill="#3b3e44" />
      <rect x="93" y="52.6" width="3" height="3.6" rx="0.5" fill="#b89a6a" />
      {[99, 102, 105, 108, 111, 114].map((x, i) => (
        <circle key={x} cx={x} cy="54.6" r="0.9" fill={["#d96b4f", "#e7c35a", "#79b26b", "#5f9ad6", "#c47ac0", "#efe7d8"][i]} />
      ))}
      {CAFE_SPOTS.map((c, i) => (
        <circle key={i} cx={c.x + (i < 3 ? 0 : 6)} cy={c.y - (i < 3 ? 6 : 0)} r="2.4" fill="#c8b493" stroke="#a88f6c" strokeWidth="0.3" />
      ))}
      <circle cx="152" cy="54" r="2" fill="#4f7d4c" />
      <circle cx="86" cy="94" r="2" fill="#4f7d4c" />

      {/* 1층으로 내려가는 계단 */}
      <rect x={S.x} y={S.y} width={S.w} height={S.h} rx="1" fill="#3a3530" />
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={S.x + 2 + i * 3.1} y={S.y + 3} width="2.8" height={S.h - 6} rx="0.4" fill={`hsl(30 35% ${66 - i * 3}%)`} stroke="#2b2622" strokeWidth="0.25" />
      ))}
      <path d={`M${S.x + 4} ${S.y + S.h / 2} l4 -3 v6 z`} fill="#f6efe4" opacity="0.8" transform={`rotate(180 ${S.x + 6} ${S.y + S.h / 2})`} />

      {/* 벽 */}
      <rect x="0.5" y="0.5" width={OFFICE_W - 1} height={OFFICE_H - 1} rx="2" fill="none" stroke="#8a7a66" strokeWidth="1" />
      {labels}
    </svg>
  );
}

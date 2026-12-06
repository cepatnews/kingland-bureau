import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** 2층 한강 패티오 4D 연출용: 서울(한강) 지금 날씨와 해 뜨고 지는 시각. 키 없는 공개 API(Open-Meteo). */
export type Phase = "day" | "sunset" | "night";
export interface Weather {
  phase: Phase;
  raining: boolean;
  wind: number; // km/h
  sunrise: string | null; // HH:MM
  sunset: string | null;
  live: boolean; // false = 날씨를 못 받아 시각만으로 추정
}

// 도시 좌표 (환경변수 WEATHER_LAT/WEATHER_LON, 비우면 서울). 숫자가 아니면 서울로.
const coord = (v: string | undefined, fallback: string) => (v && Number.isFinite(Number(v)) ? String(Number(v)) : fallback);

let cache: { at: number; data: Weather } | null = null;
const TTL = 10 * 60_000;

const kstMinutes = (d = new Date()) => {
  const k = new Date(d.getTime() + 9 * 3600_000);
  return k.getUTCHours() * 60 + k.getUTCMinutes();
};
const hm = (iso: string | undefined) => (iso ? iso.slice(11, 16) : null);
const toMin = (t: string | null, fallback: number) => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : fallback);

function phaseAt(now: number, rise: number, set: number): Phase {
  if (now >= rise + 30 && now < set - 45) return "day";
  if (now >= set - 45 && now < set + 35) return "sunset";
  if (now >= rise - 25 && now < rise + 30) return "sunset"; // 해 뜰 무렵도 노을빛
  return "night";
}

export async function GET() {
  if (cache && Date.now() - cache.at < TTL) return NextResponse.json({ ...cache.data, phase: phaseAt(kstMinutes(), toMin(cache.data.sunrise, 420), toMin(cache.data.sunset, 1050)) });
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${coord(process.env.WEATHER_LAT, "37.52")}&longitude=${coord(process.env.WEATHER_LON, "127.0")}` +
      "&current=precipitation,rain,showers,weather_code,wind_speed_10m&daily=sunrise,sunset&timezone=Asia%2FSeoul&forecast_days=1";
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(String(res.status));
    const j = (await res.json()) as {
      current?: { precipitation?: number; rain?: number; showers?: number; weather_code?: number; wind_speed_10m?: number };
      daily?: { sunrise?: string[]; sunset?: string[] };
    };
    const c = j.current ?? {};
    const code = c.weather_code ?? 0;
    // WMO 코드: 51~67 이슬비·비, 80~82 소나기, 95~99 뇌우
    const raining = (c.precipitation ?? 0) > 0 || (c.rain ?? 0) > 0 || (c.showers ?? 0) > 0 || (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
    const sunrise = hm(j.daily?.sunrise?.[0]);
    const sunset = hm(j.daily?.sunset?.[0]);
    const data: Weather = { phase: phaseAt(kstMinutes(), toMin(sunrise, 420), toMin(sunset, 1050)), raining, wind: Math.round(c.wind_speed_10m ?? 0), sunrise, sunset, live: true };
    cache = { at: Date.now(), data };
    return NextResponse.json(data);
  } catch {
    const data: Weather = { phase: phaseAt(kstMinutes(), 420, 1050), raining: false, wind: 0, sunrise: null, sunset: null, live: false };
    return NextResponse.json(data);
  }
}

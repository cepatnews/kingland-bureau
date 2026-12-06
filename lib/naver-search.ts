import "server-only";
// 네이버 검색 API (블로그·뉴스). 네이버 개발자센터에서 받은 Client ID/Secret을
// NAVER_CLIENT_ID / NAVER_CLIENT_SECRET 환경변수에 넣으면 켜진다. 검색만 하는 키라 계정 권한이 없다.
// 문서: https://developers.naver.com/docs/serviceapi/search/blog/blog.md

export type NaverKind = "blog" | "news";

export interface NaverItem {
  title: string;
  link: string;
  description: string;
  source: string; // 블로그 이름 (뉴스는 빈 값)
  date: string; // 블로그 YYYYMMDD → YYYY-MM-DD, 뉴스 pubDate → YYYY-MM-DD
}

export const naverReady = () => Boolean(process.env.NAVER_CLIENT_ID && process.env.NAVER_CLIENT_SECRET);

const clean = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();

function day(kind: NaverKind, raw: string | undefined): string {
  if (!raw) return "";
  if (kind === "blog" && /^\d{8}$/.test(raw)) return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export async function naverSearch(kind: NaverKind, query: string, opts: { sort?: "sim" | "date"; display?: number } = {}): Promise<NaverItem[]> {
  if (!naverReady()) throw new Error("네이버 검색 키(NAVER_CLIENT_ID / NAVER_CLIENT_SECRET)가 설정되지 않았습니다.");
  const params = new URLSearchParams({ query, display: String(Math.min(Math.max(opts.display ?? 10, 1), 20)), sort: opts.sort ?? "sim" });
  const res = await fetch(`https://openapi.naver.com/v1/search/${kind}.json?${params}`, {
    headers: {
      "X-Naver-Client-Id": process.env.NAVER_CLIENT_ID!,
      "X-Naver-Client-Secret": process.env.NAVER_CLIENT_SECRET!,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const msg = res.status === 401 ? "키가 틀렸거나 검색 API 사용 신청이 안 됐습니다" : res.status === 429 ? "하루 사용량을 넘었습니다" : `오류 ${res.status}`;
    throw new Error(`네이버 검색 실패: ${msg}`);
  }
  const json = (await res.json()) as { items?: Record<string, string>[] };
  return (json.items ?? []).map((it) => ({
    title: clean(it.title ?? ""),
    link: it.link || it.originallink || "",
    description: clean(it.description ?? ""),
    source: clean(it.bloggername ?? ""),
    date: day(kind, it.postdate ?? it.pubDate),
  }));
}

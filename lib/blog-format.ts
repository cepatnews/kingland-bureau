// 블로그 원고 형식 (05 '블로그 원고'의 요약 칸에 본문 전체를 이 형식으로 저장).
//   ## 소제목            → 네이버 에디터 소제목(굵고 큰 글씨)
//   **굵게**             → 굵게
//   - 항목               → 목록
//   [사진: 설명]          → 사진 넣을 자리 (사단장님이 직접 사진 첨부)
//   빈 줄                → 문단 나눔
//   마지막 줄 "태그: #a #b" → 해시태그 (본문과 따로 복사)

export type BlogBlock =
  | { kind: "h"; text: string }
  | { kind: "p"; text: string }
  | { kind: "li"; text: string }
  | { kind: "photo"; text: string };

export interface BlogDraft {
  blocks: BlogBlock[];
  tags: string[];
}

export function parseBlog(raw: string): BlogDraft {
  const lines = raw.replace(/\r/g, "").split("\n");
  let tags: string[] = [];
  const blocks: BlogBlock[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join("\n") });
    para = [];
  };
  for (const line of lines) {
    const t = line.trim();
    const tagLine = t.match(/^(?:태그|tags?)\s*[:：]\s*(.+)$/i);
    if (tagLine) {
      tags = tagLine[1].split(/[\s,]+/).map((x) => x.replace(/^#+/, "")).filter(Boolean);
      continue;
    }
    if (!t) {
      flush();
      continue;
    }
    const photo = t.match(/^\[(?:사진|이미지)\s*[:：]?\s*(.*)\]$/);
    if (photo) {
      flush();
      blocks.push({ kind: "photo", text: photo[1] || "사진" });
    } else if (/^#{1,3}\s+/.test(t)) {
      flush();
      blocks.push({ kind: "h", text: t.replace(/^#{1,3}\s+/, "") });
    } else if (/^[-•·]\s+/.test(t)) {
      flush();
      blocks.push({ kind: "li", text: t.replace(/^[-•·]\s+/, "") });
    } else para.push(t);
  }
  flush();
  return { blocks, tags };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
const plainInline = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "$1");

/** 네이버 스마트에디터에 붙여 넣을 HTML (굵게·소제목·목록·줄바꿈 유지) */
export function blogHtml(d: BlogDraft): string {
  const out: string[] = [];
  let list: string[] = [];
  const flushList = () => {
    if (list.length) out.push(`<ul>${list.map((x) => `<li>${x}</li>`).join("")}</ul>`);
    list = [];
  };
  for (const b of d.blocks) {
    if (b.kind === "li") {
      list.push(inline(b.text));
      continue;
    }
    flushList();
    if (b.kind === "h") out.push(`<p><b><span style="font-size:19px">${inline(b.text)}</span></b></p>`);
    else if (b.kind === "photo") out.push(`<p style="color:#999">[📷 사진: ${esc(b.text)}]</p>`);
    else out.push(`<p>${inline(b.text)}</p>`);
    out.push("<p><br></p>");
  }
  flushList();
  return out.join("");
}

/** 서식 없이 붙여 넣을 때 쓰는 글자 버전 */
export function blogPlain(d: BlogDraft): string {
  return d.blocks
    .map((b) => (b.kind === "h" ? `■ ${plainInline(b.text)}` : b.kind === "li" ? `· ${plainInline(b.text)}` : b.kind === "photo" ? `[📷 사진: ${b.text}]` : plainInline(b.text)))
    .join("\n\n");
}

export const blogTagsText = (d: BlogDraft) => d.tags.map((t) => `#${t}`).join(" ");

/** 글자 수 (공백 포함, 사진 자리 제외) */
export const blogLength = (d: BlogDraft) => d.blocks.filter((b) => b.kind !== "photo").reduce((n, b) => n + plainInline(b.text).length, 0);

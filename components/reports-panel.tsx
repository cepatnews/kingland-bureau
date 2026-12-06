"use client";

import { useState } from "react";
import { namesOf, type Org } from "@/lib/chain-of-command";
import { api, fmtDate, type Resource } from "@/lib/client-api";
import { blogHtml, blogLength, blogPlain, blogTagsText, parseBlog } from "@/lib/blog-format";
import type { FinalReport, Task } from "@/lib/types";
import { Chip, Empty } from "./ui";

export function ReportsPanel({
  org,
  finals,
  tasks,
  toast,
  onOpenTask,
}: {
  org: Org;
  finals: Resource<FinalReport[]>;
  tasks: Task[];
  toast: (t: string, tone?: "ok" | "err") => void;
  onOpenTask: (id: string) => void;
}) {
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [onlyBlog, setOnlyBlog] = useState(false);
  const [making, setMaking] = useState(false);

  async function makeDaily() {
    setMaking(true);
    try {
      const { data } = await api<{ created: boolean; reason?: string }>("/api/cron/daily-report", { method: "POST" });
      if (data.created) {
        toast("오늘 일일 보고서를 만들었습니다.");
        void finals.reload();
      } else toast(data.reason ?? "만들 내용이 없습니다.", "err");
    } catch (e) {
      toast(`일일 보고 실패: ${e instanceof Error ? e.message : e}`, "err");
    } finally {
      setMaking(false);
    }
  }
  const list = (finals.data ?? []).filter((f) => (!onlyUnread || !f.confirmed) && (!onlyBlog || f.type === "블로그 원고"));
  const taskById = new Map(tasks.map((t) => [t.id, t]));

  async function toggle(f: FinalReport) {
    const next = !f.confirmed;
    const rollback = finals.mutate((prev) => prev.map((x) => (x.id === f.id ? { ...x, confirmed: next } : x)));
    try {
      const { data } = await api<FinalReport>("/api/reports", { method: "PATCH", body: JSON.stringify({ id: f.id, confirmed: next }) });
      finals.mutate((prev) => prev.map((x) => (x.id === data.id ? data : x)));
    } catch (e) {
      rollback();
      toast(`저장 실패: ${e instanceof Error ? e.message : e}`, "err");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <p className="text-xs text-muted">대장 피클 명의 종합 보고 (노션 05)</p>
        <div className="flex flex-wrap justify-end gap-1.5">
          <button onClick={makeDaily} disabled={making} className="rounded-full border border-line bg-card px-3 py-1 text-xs text-ink-2 disabled:opacity-50">
            {making ? "정리하는 중…" : "📑 지금 일일 보고 받기"}
          </button>
          <button onClick={() => setOnlyBlog((v) => !v)} className={`rounded-full border px-3 py-1 text-xs ${onlyBlog ? "border-[#9cc29a] bg-[#e4f1e1] text-[#3f6b3c]" : "border-line bg-card text-ink-2"}`}>
            📝 블로그
          </button>
          <button onClick={() => setOnlyUnread((v) => !v)} className={`rounded-full border px-3 py-1 text-xs ${onlyUnread ? "border-[#c9a27a] bg-[#f6e4c9] text-brown-2" : "border-line bg-card text-ink-2"}`}>
            미확인만
          </button>
        </div>
      </div>

      {!finals.data && finals.loading && <Empty>보고서를 불러오는 중…</Empty>}
      {finals.data && list.length === 0 && <Empty>{onlyUnread ? "확인하지 않은 보고서가 없습니다." : "아직 최종 보고서가 없습니다."}</Empty>}

      <div className="grid gap-3 md:grid-cols-2">
      {list.map((f) => f.type === "블로그 원고" ? (
        <BlogCard key={f.id} f={f} org={org} toast={toast} onToggle={() => toggle(f)} onOpenTask={onOpenTask} taskTitle={(id) => taskById.get(id)?.title} />
      ) : (
        <article key={f.id} className={`card flex flex-col p-4 ${f.confirmed ? "" : "border-[#e2c49e]"}`}>
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            {f.type && <Chip tone={f.type === "긴급" ? "alert" : f.type === "주간" ? "brown" : "plain"}>{f.type}</Chip>}
            <span className="text-xs text-muted">{fmtDate(f.date ?? f.createdAt)}</span>
            <span className="ml-auto text-xs text-muted">🥒 {f.authorIds.length ? namesOf(org, f.authorIds) : "대장 피클"}</span>
          </div>
          <h3 className="text-[15px] text-ink">{f.title}</h3>
          {f.summary && <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink-2">{f.summary}</p>}
          {f.taskIds.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {f.taskIds.map((id) => {
                const t = taskById.get(id);
                return (
                  <button key={id} onClick={() => onOpenTask(id)} className="max-w-full truncate rounded-full border border-line bg-card-2 px-2.5 py-1 text-xs text-ink-2">
                    📌 {t?.title ?? "관련 업무"}
                  </button>
                );
              })}
            </div>
          )}
          <ConfirmSwitch on={f.confirmed} onToggle={() => toggle(f)} />
        </article>
      ))}
      </div>
    </div>
  );
}

function ConfirmSwitch({ on, onToggle, label = "사단장 확인" }: { on: boolean; onToggle: () => void; label?: string }) {
  return (
    <div className="mt-auto pt-3">
      <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-line bg-card-2 px-3.5 py-2.5">
        <span className="text-sm text-ink">{label}</span>
        <span className={`relative h-7 w-12 rounded-full transition ${on ? "bg-[#8b5a2b]" : "bg-[#e5d6c0]"}`}>
          <input type="checkbox" className="peer sr-only" checked={on} onChange={onToggle} />
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-6" : "left-1"}`} />
        </span>
      </label>
    </div>
  );
}

/** 서식(HTML)과 글자 버전을 함께 클립보드에 — 네이버 에디터는 서식 버전을 받는다 */
async function copyRich(html: string, plain: string): Promise<boolean> {
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      await navigator.clipboard.write([
        new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([plain], { type: "text/plain" }) }),
      ]);
      return true;
    }
    await navigator.clipboard.writeText(plain);
    return true;
  } catch {
    return legacyCopy(html || null, plain);
  }
}

/** 클립보드 권한이 막힌 브라우저용: 화면 밖 편집 칸을 선택해 복사 (서식 유지) */
function legacyCopy(html: string | null, plain: string): boolean {
  const box = document.createElement("div");
  box.contentEditable = "true";
  box.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;white-space:pre-wrap";
  if (html) box.innerHTML = html;
  else box.textContent = plain;
  document.body.appendChild(box);
  const range = document.createRange();
  range.selectNodeContents(box);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {}
  sel?.removeAllRanges();
  box.remove();
  return ok;
}

/** 블로그 원고 카드: 미리보기 · 블로그용 복사 · 제목/태그 복사 */
function BlogCard({
  f,
  org,
  toast,
  onToggle,
  onOpenTask,
  taskTitle,
}: {
  f: FinalReport;
  org: Org;
  toast: (t: string, tone?: "ok" | "err") => void;
  onToggle: () => void;
  onOpenTask: (id: string) => void;
  taskTitle: (id: string) => string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const d = parseBlog(f.summary);
  const photos = d.blocks.filter((b) => b.kind === "photo").length;
  const shown = open ? d.blocks : d.blocks.slice(0, 3);
  const copy = async (what: "body" | "title" | "tags") => {
    let ok = false;
    if (what === "body") ok = await copyRich(blogHtml(d), blogPlain(d));
    else {
      const t = what === "title" ? f.title : blogTagsText(d);
      try {
        await navigator.clipboard.writeText(t);
        ok = true;
      } catch {
        ok = legacyCopy(null, t);
      }
    }
    toast(ok ? (what === "body" ? "본문을 복사했습니다. 네이버 블로그 글쓰기 본문에 붙여 넣으세요." : what === "title" ? "제목을 복사했습니다." : "태그를 복사했습니다.") : "복사하지 못했습니다. 길게 눌러 직접 복사해 주세요.", ok ? "ok" : "err");
  };
  const strong = (s: string) => s.split(/(\*\*.+?\*\*)/g).map((part, i) => (part.startsWith("**") && part.endsWith("**") ? <b key={i} className="rounded bg-[#f6e4c9]/70 px-0.5 text-ink">{part.slice(2, -2)}</b> : <span key={i}>{part}</span>));
  return (
    <article className={`card flex flex-col p-4 md:col-span-2 ${f.confirmed ? "" : "border-[#b9d6b4]"}`}>
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
        <span className="rounded-full border border-[#9cc29a] bg-[#e4f1e1] px-2 py-0.5 text-[11px] text-[#3f6b3c]">📝 블로그 원고</span>
        <span className="text-xs text-muted">{fmtDate(f.date ?? f.createdAt)}</span>
        <span className="text-xs text-muted">· {blogLength(d).toLocaleString()}자 · 사진 {photos}곳</span>
        <span className="ml-auto text-xs text-muted">🥒 {f.authorIds.length ? namesOf(org, f.authorIds) : "대장 피클"}</span>
      </div>
      <div className="flex items-start gap-2">
        <h3 className="flex-1 text-[16px] text-ink">{f.title}</h3>
        <button onClick={() => copy("title")} className="shrink-0 rounded-full border border-line bg-card px-2.5 py-1 text-xs text-ink-2">제목 복사</button>
      </div>

      <div className="mt-2 flex flex-col gap-2 rounded-2xl border border-line bg-card-2/60 px-3.5 py-3 text-sm leading-relaxed text-ink-2">
        {shown.map((b, i) =>
          b.kind === "h" ? (
            <p key={i} className="pt-1 text-[15px] text-ink"><b>{strong(b.text)}</b></p>
          ) : b.kind === "li" ? (
            <p key={i} className="pl-3">· {strong(b.text)}</p>
          ) : b.kind === "photo" ? (
            <p key={i} className="rounded-xl border border-dashed border-[#d8c3a5] bg-card px-3 py-2 text-xs text-muted">📷 사진: {b.text}</p>
          ) : (
            <p key={i} className="whitespace-pre-wrap">{strong(b.text)}</p>
          ),
        )}
        {d.blocks.length > 3 && (
          <button onClick={() => setOpen((v) => !v)} className="self-start text-xs text-brown-2 underline underline-offset-2">
            {open ? "접기" : `전체 보기 (${d.blocks.length - 3}단락 더)`}
          </button>
        )}
      </div>

      {d.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {d.tags.map((t) => (
            <span key={t} className="rounded-full bg-[#eef4ec] px-2 py-0.5 text-xs text-[#4f7a4b]">#{t}</span>
          ))}
          <button onClick={() => copy("tags")} className="rounded-full border border-line bg-card px-2.5 py-1 text-xs text-ink-2">태그 복사</button>
        </div>
      )}

      <button onClick={() => copy("body")} className="btn-brown mt-3 rounded-2xl px-4 py-3 text-[15px]">📋 블로그용 복사 (본문)</button>
      <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
        네이버 블로그 앱·웹 글쓰기 → 제목 붙여넣기 → 본문에 붙여넣기 → 📷 사진 자리에 사진 넣기 → 태그 붙여넣기 → 발행
      </p>
      {f.taskIds.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {f.taskIds.map((id) => (
            <button key={id} onClick={() => onOpenTask(id)} className="max-w-full truncate rounded-full border border-line bg-card-2 px-2.5 py-1 text-xs text-ink-2">
              📌 {taskTitle(id) ?? "관련 업무"}
            </button>
          ))}
        </div>
      )}
      <ConfirmSwitch on={f.confirmed} onToggle={onToggle} label="발행 완료 (사단장 확인)" />
    </article>
  );
}

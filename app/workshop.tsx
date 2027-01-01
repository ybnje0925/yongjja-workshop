"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Search,
  X,
  Plus,
  Minus,
  Pause,
  Play,
  Clapperboard,
} from "lucide-react";
import data from "../data/projects.json";
const { projects, synced } = data;
import { categories, statuses, filterProjects } from "../lib/catalog.mjs";
type Project = (typeof projects)[number];
type Note = { todo: string; memo: string; done: boolean; status: string };
type Notes = Record<string, Note | null>;
const api = "/api/owner-state";
const latest = [...projects]
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 6);
const number = (p: Project) => String(projects.indexOf(p) + 1).padStart(2, "0");
const format = (date: string) => date.replaceAll("-", ".");
const send = (method: string, data: unknown) =>
  fetch(api, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
function Owner({
  project: p,
  note,
  onSave,
}: {
  project: Project;
  note: Note | null;
  onSave: (item: Note) => void;
}) {
  const [value, set] = useState(
    note ?? { todo: "", memo: "", done: false, status: p.status },
  );
  const [msg, say] = useState("");
  function change(patch: Partial<Note>) {
    set({ ...value, ...patch });
    say("");
  }
  return (
    <form
      className="owner"
      onSubmit={async (e) => {
        e.preventDefault();
        say("저장 중…");
        try {
          const r = await send("PATCH", { slug: p.slug, ...value });
          if (!r.ok) throw Error();
          onSave(await r.json());
          say("이 브라우저에 저장했습니다.");
        } catch {
          say("저장하지 못했습니다. 접속 권한을 확인하세요.");
        }
      }}
    >
      <h3>내 작업 기록</h3>
      <label>
        운영 상태
        <select
          value={value.status}
          onChange={(e) => change({ status: e.target.value })}
        >
          {statuses.slice(1).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        다음 할 일
        <input
          maxLength={60}
          value={value.todo}
          onChange={(e) => change({ todo: e.target.value })}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={value.done}
          onChange={(e) => change({ done: e.target.checked })}
        />{" "}
        완료
      </label>
      <label>
        관리 메모
        <textarea
          maxLength={180}
          value={value.memo}
          onChange={(e) => change({ memo: e.target.value })}
        />
      </label>
      <button disabled={msg === "저장 중…"}>기록 저장</button>{" "}
      <small role="status">{msg}</small>
    </form>
  );
}
export default function Workshop({
  authenticated,
  buildVersion,
}: {
  authenticated: boolean;
  buildVersion: string;
}) {
  const [category, tab] = useState(-1),
    [status, choose] = useState("전체"),
    [query, search] = useState("");
  const [lab, expand] = useState(false),
    [selected, select] = useState<Project | null>(null);
  const [notes, save] = useState<Notes | null>(null),
    [preview, toggle] = useState(false);
  const [index, tick] = useState(0),
    [paused, pause] = useState(false),
    [hover, hold] = useState(false);
  const [error, warn] = useState(false);
  const [updateStatus, setUpdateStatus] = useState("");
  const [checking, setChecking] = useState(false);
  async function checkUpdate() {
    setChecking(true);
    setUpdateStatus("업데이트를 확인하고 있습니다…");
    try {
      const response = await fetch("/api/version", { cache: "no-store" });
      if (!response.ok) throw new Error("Version request failed");
      const data = await response.json();
      if (typeof data.version !== "string" || !data.version) throw new Error("Invalid version");
      if (data.version !== buildVersion) {
        setUpdateStatus("새 버전으로 새로고침합니다…");
        window.location.reload();
        return;
      }
      setUpdateStatus("최신 버전입니다.");
    } catch {
      setUpdateStatus("업데이트를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally { setChecking(false); }
  }
  const dialog = useRef<HTMLDialogElement>(null);
  const owner = notes && !preview;
  const visible = filterProjects(projects, category, status, query);
  useEffect(() => {
    const url = new URL(location.href),
      key = url.searchParams.get("key");
    if (key !== null) {
      url.searchParams.delete("key");
      history.replaceState(history.state, "", url);
    }
    async function load() {
      if (key !== null) {
        const res = await send("POST", { key });
        if (!res.ok) {
          warn(true);
          return;
        }
      } else if (!authenticated) return;
      const r = await fetch(api, { cache: "no-store" });
      if (r.ok) save(await r.json());
      else warn(true);
    }
    load().catch(() => warn(true));
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => pause(media.matches);
    change();
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, [authenticated]);
  useEffect(() => {
    if (paused || hover || selected) return;
    const id = setInterval(() => tick((i) => (i + 1) % latest.length), 6000);
    return () => clearInterval(id);
  }, [paused, hover, selected]);
  useEffect(() => {
    if (selected) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    }
  }, [selected]);
  const current = latest[index];
  function card(p: Project) {
    return (
      <button
        key={p.slug}
        className={
          p.slug === "home-wallboard" && visible.length === 14
            ? "card last"
            : "card"
        }
        onClick={() => select(p)}
        aria-label={p.name + " 상세 보기"}
      >
        <span className="art">
          <img
            width="1200"
            height="750"
            loading={projects.indexOf(p) < 3 ? "eager" : "lazy"}
            src={"/previews/" + p.slug + ".webp"}
            alt={p.preview}
          />
          <span className="num">{number(p)}</span>
          <span className={"state s" + statuses.indexOf(p.status)}>
            {p.status}
          </span>
        </span>
        <span className="name">
          {p.name}
          <ArrowUpRight size={23} />
        </span>
        <span className="desc">{p.description}</span>
        <span className="tags">
          {p.stack.slice(0, 3).map((t) => (
            <span key={t}>{t}</span>
          ))}
        </span>
        <span className="log">
          <time dateTime={p.date}>{format(p.date).slice(5)}</time>
          <span className="truncate">{p.recentUpdatesKr[0]}</span>
        </span>
      </button>
    );
  }
  const p = selected;
  return (
    <div className="shell">
      <a href="#projects" className="skip">
        프로젝트로 건너뛰기
      </a>
      {error && <p role="alert">오너 인증을 확인하지 못했습니다.</p>}
      {notes && (
        <div className="mode">
          {!preview && <b>OWNER MODE</b>}
          <button onClick={() => toggle(!preview)}>
            {preview ? "오너 모드로 돌아가기" : "퍼블릭 뷰 미리보기"}
          </button>
        </div>
      )}
      <header>
        <div>
          <div className="brand">
            YONGJJA WORKSHOP <i /> AI MAKER STUDIO
          </div>
          <h1>
            용쨔의 작업실
            <svg aria-hidden="true" viewBox="0 0 80 80">
              {Array.from({ length: 6 }, (_, i) => (
                <path
                  key={i}
                  d="M40 2V78"
                  stroke="currentColor"
                  strokeWidth="10"
                  transform={"rotate(" + i * 30 + " 40 40)"}
                />
              ))}
            </svg>
          </h1>
        </div>
        <div className="counters">
          <div>
            메인 <b>{projects.filter((p) => !p.lab).length}</b>
            <span /> 영상실 <b>2</b>
          </div>
          최근 동기화 <time>{format(synced)}</time>
        </div>
      </header>
      <aside
        aria-label="최근 소식"
        onMouseEnter={() => hold(true)}
        onMouseLeave={() => hold(false)}
      >
        <strong>
          <i />
          최근 업데이트
        </strong>
        <button
          className="news"
          onFocus={() => hold(true)}
          onBlur={() => hold(false)}
          onClick={() => select(current)}
        >
          <span key={index}>
            <b>{current.name}</b> {current.recentUpdatesKr[0]}
          </span>
          <ArrowRight size={17} />
        </button>
        <time>{format(current.date)}</time>
        <button
          className="pause"
          aria-label={paused ? "업데이트 재생" : "업데이트 일시정지"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
      </aside>
      <main id="projects">
        <div className="filters">
          <nav aria-label="카테고리">
            {categories.map((c, i) => (
              <button
                key={c}
                aria-pressed={category === i - 1}
                onClick={() => tab(i - 1)}
              >
                {c}
                {!i && <sup>{projects.filter((p) => !p.lab).length}</sup>}
              </button>
            ))}
          </nav>
          <div className="tools">
            <select
              aria-label="상태"
              value={status}
              onChange={(e) => choose(e.target.value)}
            >
              {statuses.map((s) => (
                <option value={s} key={s}>
                  {s === "전체" ? "상태 전체" : s}
                </option>
              ))}
            </select>
            <label className="search">
              <Search size={18} />
              <input
                type="search"
                name="q"
                autoComplete="off"
                value={query}
                aria-label="프로젝트 검색"
                placeholder="프로젝트 검색…"
                onChange={(e) => search(e.target.value)}
              />
            </label>
          </div>
        </div>
        <h2 className="sr-only" aria-live="polite">
          프로젝트 {visible.length}개
        </h2>
        <div className="catalog">{visible.map(card)}</div>
        {!visible.length && (
          <div className="empty">
            조건에 맞는 프로젝트가 없습니다.{" "}
            <button
              onClick={() => {
                tab(-1);
                choose("전체");
                search("");
              }}
            >
              필터 초기화
            </button>
          </div>
        )}
        <h2>
          <button
            className="lab"
            aria-expanded={lab}
            aria-controls="films"
            onClick={() => expand(!lab)}
          >
            <Clapperboard />
            영상 실험실 <span>· 2편 {lab ? "접기" : "펼쳐보기"}</span>
            {lab ? <Minus /> : <Plus />}
          </button>
        </h2>
        <div id="films" inert={!lab} className={lab ? "open" : ""}>
          <div>
            <div className="catalog">
              {projects.filter((p) => p.lab).map(card)}
            </div>
          </div>
        </div>
      </main>
      <footer>
        <span>YONGJJA WORKSHOP · © {synced.slice(0, 4)}</span>
        <div className="update-control">
          <button type="button" disabled={checking} onClick={checkUpdate}>업데이트 확인</button>
          <span role="status">{updateStatus}</span>
        </div>
      </footer>
      <dialog
        ref={dialog}
        aria-labelledby="title"
        onClose={() => select(null)}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {p && (
          <article>
            <div className="top">
              <span>
                {number(p)} /{" "}
                {p.lab ? "영상 실험실" : categories[p.category + 1]}
              </span>
              <button aria-label="닫기" onClick={() => dialog.current?.close()}>
                <X />
              </button>
            </div>
            <h2 id="title">{p.name}</h2>
            <p>{p.description}</p>
            {owner && (
              <Owner
                project={p}
                note={notes[p.slug]}
                onSave={(n) => save({ ...notes, [p.slug]: n })}
              />
            )}
            <figure>
              <img
                src={"/previews/" + p.slug + ".webp"}
                width="1200"
                height="750"
                alt={p.preview}
              />
              <figcaption>
                {p.preview} · {p.status}
              </figcaption>
            </figure>
            <div className="links">
            {!p.live && !p.repo && <span>?? ?? ?? ?</span>}
              {p.live && (
                <a href={p.live} target="_blank" rel="noreferrer">
                  사이트 열기 ↗
                </a>
              )}
              {p.repo && (
                <a
                  href={"https://github.com/ybnje0925/" + p.repo}
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub ↗
                </a>
              )}
            </div>
            <h3>
              최근 업데이트 <time>{format(p.date)}</time>
            </h3>
            <ul>
              {p.recentUpdatesKr.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            {p.github && (
              <p className="git">
                GitHub · {p.github.at.slice(0, 10)} · {p.github.language} ·{" "}
                {p.github.summary}
              </p>
            )}
            <h3>기술 스택</h3>
            <div className="tags">
              {p.stack.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            {p.ai.length > 0 && (
              <>
                <h3>AI · 제작 도구</h3>
                <div className="tags">
                  {p.ai.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              </>
            )}
          </article>
        )}
      </dialog>
    </div>
  );
}

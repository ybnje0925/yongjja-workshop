"use client";

import { useState } from "react";
import styles from "./demo.module.css";

const checks = [
  "작업 구역 입구에 안내 표지가 있는지 확인",
  "보행 통로에 자재가 쌓여 있지 않은지 확인",
  "작업 전 보호구 착용 상태 확인",
];

function SafetyDemo() {
  const [completed, setCompleted] = useState<string[]>([]);
  return (
    <section className={styles.panel} aria-labelledby="demo-title">
      <h2 id="demo-title">현장 순회 점검표</h2>
      <p role="status">{completed.length} / {checks.length}개 확인</p>
      <ul className={styles.list}>
        {checks.map((check) => (
          <li key={check}>
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={completed.includes(check)}
                onChange={(event) =>
                  setCompleted(event.target.checked
                    ? [...completed, check]
                    : completed.filter((item) => item !== check))
                }
              />
              {check}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

const days = [
  { city: "베이징", plans: [["09:30", "도심 산책"], ["13:00", "박물관 관람"], ["17:30", "저녁 식사"]] },
  { city: "톈진", plans: [["10:00", "기차로 이동"], ["14:00", "강변 산책"], ["18:00", "야경 보기"]] },
];

function TripDemo() {
  const [day, select] = useState(0);
  const plan = days[day];
  return (
    <section className={styles.panel} aria-labelledby="demo-title">
      <h2 id="demo-title">여행 수첩</h2>
      <div className={styles.controls} aria-label="일정 선택">
        {days.map(({ city }, index) => (
          <button key={city} type="button" aria-pressed={day === index} onClick={() => select(index)}>
            {index + 1}일차 · {city}
          </button>
        ))}
      </div>
      <ol className={styles.list} aria-label={plan.city + " 예시 일정"}>
        {plan.plans.map(([time, label]) => (
          <li key={time}><time dateTime={time}>{time}</time> {label}</li>
        ))}
      </ol>
    </section>
  );
}

const notes = [
  { title: "오래 찾을 수 있는 노트 제목 짓기", excerpt: "제목에 핵심어를 넣고, 같은 작업을 다룬 노트끼리 연결합니다.", keyword: "노트 정리" },
  { title: "한 주의 작업을 되돌아보는 법", excerpt: "반복해서 나온 질문을 한곳에 모아 다음에 시도할 일을 정합니다.", keyword: "주간 기록" },
  { title: "두 영상에서 공통으로 다룬 내용 찾기", excerpt: "관련 내용에 같은 키워드를 붙이면 나중에 다시 꺼내 보기 쉽습니다.", keyword: "노트 정리" },
];

function VideoDemo() {
  const [query, search] = useState("");
  const term = query.trim();
  const matches = notes.filter((note) =>
    [note.title, note.excerpt, note.keyword].some((value) => value.includes(term))
  );
  return (
    <section className={styles.panel} aria-labelledby="demo-title">
      <h2 id="demo-title">영상에서 만든 노트</h2>
      <label className={styles.search}>
        예시 노트 검색
        <input type="search" value={query} onChange={(event) => search(event.target.value)} />
      </label>
      <p role="status">{matches.length}개 노트</p>
      <ul className={styles.list}>
        {matches.map((note) => (
          <li key={note.title}>
            <h3>{note.title}</h3>
            <p>{note.excerpt}</p>
            <button type="button" aria-pressed={term === note.keyword} onClick={() => search(term === note.keyword ? "" : note.keyword)}>
              {note.keyword}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Demo({ slug }: { slug: string }) {
  if (slug === "simonsafe") return <SafetyDemo />;
  if (slug === "china-trip") return <TripDemo />;
  return <VideoDemo />;
}

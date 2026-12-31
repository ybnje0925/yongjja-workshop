export const categories = [
  "전체",
  "웹앱 · 생활",
  "AI · 자동화",
  "콘텐츠 · 아카이브",
];
export const statuses = ["전체", "운영 중", "개발 중", "아카이브"];
/** @template {{lab:boolean,category:number,status:string,name:string,description:string,stack:string[],recentUpdatesKr:string[],ai:string[]}} P
 * @param {P[]} projects */
export function filterProjects(
  projects,
  category = -1,
  status = "전체",
  query = "",
) {
  const term = query.trim().toLowerCase();
  return projects.filter(
    (p) =>
      !p.lab &&
      (category === -1 || category === p.category) &&
      (status === "전체" || p.status === status) &&
      [p.name, p.description, ...p.stack, ...p.recentUpdatesKr, ...p.ai]
        .join(" ")
        .toLowerCase()
        .includes(term),
  );
}

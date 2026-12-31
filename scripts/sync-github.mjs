import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
export function summarize(subject) {
  for (const [pattern, text] of [
    [/fix|repair|resolve/i, "오류를 수정했습니다."],
    [/docs|readme/i, "사용 안내를 고쳤습니다."],
    [/test|spec/i, "테스트를 보강했습니다."],
    [/add|feat/i, "기능을 추가했습니다."],
    [/style|layout/i, "화면 구성을 다듬었습니다."],
  ]) {
    if (pattern.test(subject)) return text;
  }
  return "코드를 정리했습니다.";
}
async function api(path) {
  const res = await fetch("https://api.github.com/repos/ybnje0925/" + path, {
    headers: {
      accept: "application/vnd.github+json",
      ...(process.env.GITHUB_TOKEN
        ? { Authorization: "Bearer " + process.env.GITHUB_TOKEN }
        : {}),
    },
    redirect: "error",
  });
  if (!res.ok) throw Error("GitHub " + res.status);
  return res.json();
}
async function sync() {
  const file = new URL("../data/projects.json", import.meta.url);
  const data = JSON.parse(await readFile(file, "utf8"));
  for (const p of data.projects) {
    if (!["homekeeper", "Skill-Lab"].includes(p.repo)) continue;
    const meta = await api(p.repo);
    if (
      meta.visibility !== "public" ||
      meta.fork ||
      meta.full_name !== "ybnje0925/" + p.repo
    )
      throw Error("Repository verification failed");
    const [{ commit, sha }] = await api(p.repo + "/commits?per_page=1");
    // Retain curated descriptions. Never publish free-form remote text.
    p.github = {
      sha,
      at: commit.committer.date,
      language: meta.language,
      description:
        meta.description ===
        "Skill-Lab: AI agent skill comparison experiments & interactive showcases"
          ? meta.description
          : p.description,
      summary: summarize(commit.message.split("\n")[0]),
    };
  }
  data.synced = new Date(Date.now() + 32400000).toISOString().slice(0, 10);
  await writeFile(file, JSON.stringify(data, null, 2) + "\n");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await sync();

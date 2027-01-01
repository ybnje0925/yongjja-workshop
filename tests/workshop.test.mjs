import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { filterProjects, statuses } from "../lib/catalog.mjs";
import { matches, issue, valid, seal, unseal, lifetime } from "../lib/auth.mjs";
import { summarize } from "../scripts/sync-github.mjs";
import data from "../data/projects.json" with { type: "json" };
const { projects } = data;
test("ordered collection and preview assets", () => {
  assert.deepEqual(
    projects.map((p) => p.slug),
    "skill-lab review-hub financev2 homekeeper foood tennis-jabajwo simonsafe carlog china-trip yotube-extractor naver-blog-studio bible bomi-archive home-wallboard astra-3d-video dream-short".split(
      " ",
    ),
  );
  projects.forEach((p, i) => {
    assert.equal(p.lab, i >= 14);
    assert.ok(p.name && p.description && p.stack.length && p.preview);
    assert.ok(
      [0, 1, 2].includes(p.category) && statuses.slice(1).includes(p.status),
    );
    assert.ok(
      p.recentUpdatesKr.length >= 3 &&
        p.recentUpdatesKr.length <= 5 &&
        p.recentUpdatesKr.every((s) => /[가-힣]/.test(s)),
    );
    assert.equal(
      readFileSync("public/previews/" + p.slug + ".webp").toString(
        "ascii",
        8,
        12,
      ),
      "WEBP",
    );
  });
});
test("filters combine and exclude films", () => {
  assert.equal(filterProjects(projects).length, 14);
  assert.equal(filterProjects(projects, 0).length, 9);
  assert.equal(filterProjects(projects, 0, "아카이브")[0].slug, "china-trip");
  for (const term of ["RECHARTS", "명의자", "가계부 엑셀", "financev2"])
    assert.deepEqual(
      filterProjects(projects, -1, "개발 중", term).map((p) => p.slug),
      ["financev2"],
    );
  assert.deepEqual(filterProjects(projects, 1, "전체", "financev2"), []);
});
test("login, rotation, tampering and expiry", () => {
  const secret = randomUUID(),
    token = issue(secret);
  assert.ok(matches(secret, secret) && valid(token, secret));
  assert.ok(
    !matches("x", secret) && !matches("", "") && !valid(token, undefined),
  );
  assert.ok(
    !valid(token, randomUUID()) && !valid(token.slice(0, -2) + "gg", secret),
  );
  assert.ok(!valid(token, secret, Date.now() + lifetime * 1000));
  assert.ok(!valid("9" + token.slice(1), secret));
});
test("encrypted records bind to project and owner", () => {
  const secret = randomUUID(),
    item = { memo: randomUUID() },
    box = seal(item, secret, "a");
  assert.ok(!box.includes(item.memo));
  assert.deepEqual(unseal(box, secret, "a"), item);
  assert.equal(unseal(box, secret, "b"), null);
  assert.equal(unseal(box, randomUUID(), "a"), null);
});
test("commit summaries keep remote strings out", () => {
  for (const [s, re] of [
    ["fix: x", /오류/],
    ["feat: x", /기능/],
    ["docs: x", /안내/],
    ["test: x", /테스트/],
    ["misc: x", /코드/],
  ])
    assert.match(summarize(s), re);
});

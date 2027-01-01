import Link from "next/link";
import { notFound } from "next/navigation";
import data from "../../../data/projects.json";
import { demoSlugs, hasProjectDemo } from "../../../lib/project-demos.mjs";
import Demo from "./demo";
import styles from "./demo.module.css";

export function generateStaticParams() {
  return demoSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = data.projects.find((item) => item.slug === slug);
  return { title: project ? project.name + " 데모 · 용쨔의 작업실" : "용쨔의 작업실" };
}

export default async function DemoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = data.projects.find((item) => item.slug === slug);
  if (!project || !hasProjectDemo(slug)) notFound();

  return (
    <main className={styles.page}>
      <Link className={styles.back} href="/">← 용쨔의 작업실</Link>
      <p className={styles.kicker}>프로젝트 데모 · 가상 데이터</p>
      <h1 className={styles.title}>{project.name}</h1>
      <p className={styles.intro}>{project.description}</p>
      <Demo slug={slug} />
    </main>
  );
}

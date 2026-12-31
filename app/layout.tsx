import "@fontsource-variable/noto-sans-kr";
import "@fontsource/space-grotesk/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/fraunces/latin-600.css";
import "./style.css";
export const metadata = {
  title: "용쨔의 작업실 · Yongjja Workshop",
  description: "직접 만들어 쓰는 웹앱과 자동화 도구, 영상 작업을 모았습니다.",
  referrer: "no-referrer",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}

import { cookies } from "next/headers";
import { valid } from "../lib/auth.mjs";
import Workshop from "./workshop";
import build from "../data/build-version.json";
export default async function Page() {
  const token = (await cookies()).get("workshop")?.value;
  return (
    <Workshop authenticated={valid(token, process.env.OWNER_ACCESS_KEY)} buildVersion={build.version} />
  );
}

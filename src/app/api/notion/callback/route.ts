import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { notionConnections } from "@/db/schema";
import { decrypt } from "@/lib/crypto";
import { redirectUri, requestToken } from "@/lib/notion";

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  let target = "/settings/notion?error=connect";
  try {
    const cookie = request.cookies.get("notion_oauth")?.value;
    const code = request.nextUrl.searchParams.get("code");
    if (cookie && code) {
      const saved = JSON.parse(decrypt(cookie)) as Record<"userId" | "clientId" | "state" | "verifier", string>;
      if (saved.userId === userId && saved.state === request.nextUrl.searchParams.get("state")) {
        const token = await requestToken({
          grant_type: "authorization_code",
          code,
          client_id: saved.clientId,
          redirect_uri: redirectUri(),
          code_verifier: saved.verifier,
        });
        const values = { ...token, clientId: saved.clientId };
        await db
          .insert(notionConnections)
          .values({ userId, ...values })
          .onConflictDoUpdate({ target: notionConnections.userId, set: values });
        target = "/settings/notion";
      }
    }
  } catch (error) {
    console.error(error);
  }

  const response = NextResponse.redirect(new URL(target, process.env.APP_URL ?? request.url));
  response.cookies.delete({ name: "notion_oauth", path: "/api/notion" });
  return response;
}

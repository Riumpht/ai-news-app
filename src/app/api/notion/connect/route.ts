import { createHash, randomBytes } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { encrypt } from "@/lib/crypto";
import { authorizeUrl, redirectUri, registerClient } from "@/lib/notion";

export async function GET(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  try {
    const clientId = await registerClient();
    const state = randomBytes(24).toString("base64url");
    const verifier = randomBytes(48).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");

    const response = NextResponse.redirect(authorizeUrl(clientId, state, challenge));
    response.cookies.set("notion_oauth", encrypt(JSON.stringify({ userId, clientId, state, verifier })), {
      httpOnly: true,
      secure: redirectUri().startsWith("https:"),
      sameSite: "lax",
      maxAge: 600,
      path: "/api/notion",
    });
    return response;
  } catch (error) {
    console.error(error);
    return NextResponse.redirect(new URL("/settings/notion?error=connect", request.url));
  }
}

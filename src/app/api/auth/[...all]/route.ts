import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const handler = toNextJsHandler(auth);

export const GET = handler.GET;

export async function POST(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);

  // Prevent uninvited public account creation via Better Auth's default sign-up route.
  if (pathname.startsWith("/api/auth/sign-up")) {
    return NextResponse.json(
      { error: "Sign-up requires a valid invite code via /api/signup." },
      { status: 403 },
    );
  }

  return handler.POST(request);
}

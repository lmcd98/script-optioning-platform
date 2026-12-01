import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  createPersonalOrganization,
  deleteUserAccount,
  redeemInviteAtomically,
  rollbackInviteRedemption,
  validateInviteForEmail,
} from "@/lib/invites/service";
import { signupSchema } from "@/lib/validation/auth";

interface BetterAuthSignUpBody {
  user?: {
    id?: string;
    email?: string;
  };
  message?: string;
  code?: string;
}

export async function POST(request: Request): Promise<Response> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = signupSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Invalid signup details." },
      { status: 400 },
    );
  }

  const { email, password, inviteCode } = parsed.data;

  // Validate invite code on the server before creating any account.
  const inviteCheck = await validateInviteForEmail(inviteCode, email);
  if (!inviteCheck.valid) {
    return NextResponse.json({ error: inviteCheck.reason }, { status: 403 });
  }

  let signUpResponse: Response;
  try {
    signUpResponse = await auth.api.signUpEmail({
      body: {
        email,
        password,
        name: inviteCheck.invite.testerName,
      },
      headers: request.headers,
      asResponse: true,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 },
    );
  }

  let payload: BetterAuthSignUpBody = {};
  try {
    payload = (await signUpResponse.json()) as BetterAuthSignUpBody;
  } catch {
    payload = {};
  }

  if (!signUpResponse.ok) {
    const status =
      signUpResponse.status >= 400 && signUpResponse.status < 500
        ? signUpResponse.status
        : 400;
    return NextResponse.json(
      { error: payload.message ?? "Account creation failed." },
      { status },
    );
  }

  const userId = payload.user?.id;
  if (!userId) {
    return NextResponse.json(
      { error: "Account creation failed to return a user ID." },
      { status: 500 },
    );
  }

  // Atomically redeem the invite code; roll back the user if a race occurs.
  const redeemed = await redeemInviteAtomically(inviteCheck.invite.id, userId);
  if (!redeemed) {
    await deleteUserAccount(userId);
    return NextResponse.json(
      { error: "This invite code is no longer available." },
      { status: 409 },
    );
  }

  // Create the user's solo-member personal organization; roll back everything on failure.
  try {
    await createPersonalOrganization(userId, inviteCheck.invite.testerName);
  } catch {
    await rollbackInviteRedemption(inviteCheck.invite.id, userId);
    await deleteUserAccount(userId);
    return NextResponse.json(
      { error: "Failed to finalize account setup. Please try again." },
      { status: 500 },
    );
  }

  const response = NextResponse.json(
    {
      user: {
        id: userId,
        email: payload.user?.email ?? email,
      },
    },
    { status: 201 },
  );

  for (const cookie of signUpResponse.headers.getSetCookie()) {
    response.headers.append("Set-Cookie", cookie);
  }

  return response;
}

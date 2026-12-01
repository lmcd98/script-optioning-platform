import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { APP_CONFIG } from "@/lib/config/domain";

async function AuthenticatedDashboard() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-2">
        <Badge variant="secondary" className="w-fit">
          Signed in
        </Badge>
        <CardTitle className="text-xl">{APP_CONFIG.displayName}</CardTitle>
        <CardDescription>Protected dashboard</CardDescription>
      </CardHeader>
      <CardContent className="space-y-1 text-sm">
        <p className="text-muted-foreground">Signed-in email</p>
        <p className="font-medium break-all">{session.user.email}</p>
      </CardContent>
      <CardFooter>
        <SignOutButton />
      </CardFooter>
    </Card>
  );
}

export default function DashboardPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Suspense
        fallback={
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Loading dashboard...</CardTitle>
            </CardHeader>
          </Card>
        }
      >
        <AuthenticatedDashboard />
      </Suspense>
    </main>
  );
}

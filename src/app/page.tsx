import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { APP_CONFIG } from "@/lib/config/domain";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2">
          <Badge variant="secondary" className="w-fit">
            Invite-only preview
          </Badge>
          <CardTitle className="text-xl">{APP_CONFIG.displayName}</CardTitle>
          <CardDescription>
            A marketplace where screenwriters offer exclusive 12-month script
            options to filmmakers.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/signup"
            className={cn(buttonVariants({ variant: "default" }), "flex-1")}
          >
            Sign up with invite
          </Link>
          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "outline" }), "flex-1")}
          >
            Log in
          </Link>
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "ghost" }), "flex-1")}
          >
            Dashboard
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}

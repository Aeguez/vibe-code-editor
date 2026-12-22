import Link from "next/link";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DEFAULT_LOGIN_REDIRECT } from "@/routes";
import { signIn } from "@/auth";

async function handleGithubSignIn() {
  "use server";
  await signIn("github", { redirectTo: DEFAULT_LOGIN_REDIRECT });
}

const SignInFormClient = () => {
  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold text-center">
          Sign In
        </CardTitle>
        <CardDescription className="text-center">
          Use your GitHub account to continue
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-4">
        <form action={handleGithubSignIn}>
          <Button type="submit" variant={"outline"} className="w-full">
            <Image src="/github.svg" alt="" width={16} height={16} />
            <span>Sign in with GitHub</span>
          </Button>
        </form>
      </CardContent>

      <CardFooter>
        <p className="text-sm text-center text-gray-500 dark:text-gray-400 w-full">
          Before signing in, review the{" "}
          <Link href="/terms" className="underline hover:text-primary">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline hover:text-primary">
            Privacy Policy
          </Link>
          .
        </p>
      </CardFooter>
    </Card>
  );
};

export default SignInFormClient;

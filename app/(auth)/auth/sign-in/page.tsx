import SignInFormClient from "@/modules/auth/components/sign-in-form-client";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function SignInPage() {
  return (
    <>
      <Link
        href="/"
        className="mb-5 inline-flex items-center gap-2 text-sm text-zinc-200 hover:underline"
      >
        <ArrowLeft size={16} /> Back to home
      </Link>
      <Image
        src="/login.svg"
        alt=""
        height={300}
        width={300}
        className="mb-6 h-[min(32dvh,280px)] object-contain"
      />
      <SignInFormClient />
    </>
  );
}

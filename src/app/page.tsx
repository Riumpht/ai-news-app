import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import SignInGate from "@/components/SignInGate";

export default function Home() {
  return (
    <Suspense>
      <Gate />
    </Suspense>
  );
}

// 로그인했으면 대시보드로 보내고, 아니면 로그인 화면을 보여준다.
async function Gate() {
  const { userId } = await auth();
  if (userId) redirect("/dashboard");
  return <SignInGate />;
}

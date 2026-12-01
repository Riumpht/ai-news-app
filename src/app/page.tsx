import { Show } from "@clerk/nextjs";
import SignInGate from "@/components/SignInGate";

export default function Home() {
  return (
    <>
      <Show when="signed-out">
        <SignInGate />
      </Show>
      <Show when="signed-in">
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-zinc-600">로그인되었습니다. 뉴스 화면은 다음 단계에서 만듭니다.</p>
        </main>
      </Show>
    </>
  );
}

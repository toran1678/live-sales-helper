import Link from "next/link";

import { AppShell } from "@/components/AppShell";

export default function NotFound() {
  return (
    <AppShell title="페이지를 찾을 수 없습니다">
      <div className="flex flex-col items-start gap-3 p-6">
        <p className="text-sm text-ink-secondary">
          요청한 화면은 아직 구현되지 않았거나 주소가 잘못되었습니다.
        </p>
        <Link href="/" className="ts-button-secondary">
          대시보드로 돌아가기
        </Link>
      </div>
    </AppShell>
  );
}


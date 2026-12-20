import Link from "next/link";
import { ArrowRight, FileText, Radio, Settings, Truck } from "lucide-react";

import { AppShell } from "@/components/AppShell";

const QUICK_ROUTES = [
  {
    href: "/broadcasts",
    title: "방송 프로젝트 목록",
    description: "날짜·시간순 방송 생성, 유튜브 URL 연결 및 채팅 리더 모드 설정",
    icon: Radio,
    stage: "1단계",
  },
  {
    href: "/delivery",
    title: "직배 목록",
    description: "직배 요청 항목 자동 집계 및 구매자별 그룹 확인",
    icon: Truck,
    stage: "1단계",
  },
  {
    href: "/invoices",
    title: "구매자별 거래 명세서",
    description: "방송별 구매 내역 집계, 인쇄 및 PDF/PNG 저장",
    icon: FileText,
    stage: "2단계",
  },
  {
    href: "/settings",
    title: "운영 설정",
    description: "멘트 버튼, 명세서 기본 정보, 품종 사전, 라벨, BYOK API 키",
    icon: Settings,
    stage: "1~4단계",
  },
] as const;

export default function HomePage() {
  return (
    <AppShell
      title="라이브 판매 운영 대시보드"
      scope={<span className="num-tabular">초기 스캐폴딩 완료 · 1.1 단계</span>}
      tools={
        <>
          <Link href="/broadcasts" className="ts-button">
            방송 목록 열기
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Link>
          <Link href="/login" className="ts-button-secondary">
            Google 로그인 화면
          </Link>
        </>
      }
    >
      <div className="divide-y divide-border">
        <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="p-5">
            <p className="text-sm text-ink-secondary">운영 모드</p>
            <p className="mt-1 text-lg font-medium text-ink">
              부분 수동 / 완전 자동 선택 지원
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              승인된 사용자(`APPROVED`)만 API 및 WebSocket에 접근할 수 있습니다.
            </p>
          </div>
          <div className="p-5">
            <p className="text-sm text-ink-secondary">채팅 리더 · 오디오 소스</p>
            <p className="mt-1 text-lg font-medium text-ink">
              공식 API / pytchat · 마이크 / 스트림 이중화
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              3시간 이상 장시간 방송 시 할당량 계산 도움말을 제공합니다.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-muted text-ink-secondary">
                <th className="px-5 py-2.5 font-medium">메뉴</th>
                <th className="px-5 py-2.5 font-medium">역할</th>
                <th className="px-5 py-2.5 font-medium">구현 단계</th>
                <th className="px-5 py-2.5 text-right font-medium">이동</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {QUICK_ROUTES.map((route) => {
                const Icon = route.icon;
                return (
                  <tr key={route.href} className="hover:bg-canvas/70">
                    <td className="px-5 py-3 font-medium text-ink">
                      <span className="inline-flex items-center gap-2">
                        <Icon
                          className="h-4 w-4 text-ink-secondary"
                          strokeWidth={1.85}
                        />
                        {route.title}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-ink-secondary">
                      {route.description}
                    </td>
                    <td className="num-tabular px-5 py-3 text-ink-muted">
                      {route.stage}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={route.href}
                        className="font-medium text-accent hover:text-accent-hover hover:underline"
                      >
                        열기
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}


import { CoreStage, TicketStatus } from '../types';

export function formatWon(amount: number): string {
  return `₩${Math.round(amount).toLocaleString('ko-KR')}`;
}

export function formatKm(km: number): string {
  return `${Math.round(km).toLocaleString('ko-KR')} km`;
}

export function getStatusStyle(status: TicketStatus): { glyph: string; textClass: string } {
  switch (status) {
    case '접수 대기':
      return { glyph: '○', textClass: 'text-slate-600' };
    case '정밀 진단 중':
      return { glyph: '▲', textClass: 'text-[#B45309]' };
    case '부품 수급 중':
      return { glyph: '◆', textClass: 'text-[#B45309]' };
    case '정비 중':
      return { glyph: '●', textClass: 'text-[#0F766E]' };
    case '출고 완료':
      return { glyph: '●', textClass: 'text-[#15803D]' };
  }
}

export function getNextTicketStatus(status: TicketStatus): TicketStatus | null {
  const order: TicketStatus[] = ['접수 대기', '정밀 진단 중', '부품 수급 중', '정비 중', '출고 완료'];
  const idx = order.indexOf(status);
  return idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;
}

export function getNextCoreStage(stage: CoreStage): CoreStage | null {
  const order: CoreStage[] = ['수거 접수', '성능 등급 판정', '재제조 편입', 'ESS 전환·원료 회수'];
  const idx = order.indexOf(stage);
  return idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nowStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

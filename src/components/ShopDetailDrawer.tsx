import { Calendar, MapPin, Phone, ShieldCheck, X } from 'lucide-react';
import { RepairShop } from '../types';
import { formatWon } from '../utils/format';

interface ShopDetailDrawerProps {
  shop: RepairShop | null;
  onClose: () => void;
  onBookShop: (shop: RepairShop) => void;
}

export function ShopDetailDrawer({ shop, onClose, onBookShop }: ShopDetailDrawerProps) {
  if (!shop) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-drawer-title"
    >
      <div
        className="w-full max-w-[520px] bg-white h-full overflow-y-auto border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <span className="text-[#0F766E] font-medium">{shop.certLevel}</span>
              <span aria-hidden="true">·</span>
              <span>
                {shop.city} {shop.district}
              </span>
            </div>
            <h2 id="shop-drawer-title" className="text-xl font-semibold text-slate-900 tracking-tight truncate">
              {shop.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors shrink-0"
            aria-label="상세 창 닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 px-6 py-6 space-y-7">
          {shop.image && (
            <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
              <img
                src={shop.image}
                alt={`${shop.name} 작업 공간`}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          )}

          <p className="text-[15px] leading-relaxed text-slate-600">{shop.summary}</p>

          {/* Key operational facts — hairline grid, no nested cards */}
          <div className="grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-200 py-4">
            <div className="pr-4">
              <div className="text-xs text-slate-500">예약 가능 베이</div>
              <div className="mt-1 text-lg font-mono font-semibold text-slate-900 tabular-nums">
                {shop.baysAvailable} / {shop.baysTotal}
              </div>
            </div>
            <div className="px-4">
              <div className="text-xs text-slate-500">평균 평점</div>
              <div className="mt-1 text-lg font-mono font-semibold text-slate-900 tabular-nums">
                {shop.rating.toFixed(1)}{' '}
                <span className="text-xs font-sans font-normal text-slate-500">({shop.reviewCount})</span>
              </div>
            </div>
            <div className="pl-4">
              <div className="text-xs text-slate-500">진단 대기</div>
              <div className="mt-1 text-lg font-mono font-semibold text-[#0F766E] tabular-nums">
                {shop.leadDays === 0 ? '당일 가능' : `${shop.leadDays}일 후`}
              </div>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-2.5 text-slate-700">
              <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <span>{shop.address}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Phone className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="font-mono tabular-nums">{shop.phone}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{shop.hours}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
              <span>
                {shop.chiefTech} 외 인증 정비사 {shop.techCount}명 상주
              </span>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">대응 배터리 및 차종</h3>
            <div className="text-sm text-slate-600 leading-relaxed">
              <div>
                <span className="text-slate-500 mr-2">화학계</span>
                {shop.chemistries.join(' · ')}
              </div>
              <div className="mt-1">
                <span className="text-slate-500 mr-2">주요 브랜드</span>
                {shop.brands.join(' · ')}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200">
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">표준 정비 수가표</h3>
              <span className="text-xs text-slate-500">VAT 포함 기준</span>
            </div>
            <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
              {shop.priceGuide.map((item) => (
                <div key={item.name} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900">{item.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {item.duration} · {item.note}
                    </div>
                  </div>
                  <div className="text-sm font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap shrink-0">
                    {formatWon(item.price)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-white sticky bottom-0 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            닫기
          </button>
          <button
            type="button"
            onClick={() => onBookShop(shop)}
            className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap"
          >
            이 정비소 예약하기
          </button>
        </div>
      </div>
    </div>
  );
}

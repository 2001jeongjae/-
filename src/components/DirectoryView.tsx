import { useMemo, useState } from 'react';
import { ArrowRight, Plus, Search } from 'lucide-react';
import { HERO_WORKSHOP_IMAGE, REGION_LABELS } from '../data/seedData';
import { PowertrainType, RegionKey, RepairShop } from '../types';
import { KoreaNetworkMap } from './KoreaNetworkMap';

interface DirectoryViewProps {
  shops: RepairShop[];
  activeOrderCount: number;
  moduleStockTotal: number;
  remanufactureRate: number;
  onInspectShop: (shop: RepairShop) => void;
  onBookShop: (shop: RepairShop) => void;
  onOpenDiagnostics: () => void;
  onOpenPartnerSignup: () => void;
}

const POWERTRAIN_TABS: { id: PowertrainType | 'ALL'; label: string }[] = [
  { id: 'ALL', label: '전체' },
  { id: 'BEV', label: '전기차 (BEV)' },
  { id: 'HEV', label: '하이브리드 (HEV)' },
  { id: 'PACK', label: '고전압 팩 전문' },
];

export function DirectoryView({
  shops,
  activeOrderCount,
  moduleStockTotal,
  remanufactureRate,
  onInspectShop,
  onBookShop,
  onOpenDiagnostics,
  onOpenPartnerSignup,
}: DirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<RegionKey | 'all'>('all');
  const [specialty, setSpecialty] = useState<PowertrainType | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'bays' | 'rating' | 'lead'>('bays');
  const [selectedMapShopId, setSelectedMapShopId] = useState<string | null>(shops[0]?.id ?? null);

  const totalAvailableBays = useMemo(
    () => shops.reduce((acc, s) => acc + s.baysAvailable, 0),
    [shops],
  );

  const filteredShops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shops
      .filter((s) => {
        if (region !== 'all' && s.region !== region) return false;
        if (specialty !== 'ALL' && !s.specialties.includes(specialty)) return false;
        if (q) {
          const hay = `${s.name} ${s.city} ${s.district} ${s.brands.join(' ')} ${s.chemistries.join(' ')}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'bays') return b.baysAvailable - a.baysAvailable || b.rating - a.rating;
        if (sortBy === 'rating') return b.rating - a.rating;
        return a.leadDays - b.leadDays || b.baysAvailable - a.baysAvailable;
      });
  }, [shops, query, region, specialty, sortBy]);

  const handleSelectPin = (shopId: string) => {
    setSelectedMapShopId(shopId);
    const shop = shops.find((s) => s.id === shopId);
    if (shop) {
      onInspectShop(shop);
    }
  };

  return (
    <div className="space-y-10">
      {/* Split Hero — balanced height, single primary CTA */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between py-2">
          <div className="space-y-5">
            <p className="text-sm font-medium text-[#0F766E]">
              전기차·하이브리드 고전압 배터리 정비 네트워크
            </p>
            <h1 className="text-[clamp(2rem,3.4vw,2.75rem)] font-bold leading-[1.18] tracking-tight text-slate-900 text-balance">
              팩 통교체 대신, 필요한 모듈만 정확하게 정비합니다
            </h1>
            <p className="text-[15px] leading-relaxed text-slate-600 max-w-[46ch]">
              부족한 전기차·하이브리드 배터리 정비 인프라를 인증 정비소, 사전 정밀 진단, 재생 모듈 직송 물류로 연결해 수리 기간과 비용을 함께 줄입니다.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onOpenDiagnostics}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              배터리 상태 자가 진단
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenPartnerSignup}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              정비소 파트너 입점
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 relative rounded-lg overflow-hidden border border-slate-200 bg-slate-100 min-h-[280px] lg:min-h-[340px]">
          <img
            src={HERO_WORKSHOP_IMAGE}
            alt="볼트케어 인증 전기차 배터리 정비 베이 전경"
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-4 text-white">
            <div>
              <div className="text-xs text-white/80">전국 표준화 안전 절차 적용</div>
              <div className="text-base font-semibold mt-0.5">
                L1 하이브리드 진단 · L2 모듈 교체 · L3 고전압 팩 클린룸
              </div>
            </div>
            <div className="text-xs font-mono tabular-nums text-white/90">
              진행 중 정비 {activeOrderCount}건
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-column ecosystem KPI strip (hairline dividers, zero nested boxes) */}
      <section
        aria-label="생태계 핵심 지표"
        className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200"
      >
        <div className="px-6 py-5">
          <div className="text-xs text-slate-500">인증 배터리 정비소</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {shops.length}
            </span>
            <span className="text-xs text-slate-500">곳 · 전국 6개 권역</span>
          </div>
        </div>
        <div className="px-6 py-5">
          <div className="text-xs text-slate-500">당일 예약 가능 베이</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold text-[#0F766E] tabular-nums">
              {totalAvailableBays}
            </span>
            <span className="text-xs text-slate-500">기 가용</span>
          </div>
        </div>
        <div className="px-6 py-5">
          <div className="text-xs text-slate-500">순환 재생 모듈 재고</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {moduleStockTotal}
            </span>
            <span className="text-xs text-slate-500">개 직송 대기</span>
          </div>
        </div>
        <div className="px-6 py-5">
          <div className="text-xs text-slate-500">회수 코어 재제조율</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {remanufactureRate.toFixed(1)}%
            </span>
            <span className="text-xs text-slate-500">폐기 대비</span>
          </div>
        </div>
      </section>

      {/* Filter Toolbar */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg overflow-x-auto w-fit max-w-full">
            {POWERTRAIN_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSpecialty(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  specialty === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-[240px] sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="지역, 차종, 정비소 검색"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>

            <select
              aria-label="권역 필터"
              value={region}
              onChange={(e) => setRegion(e.target.value as RegionKey | 'all')}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
            >
              {Object.entries(REGION_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            <select
              aria-label="정렬 기준"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'bays' | 'rating' | 'lead')}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
            >
              <option value="bays">예약 가능 베이순</option>
              <option value="lead">빠른 진단순</option>
              <option value="rating">평점 높은순</option>
            </select>
          </div>
        </div>

        {/* Map + Certified Shop List Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <KoreaNetworkMap
              shops={filteredShops}
              selectedShopId={selectedMapShopId}
              onSelectShop={handleSelectPin}
            />
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-slate-900">
                검색 결과 <span className="font-mono text-slate-500 ml-1 tabular-nums">{filteredShops.length}곳</span>
              </h2>
              <span className="text-xs text-slate-500">정비소 선택 시 수가표와 인증 상세 표시</span>
            </div>

            {filteredShops.length === 0 ? (
              <div className="px-6 py-16 text-center space-y-3">
                <p className="text-sm font-medium text-slate-900">조건에 맞는 정비소가 없습니다.</p>
                <p className="text-xs text-slate-500">권역 또는 전문 분야 필터를 초기화해 주세요.</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setRegion('all');
                    setSpecialty('ALL');
                  }}
                  className="mt-2 px-4 py-2 text-xs font-medium text-[#0F766E] border border-[#0F766E]/30 rounded-md hover:bg-[#0F766E]/5 transition-colors"
                >
                  필터 초기화
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200">
                {filteredShops.map((shop) => {
                  const isHighlighted = shop.id === selectedMapShopId;
                  return (
                    <li
                      key={shop.id}
                      onMouseEnter={() => setSelectedMapShopId(shop.id)}
                      className={`px-5 py-5 transition-colors ${
                        isHighlighted ? 'bg-slate-50/90' : 'bg-white hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex items-start gap-4 min-w-0">
                          {shop.image && (
                            <div className="hidden sm:block w-24 h-[72px] rounded-md overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                              <img
                                src={shop.image}
                                alt={shop.name}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                              <span className="font-medium text-[#0F766E]">{shop.certLevel}</span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {shop.city} {shop.district}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums text-slate-700">
                                ★ {shop.rating.toFixed(1)} ({shop.reviewCount})
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => onInspectShop(shop)}
                              className="mt-1 text-left text-base font-semibold text-slate-900 hover:text-[#0F766E] transition-colors truncate block max-w-full"
                            >
                              {shop.name}
                            </button>

                            <p className="mt-1 text-xs text-slate-600 line-clamp-1">{shop.summary}</p>

                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                              <span>
                                대응 화학계: <span className="text-slate-700 font-medium">{shop.chemistries.join(', ')}</span>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums text-slate-700">
                                베이 {shop.baysAvailable}/{shop.baysTotal} 가용
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className={shop.leadDays === 0 ? 'text-[#15803D] font-medium' : 'text-[#B45309] font-medium'}>
                                {shop.leadDays === 0 ? '당일 진단 가능' : `${shop.leadDays}일 후 입고`}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onBookShop(shop)}
                            className="px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap shrink-0"
                          >
                            예약하기
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspectShop(shop)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                          >
                            수가표 보기
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

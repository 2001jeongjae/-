import { RepairShop } from '../types';

interface KoreaNetworkMapProps {
  shops: RepairShop[];
  selectedShopId: string | null;
  onSelectShop: (shopId: string) => void;
}

/**
 * Clean schematic regional map of South Korea displaying certified EV/Hybrid battery shops
 * and major inter-hub module logistics links.
 */
export function KoreaNetworkMap({ shops, selectedShopId, onSelectShop }: KoreaNetworkMapProps) {
  // Connect major supply hubs to illustrate the circular module logistics network
  const hubLinks: [string, string][] = [
    ['shop-incheon', 'shop-gangnam'],
    ['shop-gangnam', 'shop-pangyo'],
    ['shop-pangyo', 'shop-daejeon'],
    ['shop-daejeon', 'shop-gwangju'],
    ['shop-daejeon', 'shop-daegu'],
    ['shop-daegu', 'shop-busan'],
    ['shop-gwangju', 'shop-jeju'],
  ];

  const shopById = new Map(shops.map((s) => [s.id, s]));

  return (
    <div className="relative bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold text-slate-900 text-sm">전국 인증 정비망</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{shops.length}개 거점 표시</span>
        </div>
        <div className="flex items-center gap-4 text-[12px] text-slate-500">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-2 h-2 rounded-full bg-[#0F766E]" aria-hidden="true" />
            L3 팩 전문
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-2 h-2 rounded-full bg-slate-600" aria-hidden="true" />
            L1·L2 인증
          </span>
        </div>
      </div>

      <div className="relative flex-1 min-h-[420px] lg:min-h-[510px] bg-[#F4F7F8] flex items-center justify-center p-4">
        <svg
          viewBox="0 0 420 520"
          className="w-full h-full max-h-[500px] select-none"
          role="img"
          aria-label="전국 전기차·하이브리드 배터리 인증 정비소 네트워크 지도"
        >
          {/* Subtle coordinate grid */}
          <defs>
            <pattern id="map-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#E2E8F0" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="420" height="520" fill="url(#map-grid)" />

          {/* Simplified clean peninsula silhouette */}
          <path
            d="M128 70 L176 58 L224 64 L268 92 L292 146 L316 206 L326 274 L334 328 L314 374 L268 386 L220 398 L178 408 L138 394 L112 360 L108 308 L120 264 L106 218 L112 162 L98 122 L116 94 Z"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Jeju island */}
          <ellipse
            cx="132"
            cy="458"
            rx="38"
            ry="18"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />

          {/* Quiet geographic region labels */}
          <text x="155" y="92" fontSize="11" fill="#94A3B8" textAnchor="middle" fontWeight="500">
            수도권
          </text>
          <text x="242" y="176" fontSize="11" fill="#94A3B8" textAnchor="middle" fontWeight="500">
            강원
          </text>
          <text x="195" y="212" fontSize="11" fill="#94A3B8" textAnchor="middle" fontWeight="500">
            충청
          </text>
          <text x="268" y="262" fontSize="11" fill="#94A3B8" textAnchor="middle" fontWeight="500">
            영남
          </text>
          <text x="148" y="314" fontSize="11" fill="#94A3B8" textAnchor="middle" fontWeight="500">
            호남
          </text>

          {/* Module logistics corridor lines */}
          {hubLinks.map(([fromId, toId]) => {
            const a = shopById.get(fromId);
            const b = shopById.get(toId);
            if (!a || !b) return null;
            return (
              <line
                key={`${fromId}-${toId}`}
                x1={a.mapX}
                y1={a.mapY}
                x2={b.mapX}
                y2={b.mapY}
                stroke="#0F766E"
                strokeOpacity="0.28"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            );
          })}

          {/* Interactive shop pins */}
          {shops.map((shop) => {
            const isSelected = shop.id === selectedShopId;
            const isL3 = shop.certLevel.startsWith('L3');
            const labelOffsetX = shop.city === '인천' ? -14 : shop.city === '성남시 분당구' || shop.district.includes('분당') ? 16 : 14;
            const textAnchor = shop.city === '인천' ? 'end' : 'start';
            const labelY = shop.district === '성동구' ? shop.mapY - 12 : shop.district.includes('분당') ? shop.mapY + 14 : shop.mapY + 4;

            return (
              <g
                key={shop.id}
                onClick={() => onSelectShop(shop.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${shop.name} 선택`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectShop(shop.id);
                  }
                }}
              >
                {isSelected && (
                  <circle
                    cx={shop.mapX}
                    cy={shop.mapY}
                    r="16"
                    fill="#0F766E"
                    fillOpacity="0.14"
                    stroke="#0F766E"
                    strokeWidth="1.2"
                  />
                )}
                <circle
                  cx={shop.mapX}
                  cy={shop.mapY}
                  r={isSelected ? 8.5 : isL3 ? 7 : 6}
                  fill={isSelected ? '#0F766E' : isL3 ? '#0F766E' : '#475569'}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                <g pointerEvents="none">
                  <text
                    x={shop.mapX + labelOffsetX}
                    y={labelY}
                    textAnchor={textAnchor}
                    fontSize={isSelected ? '12' : '11'}
                    fontWeight={isSelected ? '700' : '600'}
                    fill={isSelected ? '#0F172A' : '#334155'}
                  >
                    {shop.city} {shop.district.split(' ')[0]}
                  </text>
                  <text
                    x={shop.mapX + labelOffsetX}
                    y={labelY + 13}
                    textAnchor={textAnchor}
                    fontSize="10"
                    fill="#64748B"
                    className="font-mono"
                  >
                    베이 {shop.baysAvailable}/{shop.baysTotal}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-[12px] text-slate-500 pointer-events-none">
          <span>점선: 재생 모듈 직송 물류망</span>
          <span>지점을 클릭해 상세 정보 확인</span>
        </div>
      </div>
    </div>
  );
}

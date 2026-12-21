import { FormEvent, useMemo, useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { BATTERY_MODULE_IMAGE } from '../data/seedData';
import {
  BatteryChemistry,
  BatteryModulePart,
  ModuleOrderRecord,
  RecycledCore,
  RepairShop,
} from '../types';
import { formatWon, getNextCoreStage, todayIso } from '../utils/format';

interface ModuleHubViewProps {
  shops: RepairShop[];
  modules: BatteryModulePart[];
  moduleOrders: ModuleOrderRecord[];
  cores: RecycledCore[];
  onOrderModule: (moduleId: string, shopId: string, quantity: number) => void;
  onAdvanceCoreStage: (coreId: string) => void;
  onAddCore: (core: RecycledCore) => void;
}

export function ModuleHubView({
  shops,
  modules,
  moduleOrders,
  cores,
  onOrderModule,
  onAdvanceCoreStage,
  onAddCore,
}: ModuleHubViewProps) {
  const [tab, setTab] = useState<'market' | 'recycle'>('market');
  const [chemistryFilter, setChemistryFilter] = useState<BatteryChemistry | 'ALL'>('ALL');
  const [targetShopId, setTargetShopId] = useState<string>(shops[0]?.id ?? '');
  const [showCoreForm, setShowCoreForm] = useState(false);

  // Core intake form state
  const [coreModel, setCoreModel] = useState('');
  const [coreChem, setCoreChem] = useState<BatteryChemistry>('NCM811');
  const [coreKwh, setCoreKwh] = useState('2.42');
  const [coreSoh, setCoreSoh] = useState('79.5');

  const filteredModules = useMemo(() => {
    return modules.filter((m) => chemistryFilter === 'ALL' || m.chemistry === chemistryFilter);
  }, [modules, chemistryFilter]);

  const totalStock = useMemo(() => modules.reduce((acc, m) => acc + m.stock, 0), [modules]);
  const totalCo2Saved = useMemo(() => cores.reduce((acc, c) => acc + c.co2SavedKg, 0), [cores]);

  const handleCoreSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!coreModel.trim()) return;
    const shop = shops.find((s) => s.id === targetShopId) ?? shops[0];
    const kwhNum = Math.max(0.2, Number(coreKwh) || 1.0);
    const sohNum = Math.max(30, Math.min(99, Number(coreSoh) || 75));
    const coreNum = Math.floor(315 + Math.random() * 600);

    onAddCore({
      id: `core-${Date.now()}`,
      coreCode: `CR-2612-${coreNum}`,
      sourceModel: coreModel.trim(),
      chemistry: coreChem,
      capacityKwh: kwhNum,
      measuredSoh: sohNum,
      originShopId: shop.id,
      originShopName: shop.name,
      stage: '수거 접수',
      co2SavedKg: Math.round(kwhNum * 58),
      updatedAt: todayIso(),
    });
    setCoreModel('');
    setShowCoreForm(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">부품 공급 및 순환 경제 허브</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            배터리 모듈 마켓 및 회수·재제조
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            인증된 재생 모듈을 정비소로 직송하고, 탈거된 모듈 코어의 등급 판정부터 재제조·ESS 전환까지 추적합니다.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setTab('market')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'market' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            재생 모듈 마켓
          </button>
          <button
            type="button"
            onClick={() => setTab('recycle')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'recycle' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            회수·재제조 추적
          </button>
        </div>
      </div>

      {/* Concise 3-metric Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="px-6 py-5">
          <div className="text-xs text-slate-500">즉시 출고 가능 모듈</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">{totalStock}</span>
            <span className="text-xs text-slate-500">개 ({modules.length}종)</span>
          </div>
        </div>
        <div className="px-6 py-5">
          <div className="text-xs text-slate-500">진행 중인 발주 건</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold text-[#0F766E] tabular-nums">{moduleOrders.length}</span>
            <span className="text-xs text-slate-500">건</span>
          </div>
        </div>
        <div className="px-6 py-5">
          <div className="text-xs text-slate-500">모듈 순환 CO₂ 절감 추정</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
              {totalCo2Saved.toLocaleString('ko-KR')}
            </span>
            <span className="text-xs text-slate-500">kg CO₂</span>
          </div>
        </div>
      </div>

      {tab === 'market' ? (
        <div className="space-y-6">
          {/* Featured visual strip + controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
              <div className="aspect-[16/9] w-full bg-slate-100 overflow-hidden">
                <img
                  src={BATTERY_MODULE_IMAGE}
                  alt="인증 재제조 리튬이온 배터리 모듈"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-medium text-[#0F766E]">품질 등급 기준</div>
                  <h2 className="mt-1 text-base font-semibold text-slate-900">
                    충·방전 사이클 및 절연 검증 통과품만 출고
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    A등급(SoH 90% 이상)은 24~36개월 보증, B등급(SoH 80~89%)은 실속형 차량 교체용으로 12개월 보증을 제공합니다.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-900">정비소 발주 조건 설정</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="hub-shop" className="block text-xs font-medium text-slate-700 mb-1.5">
                      입고 대상 정비소
                    </label>
                    <select
                      id="hub-shop"
                      value={targetShopId}
                      onChange={(e) => setTargetShopId(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
                    >
                      {shops.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.city})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="hub-chem" className="block text-xs font-medium text-slate-700 mb-1.5">
                      화학계 필터
                    </label>
                    <select
                      id="hub-chem"
                      value={chemistryFilter}
                      onChange={(e) => setChemistryFilter(e.target.value as BatteryChemistry | 'ALL')}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
                    >
                      <option value="ALL">전체 화학계</option>
                      <option value="NCM811">NCM811</option>
                      <option value="NCM622">NCM622</option>
                      <option value="LFP">LFP</option>
                      <option value="NiMH">NiMH</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <div className="text-xs font-semibold text-slate-700 mb-2">최근 발주 내역</div>
                <div className="divide-y divide-slate-100">
                  {moduleOrders.slice(0, 3).map((ord) => (
                    <div key={ord.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0 truncate">
                        <span className="font-mono text-slate-500 mr-2">{ord.orderCode}</span>
                        <span className="font-medium text-slate-900">{ord.shopName}</span>
                        <span className="text-slate-400 mx-1.5">·</span>
                        <span className="text-slate-600">{ord.sku}</span>
                      </div>
                      <span className="font-mono tabular-nums text-[#0F766E] whitespace-nowrap shrink-0">
                        {ord.quantity}개 · {ord.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Module Catalog Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/70">
                    <th className="py-3 px-5 whitespace-nowrap">모듈명 / SKU</th>
                    <th className="py-3 px-4 whitespace-nowrap">호환 차종</th>
                    <th className="py-3 px-4 whitespace-nowrap">등급 · 화학계</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">SoH</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">단가</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">재고</th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">작업</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredModules.map((mod) => (
                    <tr key={mod.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 min-w-[240px]">
                        <div className="font-medium text-slate-900">{mod.title}</div>
                        <div className="text-xs font-mono text-slate-500 mt-0.5">
                          {mod.sku} · {mod.hubLocation}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 min-w-[160px]">
                        {mod.compatibleModels.join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        <span className="font-medium text-slate-900">{mod.grade}</span>
                        <span className="text-slate-400 mx-1.5">·</span>
                        <span className="font-mono text-slate-600">{mod.chemistry}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-[#0F766E] font-semibold whitespace-nowrap">
                        {mod.sohPercent.toFixed(1)}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-900 whitespace-nowrap">
                        {formatWon(mod.unitPrice)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {mod.stock}개
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={mod.stock <= 0}
                          onClick={() => onOrderModule(mod.id, targetShopId, 1)}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap"
                        >
                          {mod.stock > 0 ? '정비소 발주' : '품절'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              단계: 수거 접수 → 성능 등급 판정 → 재제조 편입 → ESS 전환·원료 회수
            </p>
            <button
              type="button"
              onClick={() => setShowCoreForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              회수 코어 신규 등록
            </button>
          </div>

          {showCoreForm && (
            <form
              onSubmit={handleCoreSubmit}
              className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
            >
              <div className="lg:col-span-2">
                <label htmlFor="core-model" className="block text-xs font-medium text-slate-700 mb-1">
                  탈거 차량 / 모듈명
                </label>
                <input
                  id="core-model"
                  type="text"
                  required
                  value={coreModel}
                  onChange={(e) => setCoreModel(e.target.value)}
                  placeholder="예: EV6 77.4kWh (모듈 #09)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
                />
              </div>
              <div>
                <label htmlFor="core-chem" className="block text-xs font-medium text-slate-700 mb-1">
                  화학계
                </label>
                <select
                  id="core-chem"
                  value={coreChem}
                  onChange={(e) => setCoreChem(e.target.value as BatteryChemistry)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="NCM811">NCM811</option>
                  <option value="NCM622">NCM622</option>
                  <option value="LFP">LFP</option>
                  <option value="NiMH">NiMH</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="core-kwh" className="block text-xs font-medium text-slate-700 mb-1">
                    용량 (kWh)
                  </label>
                  <input
                    id="core-kwh"
                    type="number"
                    step="0.01"
                    value={coreKwh}
                    onChange={(e) => setCoreKwh(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="core-soh" className="block text-xs font-medium text-slate-700 mb-1">
                    SoH (%)
                  </label>
                  <input
                    id="core-soh"
                    type="number"
                    step="0.1"
                    value={coreSoh}
                    onChange={(e) => setCoreSoh(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
              >
                등록
              </button>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/70">
                    <th className="py-3 px-5 whitespace-nowrap">코어 코드</th>
                    <th className="py-3 px-4 whitespace-nowrap">출처 차량 / 모듈</th>
                    <th className="py-3 px-4 whitespace-nowrap">회수 정비소</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">실측 SoH</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">CO₂ 절감</th>
                    <th className="py-3 px-4 whitespace-nowrap">처리 단계</th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">진행</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {cores.map((core) => {
                    const nextStage = getNextCoreStage(core.stage);
                    return (
                      <tr key={core.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                          {core.coreCode}
                        </td>
                        <td className="py-3.5 px-4 min-w-[210px]">
                          <div className="font-medium text-slate-900">{core.sourceModel}</div>
                          <div className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                            {core.chemistry} · {core.capacityKwh.toFixed(2)} kWh
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {core.originShopName}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-900 whitespace-nowrap">
                          {core.measuredSoh.toFixed(1)}%
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-[#0F766E] whitespace-nowrap">
                          -{core.co2SavedKg} kg
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                          {core.stage}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {nextStage ? (
                            <button
                              type="button"
                              onClick={() => onAdvanceCoreStage(core.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#0F766E] border border-[#0F766E]/35 rounded-md hover:bg-[#0F766E]/6 transition-colors whitespace-nowrap"
                            >
                              {nextStage}
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ) : (
                            <span className="text-xs text-[#15803D] font-medium">● 순환 완료</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

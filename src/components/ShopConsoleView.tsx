import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Plus, ShieldCheck } from 'lucide-react';
import { BatteryModulePart, RepairShop, SafetyChecklist, TicketStatus, WorkOrder } from '../types';
import { formatKm, formatWon, getNextTicketStatus, getStatusStyle } from '../utils/format';

interface ShopConsoleViewProps {
  shops: RepairShop[];
  workOrders: WorkOrder[];
  modules: BatteryModulePart[];
  onUpdateOrder: (id: string, patch: Partial<WorkOrder>) => void;
  onRequestModule: (order: WorkOrder, modulePart: BatteryModulePart) => void;
  onRegisterCore: (order: WorkOrder) => void;
  onOpenPartnerSignup: () => void;
  onOpenNewBooking: (shopId?: string) => void;
}

const STATUS_FILTERS: (TicketStatus | '전체')[] = [
  '전체',
  '접수 대기',
  '정밀 진단 중',
  '부품 수급 중',
  '정비 중',
  '출고 완료',
];

const SAFETY_LABELS: { key: keyof SafetyChecklist; label: string }[] = [
  { key: 'insulatedGloves', label: '절연 장갑(1000V) 및 보안면 착용' },
  { key: 'servicePlugOff', label: '메인 서비스 플러그 분리 확인' },
  { key: 'zeroVoltageCheck', label: '커넥터 잔류 전압 0V 계측 완료' },
  { key: 'thermalMonitorOn', label: '열화상 감시 및 소화 장비 대기' },
];

export function ShopConsoleView({
  shops,
  workOrders,
  modules,
  onUpdateOrder,
  onRequestModule,
  onRegisterCore,
  onOpenPartnerSignup,
  onOpenNewBooking,
}: ShopConsoleViewProps) {
  const [selectedShopId, setSelectedShopId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | '전체'>('전체');
  const [activeOrderId, setActiveOrderId] = useState<string>(workOrders[0]?.id ?? '');
  const [noteDraft, setNoteDraft] = useState('');
  const [sohDraft, setSohDraft] = useState('');

  const filteredOrders = useMemo(() => {
    return workOrders.filter((wo) => {
      if (selectedShopId !== 'all' && wo.shopId !== selectedShopId) return false;
      if (statusFilter !== '전체' && wo.status !== statusFilter) return false;
      return true;
    });
  }, [workOrders, selectedShopId, statusFilter]);

  const activeOrder = useMemo(
    () => workOrders.find((wo) => wo.id === activeOrderId) ?? filteredOrders[0] ?? null,
    [workOrders, activeOrderId, filteredOrders],
  );

  useEffect(() => {
    if (!activeOrder) return;
    setNoteDraft(activeOrder.techNote);
    setSohDraft(activeOrder.measuredSoh != null ? String(activeOrder.measuredSoh) : '');
  }, [activeOrder?.id, activeOrder?.techNote, activeOrder?.measuredSoh]);

  const shopMap = useMemo(() => new Map(shops.map((s) => [s.id, s])), [shops]);

  const matchingModules = useMemo(() => {
    if (!activeOrder) return [];
    return modules.filter((m) => m.chemistry === activeOrder.chemistry && m.stock > 0);
  }, [activeOrder, modules]);

  const allSafetyChecked = activeOrder
    ? Object.values(activeOrder.safety).every(Boolean)
    : false;

  const nextStatus = activeOrder ? getNextTicketStatus(activeOrder.status) : null;
  const blockedBySafety = nextStatus === '정비 중' && !allSafetyChecked;

  const handleToggleSafety = (key: keyof SafetyChecklist) => {
    if (!activeOrder) return;
    onUpdateOrder(activeOrder.id, {
      safety: {
        ...activeOrder.safety,
        [key]: !activeOrder.safety[key],
      },
    });
  };

  const handleSaveDetails = () => {
    if (!activeOrder) return;
    const parsedSoh = sohDraft.trim() === '' ? null : Math.max(0, Math.min(100, Number(sohDraft)));
    onUpdateOrder(activeOrder.id, {
      techNote: noteDraft,
      measuredSoh: parsedSoh !== null && Number.isFinite(parsedSoh) ? parsedSoh : activeOrder.measuredSoh,
    });
  };

  const handleAdvanceStatus = () => {
    if (!activeOrder || !nextStatus || blockedBySafety) return;
    onUpdateOrder(activeOrder.id, { status: nextStatus });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">파트너 정비소 운영 워크벤치</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            작업 큐 및 고전압 안전 관리
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            고객 예약 건의 진단 수치 입력, 안전 점검 승인, 재생 모듈 발주 및 회수 코어 등록을 처리합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPartnerSignup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            신규 파트너 등록
          </button>
          <button
            type="button"
            onClick={() => onOpenNewBooking(selectedShopId === 'all' ? undefined : selectedShopId)}
            className="px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap"
          >
            작업 직접 접수
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg overflow-x-auto w-fit max-w-full">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === st ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          aria-label="정비소 필터"
          value={selectedShopId}
          onChange={(e) => setSelectedShopId(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 w-fit"
        >
          <option value="all">전체 인증 정비소 ({workOrders.length}건)</option>
          {shops.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({workOrders.filter((w) => w.shopId === s.id).length}건)
            </option>
          ))}
        </select>
      </div>

      {/* Table + Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-4 whitespace-nowrap">접수번호</th>
                  <th className="py-3 px-4 whitespace-nowrap">차량 · 고객</th>
                  <th className="py-3 px-4 whitespace-nowrap">상태</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">SoH</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">예상 금액</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 px-4 text-center text-sm text-slate-500">
                      해당 조건의 작업 접수 건이 없습니다.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((wo) => {
                    const isSelected = activeOrder?.id === wo.id;
                    const st = getStatusStyle(wo.status);
                    const shop = shopMap.get(wo.shopId);
                    return (
                      <tr
                        key={wo.id}
                        onClick={() => setActiveOrderId(wo.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#0F766E]/6' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                          {wo.code}
                        </td>
                        <td className="py-3 px-4 min-w-[180px]">
                          <div className="font-medium text-slate-900 truncate max-w-[230px]">
                            {wo.vehicleModel}
                          </div>
                          <div className="text-xs text-slate-500">
                            {wo.customerName} · {shop?.name ?? '미지정'}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`text-xs font-medium ${st.textClass}`}>
                            {st.glyph} {wo.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                          {wo.measuredSoh != null ? `${wo.measuredSoh.toFixed(1)}%` : '미측정'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-900 whitespace-nowrap">
                          {formatWon(wo.estimatedCost)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Ticket Inspector */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          {!activeOrder ? (
            <div className="py-12 text-center text-sm text-slate-500">
              목록에서 작업을 선택하면 상세 점검 화면이 열립니다.
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                    <span>{activeOrder.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeOrder.chemistry}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatKm(activeOrder.mileageKm)}</span>
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-slate-900">
                    {activeOrder.vehicleModel}
                  </h2>
                  <div className="mt-0.5 text-xs text-slate-600">
                    {activeOrder.customerName} ({activeOrder.phone}) · 희망일 {activeOrder.preferredDate}
                  </div>
                </div>
                <span className={`text-xs font-semibold whitespace-nowrap ${getStatusStyle(activeOrder.status).textClass}`}>
                  {getStatusStyle(activeOrder.status).glyph} {activeOrder.status}
                </span>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <div>
                  <span className="text-slate-400 mr-2">접수 증상</span>
                  <span className="font-medium text-slate-800">{activeOrder.symptom}</span>
                </div>
                <div>
                  <span className="text-slate-400 mr-2">요청 정비</span>
                  <span>{activeOrder.serviceRequested}</span>
                </div>
                {activeOrder.linkedModuleSku && (
                  <div>
                    <span className="text-slate-400 mr-2">배정 모듈</span>
                    <span className="font-mono text-[#0F766E] font-medium">{activeOrder.linkedModuleSku}</span>
                  </div>
                )}
              </div>

              {/* High-Voltage Safety Checklist */}
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#0F766E]" />
                    고전압 작업 전 안전 점검
                  </h3>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500">
                    {Object.values(activeOrder.safety).filter(Boolean).length} / 4 완료
                  </span>
                </div>
                <div className="space-y-1.5">
                  {SAFETY_LABELS.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2.5 text-xs text-slate-700 py-1 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={activeOrder.safety[item.key]}
                        onChange={() => handleToggleSafety(item.key)}
                        className="w-4 h-4 rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Technician Measurement & Notes */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="wo-soh" className="block text-xs font-medium text-slate-700 mb-1">
                      실측 SoH (%)
                    </label>
                    <input
                      id="wo-soh"
                      type="number"
                      step="0.1"
                      min={0}
                      max={100}
                      value={sohDraft}
                      onChange={(e) => setSohDraft(e.target.value)}
                      placeholder="예: 86.5"
                      className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={handleSaveDetails}
                      className="w-full px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                    >
                      소견·수치 저장
                    </button>
                  </div>
                </div>
                <div>
                  <label htmlFor="wo-note" className="block text-xs font-medium text-slate-700 mb-1">
                    정비사 진단 소견
                  </label>
                  <textarea
                    id="wo-note"
                    rows={2}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    className="w-full px-3 py-2 text-xs leading-relaxed border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
                  />
                </div>
              </div>

              {/* Module supply bridge */}
              {!activeOrder.linkedModuleSku && matchingModules.length > 0 && activeOrder.status !== '출고 완료' && (
                <div className="pt-4 border-t border-slate-200 space-y-2">
                  <div className="text-xs font-semibold text-slate-900">
                    호환 재생 모듈 빠른 요청 ({activeOrder.chemistry})
                  </div>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                    {matchingModules.slice(0, 2).map((mod) => (
                      <div key={mod.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-900 truncate">{mod.title}</div>
                          <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                            {mod.grade} · SoH {mod.sohPercent}% · 재고 {mod.stock}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRequestModule(activeOrder, mod)}
                          className="px-2.5 py-1.5 text-[11px] font-medium text-[#0F766E] border border-[#0F766E]/35 rounded hover:bg-[#0F766E]/8 transition-colors whitespace-nowrap shrink-0"
                        >
                          부품 요청
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Workflow Progression Controls */}
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                {blockedBySafety && (
                  <p className="text-xs text-[#B45309]">
                    정비 중으로 전환하려면 상단 고전압 안전 점검 4항목을 모두 체크하세요.
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {nextStatus ? (
                    <button
                      type="button"
                      disabled={blockedBySafety}
                      onClick={handleAdvanceStatus}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap"
                    >
                      {nextStatus} 단계로 이동
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRegisterCore(activeOrder)}
                      className="flex-1 px-4 py-2.5 text-sm font-medium text-[#0F766E] border border-[#0F766E]/40 hover:bg-[#0F766E]/5 rounded-md transition-colors whitespace-nowrap"
                    >
                      탈거 모듈 회수 코어 등록
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

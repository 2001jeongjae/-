import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { SYMPTOM_OPTIONS, VEHICLE_PRESETS } from '../data/seedData';
import { DiagnosticDraft, RepairShop, WorkOrder } from '../types';
import { formatWon, nowStamp, todayIso } from '../utils/format';

interface BookingModalProps {
  open: boolean;
  shops: RepairShop[];
  initialShopId?: string;
  draft?: DiagnosticDraft | null;
  onClose: () => void;
  onSubmit: (order: WorkOrder) => void;
}

export function BookingModal({ open, shops, initialShopId, draft, onClose, onSubmit }: BookingModalProps) {
  const defaultPreset = VEHICLE_PRESETS[0];
  const [shopId, setShopId] = useState(initialShopId ?? shops[0]?.id ?? '');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleModel, setVehicleModel] = useState(defaultPreset.label);
  const [year, setYear] = useState('2023');
  const [mileageKm, setMileageKm] = useState('68000');
  const [symptom, setSymptom] = useState<string>(SYMPTOM_OPTIONS[0]);
  const [preferredDate, setPreferredDate] = useState(todayIso());
  const [memo, setMemo] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (draft) {
      setShopId(draft.shopId ?? initialShopId ?? shops[0]?.id ?? '');
      setVehicleModel(draft.vehicleModel);
      setMileageKm(String(draft.mileageKm));
      setSymptom(draft.symptom);
      setMemo(`진단 추정 SoH ${draft.estimatedSoh.toFixed(1)}% · 권장 정비: ${draft.recommendedService}`);
    } else {
      setShopId(initialShopId ?? shops[0]?.id ?? '');
    }
  }, [open, initialShopId, draft, shops]);

  if (!open) return null;

  const selectedShop = shops.find((s) => s.id === shopId) ?? shops[0];
  const matchedPreset = VEHICLE_PRESETS.find((v) => v.label === vehicleModel) ?? defaultPreset;

  const estimatedCost =
    draft && draft.vehicleModel === vehicleModel
      ? draft.estimatedCost
      : symptom === '셀 전압 편차 경고' || symptom === '주행거리 급감'
        ? matchedPreset.typicalModuleRepairWon
        : symptom === '냉각수 누수 / 과열 경고'
          ? 280000
          : selectedShop?.priceGuide[0]?.price ?? 88000;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim() || !shopId) {
      setError('예약자 성함, 연락처, 정비소를 입력해 주세요.');
      return;
    }

    const codeNum = Math.floor(110 + Math.random() * 880);
    const order: WorkOrder = {
      id: `wo-${Date.now()}`,
      code: `VC-2612-${codeNum}`,
      shopId,
      customerName: customerName.trim(),
      phone: phone.trim(),
      vehicleModel,
      year: Number(year) || 2023,
      mileageKm: Math.max(0, Number(mileageKm) || 0),
      powertrain: draft?.powertrain ?? matchedPreset.powertrain,
      chemistry: draft?.chemistry ?? matchedPreset.chemistry,
      symptom,
      serviceRequested: draft?.recommendedService ?? (symptom === '정기 점검' ? '고전압 배터리 정밀 진단' : `${symptom} 점검 및 정비`),
      preferredDate,
      status: '접수 대기',
      measuredSoh: draft ? draft.estimatedSoh : null,
      estimatedCost,
      techNote: memo.trim() || '고객 온라인 예약 접수건. 입고 시 절연 저항 및 셀 편차 계측 예정.',
      safety: {
        insulatedGloves: false,
        servicePlugOff: false,
        zeroVoltageCheck: false,
        thermalMonitorOn: false,
      },
      createdAt: nowStamp(),
    };

    onSubmit(order);
    setCustomerName('');
    setPhone('');
    setMemo('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div
        className="w-full max-w-[600px] bg-white border border-slate-200 rounded-lg overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="booking-modal-title" className="text-lg font-semibold text-slate-900">
              배터리 정비 예약
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              예약 내역은 선택한 정비소의 작업 콘솔로 즉시 전달됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
            aria-label="예약 창 닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 text-sm text-[#B91C1C] bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="bk-shop" className="block text-xs font-medium text-slate-700 mb-1.5">
              정비소 선택
            </label>
            <select
              id="bk-shop"
              value={shopId}
              onChange={(e) => setShopId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
            >
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.city} {s.district} · {s.certLevel} · 베이 {s.baysAvailable}/{s.baysTotal})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bk-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                예약자 성함
              </label>
              <input
                id="bk-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="홍길동"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label htmlFor="bk-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                연락처
              </label>
              <input
                id="bk-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="010-1234-5678"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bk-vehicle" className="block text-xs font-medium text-slate-700 mb-1.5">
              차종 및 배터리 사양
            </label>
            <select
              id="bk-vehicle"
              value={vehicleModel}
              onChange={(e) => setVehicleModel(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
            >
              {VEHICLE_PRESETS.map((v) => (
                <option key={v.id} value={v.label}>
                  {v.label} · {v.chemistry}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="bk-year" className="block text-xs font-medium text-slate-700 mb-1.5">
                연식
              </label>
              <input
                id="bk-year"
                type="number"
                min={2012}
                max={2027}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label htmlFor="bk-km" className="block text-xs font-medium text-slate-700 mb-1.5">
                누적 주행거리 (km)
              </label>
              <input
                id="bk-km"
                type="number"
                min={0}
                step={1000}
                value={mileageKm}
                onChange={(e) => setMileageKm(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label htmlFor="bk-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                희망 방문일
              </label>
              <input
                id="bk-date"
                type="date"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bk-symptom" className="block text-xs font-medium text-slate-700 mb-1.5">
              주요 증상
            </label>
            <select
              id="bk-symptom"
              value={symptom}
              onChange={(e) => setSymptom(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
            >
              {SYMPTOM_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bk-memo" className="block text-xs font-medium text-slate-700 mb-1.5">
              참고 메모 (선택)
            </label>
            <textarea
              id="bk-memo"
              rows={2}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="경고등 코드, 발생 시점, 이전 정비 이력 등을 적어 주세요."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <div>
              <div className="text-xs text-slate-500">예상 기본 정비 비용</div>
              <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums">
                {formatWon(estimatedCost)}{' '}
                <span className="text-xs font-sans font-normal text-slate-500">(정밀 진단 후 확정)</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
              >
                취소
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap"
              >
                예약 접수
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { SYMPTOM_OPTIONS, VEHICLE_PRESETS } from '../data/seedData';
import { DiagnosticDraft, RepairShop } from '../types';
import { formatKm, formatWon } from '../utils/format';

interface DiagnosticsViewProps {
  shops: RepairShop[];
  onBookWithDiagnosis: (draft: DiagnosticDraft) => void;
}

interface ModuleReading {
  index: number;
  voltage: number;
  tempC: number;
  resistanceMohm: number;
  deltaMv: number;
  state: 'nominal' | 'watch' | 'alert';
}

export function DiagnosticsView({ shops, onBookWithDiagnosis }: DiagnosticsViewProps) {
  const [presetId, setPresetId] = useState(VEHICLE_PRESETS[0].id);
  const [mileageKm, setMileageKm] = useState(95000);
  const [fastChargeHabit, setFastChargeHabit] = useState<'low' | 'mix' | 'high'>('mix');
  const [symptom, setSymptom] = useState<string>('셀 전압 편차 경고');
  const [selectedModuleIdx, setSelectedModuleIdx] = useState<number>(6);

  const preset = useMemo(
    () => VEHICLE_PRESETS.find((v) => v.id === presetId) ?? VEHICLE_PRESETS[0],
    [presetId],
  );

  // Deterministic battery degradation & module heatmap simulation based on vehicle chemistry, mileage & symptom
  const analysis = useMemo(() => {
    const baseDecayPer100k =
      preset.chemistry === 'LFP' ? 5.2 : preset.chemistry === 'NCM811' ? 8.8 : preset.chemistry === 'NCM622' ? 9.4 : 11.2;
    const habitFactor = fastChargeHabit === 'low' ? 0.85 : fastChargeHabit === 'high' ? 1.28 : 1.0;
    const symptomPenalty =
      symptom === '주행거리 급감'
        ? 6.5
        : symptom === '셀 전압 편차 경고'
          ? 4.2
          : symptom === '냉각수 누수 / 과열 경고'
            ? 2.8
            : symptom === '급속 충전 속도 저하'
              ? 3.1
              : symptom === '하이브리드 연비 저하'
                ? 7.4
                : 0;

    const rawDecay = (mileageKm / 100000) * baseDecayPer100k * habitFactor + symptomPenalty;
    const estimatedSoh = Math.max(61.5, Math.min(99.2, 100 - rawDecay));

    const nominalModuleV = preset.nominalPackVoltage / 12;
    const modules: ModuleReading[] = Array.from({ length: 12 }, (_, i) => {
      const wave = Math.sin((i + 1) * 1.45 + preset.capacityKwh * 0.1) * 0.012;
      const isWeakHotspot =
        (symptom === '셀 전압 편차 경고' && (i === 6 || i === 7)) ||
        (symptom === '주행거리 급감' && (i === 3 || i === 6 || i === 8)) ||
        (symptom === '하이브리드 연비 저하' && (i === 4 || i === 5)) ||
        (symptom === '냉각수 누수 / 과열 경고' && (i === 9 || i === 10));

      const deltaV = isWeakHotspot ? -0.058 - (i % 2) * 0.016 : wave;
      const voltage = nominalModuleV * (1 + deltaV * 0.25);
      const deltaMv = Math.round(Math.abs(deltaV) * 1000);
      const tempC =
        27.4 +
        (fastChargeHabit === 'high' ? 4.2 : fastChargeHabit === 'mix' ? 1.8 : 0.4) +
        (symptom === '냉각수 누수 / 과열 경고' && (i === 9 || i === 10) ? 14.5 : (i % 3) * 0.9);
      const resistanceMohm = 1.42 + (100 - estimatedSoh) * 0.032 + (isWeakHotspot ? 0.68 : (i % 4) * 0.06);

      const state: 'nominal' | 'watch' | 'alert' =
        deltaMv >= 50 || tempC >= 38 ? 'alert' : deltaMv >= 24 || tempC >= 33 ? 'watch' : 'nominal';

      return {
        index: i + 1,
        voltage,
        tempC,
        resistanceMohm,
        deltaMv,
        state,
      };
    });

    const maxDeltaMv = Math.max(...modules.map((m) => m.deltaMv));
    const alertCount = modules.filter((m) => m.state === 'alert').length;

    let recommendedService = '정기 SoH 정밀 진단 및 BMS 로그 분석';
    let estimatedCost = 88000;
    let urgency: '정상' | '점검 권장' | '교체 필요' = '정상';

    if (symptom === '냉각수 누수 / 과열 경고') {
      recommendedService = '냉각계 누수 탐지 및 칠러 씰 교환';
      estimatedCost = 280000;
      urgency = '교체 필요';
    } else if (alertCount >= 2 || estimatedSoh < 78) {
      recommendedService = '불량 모듈 단위 교체 (재생 A등급)';
      estimatedCost = preset.typicalModuleRepairWon;
      urgency = '교체 필요';
    } else if (maxDeltaMv >= 30 || symptom === '급속 충전 속도 저하') {
      recommendedService = '셀 밸런싱 및 열관리 캘리브레이션';
      estimatedCost = 240000;
      urgency = '점검 권장';
    }

    const savingsWon = Math.max(0, preset.typicalReplacementWon - estimatedCost);

    // Build expected manufacturer vs. current curve points (0..200k km)
    const curvePoints = [0, 40000, 80000, 120000, 160000, 200000].map((km) => {
      const expected = Math.max(70, 100 - (km / 100000) * (baseDecayPer100k * 0.78));
      const actual = Math.max(58, 100 - (km / 100000) * baseDecayPer100k * habitFactor - (km >= mileageKm * 0.4 ? symptomPenalty * 0.7 : 0));
      return { km, expected, actual };
    });

    return {
      estimatedSoh,
      modules,
      maxDeltaMv,
      alertCount,
      recommendedService,
      estimatedCost,
      savingsWon,
      urgency,
      curvePoints,
    };
  }, [preset, mileageKm, fastChargeHabit, symptom]);

  const activeModule = analysis.modules[selectedModuleIdx] ?? analysis.modules[0];

  const matchedShops = useMemo(() => {
    return [...shops]
      .filter((s) => s.chemistries.includes(preset.chemistry) && s.specialties.includes(preset.powertrain))
      .sort((a, b) => {
        const aL3 = a.certLevel.startsWith('L3') ? 1 : 0;
        const bL3 = b.certLevel.startsWith('L3') ? 1 : 0;
        if (analysis.urgency === '교체 필요' && aL3 !== bL3) return bL3 - aL3;
        return b.baysAvailable - a.baysAvailable || b.rating - a.rating;
      })
      .slice(0, 3);
  }, [shops, preset, analysis.urgency]);

  // SVG chart helper dimensions
  const chartW = 520;
  const chartH = 190;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const xForKm = (km: number) => padL + (km / 200000) * (chartW - padL - padR);
  const yForSoh = (soh: number) => padT + ((100 - soh) / 40) * (chartH - padT - padB);

  const expectedPath = analysis.curvePoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xForKm(p.km).toFixed(1)} ${yForSoh(p.expected).toFixed(1)}`)
    .join(' ');
  const actualPath = analysis.curvePoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xForKm(p.km).toFixed(1)} ${yForSoh(p.actual).toFixed(1)}`)
    .join(' ');

  const currentMarkerX = xForKm(Math.min(200000, mileageKm));
  const currentMarkerY = yForSoh(Math.max(60, Math.min(100, analysis.estimatedSoh)));

  const handleBookMatch = (shop: RepairShop) => {
    onBookWithDiagnosis({
      vehicleModel: preset.label,
      powertrain: preset.powertrain,
      chemistry: preset.chemistry,
      mileageKm,
      symptom,
      recommendedService: analysis.recommendedService,
      estimatedSoh: analysis.estimatedSoh,
      estimatedCost: analysis.estimatedCost,
      shopId: shop.id,
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-[#0F766E]">사전 진단 및 정비소 매칭</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            배터리 건강도(SoH) 간이 진단
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            차종, 주행거리, 증상을 입력하면 예상 셀 편차와 권장 수리 범위, 대응 가능한 인증 정비소를 안내합니다.
          </p>
        </div>
        <div className="text-xs text-slate-500">
          실제 수리 여부는 정비소 입고 후 절연 저항·부하 방전 테스트로 확정됩니다.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Panel */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div>
            <label htmlFor="diag-preset" className="block text-xs font-medium text-slate-700 mb-1.5">
              차량 및 배터리 팩
            </label>
            <select
              id="diag-preset"
              value={presetId}
              onChange={(e) => setPresetId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
            >
              {VEHICLE_PRESETS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
              <span>{preset.powertrain}</span>
              <span aria-hidden="true">·</span>
              <span>{preset.chemistry}</span>
              <span aria-hidden="true">·</span>
              <span>{preset.nominalPackVoltage}V</span>
              <span aria-hidden="true">·</span>
              <span>{preset.moduleCount}모듈</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="diag-km" className="text-xs font-medium text-slate-700">
                누적 주행거리
              </label>
              <span className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                {formatKm(mileageKm)}
              </span>
            </div>
            <input
              id="diag-km"
              type="range"
              min={5000}
              max={200000}
              step={5000}
              value={mileageKm}
              onChange={(e) => setMileageKm(Number(e.target.value))}
              className="w-full accent-[#0F766E]"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1 tabular-nums">
              <span>5,000</span>
              <span>100,000</span>
              <span>200,000 km</span>
            </div>
          </div>

          <div>
            <div className="block text-xs font-medium text-slate-700 mb-1.5">주요 충전 패턴</div>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md">
              {[
                { id: 'low', label: '완속 위주' },
                { id: 'mix', label: '혼합 사용' },
                { id: 'high', label: '급속 위주' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFastChargeHabit(opt.id as 'low' | 'mix' | 'high')}
                  className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    fastChargeHabit === opt.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="diag-symptom" className="block text-xs font-medium text-slate-700 mb-1.5">
              체감 증상 / 경고
            </label>
            <select
              id="diag-symptom"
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

          {/* Actionable Cost Comparison */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">판정 등급</span>
              <span
                className={`font-semibold ${
                  analysis.urgency === '교체 필요'
                    ? 'text-[#B91C1C]'
                    : analysis.urgency === '점검 권장'
                      ? 'text-[#B45309]'
                      : 'text-[#15803D]'
                }`}
              >
                {analysis.urgency === '교체 필요' ? '■ ' : analysis.urgency === '점검 권장' ? '▲ ' : '● '}
                {analysis.urgency}
              </span>
            </div>
            <div className="text-sm font-semibold text-slate-900">{analysis.recommendedService}</div>
            <div className="pt-2 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">팩 전체 신품 교체 시</span>
                <span className="font-mono tabular-nums text-slate-500 line-through">
                  {formatWon(preset.typicalReplacementWon)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-700 font-medium">권장 부분 정비 예상</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatWon(analysis.estimatedCost)}
                </span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-slate-100">
                <span className="text-[#0F766E] font-medium">예상 절감 금액</span>
                <span className="font-mono tabular-nums font-semibold text-[#0F766E]">
                  {formatWon(analysis.savingsWon)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Right Telemetry Stage */}
        <section className="lg:col-span-8 space-y-6">
          {/* Top Summary Strip */}
          <div className="bg-white border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="px-6 py-5">
              <div className="text-xs text-slate-500">추정 잔존 수명 (SoH)</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-3xl font-mono font-semibold text-slate-900 tabular-nums">
                  {analysis.estimatedSoh.toFixed(1)}
                </span>
                <span className="text-xs font-mono text-slate-500">%</span>
              </div>
            </div>
            <div className="px-6 py-5">
              <div className="text-xs text-slate-500">최대 모듈 전압 편차 (ΔV)</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span
                  className={`text-3xl font-mono font-semibold tabular-nums ${
                    analysis.maxDeltaMv >= 50
                      ? 'text-[#B91C1C]'
                      : analysis.maxDeltaMv >= 24
                        ? 'text-[#B45309]'
                        : 'text-slate-900'
                  }`}
                >
                  {analysis.maxDeltaMv}
                </span>
                <span className="text-xs font-mono text-slate-500">mV</span>
              </div>
            </div>
            <div className="px-6 py-5">
              <div className="text-xs text-slate-500">이상 의심 구간</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-3xl font-mono font-semibold text-slate-900 tabular-nums">
                  {analysis.alertCount}
                </span>
                <span className="text-xs font-mono text-slate-500">/ 12 구간</span>
              </div>
            </div>
          </div>

          {/* 12-Zone Module Heatmap Matrix */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">모듈 구간별 시뮬레이션 열화도</h2>
                <p className="text-xs text-slate-500 mt-0.5">각 구간을 클릭해 전압·온도·내부저항 상세 값을 확인하세요.</p>
              </div>
              <div className="flex items-center gap-4 text-[12px] text-slate-600">
                <span>
                  <span className="inline-block w-2.5 h-2.5 rounded-xs bg-emerald-100 border border-emerald-400 mr-1.5 align-middle" />
                  정상
                </span>
                <span>
                  <span className="inline-block w-2.5 h-2.5 rounded-xs bg-amber-100 border border-amber-400 mr-1.5 align-middle" />
                  주의
                </span>
                <span>
                  <span className="inline-block w-2.5 h-2.5 rounded-xs bg-red-100 border border-red-400 mr-1.5 align-middle" />
                  교체 검토
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {analysis.modules.map((m, idx) => {
                const isSelected = idx === selectedModuleIdx;
                const cellTone =
                  m.state === 'alert'
                    ? 'bg-red-50 border-red-300 text-[#991B1B]'
                    : m.state === 'watch'
                      ? 'bg-amber-50 border-amber-300 text-[#92400E]'
                      : 'bg-emerald-50/70 border-emerald-200 text-[#166534]';

                return (
                  <button
                    key={m.index}
                    type="button"
                    onClick={() => setSelectedModuleIdx(idx)}
                    className={`p-3 rounded-md border text-left transition-all ${cellTone} ${
                      isSelected ? 'ring-2 ring-[#0F766E] ring-offset-1' : 'hover:opacity-90'
                    }`}
                  >
                    <div className="text-[11px] font-mono opacity-80">M{String(m.index).padStart(2, '0')}</div>
                    <div className="mt-1 text-sm font-mono font-semibold tabular-nums">
                      {m.voltage.toFixed(1)}V
                    </div>
                    <div className="text-[11px] font-mono tabular-nums opacity-85">
                      {m.tempC.toFixed(1)}°C
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="font-medium text-slate-900">
                선택 구간: <span className="font-mono">M{String(activeModule.index).padStart(2, '0')}</span>
                <span className="mx-2 text-slate-300">|</span>
                <span className="font-mono tabular-nums">전압 {activeModule.voltage.toFixed(2)} V</span>
                <span className="mx-2 text-slate-300">·</span>
                <span className="font-mono tabular-nums">편차 Δ{activeModule.deltaMv} mV</span>
                <span className="mx-2 text-slate-300">·</span>
                <span className="font-mono tabular-nums">온도 {activeModule.tempC.toFixed(1)} °C</span>
                <span className="mx-2 text-slate-300">·</span>
                <span className="font-mono tabular-nums">내부저항 {activeModule.resistanceMohm.toFixed(2)} mΩ</span>
              </div>
              <div className="text-slate-500">
                {activeModule.state === 'alert'
                  ? '모듈 교체 또는 정밀 부하 테스트 권장'
                  : activeModule.state === 'watch'
                    ? '셀 밸런싱 보정 권장'
                    : '허용 범위 내 안정 상태'}
              </div>
            </div>
          </div>

          {/* SoH Degradation Curve SVG */}
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <h2 className="text-sm font-semibold text-slate-900">주행거리 대비 SoH 감쇠 곡선</h2>
              <div className="flex items-center gap-4 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-4 h-0.5 bg-slate-400 border-b border-dashed border-slate-400" />
                  표준 열화 기준
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-4 h-0.5 bg-[#0F766E]" />
                  현재 추정 추이
                </span>
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto min-w-[360px]" role="img" aria-label="주행거리 대비 배터리 잔존 수명 곡선">
                {[100, 90, 80, 70, 60].map((v) => (
                  <g key={v}>
                    <line
                      x1={padL}
                      y1={yForSoh(v)}
                      x2={chartW - padR}
                      y2={yForSoh(v)}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={yForSoh(v) + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#64748B"
                      className="font-mono"
                    >
                      {v}%
                    </text>
                  </g>
                ))}
                {[0, 50000, 100000, 150000, 200000].map((km) => (
                  <text
                    key={km}
                    x={xForKm(km)}
                    y={chartH - 8}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748B"
                    className="font-mono"
                  >
                    {km === 0 ? '0' : `${km / 10000}만`}
                  </text>
                ))}

                {/* Replacement threshold line at 70% */}
                <line
                  x1={padL}
                  y1={yForSoh(70)}
                  x2={chartW - padR}
                  y2={yForSoh(70)}
                  stroke="#B91C1C"
                  strokeOpacity="0.45"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />

                <path d={expectedPath} fill="none" stroke="#94A3B8" strokeWidth="1.75" strokeDasharray="5 4" />
                <path d={actualPath} fill="none" stroke="#0F766E" strokeWidth="2.25" />

                <circle
                  cx={currentMarkerX}
                  cy={currentMarkerY}
                  r="5.5"
                  fill="#0F766E"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={Math.min(chartW - 56, Math.max(padL + 10, currentMarkerX))}
                  y={Math.max(padT + 12, currentMarkerY - 11)}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#0F172A"
                  className="font-mono"
                >
                  {analysis.estimatedSoh.toFixed(1)}%
                </text>
              </svg>
            </div>
          </div>

          {/* Matched Certified Shops */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {preset.chemistry} 대응 추천 정비소
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  인증 등급, 가용 베이, 화학계 호환성 기준으로 자동 매칭했습니다.
                </p>
              </div>
            </div>
            <ul className="divide-y divide-slate-200">
              {matchedShops.map((shop) => (
                <li key={shop.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-[#0F766E]">{shop.certLevel}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {shop.city} {shop.district}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        베이 {shop.baysAvailable}/{shop.baysTotal}
                      </span>
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-900">{shop.name}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBookMatch(shop)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    진단 결과로 예약
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}

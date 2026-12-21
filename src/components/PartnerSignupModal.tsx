import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { REGION_LABELS } from '../data/seedData';
import { BatteryChemistry, PowertrainType, RegionKey, RepairShop } from '../types';

interface PartnerSignupModalProps {
  open: boolean;
  onClose: () => void;
  onAddShop: (shop: RepairShop) => void;
}

const REGION_COORDS: Record<RegionKey, { x: number; y: number; city: string }> = {
  seoul: { x: 158, y: 124, city: '서울' },
  gyeonggi: { x: 176, y: 158, city: '경기' },
  chungcheong: { x: 214, y: 220, city: '충남' },
  gyeongsang: { x: 288, y: 318, city: '경남' },
  jeolla: { x: 154, y: 366, city: '전남' },
  jeju: { x: 146, y: 454, city: '제주' },
};

export function PartnerSignupModal({ open, onClose, onAddShop }: PartnerSignupModalProps) {
  const [name, setName] = useState('');
  const [region, setRegion] = useState<RegionKey>('gyeonggi');
  const [district, setDistrict] = useState('');
  const [phone, setPhone] = useState('');
  const [certLevel, setCertLevel] = useState<RepairShop['certLevel']>('L2 모듈 교체 인증');
  const [baysTotal, setBaysTotal] = useState('3');
  const [chiefTech, setChiefTech] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !district.trim() || !phone.trim()) {
      setError('정비소명, 지역구, 대표 연락처를 입력해 주세요.');
      return;
    }

    const base = REGION_COORDS[region];
    const jitterX = Math.floor(Math.random() * 18) - 9;
    const jitterY = Math.floor(Math.random() * 14) - 7;
    const total = Math.max(1, Number(baysTotal) || 3);

    const specialties: PowertrainType[] =
      certLevel === 'L3 고전압 팩 전문'
        ? ['BEV', 'HEV', 'PACK']
        : certLevel === 'L2 모듈 교체 인증'
          ? ['BEV', 'HEV']
          : ['HEV', 'BEV'];

    const chemistries: BatteryChemistry[] =
      certLevel === 'L3 고전압 팩 전문'
        ? ['NCM811', 'NCM622', 'LFP', 'NiMH']
        : ['NCM622', 'LFP', 'NiMH'];

    const newShop: RepairShop = {
      id: `shop-${Date.now()}`,
      name: name.trim(),
      region,
      city: base.city,
      district: district.trim(),
      address: `${base.city} ${district.trim()}`,
      phone: phone.trim(),
      certLevel,
      specialties,
      chemistries,
      brands: ['현대', '기아', '테슬라'],
      baysTotal: total,
      baysAvailable: Math.max(1, total - 1),
      leadDays: 0,
      rating: 4.8,
      reviewCount: 1,
      chiefTech: chiefTech.trim() || '담당 수석정비사',
      techCount: Math.max(2, total),
      hours: '평일 09:00–18:30',
      mapX: base.x + jitterX,
      mapY: base.y + jitterY,
      summary: '볼트케어 파트너 네트워크에 신규 입점한 전기차·하이브리드 배터리 인증 정비소입니다.',
      priceGuide: [
        { name: '고전압 배터리 정밀 진단', price: 77000, duration: '40분', note: '표준 진단 리포트 포함' },
        { name: '셀 밸런싱 및 열관리 점검', price: 220000, duration: '3시간', note: '편차 보정 포함' },
        { name: '재생 모듈 교체 작업', price: 1380000, duration: '1일', note: '보증 24개월 기준' },
      ],
    };

    onAddShop(newShop);
    setName('');
    setDistrict('');
    setPhone('');
    setChiefTech('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="partner-modal-title"
    >
      <div
        className="w-full max-w-[520px] bg-white border border-slate-200 rounded-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="partner-modal-title" className="text-lg font-semibold text-slate-900">
              정비소 파트너 입점 등록
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              등록 즉시 전국 정비망 지도와 예약 목록에 반영됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
            aria-label="창 닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 text-sm text-[#B91C1C] bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="pt-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              정비소명
            </label>
            <input
              id="pt-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 수원 광교 볼트 서비스"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="pt-region" className="block text-xs font-medium text-slate-700 mb-1.5">
                권역
              </label>
              <select
                id="pt-region"
                value={region}
                onChange={(e) => setRegion(e.target.value as RegionKey)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              >
                {Object.entries(REGION_LABELS)
                  .filter(([k]) => k !== 'all')
                  .map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label htmlFor="pt-dist" className="block text-xs font-medium text-slate-700 mb-1.5">
                시·군·구
              </label>
              <input
                id="pt-dist"
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="예: 수원시 영통구"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="pt-cert" className="block text-xs font-medium text-slate-700 mb-1.5">
                인증 등급
              </label>
              <select
                id="pt-cert"
                value={certLevel}
                onChange={(e) => setCertLevel(e.target.value as RepairShop['certLevel'])}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              >
                <option value="L1 진단·하이브리드">L1 진단·하이브리드</option>
                <option value="L2 모듈 교체 인증">L2 모듈 교체 인증</option>
                <option value="L3 고전압 팩 전문">L3 고전압 팩 전문</option>
              </select>
            </div>
            <div>
              <label htmlFor="pt-bays" className="block text-xs font-medium text-slate-700 mb-1.5">
                고전압 정비 베이 수
              </label>
              <input
                id="pt-bays"
                type="number"
                min={1}
                max={12}
                value={baysTotal}
                onChange={(e) => setBaysTotal(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="pt-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                대표 연락처
              </label>
              <input
                id="pt-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="031-000-0000"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label htmlFor="pt-tech" className="block text-xs font-medium text-slate-700 mb-1.5">
                책임 정비사
              </label>
              <input
                id="pt-tech"
                type="text"
                value={chiefTech}
                onChange={(e) => setChiefTech(e.target.value)}
                placeholder="예: 이정민 수석"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors"
            >
              파트너 등록 완료
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

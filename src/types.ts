export type PowertrainType = 'BEV' | 'HEV' | 'PACK';

export type BatteryChemistry = 'NCM811' | 'NCM622' | 'LFP' | 'NiMH';

export type RegionKey = 'seoul' | 'gyeonggi' | 'chungcheong' | 'gyeongsang' | 'jeolla' | 'jeju';

export type NavView = 'directory' | 'diagnostics' | 'console' | 'modules';

export interface ServicePriceItem {
  name: string;
  price: number;
  duration: string;
  note: string;
}

export interface RepairShop {
  id: string;
  name: string;
  region: RegionKey;
  city: string;
  district: string;
  address: string;
  phone: string;
  certLevel: 'L3 고전압 팩 전문' | 'L2 모듈 교체 인증' | 'L1 진단·하이브리드';
  specialties: PowertrainType[];
  chemistries: BatteryChemistry[];
  brands: string[];
  baysTotal: number;
  baysAvailable: number;
  leadDays: number;
  rating: number;
  reviewCount: number;
  chiefTech: string;
  techCount: number;
  hours: string;
  image?: string;
  mapX: number; // Relative X coordinate on Korea schematic SVG (0..420)
  mapY: number; // Relative Y coordinate on Korea schematic SVG (0..520)
  summary: string;
  priceGuide: ServicePriceItem[];
}

export type TicketStatus = '접수 대기' | '정밀 진단 중' | '부품 수급 중' | '정비 중' | '출고 완료';

export interface SafetyChecklist {
  insulatedGloves: boolean;
  servicePlugOff: boolean;
  zeroVoltageCheck: boolean;
  thermalMonitorOn: boolean;
}

export interface WorkOrder {
  id: string;
  code: string;
  shopId: string;
  customerName: string;
  phone: string;
  vehicleModel: string;
  year: number;
  mileageKm: number;
  powertrain: 'BEV' | 'HEV';
  chemistry: BatteryChemistry;
  symptom: string;
  serviceRequested: string;
  preferredDate: string;
  status: TicketStatus;
  measuredSoh: number | null;
  estimatedCost: number;
  techNote: string;
  safety: SafetyChecklist;
  linkedModuleSku?: string;
  createdAt: string;
}

export interface BatteryModulePart {
  id: string;
  sku: string;
  title: string;
  chemistry: BatteryChemistry;
  compatibleModels: string[];
  capacityKwh: number;
  voltageNominal: number;
  sohPercent: number;
  remainingCycles: number;
  grade: 'A등급' | 'B등급';
  warrantyMonths: number;
  unitPrice: number;
  stock: number;
  hubLocation: string;
  image?: string;
}

export interface ModuleOrderRecord {
  id: string;
  orderCode: string;
  moduleId: string;
  sku: string;
  title: string;
  shopId: string;
  shopName: string;
  quantity: number;
  totalPrice: number;
  orderedAt: string;
  status: '배차 준비' | '운송 중' | '입고 완료';
}

export type CoreStage = '수거 접수' | '성능 등급 판정' | '재제조 편입' | 'ESS 전환·원료 회수';

export interface RecycledCore {
  id: string;
  coreCode: string;
  sourceModel: string;
  chemistry: BatteryChemistry;
  capacityKwh: number;
  measuredSoh: number;
  originShopId: string;
  originShopName: string;
  stage: CoreStage;
  co2SavedKg: number;
  updatedAt: string;
}

export interface VehiclePreset {
  id: string;
  label: string;
  brand: string;
  powertrain: 'BEV' | 'HEV';
  chemistry: BatteryChemistry;
  capacityKwh: number;
  nominalPackVoltage: number;
  moduleCount: number;
  typicalReplacementWon: number;
  typicalModuleRepairWon: number;
}

export interface DiagnosticDraft {
  vehicleModel: string;
  powertrain: 'BEV' | 'HEV';
  chemistry: BatteryChemistry;
  mileageKm: number;
  symptom: string;
  recommendedService: string;
  estimatedSoh: number;
  estimatedCost: number;
  shopId?: string;
}

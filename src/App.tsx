import { useEffect, useMemo, useState } from 'react';
import { BookingModal } from './components/BookingModal';
import { DiagnosticsView } from './components/DiagnosticsView';
import { DirectoryView } from './components/DirectoryView';
import { ModuleHubView } from './components/ModuleHubView';
import { PartnerSignupModal } from './components/PartnerSignupModal';
import { ShopConsoleView } from './components/ShopConsoleView';
import { ShopDetailDrawer } from './components/ShopDetailDrawer';
import {
  INITIAL_MODULES,
  INITIAL_MODULE_ORDERS,
  INITIAL_RECYCLED_CORES,
  INITIAL_SHOPS,
  INITIAL_WORK_ORDERS,
} from './data/seedData';
import {
  BatteryModulePart,
  DiagnosticDraft,
  ModuleOrderRecord,
  NavView,
  RecycledCore,
  RepairShop,
  WorkOrder,
} from './types';
import { getNextCoreStage, nowStamp, todayIso } from './utils/format';

const STORAGE_KEY = 'voltcare_ecosystem_v1';

interface PersistedState {
  shops: RepairShop[];
  workOrders: WorkOrder[];
  modules: BatteryModulePart[];
  moduleOrders: ModuleOrderRecord[];
  cores: RecycledCore[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.shops) &&
        parsed.shops.length > 0 &&
        Array.isArray(parsed.workOrders) &&
        Array.isArray(parsed.modules) &&
        Array.isArray(parsed.moduleOrders) &&
        Array.isArray(parsed.cores)
      ) {
        return parsed as PersistedState;
      }
    }
  } catch {
    // Fallback to clean seed data if localStorage is unavailable or corrupt
  }
  return {
    shops: INITIAL_SHOPS,
    workOrders: INITIAL_WORK_ORDERS,
    modules: INITIAL_MODULES,
    moduleOrders: INITIAL_MODULE_ORDERS,
    cores: INITIAL_RECYCLED_CORES,
  };
}

const NAV_ITEMS: { id: NavView; label: string }[] = [
  { id: 'directory', label: '정비소 찾기' },
  { id: 'diagnostics', label: '배터리 진단' },
  { id: 'console', label: '정비소 콘솔' },
  { id: 'modules', label: '모듈 순환' },
];

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [view, setView] = useState<NavView>('directory');
  const [shops, setShops] = useState<RepairShop[]>(initial.shops);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(initial.workOrders);
  const [modules, setModules] = useState<BatteryModulePart[]>(initial.modules);
  const [moduleOrders, setModuleOrders] = useState<ModuleOrderRecord[]>(initial.moduleOrders);
  const [cores, setCores] = useState<RecycledCore[]>(initial.cores);

  const [inspectedShop, setInspectedShop] = useState<RepairShop | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingShopId, setBookingShopId] = useState<string | undefined>(undefined);
  const [diagnosticDraft, setDiagnosticDraft] = useState<DiagnosticDraft | null>(null);
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = { shops, workOrders, modules, moduleOrders, cores };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [shops, workOrders, modules, moduleOrders, cores]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string) => setToast(message);

  const activeOrderCount = useMemo(
    () => workOrders.filter((w) => w.status !== '출고 완료').length,
    [workOrders],
  );
  const moduleStockTotal = useMemo(() => modules.reduce((acc, m) => acc + m.stock, 0), [modules]);
  const remanufactureRate = useMemo(() => {
    if (cores.length === 0) return 0;
    const processed = cores.filter((c) => c.stage !== '수거 접수').length;
    return (processed / cores.length) * 100;
  }, [cores]);

  const handleOpenBooking = (shopId?: string, draft?: DiagnosticDraft | null) => {
    setInspectedShop(null);
    setBookingShopId(shopId);
    setDiagnosticDraft(draft ?? null);
    setBookingOpen(true);
  };

  const handleSubmitBooking = (order: WorkOrder) => {
    setWorkOrders((prev) => [order, ...prev]);
    setShops((prev) =>
      prev.map((s) =>
        s.id === order.shopId && s.baysAvailable > 0 ? { ...s, baysAvailable: s.baysAvailable - 1 } : s,
      ),
    );
    showToast(`예약(${order.code})이 접수되어 정비소 콘솔에 등록되었습니다.`);
  };

  const handleUpdateOrder = (id: string, patch: Partial<WorkOrder>) => {
    setWorkOrders((prev) => prev.map((wo) => (wo.id === id ? { ...wo, ...patch } : wo)));
    if (patch.status) {
      showToast(`작업 상태가 '${patch.status}'(으)로 변경되었습니다.`);
    } else {
      showToast('진단 소견과 실측 정보가 저장되었습니다.');
    }
  };

  const handleOrderModule = (moduleId: string, shopId: string, quantity: number) => {
    const mod = modules.find((m) => m.id === moduleId);
    const shop = shops.find((s) => s.id === shopId) ?? shops[0];
    if (!mod || !shop || mod.stock < quantity) return;

    const codeNum = Math.floor(50 + Math.random() * 900);
    const newOrder: ModuleOrderRecord = {
      id: `mord-${Date.now()}`,
      orderCode: `MO-2612-${codeNum}`,
      moduleId: mod.id,
      sku: mod.sku,
      title: mod.title,
      shopId: shop.id,
      shopName: shop.name,
      quantity,
      totalPrice: mod.unitPrice * quantity,
      orderedAt: nowStamp(),
      status: '배차 준비',
    };

    setModules((prev) => prev.map((m) => (m.id === moduleId ? { ...m, stock: m.stock - quantity } : m)));
    setModuleOrders((prev) => [newOrder, ...prev]);
    showToast(`${shop.name}으로 ${mod.sku} 모듈 발주가 접수되었습니다.`);
  };

  const handleRequestModuleFromConsole = (order: WorkOrder, mod: BatteryModulePart) => {
    handleOrderModule(mod.id, order.shopId, 1);
    setWorkOrders((prev) =>
      prev.map((wo) =>
        wo.id === order.id
          ? {
              ...wo,
              linkedModuleSku: mod.sku,
              status: wo.status === '출고 완료' ? wo.status : '부품 수급 중',
            }
          : wo,
      ),
    );
  };

  const handleRegisterCoreFromOrder = (order: WorkOrder) => {
    const shop = shops.find((s) => s.id === order.shopId) ?? shops[0];
    const coreNum = Math.floor(320 + Math.random() * 600);
    const newCore: RecycledCore = {
      id: `core-${Date.now()}`,
      coreCode: `CR-2612-${coreNum}`,
      sourceModel: `${order.vehicleModel} (${order.code})`,
      chemistry: order.chemistry,
      capacityKwh: order.powertrain === 'HEV' ? 0.45 : 2.4,
      measuredSoh: order.measuredSoh ?? 76.0,
      originShopId: shop.id,
      originShopName: shop.name,
      stage: '수거 접수',
      co2SavedKg: order.powertrain === 'HEV' ? 32 : 148,
      updatedAt: todayIso(),
    };
    setCores((prev) => [newCore, ...prev]);
    showToast(`회수 코어(${newCore.coreCode})가 모듈 순환 허브에 등록되었습니다.`);
  };

  const handleAdvanceCoreStage = (coreId: string) => {
    setCores((prev) =>
      prev.map((c) => {
        if (c.id !== coreId) return c;
        const next = getNextCoreStage(c.stage);
        return next ? { ...c, stage: next, updatedAt: todayIso() } : c;
      }),
    );
    showToast('회수 코어 처리 단계가 업데이트되었습니다.');
  };

  const handleAddCore = (core: RecycledCore) => {
    setCores((prev) => [core, ...prev]);
    showToast(`신규 회수 코어(${core.coreCode})가 등록되었습니다.`);
  };

  const handleAddShop = (shop: RepairShop) => {
    setShops((prev) => [shop, ...prev]);
    showToast(`${shop.name}이(가) 전국 인증 정비망에 등록되었습니다.`);
    setView('directory');
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setShops(INITIAL_SHOPS);
    setWorkOrders(INITIAL_WORK_ORDERS);
    setModules(INITIAL_MODULES);
    setModuleOrders(INITIAL_MODULE_ORDERS);
    setCores(INITIAL_RECYCLED_CORES);
    showToast('생태계 초기 데이터로 복원되었습니다.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F9] text-[#0F172A]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setView('directory')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            볼트케어
          </button>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="주요 메뉴">
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-slate-900 border-[#0F766E]'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => handleOpenBooking(undefined, null)}
            className="px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            정비 예약
          </button>
        </div>

        {/* Compact mobile navigation row */}
        <nav
          className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto"
          aria-label="모바일 메뉴"
        >
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`text-xs font-medium py-1 whitespace-nowrap shrink-0 border-b-2 ${
                  active ? 'text-[#0F766E] border-[#0F766E]' : 'text-slate-600 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
        {view === 'directory' && (
          <DirectoryView
            shops={shops}
            activeOrderCount={activeOrderCount}
            moduleStockTotal={moduleStockTotal}
            remanufactureRate={remanufactureRate}
            onInspectShop={setInspectedShop}
            onBookShop={(shop) => handleOpenBooking(shop.id, null)}
            onOpenDiagnostics={() => setView('diagnostics')}
            onOpenPartnerSignup={() => setPartnerModalOpen(true)}
          />
        )}

        {view === 'diagnostics' && (
          <DiagnosticsView
            shops={shops}
            onBookWithDiagnosis={(draft) => handleOpenBooking(draft.shopId, draft)}
          />
        )}

        {view === 'console' && (
          <ShopConsoleView
            shops={shops}
            workOrders={workOrders}
            modules={modules}
            onUpdateOrder={handleUpdateOrder}
            onRequestModule={handleRequestModuleFromConsole}
            onRegisterCore={handleRegisterCoreFromOrder}
            onOpenPartnerSignup={() => setPartnerModalOpen(true)}
            onOpenNewBooking={(shopId) => handleOpenBooking(shopId, null)}
          />
        )}

        {view === 'modules' && (
          <ModuleHubView
            shops={shops}
            modules={modules}
            moduleOrders={moduleOrders}
            cores={cores}
            onOrderModule={handleOrderModule}
            onAdvanceCoreStage={handleAdvanceCoreStage}
            onAddCore={handleAddCore}
          />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>볼트케어 · 전기차·하이브리드 배터리 정비 생태계 프로토타입</div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setPartnerModalOpen(true)}
              className="hover:text-slate-900 transition-colors"
            >
              파트너 입점
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="hover:text-slate-900 transition-colors"
            >
              초기 데이터 복원
            </button>
          </div>
        </div>
      </footer>

      {/* Drawers & Modals */}
      <ShopDetailDrawer
        shop={inspectedShop}
        onClose={() => setInspectedShop(null)}
        onBookShop={(shop) => handleOpenBooking(shop.id, null)}
      />

      <BookingModal
        open={bookingOpen}
        shops={shops}
        initialShopId={bookingShopId}
        draft={diagnosticDraft}
        onClose={() => {
          setBookingOpen(false);
          setDiagnosticDraft(null);
        }}
        onSubmit={handleSubmitBooking}
      />

      <PartnerSignupModal
        open={partnerModalOpen}
        onClose={() => setPartnerModalOpen(false)}
        onAddShop={handleAddShop}
      />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 px-4 py-3 text-sm font-medium text-white bg-slate-900 rounded-md shadow-md border border-slate-800"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

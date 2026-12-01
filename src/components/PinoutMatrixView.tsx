import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import {
  BoardComponent,
  BoardDefinition,
  BoardId,
  BoardPin,
  BUS_META,
  PeripheralBus,
} from '../data/boardTypes';

interface PinoutMatrixViewProps {
  board: BoardDefinition;
  boards: BoardDefinition[];
  onSelectBoard: (id: BoardId) => void;
  activeBus: PeripheralBus | null;
  onChangeBus: (bus: PeripheralBus | null) => void;
  onInspectPin: (pin: BoardPin) => void;
  onInspectComponent: (component: BoardComponent) => void;
  subView?: 'pins' | 'components';
  onChangeSubView?: (view: 'pins' | 'components') => void;
  lang: 'id' | 'en';
}

const ALL_BUS_FILTERS: PeripheralBus[] = [
  'POWER',
  'SPI',
  'I2C',
  'UART',
  'ADC',
  'TIMER',
  'CAN',
  'ETH',
  'USB',
  'DEBUG',
];

export const PinoutMatrixView: React.FC<PinoutMatrixViewProps> = ({
  board,
  boards,
  onSelectBoard,
  activeBus,
  onChangeBus,
  onInspectPin,
  onInspectComponent,
  subView: controlledSubView,
  onChangeSubView,
  lang,
}) => {
  const [internalSubView, setInternalSubView] = useState<'pins' | 'components'>('pins');
  const subView = controlledSubView ?? internalSubView;
  const setSubView = (next: 'pins' | 'components') => {
    setInternalSubView(next);
    onChangeSubView?.(next);
  };
  const [connectorFilter, setConnectorFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setConnectorFilter('ALL');
    setQuery('');
  }, [board.id]);

  const connectorOptions = useMemo(() => ['ALL', ...board.connectors], [board.connectors]);

  const busFilters = useMemo(
    () => ALL_BUS_FILTERS.filter((bus) => board.pins.some((p) => p.buses.includes(bus))),
    [board.pins]
  );

  const filteredPins = useMemo(() => {
    const q = query.trim().toLowerCase();
    return board.pins.filter((pin) => {
      if (connectorFilter !== 'ALL' && pin.connector !== connectorFilter) return false;
      if (activeBus && !pin.buses.includes(activeBus)) return false;
      if (!q) return true;
      return (
        pin.id.toLowerCase().includes(q) ||
        pin.stm32Pin.toLowerCase().includes(q) ||
        pin.primarySignal.toLowerCase().includes(q) ||
        (pin.arduinoLabel?.toLowerCase().includes(q) ?? false) ||
        pin.alternateFunctions.some((af) => af.toLowerCase().includes(q))
      );
    });
  }, [board.pins, connectorFilter, activeBus, query]);

  const filteredComponents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return board.components.filter((comp) => {
      if (!q) return true;
      return (
        comp.designator.toLowerCase().includes(q) ||
        comp.name.toLowerCase().includes(q) ||
        comp.summaryId.toLowerCase().includes(q) ||
        comp.relatedPins.some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [board.components, query]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Board Switcher Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EDF1FA] border border-[#DCE3F1] rounded-xl">
          {boards.map((b) => {
            const active = b.id === board.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBoard(b.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#2F4AB8] font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {b.name}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-mono text-slate-500">
          {board.widthMm} × {board.lengthMm} mm · {board.pins.length} Pin · {board.components.length} Komponen
        </span>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E3E8F2] pb-6">
        <div>
          <p className="text-xs font-mono text-[#4361D8]">
            {board.boardRef} · {board.mcuName} ({board.packageInfo})
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            {lang === 'id'
              ? `Matriks Pinout & Bagian Papan ${board.name}`
              : `${board.name} Pinout & Hardware Matrix`}
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            {lang === 'id'
              ? `Telusuri pemetaan lengkap pin header (${board.connectors.join(', ')}), fungsi alternatif, toleransi IO, serta koordinat fisik PCB dalam milimeter.`
              : `Browse pin headers (${board.connectors.join(', ')}), alternate functions, IO tolerance, and physical PCB coordinates in millimeters.`}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EDF1FA] border border-[#DCE3F1] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setSubView('pins')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subView === 'pins'
                ? 'bg-white text-[#2F4AB8] font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {lang === 'id' ? `Daftar Pin (${board.pins.length})` : `Pinout (${board.pins.length})`}
          </button>
          <button
            type="button"
            onClick={() => setSubView('components')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subView === 'components'
                ? 'bg-white text-[#2F4AB8] font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {lang === 'id'
              ? `Bagian Papan (${board.components.length})`
              : `Board Parts (${board.components.length})`}
          </button>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                subView === 'pins'
                  ? `Cari pin ${board.shortName} (mis. SPI, I2C, UART, ADC, PWM)...`
                  : `Cari komponen ${board.shortName} (mis. MCU, USB, Reset, Regulator)...`
              }
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#DCE3F1] rounded-lg text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#6380F2] shadow-xs"
            />
          </div>

          {subView === 'pins' && (
            <div className="flex items-center gap-1 p-1 bg-[#EDF1FA] border border-[#DCE3F1] rounded-lg overflow-x-auto">
              {connectorOptions.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setConnectorFilter(c)}
                  className={`px-3 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap ${
                    connectorFilter === c
                      ? 'bg-white text-[#2F4AB8] font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {c === 'ALL' ? 'Semua' : c}
                </button>
              ))}
            </div>
          )}
        </div>

        {subView === 'pins' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => onChangeBus(null)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                activeBus === null
                  ? 'bg-[#4F6FE8] text-white border-[#4F6FE8] shadow-xs'
                  : 'bg-white border-[#DCE3F1] text-slate-600 hover:text-slate-900 hover:bg-[#F3F6FC]'
              }`}
            >
              Semua Bus
            </button>
            {busFilters.map((bus) => {
              const meta = BUS_META[bus];
              const isActive = activeBus === bus;
              return (
                <button
                  key={bus}
                  type="button"
                  onClick={() => onChangeBus(isActive ? null : bus)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[#EAEFFE] border-[#99AFF6] text-[#2B46AC] font-semibold'
                      : 'bg-white border-[#DCE3F1] text-slate-600 hover:text-slate-900 hover:bg-[#F3F6FC]'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-xs shrink-0"
                    style={{ backgroundColor: meta.colorHex }}
                  />
                  {meta.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Table / Grid */}
      {subView === 'pins' ? (
        <div className="border border-[#E2E8F3] rounded-xl bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F3] text-xs font-medium text-slate-500 bg-[#F3F6FC]">
                  <th className="py-3 px-4 whitespace-nowrap">Konektor</th>
                  <th className="py-3 px-4 whitespace-nowrap">Label Header</th>
                  <th className="py-3 px-4 whitespace-nowrap">Port MCU</th>
                  <th className="py-3 px-4 whitespace-nowrap">Sinyal Utama</th>
                  <th className="py-3 px-4 whitespace-nowrap">Toleransi</th>
                  <th className="py-3 px-4 whitespace-nowrap">Koordinat PCB (mm)</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1F8] text-sm">
                {filteredPins.map((pin) => (
                  <tr key={pin.id} className="hover:bg-[#F7F9FE] transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {pin.id}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {pin.arduinoLabel ?? '—'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-[#3B59CE] whitespace-nowrap">
                      {pin.stm32Pin}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 font-medium text-xs sm:text-sm">
                        {pin.primarySignal}
                      </div>
                      <div className="text-xs font-mono text-slate-500 mt-0.5 truncate max-w-xs">
                        {pin.alternateFunctions.join(' · ')}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                      <span
                        className={
                          pin.tolerance.includes('3.3V')
                            ? 'text-amber-700 font-medium'
                            : 'text-teal-700 font-medium'
                        }
                      >
                        {pin.tolerance}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {pin.xMm.toFixed(1)}, {pin.zMm.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectPin(pin)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#3B59CE] hover:text-[#2943AD] transition-colors"
                      >
                        <span>Lihat 3D/AR</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredPins.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                      Tidak ada pin yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredComponents.map((comp) => (
            <div
              key={comp.id}
              className="bg-white border border-[#E2E8F3] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#C7D3EC] shadow-xs transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                  <span className="text-teal-700 font-semibold">{comp.designator}</span>
                  <span className="tabular-nums">
                    {comp.xMm.toFixed(1)}, {comp.zMm.toFixed(1)} mm
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 mt-1.5">{comp.name}</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  {lang === 'id' ? comp.summaryId : comp.summaryEn}
                </p>

                <div className="mt-4 pt-3 border-t border-[#EDF1F8] space-y-1.5 text-xs">
                  {comp.specs.map((s) => (
                    <div key={s.label} className="flex justify-between gap-2">
                      <span className="text-slate-500">{s.label}</span>
                      <span className="font-mono text-slate-700 text-right">{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onInspectComponent(comp)}
                className="w-full py-2 px-3 rounded-lg bg-[#EEF3FF] border border-[#CBD8FB] text-xs font-semibold text-[#3350C0] hover:bg-[#E2EAFF] transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <span>Sorot di 3D / AR</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

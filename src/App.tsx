import { useCallback, useState } from 'react';
import { Nucleo3DViewport, SelectionItem } from './components/Nucleo3DViewport';
import { PinoutMatrixView } from './components/PinoutMatrixView';
import { DEFAULT_BOARD_ID, DEVELOPMENT_BOARDS, getBoardById } from './data/boardsRegistry';
import { BoardComponent, BoardId, BoardPin, PeripheralBus } from './data/boardTypes';

type ActiveTab = 'ar' | 'matrix' | 'components';

export default function App() {
  const [selectedBoardId, setSelectedBoardId] = useState<BoardId>(DEFAULT_BOARD_ID);
  const [activeTab, setActiveTab] = useState<ActiveTab>('ar');
  const [activeBus, setActiveBus] = useState<PeripheralBus | null>(null);
  const [selection, setSelection] = useState<SelectionItem>(null);
  const [cameraToggleSignal, setCameraToggleSignal] = useState(0);
  const [cameraArActive, setCameraArActive] = useState(false);
  const lang: 'id' | 'en' = 'id';

  const activeBoard = getBoardById(selectedBoardId);

  const handleSelectBoard = useCallback((id: BoardId) => {
    setSelectedBoardId(id);
    setSelection(null);
    setActiveBus(null);
  }, []);

  const handleInspectPin = (pin: BoardPin) => {
    setSelection({ kind: 'pin', data: pin });
    setActiveTab('ar');
  };

  const handleInspectComponent = (component: BoardComponent) => {
    setSelection({ kind: 'component', data: component });
    setActiveTab('ar');
  };

  const handlePrimaryCameraAction = () => {
    if (activeTab !== 'ar') {
      setActiveTab('ar');
      if (!cameraArActive) {
        setCameraToggleSignal((n) => n + 1);
      }
      return;
    }
    setCameraToggleSignal((n) => n + 1);
  };

  return (
    <div className="min-h-screen bg-[#F6F7FB] text-slate-800 flex flex-col">
      {/* Strict 3-Zone Single-Row Top Bar Contract */}
      <header className="h-16 border-b border-[#E3E8F2] bg-white/95 px-4 sm:px-6 flex items-center justify-between gap-8 shrink-0 z-30">
        {/* Zone 1: Brand Wordmark (single text element) */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('ar');
          }}
          className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          EmbeddedAR
        </a>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('ar')}
            className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
              activeTab === 'ar'
                ? 'text-[#3955C4] border-[#6380F2]'
                : 'text-slate-500 border-transparent hover:text-slate-900'
            }`}
          >
            Inspector 3D &amp; AR
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('matrix')}
            className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
              activeTab === 'matrix'
                ? 'text-[#3955C4] border-[#6380F2]'
                : 'text-slate-500 border-transparent hover:text-slate-900'
            }`}
          >
            Matriks Pinout
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('components')}
            className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
              activeTab === 'components'
                ? 'text-[#3955C4] border-[#6380F2]'
                : 'text-slate-500 border-transparent hover:text-slate-900'
            }`}
          >
            Bagian Papan
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handlePrimaryCameraAction}
            className={`px-4 py-2 text-xs font-semibold rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'ar' && cameraArActive
                ? 'bg-[#FCE9EE] text-rose-700 border border-[#F3BDCC] hover:bg-[#F9DCE4]'
                : 'text-white bg-[#4F6FE8] hover:bg-[#4160D8]'
            }`}
          >
            {activeTab === 'ar' && cameraArActive ? 'Matikan Kamera' : 'Kamera AR Live'}
          </button>
        </div>
      </header>

      {/* Mobile Tab Strip (shown only below md) */}
      <div className="md:hidden flex items-center gap-1 px-3 py-2 border-b border-[#E3E8F2] bg-[#F1F4FA] overflow-x-auto">
        {(
          [
            ['ar', '3D & AR'],
            ['matrix', 'Matriks Pinout'],
            ['components', 'Bagian Papan'],
          ] as [ActiveTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
              activeTab === id
                ? 'bg-[#4F6FE8] text-white font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'ar' && (
          <Nucleo3DViewport
            board={activeBoard}
            boards={DEVELOPMENT_BOARDS}
            onSelectBoard={handleSelectBoard}
            activeBus={activeBus}
            onChangeBus={setActiveBus}
            selection={selection}
            onSelect={setSelection}
            cameraToggleSignal={cameraToggleSignal}
            onCameraArChange={setCameraArActive}
            lang={lang}
          />
        )}
        {(activeTab === 'matrix' || activeTab === 'components') && (
          <PinoutMatrixView
            board={activeBoard}
            boards={DEVELOPMENT_BOARDS}
            onSelectBoard={handleSelectBoard}
            activeBus={activeBus}
            onChangeBus={setActiveBus}
            onInspectPin={handleInspectPin}
            onInspectComponent={handleInspectComponent}
            subView={activeTab === 'components' ? 'components' : 'pins'}
            onChangeSubView={(view) => setActiveTab(view === 'components' ? 'components' : 'matrix')}
            lang={lang}
          />
        )}
      </main>
    </div>
  );
}

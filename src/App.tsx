import React, { useEffect, useState } from 'react';
import { Canvas2D } from './components/Canvas2D/Canvas2D';
import { ErrorBoundary } from './components/UI/ErrorBoundary';
import { Footer } from './components/UI/Footer';
import { LeftSidebar } from './components/UI/LeftSidebar';
import { Modals } from './components/UI/Modals';
import { RightInspector } from './components/UI/RightInspector';
import { TopBar } from './components/UI/TopBar';
import { Viewer3D } from './components/Viewer3D/Viewer3D';
import { useFloorPlanStore } from './store/useFloorPlanStore';

export const App: React.FC = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const viewMode = useFloorPlanStore((s) => s.viewMode);
  const walkMode = useFloorPlanStore((s) => s.walkMode);
  const setViewMode = useFloorPlanStore((s) => s.setViewMode);
  const setActiveTool = useFloorPlanStore((s) => s.setActiveTool);
  const undo = useFloorPlanStore((s) => s.undo);
  const redo = useFloorPlanStore((s) => s.redo);
  const deleteSelected = useFloorPlanStore((s) => s.deleteSelected);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }

      // Skip tool hotkeys while walking in 3D with WASD
      if (walkMode && viewMode !== '2d') return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelected();
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'v':
          setActiveTool('select');
          break;
        case 'w':
          setActiveTool('wall');
          break;
        case 'r':
          setActiveTool('room');
          break;
        case 'd':
          setActiveTool('door');
          break;
        case 'o':
          setActiveTool('window');
          break;
        case 'm':
          setActiveTool('measure');
          break;
        case 'h':
          setActiveTool('pan');
          break;
        case '1':
          setViewMode('2d');
          break;
        case '2':
          setViewMode('3d');
          break;
        case '3':
          setViewMode('split');
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, deleteSelected, setActiveTool, setViewMode, walkMode, viewMode]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-slate-50">
      <TopBar onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)} />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <LeftSidebar
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
          {viewMode === '2d' && (
            <div className="h-full w-full">
              <Canvas2D />
            </div>
          )}

          {viewMode === '3d' && (
            <div className="h-full w-full">
              <ErrorBoundary>
                <Viewer3D />
              </ErrorBoundary>
            </div>
          )}

          {viewMode === 'split' && (
            <div className="grid h-full w-full grid-cols-1 divide-y divide-slate-200 md:grid-cols-2 md:divide-x md:divide-y-0">
              <div className="min-h-0 min-w-0">
                <Canvas2D />
              </div>
              <div className="min-h-0 min-w-0">
                <ErrorBoundary>
                  <Viewer3D />
                </ErrorBoundary>
              </div>
            </div>
          )}
        </main>

        <RightInspector />
      </div>

      <Footer />
      <Modals />
    </div>
  );
};

export default App;

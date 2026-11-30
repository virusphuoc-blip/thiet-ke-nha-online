import React, { useEffect, useState } from 'react';
import { PanelLeft, SlidersHorizontal, X } from 'lucide-react';
import { Canvas2D } from './components/Canvas2D/Canvas2D';
import { ErrorBoundary } from './components/UI/ErrorBoundary';
import { Footer } from './components/UI/Footer';
import { LeftSidebar } from './components/UI/LeftSidebar';
import { Modals } from './components/UI/Modals';
import { RightInspector } from './components/UI/RightInspector';
import { TopBar } from './components/UI/TopBar';
import { Viewer3D } from './components/Viewer3D/Viewer3D';
import { useAuthStore } from './store/useAuthStore';
import { useFloorPlanStore } from './store/useFloorPlanStore';

export const App: React.FC = () => {
  const [mobilePanel, setMobilePanel] = useState<'none' | 'left' | 'right'>('none');

  const initAuth = useAuthStore((s) => s.initAuth);
  const user = useAuthStore((s) => s.user);

  const viewMode = useFloorPlanStore((s) => s.viewMode);
  const toast = useFloorPlanStore((s) => s.toast);
  const clearToast = useFloorPlanStore((s) => s.clearToast);
  const undo = useFloorPlanStore((s) => s.undo);
  const redo = useFloorPlanStore((s) => s.redo);
  const deleteSelected = useFloorPlanStore((s) => s.deleteSelected);
  const setActiveTool = useFloorPlanStore((s) => s.setActiveTool);
  const setViewMode = useFloorPlanStore((s) => s.setViewMode);
  const syncCloudProjects = useFloorPlanStore((s) => s.syncCloudProjects);

  // Initialize Firebase Auth listener on mount
  useEffect(() => {
    const unsub = initAuth();
    // Allow automated 3D thumbnail capture via window helper
    (window as unknown as { __loadTemplate?: (id: string) => void }).__loadTemplate = (id: string) => {
      useFloorPlanStore.getState().loadTemplate(id);
    };
    return () => unsub();
  }, [initAuth]);

  // Sync Firestore projects whenever auth user changes
  useEffect(() => {
    void syncCloudProjects(user?.uid ?? null);
  }, [user?.uid, syncCloudProjects]);

  // Auto-dismiss toast notifications
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => clearToast(), 3200);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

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
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'v') setActiveTool('select');
      else if (key === 'w') setActiveTool('wall');
      else if (key === 'r') setActiveTool('room');
      else if (key === 'd') setActiveTool('door');
      else if (key === 'o') setActiveTool('window');
      else if (key === 'm') setActiveTool('measure');
      else if (key === 'h') setActiveTool('pan');
      else if (key === '1') setViewMode('2d');
      else if (key === '2') setViewMode('3d');
      else if (key === '3') setViewMode('split');
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, deleteSelected, setActiveTool, setViewMode]);

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-slate-100 text-slate-900">
      <TopBar />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Left Sidebar */}
        <div className="hidden h-full lg:block">
          <LeftSidebar />
        </div>

        {/* Mobile Drawer Triggers */}
        <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex justify-between lg:hidden">
          <button
            type="button"
            onClick={() => setMobilePanel('left')}
            className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-800 shadow-md backdrop-blur"
          >
            <PanelLeft className="h-4 w-4 text-indigo-600" />
            Thư viện
          </button>
          <button
            type="button"
            onClick={() => setMobilePanel('right')}
            className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-800 shadow-md backdrop-blur"
          >
            <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
            Thông số
          </button>
        </div>

        {/* Main Workspace */}
        <main className="relative flex min-w-0 flex-1 overflow-hidden">
          {viewMode === '2d' && (
            <ErrorBoundary>
              <Canvas2D />
            </ErrorBoundary>
          )}
          {viewMode === '3d' && (
            <ErrorBoundary>
              <Viewer3D />
            </ErrorBoundary>
          )}
          {viewMode === 'split' && (
            <div className="grid h-full w-full grid-cols-1 divide-y divide-slate-200 md:grid-cols-2 md:divide-x md:divide-y-0">
              <div className="min-h-0 overflow-hidden">
                <ErrorBoundary>
                  <Canvas2D />
                </ErrorBoundary>
              </div>
              <div className="min-h-0 overflow-hidden">
                <ErrorBoundary>
                  <Viewer3D />
                </ErrorBoundary>
              </div>
            </div>
          )}
        </main>

        {/* Desktop Right Inspector */}
        <div className="hidden h-full xl:block">
          <RightInspector />
        </div>

        {/* Mobile Left/Right Drawer Overlay */}
        {mobilePanel !== 'none' && (
          <div
            className="fixed inset-0 z-40 flex bg-slate-900/40 backdrop-blur-2xs lg:hidden"
            onClick={() => setMobilePanel('none')}
          >
            <div
              className={`relative h-full max-w-[85vw] bg-white shadow-2xl ${
                mobilePanel === 'right' ? 'ml-auto' : ''
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setMobilePanel('none')}
                className="absolute top-2 right-2 z-10 rounded-lg bg-slate-100 p-1.5 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
              {mobilePanel === 'left' ? <LeftSidebar /> : <RightInspector />}
            </div>
          </div>
        )}
      </div>

      <Footer />
      <Modals />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed right-4 bottom-11 z-50 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition ${
            toast.tone === 'error'
              ? 'bg-rose-600'
              : toast.tone === 'success'
                ? 'bg-emerald-600'
                : 'bg-slate-900'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
};

export default App;

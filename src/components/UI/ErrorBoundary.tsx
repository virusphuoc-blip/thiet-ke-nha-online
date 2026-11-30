import React from 'react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallbackTitle?: string },
  State
> {
  constructor(props: { children: React.ReactNode; fallbackTitle?: string }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-6 text-center">
          <p className="text-sm font-bold text-slate-800">
            {this.props.fallbackTitle || 'Không thể khởi tạo khung hiển thị 3D'}
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            Trình duyệt của bạn có thể chưa bật tăng tốc phần cứng WebGL. Bạn vẫn có thể tiếp tục vẽ mặt bằng 2D bình thường.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="mt-3 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Thử lại
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

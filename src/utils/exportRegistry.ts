type ExporterFn = () => void;

const registry: {
  export2D: ExporterFn | null;
  export3D: ExporterFn | null;
} = {
  export2D: null,
  export3D: null,
};

export function register2DExporter(fn: ExporterFn | null): void {
  registry.export2D = fn;
}

export function register3DExporter(fn: ExporterFn | null): void {
  registry.export3D = fn;
}

export function triggerExport2D(): boolean {
  if (!registry.export2D) return false;
  registry.export2D();
  return true;
}

export function triggerExport3D(): boolean {
  if (!registry.export3D) return false;
  registry.export3D();
  return true;
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

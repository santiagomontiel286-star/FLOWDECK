/**
 * EntryDialog — Entrada de mercancía sellada
 * OPTIMIZACIONES:
 * 1. BarcodeDetector nativo — escaneo continuo en tiempo real (0 latencia)
 * 2. Upload + LLM en paralelo tras captura para reducir tiempo de espera
 * 3. Compresión agresiva antes de upload
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Camera, Plus, X, Loader2, Package, Minus, Search, ChevronDown, Barcode } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

// ── Helpers ──────────────────────────────────────────────────────────────────

const compressBlob = (blob, maxPx = 500, quality = 0.55) =>
  new Promise(resolve => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => resolve(b || blob), 'image/jpeg', quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(blob); };
    img.src = url;
  });

const hasBarcodeDetector = () => typeof window !== 'undefined' && 'BarcodeDetector' in window;

// ── Component ─────────────────────────────────────────────────────────────────

export default function EntryDialog({ open, preset, products, bid, onClose, onSaved }) {
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const [showCamera, setShowCamera] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [scanStatus, setScanStatus] = useState(null); // 'scanning' | 'found' | null

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileRef = useRef(null);
  const searchRef = useRef(null);
  const barcodeDetectorRef = useRef(null);
  const scanLoopRef = useRef(null);
  const uploadPromiseRef = useRef(null); // pre-upload mientras el usuario decide

  // Init BarcodeDetector
  useEffect(() => {
    if (hasBarcodeDetector()) {
      barcodeDetectorRef.current = new window.BarcodeDetector({
        formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code']
      });
    }
  }, []);

  // Reset al abrir
  useEffect(() => {
    if (open) {
      setProduct(preset || null);
      setQty(1);
      setSearch('');
      setSaving(false);
      setShowCamera(false);
      setPhotoUrl(null);
      setCameraError(null);
      setCameraReady(false);
      setScanStatus(null);
      uploadPromiseRef.current = null;
      if (!preset) setTimeout(() => searchRef.current?.focus(), 100);
    } else {
      stopStream();
    }
    return () => stopStream();
  }, [open]); // eslint-disable-line

  // ── Cámara ────────────────────────────────────────────────────────────────

  const stopStream = () => {
    cancelAnimationFrame(scanLoopRef.current);
    scanLoopRef.current = null;
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setCameraReady(false);
    setScanStatus(null);
  };

  const startBarcodeLoop = useCallback(() => {
    if (!barcodeDetectorRef.current || !videoRef.current) return;
    const detect = async () => {
      const video = videoRef.current;
      if (!video || !streamRef.current) return;
      try {
        const codes = await barcodeDetectorRef.current.detect(video);
        if (codes.length > 0) {
          const raw = codes[0].rawValue;
          // Buscar en productos por SKU o nombre
          const found = products.find(p =>
            p.sku === raw ||
            p.name.toLowerCase().includes(raw.toLowerCase())
          );
          if (found) {
            setScanStatus('found');
            stopStream();
            setShowCamera(false);
            setProduct(found);
            toast.success(`📦 ${found.name} escaneado`);
            return;
          } else {
            setScanStatus('scanning');
          }
        }
      } catch { /* detector can fail on low-res frames */ }
      scanLoopRef.current = requestAnimationFrame(detect);
    };
    scanLoopRef.current = requestAnimationFrame(detect);
  }, [products]);

  const toggleCamera = async () => {
    if (showCamera) {
      stopStream();
      setShowCamera(false);
      setPhotoUrl(null);
      uploadPromiseRef.current = null;
      return;
    }
    setShowCamera(true);
    setCameraError(null);
    setScanStatus(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }));
    } catch {
      setCameraError('Sin permisos de cámara. Usa el buscador o sube una foto.');
    }
  };

  const handleCameraReady = () => {
    setCameraReady(true);
    setScanStatus('scanning');
    startBarcodeLoop();
  };

  // Captura foto + comprime + sube en background INMEDIATAMENTE
  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) { toast.error('Cámara no lista'); return; }
    const c = document.createElement('canvas');
    c.width = video.videoWidth; c.height = video.videoHeight;
    c.getContext('2d').drawImage(video, 0, 0);
    c.toBlob(blob => {
      if (!blob) return;
      setPhotoUrl(URL.createObjectURL(blob));
      stopStream();
      // Iniciar upload en paralelo sin esperar
      uploadPromiseRef.current = compressBlob(blob).then(compressed => {
        const f = new File([compressed], 'photo.jpg', { type: 'image/jpeg' });
        return base44.integrations.Core.UploadFile({ file: f });
      });
      identifyWithAI();
    }, 'image/jpeg', 0.85);
  };

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    e.target.value = '';
    setPhotoUrl(URL.createObjectURL(f));
    stopStream();
    // Iniciar upload en paralelo
    uploadPromiseRef.current = compressBlob(f).then(compressed => {
      const file = new File([compressed], 'photo.jpg', { type: 'image/jpeg' });
      return base44.integrations.Core.UploadFile({ file });
    });
    identifyWithAI();
  };

  // ── IA: usa el upload pre-iniciado ──────────────────────────────────────

  const identifyWithAI = async () => {
    if (!uploadPromiseRef.current || products.length === 0) return;
    setAiLoading(true);
    try {
      // Esperar el upload que ya estaba corriendo
      const { file_url } = await uploadPromiseRef.current;

      const catalog = products.map(p => `ID:${p.id}|${p.name}|SKU:${p.sku || ''}`).join('\n');
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `Identifica el producto del catálogo que aparece en la imagen. Devuelve SOLO el product_id exacto del catálogo.\n\nCATÁLOGO:\n${catalog}`,
        file_urls: [file_url],
        model: 'gpt_5_mini',
        response_json_schema: {
          type: 'object',
          properties: { product_id: { type: 'string' } }
        }
      });

      const found = products.find(p => p.id === res.product_id);
      if (found) {
        setProduct(found);
        toast.success(`Producto identificado: ${found.name}`);
      } else {
        toast.error('No identificado. Selecciónalo manualmente.');
      }
    } catch {
      toast.error('Error al identificar. Selecciónalo manualmente.');
    }
    setAiLoading(false);
  };

  // ── Guardar ───────────────────────────────────────────────────────────────

  const confirm = async () => {
    if (!product) return;
    setSaving(true);
    const qtyNum = Math.max(1, parseInt(qty) || 1);
    const newSellado = (product.stock_sellado || 0) + qtyNum;
    const estado_alerta = (newSellado + (product.stock_en_uso || 0)) < (product.min_stock || 0);

    await Promise.all([
      base44.entities.Product.update(product.id, {
        stock_sellado: newSellado,
        estado_alerta,
        last_scanned_at: new Date().toISOString(),
      }),
      base44.entities.StockMovement.create({
        business_id: bid,
        product_id: product.id,
        product_name: product.name,
        type: 'entrada',
        quantity: qtyNum,
        previous_stock: product.stock_sellado || 0,
        new_stock: newSellado,
      }),
    ]);

    if (!estado_alerta) {
      base44.entities.StockAlert.filter({ product_id: product.id, status: 'activa' })
        .then(alerts => Promise.all(alerts.map(a =>
          base44.entities.StockAlert.update(a.id, { status: 'resuelta', resolved_at: new Date().toISOString() })
        ))).catch(() => {});
    }

    toast.success(`✅ +${qtyNum} uds → "${product.name}"`);
    onSaved({ ...product, stock_sellado: newSellado, estado_alerta });
    setSaving(false);
    onClose();
  };

  const filtered = search.length === 0
    ? products
    : products.filter(p =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.sku || '').toLowerCase().includes(search.toLowerCase())
      );
  const qtyNum = Math.max(1, parseInt(qty) || 1);

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) { stopStream(); onClose(); } }}>
      <DialogContent className="max-w-sm p-0 overflow-hidden rounded-2xl flex flex-col" style={{ maxHeight: '85vh' }}>

        <DialogHeader className="px-4 pt-4 pb-3 shrink-0 border-b border-gray-100">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <Package className="w-4 h-4 text-emerald-500" />
            Entrada de mercancía
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">

          {!product ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">1. Selecciona el producto</p>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  ref={searchRef}
                  className="pl-9 rounded-xl h-11 text-sm"
                  placeholder="Buscar por nombre o SKU..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  autoComplete="off"
                  autoFocus
                />
              </div>

              <div className="max-h-52 overflow-y-auto rounded-xl border border-gray-100 bg-gray-50 divide-y divide-gray-100">
                {search.length >= 2 && filtered.length === 0 && (
                  <p className="text-xs text-gray-400 text-center py-4">Sin resultados</p>
                )}
                {filtered.map(p => (
                  <button
                    key={p.id}
                    onClick={() => { setProduct(p); setSearch(''); }}
                    className="w-full text-left px-3 py-2.5 text-sm hover:bg-white flex items-center gap-2.5 transition-colors"
                  >
                    {p.image_url
                      ? <img src={p.image_url} className="w-7 h-7 rounded-lg object-cover shrink-0" alt="" />
                      : <div className="w-7 h-7 rounded-lg bg-gray-200 flex items-center justify-center shrink-0"><Package className="w-3.5 h-3.5 text-gray-400" /></div>}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{p.name}</p>
                      {p.sku && <p className="text-[10px] text-gray-400">SKU: {p.sku}</p>}
                    </div>
                    <span className="text-xs text-gray-400 shrink-0">{p.stock_sellado || 0} ud.</span>
                  </button>
                ))}
              </div>

              {/* Cámara — código de barras + IA */}
              <button
                onClick={toggleCamera}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-dashed border-gray-300 text-xs text-gray-500 hover:border-gray-400 hover:bg-gray-50 transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  {hasBarcodeDetector()
                    ? <><Barcode className="w-3.5 h-3.5" /> Escanear código de barras / IA</>
                    : <><Camera className="w-3.5 h-3.5" /> Identificar con cámara o IA</>}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showCamera ? 'rotate-180' : ''}`} />
              </button>

              {showCamera && (
                <div className="space-y-2">
                  {cameraError ? (
                    <p className="text-xs text-red-500 bg-red-50 rounded-xl px-3 py-2">{cameraError}</p>
                  ) : !photoUrl ? (
                    <div className="relative bg-gray-900 rounded-xl overflow-hidden" style={{ height: 200 }}>
                      <video
                        ref={videoRef}
                        autoPlay playsInline muted
                        className="w-full h-full object-cover"
                        onCanPlay={handleCameraReady}
                      />
                      {!cameraReady && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Loader2 className="w-5 h-5 text-white/50 animate-spin" />
                        </div>
                      )}
                      {/* Indicador de escaneo de barcode */}
                      {cameraReady && hasBarcodeDetector() && (
                        <div className="absolute bottom-2 left-0 right-0 flex justify-center">
                          <span className="text-[10px] bg-black/60 text-white px-2 py-0.5 rounded-full flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Escaneando código...
                          </span>
                        </div>
                      )}
                      {/* Marco de escaneo */}
                      {cameraReady && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="w-48 h-24 border-2 border-emerald-400/70 rounded-lg" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="relative rounded-xl overflow-hidden bg-gray-100" style={{ height: 200 }}>
                      <img src={photoUrl} className="w-full h-full object-cover" alt="" />
                      {aiLoading && (
                        <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-2">
                          <Loader2 className="w-6 h-6 text-white animate-spin" />
                          <span className="text-white text-xs">Analizando con IA...</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2">
                    {!photoUrl ? (
                      <>
                        <Button className="flex-1 rounded-xl h-9 text-sm" onClick={capture} disabled={!cameraReady}>
                          <Camera className="w-3.5 h-3.5 mr-1" /> Capturar foto
                        </Button>
                        <Button variant="outline" className="rounded-xl px-3 h-9" onClick={() => fileRef.current?.click()}>
                          <Plus className="w-3.5 h-3.5" />
                        </Button>
                        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
                      </>
                    ) : (
                      <Button variant="outline" className="flex-1 rounded-xl h-9 text-sm" disabled={aiLoading}
                        onClick={() => { setPhotoUrl(null); uploadPromiseRef.current = null; toggleCamera(); setTimeout(toggleCamera, 50); }}>
                        <X className="w-3.5 h-3.5 mr-1" /> Repetir
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5">
                {product.image_url
                  ? <img src={product.image_url} className="w-9 h-9 rounded-lg object-cover shrink-0" alt="" />
                  : <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0"><Package className="w-4 h-4 text-emerald-500" /></div>}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{product.name}</p>
                  <p className="text-xs text-emerald-600">Stock actual: {product.stock_sellado || 0} uds selladas</p>
                </div>
                <button onClick={() => setProduct(null)} className="text-gray-400 hover:text-gray-600 p-1 shrink-0">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3 text-center">
                  ¿Cuántas unidades entran?
                </p>
                <div className="flex items-center justify-center gap-4">
                  <button
                    onClick={() => setQty(q => Math.max(1, (parseInt(q) || 1) - 1))}
                    className="w-12 h-12 rounded-xl bg-gray-100 border flex items-center justify-center hover:bg-gray-200 active:scale-95 transition-all"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <Input
                    type="number" min="1"
                    value={qty}
                    onChange={e => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-20 rounded-xl text-center font-bold text-2xl h-12 p-1"
                  />
                  <button
                    onClick={() => setQty(q => (parseInt(q) || 1) + 1)}
                    className="w-12 h-12 rounded-xl bg-gray-100 border flex items-center justify-center hover:bg-gray-200 active:scale-95 transition-all"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-center text-xs text-gray-400 mt-2">
                  Nuevo total: <strong className="text-gray-700">{(product.stock_sellado || 0) + qtyNum}</strong> uds selladas
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="px-4 pb-4 pt-2 gap-2 shrink-0 border-t border-gray-100">
          <Button variant="outline" className="flex-1 rounded-xl" onClick={() => { stopStream(); onClose(); }} disabled={saving}>
            Cancelar
          </Button>
          <Button
            className="flex-1 rounded-xl"
            style={{ background: 'linear-gradient(135deg,hsl(158 64% 42%),hsl(158 64% 62%))' }}
            disabled={!product || saving}
            onClick={confirm}
          >
            {saving
              ? <><Loader2 className="w-4 h-4 animate-spin mr-1" /> Guardando...</>
              : <><Plus className="w-4 h-4 mr-1" /> Confirmar +{qtyNum}</>
            }
          </Button>
        </DialogFooter>

      </DialogContent>
    </Dialog>
  );
}
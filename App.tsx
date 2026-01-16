
import React, { useState, useEffect, useRef } from 'react';
import { Cpu, Search, Image as ImageIcon, History as HistoryIcon, Loader2, FileText, ExternalLink, X, Camera } from 'lucide-react';
import { ComponentIdentification } from './types.ts';
import { identifyComponent } from './services/geminiService.ts';

const App: React.FC = () => {
  const [marking, setMarking] = useState('');
  const [packageType, setPackageType] = useState('');
  const [image, setImage] = useState<string | undefined>();
  const [history, setHistory] = useState<ComponentIdentification[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('component_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('component_history', JSON.stringify(history));
  }, [history]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera error:", err);
      alert("Доступ к камере отклонен. Проверьте разрешения.");
      setShowCamera(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
    }
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.8);
        setImage(dataUrl);
        stopCamera();
      }
    }
  };

  const handleSearch = async () => {
    if (!marking && !image) {
      alert("Пожалуйста, введите маркировку или сделайте фото.");
      return;
    }

    setIsSearching(true);
    const newId = Date.now().toString();
    const newEntry: ComponentIdentification = {
      id: newId,
      timestamp: Date.now(),
      marking,
      packageType,
      image,
      status: 'loading',
    };

    setHistory(prev => [newEntry, ...prev]);
    setCurrentId(newId);

    try {
      const response = await identifyComponent({ marking, packageType, image });
      
      setHistory(prev => prev.map(item => 
        item.id === newId ? {
          ...item,
          status: 'success',
          result: {
            partNumber: 'Identified Part',
            manufacturer: 'Found in analysis',
            category: 'Found in analysis',
            description: response.text,
            specifications: {},
            datasheetUrl: '',
            sources: response.sources
          }
        } : item
      ));
    } catch (error: any) {
      setHistory(prev => prev.map(item => 
        item.id === newId ? {
          ...item,
          status: 'error',
          error: error.message || "Ошибка идентификации"
        } : item
      ));
    } finally {
      setIsSearching(false);
    }
  };

  const currentItem = history.find(h => h.id === currentId);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-8 pb-20 md:pb-8">
      <header className="flex items-center gap-3 mb-8 md:mb-12">
        <div className="bg-amber-500 p-2.5 md:p-3 rounded-xl shadow-lg shadow-amber-500/20">
          <Cpu className="w-6 h-6 md:w-8 md:h-8 text-slate-950" />
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-amber-200 to-amber-500 bg-clip-text text-transparent">
            ComponentID AI
          </h1>
          <p className="text-slate-400 text-xs md:text-sm">Идентификация электронных компонентов</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl">
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <Search className="w-5 h-5 text-amber-500" />
              Определить
            </h2>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Маркировка / Код</label>
                <input 
                  type="text"
                  placeholder="Например: A7W, 2N7002, 103"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-amber-500/50 transition-all text-base text-slate-100"
                  value={marking}
                  onChange={(e) => setMarking(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Корпус (Опционально)</label>
                <input 
                  type="text"
                  placeholder="Например: SOT-23, TO-220, 0805"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-amber-500/50 transition-all text-base text-slate-100"
                  value={packageType}
                  onChange={(e) => setPackageType(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Фото компонента</label>
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <input 
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                      id="file-upload"
                    />
                    <label 
                      htmlFor="file-upload"
                      className="flex items-center justify-center gap-2 w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 cursor-pointer hover:bg-slate-800 transition-colors"
                    >
                      <ImageIcon className="w-5 h-5 text-amber-500" />
                      <span className="text-sm font-medium">Галерея</span>
                    </label>
                  </div>
                  <button 
                    onClick={startCamera}
                    className="flex-1 flex items-center justify-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 hover:bg-slate-800 transition-colors"
                  >
                    <Camera className="w-5 h-5 text-amber-500" />
                    <span className="text-sm font-medium">Камера</span>
                  </button>
                </div>
                {image && (
                  <div className="mt-4 relative group rounded-xl overflow-hidden border border-slate-800">
                    <img src={image} alt="Preview" className="w-full h-40 object-cover" />
                    <button 
                      onClick={() => setImage(undefined)}
                      className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <button 
                disabled={isSearching}
                onClick={handleSearch}
                className="w-full py-4 px-6 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-700 disabled:cursor-not-allowed text-slate-950 font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-3 text-lg"
              >
                {isSearching ? <Loader2 className="w-6 h-6 animate-spin" /> : <Search className="w-6 h-6" />}
                Запустить AI Анализ
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {!currentItem ? (
            <div className="h-full min-h-[300px] flex flex-col items-center justify-center border-2 border-dashed border-slate-800 rounded-2xl p-12 text-slate-600">
              <Cpu className="w-16 h-16 mb-4 opacity-10" />
              <p className="text-lg text-center font-medium opacity-50">Введите данные или сделайте фото для начала анализа</p>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col h-full">
              <div className="p-5 md:p-6 border-b border-slate-800 bg-slate-800/20 flex justify-between items-start">
                <div>
                  <h3 className="text-xl md:text-2xl font-bold text-amber-500 mb-1">
                    {currentItem.status === 'loading' ? 'Анализ...' : (currentItem.marking || 'Визуальный ID')}
                  </h3>
                  <p className="text-slate-400 text-sm font-medium">{currentItem.packageType || 'Корпус не указан'}</p>
                </div>
                <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                  currentItem.status === 'success' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                  currentItem.status === 'error' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                  'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                }`}>
                  {currentItem.status}
                </div>
              </div>

              <div className="p-5 md:p-6 flex-1 overflow-y-auto space-y-8">
                {currentItem.status === 'loading' && (
                  <div className="flex flex-col items-center justify-center py-24 space-y-6">
                    <Loader2 className="w-16 h-16 animate-spin text-amber-500" />
                    <div className="text-center">
                      <p className="text-slate-200 font-bold text-lg mb-1">Поиск в базах данных...</p>
                    </div>
                  </div>
                )}

                {currentItem.status === 'error' && (
                  <div className="p-5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-center font-medium">
                    {currentItem.error}
                  </div>
                )}

                {currentItem.status === 'success' && currentItem.result && (
                  <>
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Технический отчет AI</h4>
                      <div className="whitespace-pre-wrap text-slate-300 leading-relaxed font-mono text-sm bg-slate-950 p-5 rounded-xl border border-slate-800">
                        {currentItem.result.description}
                      </div>
                    </div>

                    {currentItem.result.sources.length > 0 && (
                      <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Источники и Datasheets</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {currentItem.result.sources.map((source, idx) => (
                            <a 
                              key={idx}
                              href={source.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-4 bg-slate-950 border border-slate-800 rounded-xl hover:border-amber-500/50 transition-all flex items-center justify-between group"
                            >
                              <span className="text-sm truncate font-bold text-slate-300">{source.title}</span>
                              <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-amber-500" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {showCamera && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col">
          <div className="absolute top-6 right-6 z-10">
            <button onClick={stopCamera} className="p-3 bg-black/50 text-white rounded-full backdrop-blur-md">
              <X className="w-7 h-7" />
            </button>
          </div>
          <video ref={videoRef} autoPlay playsInline className="flex-1 w-full object-contain" />
          <canvas ref={canvasRef} className="hidden" />
          <div className="p-8 bg-slate-950 border-t border-slate-800 flex justify-center">
            <button onClick={capturePhoto} className="w-20 h-20 rounded-full border-[6px] border-amber-500 flex items-center justify-center">
              <div className="w-14 h-14 rounded-full bg-amber-500" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;

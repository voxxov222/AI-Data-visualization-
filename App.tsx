
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  EngineStatus, 
  EngineMetric, 
  EngineLog, 
  EngineConfig,
  EnginePreset
} from './types';
import { 
  INITIAL_CONFIG, 
  MAX_LOGS, 
  METRIC_HISTORY_LENGTH 
} from './constants.tsx';
import MetricsChart from './components/MetricsChart';
import EngineVisualizer from './components/EngineVisualizer';
import LogViewer from './components/LogViewer';
import AIChatSidebar from './components/AIChatSidebar';
import { getEngineAdvice, deepEngineAnalysis } from './services/geminiService';

const App: React.FC = () => {
  // State
  const [status, setStatus] = useState<EngineStatus>(EngineStatus.IDLE);
  const [config, setConfig] = useState<EngineConfig>(INITIAL_CONFIG);
  const [metrics, setMetrics] = useState<EngineMetric[]>([]);
  const [logs, setLogs] = useState<EngineLog[]>([]);
  const [advice, setAdvice] = useState<string>("Initializing neural pathways...");
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isDeepAnalyzing, setIsDeepAnalyzing] = useState(false);
  
  // Presets State
  const [presets, setPresets] = useState<EnginePreset[]>([]);
  const [presetNameInput, setPresetNameInput] = useState('');

  // Refs for stable access in intervals without re-triggering effects
  const metricsRef = useRef<EngineMetric[]>([]);
  const configRef = useRef<EngineConfig>(config);
  const statusRef = useRef<EngineStatus>(status);

  // Sync refs with state
  useEffect(() => { metricsRef.current = metrics; }, [metrics]);
  useEffect(() => { configRef.current = config; }, [config]);
  useEffect(() => { statusRef.current = status; }, [status]);

  // Load Presets on Init
  useEffect(() => {
    const saved = localStorage.getItem('primed_engine_presets');
    if (saved) {
      try {
        setPresets(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse presets", e);
      }
    }
  }, []);

  const addLog = useCallback((message: string, level: EngineLog['level'] = 'info') => {
    setLogs(prev => {
      const newLog: EngineLog = {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date(),
        level,
        message
      };
      return [newLog, ...prev].slice(0, MAX_LOGS);
    });
  }, []);

  // Update metrics loop
  useEffect(() => {
    if (status !== EngineStatus.RUNNING && status !== EngineStatus.OPTIMIZING) return;

    const interval = setInterval(() => {
      const timestamp = new Date().toLocaleTimeString();
      const currentConfig = configRef.current;
      const baseThroughput = currentConfig.coreFrequency * 150;
      const throughput = Math.max(0, baseThroughput + (currentConfig.plasmaDensity * 100) + (Math.random() * 20 - 10));
      const temperature = Math.max(20, (40 + (currentConfig.coreFrequency * 10)) - (currentConfig.coolantFlow * 0.1) + (Math.random() * 5));
      const efficiency = Math.min(100, (throughput / (currentConfig.coreFrequency * 250)) * 100);
      const load = Math.min(100, (throughput / 1500) * 100);

      const newMetric: EngineMetric = {
        timestamp,
        throughput: parseFloat(throughput.toFixed(2)),
        temperature: parseFloat(temperature.toFixed(1)),
        efficiency: parseFloat(efficiency.toFixed(1)),
        load: parseFloat(load.toFixed(1))
      };

      setMetrics(prev => [...prev, newMetric].slice(-METRIC_HISTORY_LENGTH));

      if (temperature > currentConfig.safetyThreshold && statusRef.current === EngineStatus.RUNNING) {
        setStatus(EngineStatus.ERROR);
        addLog(`Emergency Stop: Core Temp ${temperature.toFixed(1)}°C exceeds threshold!`, 'error');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [status, addLog]); // Only re-run when status changes

  // AI Advice Loop - FIXED: Removed dependencies to ensure stable 60s frequency
  useEffect(() => {
    let adviceInterval: number | undefined;

    const fetchAdvice = async () => {
      // Check if we are running and have data
      if (statusRef.current !== EngineStatus.RUNNING) return;
      if (metricsRef.current.length === 0) return;
      
      const result = await getEngineAdvice(metricsRef.current, configRef.current, statusRef.current);
      setAdvice(result);
    };

    if (status === EngineStatus.RUNNING) {
      // Initial fetch when engine starts
      fetchAdvice();
      // Stable 60-second interval to be extremely safe with Free Tier quotas
      adviceInterval = window.setInterval(fetchAdvice, 60000);
    }

    return () => {
      if (adviceInterval) clearInterval(adviceInterval);
    };
  }, [status]); // Only re-run when the engine starts or stops

  // Handlers
  const toggleEngine = () => {
    if (status === EngineStatus.IDLE || status === EngineStatus.PAUSED) {
      setStatus(EngineStatus.RUNNING);
      addLog('Engine sequence initiated', 'success');
    } else {
      setStatus(EngineStatus.PAUSED);
      addLog('Engine cycle suspended', 'warn');
    }
  };

  const handleDeepAnalysis = async () => {
    if (metrics.length === 0 || isDeepAnalyzing) return;
    setIsDeepAnalyzing(true);
    addLog('Requesting Gemini Pro Deep Structural Analysis...', 'info');
    const result = await deepEngineAnalysis(metrics, config);
    setAdvice(result);
    setIsDeepAnalyzing(false);
    addLog('Deep Analysis complete.', 'success');
  };

  const handleOptimizing = async () => {
    if (status !== EngineStatus.RUNNING) return;
    setIsOptimizing(true);
    setStatus(EngineStatus.OPTIMIZING);
    addLog('Initiating Neural Core Optimization...', 'info');
    setTimeout(() => {
      setConfig(prev => ({
        ...prev,
        coolantFlow: Math.min(200, prev.coolantFlow + 20),
        plasmaDensity: Math.max(0.5, prev.plasmaDensity - 0.05)
      }));
      setStatus(EngineStatus.RUNNING);
      setIsOptimizing(false);
      addLog('Optimization complete.', 'success');
    }, 3000);
  };

  const updateConfig = (key: keyof EngineConfig, val: number) => {
    setConfig(prev => ({ ...prev, [key]: val }));
  };

  const savePreset = () => {
    if (!presetNameInput.trim()) return;
    const newPreset: EnginePreset = {
      id: Date.now().toString(),
      name: presetNameInput,
      config: {
        coreFrequency: config.coreFrequency,
        plasmaDensity: config.plasmaDensity,
        coolantFlow: config.coolantFlow
      }
    };
    const updated = [...presets, newPreset];
    setPresets(updated);
    localStorage.setItem('primed_engine_presets', JSON.stringify(updated));
    setPresetNameInput('');
    addLog(`Preset "${newPreset.name}" saved to local storage`, 'success');
  };

  const loadPreset = (preset: EnginePreset) => {
    setConfig(prev => ({ ...prev, ...preset.config }));
    addLog(`Configuration loaded: ${preset.name}`, 'info');
  };

  const deletePreset = (id: string) => {
    const updated = presets.filter(p => p.id !== id);
    setPresets(updated);
    localStorage.setItem('primed_engine_presets', JSON.stringify(updated));
  };

  return (
    <div className="flex h-screen w-full bg-slate-950 overflow-hidden font-sans text-slate-200">
      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* Animated HUD Grid */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none z-0" style={{ 
          backgroundImage: 'linear-gradient(#3b82f6 1px, transparent 1px), linear-gradient(90deg, #3b82f6 1px, transparent 1px)',
          backgroundSize: '100px 100px'
        }}></div>

        <header className="h-16 shrink-0 bg-slate-900/50 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between z-10">
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center rotate-3 shadow-[0_0_20px_rgba(37,99,235,0.4)] border border-blue-400/30">
              <i className="fas fa-bolt-lightning text-white text-xl"></i>
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-white uppercase italic flex items-center">
                Primed Engine <span className="ml-2 px-1.5 py-0.5 bg-blue-600 text-[8px] rounded not-italic tracking-normal">GEN 3</span>
              </h1>
              <p className="text-[10px] text-slate-500 font-mono">NODE_ID: PX-992-ALPHA // ENCRYPTED_UPLINK</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-6">
            <div className="flex flex-col items-end mr-2">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Global Status</span>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${status === EngineStatus.RUNNING ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-red-500 shadow-[0_0_8px_#ef4444]'} animate-pulse`}></div>
                <span className="text-xs font-black text-slate-300 tracking-tighter">{status}</span>
              </div>
            </div>
            <button 
              onClick={toggleEngine}
              className={`px-6 py-2 rounded-lg font-black text-xs uppercase tracking-[0.2em] transition-all border ${
                status === EngineStatus.RUNNING 
                  ? 'bg-slate-800/50 text-slate-400 border-slate-700 hover:bg-slate-700' 
                  : 'bg-emerald-600/20 text-emerald-400 border-emerald-500/50 hover:bg-emerald-600/30 shadow-lg shadow-emerald-900/20'
              }`}
            >
              <i className={`fas ${status === EngineStatus.RUNNING ? 'fa-pause' : 'fa-play'} mr-2`}></i>
              {status === EngineStatus.RUNNING ? 'Suspend' : 'Initiate'}
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Column: Visualizer & Presets */}
            <div className="lg:col-span-4 space-y-6">
              <EngineVisualizer status={status} load={metrics[metrics.length-1]?.load || 0} />
              
              <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-5 space-y-5 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 opacity-10"><i className="fas fa-sliders text-4xl"></i></div>
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center">
                   <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2"></span> System Parameters
                </h3>
                
                <div className="space-y-4">
                  {[
                    { label: 'Core Frequency', key: 'coreFrequency', unit: 'GHz', min: 1, max: 10, step: 0.1, color: 'blue' },
                    { label: 'Plasma Density', key: 'plasmaDensity', unit: '', min: 0, max: 2, step: 0.01, color: 'purple' },
                    { label: 'Coolant Flow', key: 'coolantFlow', unit: 'L/s', min: 0, max: 500, step: 10, color: 'emerald' },
                  ].map((param) => (
                    <div key={param.key} className="space-y-1">
                      <div className="flex justify-between text-[10px] text-slate-500 uppercase font-bold">
                        <span>{param.label}</span>
                        <span className={`text-${param.color}-400 font-mono`}>{config[param.key as keyof EngineConfig]} {param.unit}</span>
                      </div>
                      <input 
                        type="range" min={param.min} max={param.max} step={param.step} 
                        value={config[param.key as keyof EngineConfig]} 
                        onChange={(e) => updateConfig(param.key as keyof EngineConfig, parseFloat(e.target.value))}
                        className={`w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-${param.color}-500 transition-all`}
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2 pt-2">
                   <button 
                    disabled={status !== EngineStatus.RUNNING || isOptimizing}
                    onClick={handleOptimizing}
                    className="w-full py-3 bg-blue-600/10 border border-blue-500/30 rounded-xl text-blue-400 text-[10px] uppercase font-black tracking-[0.2em] hover:bg-blue-600/20 disabled:opacity-50 transition-all flex items-center justify-center space-x-2"
                   >
                     {isOptimizing ? <i className="fas fa-circle-notch animate-spin"></i> : <i className="fas fa-microchip"></i>}
                     <span>{isOptimizing ? 'Optimizing...' : 'Fast Optimization'}</span>
                   </button>
                </div>

                {/* Presets Section */}
                <div className="mt-6 pt-6 border-t border-slate-800/50 space-y-4">
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Memory Presets</h4>
                  
                  <div className="flex space-x-2">
                    <input 
                      type="text" 
                      placeholder="PRESET_NAME"
                      value={presetNameInput}
                      onChange={(e) => setPresetNameInput(e.target.value)}
                      className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-[10px] text-slate-300 focus:outline-none focus:border-blue-500 transition-colors"
                    />
                    <button 
                      onClick={savePreset}
                      disabled={!presetNameInput.trim()}
                      className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase hover:bg-blue-500 disabled:opacity-50 transition-colors"
                    >
                      Save
                    </button>
                  </div>

                  <div className="max-h-32 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                    {presets.map(p => (
                      <div key={p.id} className="flex items-center justify-between p-2 bg-slate-800/30 rounded-lg border border-slate-800 hover:border-slate-700 transition-colors group">
                        <span className="text-[10px] font-mono text-slate-400 truncate pr-2">{p.name}</span>
                        <div className="flex space-x-1">
                          <button 
                            onClick={() => loadPreset(p)}
                            className="text-[8px] bg-slate-700 text-slate-300 px-2 py-0.5 rounded hover:bg-blue-600 hover:text-white transition-all uppercase font-bold"
                          >
                            Load
                          </button>
                          <button 
                            onClick={() => deletePreset(p.id)}
                            className="text-[8px] text-slate-600 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-all"
                          >
                            <i className="fas fa-trash"></i>
                          </button>
                        </div>
                      </div>
                    ))}
                    {presets.length === 0 && <p className="text-[10px] text-slate-600 italic text-center py-2">No saved profiles</p>}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Telemetry & Logs */}
            <div className="lg:col-span-8 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Efficiency', value: metrics[metrics.length-1]?.efficiency || 0, unit: '%', color: 'emerald', icon: 'fa-gauge-high' },
                  { label: 'Throughput', value: metrics[metrics.length-1]?.throughput || 0, unit: 'ops', color: 'blue', icon: 'fa-microchip' },
                  { label: 'Core Temp', value: metrics[metrics.length-1]?.temperature || 0, unit: '°C', color: 'red', icon: 'fa-temperature-half' },
                  { label: 'Cycle Time', value: 0.82, unit: 'ms', color: 'purple', icon: 'fa-clock' },
                ].map((stat, i) => (
                  <div key={i} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col justify-center relative overflow-hidden group hover:border-slate-700 transition-colors shadow-lg">
                    <div className={`absolute top-0 right-0 w-16 h-16 -mr-8 -mt-8 bg-${stat.color}-500/5 rounded-full blur-2xl group-hover:bg-${stat.color}-500/10 transition-all`}></div>
                    <div className="flex items-center space-x-2 mb-1 relative z-10">
                       <i className={`fas ${stat.icon} text-${stat.color}-400 text-[10px]`}></i>
                       <span className="text-[10px] text-slate-500 uppercase font-black tracking-widest">{stat.label}</span>
                    </div>
                    <div className="flex items-baseline space-x-1 relative z-10">
                      <span className={`text-2xl font-black text-${stat.color}-400`}>{stat.value}</span>
                      <span className="text-[10px] text-slate-600 font-black">{stat.unit}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="relative">
                <MetricsChart data={metrics} />
                {/* HUD Decoration */}
                <div className="absolute top-2 right-2 flex space-x-1 opacity-20">
                  <div className="w-1 h-1 bg-white rounded-full"></div>
                  <div className="w-1 h-1 bg-white rounded-full"></div>
                  <div className="w-1 h-1 bg-white rounded-full"></div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-72">
                <LogViewer logs={logs} />
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl flex flex-col overflow-hidden shadow-2xl relative">
                  <div className="p-3 border-b border-slate-800 bg-slate-800/30 flex items-center justify-between">
                     <div className="flex items-center">
                       <div className={`w-2 h-2 rounded-full mr-2 animate-pulse ${advice.includes('rate-limited') || advice.includes('exhausted') ? 'bg-amber-500 shadow-[0_0_8px_#f59e0b]' : 'bg-blue-500 shadow-[0_0_8px_#3b82f6]'}`}></div>
                       <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Neural Diagnostic</h3>
                     </div>
                     <span className={`text-[8px] px-2 py-0.5 rounded border font-black ${advice.includes('rate-limited') || advice.includes('exhausted') ? 'bg-amber-600/10 text-amber-400 border-amber-500/20' : 'bg-blue-600/10 text-blue-400 border-blue-500/20'}`}>
                       {advice.includes('rate-limited') || advice.includes('exhausted') ? 'THROTTLED' : 'ACTIVE_LINK'}
                     </span>
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-center overflow-y-auto bg-gradient-to-br from-transparent to-blue-500/[0.02]">
                    <div className="relative">
                      <i className="fas fa-quote-left absolute -top-4 -left-4 text-slate-800 text-4xl opacity-50"></i>
                      <p className={`text-sm italic leading-relaxed relative z-10 font-medium ${advice.includes('rate-limited') || advice.includes('exhausted') ? 'text-amber-400/80' : 'text-slate-300'}`}>
                        {advice}
                      </p>
                    </div>
                  </div>
                  <div className="p-3 bg-slate-950/50 border-t border-slate-800 flex justify-between items-center">
                    <button 
                      disabled={status !== EngineStatus.RUNNING || isDeepAnalyzing}
                      onClick={handleDeepAnalysis}
                      className="text-[9px] font-black uppercase text-purple-400 hover:text-purple-300 transition-colors flex items-center"
                    >
                      {isDeepAnalyzing ? <i className="fas fa-circle-notch animate-spin mr-2"></i> : <i className="fas fa-sparkles mr-2"></i>}
                      Run Deep Analysis
                    </button>
                    <span className="text-[9px] text-slate-600 uppercase font-black">HYBRID_CORE_V2</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        <footer className="h-10 shrink-0 bg-slate-900/80 backdrop-blur-md border-t border-slate-800 px-6 flex items-center justify-between text-[10px] font-mono text-slate-500 z-10">
          <div className="flex items-center space-x-6">
            <span className="flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-2 shadow-[0_0_5px_#10b981]"></span>SYSTEM_NOMINAL</span>
            <div className="flex space-x-4 uppercase tracking-tighter">
              <span>LAT: 37.7749</span>
              <span>LON: -122.4194</span>
              <span>RSSI: -42dBm</span>
            </div>
          </div>
          <div className="font-black text-slate-700 tracking-[0.3em]">PRIMED_ENGINE_OS // AUTO_SYNC_ON</div>
        </footer>
      </main>
      <AIChatSidebar />
    </div>
  );
};

export default App;

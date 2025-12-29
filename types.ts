
export enum EngineStatus {
  IDLE = 'IDLE',
  RUNNING = 'RUNNING',
  PAUSED = 'PAUSED',
  ERROR = 'ERROR',
  OPTIMIZING = 'OPTIMIZING'
}

export interface EngineMetric {
  timestamp: string;
  throughput: number;
  temperature: number;
  efficiency: number;
  load: number;
}

export interface EngineLog {
  id: string;
  timestamp: Date;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
}

export interface EngineConfig {
  coreFrequency: number;
  plasmaDensity: number;
  coolantFlow: number;
  safetyThreshold: number;
}

export interface EnginePreset {
  id: string;
  name: string;
  config: Omit<EngineConfig, 'safetyThreshold'>;
}

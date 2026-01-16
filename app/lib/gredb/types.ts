export type ServerStatus = {
  read_only?: boolean;
  version?: string;
  rendering_enabled?: boolean;
  start_time?: number;
};

export type QueryTiming = {
  execution_time_ms?: number;
  total_time_ms?: number;
};

export type QueryField = {
  name: string;
  type?: string;
  is_array?: boolean;
};

export type QueryResult = {
  fields: QueryField[];
  results: Record<string, unknown>[];
  timing?: QueryTiming;
};

export type GredbConnectionConfig = {
  dbName: string;
  user: string;
  password: string;
};

export type GredbConnectionState = {
  connected: boolean;
  sessionId: string | null;
  serverStatus: ServerStatus | null;
  busy: boolean;
  error: string | null;
};

declare global {
  interface Window {
    MapdCon?: any;
  }
}

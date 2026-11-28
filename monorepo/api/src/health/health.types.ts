export enum HealthStatus {
  Ok = 'ok',
  Unavailable = 'unavailable',
}

export enum ComponentStatus {
  Up = 'up',
  Down = 'down',
}

export interface HealthCheckResponse {
  status: HealthStatus;
  api: ComponentStatus;
  database: ComponentStatus;
}


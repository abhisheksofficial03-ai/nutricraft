/**
 * Shared server/client API response contracts for NutriCraft Route Handlers.
 * Never include credentials, internal file paths, stack traces, or raw DB errors.
 */

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
  timestamp: string;
}

export interface ApiErrorResponse {
  ok: false;
  error: ApiErrorPayload;
  timestamp: string;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export type DatabaseHealthState =
  | "connected"
  | "unconfigured"
  | "unavailable";

export interface HealthCheckPayload {
  service: "nutricraft";
  status: "ok" | "degraded";
  environment: string;
  database: {
    configured: boolean;
    status: DatabaseHealthState;
    message: string;
  };
}

import { NextResponse } from "next/server";
import type { ApiErrorPayload, ApiErrorResponse, ApiSuccessResponse } from "@/types/api";

export function apiSuccess<T>(data: T, status = 200) {
  const body: ApiSuccessResponse<T> = {
    ok: true,
    data,
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export function apiError(error: ApiErrorPayload, status = 500) {
  const body: ApiErrorResponse = {
    ok: false,
    error,
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

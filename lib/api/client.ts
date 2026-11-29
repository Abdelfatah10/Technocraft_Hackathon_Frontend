import { z } from "zod";
import type { ApiErrorDetail, ApiResponse } from "@/types/api";

const responseSchema = z.object({
  success: z.boolean(),
  data: z.unknown(),
  code: z.string(),
  message: z.string(),
  errors: z.array(
    z.object({
      field: z.string().optional(),
      code: z.string(),
    }),
  ).optional(),
});

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:9000/api/v1"
).replace(/\/+$/, "");

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: ApiErrorDetail[];

  constructor(
    message: string,
    code: string,
    status: number,
    details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

function buildUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

async function sendRequest(path: string, options: ApiRequestOptions = {}): Promise<Response> {
  const { body, headers: requestHeaders, ...requestOptions } = options;
  const headers = new Headers(requestHeaders);
  headers.set("Accept", "application/json");

  let encodedBody: BodyInit | undefined;
  if (body !== undefined) {
    if (typeof FormData !== "undefined" && body instanceof FormData) {
      encodedBody = body;
    } else {
      headers.set("Content-Type", "application/json");
      encodedBody = JSON.stringify(body);
    }
  }

  return fetch(buildUrl(path), {
    ...requestOptions,
    body: encodedBody,
    headers,
    credentials: "include",
  });
}

function sendMultipartWithUploadProgress(
  path: string,
  body: FormData,
  onUploadProgress: (progress: number) => void,
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", buildUrl(path));
    request.withCredentials = true;
    request.setRequestHeader("Accept", "application/json");
    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        onUploadProgress(Math.round((event.loaded / event.total) * 100));
      }
    });
    request.addEventListener("load", () => {
      if (request.status === 0) {
        reject(new ApiError("Unable to reach the server.", "NETWORK_ERROR", 0));
        return;
      }

      const headers = new Headers();
      const contentType = request.getResponseHeader("content-type");
      if (contentType) headers.set("Content-Type", contentType);
      resolve(new Response(request.responseText, {
        status: request.status,
        statusText: request.statusText,
        headers,
      }));
    });
    request.addEventListener("error", () => {
      reject(new ApiError("Unable to reach the server.", "NETWORK_ERROR", request.status));
    });
    request.addEventListener("abort", () => {
      reject(new ApiError("The request was aborted.", "REQUEST_ABORTED", request.status));
    });
    request.send(body);
  });
}

async function readResponse(response: Response): Promise<ApiResponse<unknown>> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      "The server returned an invalid JSON response.",
      "INVALID_API_RESPONSE",
      response.status,
    );
  }

  const parsed = responseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError(
      "The server returned an unexpected response.",
      "INVALID_API_RESPONSE",
      response.status,
    );
  }

  if (!response.ok || !parsed.data.success) {
    throw new ApiError(
      parsed.data.message,
      parsed.data.code,
      response.status,
      parsed.data.errors ?? [],
    );
  }

  return parsed.data as ApiResponse<unknown>;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiResponse<T>> {
  const response = await sendRequest(path, options);
  const result = await readResponse(response);
  return { ...result, data: result.data as T };
}

export async function apiRequestWithUploadProgress<T>(
  path: string,
  body: FormData,
  onUploadProgress: (progress: number) => void,
): Promise<ApiResponse<T>> {
  const response = await sendMultipartWithUploadProgress(path, body, onUploadProgress);
  const result = await readResponse(response);
  return { ...result, data: result.data as T };
}

export async function apiRequestBlob(
  path: string,
  options: ApiRequestOptions = {},
): Promise<Blob> {
  const response = await sendRequest(path, {
    ...options,
    headers: {
      Accept: "*/*",
      ...Object.fromEntries(new Headers(options.headers).entries()),
    },
  });

  if (!response.ok) {
    await readResponse(response);
  }
  return response.blob();
}

export function toQueryString(
  params: Record<string, string | number | undefined>,
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      query.set(key, String(value));
    }
  }
  const search = query.toString();
  return search ? `?${search}` : "";
}

"use client";

import { useEffect } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5171/api";

function postClientError(payload: { message: string; stack?: string; source?: string; component?: string }) {
  if (process.env.NODE_ENV === "development") {
    // Keep development console useful while still allowing explicit API error logs.
  }

  const body = JSON.stringify({
    message: payload.message.slice(0, 1000),
    stack: (payload.stack || "").slice(0, 3000),
    source: payload.source || "frontend",
    component: payload.component || "",
    url: typeof window !== "undefined" ? window.location.href : "",
  });

  if (navigator.sendBeacon) {
    navigator.sendBeacon(`${API_BASE_URL}/client-errors`, new Blob([body], { type: "application/json" }));
    return;
  }

  fetch(`${API_BASE_URL}/client-errors`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => undefined);
}

export function reportClientError(error: unknown, component = "") {
  if (error instanceof Error) {
    postClientError({ message: error.message, stack: error.stack, component });
    return;
  }

  postClientError({ message: typeof error === "string" ? error : JSON.stringify(error), component });
}

export function ClientErrorReporter() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      postClientError({
        message: event.message || "window.error",
        stack: event.error?.stack,
        source: "window.error",
        component: `${event.filename || ""}:${event.lineno || 0}:${event.colno || 0}`,
      });
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      postClientError({
        message: reason instanceof Error ? reason.message : String(reason || "unhandledrejection"),
        stack: reason instanceof Error ? reason.stack : "",
        source: "unhandledrejection",
      });
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);

  return null;
}

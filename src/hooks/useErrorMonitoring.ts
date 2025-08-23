import { useEffect } from "react";

interface ErrorInfo {
  message: string;
  stack?: string;
  componentStack?: string;
  timestamp: string;
  userAgent: string;
  url: string;
}

export function useErrorMonitoring() {
  useEffect(() => {
    // JavaScript エラーをキャッチ
    const handleError = (event: ErrorEvent) => {
      const errorInfo: ErrorInfo = {
        message: event.message,
        stack: event.error?.stack,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href,
      };

      console.error("🚨 JavaScript Error:", errorInfo);

      // 開発環境でのみ詳細表示
      if (process.env.NODE_ENV === "development") {
        console.group("Error Details");
        console.table(errorInfo);
        console.groupEnd();
      }

      // ここで外部サービス（Sentry等）に送信可能
      // reportError(errorInfo)
    };

    // Promise rejection をキャッチ
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const errorInfo: ErrorInfo = {
        message: `Unhandled Promise Rejection: ${event.reason}`,
        stack: event.reason?.stack,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href,
      };

      console.error("🚨 Unhandled Promise Rejection:", errorInfo);

      if (process.env.NODE_ENV === "development") {
        console.group("Promise Rejection Details");
        console.table(errorInfo);
        console.groupEnd();
      }
    };

    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection
      );
    };
  }, []);
}

// React Error Boundary 用のエラーレポート関数
export function reportReactError(
  error: Error,
  errorInfo: { componentStack?: string | null }
) {
  const errorData: ErrorInfo = {
    message: error.message,
    stack: error.stack,
    componentStack: errorInfo.componentStack ?? "",
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent,
    url: window.location.href,
  };

  console.error("🚨 React Error:", errorData);

  if (process.env.NODE_ENV === "development") {
    console.group("React Error Details");
    console.table(errorData);
    console.groupEnd();
  }
}

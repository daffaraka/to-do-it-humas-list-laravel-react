import axios from "axios";

export interface ParsedApiError {
  message: string;
  fieldErrors: Record<string, string>;
}

const toCamelCase = (key: string): string =>
  key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());

export function parseApiError(
  error: unknown,
  fallbackMessage = "Gagal menyimpan data. Silakan periksa kembali isian Anda.",
): ParsedApiError {
  if (!axios.isAxiosError(error)) {
    return {
      message: error instanceof Error && error.message ? error.message : fallbackMessage,
      fieldErrors: {},
    };
  }

  if (!error.response) {
    return {
      message: "Tidak dapat terhubung ke server. Periksa koneksi jaringan Anda.",
      fieldErrors: {},
    };
  }

  const data = error.response.data as
    | {
        message?: string;
        error?: string;
        errors?: Record<string, string[] | string>;
      }
    | undefined;

  const fieldErrors: Record<string, string> = {};
  if (data?.errors && typeof data.errors === "object") {
    for (const [rawKey, rawMessages] of Object.entries(data.errors)) {
      const firstMessage = Array.isArray(rawMessages)
        ? rawMessages[0]
        : typeof rawMessages === "string"
          ? rawMessages
          : "";
      if (!firstMessage) continue;

      const baseKey = rawKey.split(".")[0];
      fieldErrors[baseKey] = firstMessage;
      fieldErrors[toCamelCase(baseKey)] = firstMessage;
    }
  }

  const firstFieldError = Object.values(fieldErrors)[0];
  const rawMessage = data?.message || data?.error;
  const message =
    firstFieldError && Object.keys(fieldErrors).length > 0
      ? firstFieldError
      : rawMessage ||
        (error.response.status >= 500
          ? "Terjadi kesalahan pada server. Silakan coba lagi."
          : fallbackMessage);

  return { message, fieldErrors };
}

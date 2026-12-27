export const API_ERROR_CODES = [
  "UNAUTHORIZED",
  "NOT_FOUND",
  "VALIDATION",
  "USER_NOT_FOUND",
  "WRONG_PASSWORD",
  "INACTIVE_USER",
  "ACCOUNT_LOCKED",
  "DUPLICATE_EMAIL",
  "INVALID_CURRENT_PASSWORD",
  "INVALID_TOKEN",
  "DUPLICATE_TITLE",
  "DUPLICATE_KEY",
  "INVALID_TRANSITION",
  "PLAN_LIMIT",
  "NO_CAPACITY",
  "CARD_DECLINED",
  "STORAGE_FULL",
  "EMAIL_NOT_VERIFIED",
  "MFA_REQUIRED",
  "FEATURE_LOCKED",
  "IN_USE",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

/** Error thrown by the data layer. `code` is stable; `message` is for logs. */
export class ApiError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

export function isApiError(error: unknown, code?: ApiErrorCode): error is ApiError {
  return error instanceof ApiError && (code === undefined || error.code === code);
}

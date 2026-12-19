import { ApiResponse, ApiValidationError } from './index';

export const CONTACT_FIELD_LIMITS = {
  name: {
    min: 2,
    max: 120,
  },
  email: {
    min: 1,
    max: 254,
  },
  message: {
    min: 5,
    max: 2000,
  },
} as const;

export type ContactFieldName = 'name' | 'email' | 'message';

export interface ContactRequest {
  name: string;
  email: string;
  message: string;
}

export interface ContactResponseData {
  sent: boolean;
  sentAt: string;
}

export type ContactApiResponse = ApiResponse<ContactResponseData>;

export interface ContactFieldError extends ApiValidationError {
  field: ContactFieldName | string;
}

export type ContactErrorKind =
  | 'validation'
  | 'rate_limit'
  | 'unavailable'
  | 'server'
  | 'network'
  | 'unknown';

/**
 * Smart clipboard result types for intelligent content detection.
 */
type ClipboardSmartResult =
  | { type: 'otp'; value: string }
  | { type: 'url'; value: string }
  | { type: 'email'; value: string }
  | { type: 'json'; value: any }
  | { type: 'html'; value: string }
  | { type: 'text'; value: string }
  | { type: 'image'; blob: Blob }
  | { type: 'file'; file: File };

/**
 * Copy interception handler type.
 *
 * Returned values allow preventing default copy behavior and/or overriding
 * the clipboard content.
 */
type CopyInterceptHandler = (params: {
  event: ClipboardEvent;
  selection: string;
  target: HTMLElement | null;
}) => {
  prevent?: boolean;
  overrideText?: string;
  overrideHTML?: string;
};

/**
 * Paste interception handler type.
 *
 * Returned values allow preventing default paste behavior and/or overriding
 * the inserted content as text or HTML.
 */
type PasteInterceptHandler = (params: {
  event: ClipboardEvent;
  plainText: string;
  html?: string;
  target: HTMLElement | null;
}) => {
  prevent?: boolean;
  overrideText?: string;
  overrideHTML?: string;
};

/**
 * Clipboard format support check result.
 */
interface ClipboardFormatSupport {
  read: boolean;
  write: boolean;
}

/**
 * Legacy options for a removed feature (copyWithFeedback).
 * Retained for backward-compatibility of type imports.
 */
interface CopyFeedbackOptions {
  showToast?: boolean;
  toastDuration?: number;
  toastMessage?: string;
  playSound?: boolean;
  soundUrl?: string;
}

/**
 * Formatted text style options.
 */
interface FormattedTextStyle {
  bold?: boolean;
  italic?: boolean;
  color?: string;
  fontSize?: string;
  fontFamily?: string;
}

/**
 * Base clipboard error class with a stable `code` field.
 */
class ClipboardError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = 'ClipboardError';
  }
}

/**
 * Clipboard permission error.
 */
class ClipboardPermissionError extends ClipboardError {
  constructor(message: string = 'Clipboard permission denied') {
    super(message, 'PERMISSION_DENIED');
    this.name = 'ClipboardPermissionError';
  }
}

/**
 * Clipboard unsupported error.
 */
class ClipboardUnsupportedError extends ClipboardError {
  constructor(message: string = 'Clipboard API not supported') {
    super(message, 'UNSUPPORTED');
    this.name = 'ClipboardUnsupportedError';
  }
}

/**
 * Clipboard format error.
 */
class ClipboardFormatError extends ClipboardError {
  constructor(message: string = 'Unsupported clipboard format') {
    super(message, 'FORMAT_ERROR');
    this.name = 'ClipboardFormatError';
  }
}

// Export all types and classes at the end
export {
  ClipboardSmartResult,
  CopyInterceptHandler,
  PasteInterceptHandler,
  ClipboardFormatSupport,
  CopyFeedbackOptions,
  FormattedTextStyle,
  ClipboardError,
  ClipboardPermissionError,
  ClipboardUnsupportedError,
  ClipboardFormatError
}; 
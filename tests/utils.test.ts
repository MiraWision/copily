import {
  supportsClipboardAPI,
  supportsFormat,
  getClipboardFormats,
  sanitizeHTML,
  isURL,
  isEmail,
  isOTP,
  isJSON,
  imageToBlob,
  createTemporaryElement,
  removeTemporaryElement,
  isSecureContext,
  requestClipboardPermission
} from '../src/utils';
import { ClipboardUnsupportedError, ClipboardPermissionError } from '../src/types';

describe('Utility Functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('supportsClipboardAPI', () => {
    it('should return true when clipboard API is available', () => {
      expect(supportsClipboardAPI()).toBe(true);
    });

    it('should return false when navigator is not available', () => {
      const originalNavigator = global.navigator;
      delete (global as any).navigator;

      expect(supportsClipboardAPI()).toBe(false);

      global.navigator = originalNavigator;
    });

    it('should return false when clipboard is not available', () => {
      const originalDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
      Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });

      expect(supportsClipboardAPI()).toBe(false);

      if (originalDescriptor) {
        Object.defineProperty(navigator, 'clipboard', originalDescriptor);
      }
    });
  });

  describe('supportsFormat', () => {
    it('should return true for supported formats', () => {
      expect(supportsFormat('text/plain')).toBe(true);
      expect(supportsFormat('text/html')).toBe(true);
      expect(supportsFormat('image/png')).toBe(true);
      expect(supportsFormat('application/json')).toBe(true);
    });

    it('should return false for unsupported formats', () => {
      expect(supportsFormat('unsupported/format')).toBe(false);
    });

    it('should return false when clipboard API is not available', () => {
      const originalDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
      Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });

      expect(supportsFormat('text/plain')).toBe(false);

      if (originalDescriptor) {
        Object.defineProperty(navigator, 'clipboard', originalDescriptor);
      }
    });
  });

  describe('getClipboardFormats', () => {
    it('should return available formats', async () => {
      const mockRead = jest.fn().mockResolvedValue([
        {
          types: ['text/plain', 'text/html']
        },
        {
          types: ['image/png']
        }
      ]);
      (navigator.clipboard as any).read = mockRead;

      const formats = await getClipboardFormats();

      expect(formats).toEqual(['text/plain', 'text/html', 'image/png']);
    });

    it('should return empty array when clipboard is empty', async () => {
      const mockRead = jest.fn().mockResolvedValue([]);
      (navigator.clipboard as any).read = mockRead;

      const formats = await getClipboardFormats();

      expect(formats).toEqual([]);
    });

    it('should throw ClipboardUnsupportedError when clipboard API is not available', async () => {
      const originalClipboard = navigator.clipboard;
      Object.defineProperty(navigator, 'clipboard', {
        value: undefined,
        writable: true,
        configurable: true,
      });

      await expect(getClipboardFormats()).rejects.toThrow(ClipboardUnsupportedError);

      Object.defineProperty(navigator, 'clipboard', {
        value: originalClipboard,
        writable: true,
        configurable: true,
      });
    });
  });

  describe('sanitizeHTML', () => {
    it('should remove script tags', () => {
      const input = '<script>alert("xss")</script><p>test</p>';
      const result = sanitizeHTML(input);

      expect(result).not.toContain('<script>');
      expect(result).toContain('<p>test</p>');
    });

    it('should remove iframe tags', () => {
      const input = '<iframe src="malicious.com"></iframe><p>test</p>';
      const result = sanitizeHTML(input);

      expect(result).not.toContain('<iframe>');
      expect(result).toContain('<p>test</p>');
    });

    it('should remove javascript: protocols', () => {
      const input = '<a href="javascript:alert(1)">link</a>';
      const result = sanitizeHTML(input);

      expect(result).not.toContain('javascript:');
    });

    it('should remove event handlers', () => {
      const input = '<div onclick="alert(1)" onmouseover="alert(2)">test</div>';
      const result = sanitizeHTML(input);

      expect(result).not.toContain('onclick');
      expect(result).not.toContain('onmouseover');
    });
  });

  describe('isURL', () => {
    it('should detect valid URLs', () => {
      expect(isURL('https://example.com')).toBe(true);
      expect(isURL('http://example.com')).toBe(true);
      expect(isURL('ftp://example.com')).toBe(true);
      expect(isURL('mailto:test@example.com')).toBe(true);
      expect(isURL('tel:+1234567890')).toBe(true);
    });

    it('should reject invalid URLs', () => {
      expect(isURL('not-a-url')).toBe(false);
      expect(isURL('ftp://')).toBe(false);
      expect(isURL('')).toBe(false);
    });
  });

  describe('isEmail', () => {
    it('should detect valid email addresses', () => {
      expect(isEmail('test@example.com')).toBe(true);
      expect(isEmail('user.name@domain.co.uk')).toBe(true);
      expect(isEmail('test+tag@example.com')).toBe(true);
    });

    it('should reject invalid email addresses', () => {
      expect(isEmail('not-an-email')).toBe(false);
      expect(isEmail('test@')).toBe(false);
      expect(isEmail('@example.com')).toBe(false);
      expect(isEmail('')).toBe(false);
    });

    it('should handle whitespace', () => {
      expect(isEmail('  test@example.com  ')).toBe(true);
    });
  });

  describe('isOTP', () => {
    it('should detect numeric OTP codes', () => {
      expect(isOTP('1234')).toBe(true);
      expect(isOTP('123456')).toBe(true);
      expect(isOTP('12345678')).toBe(true);
    });

    it('should detect alphanumeric OTP codes', () => {
      expect(isOTP('ABC123')).toBe(true);
      expect(isOTP('123ABC')).toBe(true);
    });

    it('should reject invalid OTP codes', () => {
      expect(isOTP('123')).toBe(false); // too short
      expect(isOTP('123456789')).toBe(false); // too long
      expect(isOTP('ABC12')).toBe(false); // too short
      expect(isOTP('ABC1234')).toBe(false); // too long
      expect(isOTP('ABC-123')).toBe(false); // contains special chars
    });

    it('should handle whitespace', () => {
      expect(isOTP('  123456  ')).toBe(true);
    });
  });

  describe('isJSON', () => {
    it('should detect valid JSON', () => {
      expect(isJSON('{"name": "test"}')).toBe(true);
      expect(isJSON('[1, 2, 3]')).toBe(true);
      expect(isJSON('"string"')).toBe(true);
      expect(isJSON('123')).toBe(true);
    });

    it('should reject invalid JSON', () => {
      expect(isJSON('not json')).toBe(false);
      expect(isJSON('{"name": test}')).toBe(false); // missing quotes
      expect(isJSON('')).toBe(false);
    });
  });

  describe('imageToBlob', () => {
    it('should convert image URL to blob', async () => {
      const mockBlob = new Blob(['image data'], { type: 'image/jpeg' });
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        blob: jest.fn().mockResolvedValue(mockBlob)
      });

      const result = await imageToBlob('https://example.com/image.jpg');

      expect(result).toBeInstanceOf(Blob);
      expect(result.type).toBe('image/jpeg');
    });

    it('should throw error when image fetch fails', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false
      });

      await expect(imageToBlob('https://example.com/image.jpg')).rejects.toThrow('Failed to fetch image');
    });

    it('should convert HTMLImageElement to blob', async () => {
      const mockImage = document.createElement('img');
      Object.defineProperty(mockImage, 'naturalWidth', { value: 100 });
      Object.defineProperty(mockImage, 'naturalHeight', { value: 100 });

      const result = await imageToBlob(mockImage);

      expect(result).toBeInstanceOf(Blob);
    });
  });

  describe('createTemporaryElement', () => {
    it('should create a textarea element with correct styles', () => {
      const element = createTemporaryElement();

      expect(element.tagName).toBe('TEXTAREA');
      expect(element.style.position).toBe('fixed');
      expect(element.style.left).toBe('-999999px');
      expect(element.style.top).toBe('-999999px');
      expect(element.style.opacity).toBe('0');
      expect(element.parentNode).toBe(document.body);
    });
  });

  describe('removeTemporaryElement', () => {
    it('should remove element from DOM', () => {
      const element = createTemporaryElement();
      const parent = element.parentNode;

      removeTemporaryElement(element);

      expect(element.parentNode).toBeNull();
      expect(parent?.contains(element)).toBe(false);
    });

    it('should handle element without parent', () => {
      const element = document.createElement('textarea');
      
      expect(() => removeTemporaryElement(element)).not.toThrow();
    });
  });

  describe('isSecureContext', () => {
    it('should return true when window.isSecureContext is true', () => {
      Object.defineProperty(window, 'isSecureContext', { get: () => true, configurable: true });
      expect(isSecureContext()).toBe(true);
    });

    it('should return false when window.isSecureContext is false and protocol is not https', () => {
      Object.defineProperty(window, 'isSecureContext', { get: () => false, configurable: true });
      expect(isSecureContext()).toBe(false);
    });
  });

  describe('requestClipboardPermission', () => {
    it('should throw ClipboardUnsupportedError when clipboard API is not available', async () => {
      delete (navigator as any).clipboard;

      await expect(requestClipboardPermission()).rejects.toThrow(ClipboardUnsupportedError);
    });

    it('should throw ClipboardPermissionError when not in secure context', async () => {
      Object.defineProperty(window, 'isSecureContext', { get: () => false, configurable: true });
      await expect(requestClipboardPermission()).rejects.toThrow(ClipboardPermissionError);
    });

    it('should return true when permission is granted', async () => {
      Object.defineProperty(window, 'isSecureContext', { get: () => true, configurable: true });
      const mockReadText = jest.fn().mockResolvedValue('test');
      (navigator as any).clipboard.readText = mockReadText;
      const result = await requestClipboardPermission();
      expect(result).toBe(true);
    });

    it('should throw ClipboardPermissionError when permission is denied', async () => {
      const mockReadText = jest.fn().mockRejectedValue(new Error('Permission denied'));
      (navigator as any).clipboard.readText = mockReadText;
      await expect(requestClipboardPermission()).rejects.toThrow(ClipboardPermissionError);
    });
  });
}); 
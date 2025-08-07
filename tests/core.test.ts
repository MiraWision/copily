import {
  copyText,
  pasteText,
  copyHTML,
  pasteHTML,
  copyJSON,
  pasteJSON,
  copyImage,
  pasteImage,
  copyFile,
  pasteFile,
  clearClipboard,
  fallbackCopyText
} from '../src/core';
import {
  ClipboardUnsupportedError,
  ClipboardPermissionError,
  ClipboardFormatError
} from '../src/types';

describe('Core Clipboard Functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('copyText', () => {
    it('should copy text to clipboard successfully', async () => {
      const mockWriteText = jest.fn().mockResolvedValue(undefined);
      (navigator.clipboard as any).writeText = mockWriteText;

      await copyText('test text');

      expect(mockWriteText).toHaveBeenCalledWith('test text');
    });

    it('should throw ClipboardUnsupportedError when clipboard API is not available', async () => {
      const originalClipboard = navigator.clipboard;
      Object.defineProperty(navigator, 'clipboard', {
        value: undefined,
        writable: true,
        configurable: true,
      });

      await expect(copyText('test')).rejects.toThrow(ClipboardUnsupportedError);

      Object.defineProperty(navigator, 'clipboard', {
        value: originalClipboard,
        writable: true,
        configurable: true,
      });
    });

    it('should throw ClipboardPermissionError when permission is denied', async () => {
      const mockWriteText = jest.fn().mockRejectedValue(new Error('Permission denied'));
      (navigator.clipboard as any).writeText = mockWriteText;

      await expect(copyText('test')).rejects.toThrow(ClipboardPermissionError);
    });
  });

  describe('pasteText', () => {
    it('should read text from clipboard successfully', async () => {
      const mockReadText = jest.fn().mockResolvedValue('pasted text');
      (navigator.clipboard as any).readText = mockReadText;

      const result = await pasteText();

      expect(result).toBe('pasted text');
      expect(mockReadText).toHaveBeenCalled();
    });

    it('should return empty string when clipboard is empty', async () => {
      const mockReadText = jest.fn().mockRejectedValue(new Error('Empty clipboard'));
      (navigator.clipboard as any).readText = mockReadText;

      const result = await pasteText();

      expect(result).toBe('');
    });

    it('should throw ClipboardUnsupportedError when clipboard API is not available', async () => {
      const originalClipboard = navigator.clipboard;
      Object.defineProperty(navigator, 'clipboard', {
        value: undefined,
        writable: true,
        configurable: true,
      });

      await expect(pasteText()).rejects.toThrow(ClipboardUnsupportedError);

      Object.defineProperty(navigator, 'clipboard', {
        value: originalClipboard,
        writable: true,
        configurable: true,
      });
    });
  });

  describe('copyHTML', () => {
    it('should copy HTML to clipboard successfully', async () => {
      const mockWrite = jest.fn().mockResolvedValue(undefined);
      (navigator.clipboard as any).write = mockWrite;

      await copyHTML('<p>test</p>');

      expect(mockWrite).toHaveBeenCalledWith([
        expect.objectContaining({
          types: ['text/html', 'text/plain']
        })
      ]);
    });

    it('should sanitize HTML content', async () => {
      const mockWrite = jest.fn().mockResolvedValue(undefined);
      (navigator.clipboard as any).write = mockWrite;

      await copyHTML('<script>alert("xss")</script><p>test</p>');

      const clipboardItem = mockWrite.mock.calls[0][0][0];
      const htmlBlob = await clipboardItem.getType('text/html');
      const htmlContent = await htmlBlob.text();

      expect(htmlContent).not.toContain('<script>');
      expect(htmlContent).toContain('<p>test</p>');
    });
  });

  describe('pasteHTML', () => {
    it('should read HTML from clipboard successfully', async () => {
      const mockRead = jest.fn().mockResolvedValue([
        {
          types: ['text/html', 'text/plain'],
          getType: jest.fn(async (type: string) => {
            if (type === 'text/html') return new Blob(['<p>test</p>'], { type: 'text/html' });
            if (type === 'text/plain') return new Blob(['test'], { type: 'text/plain' });
            throw new Error('unsupported');
          })
        }
      ]);
      (navigator.clipboard as any).read = mockRead;

      const result = await pasteHTML();

      expect(result).toBe('<p>test</p>');
    });

    it('should fallback to plain text when HTML is not available', async () => {
      const mockReadText = jest.fn().mockResolvedValue('plain text');
      (navigator.clipboard as any).readText = mockReadText;
      const mockRead = jest.fn().mockResolvedValue([
        {
          types: ['text/plain'],
          getType: jest.fn().mockResolvedValue(new Blob(['plain text'], { type: 'text/plain' }))
        }
      ]);
      (navigator.clipboard as any).read = mockRead;

      const result = await pasteHTML();

      expect(result).toBe('plain text');
    });
  });

  describe('copyJSON', () => {
    it('should copy JSON object to clipboard', async () => {
      const mockWriteText = jest.fn().mockResolvedValue(undefined);
      (navigator.clipboard as any).writeText = mockWriteText;

      const testObj = { name: 'test', value: 123 };
      await copyJSON(testObj);

      expect(mockWriteText).toHaveBeenCalledWith(JSON.stringify(testObj, null, 2));
    });
  });

  describe('pasteJSON', () => {
    it('should parse valid JSON from clipboard', async () => {
      const mockReadText = jest.fn().mockResolvedValue('{"name": "test", "value": 123}');
      (navigator.clipboard as any).readText = mockReadText;

      const result = await pasteJSON();

      expect(result).toEqual({ name: 'test', value: 123 });
    });

    it('should throw ClipboardFormatError for invalid JSON', async () => {
      const mockReadText = jest.fn().mockResolvedValue('invalid json');
      (navigator.clipboard as any).readText = mockReadText;

      await expect(pasteJSON()).rejects.toThrow(ClipboardFormatError);
    });
  });

  describe('copyImage', () => {
    it('should copy blob image to clipboard', async () => {
      const mockWrite = jest.fn().mockResolvedValue(undefined);
      (navigator.clipboard as any).write = mockWrite;

      const imageBlob = new Blob(['image data'], { type: 'image/png' });
      await copyImage(imageBlob);

      expect(mockWrite).toHaveBeenCalledWith([
        expect.objectContaining({
          types: ['image/png']
        })
      ]);
    });

    it('should copy image from URL', async () => {
      const mockWrite = jest.fn().mockResolvedValue(undefined);
      (navigator.clipboard as any).write = mockWrite;

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        blob: jest.fn().mockResolvedValue(new Blob(['image data'], { type: 'image/jpeg' }))
      });

      await copyImage('https://example.com/image.jpg');

      expect(mockWrite).toHaveBeenCalled();
    });
  });

  describe('pasteImage', () => {
    it('should read image from clipboard', async () => {
      const mockRead = jest.fn().mockResolvedValue([
        {
          types: ['image/png'],
          getType: jest.fn().mockResolvedValue(new Blob(['image data'], { type: 'image/png' }))
        }
      ]);
      (navigator.clipboard as any).read = mockRead;

      const result = await pasteImage();

      expect(result).toBeInstanceOf(Blob);
      expect(result?.type).toBe('image/png');
    });

    it('should return null when no image is available', async () => {
      const mockRead = jest.fn().mockResolvedValue([]);
      (navigator.clipboard as any).read = mockRead;

      const result = await pasteImage();

      expect(result).toBeNull();
    });
  });

  describe('copyFile', () => {
    it('should copy file to clipboard', async () => {
      const mockWrite = jest.fn().mockResolvedValue(undefined);
      (navigator.clipboard as any).write = mockWrite;

      const file = new File(['file data'], 'test.txt', { type: 'text/plain' });
      await copyFile(file);

      expect(mockWrite).toHaveBeenCalledWith([
        expect.objectContaining({
          types: ['text/plain']
        })
      ]);
    });
  });

  describe('pasteFile', () => {
    it('should read file from clipboard', async () => {
      const mockRead = jest.fn().mockResolvedValue([
        {
          types: ['text/plain'],
          getType: jest.fn().mockResolvedValue(new Blob(['file data'], { type: 'text/plain' }))
        }
      ]);
      (navigator.clipboard as any).read = mockRead;

      const result = await pasteFile();

      expect(result).toBeInstanceOf(File);
      expect(result?.name).toBe('clipboard-file');
    });
  });

  describe('clearClipboard', () => {
    it('should clear clipboard content', async () => {
      const mockWrite = jest.fn().mockResolvedValue(undefined);
      (navigator.clipboard as any).write = mockWrite;

      await clearClipboard();

      expect(mockWrite).toHaveBeenCalledWith([
        expect.objectContaining({
          types: ['text/plain']
        })
      ]);
    });
  });

  describe('fallbackCopyText', () => {
    it('should use document.execCommand for copying', () => {
      const mockExecCommand = jest.fn().mockReturnValue(true);
      (document.execCommand as jest.Mock) = mockExecCommand;

      fallbackCopyText('test text');

      expect(mockExecCommand).toHaveBeenCalledWith('copy');
    });

    it('should throw error when execCommand fails', () => {
      const mockExecCommand = jest.fn().mockReturnValue(false);
      (document.execCommand as jest.Mock) = mockExecCommand;

      expect(() => fallbackCopyText('test text')).toThrow('execCommand copy failed');
    });
  });
}); 
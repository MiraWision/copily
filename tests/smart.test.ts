import {
  pasteSmart,
  interceptCopy,
  interceptPaste,
  listenPaste,
} from '../src/advanced';
// Remove unused import

describe('Smart Detection Functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('pasteSmart', () => {
    it('should detect OTP codes', async () => {
      const mockReadText = jest.fn().mockResolvedValue('123456');
      (navigator.clipboard as any).readText = mockReadText;
      (navigator.clipboard as any).read = jest.fn().mockResolvedValue([]);

      const results = await pasteSmart();

      expect(results).toContainEqual({ type: 'otp', value: '123456' });
    });

    it('should detect URLs', async () => {
      const mockReadText = jest.fn().mockResolvedValue('https://example.com');
      (navigator.clipboard as any).readText = mockReadText;
      (navigator.clipboard as any).read = jest.fn().mockResolvedValue([]);

      const results = await pasteSmart();

      expect(results).toContainEqual({ type: 'url', value: 'https://example.com' });
    });

    it('should detect email addresses', async () => {
      const mockReadText = jest.fn().mockResolvedValue('test@example.com');
      (navigator.clipboard as any).readText = mockReadText;
      (navigator.clipboard as any).read = jest.fn().mockResolvedValue([]);

      const results = await pasteSmart();

      expect(results).toContainEqual({ type: 'email', value: 'test@example.com' });
    });

    it('should detect JSON content', async () => {
      const mockReadText = jest.fn().mockResolvedValue('{"name": "test"}');
      (navigator.clipboard as any).readText = mockReadText;
      (navigator.clipboard as any).read = jest.fn().mockResolvedValue([]);

      const results = await pasteSmart();

      expect(results).toContainEqual({ type: 'json', value: { name: 'test' } });
    });

    it('should detect HTML content', async () => {
      const mockReadText = jest.fn().mockResolvedValue('plain text');
      const mockRead = jest.fn().mockResolvedValue([
        {
          types: ['text/html', 'text/plain'],
          getType: jest.fn(async (type: string) => {
            if (type === 'text/html') return new Blob(['<p>html content</p>'], { type: 'text/html' });
            if (type === 'text/plain') return new Blob(['plain text'], { type: 'text/plain' });
            throw new Error('unsupported');
          })
        }
      ]);
      (navigator.clipboard as any).readText = mockReadText;
      (navigator.clipboard as any).read = mockRead;

      const results = await pasteSmart();

      expect(results).toContainEqual({ type: 'html', value: '<p>html content</p>' });
    });

    it('should detect images', async () => {
      const mockReadText = jest.fn().mockResolvedValue('');
      const mockRead = jest.fn().mockResolvedValue([
        {
          types: ['image/png'],
          getType: jest.fn().mockResolvedValue(new Blob(['image data'], { type: 'image/png' }))
        }
      ]);
      (navigator.clipboard as any).readText = mockReadText;
      (navigator.clipboard as any).read = mockRead;

      const results = await pasteSmart();

      expect(results).toContainEqual({ 
        type: 'image', 
        blob: expect.any(Blob) 
      });
    });

    it('should detect files', async () => {
      const mockReadText = jest.fn().mockResolvedValue('');
      const mockRead = jest.fn().mockResolvedValue([
        {
          types: ['text/plain'],
          getType: jest.fn().mockResolvedValue(new Blob(['file data'], { type: 'text/plain' }))
        }
      ]);
      (navigator.clipboard as any).readText = mockReadText;
      (navigator.clipboard as any).read = mockRead;

      const results = await pasteSmart();

      expect(results).toContainEqual({ 
        type: 'file', 
        file: expect.any(File) 
      });
    });

    it('should return empty array on error', async () => {
      (navigator.clipboard as any).readText = jest.fn().mockRejectedValue(new Error('Permission denied'));
      (navigator.clipboard as any).read = jest.fn().mockRejectedValue(new Error('Permission denied'));

      const results = await pasteSmart();

      expect(results).toEqual([]);
    });
  });

  describe('interceptCopy', () => {
    it('should intercept copy events', () => {
      const handler = jest.fn().mockReturnValue({ prevent: false });
      const cleanup = interceptCopy(handler);

      const event = new ClipboardEvent('copy');
      document.dispatchEvent(event);

      expect(handler).toHaveBeenCalled();

      cleanup();
    });

    it('should prevent copy when handler returns prevent: true', () => {
      const handler = jest.fn().mockReturnValue({ prevent: true });
      const cleanup = interceptCopy(handler);

      const event = new ClipboardEvent('copy');
      const preventDefaultSpy = jest.spyOn(event, 'preventDefault');
      
      document.dispatchEvent(event);

      expect(preventDefaultSpy).toHaveBeenCalled();

      cleanup();
    });

    it('should override clipboard data when handler returns override values', () => {
      const handler = jest.fn().mockReturnValue({ 
        overrideText: 'overridden text',
        overrideHTML: '<p>overridden html</p>'
      });
      const cleanup = interceptCopy(handler);

      const event = new ClipboardEvent('copy');
      const preventDefaultSpy = jest.spyOn(event, 'preventDefault');
      const setDataSpy = jest.spyOn(event.clipboardData!, 'setData');
      
      document.dispatchEvent(event);

      expect(preventDefaultSpy).toHaveBeenCalled();
      expect(setDataSpy).toHaveBeenCalledWith('text/plain', 'overridden text');
      expect(setDataSpy).toHaveBeenCalledWith('text/html', '<p>overridden html</p>');

      cleanup();
    });
  });

  describe('listenPaste', () => {
    it('should listen to paste events and call callback with smart results', async () => {
      const callback = jest.fn();
      const mockReadText = jest.fn().mockResolvedValue('test text');
      (navigator.clipboard as any).readText = mockReadText;
      (navigator.clipboard as any).read = jest.fn().mockResolvedValue([]);

      const cleanup = listenPaste(callback);

      const event = new ClipboardEvent('paste');
      document.dispatchEvent(event);

      // Wait for async operation
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(callback).toHaveBeenCalledWith([
        { type: 'text', value: 'test text' }
      ]);

      cleanup();
    });

    it('should call callback with empty array on error', async () => {
      const callback = jest.fn();
      (navigator.clipboard as any).readText = jest.fn().mockRejectedValue(new Error('Permission denied'));

      const cleanup = listenPaste(callback);

      const event = new ClipboardEvent('paste');
      document.dispatchEvent(event);

      // Wait for async operation
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(callback).toHaveBeenCalledWith([]);

      cleanup();
    });
  });

  describe('interceptPaste', () => {
    it('should intercept paste and override text', () => {
      const handler = jest.fn().mockReturnValue({ overrideText: 'OVERRIDE' });
      const cleanup = interceptPaste(handler);

      const event = new ClipboardEvent('paste');
      document.dispatchEvent(event);

      expect(handler).toHaveBeenCalled();
      cleanup();
    });
  });
}); 
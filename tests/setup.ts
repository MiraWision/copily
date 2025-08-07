// Mock clipboard API for testing
Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: jest.fn().mockResolvedValue(undefined),
    readText: jest.fn().mockResolvedValue(''),
    write: jest.fn().mockResolvedValue(undefined),
    read: jest.fn().mockResolvedValue([]),
  },
  writable: true,
  configurable: true,
});

// Mock ClipboardItem
class MockClipboardItem {
  private store: Record<string, Blob>;
  types: string[];

  constructor(items: Record<string, Blob>) {
    this.store = { ...items };
    this.types = Object.keys(items);
  }

  async getType(type: string): Promise<Blob> {
    const blob = this.store[type];
    if (!blob) throw new Error(`Type not found: ${type}`);
    return blob;
  }
}

Object.defineProperty(global, 'ClipboardItem', {
  value: MockClipboardItem,
  writable: true,
  configurable: true,
});

// Polyfill Blob.prototype.text for environments lacking it
if (!(Blob as any).prototype.text) {
  (Blob as any).prototype.text = function (this: Blob): Promise<string> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(this);
    });
  } as any;
}

// Reset clipboard mocks before each test to avoid cross-test pollution
beforeEach(() => {
  Object.defineProperty(navigator, 'clipboard', {
    value: {
      writeText: jest.fn().mockResolvedValue(undefined),
      readText: jest.fn().mockResolvedValue(''),
      write: jest.fn().mockResolvedValue(undefined),
      read: jest.fn().mockResolvedValue([]),
    },
    writable: true,
    configurable: true,
  });
});

// Mock DataTransfer
global.DataTransfer = class DataTransfer {
  private data: Map<string, string> = new Map();
  
  setData(format: string, data: string): void {
    this.data.set(format, data);
  }
  
  getData(format: string): string {
    return this.data.get(format) || '';
  }
  
  clearData(): void {
    this.data.clear();
  }
} as any;

// Mock ClipboardEvent
global.ClipboardEvent = class ClipboardEvent extends Event {
  clipboardData: DataTransfer | null = null;
  
  constructor(type: string, init?: ClipboardEventInit) {
    super(type, init);
    this.clipboardData = new DataTransfer();
  }
} as any;

// Mock document.execCommand
Object.defineProperty(document, 'execCommand', {
  value: jest.fn(),
  writable: true,
});

// Mock window.getSelection
Object.defineProperty(window, 'getSelection', {
  value: jest.fn(() => ({
    toString: jest.fn(() => ''),
  })),
  writable: true,
});

// Mock fetch for image loading tests
global.fetch = jest.fn();

// Mock Audio constructor
global.Audio = jest.fn().mockImplementation(() => ({
  play: jest.fn().mockResolvedValue(undefined),
  volume: 0.5,
}));

// Mock canvas and context
HTMLCanvasElement.prototype.getContext = jest.fn(() => ({
  drawImage: jest.fn(),
} as any));

HTMLCanvasElement.prototype.toBlob = jest.fn((callback) => {
  callback(new Blob(['test'], { type: 'image/png' }));
});

// Mock createElement for temporary elements
const originalCreateElement = document.createElement;
document.createElement = jest.fn((tagName) => {
  const element = originalCreateElement.call(document, tagName);
  
  if (tagName === 'textarea') {
    Object.defineProperty(element, 'value', {
      value: '',
      writable: true,
    });
    (element as any).select = jest.fn();
    (element as any).setSelectionRange = jest.fn();
  }
  
  return element;
}); 
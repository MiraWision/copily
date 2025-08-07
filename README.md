# 📋 Copily - Clipboard Tools

A comprehensive clipboard manipulation library for TypeScript, providing functionalities for copying/pasting text, HTML, JSON, images, files, and smart content detection.

## ✨ Features

- **Basic Copy & Paste**: Text, HTML, JSON, images, and files
- **Smart Detection**: Intelligently detect clipboard content types (OTP, URL, email, JSON, etc.)
- **Copy Interception**: Intercept and modify copy events
- **Event Listeners**: Listen to paste events with smart detection
- **Visual Feedback**: Copy with toast notifications and sound effects
- **Format Support**: Check clipboard format support and compatibility
- **Security**: HTML sanitization and secure context validation
- **Fallbacks**: Legacy support for older browsers

## 🚀 Installation

```bash
npm install @mirawision/copily
```

## 📖 Quick Start

```typescript
import { 
  copyText, 
  pasteText, 
  copyWithFeedback,
  pasteSmart 
} from '@mirawision/copily';

// Copy text with visual feedback
await copyWithFeedback('Hello World!');

// Smart paste detection
const results = await pasteSmart();
// Returns: [{ type: 'text', value: 'Hello World!' }]
```

## 🔧 API Reference

### ✂️ Basic Copy & Paste

#### `copyText(text: string): Promise<void>`
Copies plain text to clipboard.

```typescript
await copyText('Hello World!');
```

#### `pasteText(): Promise<string>`
Reads plain text from clipboard.

```typescript
const text = await pasteText();
console.log(text); // "Hello World!"
```

#### `copyHTML(html: string): Promise<void>`
Copies HTML content with fallback plain text.

```typescript
await copyHTML('<p>Hello <strong>World</strong>!</p>');
```

#### `pasteHTML(): Promise<string>`
Reads HTML content from clipboard.

```typescript
const html = await pasteHTML();
console.log(html); // "<p>Hello <strong>World</strong>!</p>"
```

#### `copyJSON(obj: object): Promise<void>`
Serializes object to JSON and copies to clipboard.

```typescript
await copyJSON({ name: 'John', age: 30 });
```

#### `pasteJSON(): Promise<object>`
Parses clipboard content as JSON.

```typescript
const data = await pasteJSON();
console.log(data); // { name: 'John', age: 30 }
```

### 📦 Files & Images

#### `copyImage(image: Blob | HTMLImageElement | string): Promise<void>`
Copies image to clipboard from blob, element, or URL.

```typescript
// From blob
const imageBlob = new Blob(['image data'], { type: 'image/png' });
await copyImage(imageBlob);

// From URL
await copyImage('https://example.com/image.jpg');

// From HTML element
const img = document.querySelector('img');
await copyImage(img);
```

#### `pasteImage(): Promise<Blob | null>`
Reads image from clipboard.

```typescript
const imageBlob = await pasteImage();
if (imageBlob) {
  const url = URL.createObjectURL(imageBlob);
  // Use the image URL
}
```

#### `copyFile(file: File | Blob): Promise<void>`
Copies file to clipboard.

```typescript
const file = new File(['file content'], 'document.txt', { type: 'text/plain' });
await copyFile(file);
```

#### `pasteFile(): Promise<File | null>`
Reads file from clipboard.

```typescript
const file = await pasteFile();
if (file) {
  console.log(file.name); // "clipboard-file"
}
```

### 🧠 Smart Detection

#### `pasteSmart(): Promise<ClipboardSmartResult[]>`
Intelligently detects clipboard content and returns structured results.

```typescript
const results = await pasteSmart();

// Results can include:
// { type: 'otp', value: '123456' }
// { type: 'url', value: 'https://example.com' }
// { type: 'email', value: 'user@example.com' }
// { type: 'json', value: { name: 'John' } }
// { type: 'html', value: '<p>content</p>' }
// { type: 'text', value: 'plain text' }
// { type: 'image', blob: Blob }
// { type: 'file', file: File }
```

### 🎧 Clipboard Event Utilities

#### `interceptCopy(handler: CopyInterceptHandler): () => void`
Intercepts copy events on the page.

```typescript
const cleanup = interceptCopy(({ event, selection, target }) => {
  // Block copying from private elements
  if (target?.classList.contains('private')) {
    return { prevent: true };
  }
  
  // Add attribution
  return {
    overrideText: `${selection}\n\nCopied from mysite.com`,
    overrideHTML: `${selection}<br><br><em>Copied from mysite.com</em>`
  };
});

// Cleanup when done
cleanup();
```

#### `listenPaste(callback: (data: ClipboardSmartResult[]) => void): () => void`
Listens to paste events with smart detection.

```typescript
const cleanup = listenPaste((results) => {
  results.forEach(result => {
    switch (result.type) {
      case 'otp':
        console.log('OTP detected:', result.value);
        break;
      case 'url':
        console.log('URL detected:', result.value);
        break;
      case 'email':
        console.log('Email detected:', result.value);
        break;
    }
  });
});

// Cleanup when done
cleanup();
```

### ⚙️ Support & Diagnostics

#### `supportsClipboardAPI(): boolean`
Checks if clipboard API is available.

```typescript
if (supportsClipboardAPI()) {
  // Use modern clipboard API
} else {
  // Use fallback methods
}
```

#### `getClipboardFormats(): Promise<string[]>`
Returns available clipboard formats.

```typescript
const formats = await getClipboardFormats();
console.log(formats); // ['text/plain', 'text/html', 'image/png']
```

#### `supportsFormat(format: string): boolean`
Checks if specific format is supported.

```typescript
if (supportsFormat('image/png')) {
  // Can handle PNG images
}
```

### 🧼 Extras & Fallbacks

#### `clearClipboard(): Promise<void>`
Clears clipboard content.

```typescript
await clearClipboard();
```

#### `fallbackCopyText(text: string): void`
Legacy copy using `document.execCommand`.

```typescript
try {
  await copyText('Hello');
} catch {
  fallbackCopyText('Hello');
}
```

#### `copyWithFeedback(text: string, options?: CopyFeedbackOptions): Promise<void>`
Copies text with visual feedback.

```typescript
await copyWithFeedback('Copied!', {
  showToast: true,
  toastMessage: 'Text copied to clipboard!',
  playSound: true,
  soundUrl: '/sounds/copy.mp3'
});
```

#### `copyFormattedText(text: string, style: FormattedTextStyle): Promise<void>`
Copies formatted text with styling.

```typescript
await copyFormattedText('Important text', {
  bold: true,
  color: 'red',
  fontSize: '16px'
});
```

## 🔒 Security & Permissions

### Secure Context Requirement
The clipboard API requires a secure context (HTTPS). The library automatically checks this:

```typescript
import { isSecureContext } from '@mirawision/copily';

if (!isSecureContext()) {
  console.warn('Clipboard API requires HTTPS');
}
```

### Permission Handling
The library handles clipboard permissions gracefully:

```typescript
import { requestClipboardPermission } from '@mirawision/copily';

try {
  await requestClipboardPermission();
  // Clipboard access granted
} catch (error) {
  // Handle permission denied
}
```

### HTML Sanitization
HTML content is automatically sanitized to prevent XSS:

```typescript
// This will be sanitized automatically
await copyHTML('<script>alert("xss")</script><p>Safe content</p>');
// Result: <p>Safe content</p>
```

## 🧪 Testing

```bash
npm test
```

The library includes comprehensive tests for all functionality.

## 📦 Browser Support

- **Modern Browsers**: Full support with Clipboard API
- **Older Browsers**: Fallback support with `document.execCommand`
- **Mobile**: Limited support (varies by platform)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

## 🆘 Error Handling

The library provides specific error types for different scenarios:

```typescript
import { 
  ClipboardError,
  ClipboardPermissionError,
  ClipboardUnsupportedError,
  ClipboardFormatError 
} from '@mirawision/copily';

try {
  await copyText('Hello');
} catch (error) {
  if (error instanceof ClipboardPermissionError) {
    // Handle permission denied
  } else if (error instanceof ClipboardUnsupportedError) {
    // Handle unsupported browser
  } else if (error instanceof ClipboardFormatError) {
    // Handle format errors
  }
}
```

## 🎯 Use Cases

### Copy with Attribution
```typescript
interceptCopy(({ selection }) => ({
  overrideText: `${selection}\n\nCopied from mysite.com`,
  overrideHTML: `${selection}<br><br><em>Copied from mysite.com</em>`
}));
```

### OTP Code Detection
```typescript
listenPaste((results) => {
  const otp = results.find(r => r.type === 'otp');
  if (otp) {
    // Auto-fill OTP input
    document.getElementById('otp-input').value = otp.value;
  }
});
```

### Rich Text Copy
```typescript
await copyFormattedText('Important notice', {
  bold: true,
  color: '#ff0000',
  fontSize: '18px'
});
```

### Image Processing
```typescript
const imageBlob = await pasteImage();
if (imageBlob) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const img = new Image();
  img.onload = () => {
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);
    // Process the image
  };
  img.src = URL.createObjectURL(imageBlob);
}
``` 
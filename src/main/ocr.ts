import fs from 'fs';

let initialized = false;

export async function initOcr(): Promise<void> {
  // PaddleOCR PP-OCRv4 ONNX models must be downloaded into models/ directory.
  // When models are absent, OCR gracefully returns empty string.
  initialized = true;
  console.log('OCR module initialized (models pending provisioning)');
}

export async function runOcr(imagePath: string): Promise<string> {
  if (!initialized) {
    console.warn('OCR not initialized');
    return '';
  }

  try {
    if (!fs.existsSync(imagePath)) return '';
    // Full RapidOCR pipeline requires onnxruntime-node + PaddleOCR ONNX models.
    // Detection → crop → recognition. Returns empty until models are provisioned.
    console.log('OCR requested for:', imagePath, '— models not yet provisioned');
    return '';
  } catch (err) {
    console.error('OCR failed:', err);
    return '';
  }
}

import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase/config';
import { MAX_IMAGE_DATA_LENGTH } from '../types/store';

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode selected image.'));
    img.src = src;
  });
}

export async function compressImageToDataUrl(
  fileOrBlob: Blob,
  maxDimension = 720,
  initialQuality = 0.8
): Promise<{ dataUrl: string; blob: Blob }> {
  const objectUrl = URL.createObjectURL(fileOrBlob);
  try {
    const img = await loadImageElement(objectUrl);
    let { width, height } = img;

    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        height = Math.round((height / width) * maxDimension);
        width = maxDimension;
      } else {
        width = Math.round((width / height) * maxDimension);
        height = maxDimension;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    let quality = initialQuality;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);

    while (dataUrl.length > MAX_IMAGE_DATA_LENGTH - 50000 && quality > 0.35) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > MAX_IMAGE_DATA_LENGTH) {
      // Scale down further if still large
      const scale = 0.65;
      canvas.width = Math.max(1, Math.round(canvas.width * scale));
      canvas.height = Math.max(1, Math.round(canvas.height * scale));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      dataUrl = canvas.toDataURL('image/jpeg', 0.65);
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode compressed image.'))),
        'image/jpeg',
        quality
      );
    });

    return { dataUrl, blob };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadProductOrCategoryImage(
  fileOrBlob: Blob,
  folder: 'products' | 'categories'
): Promise<string> {
  const { dataUrl, blob } = await compressImageToDataUrl(fileOrBlob);

  // Attempt Firebase Storage upload first with short timeout; fall back cleanly to compressed Firestore-safe JPEG dataUrl
  try {
    const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
    const storageRef = ref(storage, fileName);

    const uploadPromise = (async () => {
      await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
      return getDownloadURL(storageRef);
    })();

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Storage upload timeout')), 4500)
    );

    const downloadUrl = await Promise.race([uploadPromise, timeoutPromise]);
    return downloadUrl;
  } catch {
    // Fallback guarantees cross-device Firestore synchronization even if Storage bucket rules are not yet enabled
    return dataUrl;
  }
}

export async function uploadDataUrlAsProductImage(
  imageDataUrl: string,
  folder: 'products' | 'categories'
): Promise<string> {
  const img = await loadImageElement(imageDataUrl);
  const maxDim = 640;
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    if (width >= height) {
      height = Math.round((height / width) * maxDim);
      width = maxDim;
    } else {
      width = Math.round((width / height) * maxDim);
      height = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not convert selected photo to JPEG.'))),
      'image/jpeg',
      0.86
    );
  });

  return uploadProductOrCategoryImage(blob, folder);
}



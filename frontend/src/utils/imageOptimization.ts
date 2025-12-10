import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';

interface ImageCompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
}

interface CompressedImage {
  file: File;
  preview: string;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
}

const DEFAULT_OPTIONS: ImageCompressionOptions = {
  maxWidth: 1920,
  maxHeight: 1080,
  quality: 0.85,
  mimeType: 'image/jpeg'
};

export const useImageCompression = () => {
  const [isCompressing, setIsCompressing] = useState(false);
  const [progress, setProgress] = useState(0);

  const compressImage = useCallback(async (
    file: File,
    options: ImageCompressionOptions = {}
  ): Promise<CompressedImage> => {
    const opts = { ...DEFAULT_OPTIONS, ...options };
    const originalSize = file.size;

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const img = new Image();
        
        img.onload = () => {
          // Calculate new dimensions while maintaining aspect ratio
          let { width, height } = img;
          const aspectRatio = width / height;

          if (width > opts.maxWidth!) {
            width = opts.maxWidth!;
            height = width / aspectRatio;
          }

          if (height > opts.maxHeight!) {
            height = opts.maxHeight!;
            width = height * aspectRatio;
          }

          // Create canvas for compression
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Failed to get canvas context'));
            return;
          }

          // Apply slight sharpening for better quality
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          // Convert to blob
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Failed to compress image'));
                return;
              }

              const compressedSize = blob.size;
              const compressionRatio = ((originalSize - compressedSize) / originalSize) * 100;

              // Create new file from blob
              const compressedFile = new File(
                [blob],
                file.name.replace(/\.[^.]+$/, `.${opts.mimeType === 'image/jpeg' ? 'jpg' : opts.mimeType === 'image/png' ? 'png' : 'webp'}`),
                { type: opts.mimeType }
              );

              // Create preview URL
              const preview = URL.createObjectURL(blob);

              resolve({
                file: compressedFile,
                preview,
                originalSize,
                compressedSize,
                compressionRatio
              });
            },
            opts.mimeType,
            opts.quality
          );
        };

        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = e.target?.result as string;
      };

      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }, []);

  const compressMultipleImages = useCallback(async (
    files: File[],
    options: ImageCompressionOptions = {}
  ): Promise<CompressedImage[]> => {
    setIsCompressing(true);
    setProgress(0);

    const results: CompressedImage[] = [];
    
    for (let i = 0; i < files.length; i++) {
      try {
        const compressed = await compressImage(files[i], options);
        results.push(compressed);
        setProgress(((i + 1) / files.length) * 100);
      } catch (error) {
        console.error(`Failed to compress image ${files[i].name}:`, error);
        toast.error(`Failed to process ${files[i].name}`);
      }
    }

    setIsCompressing(false);
    return results;
  }, [compressImage]);

  return {
    compressImage,
    compressMultipleImages,
    isCompressing,
    progress
  };
};

// Format file size to human readable
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Validate image file
export const validateImageFile = (file: File, maxSizeMB: number = 10): { valid: boolean; error?: string } => {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  
  if (!validTypes.includes(file.type)) {
    return { valid: false, error: 'Invalid file type. Please upload JPEG, PNG, WebP, or GIF.' };
  }

  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return { valid: false, error: `File too large. Maximum size is ${maxSizeMB}MB.` };
  }

  return { valid: true };
};

// Generate image thumbnail
export const generateThumbnail = async (
  file: File,
  size: number = 200
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        // Calculate thumbnail dimensions (square crop from center)
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;

        canvas.width = size;
        canvas.height = size;

        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };

      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };

    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

// Check if image meets minimum dimensions
export const checkImageDimensions = async (
  file: File,
  minWidth: number,
  minHeight: number
): Promise<{ valid: boolean; width: number; height: number; error?: string }> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const img = new Image();
      
      img.onload = () => {
        if (img.width < minWidth || img.height < minHeight) {
          resolve({
            valid: false,
            width: img.width,
            height: img.height,
            error: `Image must be at least ${minWidth}x${minHeight} pixels. Your image is ${img.width}x${img.height}.`
          });
        } else {
          resolve({
            valid: true,
            width: img.width,
            height: img.height
          });
        }
      };

      img.onerror = () => resolve({
        valid: false,
        width: 0,
        height: 0,
        error: 'Failed to load image'
      });
      
      img.src = e.target?.result as string;
    };

    reader.onerror = () => resolve({
      valid: false,
      width: 0,
      height: 0,
      error: 'Failed to read file'
    });
    
    reader.readAsDataURL(file);
  });
};

export default useImageCompression;

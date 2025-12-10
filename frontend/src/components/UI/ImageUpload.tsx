import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiPhotograph, HiX, HiCheck, HiExclamation } from 'react-icons/hi';
import toast from 'react-hot-toast';
import { useImageCompression, formatFileSize, validateImageFile, checkImageDimensions } from '../../utils/imageOptimization';

interface ImageUploadProps {
  value?: string;
  onChange: (url: string) => void;
  label?: string;
  required?: boolean;
  minWidth?: number;
  minHeight?: number;
  maxSizeMB?: number;
  aspectRatio?: string;
  placeholder?: string;
}

const ImageUpload: React.FC<ImageUploadProps> = ({
  value,
  onChange,
  label = 'Event Image',
  required = false,
  minWidth = 800,
  minHeight = 400,
  maxSizeMB = 10,
  aspectRatio = '16/9',
  placeholder = 'Upload an image for your event'
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [compressionInfo, setCompressionInfo] = useState<{
    original: number;
    compressed: number;
    ratio: number;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const { compressImage, isCompressing } = useImageCompression();

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    setCompressionInfo(null);

    // Validate file type and size
    const validation = validateImageFile(file, maxSizeMB);
    if (!validation.valid) {
      setError(validation.error || 'Invalid file');
      toast.error(validation.error || 'Invalid file');
      return;
    }

    // Check dimensions
    const dimensionCheck = await checkImageDimensions(file, minWidth, minHeight);
    if (!dimensionCheck.valid) {
      setError(dimensionCheck.error || 'Image dimensions too small');
      toast.error(dimensionCheck.error || 'Image dimensions too small');
      return;
    }

    setIsUploading(true);
    setUploadProgress(10);

    try {
      // Compress the image
      setUploadProgress(30);
      const compressed = await compressImage(file, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 0.85,
        mimeType: 'image/jpeg'
      });

      setCompressionInfo({
        original: compressed.originalSize,
        compressed: compressed.compressedSize,
        ratio: compressed.compressionRatio
      });

      setUploadProgress(60);

      // Upload to Supabase Storage or your preferred storage
      const formData = new FormData();
      formData.append('file', compressed.file);

      // For now, we'll use the preview URL
      // In production, replace with actual upload to Supabase Storage
      const token = localStorage.getItem('token');
      
      // Simulating upload - replace with actual upload logic
      const uploadResponse = await fetch(`${import.meta.env.VITE_API_URL}/api/events/upload-image`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (uploadResponse.ok) {
        const data = await uploadResponse.json();
        onChange(data.url);
        setUploadProgress(100);
        toast.success('Image uploaded successfully!');
      } else {
        // Fallback to local preview if upload endpoint doesn't exist
        onChange(compressed.preview);
        setUploadProgress(100);
        toast.success('Image processed successfully!');
      }
    } catch (err: any) {
      console.error('Upload error:', err);
      setError('Failed to process image');
      toast.error('Failed to process image');
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  }, [compressImage, maxSizeMB, minWidth, minHeight, onChange]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      handleFile(file);
    } else {
      toast.error('Please drop an image file');
    }
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  }, [handleFile]);

  const handleRemove = useCallback(() => {
    onChange('');
    setCompressionInfo(null);
    setError(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }, [onChange]);

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div
        className={`relative overflow-hidden rounded-xl border-2 border-dashed transition-all ${
          isDragging
            ? 'border-teal-500 bg-teal-50'
            : error
            ? 'border-red-400 bg-red-50'
            : value
            ? 'border-gray-300 bg-gray-50'
            : 'border-gray-300 bg-gray-50 hover:border-gray-400'
        }`}
        style={{ aspectRatio }}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <AnimatePresence mode="wait">
          {value ? (
            <motion.div
              key="preview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0"
            >
              <img
                src={value}
                alt="Preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              
              {/* Remove button */}
              <button
                type="button"
                onClick={handleRemove}
                className="absolute top-3 right-3 p-2 rounded-full bg-gray-900/80 text-white hover:bg-red-500 transition-colors"
              >
                <HiX className="w-5 h-5" />
              </button>

              {/* Compression info */}
              {compressionInfo && (
                <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-900/80 backdrop-blur-sm text-sm">
                  <HiCheck className="w-5 h-5 text-emerald-400" />
                  <span className="text-gray-200">
                    Optimized: {formatFileSize(compressionInfo.original)} → {formatFileSize(compressionInfo.compressed)}
                    <span className="text-emerald-400 ml-1">
                      ({Math.round(compressionInfo.ratio)}% smaller)
                    </span>
                  </span>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="upload"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center cursor-pointer"
              onClick={() => inputRef.current?.click()}
            >
              {isUploading || isCompressing ? (
                <>
                  <div className="w-16 h-16 mb-4 relative">
                    <svg className="w-full h-full -rotate-90">
                      <circle
                        cx="32"
                        cy="32"
                        r="28"
                        className="fill-none stroke-gray-300"
                        strokeWidth="4"
                      />
                      <circle
                        cx="32"
                        cy="32"
                        r="28"
                        className="fill-none stroke-teal-500"
                        strokeWidth="4"
                        strokeDasharray={175}
                        strokeDashoffset={175 - (175 * uploadProgress) / 100}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-sm font-medium text-gray-700">
                      {Math.round(uploadProgress)}%
                    </span>
                  </div>
                  <p className="text-gray-600">
                    {isCompressing ? 'Optimizing image...' : 'Uploading...'}
                  </p>
                </>
              ) : (
                <>
                  <div className={`w-16 h-16 rounded-full ${error ? 'bg-red-100' : 'bg-gray-200'} flex items-center justify-center mb-4`}>
                    {error ? (
                      <HiExclamation className="w-8 h-8 text-red-500" />
                    ) : (
                      <HiPhotograph className="w-8 h-8 text-gray-400" />
                    )}
                  </div>
                  
                  <p className={`font-medium mb-1 ${error ? 'text-red-500' : 'text-gray-700'}`}>
                    {error || placeholder}
                  </p>
                  
                  <p className="text-sm text-gray-500 mb-4">
                    Drag and drop or click to browse
                  </p>
                  
                  <div className="flex flex-wrap gap-2 justify-center text-xs text-gray-400">
                    <span>JPG, PNG, WebP</span>
                    <span>•</span>
                    <span>Max {maxSizeMB}MB</span>
                    <span>•</span>
                    <span>Min {minWidth}×{minHeight}px</span>
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleInputChange}
          className="hidden"
        />
      </div>

      {/* Additional hint */}
      {!value && !error && (
        <p className="text-xs text-gray-500">
          Recommended: 1920×1080px or larger for best quality
        </p>
      )}
    </div>
  );
};

export default ImageUpload;


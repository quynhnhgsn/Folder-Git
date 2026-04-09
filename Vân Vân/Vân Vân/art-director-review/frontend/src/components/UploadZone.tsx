import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Image, X } from 'lucide-react';

interface UploadZoneProps {
  onFileDrop: (file: File) => void;
  preview?: string | null;
  onClear?: () => void;
  accept?: Record<string, string[]>;
  maxSize?: number;
  className?: string;
}

export default function UploadZone({
  onFileDrop,
  preview,
  onClear,
  accept = { 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif'] },
  maxSize = 50 * 1024 * 1024,
  className = '',
}: UploadZoneProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        onFileDrop(acceptedFiles[0]);
      }
    },
    [onFileDrop]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxSize,
    multiple: false,
  });

  return (
    <div className={className}>
      <AnimatePresence mode="wait">
        {preview ? (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative rounded-xl overflow-hidden glass"
          >
            <img
              src={preview}
              alt="Preview"
              className="w-full max-h-[400px] object-contain bg-dark-bg"
            />
            {onClear && (
              <button
                onClick={onClear}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-dark-bg/80 border border-dark-border flex items-center justify-center hover:bg-red-500/20 hover:border-red-500/50 transition-all"
              >
                <X size={16} className="text-slate-400" />
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="dropzone"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
          <div
            {...getRootProps()}
            className={`relative rounded-xl border-2 border-dashed cursor-pointer transition-all duration-300 p-12 text-center
              ${
                isDragActive
                  ? 'border-accent-purple bg-accent-purple/5 glow-purple'
                  : 'border-dark-border hover:border-accent-cyan/50 hover:bg-dark-card/50'
              }`}
          >
            <input {...getInputProps()} />
            <motion.div
              animate={isDragActive ? { scale: 1.05, y: -5 } : { scale: 1, y: 0 }}
              className="flex flex-col items-center gap-4"
            >
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300
                  ${isDragActive ? 'bg-accent-purple/20' : 'bg-dark-surface'}`}
              >
                {isDragActive ? (
                  <Image size={28} className="text-accent-purple" />
                ) : (
                  <Upload size={28} className="text-slate-500" />
                )}
              </div>
              <div>
                <p className="text-slate-300 font-medium">
                  {isDragActive ? 'Drop your artwork here' : 'Drag & drop artwork here'}
                </p>
                <p className="text-slate-500 text-sm mt-1">
                  or click to browse files (PNG, JPG, WebP up to 50MB)
                </p>
              </div>
            </motion.div>

            {/* Animated border glow */}
            {isDragActive && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 rounded-xl pointer-events-none"
                style={{
                  background: 'radial-gradient(circle at center, rgba(139,92,246,0.08) 0%, transparent 70%)',
                }}
              />
            )}
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

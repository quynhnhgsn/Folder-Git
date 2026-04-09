import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { styleGuideApi } from '../api/endpoints';
import UploadZone from '../components/UploadZone';
import LoadingSpinner from '../components/LoadingSpinner';

const categories = ['Character', 'Environment', 'Prop', 'UI', 'VFX', 'Color Palette', 'Typography'];

export default function StyleGuideUpload() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [category, setCategory] = useState('Character');
  const [description, setDescription] = useState('');

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('No file selected');
      const formData = new FormData();
      formData.append('image', file);
      formData.append('category', category);
      formData.append('description', description);
      return styleGuideApi.upload(formData);
    },
    onSuccess: () => {
      toast.success('Style guide reference uploaded!');
      navigate('/style-guide');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Upload failed');
    },
  });

  const handleFileDrop = useCallback((droppedFile: File) => {
    setFile(droppedFile);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(droppedFile);
  }, []);

  const clearFile = () => {
    setFile(null);
    setPreview(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please select an image');
      return;
    }
    uploadMutation.mutate();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate('/style-guide')}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition-colors mb-4"
        >
          <ArrowLeft size={16} />
          Back to Style Guide
        </button>
        <h1 className="text-3xl font-bold text-white">Upload Reference Image</h1>
        <p className="text-slate-500 mt-1">Add a style guide reference for the team</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <UploadZone onFileDrop={handleFileDrop} preview={preview} onClear={clearFile} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-xl p-6 space-y-5"
        >
          <div>
            <label className="block text-sm text-slate-400 mb-2">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-dark appearance-none cursor-pointer"
            >
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-slate-400 mb-2">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this reference image represents..."
              rows={3}
              className="input-dark resize-none"
            />
          </div>
        </motion.div>

        <motion.button
          type="submit"
          disabled={uploadMutation.isPending || !file}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="w-full btn-gradient text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {uploadMutation.isPending ? (
            <LoadingSpinner size="sm" />
          ) : (
            <>
              <Send size={20} />
              Upload Reference
            </>
          )}
        </motion.button>
      </form>
    </div>
  );
}

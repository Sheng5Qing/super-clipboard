import { X } from 'lucide-react';
import ImagePreview from './ImagePreview';

interface ImageZoomProps {
  filePath: string;
  onClose: () => void;
}

export default function ImageZoom({ filePath, onClose }: ImageZoomProps) {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 cursor-zoom-out" onClick={onClose}>
      <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer transition-colors z-10">
        <X size={18} className="text-white/80" />
      </button>
      <div className="max-w-[90vw] max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
        <ImagePreview filePath={filePath} className="max-w-full max-h-[90vh] rounded-lg shadow-2xl" />
      </div>
    </div>
  );
}

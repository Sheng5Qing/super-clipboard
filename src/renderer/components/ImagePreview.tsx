import { useState, useEffect } from 'react';
import { Image as ImageIcon } from 'lucide-react';

export default function ImagePreview({ filePath, className }: { filePath: string; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    window.api.getImageBase64(filePath).then((data) => {
      if (!cancelled && data) setSrc(data);
    });
    return () => { cancelled = true; };
  }, [filePath]);

  if (!src) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <ImageIcon size={18} className="text-nord-grey/30 animate-pulse" />
      </div>
    );
  }

  return <img src={src} alt="" className={`object-contain ${className}`} />;
}

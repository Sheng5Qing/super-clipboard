export type Category = 'text' | 'code' | 'link' | 'image' | 'file';

export interface Clip {
  id: number;
  content: string;
  raw_type: string;
  category: Category;
  sub_type: string | null;
  image_path: string | null;
  ocr_text: string | null;
  keywords: string[];
  source_app: string | null;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClipRow {
  id: number;
  content: string;
  raw_type: string;
  category: string;
  sub_type: string | null;
  image_path: string | null;
  ocr_text: string | null;
  keywords: string | null;
  source_app: string | null;
  is_pinned: number;
  created_at: string;
  updated_at: string;
}

export interface CategoryCount {
  category: Category;
  count: number;
}

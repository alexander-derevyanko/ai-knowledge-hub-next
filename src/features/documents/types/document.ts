import type { Document, DocumentCategory } from '@/shared/types/document';

export interface DocumentsPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DocumentsResponse {
  data: Document[];
  meta: DocumentsPaginationMeta;
}

export interface DocumentUploadInput<TFile extends File | FileList> {
  title: string;
  category: DocumentCategory;
  file: TFile;
}

export type DocumentUploadFormValues = DocumentUploadInput<FileList>;

export type CreateDocumentInput = DocumentUploadInput<File>;

'use client';

import { useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import type { DocumentUploadFormValues } from '@/features/documents/types/document';
import { DocumentCategory, DocumentType } from '@/shared/types/document';
import { CATEGORY_LABELS } from '@/shared/constants/document';
import { getDocType } from '@/shared/utils/getDocType';
import { formatFileSize } from '@/shared/utils/formatFileSize';

import './DocumentUploadModal.css';

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const ALLOWED_FILE_EXTENSIONS = Object.values(DocumentType).map((type) => `.${type.toLowerCase()}`);

type DocumentUploadModalProps = {
  onClose: () => void;
  onSubmitDoc: (data: DocumentUploadFormValues) => Promise<void>;
};

export default function DocumentUploadModal({ onClose, onSubmitDoc }: DocumentUploadModalProps) {
  const {
    control,
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<DocumentUploadFormValues>({
    mode: 'onTouched',
    reValidateMode: 'onChange',
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedFiles = useWatch({
    control,
    name: 'file',
  });

  const selectedFile = selectedFiles?.[0];

  const { ref: registerFileRef, ...fileRegistration } = register('file', {
    required: 'File is required',
    validate: {
      supportedFormat: (files) => {
        const file = files?.[0];

        if (!file) {
          return 'File is required';
        }

        return (
          (file.name.includes('.') && getDocType(file.name) !== null) ||
          'Invalid file format. Please upload a PDF, DOCX, TXT or MD file.'
        );
      },
      fileSize: (files) => {
        const file = files?.[0];

        return !file || file.size <= MAX_FILE_SIZE || 'File size must not exceed 20 MB';
      },
      notEmpty: (files) => {
        const file = files?.[0];

        return !file || file.size > 0 || 'File cannot be empty';
      },
    },
  });

  const onSubmit = async (data: DocumentUploadFormValues) => {
    clearErrors('root.server');

    try {
      await onSubmitDoc(data);
    } catch (error) {
      setError('root.server', {
        type: 'server',
        message: error instanceof Error ? error.message : 'Unable to upload document',
      });
    }
  };

  return (
    <div
      className="document-upload-overlay"
      onMouseDown={(e) => {
        if (!isSubmitting && e.target === e.currentTarget) {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <section
        className="document-upload-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-upload-title"
      >
        <button
          className="document-upload-modal__close"
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Close modal"
        >
          &times;
        </button>

        <h2 id="document-upload-title">Upload document</h2>

        <p className="document-upload-modal__description">
          Add a new document to your knowledge base.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} aria-busy={isSubmitting}>
          <div className="document-upload-modal__field">
            <label htmlFor="document-title">Document title *</label>
            <input
              {...register('title', {
                required: 'Title is required',
                validate: (value) => value.trim().length > 0 || 'Title cannot be empty',
              })}
              id="document-title"
              type="text"
              placeholder="Enter document title"
              aria-invalid={!!errors.title}
              disabled={isSubmitting}
            />

            {errors.title?.message && (
              <span className="document-upload-modal__error">{errors.title.message}</span>
            )}
          </div>

          <div className="document-upload-modal__field">
            <label htmlFor="document-category">Category *</label>
            <select
              {...register('category', { required: 'Category is required' })}
              id="document-category"
              defaultValue=""
              aria-invalid={!!errors.category}
              disabled={isSubmitting}
            >
              <option value="">Select category</option>

              {Object.values(DocumentCategory).map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>

            {errors.category?.message && (
              <span className="document-upload-modal__error">{errors.category.message}</span>
            )}
          </div>

          <div className="document-upload-modal__field">
            <label htmlFor="document-file">Document file *</label>

            <button
              className={`document-upload-modal__file-picker ${
                errors.file ? 'document-upload-modal__file-picker--error' : ''
              }`}
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSubmitting}
              aria-describedby={errors.file ? 'document-file-error' : undefined}
            >
              <span className="document-upload-modal__file-icon" aria-hidden="true">
                <svg
                  width="42"
                  height="42"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 16V4m-5 5 5-5 5 5" />
                  <path d="M20 16.5a4.5 4.5 0 0 0-2.8-4.17A6 6 0 0 0 5.4 10 4 4 0 0 0 5 18h2" />
                </svg>
              </span>

              <span className="document-upload-modal__file-name">
                {selectedFile?.name ?? 'Choose a file...'}
              </span>

              <span className="document-upload-modal__file-hint">
                {selectedFile
                  ? formatFileSize(selectedFile.size)
                  : 'PDF, DOCX, TXT, MD — up to 20 MB'}
              </span>
            </button>

            <input
              {...fileRegistration}
              ref={(element) => {
                registerFileRef(element);
                fileInputRef.current = element;
              }}
              className="document-upload-modal__hidden-input"
              id="document-file"
              type="file"
              accept={ALLOWED_FILE_EXTENSIONS.join(',')}
              disabled={isSubmitting}
              aria-invalid={!!errors.file}
              aria-describedby={errors.file ? 'document-file-error' : undefined}
            />

            {errors.file?.message && (
              <span id="document-file-error" className="document-upload-modal__error" role="alert">
                {errors.file.message}
              </span>
            )}
          </div>

          {errors.root?.server?.message && (
            <p className="document-upload-modal__error" role="alert">
              {errors.root.server.message}
            </p>
          )}

          <div className="document-upload-modal__actions">
            <button
              className="document-upload-modal__cancel-button"
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>

            <button
              className="document-upload-modal__upload-button"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import type { UploadOptions } from '@/features/documents/api/documentsApi';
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
  onSubmitDoc: (data: DocumentUploadFormValues, options: UploadOptions) => Promise<void>;
  onRefresh: () => void;
};

export default function DocumentUploadModal({
  onClose,
  onSubmitDoc,
  onRefresh,
}: DocumentUploadModalProps) {
  const [status, setStatus] = useState<
    'idle' | 'uploading' | 'finalizing' | 'success' | 'cancelled' | 'failed'
  >('idle');
  const [progress, setProgress] = useState<number | null>(null);
  const active = useRef<AbortController | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const controller = active.current;
      active.current = null;
      controller?.abort();
    };
  }, []);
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
  const busy = isSubmitting || status === 'uploading' || status === 'finalizing';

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
    if (!mounted.current || active.current || status === 'success') {
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setStatus('uploading');
    setProgress(null);
    clearErrors('root.server');

    try {
      await onSubmitDoc(data, {
        signal: controller.signal,
        onProgress: (value) => {
          if (active.current === controller) {
            setProgress(value);
          }
        },
        onTransferComplete: () => {
          if (active.current === controller) {
            setStatus('finalizing');
          }
        },
      });
      if (active.current === controller) {
        setStatus('success');
      }
    } catch (error) {
      if (active.current !== controller) {
        return;
      }
      if (controller.signal.aborted) {
        setStatus('cancelled');
        onRefresh();
      } else {
        setStatus('failed');
        onRefresh();
        setError('root.server', {
          type: 'server',
          message: error instanceof Error ? error.message : 'Unable to upload document',
        });
      }
    } finally {
      if (active.current === controller) {
        active.current = null;
      }
    }
  };

  return (
    <div
      className="document-upload-overlay"
      onMouseDown={(e) => {
        if (!busy && e.target === e.currentTarget) {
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
          disabled={busy}
          aria-label="Close modal"
        >
          &times;
        </button>

        <h2 id="document-upload-title">Upload document</h2>

        <p className="document-upload-modal__description">
          Add a new document to your knowledge base.
        </p>

        <form onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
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
              disabled={busy}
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
              disabled={busy}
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
              disabled={busy}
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
              disabled={busy}
              aria-invalid={!!errors.file}
              aria-describedby={errors.file ? 'document-file-error' : undefined}
            />

            {errors.file?.message && (
              <span id="document-file-error" className="document-upload-modal__error" role="alert">
                {errors.file.message}
              </span>
            )}
          </div>

          {status === 'uploading' && (
            <div>
              Uploading{progress === null ? '…' : `: ${progress}%`}
              <progress
                aria-label="Upload progress"
                max={100}
                {...(progress === null ? {} : { value: progress })}
              />
            </div>
          )}
          <div role="status" aria-live="polite">
            {status === 'uploading' && 'Upload started.'}
            {status === 'finalizing' && 'Transfer complete. Finalizing document…'}
            {status === 'success' && 'Document uploaded successfully.'}
            {status === 'cancelled' &&
              'Upload cancelled. The document may still have been created if finalization had started. Refresh the list later to check before retrying.'}
          </div>
          {status === 'failed' && (
            <p>
              The document may have been created if the response was lost. Refresh the list later to
              check before retrying.
            </p>
          )}
          {(status === 'cancelled' || status === 'failed') && (
            <button type="button" onClick={onRefresh}>
              Refresh document list
            </button>
          )}

          {errors.root?.server?.message && (
            <p className="document-upload-modal__error" role="alert">
              {errors.root.server.message}
            </p>
          )}

          <div className="document-upload-modal__actions">
            <button
              className="document-upload-modal__cancel-button"
              type="button"
              onClick={() => {
                if (active.current) {
                  active.current.abort();
                } else {
                  onClose();
                }
              }}
            >
              {busy ? 'Cancel upload' : 'Close'}
            </button>

            <button
              className="document-upload-modal__upload-button"
              type="submit"
              disabled={busy || status === 'success'}
            >
              {busy
                ? 'Uploading...'
                : status === 'failed' || status === 'cancelled'
                  ? 'Retry upload'
                  : status === 'success'
                    ? 'Uploaded'
                    : 'Upload'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

'use client';

import { useId, useRef, useState } from 'react';

import { ApiError } from '@/shared/api/apiError';
import { deleteDocument } from '../../api/documentsApi';
import './DeleteDocumentButton.css';

type DeleteDocumentButtonProps = {
  documentId: string;
  documentTitle: string;
};

export default function DeleteDocumentButton({
  documentId,
  documentTitle,
}: DeleteDocumentButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDocumentUnavailable, setIsDocumentUnavailable] = useState(false);

  const handleOpen = () => {
    setError(null);
    setIsDocumentUnavailable(false);

    dialogRef.current?.showModal();
  };

  const handleClose = () => {
    if (isDeleting || isDocumentUnavailable) {
      return;
    }

    dialogRef.current?.close();
  };

  const navigateToDocuments = () => {
    // Use a fresh navigation so the deleted document cannot
    // remain in the cached client-side documents list.
    location.replace('/documents');
  };

  const handleDelete = async () => {
    if (isDeleting || isDocumentUnavailable) {
      return;
    }

    setIsDeleting(true);
    setError(null);

    try {
      await deleteDocument(documentId);

      navigateToDocuments();
    } catch (requestError) {
      if (
        requestError instanceof ApiError &&
        (requestError.code === 'DOCUMENT_NOT_FOUND' ||
          requestError.code === 'DOCUMENT_FILE_CLEANUP_FAILED')
      ) {
        setIsDocumentUnavailable(true);
      }

      setError(requestError instanceof Error ? requestError.message : 'Unable to delete document');

      setIsDeleting(false);
    }
  };

  return (
    <>
      <button className="delete-document-button" type="button" onClick={handleOpen}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7M14 10v7"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Delete document
      </button>

      <dialog
        ref={dialogRef}
        className="delete-document-dialog"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={(event) => {
          if (isDeleting || isDocumentUnavailable) {
            event.preventDefault();
          }
        }}
      >
        <div className="delete-document-dialog__icon" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7M14 10v7"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <h2 id={titleId} className="delete-document-dialog__title">
          {isDocumentUnavailable ? 'Document unavailable' : 'Delete document?'}
        </h2>

        <p id={descriptionId} className="delete-document-dialog__description">
          {isDocumentUnavailable ? (
            'Return to the documents list to continue.'
          ) : (
            <>
              Are you sure you want to delete <strong>{documentTitle}</strong>? The document and its
              stored file will be permanently deleted. This action cannot be undone.
            </>
          )}
        </p>

        {error && (
          <p className="delete-document-dialog__error" role="alert">
            {error}
          </p>
        )}

        <div className="delete-document-dialog__actions">
          {isDocumentUnavailable ? (
            <button
              className="delete-document-dialog__cancel"
              type="button"
              onClick={navigateToDocuments}
            >
              Back to documents
            </button>
          ) : (
            <>
              <button
                className="delete-document-dialog__cancel"
                type="button"
                onClick={handleClose}
                disabled={isDeleting}
              >
                Cancel
              </button>

              <button
                className="delete-document-dialog__confirm"
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Delete document'}
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}

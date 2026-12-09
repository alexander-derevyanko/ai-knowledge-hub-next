import { notFound } from 'next/navigation';

import BackButton from '../BackButton/BackButton';
import DeleteDocumentButton from '../DeleteDocumentButton/DeleteDocumentButton';
import DocumentStatus from '@/shared/components/ui/DocumentStatus/DocumentStatus';
import { getDocumentByIdServer } from '@/features/documents/api/documentsServerApi';
import { formatFileSize } from '@/shared/utils/formatFileSize';
import { CATEGORY_LABELS } from '@/shared/constants/document';

import './DocumentDetails.css';

type DocumentDetailsProps = {
  id: string;
};

export default async function DocumentDetailsPage({ id }: DocumentDetailsProps) {
  const document = await getDocumentByIdServer(id);

  if (!document) {
    notFound();
  }

  return (
    <section className="document-details__card">
      <header className="document-details__header">
        <BackButton />

        <DocumentStatus status={document.status} />
      </header>

      <div className="document-details__intro">
        <div className="document-details__file-icon" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
            <path
              d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M13 3v7h7M8 14h8M8 17h8"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="document-details__title-group">
          <span className="document-details__eyebrow">Document details</span>

          <h1 className="document-details__title">{document.title}</h1>

          <p className="document-details__description">
            Information and metadata for this document in your knowledge base.
          </p>
        </div>
      </div>

      <div className="document-details__divider" />

      <section className="document-details__metadata" aria-labelledby="document-metadata-title">
        <h2 id="document-metadata-title" className="document-details__section-title">
          Document information
        </h2>

        <dl className="document-details__grid">
          <div className="document-details__field">
            <dt>Category</dt>
            <dd>{CATEGORY_LABELS[document.category]}</dd>
          </div>

          <div className="document-details__field">
            <dt>File type</dt>
            <dd>{document.type}</dd>
          </div>

          <div className="document-details__field">
            <dt>File name</dt>
            <dd>{document.fileName}</dd>
          </div>

          <div className="document-details__field">
            <dt>File size</dt>
            <dd>{formatFileSize(document.sizeBytes)}</dd>
          </div>

          <div className="document-details__field">
            <dt>Created</dt>
            <dd>{new Date(document.createdAt).toLocaleString('en-US')}</dd>
          </div>

          <div className="document-details__field">
            <dt>Last updated</dt>
            <dd>{new Date(document.updatedAt).toLocaleString('en-US')}</dd>
          </div>
        </dl>
      </section>

      <footer className="document-details__footer">
        <DeleteDocumentButton documentId={document.id} documentTitle={document.title} />

        <a
          className="document-details__button"
          href={`/api/documents/${encodeURIComponent(document.id)}/file`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 3v12m-5-5 5 5 5-5M5 16v4h14v-4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Download file
        </a>
      </footer>
    </section>
  );
}

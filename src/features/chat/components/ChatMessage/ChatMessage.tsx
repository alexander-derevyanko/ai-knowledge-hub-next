import { FileText } from 'lucide-react';
import type { ChatMessageItem } from '../../types/chat';
import styles from '../../ChatPage.module.css';

interface Props {
  message: ChatMessageItem;
  isLoading: boolean;
  retry?: () => void;
  retryDisabled?: boolean;
}
export default function ChatMessage({ message, retry, retryDisabled }: Props) {
  const isUser = message.sender === 'user';
  return (
    <article className={styles.message}>
      <strong>{isUser ? 'You' : 'Assistant · Demo'}</strong>
      <div className={styles.bubble}>
        <p>{message.content}</p>
        {!isUser && !!message.sources?.length && (
          <div>
            <h3>Demo sources</h3>
            <ul>
              {message.sources.map((source, index) => (
                <li key={`${source}-${index}`}>
                  <FileText size={16} aria-hidden="true" /> {source}
                </li>
              ))}
            </ul>
          </div>
        )}
        <time dateTime={message.timestamp}>
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </time>
        {message.hasError && (
          <div role="alert">
            <p>Something went wrong. Please try again.</p>
            <button type="button" onClick={retry} disabled={!retry || retryDisabled}>
              Try again
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

import { Bot } from 'lucide-react';

import ChatClient from './components/ChatClient/ChatClient';
import styles from './ChatPage.module.css';

export default function ChatPage() {
  return (
    <div className={styles.page} data-pilot>
      <header className={styles.header}>
        <Bot size={28} aria-hidden="true" />
        <div>
          <h1>AI Assistant</h1>
          <p>Ask questions about your knowledge base</p>
        </div>
      </header>
      <ChatClient />
    </div>
  );
}

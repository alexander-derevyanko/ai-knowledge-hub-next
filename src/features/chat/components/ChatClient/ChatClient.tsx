'use client';

import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';

import { useChat } from '../../hooks/useChat';
import ChatMessage from '../ChatMessage/ChatMessage';
import styles from '../../ChatPage.module.css';

export default function ChatClient() {
  const { messages, isLoading, sendMessage, retryMessage } = useChat();
  const [inputValue, setInputValue] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const conversation = useRef<HTMLElement>(null);
  const pinnedToBottom = useRef(true);

  useEffect(() => {
    const element = conversation.current;

    if (element && pinnedToBottom.current) {
      element.scrollTop = element.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const question = inputValue.trim();

    if (!question || isLoading) {
      return;
    }

    pinnedToBottom.current = true;
    setInputValue('');
    await sendMessage(question);
  };

  return (
    <>
      <section
        ref={conversation}
        tabIndex={0}
        onScroll={(event) => {
          const element = event.currentTarget;
          pinnedToBottom.current =
            element.scrollHeight - element.scrollTop - element.clientHeight < 40;
        }}
        className={styles.messages}
        aria-label="Conversation"
        aria-live="polite"
        aria-relevant="additions"
      >
        {messages.length === 0 && (
          <div className={styles.empty}>
            <h2>Start a conversation</h2>
            <p>Ask a question to see a demo response.</p>
          </div>
        )}
        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
            retry={() => {
              input.current?.focus();
              void retryMessage(message.id);
            }}
            retryDisabled={isLoading}
          />
        ))}
        {isLoading && <p role="status">Preparing a demo response…</p>}
      </section>
      <footer className={styles.footer}>
        <p>Demo only. Responses and sources are simulated.</p>
        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.srOnly} htmlFor="chat-question">
            Ask a question
          </label>
          <input
            id="chat-question"
            ref={input}
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            placeholder="Ask a question..."
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            aria-label="Send message"
          >
            <Send size={18} aria-hidden="true" />
          </button>
        </form>
      </footer>
    </>
  );
}

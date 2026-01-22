# chat-assistant-frontend

A modern, responsive frontend-only real-time chat interface with localStorage persistence and a rule-based chatbot. Built with semantic HTML, modular CSS variables, and vanilla JavaScript for a lightweight, accessible user experience.

---

## Repository name
- Real time-Chat-Frontend

## Short description of Project
A responsive, accessible frontend-only chat interface featuring instant message rendering, localStorage persistence, a rule-based chatbot with randomized replies, and polished UI/UX using CSS variables and semantic HTML.

## Features
- Responsive chat UI with modern styling and animations
- LocalStorage persistence across page reloads
- Sent vs received message styles, avatars, timestamps
- Rule-based chatbot with categorized, randomized responses
- Typing indicator and simulated response delay
- Input validation, paste protection, and debounced saves
- Accessibility: ARIA roles, keyboard-friendly, focus states
- Small developer utilities (copy message, clear chat)

## Tech stack
- HTML (semantic structure)
- CSS (variables, responsive rules)
- Vanilla JavaScript (DOM manipulation, localStorage)

## Files
- [index.html](index.html) — App entry and semantic layout
- [styles.css](styles.css) — Themed, responsive styles with variables
- [script.js](script.js) — App logic: messaging, chatbot, storage
- [README.md](README.md) — This file

## How it works (flow)
1. User types a message and presses Enter or clicks Send.
2. `addMessage()` validates, timestamps, assigns an ID, stores (debounced), and renders the sent message.
3. `simulateChatbotResponse()` shows typing indicator, chooses a randomized reply from categorized keywords, then `addMessage()` creates a received message.
4. Messages persist in `localStorage` and are loaded on page load via `loadMessages()`.

Flowchart (linear view):

Start → User input → Validate → addMessage (store, render) → simulateChatbotResponse (typing) → addMessage (received) → End

Visual (ASCII):

[Start]
   |
[Type message]
   |
[Validate input]
   |
[Render & store message]
   |
[Show typing indicator]
   |
[Bot selects response]
   |
[Render bot message & store]
   |
[End]

## Developer notes
- Storage: messages saved under key `chatMessages` and saved debounced to reduce write frequency.
- Accessibility: messages are inserted into an `aria-live` log and message nodes are focusable for keyboard users.
- The CSS uses a central set of variables in `:root` to simplify theming.
- Message elements include a small copy action and unique IDs for future operations (edit/delete).

## Usage
- No build step — open `index.html` in a browser.
- For development, open DevTools to inspect `localStorage` and console logs.
- Quick developer helper: `clearChat()` is exposed on `window` to clear history during testing.

## Future improvements
- Real-time server integration (WebSocket) for multi-user chat
- Message edit / delete and reactions
- Export/import conversation (JSON / CSV)
- Unit/E2E tests and linting
- Theme switcher (dark/light)



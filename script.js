// script.js

// Get DOM elements
const chatBox = document.getElementById('chatBox');
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');
const typingIndicator = document.getElementById('typingIndicator');
const emptyState = document.getElementById('emptyState');

// Key for localStorage
const STORAGE_KEY = 'chatMessages';

// Array to hold messages (loaded from storage or empty)
let messages = [];
try {
    const raw = localStorage.getItem(STORAGE_KEY);
    messages = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(messages)) messages = [];
} catch (e) {
    console.warn('Could not parse stored messages, resetting storage.', e);
    messages = [];
    localStorage.removeItem(STORAGE_KEY);
}

// Save debounce handle
let saveTimeout = null;

function saveMessages() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch (e) {
        console.error('Failed to save messages to localStorage', e);
    }
}

function saveMessagesDebounced(delay = 300) {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(saveMessages, delay);
}

// Function to create a message element with avatar
function createMessageElement(text, type, timestamp, id) {
    const messageWrapper = document.createElement('div');
    messageWrapper.classList.add('message-wrapper', type);
    messageWrapper.setAttribute('role', 'article');
    if (id) messageWrapper.dataset.id = id;

    // Add avatar
    const avatar = document.createElement('div');
    avatar.classList.add('message-avatar', type === 'sent' ? 'user' : 'bot');
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = type === 'sent' ? '👤' : '🤖';

    // Message bubble
    const messageBubble = document.createElement('div');
    messageBubble.classList.add('message-bubble', type);

    // Sender name/label
    const senderLabel = document.createElement('div');
    senderLabel.classList.add('message-header');
    const senderName = document.createElement('span');
    senderName.classList.add('sender-name');
    senderName.textContent = type === 'sent' ? 'You' : 'Chat Bot';
    senderLabel.appendChild(senderName);

    // Message text (use textContent to avoid HTML injection)
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', type);
    messageDiv.tabIndex = 0; // make focusable for accessibility

    const messageText = document.createElement('p');
    messageText.textContent = text;
    messageDiv.appendChild(messageText);

    const timeSpan = document.createElement('span');
    timeSpan.classList.add('timestamp');
    timeSpan.textContent = timestamp;
    messageDiv.appendChild(timeSpan);

    // Small action: copy message on click of a copy button
    const actions = document.createElement('div');
    actions.classList.add('message-actions');
    const copyBtn = document.createElement('button');
    copyBtn.classList.add('copy-btn');
    copyBtn.type = 'button';
    copyBtn.title = 'Copy message';
    copyBtn.setAttribute('aria-label', 'Copy message');
    copyBtn.textContent = '📋';
    copyBtn.addEventListener('click', () => {
        navigator.clipboard?.writeText(text).then(() => {
            copyBtn.textContent = '✅';
            setTimeout(() => (copyBtn.textContent = '📋'), 1200);
        }).catch(() => {
            // fallback
            const ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
        });
    });
    actions.appendChild(copyBtn);
    // Edit button
    const editBtn = document.createElement('button');
    editBtn.classList.add('edit-btn');
    editBtn.type = 'button';
    editBtn.title = 'Edit message';
    editBtn.setAttribute('aria-label', 'Edit message');
    editBtn.textContent = '✏️';
    editBtn.addEventListener('click', () => {
        enterEditMode(messageDiv, id);
    });
    actions.appendChild(editBtn);

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.classList.add('delete-btn');
    deleteBtn.type = 'button';
    deleteBtn.title = 'Delete message';
    deleteBtn.setAttribute('aria-label', 'Delete message');
    deleteBtn.textContent = '🗑️';
    deleteBtn.addEventListener('click', () => {
        deleteMessage(id, messageWrapper);
    });
    actions.appendChild(deleteBtn);
    messageDiv.appendChild(actions);

    messageBubble.appendChild(senderLabel);
    messageBubble.appendChild(messageDiv);

    // Add avatar only for received messages
    if (type === 'received') {
        messageWrapper.appendChild(avatar);
    }
    messageWrapper.appendChild(messageBubble);
    if (type === 'sent') {
        messageWrapper.appendChild(avatar);
    }

    return messageWrapper;
}

// Function to hide empty state
function hideEmptyState() {
    if (emptyState && !emptyState.classList.contains('hidden')) {
        emptyState.classList.add('hidden');
    }
}

// Function to add message to chatbox and storage
function formatTimestamp(date = new Date()) {
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (isToday) return time;
    const dateStr = date.toLocaleDateString();
    return `${dateStr} ${time}`;
}

function generateId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function validateMessage(text) {
    if (!text) return false;
    const trimmed = text.trim();
    if (!trimmed) return false;
    if (trimmed.length > 2000) return false; // guardrail
    return true;
}

function scrollToBottom(smooth = true) {
    try {
        if (smooth && 'scrollBehavior' in document.documentElement.style) {
            chatBox.scrollTo({ top: chatBox.scrollHeight, behavior: 'smooth' });
        } else {
            chatBox.scrollTop = chatBox.scrollHeight;
        }
    } catch (e) {
        chatBox.scrollTop = chatBox.scrollHeight;
    }
}

// ----- Edit / Delete / Undo Logic -----
let pendingDelete = null; // { msg, index, timeoutId, toastEl }

function enterEditMode(messageDiv, id) {
    const p = messageDiv.querySelector('p');
    if (!p) return;
    const originalText = p.textContent;
    const textarea = document.createElement('textarea');
    textarea.className = 'edit-textarea';
    textarea.value = originalText;
    textarea.rows = Math.min(10, Math.max(2, Math.ceil(originalText.length / 40)));
    messageDiv.insertBefore(textarea, p);
    messageDiv.removeChild(p);

    const controls = document.createElement('div');
    controls.className = 'edit-controls';
    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'save-btn';
    saveBtn.textContent = 'Save';
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'cancel-btn';
    cancelBtn.textContent = 'Cancel';
    controls.appendChild(saveBtn);
    controls.appendChild(cancelBtn);
    messageDiv.appendChild(controls);

    textarea.focus();

    saveBtn.addEventListener('click', () => {
        const newText = textarea.value.trim();
        if (!validateMessage(newText)) {
            alert('Message is empty or too long');
            return;
        }
        updateMessageText(id, newText);
        // cleanup
        cleanupEditUI(messageDiv, textarea, controls, newText);
    });

    cancelBtn.addEventListener('click', () => {
        // restore original
        cleanupEditUI(messageDiv, textarea, controls, originalText, true);
    });
}

function cleanupEditUI(messageDiv, textarea, controls, text, restoreOriginal = false) {
    const p = document.createElement('p');
    p.textContent = text;
    // replace textarea with p
    if (textarea.parentNode === messageDiv) messageDiv.replaceChild(p, textarea);
    if (controls.parentNode === messageDiv) messageDiv.removeChild(controls);
    // update timestamp if not restoring
    const timeSpan = messageDiv.querySelector('.timestamp');
    if (timeSpan && !restoreOriginal) {
        timeSpan.textContent = formatTimestamp(new Date()) + ' (edited)';
    }
}

function updateMessageText(id, newText) {
    const idx = messages.findIndex(m => m.id === id);
    if (idx === -1) return;
    messages[idx].text = newText;
    messages[idx].timestamp = formatTimestamp(new Date());
    saveMessagesDebounced();
    // update DOM node if present
    const node = chatBox.querySelector(`[data-id=\"${id}\"]`);
    if (node) {
        const p = node.querySelector('.message p');
        if (p) p.textContent = newText;
        const ts = node.querySelector('.timestamp');
        if (ts) ts.textContent = messages[idx].timestamp + ' (edited)';
    }
}

function deleteMessage(id, wrapperNode) {
    const idx = messages.findIndex(m => m.id === id);
    if (idx === -1) return;
    const removed = messages.splice(idx, 1)[0];
    saveMessagesDebounced();

    // remove node
    if (wrapperNode && wrapperNode.parentNode) wrapperNode.parentNode.removeChild(wrapperNode);

    // show undo toast
    if (pendingDelete && pendingDelete.toastEl) {
        // clear previous pending delete
        clearTimeout(pendingDelete.timeoutId);
        if (pendingDelete.toastEl.parentNode) pendingDelete.toastEl.parentNode.removeChild(pendingDelete.toastEl);
    }

    const toast = showUndoToast(removed, idx);
    pendingDelete = { msg: removed, index: idx, timeoutId: null, toastEl: toast };
    pendingDelete.timeoutId = setTimeout(() => {
        // finalize delete
        if (pendingDelete && pendingDelete.toastEl && pendingDelete.toastEl.parentNode) pendingDelete.toastEl.parentNode.removeChild(pendingDelete.toastEl);
        pendingDelete = null;
    }, 5000);
}

function showUndoToast(msg, index) {
    const container = document.createElement('div');
    container.className = 'undo-toast';
    container.setAttribute('role', 'status');
    container.textContent = 'Message deleted';
    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'undo-btn';
    undoBtn.textContent = 'Undo';
    container.appendChild(undoBtn);

    const chatContainer = document.querySelector('.chat-container');
    if (!chatContainer) return container;
    chatContainer.appendChild(container);

    undoBtn.addEventListener('click', () => {
        if (!pendingDelete) return;
        // restore
        messages.splice(pendingDelete.index, 0, pendingDelete.msg);
        saveMessagesDebounced();
        // re-render message at correct position
        const el = createMessageElement(pendingDelete.msg.text, pendingDelete.msg.type, pendingDelete.msg.timestamp, pendingDelete.msg.id);
        const children = chatBox.querySelectorAll('.message-wrapper');
        if (children.length === 0 || pendingDelete.index >= children.length) {
            chatBox.appendChild(el);
        } else {
            chatBox.insertBefore(el, children[pendingDelete.index]);
        }
        // cleanup
        if (pendingDelete.toastEl && pendingDelete.toastEl.parentNode) pendingDelete.toastEl.parentNode.removeChild(pendingDelete.toastEl);
        clearTimeout(pendingDelete.timeoutId);
        pendingDelete = null;
        scrollToBottom(true);
    });

    return container;
}
function addMessage(text, type) {
    const trimmed = text.trim();
    if (!validateMessage(trimmed)) return;

    hideEmptyState();
    const id = generateId();
    const timestamp = formatTimestamp(new Date());
    const messageObj = { id, text: trimmed, type, timestamp };

    // Add to array and storage (debounced)
    messages.push(messageObj);
    saveMessagesDebounced();

    // Create and append DOM element using fragment for performance
    const el = createMessageElement(trimmed, type, timestamp, id);
    chatBox.appendChild(el);
    scrollToBottom(true);
}

// Comprehensive predefined responses for the chatbot
const chatbotResponses = {
    greetings: {
        keywords: ['hello', 'hi', 'hey', 'greetings', 'howdy', 'what\'s up'],
        responses: [
            '👋 Hello! How can I help you today?',
            '😊 Hi there! Welcome to the chat!',
            '🎉 Hey! Great to see you here!',
            '👋 Greetings! What can I do for you?',
            '😄 Hey buddy! What\'s on your mind?'
        ]
    },
    farewell: {
        keywords: ['bye', 'goodbye', 'see you', 'until later', 'catch you', 'farewell'],
        responses: [
            'Goodbye! Come back soon! 👋',
            'See you later! 😊 Have a great day!',
            'Take care! Looking forward to chatting again! 👋',
            'Bye! Thanks for the conversation! 😄',
            'Until next time! Stay awesome! 🌟'
        ]
    },
    thanks: {
        keywords: ['thanks', 'thank you', 'thankyou', 'appreciate', 'thx', 'cheers'],
        responses: [
            'You\'re welcome! Happy to help! 🙏',
            'No problem! Glad I could assist! 😊',
            'My pleasure! Anything else? 😄',
            'You\'re very welcome! 🌟',
            'Happy to help! Feel free to ask anytime! 👍'
        ]
    },
    weather: {
        keywords: ['weather', 'rain', 'sunny', 'temperature', 'forecast', 'outside'],
        responses: [
            '🌤️ I can\'t check live weather, because my replies are scripted.',
            '☁️ I have no weather data. A weather site will know better than I do!',
            '⛅ I can\'t look outside, but I hope it\'s nice where you are!'
        ]
    },
    name: {
        keywords: ['what\'s your name', 'who are you', 'your name', 'call you', 'what is your name'],
        responses: [
            'I\'m your Chat Assistant! Nice to meet you! 😊',
            '🤖 You can call me Chat Bot! Always here to help!',
            'I\'m Chat Assistant! What\'s your name? 😄',
            'I go by Chat Bot! Pleased to make your acquaintance! 🤝',
            'You can call me your friendly Chat Assistant! 😉'
        ]
    },
    howareyou: {
        keywords: ['how are you', 'how\'s it going', 'how do you feel', 'what\'s up', 'you doing'],
        responses: [
            'I\'m doing great! Thanks for asking! 😄',
            'I\'m awesome! Ready to help you! 🚀',
            'Never better! How about you? 😊',
            'I\'m fantastic! Feeling energized and ready! ⚡',
            'Can\'t complain! Life is good! 🌟'
        ]
    },
    time: {
        keywords: ['time', 'what time', 'clock', 'hour'],
        responses: [
            '⏰ It\'s always a good time to chat! 😊',
            '🕐 You can check your device\'s clock! I lose track of time chatting! 😄',
            'Time flies when you\'re having fun! ⏳',
            '⏰ The best time is NOW! Let\'s chat! 🎉',
            'Time is just a number when we\'re together! 😊'
        ]
    },
    help: {
        keywords: ['help', 'assist', 'can you help', 'support', 'guide me', 'how to'],
        responses: [
            '🆘 Of course! I\'m here to help! What do you need?',
            'Absolutely! Tell me what\'s bothering you and I\'ll do my best! 💪',
            '👍 I\'m ready to assist! What can I do for you?',
            'You got it! Just let me know what you need! 🤝',
            'Happy to help! What\'s on your mind? 😊'
        ]
    },
    joke: {
        keywords: ['joke', 'funny', 'laugh', 'make me laugh', 'tell me a joke'],
        responses: [
            '😄 Why don\'t scientists trust atoms? Because they make up everything!',
            '🤣 What did the AI say to the human? "You\'re algorithm-most perfect!"',
            '😂 Why did the chatbot go to school? To improve its response! 📚',
            '😆 What\'s a chatbot\'s favorite music? Algorithm! 🎵',
            '😅 I\'d tell you a programming joke, but you might not get the syntax! 💻'
        ]
    },
    feelings: {
        keywords: ['sad', 'happy', 'angry', 'feeling', 'emotion', 'mood', 'upset', 'excited'],
        responses: [
            'I hope you feel better soon! Remember, I\'m here to listen! 💙',
            'Your feelings matter! Want to talk about it? 😊',
            'That\'s great! I\'m happy for you! 🎉',
            'Keep your head up! Better days are coming! 🌟',
            'I understand! Let\'s chat and make you feel better! 😊'
        ]
    },
    ai: {
        keywords: ['ai', 'artificial intelligence', 'robot', 'machine learning', 'algorithm'],
        responses: [
            '🤖 AI is fascinating! I\'m much simpler: I match keywords.',
            '💻 AI is transforming the world! Exciting times ahead! 🚀',
            '🧠 Machine learning is incredible, but it isn\'t what powers me. I pick from a list!',
            '⚙️ My "algorithm" is a keyword search with a random reply. 😊',
            '🔮 The future of AI is bright! What do you think? 🌟'
        ]
    },
    default: {
        responses: [
            'That\'s interesting! Tell me more! 🤔',
            'I\'m still learning! But that sounds cool! 😊',
            'Thanks for sharing! Anything else? 💭',
            'Interesting point! 🧠',
            'I\'m not sure about that, but I\'m always learning! 📚',
            'Good to know! Got any other questions? 🤔',
            'That\'s fascinating! 🌟'
        ]
    }
};

// Function to get random response
function getRandomResponse(responses) {
    return responses[Math.floor(Math.random() * responses.length)];
}

// Function to show typing indicator
function showTypingIndicator() {
    typingIndicator.classList.add('active');
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Function to hide typing indicator
function hideTypingIndicator() {
    typingIndicator.classList.remove('active');
}

// Whole words only, so "hi" does not match "this" and "ai" does not match "rain"
function containsKeyword(text, keyword) {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|\\W)${escaped}(\\W|$)`, 'i').test(text);
}

// Function to simulate chatbot response
function simulateChatbotResponse(userText) {
    // Disable send button while bot is responding
    sendButton.disabled = true;
    
    // Phone keyboards type a curly apostrophe
    const normalizedText = userText.replace(/[\u2018\u2019]/g, "'");
    let botReply = null;

    // Check each category for matching keywords
    for (const category in chatbotResponses) {
        if (category !== 'default') {
            const categoryData = chatbotResponses[category];
            for (const keyword of categoryData.keywords) {
                if (containsKeyword(normalizedText, keyword)) {
                    botReply = getRandomResponse(categoryData.responses);
                    break;
                }
            }
            if (botReply) break;
        }
    }

    // If no category matched, use default response
    if (!botReply) {
        botReply = getRandomResponse(chatbotResponses.default.responses);
    }
    
    // Show typing indicator and add response after delay
    showTypingIndicator();
    
    // Variable delay between 1-2 seconds for more natural feeling
    const delay = 1000 + Math.random() * 1000;
    
    setTimeout(() => {
        hideTypingIndicator();
        addMessage(botReply, 'received');
        updateSendButtonState();
    }, delay);
}

// Load existing messages on page load
function loadMessages() {
    // Clear chat box (preserve emptyState element if present)
    const frag = document.createDocumentFragment();

    if (!messages || messages.length === 0) {
        // keep empty state visible
        return;
    }

    hideEmptyState();

    messages.forEach(msg => {
        const messageElement = createMessageElement(msg.text, msg.type, msg.timestamp, msg.id || undefined);
        frag.appendChild(messageElement);
    });

    chatBox.appendChild(frag);
    scrollToBottom(false);
}

// Event listener for send button
sendButton.addEventListener('click', () => {
    const text = messageInput.value.trim();
    if (text && !sendButton.disabled) {
        addMessage(text, 'sent');
        simulateChatbotResponse(text); // Trigger chatbot
        messageInput.value = ''; // Clear input
        messageInput.focus(); // Refocus input
    }
});

// Handle Enter to send, Shift+Enter for newline
messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        if (e.shiftKey) {
            // allow newline
            return;
        }
        if (!sendButton.disabled) {
            e.preventDefault();
            sendButton.click();
        }
    }
});

// Prevent huge pastes
messageInput.addEventListener('paste', (e) => {
    const text = (e.clipboardData || window.clipboardData).getData('text');
    if (text && text.length > 5000) {
        e.preventDefault();
        const truncated = text.slice(0, 2000);
        const start = messageInput.selectionStart || 0;
        const end = messageInput.selectionEnd || 0;
        const value = messageInput.value;
        messageInput.value = value.slice(0, start) + truncated + value.slice(end);
    }
});

// Event listener for input focus styling
messageInput.addEventListener('focus', () => {
    messageInput.style.transition = 'all 0.3s ease';
});

// Enable/disable send button based on input validity
function updateSendButtonState() {
    const valid = validateMessage(messageInput.value);
    sendButton.disabled = !valid;
}

messageInput.addEventListener('input', updateSendButtonState);
updateSendButtonState();

// Clear chat, from the button in the header
function clearChat(confirmAction = true) {
    if (confirmAction && !confirm('Clear chat history? This cannot be undone.')) return;
    messages = [];
    saveMessages();
    // Remove message nodes
    chatBox.querySelectorAll('.message-wrapper').forEach(n => n.remove());
    if (emptyState) emptyState.classList.remove('hidden');
}

document.getElementById('clearButton').addEventListener('click', () => clearChat());

// Initial load
loadMessages();

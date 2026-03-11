(() => {
  const CHAT_KEY = 'zenith_chat_state_v1';
  const PUBLIC_PATH_BLOCKLIST = ['/admin/', '/client/', '/staff/'];

  /* ── Storage crash protection ── */
  let _chatMem = null;
  function safeRead(key) {
    try { return sessionStorage.getItem(key); }
    catch { return _chatMem; }
  }
  function safeWrite(key, value) {
    try { sessionStorage.setItem(key, value); }
    catch { _chatMem = value; }
  }

  function isPublicPage() {
    const path = window.location.pathname.toLowerCase().replace(/\\/g, '/');
    return !PUBLIC_PATH_BLOCKLIST.some((blocked) => path.includes(blocked));
  }

  function loadState() {
    try {
      const parsed = JSON.parse(safeRead(CHAT_KEY) || '{}');
      return {
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        unread: Number.isFinite(parsed.unread) ? parsed.unread : 0,
        welcomeShown: Boolean(parsed.welcomeShown)
      };
    } catch (error) {
      return { messages: [], unread: 0, welcomeShown: false };
    }
  }

  function saveState(state) {
    safeWrite(CHAT_KEY, JSON.stringify(state));
  }

  /* ── Legacy markup normalizer ── */
  function normalizeLegacyMarkup(button, panel) {
    button.classList.add('chat-widget-btn');
    panel.classList.add('chat-panel');

    const legacyBadge = button.querySelector('#chat-badge');
    if (legacyBadge && !button.querySelector('#chat-unread-badge')) {
      legacyBadge.id = 'chat-unread-badge';
    }
    const legacySend = panel.querySelector('#chat-send');
    if (legacySend && !panel.querySelector('#chat-send-btn')) {
      legacySend.id = 'chat-send-btn';
    }
    const legacyMessages = panel.querySelector('#chat-messages');
    if (legacyMessages) legacyMessages.classList.add('overflow-y-auto');
  }

  function ensureWidgetMarkup() {
    let button = document.getElementById('chat-widget-btn');
    let panel = document.getElementById('chat-widget-panel');

    if (button && panel) {
      return { button, panel };
    }

    const wrapper = document.createElement('div');
    wrapper.id = 'chat-widget-root';
    wrapper.innerHTML = `
      <button id="chat-widget-btn" class="chat-widget-btn fixed bottom-6 right-6 w-14 h-14 rounded-full flex items-center justify-center text-[#f0f0ee] text-xl z-[9000] transition-transform shadow-lg cursor-pointer" aria-label="Open chat">
        <i class="fa-solid fa-comment-dots"></i>
        <span id="chat-unread-badge" class="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-red-500 border-2 border-[rgba(255,255,255,0.07)] text-[10px] font-bold leading-none flex items-center justify-center">0</span>
      </button>

      <div id="chat-widget-panel" class="chat-panel fixed bottom-6 right-6 w-[min(92vw,22rem)] max-h-[70vh] bg-light rounded-2xl shadow-2xl z-[9001] flex flex-col overflow-hidden border border-[rgba(255,255,255,0.07)]" aria-live="polite">
        <div class="bg-accent-gradient py-4 px-5 text-[#f0f0ee] flex justify-between items-center">
          <div class="flex items-center gap-2">
            <i class="fa-solid fa-headset"></i>
            <h4 class="font-bold">Chat with Zenith Lab</h4>
          </div>
          <button id="chat-close-btn" class="hover:opacity-70 transition-opacity" aria-label="Close chat">
            <i class="fa-solid fa-chevron-down"></i>
          </button>
        </div>
        <div id="chat-messages" class="p-4 flex-1 min-h-[280px] max-h-[52vh] bg-dark flex flex-col gap-3 overflow-y-auto"></div>
        <div class="p-4 bg-light border-t border-[rgba(255,255,255,0.07)] flex gap-2">
          <input id="chat-input" type="text" placeholder="Type a message..." class="w-full bg-light border-none rounded-full px-4 text-sm focus:ring-1 focus:ring-primary" />
          <button id="chat-send-btn" class="w-10 h-10 rounded-full bg-primary text-[#f0f0ee] flex items-center justify-center hover:opacity-90 flex-shrink-0" aria-label="Send message">
            <i class="fa-solid fa-paper-plane text-xs"></i>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(wrapper);
    button = document.getElementById('chat-widget-btn');
    panel = document.getElementById('chat-widget-panel');

    return { button, panel };
  }

  function createMessageBubble(message) {
    const row = document.createElement('div');
    row.className = message.from === 'client' ? 'flex justify-end' : 'flex justify-start';

    const bubble = document.createElement('div');
    bubble.className = message.from === 'client'
      ? 'max-w-[86%] bg-primary text-[#f0f0ee] p-3 rounded-2xl rounded-tr-sm text-sm shadow-sm'
      : 'max-w-[86%] bg-light text-[#8a8a8a] p-3 rounded-2xl rounded-tl-sm text-sm border border-[rgba(255,255,255,0.07)] shadow-sm';

    bubble.textContent = message.text;
    row.appendChild(bubble);
    return row;
  }

  function createTypingBubble() {
    const row = document.createElement('div');
    row.className = 'flex justify-start';
    row.id = 'chat-typing-row';

    const bubble = document.createElement('div');
    bubble.className = 'max-w-[86%] bg-light text-[#555558] p-3 rounded-2xl rounded-tl-sm text-sm border border-[rgba(255,255,255,0.07)] shadow-sm';
    bubble.innerHTML = '<span class="inline-flex gap-1"><span class="w-2 h-2 rounded-full bg-[#555558] animate-bounce" style="animation-delay:0ms"></span><span class="w-2 h-2 rounded-full bg-[#555558] animate-bounce" style="animation-delay:120ms"></span><span class="w-2 h-2 rounded-full bg-[#555558] animate-bounce" style="animation-delay:240ms"></span></span>';

    row.appendChild(bubble);
    return row;
  }

  function scrollToBottom(messagesContainer) {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function renderMessages(container, state) {
    container.innerHTML = '';
    state.messages.forEach((message) => {
      container.appendChild(createMessageBubble(message));
    });
    scrollToBottom(container);
  }

  function updateUnreadBadge(button, state) {
    const badge = button.querySelector('#chat-unread-badge') || button.querySelector('span');
    if (!badge) return;

    badge.textContent = String(state.unread);
    badge.style.display = state.unread > 0 ? 'flex' : 'none';
  }

  function pushMessage(state, message) {
    state.messages.push(message);
    if (state.messages.length > 60) {
      state.messages = state.messages.slice(-60);
    }
  }

  async function logChatToMessageThread(text) {
    const newMessage = { from: 'client', text, time: new Date().toISOString() };

    if (typeof window !== 'undefined' && window.ZenithSupabase) {
      try {
        const threads = await window.ZenithSupabase.getRows('messages', {
          orderBy: 'createdAt',
          ascending: false
        });
        let chatThread = threads.find((t) => t.subject === 'Website Chat');
        if (!chatThread) {
          await window.ZenithSupabase.insertRow('messages', {
            name: 'Website Visitor',
            email: 'visitor@web.chat',
            subject: 'Website Chat',
            messages: [newMessage],
            unread: true,
            status: 'new'
          });
          return;
        }

        const nextMessages = (Array.isArray(chatThread.messages) ? chatThread.messages : []).concat(newMessage);
        await window.ZenithSupabase.updateRow('messages', chatThread.id, {
          messages: nextMessages,
          unread: true,
          status: 'client_replied'
        });
        return;
      } catch (error) {
        // Ignore logging failures for chat UX continuity.
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!isPublicPage()) return;

    const { button, panel } = ensureWidgetMarkup();

    // Normalize any legacy markup mismatches
    normalizeLegacyMarkup(button, panel);

    const closeBtn = document.getElementById('chat-close-btn');
    const sendBtn = document.getElementById('chat-send-btn');
    const input = document.getElementById('chat-input');
    const messages = document.getElementById('chat-messages');

    if (!button || !panel || !closeBtn || !sendBtn || !input || !messages) return;

    const state = loadState();
    renderMessages(messages, state);
    updateUnreadBadge(button, state);

    // Start with panel hidden
    panel.style.display = 'none';

    const openPanel = () => {
      panel.style.display = 'flex';
      panel.classList.add('open');
      button.style.transform = 'scale(0)';
      button.style.pointerEvents = 'none';
      state.unread = 0;
      updateUnreadBadge(button, state);
      saveState(state);

      if (!state.welcomeShown) {
        const typing = createTypingBubble();
        messages.appendChild(typing);
        scrollToBottom(messages);

        window.setTimeout(() => {
          const typingRow = document.getElementById('chat-typing-row');
          if (typingRow) typingRow.remove();

          const welcome = {
            from: 'team',
            text: 'Welcome to Zenith Lab. Tell us what you are building and we will map the best next step.'
          };
          pushMessage(state, welcome);
          messages.appendChild(createMessageBubble(welcome));
          scrollToBottom(messages);
          state.welcomeShown = true;
          saveState(state);
        }, 900);
      }
    };

    const closePanel = () => {
      panel.style.display = 'none';
      panel.classList.remove('open');
      button.style.transform = 'scale(1)';
      button.style.pointerEvents = 'auto';
    };

    const queueTeamReply = () => {
      const typing = createTypingBubble();
      messages.appendChild(typing);
      scrollToBottom(messages);

      window.setTimeout(() => {
        const typingRow = document.getElementById('chat-typing-row');
        if (typingRow) typingRow.remove();

        const reply = {
          from: 'team',
          text: 'Thanks. A creative lead can follow up in this chat or by email. Share your timeline and budget range.'
        };

        pushMessage(state, reply);
        messages.appendChild(createMessageBubble(reply));
        scrollToBottom(messages);

        if (!panel.classList.contains('open')) {
          state.unread += 1;
          updateUnreadBadge(button, state);
        }

        saveState(state);
      }, 1100);
    };

    const sendMessage = () => {
      const text = input.value.trim();
      if (!text) return;

      const outgoing = { from: 'client', text };
      pushMessage(state, outgoing);
      messages.appendChild(createMessageBubble(outgoing));
      input.value = '';
      scrollToBottom(messages);
      saveState(state);

      logChatToMessageThread(text);

      queueTeamReply();
    };

    button.addEventListener('click', openPanel);
    closeBtn.addEventListener('click', closePanel);
    sendBtn.addEventListener('click', sendMessage);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
      }
    });
  });
})();




(() => {
  const AUTH_KEY = 'zenith_admin_auth';
  const ROLE_KEY = 'zenith_admin_role';
  const NAME_KEY = 'zenith_admin_name';
  const NOTIF_KEY = 'zenith_admin_notifications';
  const NOTIF_UNREAD_KEY = 'zenith_admin_notifications_unread';
  const LOG_KEY = 'zenith_admin_activity_log';
  const ACCENT_KEY = 'zenith_admin_accent';

  const randomNotifications = [
    'New order received from Premium Store.',
    'Client uploaded revised brief.',
    'Payment confirmed for order ZL-781245.',
    'Staff member submitted a testimonial edit.',
    'Portfolio reorder request is pending approval.',
    'A client message needs response in inbox.'
  ];

  function safeJsonParse(raw, fallback) {
    try {
      return JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function getRole() {
    return sessionStorage.getItem(ROLE_KEY) || localStorage.getItem(ROLE_KEY) || 'staff';
  }

  function getAdminName() {
    return sessionStorage.getItem(NAME_KEY) || localStorage.getItem(NAME_KEY) || (getRole() === 'owner' ? 'Studio Owner' : 'Staff Member');
  }

  function getNotifications() {
    const parsed = safeJsonParse(sessionStorage.getItem(NOTIF_KEY) || '[]', []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function saveNotifications(notifications) {
    sessionStorage.setItem(NOTIF_KEY, JSON.stringify(notifications.slice(0, 30)));
  }

  function getUnread() {
    return Number(sessionStorage.getItem(NOTIF_UNREAD_KEY) || '0');
  }

  function setUnread(value) {
    sessionStorage.setItem(NOTIF_UNREAD_KEY, String(Math.max(0, value)));
  }

  function getLog() {
    const parsed = safeJsonParse(sessionStorage.getItem(LOG_KEY) || '[]', []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function saveLog(entries) {
    sessionStorage.setItem(LOG_KEY, JSON.stringify(entries.slice(0, 200)));
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function logAction(action, item) {
    const logs = getLog();
    logs.unshift({
      timestamp: nowISO(),
      role: getRole(),
      action,
      item
    });
    saveLog(logs);
    renderActivityViews();
  }

  function formatTime(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return 'Unknown';
    }

    return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }

  function showToast(message) {
    let stack = document.getElementById('toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.id = 'toast-stack';
      document.body.appendChild(stack);
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<strong>Notification</strong><div class="notification-meta">${message}</div>`;
    stack.appendChild(toast);

    window.setTimeout(() => {
      toast.remove();
    }, 3600);
  }

  function renderNotifications() {
    const list = document.getElementById('notification-list');
    const unreadEl = document.getElementById('admin-notif-unread');
    if (!list || !unreadEl) {
      return;
    }

    const notifications = getNotifications();
    list.innerHTML = notifications.length
      ? notifications.slice(0, 12).map((item) => `
        <div class="notification-item">
          <div>${item.text}</div>
          <div class="notification-meta">${formatTime(item.timestamp)}</div>
        </div>
      `).join('')
      : '<div class="notification-item">No notifications yet.</div>';

    const unread = getUnread();
    unreadEl.textContent = String(unread);
    unreadEl.style.display = unread > 0 ? 'flex' : 'none';
  }

  function pushNotification(text, silent = false) {
    const notifications = getNotifications();
    notifications.unshift({ text, timestamp: nowISO() });
    saveNotifications(notifications);
    if (!silent) {
      setUnread(getUnread() + 1);
      showToast(text);
    }
    renderNotifications();
  }

  function renderActivityViews() {
    const logs = getLog();

    const feed = document.getElementById('activity-feed');
    if (feed) {
      feed.innerHTML = logs.slice(0, 10).map((entry) => `
        <div class="card" style="padding:0.65rem 0.8rem; margin-bottom:0.55rem;">
          <strong>${entry.action}</strong> - ${entry.item}
          <div class="notification-meta">${entry.role.toUpperCase()} • ${formatTime(entry.timestamp)}</div>
        </div>
      `).join('') || '<p class="notification-meta">No activity yet.</p>';
    }

    const table = document.getElementById('activity-log-table-body');
    if (table) {
      const filterEl = document.getElementById('activity-filter');
      const roleFilter = filterEl ? filterEl.value : 'all';
      const filtered = roleFilter === 'all' ? logs : logs.filter((entry) => entry.role === roleFilter);

      table.innerHTML = filtered.map((entry) => `
        <tr>
          <td>${formatTime(entry.timestamp)}</td>
          <td>${entry.role}</td>
          <td>${entry.action}</td>
          <td>${entry.item}</td>
        </tr>
      `).join('') || '<tr><td colspan="4">No activity entries yet.</td></tr>';
    }
  }

  function applyAccentColor() {
    const accent = sessionStorage.getItem(ACCENT_KEY);
    if (accent) {
      document.documentElement.style.setProperty('--primary', accent);
    }
  }

  function enforceAuth() {
    if (document.body.dataset.adminAuth === 'skip') {
      return true;
    }

    let authenticated = sessionStorage.getItem(AUTH_KEY) === 'true';
    if (!authenticated && window.ZenithPortalAuth && typeof window.ZenithPortalAuth.isAdminLoggedIn === 'function') {
      authenticated = window.ZenithPortalAuth.isAdminLoggedIn();
      if (authenticated) {
        sessionStorage.setItem(AUTH_KEY, 'true');
      }
    }
    if (!authenticated && localStorage.getItem(AUTH_KEY) === 'true') {
      // Keep legacy/session-only checks compatible with portal-auth localStorage auth.
      sessionStorage.setItem(AUTH_KEY, 'true');
      if (!sessionStorage.getItem(ROLE_KEY) && localStorage.getItem(ROLE_KEY)) {
        sessionStorage.setItem(ROLE_KEY, localStorage.getItem(ROLE_KEY));
      }
      if (!sessionStorage.getItem(NAME_KEY) && localStorage.getItem(NAME_KEY)) {
        sessionStorage.setItem(NAME_KEY, localStorage.getItem(NAME_KEY));
      }
      authenticated = true;
    }
    if (!authenticated) {
      window.location.href = 'login.html';
      return false;
    }

    return true;
  }

  function enforceOwnerOnly() {
    if (document.body.dataset.ownerOnly !== 'true') {
      return;
    }

    if (getRole() === 'owner') {
      return;
    }

    const content = document.getElementById('page-content');
    if (!content) {
      return;
    }

    content.innerHTML = `
      <section class="card access-denied">
        <h2>Access Denied</h2>
        <p class="notification-meta">Owner role required for this page. You are signed in as Staff.</p>
      </section>
    `;
  }

  function hydrateTopbar() {
    const roleTargets = document.querySelectorAll('[data-admin-role]');
    roleTargets.forEach((el) => {
      el.textContent = getRole();
    });

    const nameTargets = document.querySelectorAll('[data-admin-name]');
    nameTargets.forEach((el) => {
      el.textContent = getAdminName();
    });

    const path = window.location.pathname.split('/').pop();
    document.querySelectorAll('.nav-link').forEach((link) => {
      const href = link.getAttribute('href');
      if (href === path) {
        link.classList.add('active');
      }
    });
  }

  function setupNotificationUI() {
    const btn = document.getElementById('admin-notif-btn');
    const dropdown = document.getElementById('admin-notif-dropdown');
    if (!btn || !dropdown) {
      return;
    }

    btn.addEventListener('click', () => {
      dropdown.classList.toggle('open');
      if (dropdown.classList.contains('open')) {
        setUnread(0);
        renderNotifications();
      }
    });

    document.addEventListener('click', (event) => {
      if (!event.target.closest('.notif-anchor')) {
        dropdown.classList.remove('open');
      }
    });

    if (!getNotifications().length) {
      pushNotification('Welcome back. Admin workspace is ready.', true);
    }

    renderNotifications();

    window.setInterval(() => {
      const text = randomNotifications[Math.floor(Math.random() * randomNotifications.length)];
      pushNotification(text);
    }, 45000);
  }

  async function refreshSidebarMessageBadge() {
    const badges = document.querySelectorAll('.admin-sidebar a[href="messages.html"] .badge, #sidebar-msg-badge');
    if (!badges.length || typeof window._supabase === 'undefined') {
      return;
    }
    try {
      const { count } = await _supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'unread');
      const nextValue = Number.isFinite(count) ? count : 0;
      badges.forEach((badge) => {
        badge.textContent = String(nextValue);
      });
    } catch (error) {
      console.warn('[ZenithAdmin] sidebar message badge sync failed:', error);
    }
  }

  function bindLogDelegation() {
    document.addEventListener('click', (event) => {
      const target = event.target.closest('[data-log-action]');
      if (!target) {
        return;
      }

      logAction(target.dataset.logAction, target.dataset.logItem || 'General');
    });
  }

  function bindActivityFilter() {
    const filterEl = document.getElementById('activity-filter');
    if (!filterEl) {
      return;
    }

    filterEl.addEventListener('change', () => {
      renderActivityViews();
    });
  }

  window.ZenithAdmin = {
    getRole,
    getAdminName,
    logAction,
    getLog,
    pushNotification,
    refreshSidebarMessageBadge,
    setAccent(accent) {
      sessionStorage.setItem(ACCENT_KEY, accent);
      applyAccentColor();
    },
    async logout() {
      sessionStorage.removeItem(AUTH_KEY);
      sessionStorage.removeItem(ROLE_KEY);
      sessionStorage.removeItem(NAME_KEY);
      localStorage.removeItem(AUTH_KEY);
      localStorage.removeItem(ROLE_KEY);
      localStorage.removeItem(NAME_KEY);
      if (window.ZenithPortalAuth && typeof window.ZenithPortalAuth.logoutAdmin === 'function') {
        await window.ZenithPortalAuth.logoutAdmin();
      }
      window.location.href = 'login.html';
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    (async () => {
      applyAccentColor();
      if (window.ZenithPortalAuth && typeof window.ZenithPortalAuth.ready === 'function') {
        await window.ZenithPortalAuth.ready();
      }
      if (!enforceAuth()) {
        return;
      }

      hydrateTopbar();
      setupNotificationUI();
      bindLogDelegation();
      bindActivityFilter();
      enforceOwnerOnly();
      renderActivityViews();
      await refreshSidebarMessageBadge();
      window.setInterval(refreshSidebarMessageBadge, 30000);
    })();
  });
})();

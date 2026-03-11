(() => {
  const SUPABASE_URL = 'https://quwrxiwtbziecepefjgs.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF1d3J4aXd0YnppZWNlcGVmamdzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI1MzI0MjksImV4cCI6MjA4ODEwODQyOX0._eGFW4Ac12fXuoU3gVPLyUscrrLFWplYfnRp3L1fmdQ';

  const FALLBACK_MAP = {
    profiles: 'profiles',
    messages: 'messages',
    portfolio: 'portfolioItems',
    blog_posts: 'blogPosts',
    assets: 'storeAssets',
    orders: 'orders',
    team: 'teamMembers',
    testimonials: 'testimonials',
    staff_accounts: 'staffAccounts',
    client_projects: 'clientProjects',
    client_downloads: 'clientDownloads'
  };

  const SEED_METHOD_MAP = {
    portfolioItems: 'seedPortfolioItems',
    storeAssets: 'seedStoreAssets',
    orders: 'seedOrders',
    teamMembers: 'seedTeamMembers',
    testimonials: 'seedTestimonials',
    blogPosts: 'seedBlogPosts',
    staffAccounts: 'seedStaffAccounts',
    messages: 'seedMessages',
    clientProjects: 'seedClientProjects',
    clientDownloads: 'seedClientDownloads'
  };

  const TABLE_DEFAULT_COLUMNS = {
    messages: ['id', 'name', 'email', 'subject', 'message', 'status', 'source', 'created_at'],
    portfolio: ['id', 'title', 'description', 'category', 'thumbnail_url', 'project_url', 'tags', 'featured', 'status', 'created_at'],
    blog_posts: ['id', 'title', 'slug', 'excerpt', 'content', 'cover_url', 'tags', 'author', 'status', 'published_at', 'created_at'],
    assets: ['id', 'title', 'description', 'category', 'price_usd', 'price_bdt', 'preview_url', 'download_url', 'tags', 'featured', 'status', 'created_at'],
    orders: ['id', 'client_name', 'client_email', 'items', 'total_usd', 'total_bdt', 'currency', 'payment_method', 'payment_status', 'status', 'notes', 'created_at'],
    team: ['id', 'name', 'role', 'bio', 'avatar_url', 'skills', 'social_links', 'order_index', 'created_at'],
    testimonials: ['id', 'client_name', 'client_company', 'avatar_url', 'message', 'rating', 'status', 'created_at'],
    staff_accounts: ['id', 'name', 'email', 'role', 'permissions', 'active', 'created_at'],
    client_projects: ['id', 'client_email', 'title', 'description', 'status', 'progress', 'deliverables', 'due_date', 'created_at'],
    client_downloads: ['id', 'client_email', 'title', 'file_type', 'file_size', 'download_url', 'order_id', 'created_at']
  };

  const WRITE_ALIASES = {
    portfolio: { imageUrl: 'thumbnail_url', projectUrl: 'project_url' },
    blog_posts: { imageUrl: 'cover_url', date: 'published_at' },
    assets: { name: 'title', imageUrl: 'preview_url', priceUSD: 'price_usd', priceBDT: 'price_bdt' },
    orders: { customer: 'client_name', email: 'client_email', amount: 'total_usd', date: 'created_at' },
    team: { photoUrl: 'avatar_url' },
    testimonials: { name: 'client_name', company: 'client_company', text: 'message' },
    staff_accounts: { tempPassword: 'permissions' },
    client_projects: { clientEmail: 'client_email', dueDate: 'due_date', updates: 'deliverables' },
    client_downloads: { clientEmail: 'client_email', name: 'title', type: 'file_type', size: 'file_size', date: 'created_at' },
    messages: { messages: 'message' }
  };

  const ARRAY_FIELDS = new Set(['tags', 'messages', 'updates', 'imagery', 'images', 'skills']);
  const BOOL_FIELDS = new Set(['published', 'featured', 'unread', 'active']);
  const NUMBER_FIELDS = new Set(['priceUSD', 'priceBDT', 'progress', 'amount', 'views', 'stock', 'inventory', 'rating', 'totalUsd', 'totalBdt']);

  const tableColumns = {};
  Object.keys(TABLE_DEFAULT_COLUMNS).forEach((table) => {
    tableColumns[table] = new Set(TABLE_DEFAULT_COLUMNS[table]);
  });

  const hasSupabaseCDN = typeof window !== 'undefined' && window.supabase && typeof window.supabase.createClient === 'function';
  const supabase = hasSupabaseCDN ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function fallbackCollection(table, explicitFallback) {
    return explicitFallback || FALLBACK_MAP[table] || table;
  }

  function fallbackDB() {
    return typeof window !== 'undefined' && window.ZenithPortalDB ? window.ZenithPortalDB : null;
  }

  function seedFallbackCollection(db, collection) {
    if (!db || !collection) return;
    const seedMethod = SEED_METHOD_MAP[collection];
    if (seedMethod && typeof db[seedMethod] === 'function') db[seedMethod]();
  }

  function toSnake(str) {
    return String(str).replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
  }

  function toCamel(str) {
    return String(str).replace(/_([a-z])/g, (_, c) => c.toUpperCase());
  }

  function parseMaybeJSON(value) {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    if (!trimmed || (trimmed[0] !== '[' && trimmed[0] !== '{')) return value;
    try {
      return JSON.parse(trimmed);
    } catch (error) {
      return value;
    }
  }

  function normalizeBoolean(value) {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') return value.toLowerCase() === 'true' || value === '1';
    return !!value;
  }

  function normalizeNumber(value) {
    if (typeof value === 'number') return value;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function slugify(value) {
    return String(value || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 100);
  }

  function normalizeRow(table, row) {
    if (!row || typeof row !== 'object') return row;

    const normalized = {};
    Object.keys(row).forEach((key) => {
      const camelKey = toCamel(key);
      let value = parseMaybeJSON(row[key]);

      if (ARRAY_FIELDS.has(camelKey) && !Array.isArray(value)) {
        if (value == null || value === '') value = [];
        if (typeof value === 'string') value = value.split(',').map((t) => t.trim()).filter(Boolean);
      }

      if (BOOL_FIELDS.has(camelKey)) value = normalizeBoolean(value);
      if (NUMBER_FIELDS.has(camelKey)) value = normalizeNumber(value);

      normalized[camelKey] = value;
      normalized[key] = value;
    });

    if (normalized.created_at && !normalized.createdAt) normalized.createdAt = normalized.created_at;
    if (normalized.updated_at && !normalized.updatedAt) normalized.updatedAt = normalized.updated_at;
    if (normalized.client_email && !normalized.clientEmail) normalized.clientEmail = normalized.client_email;
    if (normalized.due_date && !normalized.dueDate) normalized.dueDate = normalized.due_date;
    if (normalized.download_url && !normalized.downloadUrl) normalized.downloadUrl = normalized.download_url;
    if (normalized.price_usd != null && normalized.priceUSD == null) normalized.priceUSD = normalizeNumber(normalized.price_usd);
    if (normalized.price_bdt != null && normalized.priceBDT == null) normalized.priceBDT = normalizeNumber(normalized.price_bdt);

    if (table === 'portfolio') {
      normalized.imageUrl = normalized.thumbnailUrl || normalized.thumbnail_url || normalized.imageUrl || '';
      normalized.projectUrl = normalized.projectUrl || normalized.project_url || '';
      normalized.published = String(normalized.status || '').toLowerCase() === 'published';
    }

    if (table === 'blog_posts') {
      normalized.imageUrl = normalized.coverUrl || normalized.cover_url || normalized.imageUrl || '';
      normalized.published = String(normalized.status || '').toLowerCase() === 'published';
      normalized.date = normalized.publishedAt || normalized.published_at || normalized.createdAt || normalized.date;
    }

    if (table === 'assets') {
      normalized.name = normalized.title || normalized.name;
      normalized.imageUrl = normalized.previewUrl || normalized.preview_url || normalized.imageUrl || '';
      normalized.published = String(normalized.status || '').toLowerCase() === 'published';
    }

    if (table === 'orders') {
      normalized.customer = normalized.clientName || normalized.client_name || normalized.customer || '';
      normalized.email = normalized.clientEmail || normalized.client_email || normalized.email || '';
      normalized.amount = normalizeNumber(normalized.totalUsd ?? normalized.total_usd ?? normalized.amount);
      normalized.date = normalized.createdAt || normalized.created_at || normalized.date;
      if (Array.isArray(normalized.items) && normalized.items.length) {
        const firstItem = normalized.items[0];
        normalized.item = firstItem.name || firstItem.title || firstItem.item || normalized.item || '';
      } else if (normalized.items && typeof normalized.items === 'object') {
        normalized.item = normalized.items.name || normalized.items.title || normalized.item || '';
      }
    }

    if (table === 'team') {
      normalized.photoUrl = normalized.avatarUrl || normalized.avatar_url || normalized.photoUrl || '';
    }

    if (table === 'testimonials') {
      normalized.name = normalized.clientName || normalized.client_name || normalized.name || '';
      normalized.company = normalized.clientCompany || normalized.client_company || normalized.company || '';
      normalized.text = normalized.message || normalized.text || '';
    }

    if (table === 'staff_accounts') {
      const permissions = parseMaybeJSON(normalized.permissions);
      if (permissions && typeof permissions === 'object') {
        normalized.permissions = permissions;
        normalized.tempPassword = permissions.tempPassword || permissions.temp_password || normalized.tempPassword || '';
      }
    }

    if (table === 'client_projects') {
      const deliverables = parseMaybeJSON(normalized.deliverables);
      if (deliverables && typeof deliverables === 'object') {
        normalized.deliverables = deliverables;
        if (Array.isArray(deliverables.updates)) normalized.updates = deliverables.updates;
      } else if (Array.isArray(deliverables)) {
        normalized.updates = deliverables;
      }
      if (!Array.isArray(normalized.updates)) normalized.updates = [];
    }

    if (table === 'client_downloads') {
      normalized.name = normalized.title || normalized.name || '';
      normalized.type = normalized.fileType || normalized.file_type || normalized.type || '';
      normalized.size = normalized.fileSize || normalized.file_size || normalized.size || '';
      normalized.date = normalized.createdAt || normalized.created_at || normalized.date;
    }

    if (table === 'messages') {
      let threadMessages = [];
      const rawMessage = normalized.message;
      const parsedThread = parseMaybeJSON(rawMessage);
      if (Array.isArray(parsedThread)) {
        threadMessages = parsedThread;
      } else if (typeof rawMessage === 'string' && rawMessage.trim()) {
        threadMessages = [{
          from: 'client',
          text: rawMessage,
          time: normalized.createdAt || new Date().toISOString()
        }];
      }
      normalized.messages = threadMessages;
      const status = String(normalized.status || '').toLowerCase();
      normalized.unread = ['unread', 'new', 'client_replied'].includes(status);
    }

    return normalized;
  }

  function cacheColumns(table, rows) {
    if (!Array.isArray(rows) || rows.length === 0) return;
    if (!tableColumns[table]) tableColumns[table] = new Set();
    rows.forEach((row) => {
      Object.keys(row || {}).forEach((key) => tableColumns[table].add(key));
    });
  }

  function bestWriteKey(table, inputKey) {
    const cols = tableColumns[table];
    if (!cols || cols.size === 0) return inputKey;
    if (cols.has(inputKey)) return inputKey;

    const snake = toSnake(inputKey);
    if (cols.has(snake)) return snake;

    const camel = toCamel(inputKey);
    if (cols.has(camel)) return camel;

    return null;
  }

  function transformPayloadForTable(table, payload) {
    const next = { ...(payload || {}) };

    if (table === 'messages') {
      if (Array.isArray(next.messages)) {
        next.message = JSON.stringify(next.messages);
        delete next.messages;
      }
      if (typeof next.unread !== 'undefined' && typeof next.status === 'undefined') {
        next.status = next.unread ? 'unread' : 'read';
      }
      if (!next.source) next.source = 'portal';
    }

    if (table === 'portfolio' || table === 'assets' || table === 'blog_posts') {
      if (typeof next.published !== 'undefined' && typeof next.status === 'undefined') {
        next.status = next.published ? 'published' : 'draft';
      }
    }

    if (table === 'blog_posts') {
      if (next.date && !next.published_at) next.published_at = next.date;
      if (!next.slug && next.title) next.slug = slugify(next.title);
      if (next.category && !next.tags) next.tags = [next.category];
      if (next.published === true && !next.published_at) next.published_at = new Date().toISOString();
    }

    if (table === 'assets') {
      if (next.name && !next.title) next.title = next.name;
    }

    if (table === 'orders') {
      if (next.item && !next.items) next.items = [{ name: next.item }];
      if (typeof next.amount !== 'undefined' && typeof next.total_usd === 'undefined') next.total_usd = normalizeNumber(next.amount);
    }

    if (table === 'client_projects') {
      if (Array.isArray(next.updates) && typeof next.deliverables === 'undefined') {
        next.deliverables = { updates: next.updates };
      }
    }

    if (table === 'staff_accounts') {
      if (next.tempPassword && typeof next.permissions === 'undefined') {
        next.permissions = { tempPassword: next.tempPassword };
      }
    }

    if (table === 'testimonials') {
      if (next.name && !next.client_name) next.client_name = next.name;
      if (next.company && !next.client_company) next.client_company = next.company;
      if (next.text && !next.message) next.message = next.text;
    }

    return next;
  }

  function prepareWritePayload(table, payload) {
    const aliases = WRITE_ALIASES[table] || {};
    const transformed = transformPayloadForTable(table, payload);
    const out = {};

    Object.keys(transformed || {}).forEach((key) => {
      const value = transformed[key];
      if (typeof value === 'undefined') return;

      const candidateKey = aliases[key] || key;
      const resolvedKey = bestWriteKey(table, candidateKey);
      if (!resolvedKey) return;
      out[resolvedKey] = value;
    });

    return out;
  }

  function applyClientFilters(list, options) {
    let rows = Array.isArray(list) ? clone(list) : [];

    if (options && options.filters) {
      Object.entries(options.filters).forEach(([key, expected]) => {
        rows = rows.filter((row) => {
          const candidate = row[key] ?? row[toSnake(key)] ?? row[toCamel(key)];
          return candidate === expected;
        });
      });
    }

    if (options && options.clientEmail) {
      const email = String(options.clientEmail || '').toLowerCase();
      rows = rows.filter((row) => {
        const candidate = String(
          row.clientEmail ||
          row.client_email ||
          row.email ||
          ''
        ).toLowerCase();
        return candidate === email;
      });
    }

    if (options && options.orderBy) {
      const sortKey = options.orderBy;
      rows.sort((a, b) => {
        const av = a[sortKey] ?? a[toSnake(sortKey)] ?? '';
        const bv = b[sortKey] ?? b[toSnake(sortKey)] ?? '';
        if (av === bv) return 0;
        return av > bv ? 1 : -1;
      });
      if (options.ascending === false) rows.reverse();
    }

    if (options && options.limit) rows = rows.slice(0, Number(options.limit));
    return rows;
  }

  async function getRows(table, options = {}) {
    const fallback = fallbackCollection(table, options.fallbackCollection);

    try {
      if (!supabase) throw new Error('Supabase client unavailable');
      let query = supabase.from(table).select(options.columns || '*');

      if (options.filters) {
        Object.entries(options.filters).forEach(([key, value]) => {
          const resolvedKey = bestWriteKey(table, key) || key;
          query = query.eq(resolvedKey, value);
        });
      }

      if (options.orderBy) {
        const resolvedOrderBy = bestWriteKey(table, options.orderBy) || options.orderBy;
        query = query.order(resolvedOrderBy, { ascending: options.ascending !== false });
      }

      if (options.limit && !options.clientEmail) query = query.limit(options.limit);

      const { data, error } = await query;
      if (error) throw error;

      cacheColumns(table, data || []);
      let normalizedRows = (data || []).map((row) => normalizeRow(table, row));
      if (options.clientEmail || (options.limit && options.clientEmail)) {
        normalizedRows = applyClientFilters(normalizedRows, {
          clientEmail: options.clientEmail,
          limit: options.limit
        });
      }
      return normalizedRows;
    } catch (error) {
      const db = fallbackDB();
      if (!db) return [];
      console.warn(`[ZenithSupabase] getRows fallback for ${table}:`, error.message || error);
      seedFallbackCollection(db, fallback);
      const fallbackRows = db.getCollection(fallback).map((row) => normalizeRow(table, row));
      return applyClientFilters(fallbackRows, options);
    }
  }

  async function getRowById(table, id, options = {}) {
    const rows = await getRows(table, {
      ...options,
      filters: {
        ...(options.filters || {}),
        [options.idColumn || 'id']: id
      },
      limit: 1
    });
    return rows[0] || null;
  }

  async function insertRow(table, payload, options = {}) {
    const fallback = fallbackCollection(table, options.fallbackCollection);
    const db = fallbackDB();

    try {
      if (!supabase) throw new Error('Supabase client unavailable');
      const insertPayload = prepareWritePayload(table, payload);
      const { data, error } = await supabase.from(table).insert([insertPayload]).select('*').single();
      if (error) throw error;
      cacheColumns(table, data ? [data] : []);
      return normalizeRow(table, data);
    } catch (error) {
      if (!db) return null;
      console.warn(`[ZenithSupabase] insertRow fallback for ${table}:`, error.message || error);
      return db.addItem(fallback, clone(payload));
    }
  }

  async function updateRow(table, id, payload, options = {}) {
    const fallback = fallbackCollection(table, options.fallbackCollection);
    const db = fallbackDB();
    const idColumn = options.idColumn || 'id';

    try {
      if (!supabase) throw new Error('Supabase client unavailable');
      const updatePayload = prepareWritePayload(table, payload);
      const resolvedIdColumn = bestWriteKey(table, idColumn) || idColumn;
      const { data, error } = await supabase
        .from(table)
        .update(updatePayload)
        .eq(resolvedIdColumn, id)
        .select('*')
        .single();
      if (error) throw error;
      cacheColumns(table, data ? [data] : []);
      return normalizeRow(table, data);
    } catch (error) {
      if (!db) return null;
      console.warn(`[ZenithSupabase] updateRow fallback for ${table}:`, error.message || error);
      return db.updateItem(fallback, id, clone(payload));
    }
  }

  async function deleteRow(table, id, options = {}) {
    const fallback = fallbackCollection(table, options.fallbackCollection);
    const db = fallbackDB();
    const idColumn = options.idColumn || 'id';

    try {
      if (!supabase) throw new Error('Supabase client unavailable');
      const resolvedIdColumn = bestWriteKey(table, idColumn) || idColumn;
      const { error } = await supabase.from(table).delete().eq(resolvedIdColumn, id);
      if (error) throw error;
      return true;
    } catch (error) {
      if (!db) return false;
      console.warn(`[ZenithSupabase] deleteRow fallback for ${table}:`, error.message || error);
      return db.deleteItem(fallback, id);
    }
  }

  window.ZenithSupabase = {
    client: supabase,
    isReady() {
      return !!supabase;
    },
    getRows,
    getRowById,
    insertRow,
    updateRow,
    deleteRow,
    normalizeRow
  };
})();

/**
 * ZenithPortalAuth — Real Supabase-backed authentication for Admin, Staff, and Client portals.
 *
 * HOW IT WORKS:
 *  - Admin/Staff login uses supabase.auth.signInWithPassword()
 *  - Role (owner | staff | client) is stored in the `profiles` table (column: role)
 *  - Session is managed by Supabase (persisted in localStorage automatically)
 *  - isAdminLoggedIn() / getAdminRole() check the live in-memory session cache
 *  - Client auth (Google OAuth + email/password) also uses Supabase
 *
 * REQUIRED SUPABASE SETUP — run once in your SQL editor:
 *
 *   create table if not exists public.profiles (
 *     id uuid references auth.users on delete cascade primary key,
 *     email text,
 *     name text,
 *     role text default 'client',
 *     created_at timestamptz default now()
 *   );
 *   alter table public.profiles enable row level security;
 *   create policy "Own profile read"  on public.profiles for select using (auth.uid() = id);
 *   create policy "Own profile update" on public.profiles for update using (auth.uid() = id);
 *
 *   create or replace function public.handle_new_user()
 *   returns trigger language plpgsql security definer as $$
 *   begin
 *     insert into public.profiles (id, email, name, role)
 *     values (new.id, new.email,
 *             coalesce(new.raw_user_meta_data->>'full_name', new.email),
 *             coalesce(new.raw_user_meta_data->>'role', 'client'))
 *     on conflict (id) do nothing;
 *     return new;
 *   end; $$;
 *
 *   create or replace trigger on_auth_user_created
 *     after insert on auth.users
 *     for each row execute procedure public.handle_new_user();
 *
 *  After creating owner/staff users via Supabase Auth > Users, set their roles:
 *    update profiles set role = 'owner' where email = 'your@email.com';
 *    update profiles set role = 'staff' where email = 'staff@yourdomain.com';
 */

const ZenithPortalAuth = (() => {
  let _session = null;
  let _profile = null;
  let _initPromise = null;

  function client() {
    return typeof _supabase !== 'undefined' ? _supabase : null;
  }

  async function _init() {
    const sb = client();
    if (!sb) return;
    try {
      const { data } = await sb.auth.getSession();
      if (data?.session) {
        _session = data.session;
        await _loadProfile(data.session.user.id);
      }
      sb.auth.onAuthStateChange(async (event, session) => {
        _session = session;
        if (session) await _loadProfile(session.user.id);
        else _profile = null;
      });
    } catch (e) {
      console.warn('[ZenithPortalAuth] init error:', e);
    }
  }

  async function _loadProfile(userId) {
    const sb = client();
    if (!sb || !userId) return;
    try {
      const { data, error } = await sb.from('profiles').select('id,email,name,role').eq('id', userId).single();
      if (!error && data) _profile = data;
    } catch (e) {
      console.warn('[ZenithPortalAuth] profile load error:', e);
    }
  }

  function _ensureInit() {
    if (!_initPromise) _initPromise = _init();
    return _initPromise;
  }

  _ensureInit();

  // ── Admin / Staff ─────────────────────────────────────────────────────────

  async function signInAdmin(email, password) {
    await _ensureInit();
    const sb = client();
    if (!sb) return { success: false, error: 'Supabase not available.' };

    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return { success: false, error: error.message };

    _session = data.session;
    await _loadProfile(data.session.user.id);

    const role = _profile?.role;
    if (role !== 'owner' && role !== 'staff') {
      await sb.auth.signOut();
      _session = null; _profile = null;
      return { success: false, error: 'Access denied. Not an admin or staff account.' };
    }
    return { success: true, role, name: _profile?.name || email };
  }

  function isAdminLoggedIn() {
    if (!_session) return false;
    const role = _profile?.role;
    return role === 'owner' || role === 'staff';
  }

  function getAdminRole() { return _profile?.role || 'staff'; }
  function getAdminName() { return _profile?.name || _session?.user?.email || 'Admin'; }

  async function logoutAdmin() {
    const sb = client();
    if (sb) await sb.auth.signOut();
    _session = null; _profile = null;
  }

  function loginAdmin() { /* legacy no-op */ }

  // ── Staff shims ───────────────────────────────────────────────────────────
  function loginStaff() { /* legacy no-op */ }
  function isStaffLoggedIn() { return isAdminLoggedIn() && getAdminRole() === 'staff'; }
  async function logoutStaff() { await logoutAdmin(); }

  // ── Client ────────────────────────────────────────────────────────────────

  async function signInClient(email, password) {
    await _ensureInit();
    const sb = client();
    if (!sb) return { success: false, error: 'Supabase not available.' };

    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return { success: false, error: error.message };

    _session = data.session;
    await _loadProfile(data.session.user.id);
    return { success: true, name: _profile?.name || email, email };
  }

  function loginClient() { /* legacy no-op — OAuth callback uses onAuthStateChange */ }
  function isClientLoggedIn() { return !!_session?.user; }
  function getClientName() { return _profile?.name || _session?.user?.user_metadata?.full_name || _session?.user?.email || 'Client'; }
  function getClientEmail() { return _session?.user?.email || _profile?.email || ''; }

  async function logoutClient() {
    const sb = client();
    if (sb) await sb.auth.signOut();
    _session = null; _profile = null;
  }

  async function ready() { await _ensureInit(); }

  return {
    signInAdmin, signInClient, ready,
    isAdminLoggedIn, getAdminRole, getAdminName, logoutAdmin, loginAdmin,
    isStaffLoggedIn, loginStaff, logoutStaff,
    isClientLoggedIn, loginClient, getClientName, getClientEmail, logoutClient,
  };
})();

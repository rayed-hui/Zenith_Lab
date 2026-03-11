/**
 * ZenithPortalDB — Lightweight localStorage-backed data store for the Zenith Lab portal.
 * All reads/writes are crash-protected with in-memory fallback.
 */
const ZenithPortalDB = (() => {
    const STORE_KEY = 'zenith_portal_db_v1';
    let _memDB = null;

    function _read() {
        if (_memDB) return _memDB;
        try {
            const raw = localStorage.getItem(STORE_KEY);
            _memDB = raw ? JSON.parse(raw) : {};
        } catch { _memDB = {}; }
        return _memDB;
    }

    function _write() {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(_memDB)); }
        catch { /* in-memory only */ }
    }

    /* ── Generic CRUD ────────────────────────── */
    function getCollection(name) {
        const db = _read();
        if (!db[name]) { db[name] = []; _write(); }
        return JSON.parse(JSON.stringify(db[name]));
    }

    function setCollection(name, data) {
        const db = _read();
        db[name] = data;
        _write();
    }

    function addItem(collection, item) {
        const db = _read();
        if (!db[collection]) db[collection] = [];
        item.id = item.id || _uid();
        item.createdAt = item.createdAt || new Date().toISOString();
        db[collection].push(item);
        _write();
        return item;
    }

    function updateItem(collection, id, updates) {
        const db = _read();
        if (!db[collection]) return null;
        const idx = db[collection].findIndex(i => i.id === id);
        if (idx === -1) return null;
        db[collection][idx] = { ...db[collection][idx], ...updates, updatedAt: new Date().toISOString() };
        _write();
        return db[collection][idx];
    }

    function deleteItem(collection, id) {
        const db = _read();
        if (!db[collection]) return false;
        const before = db[collection].length;
        db[collection] = db[collection].filter(i => i.id !== id);
        _write();
        return db[collection].length < before;
    }

    function getItem(collection, id) {
        const db = _read();
        if (!db[collection]) return null;
        return db[collection].find(i => i.id === id) || null;
    }

    /* ── Profile / Settings ─────────────────── */
    function getProfile() {
        const db = _read();
        return db._profile || { studioName: 'Zenith Lab', accentColor: '#6C3BFF', darkMode: false };
    }

    function setProfile(updates) {
        const db = _read();
        db._profile = { ...getProfile(), ...updates };
        _write();
        return db._profile;
    }

    /* ── Activity Log ───────────────────────── */
    function logActivity(action, item, role) {
        const db = _read();
        if (!db._activityLog) db._activityLog = [];
        db._activityLog.unshift({
            id: _uid(),
            timestamp: new Date().toISOString(),
            role: role || 'system',
            action,
            item
        });
        if (db._activityLog.length > 200) db._activityLog = db._activityLog.slice(0, 200);
        _write();
        // Also keep legacy localStorage key in sync
        try { localStorage.setItem('zenith_admin_activity_log', JSON.stringify(db._activityLog.slice(0, 50))); }
        catch { /* ignore */ }
    }

    function getActivityLog() {
        const db = _read();
        return db._activityLog || [];
    }

    /* ── Seed data ──────────────────────────── */
    function seedIfEmpty(collection, seedFn) {
        const db = _read();
        if (!db[collection] || db[collection].length === 0) {
            db[collection] = seedFn();
            _write();
        }
        return db[collection];
    }

    /* ── Helpers ────────────────────────────── */
    function _uid() {
        return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    }

    function clearAll() {
        _memDB = {};
        try { localStorage.removeItem(STORE_KEY); } catch { }
    }

    /* ── Seed Defaults (called from individual pages) ── */
    function seedPortfolioItems() {
        return seedIfEmpty('portfolioItems', () => [
            { id: _uid(), title: 'Cyber Reality', category: '3D', description: 'Immersive abstract environments for virtual reality experiences.', tags: ['3D', 'VR', 'Abstract'], imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80', featured: true },
            { id: _uid(), title: 'Legacy Reboot', category: 'Game', description: 'Retro game asset collection with modern rendering.', tags: ['Game', 'Retro', 'Assets'], imageUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=800&q=80', featured: false },
            { id: _uid(), title: 'Aura Banking', category: 'Web', description: 'Financial dashboard UI/UX with glassmorphism design.', tags: ['Web', 'UI/UX', 'Finance'], imageUrl: 'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=800&q=80', featured: true },
            { id: _uid(), title: 'Neon Dreams', category: 'Video', description: 'Cinematic motion graphics for brand storytelling.', tags: ['Video', 'Motion', 'Branding'], imageUrl: 'https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?auto=format&fit=crop&w=800&q=80', featured: false },
            { id: _uid(), title: 'Prism UI Kit', category: 'Design', description: 'Comprehensive design system with 200+ components.', tags: ['Design', 'UI Kit', 'Figma'], imageUrl: 'https://images.unsplash.com/photo-1545235617-9465d2a55698?auto=format&fit=crop&w=800&q=80', featured: true },
        ]);
    }

    function seedStoreAssets() {
        return seedIfEmpty('storeAssets', () => [
            { id: _uid(), name: 'Galactic Scene Pack', category: '3D Model', priceUSD: 49, priceBDT: 5488, description: 'High-poly space environment with 12 unique assets.', tags: ['3D', 'Space', 'Environment'], downloadUrl: '#', featured: true },
            { id: _uid(), name: 'Retro Platformer Kit', category: 'Game Asset', priceUSD: 29, priceBDT: 3248, description: 'Complete 2D platformer asset pack with characters, tiles, and UI.', tags: ['Game', '2D', 'Platformer'], downloadUrl: '#', featured: false },
            { id: _uid(), name: 'Aurora Dashboard UI', category: 'UI Kit', priceUSD: 39, priceBDT: 4368, description: 'Premium dark-mode dashboard UI kit for Figma.', tags: ['UI', 'Dashboard', 'Figma'], downloadUrl: '#', featured: true },
            { id: _uid(), name: 'Cinematic LUTs Bundle', category: 'Video Template', priceUSD: 19, priceBDT: 2128, description: '25 cinematic color grading LUTs for Premiere and DaVinci.', tags: ['Video', 'LUT', 'Color'], downloadUrl: '#', featured: false },
            { id: _uid(), name: 'Abstract Shader Pack', category: 'Blender File', priceUSD: 34, priceBDT: 3808, description: '8 procedural shader setups for Blender Cycles/EEVEE.', tags: ['Blender', 'Shader', '3D'], downloadUrl: '#', featured: true },
            { id: _uid(), name: 'Brand Identity Kit', category: 'Graphic Pack', priceUSD: 24, priceBDT: 2688, description: 'Logo templates, social media assets, and brand guidelines.', tags: ['Branding', 'Logo', 'Social'], downloadUrl: '#', featured: false },
        ]);
    }

    function seedOrders() {
        return seedIfEmpty('orders', () => {
            const statuses = ['Pending', 'Processing', 'Fulfilled', 'Pending', 'Processing'];
            const names = ['Sarah Johnson', 'Mike Chen', 'Elena Rossi', 'James Wilson', 'Fatima Al-Rashid'];
            const items = ['Galactic Scene Pack', 'Aurora Dashboard UI', 'Retro Platformer Kit', 'Brand Identity Kit', 'Cinematic LUTs Bundle'];
            const prices = [49, 39, 29, 24, 19];
            return names.map((name, i) => ({
                id: `ZL-${100001 + i}`,
                customer: name,
                email: `${name.split(' ')[0].toLowerCase()}@example.com`,
                item: items[i],
                amount: prices[i],
                currency: 'USD',
                status: statuses[i],
                date: new Date(Date.now() - i * 86400000 * 2).toISOString(),
                createdAt: new Date(Date.now() - i * 86400000 * 2).toISOString()
            }));
        });
    }

    function seedTeamMembers() {
        return seedIfEmpty('teamMembers', () => [
            { id: _uid(), name: 'Julian Vane', role: 'Founder & Creative Dir.', bio: 'Visionary leader with 10+ years in digital creative.', photoUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80' },
            { id: _uid(), name: 'Elena Rossi', role: 'Lead UX Designer', bio: 'Award-winning designer focused on user-centered experiences.', photoUrl: '' },
            { id: _uid(), name: 'Marcus Chen', role: 'Senior Developer', bio: 'Full-stack engineer specializing in WebGL and Three.js.', photoUrl: '' },
            { id: _uid(), name: 'David Bo', role: 'Motion Designer', bio: 'Creates fluid animations that bring brands to life.', photoUrl: '' },
        ]);
    }

    function seedTestimonials() {
        return seedIfEmpty('testimonials', () => [
            { id: _uid(), name: 'Sophia Miller', company: 'Bloom Tech', text: 'Zenith Lab transformed our digital presence. Their attention to detail in the motion design work was beyond anything we\'ve seen.', status: 'approved' },
            { id: _uid(), name: 'James Peterson', company: 'Nexus Systems', text: 'Working with the team was seamless. They understood our brand narrative instantly and translated it into a beautiful product.', status: 'approved' },
            { id: _uid(), name: 'Dr. Aris Thorne', company: 'Quantify AI', text: 'The technical expertise of the development team is world-class. Our complex web app runs smoother than we ever thought possible.', status: 'pending' },
        ]);
    }

    function seedBlogPosts() {
        return seedIfEmpty('blogPosts', () => [
            { id: _uid(), title: 'The Future of Generative UI', excerpt: 'Exploring how AI is reshaping the way we approach personalized user interfaces.', content: 'Artificial intelligence is revolutionizing UI design. From adaptive layouts that respond to user behavior to algorithmically generated color palettes, the future of UI is dynamic and deeply personal. In this article, we explore the cutting-edge techniques driving this transformation and what it means for designers and developers.\n\nGenerative UI goes beyond simple personalization. It involves creating interfaces that evolve in real-time based on user interactions, preferences, and contextual data. Machine learning models analyze patterns in user behavior to predict optimal layouts, typography, and content placement.\n\nAs we look ahead, the integration of large language models with UI frameworks promises even more exciting possibilities — interfaces that can be described in natural language and rendered automatically.', tags: ['Tech', 'AI', 'UI'], published: true, date: '2024-10-24' },
            { id: _uid(), title: 'Minimalism vs. Brutalism', excerpt: 'A deep dive into balancing bold experimental layouts with clean aesthetics.', content: 'The design world has long been divided between minimalism and brutalism. While minimalism champions whitespace, clean typography, and restraint, brutalism embraces raw aesthetics, bold contrasts, and unconventional layouts.\n\nBut the most exciting work happens at the intersection of these two philosophies. Modern designers are finding ways to incorporate brutalist energy within minimalist frameworks, creating designs that are both visually striking and user-friendly.\n\nThe key is understanding when each approach serves the brand and the audience. Luxury brands might lean minimal, while creative agencies can push brutalist boundaries.', tags: ['Design', 'Trends'], published: true, date: '2024-10-18' },
            { id: _uid(), title: 'Optimizing WebGL Experiences', excerpt: 'Technical guide on achieving consistent 60fps animations using Three.js.', content: 'WebGL performance optimization is both an art and a science. Achieving smooth 60fps animations in production requires careful attention to draw calls, geometry complexity, texture management, and shader efficiency.\n\nKey strategies include:\n- Instanced rendering for repeated geometries\n- LOD (Level of Detail) systems for complex scenes\n- Texture atlases to reduce state changes\n- Custom shader optimization with GLSL\n- Proper disposal of Three.js objects to prevent memory leaks\n\nIn this guide, we walk through real-world examples from our portfolio projects and share the techniques that made the biggest performance impact.', tags: ['Dev', 'WebGL', 'Three.js'], published: true, date: '2024-10-12' },
        ]);
    }

    function seedStaffAccounts() {
        return seedIfEmpty('staffAccounts', () => [
            { id: _uid(), name: 'Operations Staff', email: 'staff@zenithlab.studio', tempPassword: 'staff123' },
        ]);
    }

    function seedMessages() {
        return seedIfEmpty('messages', () => [
            {
                id: _uid(), name: 'Alex Rivera', email: 'alex@startup.io', subject: 'Logo & Branding Project',
                messages: [
                    { from: 'client', text: 'Hi! We\'re a new SaaS startup looking for a complete brand identity. Can you help?', time: new Date(Date.now() - 86400000 * 3).toISOString() },
                    { from: 'team', text: 'Absolutely! We\'d love to help build your brand from the ground up. Can you share your vision and timeline?', time: new Date(Date.now() - 86400000 * 2).toISOString() },
                ],
                unread: false, createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
            },
            {
                id: _uid(), name: 'Priya Sharma', email: 'priya@designco.com', subject: '3D Product Visualization',
                messages: [
                    { from: 'client', text: 'We need photorealistic 3D renders of our new product line. Budget is around $5000.', time: new Date(Date.now() - 86400000).toISOString() },
                ],
                unread: true, createdAt: new Date(Date.now() - 86400000).toISOString()
            },
            {
                id: _uid(), name: 'Omar Hassan', email: 'omar@agency.co', subject: 'Website Redesign Inquiry',
                messages: [
                    { from: 'client', text: 'Loved your portfolio! Want to discuss a complete website overhaul for our agency.', time: new Date(Date.now() - 3600000 * 5).toISOString() },
                ],
                unread: true, createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
            },
        ]);
    }

    function seedClientProjects() {
        return seedIfEmpty('clientProjects', () => [
            { id: _uid(), title: 'Brand Identity Redesign', status: 'In Progress', progress: 65, description: 'Complete overhaul of visual identity including logo, color palette, and brand guidelines.', dueDate: '2024-12-15', updates: ['Initial concepts approved', 'Color palette finalized', 'Logo variations in progress'] },
            { id: _uid(), title: 'Product Landing Page', status: 'Review', progress: 90, description: 'High-converting landing page with 3D product showcase and animations.', dueDate: '2024-11-30', updates: ['Design approved', 'Development complete', 'Awaiting client review'] },
        ]);
    }

    function seedClientDownloads() {
        return seedIfEmpty('clientDownloads', () => [
            { id: _uid(), name: 'Brand Guidelines v2.pdf', size: '4.2 MB', date: '2024-10-20', type: 'PDF' },
            { id: _uid(), name: 'Logo Pack (SVG + PNG).zip', size: '12.8 MB', date: '2024-10-18', type: 'ZIP' },
            { id: _uid(), name: 'Social Media Templates.fig', size: '8.1 MB', date: '2024-10-15', type: 'Figma' },
        ]);
    }

    return {
        getCollection, setCollection, addItem, updateItem, deleteItem, getItem,
        getProfile, setProfile,
        logActivity, getActivityLog,
        seedIfEmpty, clearAll,
        seedPortfolioItems, seedStoreAssets, seedOrders, seedTeamMembers,
        seedTestimonials, seedBlogPosts, seedStaffAccounts, seedMessages,
        seedClientProjects, seedClientDownloads
    };
})();

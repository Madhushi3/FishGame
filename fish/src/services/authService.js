const STORAGE_AUTH_KEY = 'fish_escape_auth_user';
const STORAGE_TOKEN_KEY = 'fish_escape_auth_token';
const STORAGE_REGISTERED_USERS_KEY = 'fish_escape_registered_users';

const DEFAULT_USERS = [
    {
        id: 'usr_madhushi_01',
        name: 'madhushi',
        email: 'madhushi@gmail.com',
        password: '12345678',
        avatar: '/game-assets/swimmer-avatar.png',
        level: 1,
        experience: 0,
        score: 0,
        coins: 100,
        role: 'student',
        createdAt: '2026-11-23T11:20:00.000Z',
    },
];

class AuthService {
    setSessionCookie(token, days = 7) {
        if (typeof document === 'undefined')
            return;
        const expires = new Date(Date.now() + days * 864e5).toUTCString();
        document.cookie = `fish_escape_session=${encodeURIComponent(token)}; expires=${expires}; path=/; SameSite=Lax`;
    }

    clearSessionCookie() {
        if (typeof document === 'undefined')
            return;
        document.cookie = 'fish_escape_session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    }

    getRegisteredUsers() {
        try {
            const raw = localStorage.getItem(STORAGE_REGISTERED_USERS_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    const cleanList = parsed.filter(
                        (u) => !['oceanhero', 'marc', 'madhushi'].includes(u.name?.toLowerCase())
                    );
                    if (cleanList.some((u) => u.name?.toLowerCase() === 'madhushi')) {
                        return cleanList;
                    }
                }
            }
        } catch {
            // ignore
        }
        localStorage.setItem(STORAGE_REGISTERED_USERS_KEY, JSON.stringify(DEFAULT_USERS));
        return DEFAULT_USERS;
    }

    saveRegisteredUser(user) {
        const list = [...this.getRegisteredUsers()];
        const index = list.findIndex(
            (u) =>
                u.name.toLowerCase() === user.name.toLowerCase() ||
                u.email.toLowerCase() === user.email.toLowerCase()
        );
        if (index >= 0) {
            list[index] = { ...list[index], ...user };
        } else {
            list.push(user);
        }
        localStorage.setItem(STORAGE_REGISTERED_USERS_KEY, JSON.stringify(list));
    }

    getInitialAuth() {
        try {
            const storedUser = localStorage.getItem(STORAGE_AUTH_KEY);
            const storedToken = localStorage.getItem(STORAGE_TOKEN_KEY);
            if (storedUser && storedToken) {
                return {
                    isAuthenticated: true,
                    user: JSON.parse(storedUser),
                    token: storedToken,
                };
            }
        } catch (e) {
            console.warn('Failed to parse stored auth session:', e);
        }

        return {
            isAuthenticated: false,
            user: null,
            token: null,
        };
    }

    async login(identifier, password) {
        const trimmedId = (identifier || '').trim();
        const trimmedPass = (password || '').trim();

        if (!trimmedId) {
            throw new Error('Please enter your username or email.');
        }
        if (!trimmedPass || trimmedPass.length < 4) {
            throw new Error('Password must be at least 4 characters.');
        }

        // 1. Try Backend API first
        let backendUnavailable = false;
        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ identifier: trimmedId, password: trimmedPass }),
            });

            const data = await res.json().catch(() => null);

            if (res.ok && data?.success && data?.user) {
                const user = data.user;
                const token = data.token || 'jwt_' + Date.now();
                localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(user));
                localStorage.setItem(STORAGE_TOKEN_KEY, token);
                this.setSessionCookie(token);
                this.saveRegisteredUser({ ...user, password: trimmedPass });
                return user;
            } else {
                // Backend responded with an error (e.g. 401 User not found / Wrong password)
                const errorMsg = data?.message || 'Invalid username or password. Please register first.';
                throw new Error(errorMsg);
            }
        } catch (err) {
            // If it's an explicit error thrown above, rethrow it to show the user!
            if (err instanceof Error && err.message !== 'Failed to fetch' && !err.message.includes('NetworkError') && !err.message.includes('fetch')) {
                throw err;
            }
            backendUnavailable = true;
        }

        // 2. Offline Fallback (only if backend server is not running)
        await new Promise((r) => setTimeout(r, 300));
        const registered = this.getRegisteredUsers();
        const idLower = trimmedId.toLowerCase();

        const user = registered.find(
            (u) => u.name.toLowerCase() === idLower || u.email.toLowerCase() === idLower
        );

        if (!user) {
            throw new Error('User not found. Please register an account first.');
        }

        if (user.password && user.password !== trimmedPass) {
            throw new Error('Invalid username or password.');
        }

        const { password: _, ...userWithoutPassword } = user;
        const token = 'token_local_' + Math.random().toString(36).substring(2);
        localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(userWithoutPassword));
        localStorage.setItem(STORAGE_TOKEN_KEY, token);
        this.setSessionCookie(token);
        return userWithoutPassword;
    }

    async register(name, email, password) {
        const cleanName = (name || '').trim();
        const cleanEmail = (email || '').trim().toLowerCase();
        const cleanPass = (password || '').trim();

        if (!cleanName)
            throw new Error('Player Name is required');
        if (!cleanEmail || !cleanEmail.includes('@'))
            throw new Error('Valid email address is required');
        if (cleanPass.length < 6)
            throw new Error('Password must be at least 6 characters');

        // 1. Try Backend Registration
        let backendUnavailable = false;
        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: cleanName, email: cleanEmail, password: cleanPass }),
            });

            const data = await res.json().catch(() => null);

            if (res.ok && data?.success && data?.user) {
                const user = data.user;
                const token = data.token || 'jwt_' + Date.now();
                localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(user));
                localStorage.setItem(STORAGE_TOKEN_KEY, token);
                this.setSessionCookie(token);
                this.saveRegisteredUser({ ...user, password: cleanPass });
                return user;
            } else {
                throw new Error(data?.message || 'Registration failed. User may already exist.');
            }
        } catch (err) {
            if (err instanceof Error && err.message !== 'Failed to fetch' && !err.message.includes('NetworkError') && !err.message.includes('fetch')) {
                throw err;
            }
            backendUnavailable = true;
        }

        // 2. Offline Fallback Registration
        await new Promise((r) => setTimeout(r, 300));
        const registered = this.getRegisteredUsers();
        const existing = registered.find(
            (u) =>
                u.name.toLowerCase() === cleanName.toLowerCase() ||
                u.email.toLowerCase() === cleanEmail
        );

        if (existing) {
            throw new Error('User with this name or email already exists.');
        }

        const newUser = {
            id: 'usr_' + Date.now(),
            name: cleanName,
            email: cleanEmail,
            password: cleanPass,
            avatar: '/game-assets/swimmer-avatar.png',
            level: 1,
            experience: 0,
            score: 0,
            coins: 100,
            role: 'student',
            createdAt: new Date().toISOString(),
        };

        this.saveRegisteredUser(newUser);

        const { password: _, ...userWithoutPassword } = newUser;
        const token = 'token_local_' + Math.random().toString(36).substring(2);
        localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(userWithoutPassword));
        localStorage.setItem(STORAGE_TOKEN_KEY, token);
        this.setSessionCookie(token);
        return userWithoutPassword;
    }

    async logout() {
        try {
            await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
        } catch {
            // ignore
        }
        localStorage.removeItem(STORAGE_AUTH_KEY);
        localStorage.removeItem(STORAGE_TOKEN_KEY);
        this.clearSessionCookie();
    }

    updateProfile(updated) {
        const stored = this.getInitialAuth().user;
        const newUser = { ...(stored || {}), ...updated };
        localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(newUser));
        if (newUser.name) {
            this.saveRegisteredUser(newUser);
        }
        return newUser;
    }
}

export const authService = new AuthService();
export default authService;

/*
 * avatarService.js — player avatars from the DiceBear HTTP API.
 *
 * External API: DiceBear (https://www.dicebear.com/how-to-use/http-api/)
 *   URL format: https://api.dicebear.com/9.x/<style>/svg?seed=<text>
 *   - Free, no API key, returns an SVG image.
 *   - The same seed always gives the same avatar, so we only need to store the URL.
 *   - Limits: about 50 SVG requests per second.
 *
 * The browser loads the avatar directly with an <img> tag (no backend proxy is needed:
 * there is no secret key and images are not blocked by CORS).
 *
 * Written with AI assistance (Claude, Anthropic) for this coursework.
 */
export const DICEBEAR_BASE = 'https://api.dicebear.com/9.x';
export const DEFAULT_AVATAR = '/game-assets/swimmer-avatar.png';

// Styles that suit a friendly ocean game. id = DiceBear style name in the URL.
export const AVATAR_STYLES = [
    { id: 'adventurer', label: 'Adventurer' },
    { id: 'bottts', label: 'Robots' },
    { id: 'fun-emoji', label: 'Emoji' },
    { id: 'pixel-art', label: 'Pixel' },
    { id: 'big-smile', label: 'Smiles' },
    { id: 'thumbs', label: 'Thumbs' },
];

// Soft ocean-coloured backgrounds (hex without #, DiceBear picks one per seed)
const BACKGROUNDS = 'b6e3f4,c0aede,d1d4f9,a7f3d0,bae6fd';

/** Build the DiceBear URL for a style + seed. */
export function buildAvatarUrl(style, seed) {
    const params = new URLSearchParams({
        seed: String(seed || 'swimmer'),
        backgroundColor: BACKGROUNDS,
        radius: '50',
    });
    return `${DICEBEAR_BASE}/${encodeURIComponent(style)}/svg?${params.toString()}`;
}

/** Random seed, e.g. "ishfaq-k3f9x" */
export function randomSeed(prefix = 'swimmer') {
    return `${prefix}-${Math.random().toString(36).slice(2, 7)}`;
}

/** A set of different avatar choices for one style. */
export function generateAvatarOptions(style, count = 8, prefix = 'swimmer') {
    return Array.from({ length: count }, () => buildAvatarUrl(style, randomSeed(prefix)));
}

export default { buildAvatarUrl, randomSeed, generateAvatarOptions, AVATAR_STYLES, DEFAULT_AVATAR };

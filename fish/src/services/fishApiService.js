let preloadedPuzzlePromise = null;
async function requestPuzzle(url, timeoutMs = 15000) {
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok)
        throw new Error(`HTTP error ${res.status}`);
    const isJson = url.includes('out=json') || res.headers.get('content-type')?.includes('application/json');
    if (isJson) {
        const data = await res.json();
        const rawBase64 = data.question || '';
        const imageData = rawBase64.startsWith('http')
            ? rawBase64
            : rawBase64.startsWith('data:')
                ? rawBase64
                : `data:image/png;base64,${rawBase64}`;
        const fishCount = typeof data.fish === 'number'
            ? data.fish
            : parseInt(data.fish, 10) || 0;
        const chestCount = typeof data.chest === 'number'
            ? data.chest
            : parseInt(data.chest, 10) || 0;
        return {
            imageData,
            fishCount,
            chestCount: Math.max(1, chestCount),
        };
    }
    else {
        const text = (await res.text()).trim();
        const lastComma = text.lastIndexOf(',');
        const secondLastComma = text.lastIndexOf(',', lastComma - 1);
        if (lastComma > 0 && secondLastComma > 0) {
            const rawBase64 = text.substring(0, secondLastComma).trim();
            const fishStr = text.substring(secondLastComma + 1, lastComma).trim();
            const chestStr = text.substring(lastComma + 1).trim();
            const fishCount = parseInt(fishStr, 10) || 0;
            const chestCount = parseInt(chestStr, 10) || 0;
            const imageData = rawBase64.startsWith('data:')
                ? rawBase64
                : `data:image/png;base64,${rawBase64}`;
            return {
                imageData,
                fishCount,
                chestCount: Math.max(1, chestCount),
            };
        }
        throw new Error('Invalid CSV structure');
    }
}
async function doFetchFishPuzzle() {

    try {
        const res = await fetch('/api/puzzle', { signal: AbortSignal.timeout(6000) });
        if (res.ok) {
            const data = await res.json();
            if (data.success && data.question) {
                console.log('✅ Fish API loaded (Node.js backend proxy):', { fish: data.fish, chest: data.chest });
                const rawQuestion = (data.question || '').trim();
                const imageData = rawQuestion.startsWith('http') || rawQuestion.startsWith('/')
                    ? rawQuestion
                    : rawQuestion.startsWith('data:')
                        ? rawQuestion
                        : `data:image/png;base64,${rawQuestion}`;
                return {
                    imageData,
                    fishCount: typeof data.fish === 'number' ? data.fish : parseInt(data.fish, 10) || 0,
                    chestCount: Math.max(1, typeof data.chest === 'number' ? data.chest : parseInt(data.chest, 10) || 1),
                };
            }
        }
    }
    catch {

    }

    try {
        const puzzle = await requestPuzzle('/api/marcconrad/uob/fish/api.php?out=json&base64=yes', 15000);
        console.log('✅ Fish API loaded (Vite Proxy JSON):', { fish: puzzle.fishCount, chest: puzzle.chestCount });
        return puzzle;
    }
    catch (err) {
        console.warn('Vite proxy failed, trying direct JSON:', err);
    }

    try {
        const puzzle = await requestPuzzle('https://marcconrad.com/uob/fish/api.php?out=json&base64=yes', 18000);
        console.log('✅ Fish API loaded (Direct JSON):', { fish: puzzle.fishCount, chest: puzzle.chestCount });
        return puzzle;
    }
    catch (err) {
        console.warn('Direct JSON failed, trying CSV format:', err);
    }

    try {
        const puzzle = await requestPuzzle('https://marcconrad.com/uob/fish/api.php?out=csv&base64=yes', 18000);
        console.log('✅ Fish API loaded (Direct CSV):', { fish: puzzle.fishCount, chest: puzzle.chestCount });
        return puzzle;
    }
    catch (err) {
        console.warn('Direct CSV failed:', err);
    }

    console.log('ℹ️ Using authentic Marc Conrad sample puzzle fallback');
    return {
        imageData: '/game-assets/fish-puzzle-sample.png',
        fishCount: 8,
        chestCount: 5,
    };
}
export function preloadNextFishPuzzle() {
    preloadedPuzzlePromise = doFetchFishPuzzle();
}
export async function fetchFishPuzzle() {
    if (preloadedPuzzlePromise) {
        const p = preloadedPuzzlePromise;
        preloadedPuzzlePromise = null;
        try {
            const cached = await p;

            setTimeout(preloadNextFishPuzzle, 1000);
            return cached;
        }
        catch {

        }
    }
    const result = await doFetchFishPuzzle();

    setTimeout(preloadNextFishPuzzle, 1000);
    return result;
}
export default {
    fetchFishPuzzle,
};

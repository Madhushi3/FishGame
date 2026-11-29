/*
 * triviaService.js — client for the "Second Chance" trivia feature.
 *
 * The browser only talks to OUR backend (/api/trivia). The backend in turn calls
 * the Open Trivia Database (https://opentdb.com). The JWT from login is sent as a
 * Bearer token, so only a signed-in player can get a second chance.
 *
 * If the backend can't be reached at all (offline mode), a tiny local question bank
 * is used so the game still works.
 *
 * Written with AI assistance (Claude, Anthropic) for this coursework.
 */
const TOKEN_KEY = 'fish_escape_auth_token';

const OFFLINE_QUESTIONS = [
    { question: 'How many hearts does an octopus have?', correct: '3', answers: ['1', '2', '3', '4'] },
    { question: 'Clownfish live among the tentacles of which animal?', correct: 'Sea anemone', answers: ['Jellyfish', 'Sea anemone', 'Sea urchin', 'Octopus'] },
    { question: 'What do fish use to take oxygen out of the water?', correct: 'Gills', answers: ['Lungs', 'Fins', 'Gills', 'Scales'] },
    { question: "A shark's skeleton is made mostly of what?", correct: 'Cartilage', answers: ['Bone', 'Cartilage', 'Keratin', 'Chitin'] },
];

export class TriviaAuthError extends Error {}

const authHeaders = () => {
    const token = localStorage.getItem(TOKEN_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
};

const isOfflineToken = () => (localStorage.getItem(TOKEN_KEY) || '').startsWith('token_local_');

function offlineQuestion() {
    const q = OFFLINE_QUESTIONS[Math.floor(Math.random() * OFFLINE_QUESTIONS.length)];
    return {
        id: 'offline_' + Date.now(),
        source: 'offline',
        type: 'multiple',
        difficulty: 'easy',
        category: 'Ocean Life',
        question: q.question,
        answers: q.answers,
        _localCorrect: q.correct,
    };
}

export async function fetchTriviaQuestion() {
    if (isOfflineToken()) return offlineQuestion();
    let res;
    try {
        res = await fetch('/api/trivia', { headers: authHeaders(), signal: AbortSignal.timeout(9000) });
    }
    catch {
        return offlineQuestion(); // backend not running
    }
    if (res.status === 401 || res.status === 403) {
        throw new TriviaAuthError('Your session has expired. Log in again to use Second Chance.');
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) return offlineQuestion();
    return data;
}

export async function submitTriviaAnswer(question, answer) {
    if (question._localCorrect !== undefined) {
        return { correct: answer === question._localCorrect, correctAnswer: question._localCorrect };
    }
    const res = await fetch('/api/trivia/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ id: question.id, answer }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Could not check the answer');
    }
    return { correct: data.correct, correctAnswer: data.correctAnswer };
}

export default { fetchTriviaQuestion, submitTriviaAnswer };

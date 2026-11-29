/*
 * SecondChanceModal.jsx — shown once per game when the player runs out of lives.
 * Answer one Open Trivia DB "Animals" question correctly to get 1 life back.
 *
 * Events handled here: modal open (load question), answer click / number key 1-4,
 * a 20-second countdown (setInterval), and the async answer check.
 *
 * Written with AI assistance (Claude, Anthropic) for this coursework.
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import soundService from '../../services/soundService';
import { fetchTriviaQuestion, submitTriviaAnswer, TriviaAuthError } from '../../services/triviaService';

const TIME_LIMIT = 20;

export const SecondChanceModal = ({ isOpen, onRevive, onGiveUp }) => {
    const [question, setQuestion] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [picked, setPicked] = useState(null);
    const [result, setResult] = useState(null); // { correct, correctAnswer }
    const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
    const answeredRef = useRef(false);

    // Event: modal opened -> load a question from the backend (which calls OpenTDB)
    useEffect(() => {
        if (!isOpen) return;
        let cancelled = false;
        answeredRef.current = false;
        setQuestion(null);
        setPicked(null);
        setResult(null);
        setError(null);
        setTimeLeft(TIME_LIMIT);
        setIsLoading(true);
        fetchTriviaQuestion()
            .then((q) => { if (!cancelled) setQuestion(q); })
            .catch((err) => {
                if (cancelled) return;
                setError(err instanceof TriviaAuthError ? err.message : 'Could not load a question.');
            })
            .finally(() => { if (!cancelled) setIsLoading(false); });
        return () => { cancelled = true; };
    }, [isOpen]);

    const finish = useCallback((correct) => {
        setTimeout(() => (correct ? onRevive() : onGiveUp()), 1600);
    }, [onRevive, onGiveUp]);

    const handleAnswer = useCallback(async (answer) => {
        if (!question || answeredRef.current) return;
        answeredRef.current = true;
        setPicked(answer);
        soundService.playClick();
        try {
            const res = await submitTriviaAnswer(question, answer);
            setResult(res);
            if (res.correct) soundService.playCorrect();
            else soundService.playIncorrect();
            finish(res.correct);
        }
        catch {
            setResult({ correct: false, correctAnswer: null });
            soundService.playIncorrect();
            finish(false);
        }
    }, [question, finish]);

    // Event: countdown timer tick
    useEffect(() => {
        if (!isOpen || !question || result) return;
        const timer = setInterval(() => {
            setTimeLeft((t) => {
                if (t <= 1) {
                    clearInterval(timer);
                    if (!answeredRef.current) {
                        answeredRef.current = true;
                        setResult({ correct: false, correctAnswer: null, timedOut: true });
                        soundService.playIncorrect();
                        finish(false);
                    }
                    return 0;
                }
                return t - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [isOpen, question, result, finish]);

    // Event: keyboard shortcuts 1-4
    useEffect(() => {
        if (!isOpen || !question) return;
        const onKey = (e) => {
            const idx = parseInt(e.key, 10) - 1;
            if (idx >= 0 && idx < question.answers.length) {
                e.preventDefault();
                handleAnswer(question.answers[idx]);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen, question, handleAnswer]);

    if (!isOpen) return null;

    const sourceLabel = question?.source === 'opentdb'
        ? 'Live question from Open Trivia DB'
        : question?.source === 'fallback'
            ? 'Open Trivia DB busy — backup question'
            : 'Offline question bank';

    const buttonClass = (answer) => {
        if (!result) {
            return picked === answer
                ? 'bg-sky-500 text-white border-white'
                : 'bg-slate-900/75 hover:bg-cyan-500/20 text-slate-100 border-cyan-400/30';
        }
        if (answer === result.correctAnswer) return 'bg-emerald-500/90 text-white border-emerald-200';
        if (answer === picked) return 'bg-rose-600/90 text-white border-rose-200';
        return 'bg-slate-900/60 text-slate-400 border-slate-700';
    };

    return (<div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md select-none animate-fade-in">
      <div className="relative w-full max-w-[460px] rounded-[28px] p-6 text-slate-100 flex flex-col gap-4 border-2 border-amber-300/60" style={{
            backgroundImage: "linear-gradient(180deg, rgba(3, 20, 45, 0.78) 0%, rgba(2, 24, 52, 0.88) 100%), url('/game-assets/puzzle-modal-bg.jpg')",
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.85), 0 0 35px rgba(251, 191, 36, 0.3)',
        }}>
        <div className="flex items-center justify-between pb-2 border-b border-amber-300/25">
          <span className="text-xs font-black tracking-widest text-amber-300">❤️ SECOND CHANCE</span>
          {question && !result && (<span className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${timeLeft <= 5 ? 'bg-red-500/25 text-red-300 animate-pulse' : 'bg-slate-900/80 text-cyan-300'}`}>
              ⏱️ {timeLeft}s
            </span>)}
        </div>

        <p className="text-sm text-cyan-100/90 text-center">
          Out of lives! Answer correctly to get <b>1 life</b> back and keep swimming.
        </p>

        {isLoading && (<div className="flex flex-col items-center gap-2 py-6 text-slate-300 text-xs">
            <div className="w-8 h-8 border-2 border-amber-300 border-t-transparent rounded-full animate-spin"/>
            <span>Fetching a question...</span>
          </div>)}

        {error && (<div className="flex flex-col gap-3">
            <p className="text-xs text-rose-200 bg-rose-950/80 border border-rose-500/50 py-2 px-3 rounded-xl text-center">{error}</p>
            <button type="button" onClick={onGiveUp} className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm cursor-pointer">
              Continue to results
            </button>
          </div>)}

        {question && (<>
            <div className="flex items-center justify-center gap-2 text-[11px]">
              <span className="px-2 py-0.5 rounded-full bg-cyan-400/15 text-cyan-200 border border-cyan-400/30">{question.category}</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-200 border border-amber-400/30 capitalize">{question.difficulty}</span>
            </div>
            <p className="text-base font-bold text-white text-center leading-snug">{question.question}</p>
            <div className={`grid gap-2 ${question.answers.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
              {question.answers.map((answer, i) => (<button key={answer} type="button" disabled={!!result || picked !== null} onClick={() => handleAnswer(answer)} className={`min-h-11 px-3 py-2 rounded-xl text-sm font-semibold border transition-all cursor-pointer disabled:cursor-default text-left flex items-center gap-2 ${buttonClass(answer)}`}>
                  <span className="text-[10px] font-mono opacity-70">{i + 1}</span>
                  <span>{answer}</span>
                </button>))}
            </div>
            {result && (<p className={`text-sm font-bold text-center ${result.correct ? 'text-emerald-300' : 'text-rose-300'}`}>
                {result.correct
                    ? '✓ Correct! +1 life — get back in the water!'
                    : result.timedOut ? "⏱️ Time's up!" : '✗ Not this time.'}
              </p>)}
            <p className="text-[10px] text-center text-cyan-200/60">{sourceLabel}</p>
          </>)}
      </div>
    </div>);
};

export default SecondChanceModal;

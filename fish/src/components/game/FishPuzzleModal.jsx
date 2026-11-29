import React, { useState, useEffect, useRef } from 'react';
import soundService from '../../services/soundService';
export const FishPuzzleModal = ({ isOpen, puzzle, isLoading, roundNumber, lives, onSolveCorrect, onTimeOut, }) => {
    const [selectedNumber, setSelectedNumber] = useState(null);
    const [errorMessage, setErrorMessage] = useState(null);
    const [isSuccess, setIsSuccess] = useState(false);
    const [timeLeft, setTimeLeft] = useState(45);
    const timedOutRef = useRef(false);
    const timeLeftRef = useRef(45);
    const onTimeOutRef = useRef(onTimeOut);
    onTimeOutRef.current = onTimeOut;

    useEffect(() => {
        setSelectedNumber(null);
        setErrorMessage(null);
        setIsSuccess(false);
        setTimeLeft(45);
        timeLeftRef.current = 45;
        timedOutRef.current = false;
    }, [puzzle]);

    useEffect(() => {
        if (!isOpen || isLoading || isSuccess || !puzzle)
            return;
        // Timer event: tick once per second. The timeout callback is fired from the
        // interval itself (not from inside a state updater, which React StrictMode
        // runs twice in development and previously cost two lives per timeout).
        const timer = setInterval(() => {
            const next = Math.max(0, timeLeftRef.current - 1);
            timeLeftRef.current = next;
            setTimeLeft(next);
            if (next === 0) {
                clearInterval(timer);
                if (!timedOutRef.current) {
                    timedOutRef.current = true;
                    soundService.playIncorrect();
                    onTimeOutRef.current?.();
                }
            }
        }, 1000);
        return () => clearInterval(timer);
    }, [isOpen, isLoading, isSuccess, puzzle]);

    useEffect(() => {
        if (!isOpen)
            return;
        const handleKey = (e) => {
            if (isLoading || isSuccess)
                return;
            const num = parseInt(e.key, 10);
            if (!isNaN(num) && num >= 0 && num <= 9) {
                soundService.playClick();
                setSelectedNumber(num);
                setErrorMessage(null);
            }
            else if (e.key === 'Enter' && selectedNumber !== null) {
                e.preventDefault();
                verifyAnswer(selectedNumber);
            }
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [isOpen, isLoading, isSuccess, selectedNumber, puzzle]);
    if (!isOpen)
        return null;
    const verifyAnswer = (num) => {
        if (!puzzle)
            return;
        if (num === puzzle.fishCount) {
            soundService.playFanfare();
            setIsSuccess(true);
            setErrorMessage(null);
            setTimeout(() => {
                onSolveCorrect(puzzle.fishCount, puzzle.chestCount);
            }, 550);
        }
        else {
            soundService.playIncorrect();
            setErrorMessage(`That's ${num}. Count again carefully!`);
        }
    };
    const handleSelect = (num) => {
        soundService.playClick();
        setSelectedNumber(num);
        setErrorMessage(null);
    };
    const handleSubmit = () => {
        if (selectedNumber === null) {
            setErrorMessage('Please select a number first.');
            return;
        }
        verifyAnswer(selectedNumber);
    };
    return (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md select-none animate-fade-in">

      <div className="relative w-full max-w-[430px] rounded-[28px] p-6 shadow-2xl text-slate-100 flex flex-col gap-4 overflow-hidden border-2 border-cyan-400/50" style={{
            backgroundImage: "linear-gradient(180deg, rgba(3, 20, 45, 0.70) 0%, rgba(2, 24, 52, 0.78) 100%), url('/game-assets/puzzle-modal-bg.jpg')",
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.85), 0 0 35px rgba(34, 211, 238, 0.35)',
        }}>

        <div className="absolute -top-12 inset-x-0 h-24 pointer-events-none opacity-25" style={{
            background: 'radial-gradient(ellipse at 50% 0%, #38bdf8 0%, transparent 70%)',
        }}/>

        <div className="relative flex items-center justify-between pb-2 border-b border-cyan-500/25">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-cyan-400/15 text-cyan-200 border border-cyan-400/30">
              Round {roundNumber} / 4
            </span>
            <div className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-bold transition-all ${timeLeft <= 10
            ? 'bg-red-500/25 text-red-400 border border-red-500/50 animate-pulse'
            : 'bg-slate-900/80 text-cyan-300 border border-cyan-500/30'}`}>
              <span>⏱️</span>
              <span>{timeLeft}s</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((heart) => (<span key={heart} className={`text-sm transition-opacity duration-300 ${heart <= lives ? 'opacity-100' : 'opacity-20 grayscale'}`}>
                ❤️
              </span>))}
          </div>
        </div>

        <div className="relative w-full h-[200px] rounded-2xl bg-slate-950/80 backdrop-blur-sm border border-cyan-400/30 flex items-center justify-center overflow-hidden shadow-inner">
          {isLoading ? (<div className="flex flex-col items-center gap-2 text-slate-400 text-xs">
              <div className="w-8 h-8 border-2 border-sky-400 border-t-transparent rounded-full animate-spin"/>
              <span>Loading puzzle...</span>
            </div>) : puzzle?.imageData ? (<img src={puzzle.imageData.startsWith('data:') ||
                puzzle.imageData.startsWith('/') ||
                puzzle.imageData.startsWith('http')
                ? puzzle.imageData
                : `data:image/png;base64,${puzzle.imageData}`} alt="Fish puzzle" className="w-full h-full object-contain p-2" onError={(e) => {
                const target = e.currentTarget;
                if (!target.src.includes('fish-puzzle-sample.png')) {
                    target.src = '/game-assets/fish-puzzle-sample.png';
                }
            }}/>) : (<span className="text-xs text-slate-500">Failed to load puzzle.</span>)}

          {isSuccess && (<div className="absolute inset-0 bg-emerald-950/90 backdrop-blur-sm flex flex-col items-center justify-center gap-1 text-emerald-300 animate-fade-in">
              <span className="text-3xl">✓</span>
              <span className="text-sm font-bold">Correct! Starting round...</span>
            </div>)}
        </div>

        <div className="text-center">
          <p className="text-sm font-bold text-white tracking-wide">
            How many fish do you see?
          </p>
        </div>

        <div className="flex flex-col gap-2">

          <div className="grid grid-cols-5 gap-2">
            {[0, 1, 2, 3, 4].map((num) => {
            const isPicked = selectedNumber === num;
            return (<button key={num} type="button" disabled={isLoading || isSuccess} onClick={() => handleSelect(num)} className={`h-11 rounded-xl text-base font-bold font-mono transition-all cursor-pointer backdrop-blur-sm ${isPicked
                    ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/40 scale-105 border-2 border-white'
                    : 'bg-slate-900/75 hover:bg-cyan-500/20 text-slate-200 border border-cyan-400/30 active:scale-95'}`}>
                  {num}
                </button>);
        })}
          </div>

          <div className="grid grid-cols-5 gap-2">
            {[5, 6, 7, 8, 9].map((num) => {
            const isPicked = selectedNumber === num;
            return (<button key={num} type="button" disabled={isLoading || isSuccess} onClick={() => handleSelect(num)} className={`h-11 rounded-xl text-base font-bold font-mono transition-all cursor-pointer backdrop-blur-sm ${isPicked
                    ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/40 scale-105 border-2 border-white'
                    : 'bg-slate-900/75 hover:bg-cyan-500/20 text-slate-200 border border-cyan-400/30 active:scale-95'}`}>
                  {num}
                </button>);
        })}
          </div>
        </div>

        {errorMessage && (<p className="text-xs text-rose-300 bg-rose-950/80 border border-rose-500/50 py-1 px-3 rounded-xl font-medium text-center animate-shake">
            {errorMessage}
          </p>)}

        <button type="button" disabled={isLoading || isSuccess || selectedNumber === null} onClick={handleSubmit} className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm tracking-wide transition-all shadow-lg shadow-sky-950/50 cursor-pointer active:scale-[0.99] flex items-center justify-center gap-1.5 border border-white/20">
          <span>Start Swimming</span>
          <span className="text-xs">→</span>
        </button>

        <div className="flex items-center justify-between text-xs text-cyan-200/70 pt-2 border-t border-cyan-500/20">
          <span>Target: Fish & Chests</span>
          <span className={`font-mono font-bold transition-colors ${timeLeft <= 10 ? 'text-red-400 animate-pulse' : 'text-cyan-300'}`}>
            Time: {timeLeft}s
          </span>
        </div>
      </div>
    </div>);
};
export default FishPuzzleModal;

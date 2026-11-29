import React, { useState, useEffect, useRef, useCallback } from 'react';
import soundService from '../../services/soundService';
import { useGame } from '../../context/GameContext';
import { getRandomEnvironment, } from './EnvironmentManager';
import Player from './Player';
import Fish from './Fish';
import Treasure from './Treasure';
import GameHUD from './GameHUD';
import CollectionSystem from './CollectionSystem';
import GamePausedModal from './GamePausedModal';
import GameOverScreen from './GameOverScreen';
import RoundWinModal from './RoundWinModal';
import FishPuzzleModal from './FishPuzzleModal';
import GameIntroModal from './GameIntroModal';
import { fetchFishPuzzle } from '../../services/fishApiService';
import SecondChanceModal from './SecondChanceModal';

function getPoolStyle(env) {
    const floorTextures = {
        swimming_pool: '/game-assets/pool-floor-3d.jpg',
        tropical_coral_reef: '/game-assets/pool-floor-3d.jpg',
        deep_ocean: '/game-assets/arctic-floor-3d.jpg',
        sunken_treasure_zone: '/game-assets/pirate-floor-3d.jpg',
    };

    const gradients = {
        swimming_pool: 'radial-gradient(ellipse at 50% 20%, rgba(94, 234, 212, 0.42) 0%, rgba(56, 189, 248, 0.52) 25%, rgba(2, 132, 199, 0.72) 60%, rgba(3, 105, 161, 0.88) 100%)',
        tropical_coral_reef: 'radial-gradient(ellipse at 50% 20%, rgba(103, 232, 249, 0.42) 0%, rgba(6, 182, 212, 0.52) 35%, rgba(8, 145, 178, 0.72) 70%, rgba(14, 116, 144, 0.88) 100%)',
        deep_ocean: 'radial-gradient(ellipse at 50% 20%, rgba(224, 242, 254, 0.35) 0%, rgba(125, 211, 252, 0.45) 30%, rgba(2, 132, 199, 0.7) 70%, rgba(3, 105, 161, 0.88) 100%)',
        sunken_treasure_zone: 'radial-gradient(ellipse at 50% 25%, rgba(45, 212, 191, 0.38) 0%, rgba(15, 118, 110, 0.58) 40%, rgba(17, 94, 89, 0.78) 75%, rgba(4, 47, 46, 0.92) 100%)',
    };
    const texture = floorTextures[env.id] ?? floorTextures.swimming_pool;
    const gradient = gradients[env.id] ?? gradients.swimming_pool;
    return {
        backgroundImage: `${gradient}, url('${texture}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
    };
}
function getWaterStyle(env) {
    if (env.id === 'swimming_pool') {
        return {
            backgroundImage: 'radial-gradient(circle at 50% 30%, rgba(255,255,255,0.18) 0%, transparent 65%)',
        };
    }
    if (env.id === 'deep_ocean') {
        return {
            backgroundImage: 'radial-gradient(circle at 50% 30%, rgba(224,242,254,0.3) 0%, transparent 70%)',
        };
    }
    if (env.id === 'sunken_treasure_zone') {
        return {
            backgroundImage: 'radial-gradient(circle at 50% 35%, rgba(253,230,138,0.16) 0%, transparent 65%)',
        };
    }
    return {};
}
function getDeckStyle(env, side) {
    const isLeft = side === 'left';
    const deckTextures = {
        swimming_pool: {
            img: '/game-assets/pool-deck-3d.jpg',
            border: 'rgba(56, 189, 248, 0.85)',
            shadow: isLeft ? 'inset -6px 0 14px rgba(12, 74, 110, 0.45)' : 'inset 6px 0 14px rgba(12, 74, 110, 0.45)',
        },
        deep_ocean: {
            img: '/game-assets/arctic-ice-deck.jpg',
            border: 'rgba(186, 230, 253, 0.9)',
            shadow: isLeft ? 'inset -6px 0 14px rgba(3, 105, 161, 0.45)' : 'inset 6px 0 14px rgba(3, 105, 161, 0.45)',
        },
        sunken_treasure_zone: {
            img: '/game-assets/pirate-deck-texture.jpg',
            border: 'rgba(245, 158, 11, 0.75)',
            shadow: isLeft ? 'inset -6px 0 14px rgba(69, 26, 3, 0.65)' : 'inset 6px 0 14px rgba(69, 26, 3, 0.65)',
        },
    };
    const currentDeck = deckTextures[env.id] ?? deckTextures.swimming_pool;
    return {
        backgroundImage: `url('${currentDeck.img}')`,
        backgroundSize: 'cover',
        backgroundPosition: isLeft ? 'left center' : 'right center',
        backgroundRepeat: 'no-repeat',
        borderRight: isLeft ? `2px solid ${currentDeck.border}` : undefined,
        borderLeft: !isLeft ? `2px solid ${currentDeck.border}` : undefined,
        boxShadow: `${currentDeck.shadow}, ${isLeft ? 'inset 2px 0 6px rgba(255, 255, 255, 0.35)' : 'inset -2px 0 6px rgba(255, 255, 255, 0.35)'}`,
    };
}

const LaneBuoyRope = React.memo(({ leftPercent, envId, }) => {
    const isDeep = envId === 'deep_ocean';
    const isPirate = envId === 'sunken_treasure_zone';
    const count = 28;

    const ropeStyle = isPirate
        ? {
            width: '3.5px',
            background: 'repeating-linear-gradient(45deg, #78350f, #78350f 3px, #b45309 3px, #b45309 6px)',
            boxShadow: '0 0 5px rgba(69, 26, 3, 0.7)',
        }
        : isDeep
            ? {
                width: '3px',
                background: 'linear-gradient(to bottom, #ffffff, #bae6fd, #e0f2fe, #ffffff)',
                boxShadow: '0 0 8px rgba(186, 230, 253, 0.85)',
            }
            : {
                width: '3px',
                background: 'linear-gradient(to bottom, #dbeafe, #ffffff, #bfdbfe, #ffffff)',
                boxShadow: '0 0 6px rgba(56, 189, 248, 0.55)',
            };
    return (<div className="absolute inset-y-0 z-[8] flex flex-col items-center justify-between py-1 pointer-events-none select-none" style={{ left: leftPercent, transform: 'translateX(-50%)', width: '20px' }}>

        <div className="absolute inset-y-0 w-[8px] bg-sky-950/25 blur-[2px] rounded-full translate-y-1 pointer-events-none" />

        <div className="absolute inset-y-0 rounded-full z-[1]" style={ropeStyle} />

        {Array.from({ length: count }).map((_, i) => {
            const isPatternA = i % 2 === 0;
            if (isPirate) {

                return isPatternA ? (

                    <div key={i} className="relative z-[3] rounded-[4px] flex items-center justify-center my-[1px]" style={{
                        width: '13px',
                        height: '18px',
                        background: 'linear-gradient(90deg, #451a03 0%, #92400e 30%, #d97706 55%, #78350f 85%, #451a03 100%)',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.65), inset 0 1px 0 rgba(254, 243, 199, 0.4), inset 0 -1px 0 rgba(0, 0, 0, 0.5)',
                        border: '1px solid rgba(120, 53, 15, 0.9)',
                    }}>

                        <div className="absolute inset-x-0 top-[3px] h-[1.5px] bg-gradient-to-r from-amber-600 via-yellow-300 to-amber-700 shadow-sm" />
                        <div className="absolute inset-x-0 bottom-[3px] h-[1.5px] bg-gradient-to-r from-amber-600 via-yellow-300 to-amber-700 shadow-sm" />

                        <div className="w-[3px] h-[3px] rounded-full bg-yellow-200 shadow-xs" />
                    </div>) : (

                    <div key={i} className="relative z-[3] rounded-full flex items-center justify-center my-[1px]" style={{
                        width: '11px',
                        height: '11px',
                        background: 'radial-gradient(circle at 35% 35%, #fef08a 0%, #facc15 45%, #ca8a04 80%, #713f12 100%)',
                        boxShadow: '0 2px 5px rgba(0,0,0,0.55), 0 0 6px rgba(250, 204, 21, 0.65)',
                        border: '1px solid rgba(254, 240, 138, 0.9)',
                    }}>

                        <div className="w-[3px] h-[3px] rounded-full bg-white/90 -mt-1 -ml-1 blur-[0.3px]" />
                    </div>);
            }
            if (isDeep) {

                return isPatternA ? (

                    <div key={i} className="relative z-[3] rounded-[6px] flex items-center justify-center my-[1px]" style={{
                        width: '12px',
                        height: '18px',
                        background: 'linear-gradient(90deg, #0284c7 0%, #38bdf8 30%, #e0f2fe 55%, #7dd3fc 80%, #0369a1 100%)',
                        boxShadow: '0 2px 5px rgba(2, 6, 23, 0.35), 0 0 8px rgba(56, 189, 248, 0.65)',
                        border: '1px solid rgba(255, 255, 255, 0.9)',
                    }}>
                        <div className="absolute inset-y-[2px] left-[3px] w-[2px] bg-white/80 rounded-full blur-[0.4px]" />
                        <div className="w-[4px] h-[1.5px] bg-white rounded-full shadow-sm" />
                    </div>) : (

                    <div key={i} className="relative z-[3] rounded-full flex items-center justify-center my-[1px]" style={{
                        width: '10px',
                        height: '10px',
                        background: 'radial-gradient(circle at 35% 35%, #ffffff 0%, #f0f9ff 50%, #bae6fd 85%, #38bdf8 100%)',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.25), 0 0 6px rgba(224, 242, 254, 0.85)',
                        border: '1px solid rgba(255, 255, 255, 1)',
                    }}>
                        <div className="w-[2.5px] h-[2.5px] rounded-full bg-white -mt-0.5 -ml-0.5" />
                    </div>);
            }

            return isPatternA ? (

                <div key={i} className="relative z-[3] rounded-[5px] flex items-center justify-center my-[1px]" style={{
                    width: '13px',
                    height: '19px',
                    background: 'linear-gradient(90deg, #0369a1 0%, #0284c7 25%, #38bdf8 45%, #e0f2fe 60%, #0284c7 85%, #075985 100%)',
                    boxShadow: '0 3px 5px rgba(12, 74, 110, 0.4), inset 0 1px 0 rgba(255,255,255,0.7), inset 0 -1px 0 rgba(3, 105, 161, 0.6)',
                    border: '1px solid rgba(224, 242, 254, 0.85)',
                }}>
                    <div className="absolute inset-x-0 h-[2px] bg-sky-950/40 border-y border-white/60" />
                    <div className="absolute inset-y-[2px] left-[3px] w-[2px] bg-white/70 rounded-full" />
                </div>) : (

                <div key={i} className="relative z-[3] rounded-[5px] flex items-center justify-center my-[1px]" style={{
                    width: '13px',
                    height: '19px',
                    background: 'linear-gradient(90deg, #94a3b8 0%, #e2e8f0 25%, #ffffff 50%, #f8fafc 75%, #cbd5e1 100%)',
                    boxShadow: '0 3px 5px rgba(15, 23, 42, 0.3), inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -1px 0 rgba(148, 163, 184, 0.5)',
                    border: '1px solid rgba(255, 255, 255, 0.95)',
                }}>
                    <div className="absolute inset-x-0 h-[2px] bg-slate-400/40 border-y border-white" />
                    <div className="absolute inset-y-[2px] left-[3px] w-[2px] bg-white rounded-full" />
                </div>);
        })}
    </div>);
});
export const GameEngine = ({ onMainMenu, onLeaderboard, onEnvironmentChange }) => {
    const { recordGameResult, triggerCelebration } = useGame();

    const [currentEnv, setCurrentEnv] = useState(() => getRandomEnvironment());

    const [lane, setLane] = useState(1);
    const [score, setScore] = useState(0);
    const [fishesCollected, setFishesCollected] = useState(0);
    const [treasuresCollected, setTreasuresCollected] = useState(0);
    const [targetFish, setTargetFish] = useState(5);
    const [targetTreasures, setTargetTreasures] = useState(2);
    const [roundNumber, setRoundNumber] = useState(1);
    const [gameTime, setGameTime] = useState(0);
    const [roundTimeRemaining, setRoundTimeRemaining] = useState(45);
    const [lives, setLives] = useState(3);
    const [speedMultiplier, setSpeedMultiplier] = useState(1.0);

    const [isPaused, setIsPaused] = useState(false);
    const [isGameOver, setIsGameOver] = useState(false);
    const [isRoundWinOpen, setIsRoundWinOpen] = useState(false);
    const [ghostModeSeconds, setGhostModeSeconds] = useState(0);

    // "Second Chance" (Open Trivia DB) — offered once per game when lives reach 0
    const [isSecondChanceOpen, setIsSecondChanceOpen] = useState(false);
    const isSecondChanceOpenRef = useRef(false);
    const secondChanceUsedRef = useRef(false);
    const pendingGameOverRef = useRef({ result: 'Ended', resume: 'continue' });

    const [isIntroOpen, setIsIntroOpen] = useState(() => {
        try {
            return localStorage.getItem('fish_game_hide_intro') !== 'true';
        }
        catch {
            return true;
        }
    });
    const isIntroOpenRef = useRef(isIntroOpen);
    useEffect(() => {
        isIntroOpenRef.current = isIntroOpen;
    }, [isIntroOpen]);

    const hasRecordedRef = useRef(false);
    const recordResultOnce = useCallback((scoreVal, fishVal, treasureVal, resultVal) => {
        if (hasRecordedRef.current)
            return;
        hasRecordedRef.current = true;
        recordGameResult(scoreVal, fishVal, treasureVal, resultVal);
    }, [recordGameResult]);
    const handleReturnToMenu = useCallback(() => {
        if (!hasRecordedRef.current && (fishesCollectedRef.current > 0 || scoreRef.current > 0)) {
            recordResultOnce(scoreRef.current, fishesCollectedRef.current, treasuresCollectedRef.current, 'Ended');
        }
        onMainMenu();
    }, [onMainMenu, recordResultOnce]);

    const [isPuzzleModalOpen, setIsPuzzleModalOpen] = useState(true);
    const [puzzleData, setPuzzleData] = useState(null);
    const [isPuzzleLoading, setIsPuzzleLoading] = useState(false);

    const [entities, setEntities] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [splashes, setSplashes] = useState([]);

    const onEnvironmentChangeRef = useRef(onEnvironmentChange);
    useEffect(() => {
        onEnvironmentChangeRef.current = onEnvironmentChange;
    }, [onEnvironmentChange]);
    const laneRef = useRef(lane);
    const ghostModeRef = useRef(ghostModeSeconds);
    const isGameOverRef = useRef(false);
    const isPausedRef = useRef(false);
    const isRoundWinOpenRef = useRef(false);
    const isPuzzleOpenRef = useRef(true);
    const roundNumberRef = useRef(roundNumber);
    const speedRef = useRef(speedMultiplier);
    const currentEnvRef = useRef(currentEnv);
    const lastSpawnRef = useRef(0);
    const livesRef = useRef(3);
    const collectedIdsRef = useRef(new Set());
    const entitiesRef = useRef([]);
    const scoreRef = useRef(0);
    const fishesCollectedRef = useRef(0);
    const treasuresCollectedRef = useRef(0);
    const targetFishRef = useRef(targetFish);
    const targetTreasuresRef = useRef(targetTreasures);
    const roundTimeRef = useRef(roundTimeRemaining);
    useEffect(() => {
        roundTimeRef.current = roundTimeRemaining;
    }, [roundTimeRemaining]);

    useEffect(() => {
        laneRef.current = lane;
        ghostModeRef.current = ghostModeSeconds;
        isGameOverRef.current = isGameOver;
        isPausedRef.current = isPaused;
        isRoundWinOpenRef.current = isRoundWinOpen;
        isPuzzleOpenRef.current = isPuzzleModalOpen;
        roundNumberRef.current = roundNumber;
        speedRef.current = speedMultiplier;
        currentEnvRef.current = currentEnv;
        livesRef.current = lives;
        scoreRef.current = score;
        fishesCollectedRef.current = fishesCollected;
        treasuresCollectedRef.current = treasuresCollected;
        targetFishRef.current = targetFish;
        targetTreasuresRef.current = targetTreasures;
    }, [
        lane,
        ghostModeSeconds,
        isGameOver,
        isPaused,
        isRoundWinOpen,
        isPuzzleModalOpen,
        roundNumber,
        speedMultiplier,
        currentEnv,
        lives,
        score,
        fishesCollected,
        treasuresCollected,
        targetFish,
        targetTreasures,
    ]);

    const loadNewPuzzle = useCallback(async () => {
        hasRecordedRef.current = false;
        setIsPuzzleLoading(true);
        setIsPuzzleModalOpen(true);
        collectedIdsRef.current.clear();
        setEntities([]);

        const nextEnv = getRandomEnvironment(currentEnvRef.current?.id);
        setCurrentEnv(nextEnv);
        currentEnvRef.current = nextEnv;
        onEnvironmentChangeRef.current?.(nextEnv);
        try {
            const data = await fetchFishPuzzle();
            setPuzzleData(data);
        }
        catch (err) {
            console.error('Failed to load puzzle:', err);
        }
        finally {
            setIsPuzzleLoading(false);
        }
    }, []);

    useEffect(() => {
        loadNewPuzzle();

    }, []);

    const finalizeGameOver = useCallback((resultVal) => {
        soundService.playLose();
        setIsGameOver(true);
        isGameOverRef.current = true;
        recordResultOnce(scoreRef.current, fishesCollectedRef.current, treasuresCollectedRef.current, resultVal);
    }, [recordResultOnce]);

    // One handler for the "lives reached 0" event, whichever event caused it
    // (obstacle hit, puzzle timeout or round timeout). The first time it happens
    // in a game, the Second Chance trivia question is offered instead of game over.
    const handleOutOfLives = useCallback((resultVal, resume) => {
        if (secondChanceUsedRef.current) {
            finalizeGameOver(resultVal);
            return;
        }
        secondChanceUsedRef.current = true;
        pendingGameOverRef.current = { result: resultVal, resume };
        setIsSecondChanceOpen(true);
        isSecondChanceOpenRef.current = true;
    }, [finalizeGameOver]);

    const handleSecondChanceRevive = useCallback(() => {
        setIsSecondChanceOpen(false);
        isSecondChanceOpenRef.current = false;
        setLives(1);
        livesRef.current = 1;
        setGhostModeSeconds(3); // short grace period after reviving
        soundService.playFanfare();
        if (pendingGameOverRef.current.resume === 'newPuzzle') {
            loadNewPuzzle();
        }
    }, [loadNewPuzzle]);

    const handleSecondChanceGiveUp = useCallback(() => {
        setIsSecondChanceOpen(false);
        isSecondChanceOpenRef.current = false;
        finalizeGameOver(pendingGameOverRef.current.result);
    }, [finalizeGameOver]);

    const handlePuzzleSolved = (fishCount, chestCount) => {
        const validChests = Math.max(1, chestCount);
        setTargetFish(fishCount);
        setTargetTreasures(validChests);
        targetFishRef.current = fishCount;
        targetTreasuresRef.current = validChests;
        fishesCollectedRef.current = 0;
        treasuresCollectedRef.current = 0;
        setFishesCollected(0);
        setTreasuresCollected(0);
        setRoundTimeRemaining(45);
        collectedIdsRef.current.clear();
        entitiesRef.current = [];
        setEntities([]);
        setIsPuzzleModalOpen(false);
        setIsPaused(false);
        soundService.playFanfare();
        // If the Fish API image had 0 fish, there is nothing to collect: round complete.
        if (fishCount <= 0) {
            checkProgress(0, 0);
        }
    };

    const handlePuzzleTimeout = useCallback(() => {
        soundService.playIncorrect();
        const nextLives = livesRef.current - 1;
        setLives(nextLives);
        livesRef.current = nextLives;
        if (nextLives <= 0) {
            handleOutOfLives('Ended', 'newPuzzle');
        }
        else {
            loadNewPuzzle();
        }
    }, [handleOutOfLives, loadNewPuzzle]);

    useEffect(() => {
        if (isPaused || isGameOver || isPuzzleModalOpen || isSecondChanceOpen)
            return;
        const timer = setInterval(() => {
            setGameTime((t) => t + 1);
            setGhostModeSeconds((s) => (s > 0 ? s - 1 : 0));
            const prevTime = roundTimeRef.current;
            if (prevTime > 1) {
                roundTimeRef.current = prevTime - 1;
                setRoundTimeRemaining(prevTime - 1);
                return;
            }
            // Round time ran out -> lose a life. Side effects are kept outside the
            // state updater because React StrictMode runs updaters twice in dev
            // (which previously cost two lives per timeout).
            soundService.playIncorrect();
            const nextLives = livesRef.current - 1;
            setLives(nextLives);
            livesRef.current = nextLives;
            if (nextLives <= 0) {
                roundTimeRef.current = 0;
                setRoundTimeRemaining(0);
                handleOutOfLives('Ended', 'newPuzzle');
            }
            else {
                roundTimeRef.current = 45;
                setRoundTimeRemaining(45);
                loadNewPuzzle();
            }
        }, 1000);
        return () => clearInterval(timer);
    }, [isPaused, isGameOver, isPuzzleModalOpen, isSecondChanceOpen, handleOutOfLives, loadNewPuzzle]);

    const moveLeft = useCallback(() => {
        if (isPausedRef.current || isGameOverRef.current || isPuzzleOpenRef.current || isSecondChanceOpenRef.current)
            return;
        setLane((l) => {
            if (l > 0) {
                soundService.playSwimStroke();
                return l - 1;
            }
            return l;
        });
    }, []);
    const moveRight = useCallback(() => {
        if (isPausedRef.current || isGameOverRef.current || isPuzzleOpenRef.current || isSecondChanceOpenRef.current)
            return;
        setLane((l) => {
            if (l < 2) {
                soundService.playSwimStroke();
                return l + 1;
            }
            return l;
        });
    }, []);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (isIntroOpenRef.current || isPuzzleOpenRef.current || isRoundWinOpenRef.current || isSecondChanceOpenRef.current)
                return;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
                e.preventDefault();
                moveLeft();
            }
            else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
                e.preventDefault();
                moveRight();
            }
            else if (e.code === 'Space') {
                e.preventDefault();
                setIsPaused((p) => !p);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [moveLeft, moveRight]);

    const spawnItem = useCallback((timestamp) => {
        const round = Math.min(4, Math.max(1, roundNumberRef.current || 1));

        // Progressive difficulty config across 4 rounds:
        // Round 1: Gentle obstacles (18%), relaxed spawn interval (1300ms)
        // Round 2: Moderate obstacles (32%), faster spawn interval (1080ms)
        // Round 3: High obstacles (48%), fast spawn interval (880ms), occasional dual-lane obstacles
        // Round 4: Relentless obstacles (62%), rapid spawn interval (720ms), frequent dual-lane obstacles
        const roundConfig = {
            1: { obstacleChance: 0.18, baseInterval: 1300, doubleObstacleRate: 0 },
            2: { obstacleChance: 0.32, baseInterval: 1080, doubleObstacleRate: 0.12 },
            3: { obstacleChance: 0.48, baseInterval: 880, doubleObstacleRate: 0.30 },
            4: { obstacleChance: 0.62, baseInterval: 720, doubleObstacleRate: 0.45 },
        };
        const curConfig = roundConfig[round] || roundConfig[4];
        const baseInterval = curConfig.baseInterval;
        const interval = Math.max(380, baseInterval / speedRef.current);
        if (timestamp - lastSpawnRef.current < interval)
            return;
        lastSpawnRef.current = timestamp;
        const env = currentEnvRef.current;
        const prev = entitiesRef.current;

        const occupiedLanes = new Set(prev.filter((e) => e.y < 22).map((e) => e.lane));
        const availableLanes = [0, 1, 2].filter((l) => !occupiedLanes.has(l));
        const spawnLane = availableLanes.length > 0
            ? availableLanes[Math.floor(Math.random() * availableLanes.length)]
            : Math.floor(Math.random() * 3);

        const obstacleChance = curConfig.obstacleChance;
        const goodItemPool = 1.0 - obstacleChance;
                // Fish decide the round, so most good items are fish; chests are a bonus.
        const fishChance = goodItemPool * 0.75;
        const treasureChance = goodItemPool * 0.25;
        const roll = Math.random();
        let itemsToAdd = [];
        if (roll < fishChance && env.fishes.length > 0) {
            const fishDef = env.fishes[Math.floor(Math.random() * env.fishes.length)];
            itemsToAdd.push({
                id: `fish_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                lane: spawnLane,
                y: -12,
                kind: 'fish',
                fishDef,
                width: 58,
                height: 44,
            });
        }
        else if (roll < (fishChance + treasureChance) && env.treasures.length > 0) {

            const normalTreasures = env.treasures.filter((t) => t.type !== 'magic_potion');
            const potionTreasures = env.treasures.filter((t) => t.type === 'magic_potion');
            const isRarePotionRoll = Math.random() < 0.12;
            let treasureDef;
            if (isRarePotionRoll && potionTreasures.length > 0) {
                treasureDef = potionTreasures[Math.floor(Math.random() * potionTreasures.length)];
            }
            else if (normalTreasures.length > 0) {
                treasureDef = normalTreasures[Math.floor(Math.random() * normalTreasures.length)];
            }
            else {
                treasureDef = env.treasures[Math.floor(Math.random() * env.treasures.length)];
            }
            itemsToAdd.push({
                id: `treasure_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                lane: spawnLane,
                y: -12,
                kind: 'treasure',
                treasureDef,
                width: 62,
                height: 62,
            });
        }
        else if (env.obstacles.length > 0) {
            const obstacleDef = env.obstacles[Math.floor(Math.random() * env.obstacles.length)];
            itemsToAdd.push({
                id: `obs_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                lane: spawnLane,
                y: -12,
                kind: 'obstacle',
                obstacleDef,
                width: obstacleDef.width,
                height: obstacleDef.height,
            });

            // For higher rounds, spawn dual-lane obstacles to make dodging progressively harder
            if (Math.random() < curConfig.doubleObstacleRate) {
                const otherLanes = [0, 1, 2].filter((l) => l !== spawnLane);
                const secondLane = otherLanes[Math.floor(Math.random() * otherLanes.length)];
                const secondObstacleDef = env.obstacles[Math.floor(Math.random() * env.obstacles.length)];
                itemsToAdd.push({
                    id: `obs2_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                    lane: secondLane,
                    y: -12,
                    kind: 'obstacle',
                    obstacleDef: secondObstacleDef,
                    width: secondObstacleDef.width,
                    height: secondObstacleDef.height,
                });
            }
        }
        if (itemsToAdd.length > 0) {
            const updated = [...prev, ...itemsToAdd];
            entitiesRef.current = updated;
            setEntities(updated);
        }
    }, []);

    const addNotification = (text, color, laneIdx) => {
        const laneLefts = ['23.3%', '50%', '76.7%'];
        const id = `notif_${Date.now()}_${Math.random()}`;
        setNotifications((prev) => [
            ...prev,
            {
                id,
                text,
                color,
                x: laneLefts[laneIdx],
                y: 68,
            },
        ]);
        setTimeout(() => {
            setNotifications((prev) => prev.filter((n) => n.id !== id));
        }, 950);
    };

    const addSplash = useCallback(() => { }, []);

       const checkProgress = useCallback((currentFishes, currentTreasures) => {
        // The round is won when the player has collected the number of fish
        // the Fish API returned. Treasure chests are an optional bonus.
        const requiredFish = targetFishRef.current;
        const bonusChests = targetTreasuresRef.current;

        if (currentFishes >= requiredFish) {
            soundService.playFanfare();
            triggerCelebration();
            // +500 for finishing the round, +250 more if the bonus chests were also collected
            const roundBonus = currentTreasures >= bonusChests ? 750 : 500;
            const totalRoundScore = scoreRef.current + roundBonus;
            setScore(totalRoundScore);
            scoreRef.current = totalRoundScore;

            recordResultOnce(totalRoundScore, currentFishes, currentTreasures, 'Won');

            setIsPaused(true);
            isPausedRef.current = true;
            setIsRoundWinOpen(true);
            isRoundWinOpenRef.current = true;
        }
    }, [triggerCelebration, recordResultOnce]);

    const handleNextRound = useCallback(() => {
        hasRecordedRef.current = false;
        setIsRoundWinOpen(false);
        isRoundWinOpenRef.current = false;

        // If all 4 rounds are completed, next round triggers a fresh victory restart
        if (roundNumberRef.current >= 4) {
            handleRestart();
            return;
        }

        const nextRound = roundNumberRef.current + 1;
        setRoundNumber(nextRound);
        roundNumberRef.current = nextRound;

        const roundSpeeds = { 1: 1.0, 2: 1.25, 3: 1.55, 4: 1.90 };
        const nextSpeed = roundSpeeds[nextRound] || 1.90;
        setSpeedMultiplier(nextSpeed);
        speedRef.current = nextSpeed;

        setLane(1);
        laneRef.current = 1;
        entitiesRef.current = [];
        setEntities([]);
        collectedIdsRef.current.clear();

        const newEnv = getRandomEnvironment(currentEnvRef.current.id);
        setCurrentEnv(newEnv);
        if (onEnvironmentChangeRef.current) {
            onEnvironmentChangeRef.current(newEnv);
        }

        loadNewPuzzle();
    }, [loadNewPuzzle]);

    useEffect(() => {
        const tracker = { lastTime: performance.now(), animId: 0 };
        const step = (timestamp) => {
            if (!isPausedRef.current &&
                !isGameOverRef.current &&
                !isPuzzleOpenRef.current &&
                !isRoundWinOpenRef.current &&
                !isSecondChanceOpenRef.current) {
                const rawDelta = (timestamp - tracker.lastTime) / 1000;
                const delta = Math.min(rawDelta, 0.035);
                tracker.lastTime = timestamp;
                spawnItem(timestamp);
                let hitObstacle = false;
                const newlyCollectedFish = [];
                const newlyCollectedTreasures = [];
                const swimmerLane = laneRef.current;
                const isGhost = ghostModeRef.current > 0;

                const prevList = entitiesRef.current;
                const updated = [];
                for (const ent of prevList) {
                    if (collectedIdsRef.current.has(ent.id)) {
                        continue;
                    }
                    const speed = 42 * speedRef.current;
                    const nextY = ent.y + speed * delta;

                    const inCollisionWindow = nextY >= 55 && nextY <= 85;
                    const isSameLane = ent.lane === swimmerLane;
                    if (inCollisionWindow && isSameLane) {
                        collectedIdsRef.current.add(ent.id);
                        if (ent.kind === 'fish' && ent.fishDef) {
                            newlyCollectedFish.push(ent.fishDef);
                        }
                        else if (ent.kind === 'treasure' && ent.treasureDef) {
                            newlyCollectedTreasures.push(ent.treasureDef);
                        }
                        else if (ent.kind === 'obstacle' && ent.obstacleDef) {
                            if (isGhost) {
                                addNotification(`👻 PHASED!`, '#67e8f9', swimmerLane);
                            }
                            else {
                                hitObstacle = true;
                            }
                        }
                        continue;
                    }
                    if (nextY <= 105) {
                        updated.push({ ...ent, y: nextY });
                    }
                }
                entitiesRef.current = updated;
                setEntities(updated);

                if (newlyCollectedFish.length > 0) {
                    for (const fishDef of newlyCollectedFish) {
                        soundService.playFishCollect();
                        addSplash(swimmerLane, 60, '#38bdf8');
                        setScore((s) => s + fishDef.points);
                        addNotification(`+${fishDef.points} ${fishDef.name}`, '#fef08a', swimmerLane);
                        fishesCollectedRef.current += 1;
                        const updatedFishes = fishesCollectedRef.current;
                        const currentTreasures = treasuresCollectedRef.current;
                        setFishesCollected(updatedFishes);
                        checkProgress(updatedFishes, currentTreasures);
                    }
                }
                if (newlyCollectedTreasures.length > 0) {
                    for (const treasureDef of newlyCollectedTreasures) {
                        soundService.playCoin();
                        addSplash(swimmerLane, 60, '#facc15');
                        setScore((s) => s + treasureDef.points);
                        if (treasureDef.grantsGhostMode || treasureDef.type === 'magic_potion') {
                            setGhostModeSeconds(5);
                            addNotification(`+${treasureDef.points} 👻 GHOST 5s!`, '#c084fc', swimmerLane);
                        }
                        else {
                            addNotification(`+${treasureDef.points} 💎 TREASURE!`, '#67e8f9', swimmerLane);
                        }
                        treasuresCollectedRef.current += 1;
                        const updatedTreasures = treasuresCollectedRef.current;
                        const currentFishes = fishesCollectedRef.current;
                        setTreasuresCollected(updatedTreasures);
                        checkProgress(currentFishes, updatedTreasures);
                    }
                }
                if (hitObstacle) {
                    soundService.playObstacleHit(hitObstacle.obstacleDef?.type);
                    const nextLives = livesRef.current - 1;
                    setLives(nextLives);
                    livesRef.current = nextLives;
                    if (nextLives <= 0) {
                        handleOutOfLives(fishesCollectedRef.current >= targetFishRef.current ? 'Won' : 'Ended', 'continue');
                    }
                    else {

                        setGhostModeSeconds(2);
                    }
                }
            }
            else {
                tracker.lastTime = timestamp;
            }
            tracker.animId = requestAnimationFrame(step);
        };
        tracker.animId = requestAnimationFrame(step);
        return () => cancelAnimationFrame(tracker.animId);
    }, [spawnItem, checkProgress, addSplash, handleOutOfLives]);

    const handleRestart = () => {
        hasRecordedRef.current = false;
        secondChanceUsedRef.current = false;
        setIsSecondChanceOpen(false);
        isSecondChanceOpenRef.current = false;
        const newEnv = getRandomEnvironment();
        setCurrentEnv(newEnv);
        if (onEnvironmentChange) {
            onEnvironmentChange(newEnv);
        }
        collectedIdsRef.current.clear();
        fishesCollectedRef.current = 0;
        treasuresCollectedRef.current = 0;
        entitiesRef.current = [];
        setEntities([]);
        setNotifications([]);
        setScore(0);
        setFishesCollected(0);
        setTreasuresCollected(0);
        setGameTime(0);
        setRoundTimeRemaining(45);
        setLives(3);
        setRoundNumber(1);
        roundNumberRef.current = 1;
        setLane(1);
        laneRef.current = 1;
        setSpeedMultiplier(1.0);
        speedRef.current = 1.0;
        setGhostModeSeconds(0);
        setIsGameOver(false);
        isGameOverRef.current = false;
        setIsRoundWinOpen(false);
        isRoundWinOpenRef.current = false;
        setIsPaused(false);
        isPausedRef.current = false;
        soundService.playMatchStart();
        loadNewPuzzle();
    };

    const getLaneLeft = (l) => {
        if (l === 0)
            return '23.3%';
        if (l === 1)
            return '50%';
        return '76.7%';
    };
    const getPoolBorderClass = (envId) => {
        if (envId === 'deep_ocean')
            return 'border-cyan-200/95 shadow-[0_0_35px_rgba(186,230,253,0.6)]';
        if (envId === 'sunken_treasure_zone')
            return 'border-amber-400/90 shadow-[0_0_35px_rgba(245,158,11,0.45)]';
        return 'border-cyan-300/90 shadow-[0_0_35px_rgba(56,189,248,0.35)]';
    };
    return (<div className="w-full flex flex-col items-center select-none py-1 sm:py-2 px-1 sm:px-2 mx-auto z-10" style={{ maxWidth: '1100px' }}>

        <div className="flex flex-row items-start gap-4 w-full">

            <div className="flex-shrink-0">
                <GameHUD roundNumber={roundNumber} fishesCollected={fishesCollected} targetFish={targetFish} treasuresCollected={treasuresCollected} targetTreasures={targetTreasures} gameTime={gameTime} roundTimeRemaining={roundTimeRemaining} lives={lives} ghostModeSeconds={ghostModeSeconds} onPause={() => setIsPaused(true)} />
            </div>

            <div className={`relative flex-1 h-[560px] sm:h-[660px] rounded-[36px] overflow-hidden border-4 select-none transition-all duration-500 ${getPoolBorderClass(currentEnv.id)}`} style={getPoolStyle(currentEnv)}>

                <div className="absolute inset-y-0 left-0 z-10 pointer-events-none transition-all duration-500" style={{ width: '10%', ...getDeckStyle(currentEnv, 'left') }} />

                <div className="absolute inset-y-0 right-0 z-10 pointer-events-none transition-all duration-500" style={{ width: '10%', ...getDeckStyle(currentEnv, 'right'), transform: 'scaleX(-1)' }} />

                <div className="absolute inset-y-0 pointer-events-none" style={{ left: '10%', right: '10%', ...getWaterStyle(currentEnv) }} />

                <LaneBuoyRope leftPercent="36.7%" envId={currentEnv.id} />
                <LaneBuoyRope leftPercent="63.3%" envId={currentEnv.id} />

                <div className="absolute inset-0 pointer-events-none z-[25]">
                    {entities.map((ent) => (<div key={ent.id} className="absolute" style={{
                        left: getLaneLeft(ent.lane),
                        top: `${ent.y}%`,
                        transform: 'translate3d(-50%, -50%, 0)',
                        willChange: 'top',
                    }}>

                        {ent.kind === 'fish' && ent.fishDef && (<Fish species={ent.fishDef.species} size={58} isCollected={ent.collected} />)}

                        {ent.kind === 'treasure' && ent.treasureDef && (<Treasure type={ent.treasureDef.type} size={62} isCollected={ent.collected} />)}

                        {ent.kind === 'obstacle' && ent.obstacleDef && (<div className="relative">
                            {ent.obstacleDef.type === 'ship_log' && (<img src="/game-assets/log.svg" alt="3D Floating Bark Log" className="w-28 h-14 sm:w-32 sm:h-16 object-contain drop-shadow-md" />)}
                            {ent.obstacleDef.type === 'reef_rock' && (<img src="/game-assets/rock-3d.png" alt="3D Reef Rock Boulder" className="w-18 h-16 sm:w-22 sm:h-20 object-contain filter drop-shadow-[0_10px_20px_rgba(2,29,56,0.65)] select-none pointer-events-none" onError={(e) => {
                                ;
                                e.currentTarget.src = '/game-assets/rock.svg';
                            }} />)}
                            {ent.obstacleDef.type === 'abyss_rock' && (<img src="/game-assets/rock-3d.png" alt="3D Abyss Rock Boulder" className="w-18 h-16 sm:w-22 sm:h-20 object-contain filter hue-rotate-180 brightness-90 drop-shadow-[0_10px_20px_rgba(2,29,56,0.65)] select-none pointer-events-none" onError={(e) => {
                                ;
                                e.currentTarget.src = '/game-assets/rock.svg';
                            }} />)}
                            {ent.obstacleDef.type === 'seaweed' && (<img src="/game-assets/seaweed-3d.png" alt="3D Aquatic Seaweed" className="w-16 h-20 sm:w-20 sm:h-24 object-contain filter drop-shadow-[0_8px_16px_rgba(2,29,56,0.55)] animate-sway select-none pointer-events-none" onError={(e) => {
                                ;
                                e.currentTarget.src = '/game-assets/seaweed.svg';
                            }} />)}
                            {ent.obstacleDef.type === 'deep_mine' && (<div className="relative w-18 h-18 sm:w-20 sm:h-20 flex items-center justify-center">

                                <div className="absolute inset-1 rounded-full bg-red-600/35 blur-md animate-ping" />
                                <img src="/game-assets/naval-mine-3d.png" alt="3D Naval Sea Mine Bomb" className="w-full h-full object-contain filter drop-shadow-[0_10px_22px_rgba(220,38,38,0.75)] animate-pulse select-none pointer-events-none" />
                            </div>)}
                            {ent.obstacleDef.type === 'spiky_urchin' && (<div className="relative w-16 h-16 sm:w-18 sm:h-18 flex items-center justify-center filter drop-shadow-[0_8px_16px_rgba(88,28,135,0.7)]">
                                <svg viewBox="0 0 100 100" className="w-full h-full animate-spin" style={{ animationDuration: '16s' }}>
                                    <defs>
                                        <radialGradient id="urchinGlow" cx="50%" cy="50%" r="50%">
                                            <stop offset="0%" stopColor="#a855f7" />
                                            <stop offset="60%" stopColor="#3b0764" />
                                            <stop offset="100%" stopColor="#1e1b4b" />
                                        </radialGradient>
                                    </defs>
                                    {Array.from({ length: 16 }).map((_, i) => (<polygon key={i} points="50,4 47,48 53,48" fill="#6b21a8" stroke="#c084fc" strokeWidth="1" transform={`rotate(${i * 22.5} 50 50)`} />))}
                                    <circle cx="50" cy="50" r="22" fill="url(#urchinGlow)" stroke="#c084fc" strokeWidth="2" />
                                    <circle cx="50" cy="50" r="7" fill="#f43f5e" className="animate-ping" />
                                </svg>
                            </div>)}
                            {ent.obstacleDef.type === 'rusted_anchor' && (<div className="relative w-16 h-16 sm:w-18 sm:h-18 flex items-center justify-center filter drop-shadow-[0_8px_16px_rgba(69,26,3,0.7)]">
                                <svg viewBox="0 0 100 100" className="w-full h-full">
                                    <path d="M50 16 A6 6 0 1 0 50 28 A6 6 0 1 0 50 16 M50 28 L50 82 M34 40 L66 40 M20 62 C24 82 76 82 80 62 L86 64 C81 90 19 90 14 64 Z" fill="#78350f" stroke="#451a03" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </div>)}
                        </div>)}
                    </div>))}
                </div>

                <Player lane={lane} isGhostMode={ghostModeSeconds > 0} />

                <CollectionSystem notifications={notifications} splashes={splashes} />
            </div>

        </div>

        <GameIntroModal isOpen={isIntroOpen} onClose={() => setIsIntroOpen(false)} />

        <FishPuzzleModal isOpen={isPuzzleModalOpen && !isIntroOpen && !isSecondChanceOpen} puzzle={puzzleData} isLoading={isPuzzleLoading} roundNumber={roundNumber} lives={lives} onSolveCorrect={handlePuzzleSolved} onTimeOut={handlePuzzleTimeout} />

        <GamePausedModal isOpen={isPaused && !isPuzzleModalOpen && !isRoundWinOpen && !isSecondChanceOpen} onResume={() => setIsPaused(false)} onRestart={handleRestart} onMainMenu={handleReturnToMenu} onLeaderboard={onLeaderboard} />

        <RoundWinModal isOpen={isRoundWinOpen} roundNumber={roundNumber} score={score} roundBonus={500} fishesCollected={fishesCollected} targetFish={targetFish} treasuresCollected={treasuresCollected} targetTreasures={targetTreasures} nextSpeedMultiplier={Math.min(2.4, 1.0 + roundNumber * 0.15)} onNextRound={handleNextRound} onMainMenu={handleReturnToMenu} />

        <GameOverScreen isOpen={isGameOver} score={score} fishes={fishesCollected} treasures={treasuresCollected} onPlayAgain={handleRestart} onMainMenu={handleReturnToMenu} />
        
        <SecondChanceModal isOpen={isSecondChanceOpen} onRevive={handleSecondChanceRevive} onGiveUp={handleSecondChanceGiveUp}/>
    </div>);
};
export default GameEngine;

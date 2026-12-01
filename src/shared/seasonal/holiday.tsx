import React, { useId, useSyncExternalStore } from 'react';
import { STORAGE_KEYS } from '../config/constants';

/** The decoration runs the whole month of December, by the clock of the person's device. */
export const isHolidaySeason = (date: Date = new Date()): boolean => date.getMonth() === 11;

const CHANGED = 'holiday:changed';

// ponytail: the month is read when something renders, so a tab left open across midnight on Dec 1 or Jan 1 changes on its next reload.
const read = (): boolean => isHolidaySeason() && localStorage.getItem(STORAGE_KEYS.HOLIDAY_DECOR) !== 'off';

const subscribe = (notify: () => void) => {
    window.addEventListener(CHANGED, notify);
    // Another tab of the same person turned it on or off
    window.addEventListener('storage', notify);
    return () => {
        window.removeEventListener(CHANGED, notify);
        window.removeEventListener('storage', notify);
    };
};

/** Each person turns the decoration on or off for their own browser; on is the default. */
export const setHolidayDecor = (on: boolean): void => {
    if (on) localStorage.removeItem(STORAGE_KEYS.HOLIDAY_DECOR);
    else localStorage.setItem(STORAGE_KEYS.HOLIDAY_DECOR, 'off');
    window.dispatchEvent(new Event(CHANGED));
};

/** True in December unless the person turned the decoration off. */
export const useHolidayDecor = (): boolean => useSyncExternalStore(subscribe, read, () => false);

const FLAKES = 24;

/**
 * Spread without a random source: the same flakes on every render, so nothing jumps when React renders again.
 * One in three is a crystal; the rest are small soft dots, which read as depth.
 */
const flake = (i: number) => {
    const crystal = i % 3 === 0;
    const size = crystal ? 11 + (i % 4) * 2 : 4 + (i % 3);
    const fall: React.CSSProperties = {
        left: `${(i * 37 + 11) % 100}%`,
        animationDuration: `${(crystal ? 16 : 12) + (i % 7) * 2.5}s`,
        // Negative, so the screen already has snow at every height when the page opens
        animationDelay: `${-((i * 1.9) % 26)}s`,
    };
    const sway: React.CSSProperties = {
        width: size,
        height: size,
        opacity: crystal ? 0.55 + (i % 3) * 0.12 : 0.6 + (i % 4) * 0.1,
        animationDuration: `${3.5 + (i % 5) * 0.9}s`,
        animationDelay: `${-(i % 6) * 0.7}s`,
    };
    return { crystal, size, fall, sway };
};

/** Six arms with their side branches. The stroke scales with the flake, so a small one stays fine and never turns into a blot. */
const Crystal: React.FC<{ size: number }> = ({ size }) => (
    <svg viewBox="-12 -12 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round">
        {[0, 60, 120].map((angle) => (
            <path key={angle} transform={`rotate(${angle})`} d="M0 -10V10M0 -6l-3 -3M0 -6l3 -3M0 6l-3 3M0 6l3 3" />
        ))}
    </svg>
);

/**
 * Snow over the whole application. Decoration only: it takes no clicks, no focus and no screen reader, it moves on the
 * compositor (transform) without any script running, and it is absent with reduced motion and in print (index.css).
 */
export const HolidayLayer: React.FC = () => {
    if (!useHolidayDecor()) return null;
    return (
        <div data-holiday-snow aria-hidden="true" className="holiday-snow">
            {Array.from({ length: FLAKES }, (_, i) => {
                const { crystal, size, fall, sway } = flake(i);
                return (
                    <span key={i} style={fall}>
                        <i className={crystal ? 'holiday-crystal' : 'holiday-dot'} style={sway}>
                            {crystal && <Crystal size={size} />}
                        </i>
                    </span>
                );
            })}
        </div>
    );
};

/**
 * Santa hat for the top left corner of the 64x64 brand mark. Lives inside its <svg>, so it scales with it and keeps its
 * proportions at every size. The gradient id is per instance: several marks can be on screen at once.
 */
export const HolidayHat: React.FC = () => {
    const id = useId();
    return (
        <g data-holiday-hat transform="rotate(-16 14 12)" strokeLinecap="round" strokeLinejoin="round">
            <defs>
                <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#f87171" />
                    <stop offset="0.45" stopColor="#dc2626" />
                    <stop offset="1" stopColor="#991b1b" />
                </linearGradient>
            </defs>
            {/* Soft shadow the hat casts on the mark */}
            <ellipse cx={14} cy={19.5} rx={15} ry={2.6} fill="#0f172a" opacity={0.14} stroke="none" />
            {/* Body: rises on the left and folds over to the right, where the tip hangs */}
            <path d="M0 13C0 1 8 -9 19 -9c9 0 15 6 19 14-4 -3 -8 -2 -9 3 -1 2 -1 4 -1 5Z" fill={`url(#${id})`} stroke="#991b1b" strokeWidth={1} />
            {/* The fold, a shade darker */}
            <path d="M19 -9c9 0 15 6 19 14-4 -3 -8 -2 -9 3 0 -7 -4 -13 -10 -17Z" fill="#7f1d1d" opacity={0.35} stroke="none" />
            {/* Highlight along the crown */}
            <path d="M5 4C7 -2 12 -6 18 -6" fill="none" stroke="#fecaca" strokeWidth={1.6} opacity={0.7} />
            <circle cx={38.5} cy={7} r={5.2} fill="#fff" stroke="#cbd5e1" strokeWidth={1.2} />
            <circle cx={37} cy={5.4} r={1.5} fill="#f1f5f9" stroke="none" />
            <rect x={-3} y={9} width={34} height={9.5} rx={4.75} fill="#fff" stroke="#cbd5e1" strokeWidth={1.2} />
            <path d="M1 12.4h24" fill="none" stroke="#f1f5f9" strokeWidth={1.6} />
        </g>
    );
};

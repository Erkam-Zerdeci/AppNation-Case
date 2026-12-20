export function getSecondsUntilUtcMidnight(now: Date = new Date()): number {
    const nextUtcMidnightMs = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 1,
        0,
        0,
        0,
        0
    );

    return Math.max(1, Math.ceil((nextUtcMidnightMs - now.getTime()) / 1000));
}
import { useState, useEffect, useRef } from 'react';

export interface UseSmartLoadingOptions {
  /**
   * Time in milliseconds to delay showing the loader or skeleton.
   * If the operation resolves faster than this grace threshold, no loader is shown,
   * avoiding jarring micro-flashes for instant operations.
   * Default: 150ms.
   */
  delayMs?: number;

  /**
   * Minimum duration in milliseconds the loader or skeleton remains visible once shown.
   * Prevents flickering when an operation takes slightly longer than delayMs.
   * Crucially, this does NOT delay underlying data operations or state updates.
   * Default: 320ms.
   */
  minVisibleMs?: number;

  /**
   * If true, shows the loading skeleton immediately without waiting for delayMs.
   * Essential for initial blocking page mounts or folder transitions where leaving
   * the screen blank or showing stale items would disorient the user.
   * Default: false.
   */
  immediate?: boolean;
}

/**
 * Custom hook implementing smart loading visibility:
 * - Avoids flashing loaders for instant operations (< delayMs).
 * - Enforces a calm minimum visible duration once a loader has appeared to prevent flickering.
 * - Supports immediate appearance for empty initial screens so users never stare at blank areas.
 * - Automatically cleans up timers to prevent memory leaks.
 */
export function useSmartLoading(
  isLoading: boolean,
  options: UseSmartLoadingOptions = {}
): boolean {
  const {
    delayMs = 150,
    minVisibleMs = 320,
    immediate = false
  } = options;

  const [shouldShow, setShouldShow] = useState<boolean>(() => immediate && isLoading);
  const showStartTimeRef = useRef<number | null>(immediate && isLoading ? Date.now() : null);
  const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const minTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(true);

  // Track component mount status
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (isLoading) {
      // Clear any pending dismissal timer if a new load cycle begins
      if (minTimerRef.current) {
        clearTimeout(minTimerRef.current);
        minTimerRef.current = null;
      }

      if (immediate) {
        if (delayTimerRef.current) {
          clearTimeout(delayTimerRef.current);
          delayTimerRef.current = null;
        }
        showStartTimeRef.current = Date.now();
        if (!shouldShow && isMountedRef.current) {
          setShouldShow(true);
        }
      } else if (!shouldShow && !delayTimerRef.current) {
        // Start grace period delay before presenting loader
        delayTimerRef.current = setTimeout(() => {
          if (isMountedRef.current) {
            showStartTimeRef.current = Date.now();
            setShouldShow(true);
          }
          delayTimerRef.current = null;
        }, delayMs);
      }
    } else {
      // isLoading resolved to false
      if (delayTimerRef.current) {
        // Operation completed before delayMs threshold -> cancel loader presentation
        clearTimeout(delayTimerRef.current);
        delayTimerRef.current = null;
      }

      if (shouldShow) {
        const startTime = showStartTimeRef.current ?? Date.now();
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, minVisibleMs - elapsed);

        if (remaining > 0) {
          if (minTimerRef.current) clearTimeout(minTimerRef.current);
          minTimerRef.current = setTimeout(() => {
            if (isMountedRef.current) {
              setShouldShow(false);
              showStartTimeRef.current = null;
            }
            minTimerRef.current = null;
          }, remaining);
        } else {
          if (isMountedRef.current) {
            setShouldShow(false);
            showStartTimeRef.current = null;
          }
        }
      }
    }

    return () => {
      if (delayTimerRef.current) {
        clearTimeout(delayTimerRef.current);
        delayTimerRef.current = null;
      }
      if (minTimerRef.current) {
        clearTimeout(minTimerRef.current);
        minTimerRef.current = null;
      }
    };
  }, [isLoading, immediate, delayMs, minVisibleMs, shouldShow]);

  return shouldShow;
}

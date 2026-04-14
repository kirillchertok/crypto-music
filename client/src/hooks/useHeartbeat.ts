import { useCallback, useEffect, useRef } from 'react';

import { listeningsApi } from '../api/listenings';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setListeningId } from '../store/slices/playerSlice';

const HEARTBEAT_INTERVAL = 10000; // 10 секунд

export const useHeartbeat = () => {
  const dispatch = useAppDispatch();
  const { isPlaying, currentTrack } = useAppSelector((state) => state.player);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const listeningIdRef = useRef<string | null>(null);
  const currentTrackIdRef = useRef<string | null>(null);

  const clearHeartbeat = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const sendHeartbeat = useCallback(async () => {
    const id = listeningIdRef.current;
    if (!id) return;

    try {
      const response = await listeningsApi.heartbeat(id);

      if (response.isCompleted) {
        console.log('Прослушивание засчитано');
        listeningIdRef.current = null;
        currentTrackIdRef.current = null;
        dispatch(setListeningId(null));
        clearHeartbeat();
      }
    } catch (error) {
      console.error('Ошибка heartbeat:', error);
      clearHeartbeat();
    }
  }, [clearHeartbeat, dispatch]);

  const startHeartbeat = useCallback(
    async (trackId: string) => {
      try {
        // Если уже слушаем этот же трек — не перезапускаем
        if (listeningIdRef.current && currentTrackIdRef.current === trackId) {
          // Просто возобновляем interval
          if (!intervalRef.current) {
            intervalRef.current = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL);
          }
          return;
        }

        // Останавливаем предыдущий heartbeat
        await endHeartbeat();

        // Начинаем новое прослушивание
        const response = await listeningsApi.start(trackId);
        listeningIdRef.current = response.listeningId;
        currentTrackIdRef.current = trackId;
        dispatch(setListeningId(response.listeningId));

        // Запускаем interval
        intervalRef.current = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL);
      } catch (error) {
        console.error('Ошибка начала прослушивания:', error);
      }
    },
    [dispatch, sendHeartbeat],
  );

  const pauseHeartbeat = useCallback(() => {
    // При паузе останавливаем interval, но НЕ завершаем прослушивание
    clearHeartbeat();
  }, [clearHeartbeat]);

  const endHeartbeat = useCallback(async () => {
    const id = listeningIdRef.current;

    clearHeartbeat();

    if (id) {
      try {
        await listeningsApi.end(id);
      } catch (error) {
        console.error('Ошибка завершения прослушивания:', error);
      }

      listeningIdRef.current = null;
      currentTrackIdRef.current = null;
      dispatch(setListeningId(null));
    }
  }, [clearHeartbeat, dispatch]);

  // При изменении isPlaying
  useEffect(() => {
    if (isPlaying && currentTrack) {
      void startHeartbeat(currentTrack.id);
    } else if (!isPlaying) {
      // При паузе — приостанавливаем heartbeat
      pauseHeartbeat();
    }
  }, [isPlaying, currentTrack, startHeartbeat, pauseHeartbeat]);

  // Очистка при размонтировании
  useEffect(() => {
    return () => {
      void endHeartbeat();
    };
  }, [endHeartbeat]);

  return {
    startHeartbeat,
    pauseHeartbeat,
    endHeartbeat,
    clearHeartbeat,
  };
};

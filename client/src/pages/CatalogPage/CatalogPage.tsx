import { useCallback, useEffect, useState } from 'react';

import ErrorState from '../../components/ErrorState/ErrorState';
import TrackCard from '../../components/TrackCard/TrackCard';
import TracksSkeleton from '../../components/TracksSkeleton/TracksSkeleton';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { play } from '../../store/slices/playerSlice';
import { fetchTracks } from '../../store/slices/tracksSlice';
import type { Track } from '../../types/track';
import styles from './CatalogPage.module.scss';

const CatalogPage: React.FC = () => {
    const dispatch = useAppDispatch();
    const { ids, entities, pagination, isLoading, error } = useAppSelector(state => state.tracks);
    const isAuthenticated = useAppSelector(state => state.auth.isAuthenticated);
    const [page, setPage] = useState(1);
    const limit = 20;

    useEffect(() => {
        dispatch(fetchTracks({ page, limit }));
    }, [dispatch, page, limit]);

    const handlePlay = useCallback(
        (trackId: string) => {
            const track = entities[trackId] as Track | undefined;
            if (!track) return;

            const tracks = ids.map(id => entities[id] as Track).filter(Boolean);
            dispatch(play({ track, queue: tracks }));
        },
        [dispatch, entities, ids]
    );

    const handleNextPage = useCallback(() => {
        if (pagination && page < pagination.totalPages) {
            setPage(prev => prev + 1);
        }
    }, [page, pagination]);

    const handlePrevPage = useCallback(() => {
        if (page > 1) {
            setPage(prev => prev - 1);
        }
    }, [page]);

    if (isLoading && ids.length === 0) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Каталог треков</h1>
                <TracksSkeleton />
            </div>
        );
    }

    if (error) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Каталог треков</h1>
                <ErrorState
                    title='Не удалось загрузить каталог'
                    message='Произошла ошибка при загрузке треков'
                    onRetry={() => dispatch(fetchTracks({ page, limit }))}
                />
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Каталог треков</h1>

            {ids.length === 0 ? (
                <div className={styles.empty}>
                    <p>Треков пока нет</p>
                    <p className={styles.emptyHint}>
                        Станьте первым артистом — загрузите свой трек!
                    </p>
                </div>
            ) : (
                <>
                    <div className={styles.list}>
                        {ids.map(id => {
                            const track = entities[id] as Track | undefined;
                            if (!track) return null;
                            return (
                                <TrackCard
                                    key={id}
                                    track={track}
                                    onPlay={handlePlay}
                                    isAuthenticated={isAuthenticated}
                                />
                            );
                        })}
                    </div>

                    {pagination && pagination.totalPages > 1 && (
                        <div className={styles.pagination}>
                            <button
                                type='button'
                                className={styles.pageButton}
                                onClick={handlePrevPage}
                                disabled={page <= 1}
                            >
                                ← Назад
                            </button>
                            <span className={styles.pageInfo}>
                                Страница {page} из {pagination.totalPages}
                            </span>
                            <button
                                type='button'
                                className={styles.pageButton}
                                onClick={handleNextPage}
                                disabled={page >= pagination.totalPages}
                            >
                                Вперёд →
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default CatalogPage;


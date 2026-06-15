/* eslint-disable @typescript-eslint/no-unused-vars */

import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';
import { FiMenu, FiX } from 'react-icons/fi';

import { albumsApi, AVAILABLE_GENRES } from '../../api/albums';
import { Button } from '../ui';
import styles from './EditAlbumModal.module.scss';

const MAX_GENRES = 4;

interface EditAlbumModalProps {
    album: {
        id: string;
        title: string;
        coverPath: string | null;
        genres?: string[];
        tracks?: { id: string; title: string; duration: number; playsCount: number }[];
    };
    onClose: () => void;
    onSuccess: () => void;
    onDelete: () => void;
}

const EditAlbumModal: React.FC<EditAlbumModalProps> = ({ album, onClose, onSuccess, onDelete }) => {
    const [title, setTitle] = useState(album.title);
    const [selectedGenres, setSelectedGenres] = useState<string[]>(album.genres || []);
    const [_coverFile, setCoverFile] = useState<File | null>(null);
    const [coverPreview, setCoverPreview] = useState<string | null>(
        album.coverPath ? `/uploads/${album.coverPath}` : null
    );
    const [isSubmitting, setIsSubmitting] = useState(false);
    const toast = useToast();
    const loader = useLoader();
    const [tracks, setTracks] = useState(album.tracks || []);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

    const toggleGenre = useCallback((genre: string) => {
        setSelectedGenres(prev => {
            if (prev.includes(genre)) return prev.filter(g => g !== genre);
            if (prev.length >= MAX_GENRES) return prev;
            return [...prev, genre];
        });
    }, []);

    const handleCoverChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setCoverFile(file);
            const reader = new FileReader();
            reader.onload = event => setCoverPreview(event.target?.result as string);
            reader.readAsDataURL(file);
        }
    }, []);

    const handleDragStart = useCallback((index: number) => {
        setDraggedIndex(index);
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
    }, []);

    const handleDrop = useCallback(
        (dropIndex: number) => {
            if (draggedIndex === null || draggedIndex === dropIndex) return;
            setTracks(prev => {
                const updated = [...prev];
                const [dragged] = updated.splice(draggedIndex, 1);
                updated.splice(dropIndex, 0, dragged);
                return updated;
            });
            setDraggedIndex(null);
        },
        [draggedIndex]
    );

    const handleSave = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            if (!title.trim()) {
                toast.showToast('error', 'Введите название альбома');
                return;
            }
            setIsSubmitting(true);
            loader.show();
            try {
                // Сохраняем метаданные альбома
                await albumsApi.update(album.id, {
                    title,
                    genres: selectedGenres.length > 0 ? selectedGenres : undefined,
                });
                // Сохраняем новый порядок треков
                if (tracks.length > 0) {
                    const trackIds = tracks.map(t => t.id);
                    await albumsApi.updateTrackOrder(album.id, trackIds);
                }
                onSuccess();
            } catch {
                toast.showToast('error', 'Не удалось обновить альбом');
            } finally {
                setIsSubmitting(false);
                loader.hide();
            }
        },
        [title, selectedGenres, tracks, album.id, onSuccess]
    );

    const handleDelete = useCallback(() => {
        if (window.confirm('Вы уверены, что хотите удалить альбом? Все треки будут отвязаны.')) {
            onDelete();
        }
    }, [onDelete]);

    // Обновляем треки при изменении album.tracks
    useEffect(() => {
        setTracks(album.tracks || []);
    }, [album.tracks]);

    return (
        <div
            className={styles.overlay}
            onClick={onClose}
        >
            <div
                className={styles.modal}
                onClick={e => e.stopPropagation()}
            >
                <div className={styles.header}>
                    <h2 className={styles.title}>Редактировать альбом</h2>
                    <button
                        type='button'
                        className={styles.closeBtn}
                        onClick={onClose}
                    >
                        <FiX />
                    </button>
                </div>

                {/* Inline errors moved to Toasts */}

                <form
                    onSubmit={handleSave}
                    className={styles.form}
                >
                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Название</label>
                        <input
                            type='text'
                            className={styles.input}
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            placeholder='Название альбома'
                        />
                    </div>

                    <div className={styles.genresSection}>
                        <label className={styles.label}>Жанры (до {MAX_GENRES})</label>
                        <div className={styles.genresGrid}>
                            {AVAILABLE_GENRES.map(genre => (
                                <button
                                    key={genre}
                                    type='button'
                                    className={`${styles.genreBtn} ${selectedGenres.includes(genre) ? styles.genreBtnActive : ''}`}
                                    onClick={() => toggleGenre(genre)}
                                    disabled={
                                        !selectedGenres.includes(genre) &&
                                        selectedGenres.length >= MAX_GENRES
                                    }
                                >
                                    {genre}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className={styles.coverSection}>
                        <label className={styles.label}>Обложка</label>
                        <div className={styles.coverPreview}>
                            {coverPreview ? (
                                <img
                                    src={coverPreview}
                                    alt='Обложка'
                                />
                            ) : (
                                <div className={styles.coverPlaceholder}>💿</div>
                            )}
                            <label className={styles.changeCoverBtn}>
                                <span>Изменить</span>
                                <input
                                    type='file'
                                    accept='image/*'
                                    onChange={handleCoverChange}
                                    className={styles.hiddenInput}
                                />
                            </label>
                        </div>
                    </div>

                    {/* Порядок треков */}
                    {tracks.length > 0 && (
                        <div className={styles.tracksOrderSection}>
                            <label className={styles.label}>Порядок треков (перетащите)</label>
                            <div className={styles.tracksOrderList}>
                                {tracks.map((track, index) => (
                                    <div
                                        key={track.id}
                                        className={`${styles.trackOrderItem} ${draggedIndex === index ? styles.trackDragging : ''}`}
                                        draggable
                                        onDragStart={() => handleDragStart(index)}
                                        onDragOver={handleDragOver}
                                        onDrop={() => handleDrop(index)}
                                    >
                                        <span className={styles.dragHandle}>
                                            <FiMenu />
                                        </span>
                                        <span className={styles.trackOrderNumber}>{index + 1}</span>
                                        <span className={styles.trackOrderTitle}>
                                            {track.title}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className={styles.actions}>
                        <Button
                            type='button'
                            variant='danger'
                            onClick={handleDelete}
                        >
                            Удалить
                        </Button>
                        <div className={styles.rightActions}>
                            <Button
                                type='button'
                                variant='secondary'
                                onClick={onClose}
                            >
                                Отмена
                            </Button>
                            <Button
                                type='submit'
                                variant='primary'
                                isLoading={isSubmitting}
                            >
                                Сохранить
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditAlbumModal;


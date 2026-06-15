import { useCallback, useState } from 'react';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';
import { FiX } from 'react-icons/fi';

import { tracksApi } from '../../api/tracks';
import { Button, Input } from '../ui';
import styles from './EditTrackModal.module.scss';

interface EditTrackModalProps {
    track: {
        id: string;
        title: string;
        coverPath: string | null;
        genre?: string | null;
    };
    onClose: () => void;
    onSuccess: () => void;
}

const EditTrackModal: React.FC<EditTrackModalProps> = ({ track, onClose, onSuccess }) => {
    const [title, setTitle] = useState(track.title);
    const [genre, setGenre] = useState(track.genre || '');
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [trackFile, setTrackFile] = useState<File | null>(null);
    const [coverPreview, setCoverPreview] = useState<string | null>(
        track.coverPath ? `/uploads/${track.coverPath}` : null
    );
    const [isSubmitting, setIsSubmitting] = useState(false);
    const toast = useToast();
    const loader = useLoader();

    const handleCoverChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setCoverFile(file);
            const reader = new FileReader();
            reader.onload = event => setCoverPreview(event.target?.result as string);
            reader.readAsDataURL(file);
        }
    }, []);

    const handleTrackChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setTrackFile(file);
        }
    }, []);

    const handleSubmit = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            // clear previous errors
            if (!title.trim()) {
                toast.showToast('error', 'Введите название трека');
                return;
            }
            setIsSubmitting(true);
            loader.show();
            try {
                const formData = new FormData();
                formData.append('title', title);
                if (genre) formData.append('genre', genre);
                if (coverFile) formData.append('cover', coverFile);
                if (trackFile) formData.append('track', trackFile);
                await tracksApi.update(track.id, formData);
                onSuccess();
            } catch {
                toast.showToast('error', 'Не удалось обновить трек');
            } finally {
                setIsSubmitting(false);
                loader.hide();
            }
        },
        [title, genre, coverFile, trackFile, track.id, onSuccess]
    );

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
                    <h2 className={styles.title}>Редактировать трек</h2>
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
                    onSubmit={handleSubmit}
                    className={styles.form}
                >
                    <Input
                        label='Название'
                        type='text'
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        placeholder='Название трека'
                    />

                    <Input
                        label='Жанр'
                        type='text'
                        value={genre}
                        onChange={e => setGenre(e.target.value)}
                        placeholder='Например: Рок, Поп'
                    />

                    <div className={styles.audioSection}>
                        <label className={styles.label}>Аудиофайл</label>
                        <label className={styles.audioBtn}>
                            <span>{trackFile ? trackFile.name : 'Заменить MP3'}</span>
                            <input
                                type='file'
                                accept='.mp3,audio/mpeg'
                                onChange={handleTrackChange}
                                className={styles.hiddenInput}
                            />
                        </label>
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
                                <div className={styles.coverPlaceholder}>🎵</div>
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

                    <div className={styles.actions}>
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
                </form>
            </div>
        </div>
    );
};

export default EditTrackModal;


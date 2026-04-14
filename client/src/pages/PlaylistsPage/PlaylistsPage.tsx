import { yupResolver } from '@hookform/resolvers/yup';
import { useCallback,useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { FiImage, FiX } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import * as yup from 'yup';

import { Button, Input } from '../../components/ui';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { createPlaylist,fetchMyPlaylists } from '../../store/slices/playlistsSlice';
import styles from './PlaylistsPage.module.scss';

const schema = yup.object({
    title: yup
        .string()
        .min(1, 'Название плейлиста обязательно')
        .max(100, 'Название не должно превышать 100 символов')
        .required('Название обязательно'),
    isPublic: yup.boolean().defined(),
});

type PlaylistFormData = yup.InferType<typeof schema>;

const PlaylistsPage: React.FC = () => {
    const dispatch = useAppDispatch();
    const { ids, entities, isLoading, error } = useAppSelector(state => state.playlists);
    const [showModal, setShowModal] = useState(false);
    const [coverPreview, setCoverPreview] = useState<string | null>(null);
    const [coverFile, setCoverFile] = useState<File | null>(null);

    useEffect(() => {
        dispatch(fetchMyPlaylists());
    }, [dispatch]);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<PlaylistFormData>({
        resolver: yupResolver(schema),
        mode: 'onBlur',
        defaultValues: {
            title: '',
            isPublic: false,
        },
    });

    const handleCoverChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setCoverFile(file);
            const reader = new FileReader();
            reader.onload = event => {
                setCoverPreview(event.target?.result as string);
            };
            reader.readAsDataURL(file);
        }
    }, []);

    const clearCover = useCallback(() => {
        setCoverFile(null);
        setCoverPreview(null);
    }, []);

    const onSubmit = useCallback(
        async (data: PlaylistFormData) => {
            try {
                const formData = new FormData();
                formData.append('title', data.title);
                if (data.isPublic !== undefined) {
                    formData.append('isPublic', String(data.isPublic));
                }
                if (coverFile) {
                    formData.append('cover', coverFile);
                }

                await dispatch(createPlaylist(formData)).unwrap();
                reset();
                setCoverFile(null);
                setCoverPreview(null);
                setShowModal(false);
            } catch (err) {
                console.error('Ошибка создания плейлиста:', err);
            }
        },
        [dispatch, reset, coverFile]
    );

    const handleCloseModal = useCallback(() => {
        setShowModal(false);
        reset();
        setCoverFile(null);
        setCoverPreview(null);
    }, [reset]);

    if (isLoading && ids.length === 0) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Мои плейлисты</h1>
                <div className={styles.loading}>Загрузка...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={styles.container}>
                <h1 className={styles.title}>Мои плейлисты</h1>
                <div className={styles.error}>
                    <p>Произошла ошибка при загрузке плейлистов</p>
                    <Button
                        variant='secondary'
                        onClick={() => dispatch(fetchMyPlaylists())}
                    >
                        Повторить
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <h1 className={styles.title}>Мои плейлисты</h1>
                <Button
                    variant='primary'
                    onClick={() => setShowModal(true)}
                >
                    Создать плейлист
                </Button>
            </header>

            {ids.length === 0 ? (
                <div className={styles.empty}>
                    <p>У вас пока нет плейлистов</p>
                    <p className={styles.emptyHint}>
                        Создайте первый плейлист, чтобы собирать любимые треки
                    </p>
                </div>
            ) : (
                <div className={styles.grid}>
                    {ids.map(id => {
                        const playlist = entities[id];
                        if (!playlist) return null;
                        return (
                            <Link
                                key={id}
                                to={`/playlists/${id}`}
                                className={styles.card}
                            >
                                <div className={styles.cardCover}>
                                    {playlist.coverPath ? (
                                        <img
                                            src={`/uploads/${playlist.coverPath}`}
                                            alt={playlist.title}
                                        />
                                    ) : (
                                        <span className={styles.cardIcon}>
                                            {playlist.isDefault ? '❤️' : '🎵'}
                                        </span>
                                    )}
                                </div>
                                <div className={styles.cardInfo}>
                                    <h3 className={styles.cardTitle}>{playlist.title}</h3>
                                    <p className={styles.cardMeta}>
                                        {playlist._count?.tracks ?? 0} треков
                                        {playlist.isPublic ? ' • Публичный' : ' • Приватный'}
                                        {playlist.isDefault && ' • По умолчанию'}
                                    </p>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}

            {showModal && (
                <div
                    className={styles.modalOverlay}
                    onClick={handleCloseModal}
                >
                    <div
                        className={styles.modal}
                        onClick={e => e.stopPropagation()}
                    >
                        <div className={styles.modalHeader}>
                            <h2 className={styles.modalTitle}>Создать плейлист</h2>
                            <button
                                type='button'
                                className={styles.closeBtn}
                                onClick={handleCloseModal}
                            >
                                <FiX />
                            </button>
                        </div>
                        <form
                            onSubmit={handleSubmit(onSubmit)}
                            className={styles.form}
                        >
                            {/* Обложка */}
                            <div className={styles.coverUpload}>
                                {coverPreview ? (
                                    <div className={styles.coverPreview}>
                                        <img
                                            src={coverPreview}
                                            alt='Обложка'
                                        />
                                        <button
                                            type='button'
                                            className={styles.removeCover}
                                            onClick={clearCover}
                                        >
                                            <FiX />
                                        </button>
                                    </div>
                                ) : (
                                    <label className={styles.coverPlaceholder}>
                                        <FiImage className={styles.coverIcon} />
                                        <span>Добавить обложку</span>
                                        <input
                                            type='file'
                                            accept='image/*'
                                            onChange={handleCoverChange}
                                            className={styles.hiddenInput}
                                        />
                                    </label>
                                )}
                            </div>

                            <Input
                                label='Название'
                                type='text'
                                placeholder='Введите название плейлиста'
                                error={errors.title?.message}
                                {...register('title')}
                            />

                            <label className={styles.checkboxLabel}>
                                <input
                                    type='checkbox'
                                    {...register('isPublic')}
                                />
                                <span>Публичный плейлист</span>
                            </label>

                            <div className={styles.modalActions}>
                                <Button
                                    type='button'
                                    variant='secondary'
                                    onClick={handleCloseModal}
                                >
                                    Отмена
                                </Button>
                                <Button
                                    type='submit'
                                    variant='primary'
                                    isLoading={isSubmitting}
                                >
                                    Создать
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PlaylistsPage;


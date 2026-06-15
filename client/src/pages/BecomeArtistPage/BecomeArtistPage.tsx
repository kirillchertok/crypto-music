/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useState } from 'react';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';
import { FiCheck, FiUpload, FiX } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import { AVAILABLE_GENRES, usersApi } from '../../api/users';
import { Button, Input } from '../../components/ui';
import { useAppDispatch } from '../../store/hooks';
import { updateUser } from '../../store/slices/authSlice';
import styles from './BecomeArtistPage.module.scss';

const MAX_GENRES = 4;

const BecomeArtistPage: React.FC = () => {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();

    const [artistName, setArtistName] = useState('');
    const [bio, setBio] = useState('');
    const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const toast = useToast();
    const loader = useLoader();

    const toggleGenre = useCallback((genre: string) => {
        setSelectedGenres(prev => {
            if (prev.includes(genre)) {
                return prev.filter(g => g !== genre);
            }
            if (prev.length >= MAX_GENRES) return prev;
            return [...prev, genre];
        });
    }, []);

    const handleAvatarChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setAvatarFile(file);
            const reader = new FileReader();
            reader.onload = event => setAvatarPreview(event.target?.result as string);
            reader.readAsDataURL(file);
        }
    }, []);

    const handleSubmit = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            setError(null);

            if (!artistName.trim()) {
                toast.showToast('error', 'Введите творческий псевдоним');
                return;
            }
            if (!bio.trim()) {
                toast.showToast('error', 'Введите биографию');
                return;
            }
            if (selectedGenres.length === 0) {
                toast.showToast('error', 'Выберите хотя бы один жанр');
                return;
            }
            if (!avatarFile) {
                toast.showToast('error', 'Загрузите аватар');
                return;
            }

            setIsSubmitting(true);
            loader.show();
            try {
                const formData = new FormData();
                formData.append('artistName', artistName);
                formData.append('bio', bio);
                selectedGenres.forEach(g => formData.append('genres', g));
                formData.append('avatar', avatarFile);

                const result = await usersApi.becomeArtist(formData);
                toast.showToast('success', result.message);

                // Обновляем состояние пользователя
                dispatch(updateUser({ isArtist: true, avatarPath: result.artistProfile?.userId }));

                setTimeout(() => navigate('/profile'), 2000);
            } catch (err: any) {
                toast.showToast(
                    'error',
                    err.response?.data?.message || 'Не удалось стать исполнителем'
                );
            } finally {
                setIsSubmitting(false);
                loader.hide();
            }
        },
        [artistName, bio, selectedGenres, avatarFile, dispatch, navigate]
    );

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Стать исполнителем</h1>
            <p className={styles.subtitle}>
                Загрузите свою музыку и начните зарабатывать токены за прослушивания!
            </p>

            {/* Notifications handled by ToastProvider */}

            <form
                onSubmit={handleSubmit}
                className={styles.form}
            >
                {/* Аватар */}
                <div className={styles.avatarUpload}>
                    {avatarPreview ? (
                        <div className={styles.avatarPreview}>
                            <img
                                src={avatarPreview}
                                alt='Аватар'
                            />
                            <button
                                type='button'
                                className={styles.removeAvatar}
                                onClick={() => {
                                    setAvatarFile(null);
                                    setAvatarPreview(null);
                                }}
                            >
                                <FiX />
                            </button>
                        </div>
                    ) : (
                        <label className={styles.avatarPlaceholder}>
                            <FiUpload className={styles.uploadIcon} />
                            <span>Загрузить аватар</span>
                            <input
                                type='file'
                                accept='image/*'
                                onChange={handleAvatarChange}
                                className={styles.hiddenInput}
                            />
                        </label>
                    )}
                </div>

                <Input
                    label='Творческий псевдоним'
                    type='text'
                    value={artistName}
                    onChange={e => setArtistName(e.target.value)}
                    placeholder='Ваш сценический псевдоним'
                />

                <div className={styles.textareaField}>
                    <label className={styles.label}>Биография</label>
                    <textarea
                        className={styles.textarea}
                        value={bio}
                        onChange={e => setBio(e.target.value)}
                        placeholder='Расскажите о себе...'
                    />
                </div>

                {/* Жанры */}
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
                                {selectedGenres.includes(genre) && <FiCheck />}
                            </button>
                        ))}
                    </div>
                </div>

                <Button
                    type='submit'
                    variant='primary'
                    size='lg'
                    fullWidth
                    isLoading={isSubmitting}
                >
                    Стать исполнителем
                </Button>
            </form>
        </div>
    );
};

export default BecomeArtistPage;


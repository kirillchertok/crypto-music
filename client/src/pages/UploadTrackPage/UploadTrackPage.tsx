import { yupResolver } from '@hookform/resolvers/yup';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { FiChevronDown, FiChevronUp, FiMusic, FiImage } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import * as yup from 'yup';

import { artistsApi } from '../../api/artists';
import { AVAILABLE_GENRES } from '../../api/users';
import { Button, Input } from '../../components/ui';
import ArtistSelect from '../../components/ui/ArtistSelect/ArtistSelect';
import { ROUTES } from '../../constants/routes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { createTrack } from '../../store/slices/tracksSlice';
import styles from './UploadTrackPage.module.scss';

const schema = yup.object({
    title: yup
        .string()
        .min(1, 'Название трека обязательно')
        .max(100, 'Название не должно превышать 100 символов')
        .required('Название трека обязательно'),
});

type UploadTrackFormData = yup.InferType<typeof schema>;

const ACCEPTED_AUDIO_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg'];
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const MAX_GENRES = 4;

const UploadTrackPage: React.FC = () => {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const user = useAppSelector(state => state.auth.user);
    const [trackFile, setTrackFile] = useState<File | null>(null);
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [coverPreview, setCoverPreview] = useState<string | null>(null);
    const [isDraggingTrack, setIsDraggingTrack] = useState(false);
    const [isDraggingCover, setIsDraggingCover] = useState(false);
    const [coArtistIds, setCoArtistIds] = useState<string[]>([]);
    const [myArtistId, setMyArtistId] = useState<string | null>(null);
    const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
    const [showCoArtists, setShowCoArtists] = useState(false);

    // Получаем artistId текущего пользователя
    useEffect(() => {
        if (!user?.isArtist) return;
        artistsApi.getMyProfile().then(profile => {
            if (profile) setMyArtistId(profile.id);
        });
    }, [user]);

    const trackInputRef = useRef<HTMLInputElement>(null);
    const coverInputRef = useRef<HTMLInputElement>(null);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<UploadTrackFormData>({
        resolver: yupResolver(schema),
        mode: 'onBlur',
    });

    const toggleGenre = useCallback((genre: string) => {
        setSelectedGenres(prev => {
            if (prev.includes(genre)) {
                return prev.filter(g => g !== genre);
            }
            if (prev.length >= MAX_GENRES) return prev;
            return [...prev, genre];
        });
    }, []);

    const handleTrackDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDraggingTrack(false);

        const file = e.dataTransfer.files[0];
        if (file && (ACCEPTED_AUDIO_TYPES.includes(file.type) || file.name.endsWith('.mp3'))) {
            setTrackFile(file);
        }
    }, []);

    const handleCoverDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDraggingCover(false);

        const file = e.dataTransfer.files[0];
        if (file && ACCEPTED_IMAGE_TYPES.includes(file.type)) {
            setCoverFile(file);
            const reader = new FileReader();
            reader.onload = event => {
                setCoverPreview(event.target?.result as string);
            };
            reader.readAsDataURL(file);
        }
    }, []);

    const handleTrackSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setTrackFile(file);
        }
    }, []);

    const handleCoverSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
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

    const onSubmit = async (data: UploadTrackFormData) => {
        console.log('onSubmit вызван', data);
        console.log('trackFile:', trackFile);
        console.log('coverFile:', coverFile);
        console.log('selectedGenres:', selectedGenres);

        if (!trackFile || !coverFile) {
            console.log('Нет файлов, отмена');
            return;
        }

        if (selectedGenres.length === 0) {
            console.log('Нет жанров, отмена');
            return;
        }

        const formData = new FormData();
        formData.append('title', data.title);
        selectedGenres.forEach(genre => formData.append('genres', genre));
        formData.append('track', trackFile);
        formData.append('cover', coverFile);
        coArtistIds.forEach(id => formData.append('coArtistIds', id));

        console.log('Отправка FormData:', Object.fromEntries(formData.entries()));

        try {
            await dispatch(createTrack(formData)).unwrap();
            navigate(ROUTES.HOME);
        } catch (error) {
            console.error('Ошибка загрузки трека:', error);
        }
    };

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Загрузить трек</h1>

            <form
                onSubmit={handleSubmit(onSubmit)}
                className={styles.form}
                noValidate
            >
                <Input
                    label='Название трека'
                    type='text'
                    placeholder='Введите название трека'
                    error={errors.title?.message}
                    {...register('title')}
                />

                {/* Жанры */}
                <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>Жанры (до {MAX_GENRES})</label>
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
                    {selectedGenres.length === 0 && (
                        <p className={styles.errorText}>Выберите хотя бы один жанр</p>
                    )}
                </div>

                {/* Соавторы (сворачиваемая секция) */}
                <div className={styles.fieldGroup}>
                    <button
                        type='button'
                        className={styles.collapsibleHeader}
                        onClick={() => setShowCoArtists(!showCoArtists)}
                    >
                        <span>Соавторы (артисты)</span>
                        {showCoArtists ? <FiChevronUp /> : <FiChevronDown />}
                    </button>
                    {showCoArtists && (
                        <>
                            <p className={styles.fieldHint}>Найдите артиста по псевдониму</p>
                            <ArtistSelect
                                selectedIds={coArtistIds}
                                onChange={setCoArtistIds}
                                placeholder='Введите псевдоним артиста'
                                excludeId={myArtistId ?? undefined}
                            />
                        </>
                    )}
                </div>

                {/* Аудиофайл */}
                <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>Аудиофайл (MP3)</label>
                    <div
                        className={`${styles.dropzone} ${isDraggingTrack ? styles.dropzoneDrag : ''}`}
                        onDragOver={e => {
                            e.preventDefault();
                            setIsDraggingTrack(true);
                        }}
                        onDragLeave={() => setIsDraggingTrack(false)}
                        onDrop={handleTrackDrop}
                        onClick={() => trackInputRef.current?.click()}
                        role='button'
                        tabIndex={0}
                        onKeyDown={e => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                trackInputRef.current?.click();
                            }
                        }}
                    >
                        {trackFile ? (
                            <div className={styles.fileInfo}>
                                <FiMusic className={styles.fileIcon} />
                                <span className={styles.fileName}>{trackFile.name}</span>
                                <span className={styles.fileSize}>
                                    {(trackFile.size / (1024 * 1024)).toFixed(2)} MB
                                </span>
                            </div>
                        ) : (
                            <div className={styles.dropzonePlaceholder}>
                                <FiMusic className={styles.dropzoneIcon} />
                                <p>Перетащите MP3 файл сюда</p>
                                <p className={styles.dropzoneHint}>или нажмите для выбора файла</p>
                            </div>
                        )}
                        <input
                            ref={trackInputRef}
                            type='file'
                            accept='.mp3,audio/mpeg'
                            onChange={handleTrackSelect}
                            className={styles.hiddenInput}
                        />
                    </div>
                </div>

                {/* Обложка */}
                <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>Обложка (обязательно)</label>
                    <div
                        className={`${styles.dropzone} ${isDraggingCover ? styles.dropzoneDrag : ''}`}
                        onDragOver={e => {
                            e.preventDefault();
                            setIsDraggingCover(true);
                        }}
                        onDragLeave={() => setIsDraggingCover(false)}
                        onDrop={handleCoverDrop}
                        onClick={() => coverInputRef.current?.click()}
                        role='button'
                        tabIndex={0}
                        onKeyDown={e => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                coverInputRef.current?.click();
                            }
                        }}
                    >
                        {coverPreview ? (
                            <div className={styles.coverPreview}>
                                <img
                                    src={coverPreview}
                                    alt='Обложка трека'
                                />
                            </div>
                        ) : (
                            <div className={styles.dropzonePlaceholder}>
                                <FiImage className={styles.dropzoneIcon} />
                                <p>Перетащите изображение сюда</p>
                                <p className={styles.dropzoneHint}>JPG, PNG, WebP (макс. 5 MB)</p>
                            </div>
                        )}
                        <input
                            ref={coverInputRef}
                            type='file'
                            accept='image/jpeg,image/png,image/webp'
                            onChange={handleCoverSelect}
                            className={styles.hiddenInput}
                        />
                    </div>
                </div>

                <div className={styles.actions}>
                    <Button
                        type='button'
                        variant='secondary'
                        onClick={() => navigate(-1)}
                    >
                        Отмена
                    </Button>
                    <Button
                        type='submit'
                        variant='primary'
                        size='lg'
                        isLoading={isSubmitting}
                        disabled={!trackFile || !coverFile}
                    >
                        Загрузить трек
                    </Button>
                </div>
            </form>
        </div>
    );
};

export default UploadTrackPage;


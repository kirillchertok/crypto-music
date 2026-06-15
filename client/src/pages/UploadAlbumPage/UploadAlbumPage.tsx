/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../components/ui/Toast/ToastContext';
import { useLoader } from '../../components/ui/Loader/GlobalLoader';
import { FiCheck, FiChevronDown, FiChevronUp, FiPlus, FiUpload, FiX } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import { albumsApi, AVAILABLE_GENRES } from '../../api/albums';
import { artistsApi } from '../../api/artists';
import { Button, Input } from '../../components/ui';
import ArtistSelect from '../../components/ui/ArtistSelect/ArtistSelect';
import { ROUTES } from '../../constants/routes';
import { useAppSelector } from '../../store/hooks';
import styles from './UploadAlbumPage.module.scss';

const MAX_GENRES = 4;

interface TrackInput {
    title: string;
    file: File | null;
    coArtistIds: string[];
    showCoArtists: boolean;
}

const UploadAlbumPage: React.FC = () => {
    const navigate = useNavigate();
    const user = useAppSelector(state => state.auth.user);

    const [title, setTitle] = useState('');
    const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [coverPreview, setCoverPreview] = useState<string | null>(null);
    const [tracks, setTracks] = useState<TrackInput[]>([
        { title: '', file: null, coArtistIds: [], showCoArtists: false },
    ]);
    const [albumCoArtistIds, setAlbumCoArtistIds] = useState<string[]>([]);
    const [showAlbumCoArtists, setShowAlbumCoArtists] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const toast = useToast();
    const loader = useLoader();
    const [myArtistId, setMyArtistId] = useState<string | null>(null);

    // Получаем artistId текущего пользователя
    useEffect(() => {
        if (!user?.isArtist) return;
        artistsApi.getMyProfile().then(profile => {
            if (profile) setMyArtistId(profile.id);
        });
    }, [user]);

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

    const addTrack = useCallback(() => {
        setTracks(prev => [
            ...prev,
            { title: '', file: null, coArtistIds: [], showCoArtists: false },
        ]);
    }, []);

    const removeTrack = useCallback((index: number) => {
        setTracks(prev => prev.filter((_, i) => i !== index));
    }, []);

    const updateTrack = useCallback(
        (
            index: number,
            field: keyof TrackInput,
            value: string | File | null | string[] | boolean
        ) => {
            setTracks(prev => {
                const updated = [...prev];
                updated[index] = { ...updated[index], [field]: value };
                return updated;
            });
        },
        []
    );

    const handleTrackFileChange = useCallback(
        (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (file) {
                updateTrack(index, 'file', file);
                if (!tracks[index].title) {
                    updateTrack(index, 'title', file.name.replace(/\.[^/.]+$/, ''));
                }
            }
        },
        [tracks, updateTrack]
    );

    const toggleTrackCoArtists = useCallback((index: number) => {
        setTracks(prev => {
            const updated = [...prev];
            updated[index] = { ...updated[index], showCoArtists: !updated[index].showCoArtists };
            return updated;
        });
    }, []);

    const handleSubmit = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            // clear previous errors
            // setError(null);

            if (!title.trim()) {
                toast.showToast('error', 'Введите название альбома');
                return;
            }
            if (selectedGenres.length === 0) {
                toast.showToast('error', 'Выберите хотя бы один жанр');
                return;
            }
            const validTracks = tracks.filter(t => t.file && t.title.trim());
            if (validTracks.length === 0) {
                toast.showToast('error', 'Добавьте хотя бы один трек с файлом');
                return;
            }

            setIsSubmitting(true);
            loader.show();
            try {
                const formData = new FormData();
                formData.append('title', title);
                selectedGenres.forEach(g => formData.append('genres', g));
                if (coverFile) formData.append('cover', coverFile);
                albumCoArtistIds.forEach(id => formData.append('coArtistIds', id));
                validTracks.forEach(t => {
                    formData.append('trackTitles', t.title);
                    if (t.file) formData.append('tracks', t.file);
                });

                await albumsApi.createAlbum(formData);
                toast.showToast('success', 'Альбом успешно создан!');
                setTimeout(() => navigate(ROUTES.HOME), 2000);
            } catch (err: any) {
                toast.showToast(
                    'error',
                    err.response?.data?.message || 'Не удалось создать альбом'
                );
            } finally {
                setIsSubmitting(false);
                loader.hide();
            }
        },
        [title, selectedGenres, coverFile, tracks, albumCoArtistIds, navigate]
    );

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Загрузить альбом</h1>

            {/* Notifications handled by ToastProvider */}

            <form
                onSubmit={handleSubmit}
                className={styles.form}
            >
                <Input
                    label='Название альбома'
                    type='text'
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder='Введите название'
                />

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
                                onClick={() => {
                                    setCoverFile(null);
                                    setCoverPreview(null);
                                }}
                            >
                                <FiX />
                            </button>
                        </div>
                    ) : (
                        <label className={styles.coverPlaceholder}>
                            <FiUpload className={styles.uploadIcon} />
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

                {/* Соавторы альбома (сворачиваемая секция) */}
                <div className={styles.coArtistsSection}>
                    <button
                        type='button'
                        className={styles.collapsibleHeader}
                        onClick={() => setShowAlbumCoArtists(!showAlbumCoArtists)}
                    >
                        <span>Соавторы альбома</span>
                        {showAlbumCoArtists ? <FiChevronUp /> : <FiChevronDown />}
                    </button>
                    {showAlbumCoArtists && (
                        <ArtistSelect
                            selectedIds={albumCoArtistIds}
                            onChange={setAlbumCoArtistIds}
                            placeholder='Введите псевдоним артиста'
                            excludeId={myArtistId ?? undefined}
                        />
                    )}
                </div>

                {/* Треки */}
                <div className={styles.tracksSection}>
                    <div className={styles.tracksHeader}>
                        <h3 className={styles.tracksTitle}>Треки ({tracks.length})</h3>
                        <button
                            type='button'
                            className={styles.addTrackBtn}
                            onClick={addTrack}
                        >
                            <FiPlus /> Добавить трек
                        </button>
                    </div>

                    {tracks.map((track, index) => (
                        <div
                            key={index}
                            className={styles.trackRow}
                        >
                            <span className={styles.trackNumber}>{index + 1}</span>
                            <div className={styles.trackFields}>
                                <input
                                    type='text'
                                    className={styles.trackTitleInput}
                                    placeholder='Название трека'
                                    value={track.title}
                                    onChange={e => updateTrack(index, 'title', e.target.value)}
                                />
                                <label className={styles.trackFileBtn}>
                                    {track.file ? (
                                        <span className={styles.fileSelected}>
                                            {track.file.name}
                                        </span>
                                    ) : (
                                        <span>Выбрать MP3</span>
                                    )}
                                    <input
                                        type='file'
                                        accept='.mp3,audio/mpeg'
                                        onChange={e => handleTrackFileChange(index, e)}
                                        className={styles.hiddenInput}
                                    />
                                </label>
                                {/* Соавторы трека (сворачиваемая секция) */}
                                <div className={styles.trackCoArtists}>
                                    <button
                                        type='button'
                                        className={styles.trackCoArtistsToggle}
                                        onClick={() => toggleTrackCoArtists(index)}
                                    >
                                        <span>Соавторы трека</span>
                                        {track.showCoArtists ? <FiChevronUp /> : <FiChevronDown />}
                                    </button>
                                    {track.showCoArtists && (
                                        <ArtistSelect
                                            selectedIds={track.coArtistIds}
                                            onChange={ids => updateTrack(index, 'coArtistIds', ids)}
                                            placeholder='Соавторы трека'
                                            excludeId={myArtistId ?? undefined}
                                        />
                                    )}
                                </div>
                            </div>
                            {tracks.length > 1 && (
                                <button
                                    type='button'
                                    className={styles.removeTrackBtn}
                                    onClick={() => removeTrack(index)}
                                >
                                    <FiX />
                                </button>
                            )}
                        </div>
                    ))}
                </div>

                <Button
                    type='submit'
                    variant='primary'
                    size='lg'
                    fullWidth
                    isLoading={isSubmitting}
                >
                    Создать альбом
                </Button>
            </form>
        </div>
    );
};

export default UploadAlbumPage;


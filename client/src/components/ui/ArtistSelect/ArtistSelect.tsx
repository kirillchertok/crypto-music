import { useCallback, useEffect, useRef, useState } from 'react';
import { FiCheck, FiSearch, FiX } from 'react-icons/fi';

import { artistsApi, type ArtistSearchResult } from '@/api/artists';

import styles from './ArtistSelect.module.scss';

interface ArtistSelectProps {
    selectedIds: string[];
    onChange: (ids: string[]) => void;
    placeholder?: string;
    /** ID текущего артиста — чтобы исключить себя из списка */
    excludeId?: string;
}

const ArtistSelect: React.FC<ArtistSelectProps> = ({
    selectedIds,
    onChange,
    placeholder = 'Поиск артиста...',
    excludeId,
}) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<ArtistSearchResult[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const fetchArtists = useCallback(
        async (searchQuery: string) => {
            if (searchQuery.length < 2) {
                setResults([]);
                setIsOpen(false);
                return;
            }
            setIsSearching(true);
            try {
                const data = await artistsApi.searchByName(searchQuery);
                const filtered = data.filter(
                    a => !selectedIds.includes(a.id) && (!excludeId || a.id !== excludeId)
                );
                setResults(filtered);
                // Открываем dropdown когда есть результаты
                if (filtered.length > 0) {
                    setIsOpen(true);
                } else {
                    setIsOpen(false);
                }
            } catch {
                setResults([]);
                setIsOpen(false);
            } finally {
                setIsSearching(false);
            }
        },
        [selectedIds, excludeId]
    );

    const handleChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const value = e.target.value;
            setQuery(value);

            if (debounceRef.current) clearTimeout(debounceRef.current);
            debounceRef.current = setTimeout(() => fetchArtists(value), 300);
        },
        [fetchArtists]
    );

    const selectArtist = useCallback(
        (artist: ArtistSearchResult) => {
            if (!selectedIds.includes(artist.id)) {
                onChange([...selectedIds, artist.id]);
            }
            setQuery('');
            setResults([]);
            setIsOpen(false);
        },
        [onChange, selectedIds]
    );

    const removeArtist = useCallback(
        (id: string) => {
            onChange(selectedIds.filter(sid => sid !== id));
        },
        [onChange, selectedIds]
    );

    // Close on click outside
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // Resolve selected IDs to names for display
    const [resolvedNames, setResolvedNames] = useState<Record<string, string>>({});

    useEffect(() => {
        selectedIds.forEach(async id => {
            if (!resolvedNames[id]) {
                try {
                    const detail = await artistsApi.getDetail(id);
                    setResolvedNames(prev => ({ ...prev, [id]: detail.artistName }));
                } catch {
                    setResolvedNames(prev => ({ ...prev, [id]: id.slice(0, 8) }));
                }
            }
        });
    }, [selectedIds, resolvedNames]);

    return (
        <div
            className={styles.container}
            ref={containerRef}
        >
            {/* Выбранные артисты */}
            {selectedIds.length > 0 && (
                <div className={styles.selectedList}>
                    {selectedIds.map(id => (
                        <span
                            key={id}
                            className={styles.selectedChip}
                        >
                            {resolvedNames[id] || id.slice(0, 8)}
                            <button
                                type='button'
                                className={styles.removeChip}
                                onClick={() => removeArtist(id)}
                            >
                                <FiX />
                            </button>
                        </span>
                    ))}
                </div>
            )}

            {/* Поле ввода */}
            <div className={styles.inputWrapper}>
                <FiSearch className={styles.searchIcon} />
                <input
                    type='text'
                    className={styles.input}
                    placeholder={placeholder}
                    value={query}
                    onChange={handleChange}
                    onFocus={() => {
                        if (query.length >= 2 && results.length > 0) {
                            setIsOpen(true);
                        }
                    }}
                />
                {isSearching && <span className={styles.spinner} />}
            </div>

            {/* Выпадающий список */}
            {isOpen && results.length > 0 && (
                <div className={styles.dropdown}>
                    {results.map(artist => (
                        <button
                            key={artist.id}
                            type='button'
                            className={styles.dropdownItem}
                            onMouseDown={() => selectArtist(artist)}
                        >
                            <span className={styles.artistName}>
                                {artist.artistName}
                                {artist.isVerified && <FiCheck className={styles.verifiedIcon} />}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            {!isSearching && query.length >= 2 && results.length === 0 && (
                <div className={styles.dropdown}>
                    <div className={styles.dropdownEmpty}>Артисты не найдены</div>
                </div>
            )}
        </div>
    );
};

export default ArtistSelect;


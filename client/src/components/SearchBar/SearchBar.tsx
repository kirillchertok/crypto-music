import { useCallback, useRef, useState } from 'react';
import { FiSearch } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';

import { searchApi, type SearchType } from '../../api/search';
import styles from './SearchBar.module.scss';

interface SearchBarProps {
    onSearch?: (results: Awaited<ReturnType<typeof searchApi.search>>) => void;
    type?: SearchType;
}

const SearchBar: React.FC<SearchBarProps> = ({ onSearch, type = 'all' }) => {
    const navigate = useNavigate();
    const [query, setQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const handleSearch = useCallback(
        async (searchQuery: string) => {
            if (!searchQuery.trim()) {
                onSearch?.({});
                return;
            }

            setIsSearching(true);
            try {
                const results = await searchApi.search(searchQuery, type, 5);
                onSearch?.(results);
            } catch (error) {
                console.error('Ошибка поиска:', error);
            } finally {
                setIsSearching(false);
            }
        },
        [onSearch, type]
    );

    const handleChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const value = e.target.value;
            setQuery(value);

            if (debounceRef.current) {
                clearTimeout(debounceRef.current);
            }

            debounceRef.current = setTimeout(() => {
                handleSearch(value);
            }, 300);
        },
        [handleSearch]
    );

    const handleSubmit = useCallback(
        (e: React.FormEvent) => {
            e.preventDefault();
            if (query.trim()) {
                navigate(`/search?q=${encodeURIComponent(query)}`);
            }
        },
        [query, navigate]
    );

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === 'Enter') {
                handleSubmit(e as unknown as React.FormEvent);
            }
        },
        [handleSubmit]
    );
    return (
        <div
            ref={containerRef}
            className={styles.container}
        >
            <form
                onSubmit={handleSubmit}
                className={styles.form}
            >
                <input
                    type='text'
                    className={styles.input}
                    placeholder='Поиск треков, артистов, плейлистов'
                    value={query}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                />
                {isSearching && <span className={styles.spinner} />}
                <button
                    type='submit'
                    className={styles.submitBtn}
                    aria-label='Найти'
                >
                    <FiSearch />
                </button>
            </form>
        </div>
    );
};

export default SearchBar;


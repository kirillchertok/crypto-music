import { act, render, screen, waitFor } from '@testing-library/react';
import { fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { searchApi, type SearchResult } from '../../api/search';
import SearchBar from './SearchBar';

jest.mock('../../api/search', () => ({
    searchApi: {
        search: jest.fn(),
    },
}));

const mockSearchApi = searchApi as jest.Mocked<typeof searchApi>;

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => {
    const actual = jest.requireActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

const renderWithRouter = (ui: React.ReactElement) => {
    return render(<MemoryRouter>{ui}</MemoryRouter>);
};

describe('SearchBar', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.clearAllMocks();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('должен рендерить поле поиска с правильным placeholder', () => {
        renderWithRouter(<SearchBar />);
        expect(
            screen.getByPlaceholderText('Поиск треков, артистов, плейлистов')
        ).toBeInTheDocument();
    });

    it('должен обновлять значение input при вводе', () => {
        renderWithRouter(<SearchBar />);
        const input = screen.getByRole('textbox');

        fireEvent.change(input, { target: { value: 'test' } });

        expect(input).toHaveValue('test');
    });

    it('должен вызывать searchApi с debounce при вводе', async () => {
        mockSearchApi.search.mockResolvedValue({});
        renderWithRouter(<SearchBar />);
        const input = screen.getByRole('textbox');

        fireEvent.change(input, { target: { value: 'test' } });

        await act(async () => {
            jest.advanceTimersByTime(300);
            await Promise.resolve();
        });

        expect(mockSearchApi.search).toHaveBeenCalledWith('test', 'all', 5);
    });

    it('не должен вызывать searchApi когда запрос пустой', async () => {
        mockSearchApi.search.mockResolvedValue({});
        renderWithRouter(<SearchBar />);
        const input = screen.getByRole('textbox');

        fireEvent.change(input, { target: { value: '   ' } });

        await act(async () => {
            jest.advanceTimersByTime(300);
            await Promise.resolve();
        });

        expect(mockSearchApi.search).not.toHaveBeenCalled();
    });

    it('должен вызывать onSearch с пустым объектом при очистке запроса', async () => {
        mockSearchApi.search.mockResolvedValue({});
        const handleSearch = jest.fn();
        renderWithRouter(<SearchBar onSearch={handleSearch} />);
        const input = screen.getByRole('textbox');

        // Сначала вводим текст
        fireEvent.change(input, { target: { value: 'test' } });

        // Затем очищаем
        fireEvent.change(input, { target: { value: '' } });

        await act(async () => {
            jest.advanceTimersByTime(300);
            await Promise.resolve();
        });

        // onSearch должен быть вызван с пустым объектом при очистке
        expect(handleSearch).toHaveBeenCalledWith({});
        expect(mockSearchApi.search).not.toHaveBeenCalled();
    });

    it('должен вызывать onSearch с результатами', async () => {
        const mockResults: SearchResult = {
            tracks: [],
            artists: [],
            playlists: [],
        };
        mockSearchApi.search.mockResolvedValue(mockResults);
        const handleSearch = jest.fn();

        renderWithRouter(<SearchBar onSearch={handleSearch} />);
        const input = screen.getByRole('textbox');

        fireEvent.change(input, { target: { value: 'track' } });

        await act(async () => {
            jest.advanceTimersByTime(300);
            await Promise.resolve();
        });

        expect(mockSearchApi.search).toHaveBeenCalled();

        await waitFor(() => {
            expect(handleSearch).toHaveBeenCalledWith(mockResults);
        });
    });

    it('должен использовать переданный type для поиска', async () => {
        mockSearchApi.search.mockResolvedValue({});
        renderWithRouter(<SearchBar type='tracks' />);
        const input = screen.getByRole('textbox');

        fireEvent.change(input, { target: { value: 'query' } });

        await act(async () => {
            jest.advanceTimersByTime(300);
            await Promise.resolve();
        });

        expect(mockSearchApi.search).toHaveBeenCalledWith('query', 'tracks', 5);
    });

    it('должен навигировать на страницу поиска при отправке формы', () => {
        renderWithRouter(<SearchBar />);
        const input = screen.getByRole('textbox');

        fireEvent.change(input, { target: { value: 'my search query' } });
        fireEvent.submit(input.closest('form')!);

        expect(mockNavigate).toHaveBeenCalledWith('/search?q=my%20search%20query');
    });
});


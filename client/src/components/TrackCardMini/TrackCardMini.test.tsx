import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import TrackCardMini from './TrackCardMini';

const mockTrack = {
  id: 'track-1',
  title: 'Test Track',
  coverPath: 'covers/track-1.jpg',
  duration: 180,
  playsCount: 1000,
  artist: {
    id: 'artist-1',
    artistName: 'Test Artist',
  },
};

const renderWithRouter = (ui: React.ReactElement) => {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
};

describe('TrackCardMini', () => {
  it('должен рендерить название трека', () => {
    renderWithRouter(<TrackCardMini track={mockTrack} />);
    expect(screen.getByText('Test Track')).toBeInTheDocument();
  });

  it('должен рендерить имя артиста', () => {
    renderWithRouter(<TrackCardMini track={mockTrack} />);
    expect(screen.getByText('Test Artist')).toBeInTheDocument();
  });

  it('должен рендерить обложку', () => {
    renderWithRouter(<TrackCardMini track={mockTrack} />);
    const img = screen.getByAltText('Test Track');
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', '/uploads/covers/track-1.jpg');
  });

  it('должен иметь role="button"', () => {
    renderWithRouter(<TrackCardMini track={mockTrack} />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('должен вызывать onPlay при клике', async () => {
    const handlePlay = jest.fn();
    renderWithRouter(<TrackCardMini track={mockTrack} onPlay={handlePlay} />);

    await userEvent.click(screen.getByRole('button'));

    expect(handlePlay).toHaveBeenCalledWith('track-1');
  });

  it('должен вызывать onPlay при нажатии Enter', async () => {
    const handlePlay = jest.fn();
    renderWithRouter(<TrackCardMini track={mockTrack} onPlay={handlePlay} />);

    const card = screen.getByRole('button');
    card.focus();
    await userEvent.keyboard('{Enter}');

    expect(handlePlay).toHaveBeenCalledWith('track-1');
  });

  it('должен вызывать onPlay при нажатии Space', async () => {
    const handlePlay = jest.fn();
    renderWithRouter(<TrackCardMini track={mockTrack} onPlay={handlePlay} />);

    const card = screen.getByRole('button');
    card.focus();
    await userEvent.keyboard(' ');

    expect(handlePlay).toHaveBeenCalledWith('track-1');
  });

  it('не должен вызывать onPlay если он не передан', async () => {
    renderWithRouter(<TrackCardMini track={mockTrack} />);

    const card = screen.getByRole('button');
    card.focus();
    await userEvent.keyboard('{Enter}');

    // No error should be thrown
  });

  it('ссылка на артиста должна иметь правильный путь', () => {
    renderWithRouter(<TrackCardMini track={mockTrack} />);
    const link = screen.getByRole('link', { name: 'Test Artist' });
    expect(link).toHaveAttribute('href', '/artist/artist-1');
  });
});

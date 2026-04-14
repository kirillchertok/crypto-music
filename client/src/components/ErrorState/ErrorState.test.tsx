import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import ErrorState from './ErrorState';

describe('ErrorState', () => {
  it('должен рендерить заголовок по умолчанию', () => {
    render(<ErrorState />);
    expect(screen.getByText('Произошла ошибка')).toBeInTheDocument();
  });

  it('должен рендерить кастомный заголовок', () => {
    render(<ErrorState title="Не удалось загрузить каталог" />);
    expect(screen.getByText('Не удалось загрузить каталог')).toBeInTheDocument();
  });

  it('должен рендерить сообщение по умолчанию', () => {
    render(<ErrorState />);
    expect(
      screen.getByText('Не удалось загрузить данные. Попробуйте ещё раз.')
    ).toBeInTheDocument();
  });

  it('должен рендерить кастомное сообщение', () => {
    render(<ErrorState message="Произошла ошибка при загрузке треков" />);
    expect(screen.getByText('Произошла ошибка при загрузке треков')).toBeInTheDocument();
  });

  it('не должен рендерить кнопку повтора когда onRetry не передан', () => {
    render(<ErrorState />);
    expect(screen.queryByRole('button', { name: /повторить/i })).not.toBeInTheDocument();
  });

  it('должен рендерить кнопку повтора когда onRetry передан', () => {
    render(<ErrorState onRetry={jest.fn()} />);
    expect(screen.getByRole('button', { name: /повторить/i })).toBeInTheDocument();
  });

  it('должен вызывать onRetry при клике на кнопку повтора', async () => {
    const handleRetry = jest.fn();
    render(<ErrorState onRetry={handleRetry} />);

    await userEvent.click(screen.getByRole('button', { name: /повторить/i }));

    expect(handleRetry).toHaveBeenCalledTimes(1);
  });

  it('должен рендерить иконку ошибки', () => {
    const { container } = render(<ErrorState />);
    // FiAlertCircle renders as an SVG
    const svgIcons = container.querySelectorAll('svg');
    expect(svgIcons.length).toBeGreaterThan(0);
  });
});

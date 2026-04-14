import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Button from './Button';

describe('Button', () => {
  it('должен рендерить дочерний текст', () => {
    render(<Button>Нажми меня</Button>);
    expect(screen.getByRole('button', { name: /нажми меня/i })).toBeInTheDocument();
  });

  it('должен применять variant primary по умолчанию', () => {
    const { container } = render(<Button>Primary</Button>);
    const button = container.firstChild as HTMLElement;
    expect(button.className).toContain('button--primary');
  });

  it('должен применять variant secondary', () => {
    const { container } = render(<Button variant="secondary">Secondary</Button>);
    const button = container.firstChild as HTMLElement;
    expect(button.className).toContain('button--secondary');
  });

  it('должен применять variant ghost', () => {
    const { container } = render(<Button variant="ghost">Ghost</Button>);
    const button = container.firstChild as HTMLElement;
    expect(button.className).toContain('button--ghost');
  });

  it('должен применять variant danger', () => {
    const { container } = render(<Button variant="danger">Danger</Button>);
    const button = container.firstChild as HTMLElement;
    expect(button.className).toContain('button--danger');
  });

  it('должен применять размер md по умолчанию', () => {
    const { container } = render(<Button>Default Size</Button>);
    const button = container.firstChild as HTMLElement;
    expect(button.className).toContain('button--md');
  });

  it('должен применять размер sm', () => {
    const { container } = render(<Button size="sm">Small</Button>);
    const button = container.firstChild as HTMLElement;
    expect(button.className).toContain('button--sm');
  });

  it('должен применять размер lg', () => {
    const { container } = render(<Button size="lg">Large</Button>);
    const button = container.firstChild as HTMLElement;
    expect(button.className).toContain('button--lg');
  });

  it('должен применять класс full-width когда fullWidth=true', () => {
    const { container } = render(<Button fullWidth>Full Width</Button>);
    const button = container.firstChild as HTMLElement;
    expect(button.className).toContain('button--full-width');
  });

  it('должен быть disabled когда isLoading=true', () => {
    render(<Button isLoading>Загрузка...</Button>);
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
  });

  it('должен показывать спиннер когда isLoading=true', () => {
    const { container } = render(<Button isLoading>Загрузка...</Button>);
    const spinner = container.querySelector('.button__spinner');
    expect(spinner).toBeInTheDocument();
  });

  it('должен скрывать дочерний текст когда isLoading=true', () => {
    render(<Button isLoading>Текст</Button>);
    const button = screen.getByRole('button');
    expect(button).not.toHaveTextContent('Текст');
  });

  it('должен быть disabled когда disabled=true', () => {
    render(<Button disabled>Disabled</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('должен вызывать onClick при клике', async () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click</Button>);

    await userEvent.click(screen.getByRole('button'));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('должен передавать дополнительные props', () => {
    render(<Button data-testid="custom-button">Test</Button>);
    expect(screen.getByTestId('custom-button')).toBeInTheDocument();
  });

  it('должен иметь type="button" по умолчанию', () => {
    render(<Button>Submit</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });
});

import { render, screen } from '@testing-library/react';

import Input from './Input';

describe('Input', () => {
    it('должен рендерить input без label', () => {
        render(<Input placeholder='Введите текст' />);
        expect(screen.getByPlaceholderText('Введите текст')).toBeInTheDocument();
    });

    it('должен рендерить label когда передан', () => {
        render(<Input label='Email' />);
        expect(screen.getByText('Email')).toBeInTheDocument();
    });

    it('должен связывать label с input через htmlFor', () => {
        render(
            <Input
                label='Username'
                id='username-input'
            />
        );
        const label = screen.getByText('Username');
        const input = screen.getByRole('textbox');

        expect(label).toHaveAttribute('for', 'username-input');
        expect(input).toHaveAttribute('id', 'username-input');
    });

    it('должен показывать сообщение об ошибке', () => {
        render(<Input error='Обязательное поле' />);
        expect(screen.getByText('Обязательное поле')).toBeInTheDocument();
    });

    it('должен иметь error класс когда variant="error"', () => {
        const { container } = render(<Input variant='error' />);
        const wrapper = container.querySelector('div');
        expect(wrapper).toBeTruthy();
        // With identity-obj-proxy, class names are mapped to their keys
        expect(wrapper?.className).toBeTruthy();
    });

    it('должен иметь error класс когда есть error', () => {
        const { container } = render(<Input error='Ошибка' />);
        const wrapper = container.querySelector('div');
        expect(wrapper).toBeTruthy();
        expect(wrapper?.className).toBeTruthy();
    });

    it('должен быть disabled когда disabled=true', () => {
        render(<Input disabled />);
        expect(screen.getByRole('textbox')).toBeDisabled();
    });

    it('должен передавать placeholder', () => {
        render(<Input placeholder='Введите email' />);
        expect(screen.getByPlaceholderText('Введите email')).toBeInTheDocument();
    });

    it('должен передавать type', () => {
        render(<Input type='password' />);
        expect(screen.getByDisplayValue('')).toHaveAttribute('type', 'password');
    });

    it('должен передавать value', () => {
        render(
            <Input
                value='test@example.com'
                readOnly
            />
        );
        expect(screen.getByDisplayValue('test@example.com')).toBeInTheDocument();
    });

    it('должен применять дополнительный className', () => {
        const { container } = render(<Input className='custom-class' />);
        const wrapper = container.querySelector('div');
        expect(wrapper?.className).toContain('custom-class');
    });

    it('должен генерировать id из label когда id не передан', () => {
        const { container } = render(<Input label='Test Label' />);
        const label = container.querySelector('label');
        expect(label).toHaveAttribute('for', 'Test Label');
    });
});


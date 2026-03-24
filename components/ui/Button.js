import { forwardRef } from 'react';

const Button = forwardRef(({ className, variant = 'primary', size = 'default', ...props }, ref) => {
    const variants = {
        primary: 'btn-primary',
        default: 'btn-primary',
        secondary: 'btn-secondary',
        destructive: 'btn-destructive',
        ghost: 'btn-ghost',
        outline: 'btn-secondary',
        link: 'btn-link'
    };

    const sizes = {
        default: 'h-11 px-5 py-2.5',
        sm: 'h-9 px-3.5 text-xs',
        lg: 'h-12 px-7 text-sm',
        icon: 'h-11 w-11 px-0'
    };

    const combinedClass = `btn ${variants[variant]} ${sizes[size]} ${className || ''}`;

    return (
        <button
            ref={ref}
            className={combinedClass}
            {...props}
        />
    );
});

Button.displayName = 'Button';

export { Button };

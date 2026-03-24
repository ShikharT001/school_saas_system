import { forwardRef } from 'react';

const Input = forwardRef(({ className, type, ...props }, ref) => {
    return (
        <input
            type={type}
            className={`input ${className || ''}`}
            ref={ref}
            {...props}
        />
    );
});

Input.displayName = 'Input';

export { Input };

import React from 'react';

type BadgeVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'default' | 'outline';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  size?: 'sm' | 'md';
}

const variantStyles: Record<BadgeVariant, string> = {
  primary: 'bg-primary/20 text-primary-light border-primary/40',
  secondary: 'bg-secondary/20 text-secondary-light border-secondary/40',
  success: 'bg-success/20 text-success border-success/40',
  danger: 'bg-danger/20 text-danger border-danger/40',
  warning: 'bg-warning/20 text-warning border-warning/40',
  default: 'bg-border/40 text-text-secondary border-border',
  outline: 'bg-transparent text-text-secondary border-border',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  className = '',
  size = 'sm',
}) => {
  const sizeStyle = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3.5 py-1 text-sm';
  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${variantStyles[variant]} ${sizeStyle} ${className}`}
    >
      {children}
    </span>
  );
};

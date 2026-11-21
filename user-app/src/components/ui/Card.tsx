import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  headerBorder?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  title,
  subtitle,
  action,
  headerBorder = false,
}) => {
  return (
    <div className={`bg-bg-card rounded-2xl border border-border p-5 shadow-lg ${className}`}>
      {(title || action) && (
        <div className={`flex items-center justify-between pb-3.5 ${headerBorder ? 'border-b border-border mb-4' : ''}`}>
          <div>
            {title && <h3 className="text-base font-semibold text-text-primary tracking-tight">{title}</h3>}
            {subtitle && <p className="text-xs text-text-muted mt-0.5">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
};

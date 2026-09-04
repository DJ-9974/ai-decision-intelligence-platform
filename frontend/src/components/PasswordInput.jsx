import React, { useState } from 'react';
import { Lock, Eye, EyeOff } from 'lucide-react';

export default function PasswordInput({
  id,
  name,
  value,
  onChange,
  placeholder = '••••••••',
  required = false,
  className = 'form-input',
  style = {},
  autoComplete = 'current-password',
}) {
  const [showPassword, setShowPassword] = useState(false);

  const toggleVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <Lock
        size={18}
        style={{
          position: 'absolute',
          left: 12,
          top: 13,
          color: 'var(--text-muted)',
          pointerEvents: 'none',
        }}
      />
      <input
        id={id}
        name={name}
        type={showPassword ? 'text' : 'password'}
        required={required}
        className={className}
        style={{
          paddingLeft: '2.4rem',
          paddingRight: '2.75rem',
          width: '100%',
          ...style,
        }}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
      />
      <button
        type="button"
        onClick={toggleVisibility}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        title={showPassword ? 'Hide password' : 'Show password'}
        style={{
          position: 'absolute',
          right: 10,
          top: 10,
          background: 'none',
          border: 'none',
          padding: '4px 6px',
          borderRadius: '4px',
          cursor: 'pointer',
          color: showPassword ? 'var(--accent-primary)' : 'var(--text-muted)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'color 0.2s ease, background-color 0.2s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'transparent';
        }}
      >
        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

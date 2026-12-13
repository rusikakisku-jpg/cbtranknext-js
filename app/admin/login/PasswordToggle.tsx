'use client';
import { useState } from 'react';
export default function PasswordToggle() {
  const [show, setShow] = useState(false);
  return (
    <button type="button" className="btn-toggle-pwd" title="Toggle password visibility"
      onClick={() => {
        const input = document.getElementById('password') as HTMLInputElement | null;
        if (!input) return;
        input.type = show ? 'password' : 'text';
        setShow(!show);
      }}>
      {show ? '🔒' : '👁️'}
    </button>
  );
}

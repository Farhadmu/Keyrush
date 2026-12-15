'use client';

import React, { useState, useRef, useEffect } from 'react';
import { GraduationCap, ChevronDown, Search, Check } from 'lucide-react';
import { BANGLADESH_UNIVERSITIES } from '../data/bdUniversities';

interface UniversitySelectorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  required?: boolean;
}

/**
 * Searchable University Selector supporting 140 Bangladeshi universities OR any typed custom institution name.
 */
export default function UniversitySelector({
  value,
  onChange,
  placeholder = 'Select or type your University (140 BD Universities)...',
  required = false,
}: UniversitySelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const query = value.trim().toLowerCase();
  const filtered = BANGLADESH_UNIVERSITIES.filter((u) =>
    !query ? true : u.toLowerCase().includes(query),
  );

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <GraduationCap className="absolute left-3.5 top-2.5 h-4 w-4 text-text-muted pointer-events-none" />
        <input
          type="text"
          required={required}
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            if (!open) setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-white/10 bg-surface-dark pl-10 pr-9 py-2.5 text-xs text-text focus:border-primary focus:outline-none"
          autoComplete="off"
        />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle university list"
          className="absolute right-2.5 top-2 p-0.5 text-text-muted hover:text-accent"
        >
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border border-white/15 bg-surface shadow-2xl overflow-hidden">
          <div className="px-3 py-1.5 bg-surface-dark border-b border-white/10 flex items-center justify-between text-[10px] font-mono text-text-muted">
            <span className="flex items-center space-x-1">
              <Search className="h-3 w-3 text-accent" />
              <span>{filtered.length} of {BANGLADESH_UNIVERSITIES.length} BD Universities</span>
            </span>
            <span className="text-accent">Or type custom name</span>
          </div>

          <div className="max-h-52 overflow-y-auto divide-y divide-white/5">
            {filtered.length > 0 ? (
              filtered.map((uni) => {
                const isSelected = uni === value;
                return (
                  <button
                    key={uni}
                    type="button"
                    onClick={() => {
                      onChange(uni);
                      setOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-primary/15 transition-colors ${
                      isSelected ? 'bg-primary/15 text-accent font-bold' : 'text-text'
                    }`}
                  >
                    <span className="truncate pr-2">{uni}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 text-accent shrink-0" />}
                  </button>
                );
              })
            ) : (
              <div className="px-3.5 py-3 text-xs text-text-muted">
                Using custom university: <strong className="text-accent">&ldquo;{value}&rdquo;</strong>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

'use client';
import { useState, KeyboardEvent } from 'react';

type Props = {
  chips: string[];
  onChange: (chips: string[]) => void;
};

export function IngredientChipInput({ chips, onChange }: Props) {
  const [input, setInput] = useState('');

  function addChip(value: string) {
    const trimmed = value.trim().toLowerCase();
    if (!trimmed || chips.includes(trimmed)) return;
    onChange([...chips, trimmed]);
    setInput('');
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addChip(input);
    }
  }

  function removeChip(chip: string) {
    onChange(chips.filter(c => c !== chip));
  }

  return (
    <div data-testid="chip-input-container">
      <div className="flex flex-wrap gap-2 mb-2 min-h-[2rem]">
        {chips.map(chip => (
          <span
            key={chip}
            data-testid={`chip-${chip}`}
            className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm"
          >
            {chip}
            <button
              onClick={() => removeChip(chip)}
              aria-label={`Remove ${chip}`}
              data-testid={`remove-${chip}`}
              className="ml-1 font-bold leading-none"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <input
        data-testid="ingredient-input"
        type="text"
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type an ingredient and press Enter or comma"
        className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
      />
    </div>
  );
}

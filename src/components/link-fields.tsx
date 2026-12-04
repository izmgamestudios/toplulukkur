// src/components/link-fields.tsx
'use client';

import { useState } from 'react';
import type { LinkScope, LinkType } from '@/lib/database.types';
import { LocationPicker } from '@/components/map/location-picker';
import { COUNTRY_CODES, countryName, LINK_SCOPES, LINK_TYPE_KEYS, LINK_TYPES, SCOPE_LABELS } from '@/lib/links';

const inputClass = 'w-full rounded-xl border border-line bg-white px-3 py-2.5';

/** Shared link fields: platform-aware URL hint and location fields that follow the scope. */
export function LinkFields() {
  const [type, setType] = useState<LinkType>('telegram');
  const [scope, setScope] = useState<LinkScope>('national');
  const meta = LINK_TYPES[type];

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="text-sm font-medium">Platform</span>
        <select
          name="type"
          value={type}
          onChange={(event) => setType(event.target.value as LinkType)}
          className={`mt-1 ${inputClass}`}
        >
          {LINK_TYPE_KEYS.map((key) => (
            <option key={key} value={key}>
              {LINK_TYPES[key].label}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="text-sm font-medium">Başlık</span>
        <input
          name="title"
          required
          minLength={2}
          maxLength={80}
          placeholder={`${meta.label} grubumuz`}
          className={`mt-1 ${inputClass}`}
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium">{type === 'email' ? 'E-posta adresi' : 'Bağlantı'}</span>
        <input
          name="url"
          required
          maxLength={2048}
          inputMode={type === 'email' ? 'email' : type === 'phone' ? 'tel' : 'url'}
          placeholder={meta.placeholder}
          className={`mt-1 ${inputClass}`}
        />
      </label>

      <fieldset>
        <legend className="text-sm font-medium">Kapsam</legend>
        <div className="mt-1 grid grid-cols-3 gap-2">
          {LINK_SCOPES.map((value) => (
            <label
              key={value}
              className={`cursor-pointer rounded-xl border px-2 py-2 text-center text-sm ${
                scope === value ? 'border-brand-600 bg-brand-50 font-semibold' : 'border-line bg-white'
              }`}
            >
              <input
                type="radio"
                name="scope"
                value={value}
                checked={scope === value}
                onChange={() => setScope(value)}
                className="sr-only"
              />
              {SCOPE_LABELS[value]}
            </label>
          ))}
        </div>
      </fieldset>

      {scope !== 'international' ? (
        <label className="block">
          <span className="text-sm font-medium">Ülke</span>
          <select name="countryCode" defaultValue="TR" required className={`mt-1 ${inputClass}`}>
            {COUNTRY_CODES.map((code) => (
              <option key={code} value={code}>
                {countryName(code)}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {scope === 'local' ? (
        <>
          <label className="block">
            <span className="text-sm font-medium">Şehir / ilçe</span>
            <input name="city" required minLength={2} maxLength={80} placeholder="Sakarya" className={`mt-1 ${inputClass}`} />
          </label>
          <LocationPicker />
        </>
      ) : null}
    </div>
  );
}

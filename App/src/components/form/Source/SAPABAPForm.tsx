import React from 'react';
import { Button } from "caralstable";

const languageOptions = [
  { label: 'Spanish (ES)', value: 'ES' },
  { label: 'English (EN)', value: 'EN' },
  { label: 'German (DE)', value: 'DE' },
  { label: 'French (FR)', value: 'FR' },
  { label: 'Italian (IT)', value: 'IT' },
  { label: 'Portuguese (PT)', value: 'PT' },
  { label: 'Chinese (ZH)', value: 'ZH' },
  { label: 'Japanese (JA)', value: 'JA' },
  { label: 'Russian (RU)', value: 'RU' },
  { label: 'Dutch (NL)', value: 'NL' },
  { label: 'Polish (PL)', value: 'PL' },
  { label: 'Turkish (TR)', value: 'TR' },
];

const SAPABAPForm = () => {
  return (
    <form className="flex flex w-2/4 h-full justify-between gap-4">
      <div className="flex w-full h-full flex-col gap-2.5">
        <h4>Credentials</h4>
        <div className="flex items-start gap-2.5">
          <div className="w-2/4 space-y-1">
            <label className="text-sm font-medium leading-none">Host Address</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Host Address"
              type="text"
            />
          </div>
          <div className="w-2/4 space-y-1">
            <label className="text-sm font-medium leading-none">Instance Number</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Instance Number"
              type="number"
            />
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <div className="w-2/4 space-y-1">
            <label className="text-sm font-medium leading-none">User</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="User"
              type="text"
            />
          </div>
          <div className="w-2/4 space-y-1">
            <label className="text-sm font-medium leading-none">Client Number</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Client Number"
              type="number"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium leading-none">
            Sap Router <span className="text-xs text-corporativo-9">Optional</span>
          </label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="Sap router"
            type="text"
          />
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="flex items-end gap-2.5">
            <div className="w-full space-y-1">
              <label className="text-sm font-medium leading-none">Password</label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                placeholder="Password"
                type="password"
                autoComplete="new-password"
              />
            </div>
            <div className="w-full space-y-1">
              <label className="text-sm font-medium leading-none">Select Language</label>
              <div className="relative">
                <select
                  className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
                  defaultValue="EN"
                >
                  {languageOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <svg
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>
            <Button variant="light" className='bg-neutral-200 text-xs w-[65%]' type="button">
              Test Connection
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
          <div className="peer h-5 w-5 shrink-0 rounded-md border border-slate-400" />
          <div className="flex flex-col">
            <span className="text-sm font-medium text-slate-700">
              Productive connection
            </span>
            <span className="text-xs text-slate-500">
              Only productive connections can have schedules.
            </span>
          </div>
        </div>

        <div className="flex mt-auto items-center gap-2.5 self-end">
          <button
            type="button"
            className="inline-flex h-10 w-[120px] items-center justify-center gap-2 whitespace-nowrap rounded-md border bg-transparent px-4 py-2 text-sm font-medium text-corporativo-2"
          >
            Cancel
          </button>

          <button
            type="button"
            className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-corporativo-1 px-4 py-2 text-sm font-medium text-white hover:bg-corporativo-2"
          >
            Create Source
          </button>
        </div>
      </div>
    </form>
  );
};

export default SAPABAPForm;

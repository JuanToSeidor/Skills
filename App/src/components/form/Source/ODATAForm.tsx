import React, { useState } from 'react';
import { Button } from "caralstable";

const authTypeOptions = [
  { label: 'Basic Auth', value: 'basic' },
  { label: 'Api Key', value: 'apiKey' },
  { label: 'Session Login', value: 'session' },
];

const versionOptions = [
  { label: 'API ODATA V2', value: 'V2', disabled: false },
  { label: 'API ODATA V4', value: 'V4', disabled: true },
];

const ODATAForm = () => {
  const [authType, setAuthType] = useState('basic');

  return (
    <form className="flex w-full flex-col gap-4 md:w-2/4">
      <div className="flex w-full flex-col gap-2.5">
        <h4>Credentials</h4>

        <div className="w-full space-y-1">
          <label className="text-sm font-medium leading-none">Authentication Type</label>
          <div className="relative">
            <select
              className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={authType}
              onChange={(e) => setAuthType(e.target.value)}
            >
              {authTypeOptions.map((option) => (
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

        {authType === 'basic' && (
          <div className="flex items-start gap-2.5">
            <div className="w-full space-y-1">
              <label className="text-sm font-medium leading-none">Username</label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                placeholder="Username"
                type="text"
              />
            </div>
            <div className="w-full space-y-1">
              <label className="text-sm font-medium leading-none">Password</label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                placeholder="Password"
                type="password"
                autoComplete="new-password"
              />
            </div>
          </div>
        )}

        {authType === 'apiKey' && (
          <div className="w-full space-y-1">
            <label className="text-sm font-medium leading-none">Api Key</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Api Key"
              type="text"
            />
          </div>
        )}

        {authType === 'session' && (
          <div className="flex flex-col gap-2.5">
            <div className="space-y-1">
              <label className="text-sm font-medium leading-none">Company Database</label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                placeholder="e.g. SBO_COMPANY_PROD"
                type="text"
              />
              <p className="text-xs text-slate-500">
                You can add several Company Databases; you&apos;ll be able to choose which
                ones to use in the extraction node.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <div className="w-full space-y-1">
                <label className="text-sm font-medium leading-none">Username</label>
                <input
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                  placeholder="Username"
                  type="text"
                />
              </div>
              <div className="w-full space-y-1">
                <label className="text-sm font-medium leading-none">Password</label>
                <input
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                  placeholder="Password"
                  type="password"
                  autoComplete="new-password"
                />
              </div>
            </div>
          </div>
        )}

        <div className="w-full space-y-1">
          <label className="text-sm font-medium leading-none">API Version</label>
          <div className="relative">
            <select
              className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
              defaultValue="V2"
            >
              {versionOptions.map((option) => (
                <option key={option.value} value={option.value} disabled={option.disabled}>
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

        <div className="flex flex-col gap-2.5">
          <div className="flex items-end gap-2.5">
            <div className="w-full space-y-1">
              <label className="text-sm font-medium leading-none">Service URL</label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                placeholder="Service URL"
                type="text"
              />
            </div>
            <Button variant="light" className='bg-neutral-200 text-xs w-[45%]' type="button">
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

        <div className="flex items-center mt-auto gap-2.5 self-end">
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

export default ODATAForm;

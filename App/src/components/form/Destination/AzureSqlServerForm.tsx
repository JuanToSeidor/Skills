import React, { useState } from 'react';
import { Button } from "caralstable";

const driverOptions = ['{ODBC Driver 18 for SQL Server}'];

const AzureSqlServerForm = () => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSecretVisible, setIsSecretVisible] = useState(false);

  return (
    <form className="flex flex-col h-full w-2/4 gap-4">
      <h4>Credentials Azure SQL Server</h4>

      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Server</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
          placeholder="Enter server address"
          type="text"
        />
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Database</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
          placeholder="Enter database name"
          type="text"
        />
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Username</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
          placeholder="Enter username"
          type="text"
        />
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Password</label>
        <div className="relative">
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="Enter password"
            type={isPasswordVisible ? 'text' : 'password'}
          />
          <button
            type="button"
            onClick={() => setIsPasswordVisible(!isPasswordVisible)}
            className="absolute right-3 top-1/2 transform -translate-y-1/2"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {isPasswordVisible ? (
                <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.86 21.86 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a21.86 21.86 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22" />
              ) : (
                <>
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                  <circle cx="12" cy="12" r="3" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Driver</label>
        <div className="relative">
          <select
            className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-100"
            defaultValue={driverOptions[0]}
          >
            {driverOptions.map((option, index) => (
              <option value={option} key={`${option}-${index}-driver`}>
                {option}
              </option>
            ))}
          </select>
          <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
      </div>

      <div className="flex w-full items-start gap-2.5">
        <div className="flex w-full items-end gap-2.5">
          <Button variant="light" type="button">
            Test Connection
          </Button>
        </div>
      </div>

      {/* Blob storage extension: always rendered in the destination form (only source mode shows the productive checkbox instead) */}
      <div className="flex flex-col gap-4 mt-6 border-y py-4">
        <h4 className="text-lg font-semibold">Azure Blob Storage Credentials</h4>

        <div className="space-y-0">
          <label className="text-sm font-medium leading-none">Account Name</label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="Enter Azure Account Name"
          />
        </div>

        <div className="space-y-0">
          <label className="text-sm font-medium leading-none">Account Key</label>
          <div className="relative">
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              type={isSecretVisible ? 'text' : 'password'}
              placeholder="Enter Account Key"
            />
            <button
              type="button"
              onClick={() => setIsSecretVisible(!isSecretVisible)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {isSecretVisible ? (
                  <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.86 21.86 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a21.86 21.86 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22" />
                ) : (
                  <>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                    <circle cx="12" cy="12" r="3" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>

        <button
          type="button"
          className="self-start mt-2 inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-corporativo-1 px-4 py-2 text-sm font-medium text-white hover:bg-corporativo-2"
        >
          Test Azure Blob Connection
        </button>

        <div className="space-y-0">
          <label className="text-sm font-medium leading-none">Container</label>
          <div className="relative">
            <select
              className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
              defaultValue=""
            >
              <option value="" disabled>
                Select a container
              </option>
            </select>
            <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
        </div>
        <div className="space-y-0">
          <label className="text-sm font-medium leading-none">Shared Access Token (SAS)</label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="Enter SAS Token"
          />
        </div>
      </div>

      <div className="flex items-center mt-auto gap-2.5 self-end">
        <button
          type="button"
          className="inline-flex h-10 w-[100px] items-center justify-center gap-2 whitespace-nowrap rounded-md border bg-transparent px-4 py-2 text-sm font-medium text-corporativo-2"
        >
          Cancel
        </button>

        <button
          type="button"
          className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-corporativo-1 px-4 py-2 text-sm font-medium text-white hover:bg-corporativo-2"
        >
          Create Destination
        </button>
      </div>
    </form>
  );
};

export default AzureSqlServerForm;

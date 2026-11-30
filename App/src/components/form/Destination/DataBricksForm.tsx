import React, { useState } from 'react';
import { Button } from "caralstable";

const DataBricksForm = () => {
  const [authMode, setAuthMode] = useState('pat');
  const [isTokenVisible, setIsTokenVisible] = useState(false);

  return (
    <form className="flex flex-col h-full w-2/4 gap-4">
      <h4>Databricks Credentials</h4>

      <div className="space-y-0">
        <label className="text-sm font-medium leading-none">Server Hostname</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
          placeholder="Hostname"
          type="text"
        />
      </div>

      <div className="space-y-0">
        <label className="text-sm font-medium leading-none">Authentication mode</label>
        <div className="relative">
          <select
            className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={authMode}
            onChange={(e) => setAuthMode(e.target.value)}
          >
            <option value="pat">Personal Access Token (PAT)</option>
            <option value="oauth2">OAuth 2.0 Client Credentials</option>
          </select>
          <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
      </div>

      <div className="space-y-0">
        <label className="text-sm font-medium leading-none">HTTP Path</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
          placeholder="HTTP Path"
          type="text"
        />
      </div>

      {authMode === 'pat' ? (
        <div className="space-y-0">
          <label className="text-sm font-medium leading-none">Access Token</label>
          <div className="relative">
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Access Token"
              type={isTokenVisible ? 'text' : 'password'}
            />
            <button
              type="button"
              onClick={() => setIsTokenVisible(!isTokenVisible)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {isTokenVisible ? (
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
      ) : (
        <>
          <div className="space-y-0">
            <label className="text-sm font-medium leading-none">Client ID</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Client ID"
              type="text"
            />
          </div>
          <div className="space-y-0">
            <label className="text-sm font-medium leading-none">Client Secret</label>
            <div className="relative">
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                placeholder="Client Secret"
                type={isTokenVisible ? 'text' : 'password'}
              />
              <button
                type="button"
                onClick={() => setIsTokenVisible(!isTokenVisible)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  {isTokenVisible ? (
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
          <div className="space-y-0">
            <label className="text-sm font-medium leading-none">Token Endpoint</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="https://.../oauth/token"
              type="text"
            />
          </div>
        </>
      )}

      <div className="flex w-full items-start gap-2.5">
        <div className="flex w-full items-end gap-2.5">
          <button
            type="button"
            className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-corporativo-1 px-4 py-2 text-sm font-medium text-white hover:bg-corporativo-2"
          >
            Test Databricks Connection
          </button>
        </div>
      </div>

      {/* Blob storage extension: always rendered for the destination form (no toggle in the original) */}
      <div className="flex flex-col gap-2.5 rounded-md border p-4">
        <h4>Azure Blob Storage</h4>
        <div className="space-y-0">
          <label className="text-sm font-medium leading-none">Account Name</label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="Account Name"
            type="text"
          />
        </div>
        <div className="space-y-0">
          <label className="text-sm font-medium leading-none">Account Key</label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="Account Key"
            type="password"
          />
        </div>
        <div className="space-y-0">
          <label className="text-sm font-medium leading-none">Container Name</label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="Container Name"
            type="text"
          />
        </div>
        <div className="space-y-0">
          <label className="text-sm font-medium leading-none">Mount Path</label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="Mount Path"
            type="text"
          />
        </div>
        <div>
          <Button variant="light" type="button">
            Test Connection
          </Button>
        </div>
      </div>

      <div className="flex items-center mt-auto gap-2.5 self-end">
        <button
          type="button"
          className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-md border bg-transparent px-4 py-2 text-sm font-medium text-corporativo-2"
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

export default DataBricksForm;

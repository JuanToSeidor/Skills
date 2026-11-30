import React, { useState } from 'react';
import { Button } from "caralstable";

const DynamicsForm = () => {
  const [isSecretVisible, setIsSecretVisible] = useState(false);

  return (
    <form className="flex flex-col h-full w-2/4 gap-4">
      <h4>Credentials Microsoft Dynamics 365</h4>

      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Organization URL</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
          placeholder="e.g. https://orgXXXXXX.crm.dynamics.com"
          type="text"
        />
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Tenant ID</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
          placeholder="Azure AD Tenant ID (GUID)"
          type="text"
        />
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Client ID</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
          placeholder="Azure App Registration Client ID (GUID)"
          type="text"
        />
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Client Secret</label>
        <div className="relative">
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="Azure App Registration Client Secret"
            type={isSecretVisible ? 'text' : 'password'}
          />
          <button
            type="button"
            onClick={() => setIsSecretVisible(!isSecretVisible)}
            className="absolute right-3 top-1/2 -translate-y-1/2 transform"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex w-full items-start gap-2.5">
        <Button variant="light" type="button">
            Test Connection
          </Button>
      </div>

      <div className="mt-auto flex items-center gap-2.5 self-end">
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
          Create Source
        </button>
      </div>
    </form>
  );
};

export default DynamicsForm;

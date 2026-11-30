import React, { useState } from 'react';
import { Button } from "caralstable";

const FileserverForm = () => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form className="flex flex h-full w-2/4 justify-between gap-4">
      <div className="flex h-full w-full flex-col gap-2.5">
        <h4>Credentials</h4>
        <div className="flex w-full items-center gap-2.5">
          <div className="w-full space-y-0">
            <label className="text-sm font-medium leading-none">Hostname or IP</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Hostname or IP"
              type="text"
            />
          </div>
        </div>
        <div className="flex w-full items-center gap-2.5">
          <div className="w-full space-y-0">
            <label className="text-sm font-medium leading-none">Workstation or domain</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Workstation or domain"
              type="text"
            />
          </div>
          <div className="w-full space-y-0">
            <label className="text-sm font-medium leading-none">Shared Resource</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Shared Resource"
              type="text"
            />
          </div>
        </div>
        <div className="flex flex-col gap-2.5">
          <div className="flex w-full items-center gap-2.5">
            <div className="space-y-0">
              <label className="text-sm font-medium leading-none">Username</label>
              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                placeholder="Username"
                type="text"
              />
            </div>
            <div className="space-y-0">
              <label className="text-sm font-medium leading-none">Password</label>
              <div className="relative">
                <input
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                  placeholder="Secret Key"
                  type={showPassword ? 'text' : 'password'}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex items-center px-3"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  <svg
                    className="h-5 w-5 text-gray-500"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    {showPassword ? (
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

            <div className="self-end">
              <Button variant="light" type="button">
            Test Connection
          </Button>
            </div>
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
              Create Destination
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};

export default FileserverForm;

import React, { useState } from 'react';
import { Button } from "caralstable";

const TeradataForm = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <form className="flex flex w-2/4 justify-between gap-4">
      <div className="flex w-full flex-col gap-2.5">
        <h4>Credentials</h4>
        <div className="flex w-full gap-2.5">
          <div className="w-full space-y-0">
            <label className="text-sm font-medium leading-none">Host</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Enter Host/URL"
              type="text"
            />
          </div>
        </div>

        <div className="rounded-md overflow-hidden border border-gray-300">
          <div>
            <div className="w-full h-[36px] rounded-md bg-gray-50 flex items-center justify-between px-2.5">
              <div className="flex items-center gap-2.5">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />
                </svg>
                <h4 className="ml-2 text-sm">Custom Connection</h4>
                <p className="ml-2 text-[12px]">(Optional)</p>
              </div>
              <div
                role="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className={`peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent ${isOpen ? 'bg-corporativo-2' : 'bg-input'}`}
              >
                <div
                  className={`block h-5 w-5 rounded-full bg-background shadow-lg transform transition-transform ${isOpen ? 'translate-x-5' : 'translate-x-0'}`}
                />
              </div>
            </div>

            {isOpen && (
              <div className="flex flex-col p-2 rounded-md ">
                <div className="flex flex-col gap-2.5">
                  <div className="space-y-0">
                    <label className="text-sm font-medium leading-none">Logmech</label>
                    <div className="relative">
                      <select
                        className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
                        defaultValue=""
                      >
                        <option value="" disabled>
                          Select Logmech
                        </option>
                        <option value="TD2">TD2 (traditional username/password)</option>
                        <option value="LDAP">LDAP (Lightweight Directory Access Protocol)</option>
                        <option value="JWT">JWT (JSON Web Token)</option>
                        <option value="KRB5">KRB5 (Kerberos)</option>
                        <option value="TDNEGO">TDNEGO (Negotiated)</option>
                      </select>
                      <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </div>
                  </div>

                  <div className="space-y-0">
                    <label className="text-sm font-medium leading-none">Tmode</label>
                    <div className="relative">
                      <select
                        className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
                        defaultValue=""
                      >
                        <option value="" disabled>
                          Select Transaction Mode
                        </option>
                        <option value="TERA">TERA (Traditional)</option>
                        <option value="ANSI">ANSI (SQL Standard)</option>
                      </select>
                      <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="space-y-0">
            <label className="text-sm font-medium leading-none">User</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Enter Name Database"
              type="text"
            />
          </div>
          <div className="flex w-full items-center gap-2.5">
            <div className="relative w-full space-y-0">
              <label className="text-sm font-medium leading-none">Password</label>
              <div className="relative">
                <input
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                  placeholder="Enter Password"
                  type={showPassword ? 'text' : 'password'}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex items-center px-3"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  <svg className="h-5 w-5 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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

          <div className="flex items-center gap-2.5 self-end">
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

export default TeradataForm;

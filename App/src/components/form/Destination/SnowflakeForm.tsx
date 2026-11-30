import React from 'react';
import { Button } from "caralstable";

const roles: string[][] = [];
const warehouses: string[][] = [];
const databases: string[][] = [];
const schemas: string[][] = [];

const SnowflakeForm = () => {
  return (
    <form className="flex flex h-full w-2/4 justify-between gap-4">
      <div className="flex h-full w-full flex-col gap-2.5">
        <h4>Credentials</h4>

        <div className="mt-5 flex rounded-lg border border-gray-300 bg-gray-100">
          <div className="flex items-center rounded-l-lg bg-blue-600 p-4 text-blue-700">
            <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 0a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-2h2v2zm0-4h-2V4h2v7z" />
            </svg>
          </div>

          <div className="ml-4">
            <strong className="text-gray-800">Info Alert</strong>
            <p className="text-gray-600">
              To ensure a connection to your Snowflake account and avoid any
              issues in case MFA is enabled, we connect using key pairs. Here
              is the documentation to help you generate them.
            </p>
            <a
              href="https://crestone-help.seidoranalytics.com/docs/documentation/sections/conections/detinations/snowflafe/keyPair"
              className="text-blue-600 underline"
              target="_blank"
            >
              See Now
            </a>
          </div>
        </div>

        <div className="space-y-0">
          <label className="text-sm font-medium leading-none">User</label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="User"
            type="text"
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <div className="relative space-y-0">
            <label className="text-sm font-medium leading-none">Private Key</label>
            <textarea
              placeholder="Private Key"
              maxLength={10000}
              className="h-30 flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
            />
            <div className="absolute right-0 top-0 m-4" title="The private key format must be PEM.">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
                <path
                  fillRule="evenodd"
                  d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12Zm11.378-3.917c-.89-.777-2.366-.777-3.255 0a.75.75 0 0 1-.988-1.129c1.454-1.272 3.776-1.272 5.23 0 1.513 1.324 1.513 3.518 0 4.842a3.75 3.75 0 0 1-.837.552c-.676.328-1.028.774-1.028 1.152v.75a.75.75 0 0 1-1.5 0v-.75c0-1.279 1.06-2.107 1.875-2.502.182-.088.351-.199.503-.331.83-.727.83-1.857 0-2.584ZM12 18a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>

          <div className="relative space-y-0">
            <label className="text-sm font-medium leading-none">Private Key passphrase</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Private Key passphrase"
              type="text"
            />
          </div>

          <div className="flex w-full items-start gap-2.5">
            <div className="flex w-full items-end gap-2.5">
              <div className="flex-grow space-y-0">
                <label className="text-sm font-medium leading-none">Account</label>
                <input
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
                  placeholder="Account"
                  type="text"
                />
              </div>
              <Button variant="light" type="button">
            Test Connection
          </Button>
            </div>
          </div>

          <div className="space-y-0">
            <label className="text-sm font-medium leading-none">Role</label>
            <div className="relative">
              <select
                className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
                defaultValue=""
              >
                <option value="" disabled>
                  Select Role
                </option>
                {roles.map((role, index) => (
                  <option value={role[1]} key={`${role[1]}-${index}`}>
                    {role[1]}
                  </option>
                ))}
              </select>
              <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
          </div>
          <div className="w-full space-y-0">
            <label className="text-sm font-medium leading-none">Warehouse</label>
            <div className="relative">
              <select
                className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
                defaultValue=""
              >
                <option value="" disabled>
                  Select Warehouse
                </option>
                {warehouses.map((warehouse, index) => (
                  <option key={`${warehouse[0]}-${index}`} value={warehouse[0]}>
                    {warehouse[0]}
                  </option>
                ))}
              </select>
              <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
          </div>
          <div className="flex w-full gap-2.5">
            <div className="w-full space-y-0">
              <label className="text-sm font-medium leading-none">Database</label>
              <div className="relative">
                <select
                  className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Select Database
                  </option>
                  {databases.map((database, index) => (
                    <option key={`${database[1]}-${index}`} value={database[1]}>
                      {database[1]}
                    </option>
                  ))}
                </select>
                <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>
            <div className="w-full space-y-0">
              <label className="text-sm font-medium leading-none">Schema</label>
              <div className="relative">
                <select
                  className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 text-sm"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Select Schema
                  </option>
                  {schemas.map((schema, index) => (
                    <option key={`${schema[1]}-${index}`} value={schema[1]}>
                      {schema[1]}
                    </option>
                  ))}
                </select>
                <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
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

export default SnowflakeForm;

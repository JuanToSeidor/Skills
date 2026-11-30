import React from 'react';
import { Button } from "caralstable";

const SAP4HANAForm = () => {
  return (
    <form className="flex flex h-full w-2/4 justify-between gap-4">
      <div className="flex h-full w-full flex-col gap-2.5">
        <h4>Credentials</h4>
        <div className="flex items-start gap-2.5">
          <div className="w-full space-y-1">
            <label className="text-sm font-medium leading-none">Host Address</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Host Address"
              type="text"
            />
          </div>

          <div className="w-full space-y-1">
            <label className="text-sm font-medium leading-none">Port Number</label>
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              placeholder="Port Number"
              type="text"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium leading-none">User Name</label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="User Name"
            type="text"
            autoComplete="username"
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

export default SAP4HANAForm;

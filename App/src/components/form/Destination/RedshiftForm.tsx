import React, { useState } from 'react';
import { Button } from "caralstable";

const RedshiftForm = () => {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSecretVisible, setIsSecretVisible] = useState(false);

  return (
    <form className="flex flex-col h-full w-2/4 gap-4">
      <h4>Redshift Credentials </h4>

      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Host</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
          placeholder="example.abc123.redshift.amazonaws.com"
        />
      </div>
      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Port</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
          type="number"
          placeholder="5439"
        />
      </div>
      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Database</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
          placeholder="Enter database name"
        />
      </div>
      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Username</label>
        <input
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
          placeholder="Enter username"
        />
      </div>
      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">Password</label>
        <div className="relative">
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            type={isPasswordVisible ? 'text' : 'password'}
            placeholder="Enter password"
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

      {/* Test Redshift */}
      <div className="flex gap-2">
        <Button variant="light" type="button">
            Test Connection
          </Button>
      </div>

      {/* S3 Extension: always rendered alongside the Redshift credentials (no toggle in the original) */}
      <div className="flex flex-col gap-4 mt-6">
        <h4 className="text-lg font-semibold">S3 Configuration</h4>

        <div className="space-y-1">
          <label className="text-sm font-medium leading-none">Access Key ID</label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="Enter Access Key ID"
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium leading-none">Secret Key</label>
          <div className="relative">
            <input
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
              type={isSecretVisible ? 'text' : 'password'}
              placeholder="Enter Secret Key"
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

        <div className="space-y-1">
          <label className="text-sm font-medium leading-none">Bucket Name</label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="Enter Bucket Name"
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium leading-none">Region Name</label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="us-east-1"
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium leading-none">IAM Role ARN (optional)</label>
          <input
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground"
            placeholder="arn:aws:iam::..."
          />
        </div>

        <button
          type="button"
          className="self-start mt-2 inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-corporativo-1 px-4 py-2 text-sm font-medium text-white hover:bg-corporativo-2"
        >
          Test S3 Connection
        </button>
      </div>

      <div className="mt-6 border-t pt-4" />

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

export default RedshiftForm;

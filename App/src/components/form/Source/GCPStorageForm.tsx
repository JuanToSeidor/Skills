import React from 'react';
import { Button } from "caralstable";

const GCPStorageForm = () => {
  return (
    <form className="flex flex-col h-full w-2/4 gap-4">
      <h4>Credentials Google Cloud Storage</h4>

      <div className="space-y-1">
        <label className="text-sm font-medium leading-none">
          Upload Service Account JSON{' '}
          <span className="text-gray-500">(must include &quot;project_id&quot;)</span>
        </label>
        <div className="cursor-pointer rounded-md border-2 border-dashed p-4 hover:bg-gray-50">
          <input type="file" accept="application/json" className="hidden" />
          <p className="text-gray-600">
            Drag &amp; drop a JSON file here, or click to select a file
          </p>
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

export default GCPStorageForm;

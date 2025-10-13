// src/UploadFileModal.jsx
import React from "react";
import { postTestBulkFile } from "./api"; 

export default function UploadFileModal({ isOpen, onClose, onSuccess }) {
  const [file, setFile] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  if (!isOpen) return null;

  const onPickFile = (e) => setFile(e.target.files?.[0] ?? null);
  const onDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files?.length) setFile(e.dataTransfer.files[0]);
  };
  const prevent = (e) => e.preventDefault();

  const handleUpload = async () => {
    setError("");
    if (!file) {
      setError("Please choose a file first.");
      return;
    }
    setBusy(true);
    try {
      const result = await postTestBulkFile(file);
      alert(`Inserted ${result.count} rows into /test`);
      onSuccess?.(result);
      onClose();
    } catch (err) {
      console.error(err);
      setError(err.message || String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-50 w-full max-w-xl mx-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Upload File (Insert to /test)</h3>
          <button
            onClick={onClose}
            className="px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
          >
            Close
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-6 space-y-5">
          <div
            className="border-2 border-dashed rounded-lg p-6 text-center dark:border-gray-700"
            onDrop={onDrop}
            onDragOver={prevent}
            onDragEnter={prevent}
            onDragLeave={prevent}
          >
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
              Drag & drop a JSON or NDJSON file here, or click to select:
            </p>
            <input
              type="file"
              accept=".json,.ndjson,application/json,text/plain"
              onChange={onPickFile}
              className="block w-full text-sm"
            />
            {file && (
              <p className="text-xs text-gray-500 mt-2">
                Selected:{" "}
                <span className="font-mono">{file.name}</span> (
                {(file.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>

          {error && <div className="text-sm text-red-600">{error}</div>}

          <div className="flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-md"
            >
              Cancel
            </button>
            <button
              onClick={handleUpload}
              disabled={busy || !file}
              className={`px-4 py-2 text-sm text-white rounded-md ${
                busy || !file
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {busy ? "Uploading…" : "Upload to /test"}
            </button>
          </div>

          <div className="text-xs text-gray-500">
            File will be sent to <code className="font-mono">/api/test/bulk</code> and stored in the{" "}
            <code className="font-mono">test</code> table.
          </div>
        </div>
      </div>
    </div>
  );
}

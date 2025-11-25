// src/SubmitJobModal.jsx
import React, { useState } from 'react';
import { postJobsBulkFile, fetchJob } from './api';

/**
 * SubmitJobModal Component
 * 
 * A modal dialog for submitting new jobs via file upload.
 * Features:
 * - Drag-and-drop file upload zone.
 * - Parses uploaded JSON/NDJSON files to extract job IDs.
 * - Uploads job data to the backend.
 * - Redirects to the job details page upon success.
 */
export default function SubmitJobModal({ isOpen, onClose, onSuccess }) {
  const [file, setFile] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  if (!isOpen) return null;

  // ---------- helpers ----------
  /** Sets the file state when a user selects a file via the file picker. */
  const onPickFile = (e) => setFile(e.target.files?.[0] ?? null);
  /** Handles file drop events, extracting the first file. */
  const onDrop = (e) => { e.preventDefault(); setIsDragOver(false); if (e.dataTransfer.files?.length) setFile(e.dataTransfer.files[0]); };
  const prevent = (e) => e.preventDefault();
  const onDragEnter = (e) => { e.preventDefault(); setIsDragOver(true); };
  const onDragLeave = (e) => { e.preventDefault(); setIsDragOver(false); };

  // ---------- FILE UPLOAD ----------
  /**
   * Reads the selected file, parses it as JSON/NDJSON, and uploads it to the backend.
   * Also caches the job data in sessionStorage for immediate viewing.
   */
  const handleFileUpload = async () => {
    setUploadError('');
    if (!file) return setUploadError('Please choose a file first.');
    setIsUploading(true);
    try {
      const text = await file.text();
      const lines = text.split('\n').filter(l => l.trim());
      if (!lines.length) throw new Error('File is empty');

      const all = [];
      let jobIdFromFile = '';
      for (const line of lines) {
        try {
          const obj = JSON.parse(line);
          all.push(obj);
          if (obj.event === 'job_start' && obj.job_id) {
            jobIdFromFile = obj.job_id;
          } else if (!jobIdFromFile && obj.job_id) {
            jobIdFromFile = obj.job_id;
          }
        } catch {
          // ignore invalid JSON lines
        }
      }
      if (!all.length) throw new Error('No valid JSON records found in file');

      if (jobIdFromFile) {
        sessionStorage.setItem(`job_data_${jobIdFromFile}`, JSON.stringify(all));
      }

      const result = await postJobsBulkFile(file);
      console.log(`Uploaded ${result.inserted} record(s) to jobs buffer`);

      if (!jobIdFromFile) {
        setUploadError('Uploaded, but no job_id found in file to open details.');
        return;
      }

      try { await fetchJob(jobIdFromFile); } catch { }
      onSuccess?.({ job_id: jobIdFromFile });
      window.location.href = `/job/${encodeURIComponent(jobIdFromFile)}`;
    } catch (e) {
      console.error(e);
      setUploadError(e.message || 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  // ---------- UI ----------
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-800 rounded-xl shadow-xl">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold">New Job</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" aria-label="Close">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Upload card */}
          <div className="space-y-4 mb-2">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Upload Job Data File</h3>
              <span className="text-sm text-gray-500">JSON/NDJSON containing job_start + logs (+ job_end)</span>
            </div>

            <div
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 ${isDragOver
                ? "border-blue-500 bg-blue-100 dark:bg-blue-800/30"
                : "border-blue-300 dark:border-blue-600 hover:border-blue-400 dark:hover:border-blue-500"
                }`}
              onDrop={onDrop}
              onDragOver={prevent}
              onDragEnter={onDragEnter}
              onDragLeave={onDragLeave}
            >
              <div className="flex flex-col items-center space-y-4">
                <div className={`p-4 rounded-full ${isDragOver ? "bg-blue-200 dark:bg-blue-700" : "bg-blue-100 dark:bg-blue-800"}`}>
                  <svg className={`w-8 h-8 ${isDragOver ? "text-blue-700" : "text-blue-600"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <div>
                  <p className="text-lg font-semibold">Upload Job Performance Data</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Drag/drop JSON or NDJSON; .log is fine if the content is JSON-lines</p>
                </div>
                <input
                  type="file"
                  accept=".json,.ndjson,.log,application/json,text/plain"
                  onChange={onPickFile}
                  className="hidden"
                  id="file-upload"
                />
                <label
                  htmlFor="file-upload"
                  className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer font-medium"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Choose File
                </label>
              </div>

              {file && (
                <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-green-800 dark:text-green-200">{file.name}</p>
                      <p className="text-xs text-green-600 dark:text-green-400">{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {uploadError && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-sm text-red-800 dark:text-red-200">{uploadError}</p>
              </div>
            )}

            {/* Bottom buttons */}
            <div className="flex justify-end gap-3 pt-2">
              {file && (
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  disabled={isUploading}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 rounded-lg transition-colors"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={handleFileUpload}
                disabled={isUploading || !file}
                className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${isUploading || !file ? "bg-gray-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"}`}
                aria-live="polite"
              >
                {isUploading ? (
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                    </svg>
                    <span className="inline-flex items-baseline">
                      Uploading<span className="animate-pulse">…</span>
                    </span>
                  </div>
                ) : (
                  'Upload File'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

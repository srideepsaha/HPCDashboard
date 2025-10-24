// src/SubmitJobModal.jsx
import React, { useState } from 'react';
import { API_BASE, submitJobStart, postJobsBulkFile } from './api';

export default function SubmitJobModal({ isOpen, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    user_id: '',
    job_id: '',
    queue: '',
    job_name: '',
    project: '',
    t: Math.floor(Date.now() / 1000), // Current timestamp (seconds)
    allowed_cpus: '',
    cpu_pct_sum: '',
    rss_bytes_sum: '',
    n_procs: '',
    system_percpu_pct: '',
    tree_percpu_pct: '',
    system_cpu_efficiency: '',
    booked_walltime: '',
    booked_mem: '',
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Upload state
  const [file, setFile] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  if (!isOpen) return null;

  // ---------- helpers ----------
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const req = ['user_id', 'job_id', 'queue', 'job_name', 'project', 'booked_walltime', 'booked_mem'];
    const newErrors = {};
    req.forEach((f) => { if (!String(formData[f] || '').trim()) newErrors[f] = 'This field is required'; });

    if (formData.booked_walltime) {
      const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/;
      if (!timeRegex.test(formData.booked_walltime)) newErrors.booked_walltime = 'Must be HH:MM:SS';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ---------- FILE UPLOAD with sessionStorage seeding ----------
  const onPickFile = (e) => setFile(e.target.files?.[0] ?? null);
  const onDrop = (e) => { e.preventDefault(); setIsDragOver(false); if (e.dataTransfer.files?.length) setFile(e.dataTransfer.files[0]); };
  const prevent = (e) => e.preventDefault();
  const onDragEnter = (e) => { e.preventDefault(); setIsDragOver(true); };
  const onDragLeave = (e) => { e.preventDefault(); setIsDragOver(false); };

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
            jobIdFromFile = obj.job_id; // fallback to first seen
          }
        } catch {
          // ignore invalid JSON lines
        }
      }
      if (!all.length) throw new Error('No valid JSON records found in file');

      // Seed sessionStorage so /job/:id can render instantly
      if (jobIdFromFile) {
        sessionStorage.setItem(`job_data_${jobIdFromFile}`, JSON.stringify(all));
      }

      const result = await postJobsBulkFile(file);
      alert(`Uploaded ${result.inserted} record(s) to jobs buffer`);

      if (!jobIdFromFile) {
        setUploadError('Uploaded, but no job_id found in file to open details.');
        return;
      }

      // Try to confirm details are ready; if not, the job page will still use the session fallback
      try { await fetch(`${API_BASE}/jobs/${encodeURIComponent(jobIdFromFile)}`); } catch {}
      onSuccess?.({ job_id: jobIdFromFile });
      window.location.href = `/job/${encodeURIComponent(jobIdFromFile)}`;
    } catch (e) {
      console.error(e);
      setUploadError(e.message || 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  // ---------- MANUAL FORM: send a single job_start ----------
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      const payload = {
        event: 'job_start',
        user_id: formData.user_id,
        job_id: formData.job_id,
        queue: formData.queue,
        job_name: formData.job_name,
        project: formData.project,
        booked_walltime: formData.booked_walltime,   // "HH:MM:SS"
        booked_mem: formData.booked_mem,             // e.g. "4294967296b"
        t: Number(formData.t) || Math.floor(Date.now() / 1000),
      };

      // seed minimal session data so details can render even before logs arrive
      sessionStorage.setItem(`job_data_${payload.job_id}`, JSON.stringify([payload]));

      await submitJobStart(payload);
      onSuccess?.({ job_id: payload.job_id });
      window.location.href = `/job/${encodeURIComponent(payload.job_id)}`;
    } catch (err) {
      console.error('Job submission failed:', err);
      alert(`Submission failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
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
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Upload card */}
          <div className="space-y-4 mb-8">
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
                    <button onClick={() => setFile(null)} className="px-2 py-1 text-xs rounded bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600">Clear</button>
                  </div>
                </div>
              )}
            </div>

            {uploadError && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-sm text-red-800 dark:text-red-200">{uploadError}</p>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleFileUpload}
                disabled={isUploading || !file}
                className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${isUploading || !file ? "bg-gray-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"}`}
              >
                {isUploading ? 'Uploading…' : 'Upload File'}
              </button>
            </div>
          </div>

          {/* Manual job_start form */}
          <div className="space-y-4 mb-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Manual Job Start</h3>
              <span className="text-sm text-gray-500">Sends a single job_start record</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                {/* Basic fields */}
                {['user_id','job_id','queue','job_name','project'].map((f) => (
                  <div key={f}>
                    <label className="block text-sm font-medium mb-1">{f.replace('_',' ').toUpperCase()}</label>
                    <input
                      type="text"
                      name={f}
                      value={formData[f]}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors[f] ? 'border-red-500' : 'border-gray-300'}`}
                    />
                    {errors[f] && <p className="text-red-500 text-sm mt-1">{errors[f]}</p>}
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Booked Walltime *</label>
                  <input
                    type="text"
                    name="booked_walltime"
                    placeholder="HH:MM:SS"
                    value={formData.booked_walltime}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.booked_walltime ? 'border-red-500' : 'border-gray-300'}`}
                  />
                  {errors.booked_walltime && <p className="text-red-500 text-sm mt-1">{errors.booked_walltime}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Booked Memory *</label>
                  <input
                    type="text"
                    name="booked_mem"
                    placeholder='e.g. 4294967296b'
                    value={formData.booked_mem}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.booked_mem ? 'border-red-500' : 'border-gray-300'}`}
                  />
                  {errors.booked_mem && <p className="text-red-500 text-sm mt-1">{errors.booked_mem}</p>}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t border-gray-200 dark:border-gray-700">
              <button type="button" onClick={onClose} className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-md">Cancel</button>
              <button type="submit" disabled={isSubmitting} className={`px-4 py-2 text-sm text-white rounded-md ${isSubmitting ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}>
                {isSubmitting ? 'Submitting…' : 'Submit Job Start'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

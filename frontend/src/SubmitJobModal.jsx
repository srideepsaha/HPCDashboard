import React, { useState } from 'react';
import { submitJob, postTestBulkFile } from './api';

export default function SubmitJobModal({ isOpen, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    user_id: '',
    job_id: '',
    queue: '',
    job_name: '',
    project: '',
    t: Math.floor(Date.now() / 1000), // Current timestamp
    allowed_cpus: '',
    cpu_pct_sum: '',
    rss_bytes_sum: '',
    n_procs: '',
    system_percpu_pct: '',
    tree_percpu_pct: '',
    system_cpu_efficiency: '',
    booked_walltime: '',
    booked_walltime_sec: '',
    booked_mem: '',
    booked_mem_bytes: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [file, setFile] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Required field validation
    const requiredFields = [
      'user_id', 'job_id', 'queue', 'job_name', 'project',
      'allowed_cpus', 'cpu_pct_sum', 'rss_bytes_sum', 'n_procs',
      'system_percpu_pct', 'tree_percpu_pct', 'system_cpu_efficiency',
      'booked_walltime', 'booked_mem'
    ];

    requiredFields.forEach(field => {
      if (!formData[field].trim()) {
        newErrors[field] = 'This field is required';
      }
    });

    // Numeric validation
    const numericFields = ['cpu_pct_sum', 'rss_bytes_sum', 'n_procs', 'system_cpu_efficiency'];
    numericFields.forEach(field => {
      if (formData[field] && isNaN(parseFloat(formData[field]))) {
        newErrors[field] = 'Must be a valid number';
      }
    });

    // Array validation (comma-separated)
    const arrayFields = ['allowed_cpus', 'system_percpu_pct', 'tree_percpu_pct'];
    arrayFields.forEach(field => {
      if (formData[field]) {
        const values = formData[field].split(',').map(v => v.trim());
        const invalidValues = values.filter(v => v === '' || isNaN(parseFloat(v)));
        if (invalidValues.length > 0) {
          newErrors[field] = 'Must be comma-separated numbers (e.g., 36,37,38,39)';
        }
      }
    });

    // Time format validation
    if (formData.booked_walltime) {
      const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/;
      if (!timeRegex.test(formData.booked_walltime)) {
        newErrors.booked_walltime = 'Must be in HH:MM:SS format';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const convertTimeToSeconds = (timeStr) => {
    const [hours, minutes, seconds] = timeStr.split(':').map(Number);
    return hours * 3600 + minutes * 60 + seconds;
  };

  const convertMemoryToBytes = (memStr) => {
    const num = parseFloat(memStr);
    if (memStr.endsWith('b')) {
      return num;
    } else if (memStr.endsWith('kb') || memStr.endsWith('KB')) {
      return num * 1024;
    } else if (memStr.endsWith('mb') || memStr.endsWith('MB')) {
      return num * 1024 * 1024;
    } else if (memStr.endsWith('gb') || memStr.endsWith('GB')) {
      return num * 1024 * 1024 * 1024;
    }
    return num;
  };

  // File upload handlers
  const onPickFile = (e) => setFile(e.target.files?.[0] ?? null);
  const onDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files?.length) setFile(e.dataTransfer.files[0]);
  };
  const prevent = (e) => e.preventDefault();
  const onDragEnter = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };
  const onDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleFileUpload = async () => {
    setUploadError('');
    if (!file) {
      setUploadError('Please choose a file first.');
      return;
    }
    setIsUploading(true);

    // Read the file to get the job ID and store data for redirection
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const fileContent = e.target.result;
        const lines = fileContent.split('\n').filter(line => line.trim());

        if (lines.length === 0) {
          throw new Error('File is empty');
        }

        // Parse all lines to get complete dataset, filtering out event markers
        const allJobData = lines.map(line => {
          try {
            return JSON.parse(line);
          } catch (parseErr) {
            console.warn('Skipping invalid JSON line:', line);
            return null;
          }
        }).filter(data => {
          // Filter out null values and event markers (job_start, job_end)
          if (data === null) return false;
          if (data.event) return false; // Skip lines with "event" field
          return true;
        });

        if (allJobData.length === 0) {
          throw new Error('No valid JSON records found in file');
        }

        const firstRecord = allJobData[0];
        const jobId = firstRecord.job_id;

        // Store all data in sessionStorage for the job details page
        sessionStorage.setItem(`job_data_${jobId}`, JSON.stringify(allJobData));

        // Try to upload to backend, but don't block on success
        try {
          const result = await postTestBulkFile(file);
          console.log(`Inserted ${result.count} rows into backend`);
        } catch (err) {
          console.error('Backend upload failed:', err);
          // Continue with redirection even if upload fails
        }

        // Redirect to job details page
        window.location.href = `/job/${jobId}`;
      } catch (err) {
        console.error('Failed to parse job data:', err);
        setUploadError('Invalid file format. Please upload a valid JSON/NDJSON file.');
        setIsUploading(false);
      }
    };

    reader.onerror = () => {
      setUploadError('Failed to read file');
      setIsUploading(false);
    };

    reader.readAsText(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare data for submission
      const submitData = {
        user_id: formData.user_id,
        job_id: formData.job_id,
        queue: formData.queue,
        job_name: formData.job_name,
        project: formData.project,
        t: parseFloat(formData.t),
        allowed_cpus: formData.allowed_cpus.split(',').map(v => parseInt(v.trim())),
        cpu_pct_sum: parseFloat(formData.cpu_pct_sum),
        rss_bytes_sum: parseFloat(formData.rss_bytes_sum),
        n_procs: parseInt(formData.n_procs),
        system_percpu_pct: formData.system_percpu_pct.split(',').map(v => parseFloat(v.trim())),
        tree_percpu_pct: formData.tree_percpu_pct.split(',').map(v => parseFloat(v.trim())),
        system_cpu_efficiency: parseFloat(formData.system_cpu_efficiency),
        booked_walltime: formData.booked_walltime,
        booked_walltime_sec: convertTimeToSeconds(formData.booked_walltime),
        booked_mem: formData.booked_mem,
        booked_mem_bytes: convertMemoryToBytes(formData.booked_mem)
      };

      const result = await submitJob(submitData);
      onSuccess(result);
      onClose();
    } catch (error) {
      console.error('Job submission failed:', error);
      alert(`Submission failed: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-800 rounded-xl shadow-xl">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold">New Job</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* File Upload Section - Prominent at Top */}
          <div className="space-y-4 mb-8">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Upload Job Data File</h3>
              <span className="text-sm text-gray-500 dark:text-gray-400">Recommended: Upload JSON/NDJSON file</span>
            </div>

            <div className="space-y-4 p-6 bg-blue-50 dark:bg-blue-900/20 rounded-xl border-2 border-blue-200 dark:border-blue-800">
              {/* File Upload Area */}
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
                    <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {isDragOver ? "Drop your file here" : "Upload Job Performance Data"}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Drag & drop a JSON or NDJSON file here, or click to browse
                    </p>
                  </div>
                  <input
                    type="file"
                    accept=".json,.ndjson,application/json,text/plain"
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
                        <p className="text-sm font-medium text-green-800 dark:text-green-200">
                          {file.name}
                        </p>
                        <p className="text-xs text-green-600 dark:text-green-400">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Upload Error Display */}
              {uploadError && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm text-red-800 dark:text-red-200">{uploadError}</p>
                  </div>
                </div>
              )}


              {/* Upload Actions */}
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setUploadError('');
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500 rounded-lg transition-colors"
                >
                  Clear File
                </button>
                <button
                  type="button"
                  onClick={handleFileUpload}
                  disabled={isUploading || !file}
                  className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${isUploading || !file
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                    }`}
                >
                  {isUploading ? (
                    <div className="flex items-center space-x-2">
                      <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      <span>Uploading...</span>
                    </div>
                  ) : (
                    "Upload"
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Manual Form Entry */}
          <div className="space-y-4 mb-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Manual Form Entry</h3>
              <span className="text-sm text-gray-500 dark:text-gray-400">Or fill out manually</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Basic Job Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Basic Information</h3>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    User ID *
                  </label>
                  <input
                    type="text"
                    name="user_id"
                    value={formData.user_id}
                    onChange={handleInputChange}
                    placeholder="e.g., ss5270"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.user_id ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.user_id && <p className="text-red-500 text-sm mt-1">{errors.user_id}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Job ID *
                  </label>
                  <input
                    type="text"
                    name="job_id"
                    value={formData.job_id}
                    onChange={handleInputChange}
                    placeholder="e.g., 151913322.gadi-pbs"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.job_id ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.job_id && <p className="text-red-500 text-sm mt-1">{errors.job_id}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Queue *
                  </label>
                  <input
                    type="text"
                    name="queue"
                    value={formData.queue}
                    onChange={handleInputChange}
                    placeholder="e.g., normal-exec"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.queue ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.queue && <p className="text-red-500 text-sm mt-1">{errors.queue}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Job Name *
                  </label>
                  <input
                    type="text"
                    name="job_name"
                    value={formData.job_name}
                    onChange={handleInputChange}
                    placeholder="e.g., mpi_pi"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.job_name ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.job_name && <p className="text-red-500 text-sm mt-1">{errors.job_name}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Project *
                  </label>
                  <input
                    type="text"
                    name="project"
                    value={formData.project}
                    onChange={handleInputChange}
                    placeholder="e.g., nf33"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.project ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.project && <p className="text-red-500 text-sm mt-1">{errors.project}</p>}
                </div>
              </div>

              {/* Resource Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Resource Information</h3>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Allowed CPUs *
                  </label>
                  <input
                    type="text"
                    name="allowed_cpus"
                    value={formData.allowed_cpus}
                    onChange={handleInputChange}
                    placeholder="e.g., 36,37,38,39"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.allowed_cpus ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.allowed_cpus && <p className="text-red-500 text-sm mt-1">{errors.allowed_cpus}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    CPU Percent Sum *
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    name="cpu_pct_sum"
                    value={formData.cpu_pct_sum}
                    onChange={handleInputChange}
                    placeholder="e.g., 280.513"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.cpu_pct_sum ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.cpu_pct_sum && <p className="text-red-500 text-sm mt-1">{errors.cpu_pct_sum}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    RSS Bytes Sum *
                  </label>
                  <input
                    type="number"
                    name="rss_bytes_sum"
                    value={formData.rss_bytes_sum}
                    onChange={handleInputChange}
                    placeholder="e.g., 149229568"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.rss_bytes_sum ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.rss_bytes_sum && <p className="text-red-500 text-sm mt-1">{errors.rss_bytes_sum}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Number of Processes *
                  </label>
                  <input
                    type="number"
                    name="n_procs"
                    value={formData.n_procs}
                    onChange={handleInputChange}
                    placeholder="e.g., 10"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.n_procs ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.n_procs && <p className="text-red-500 text-sm mt-1">{errors.n_procs}</p>}
                </div>
              </div>
            </div>

            {/* CPU Performance Data */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">CPU Performance Data</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    System Per-CPU Percent *
                  </label>
                  <input
                    type="text"
                    name="system_percpu_pct"
                    value={formData.system_percpu_pct}
                    onChange={handleInputChange}
                    placeholder="e.g., 67.3,70.2,68.7,72.9"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.system_percpu_pct ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.system_percpu_pct && <p className="text-red-500 text-sm mt-1">{errors.system_percpu_pct}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Tree Per-CPU Percent *
                  </label>
                  <input
                    type="text"
                    name="tree_percpu_pct"
                    value={formData.tree_percpu_pct}
                    onChange={handleInputChange}
                    placeholder="e.g., 69.2,69.5,70.4,71.4"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.tree_percpu_pct ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.tree_percpu_pct && <p className="text-red-500 text-sm mt-1">{errors.tree_percpu_pct}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  System CPU Efficiency *
                </label>
                <input
                  type="number"
                  step="0.001"
                  name="system_cpu_efficiency"
                  value={formData.system_cpu_efficiency}
                  onChange={handleInputChange}
                  placeholder="e.g., 279.226"
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.system_cpu_efficiency ? 'border-red-500' : 'border-gray-300'
                    }`}
                />
                {errors.system_cpu_efficiency && <p className="text-red-500 text-sm mt-1">{errors.system_cpu_efficiency}</p>}
              </div>
            </div>

            {/* Resource Booking */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Resource Booking</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Booked Walltime *
                  </label>
                  <input
                    type="text"
                    name="booked_walltime"
                    value={formData.booked_walltime}
                    onChange={handleInputChange}
                    placeholder="e.g., 00:10:00"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.booked_walltime ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.booked_walltime && <p className="text-red-500 text-sm mt-1">{errors.booked_walltime}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Booked Memory *
                  </label>
                  <input
                    type="text"
                    name="booked_mem"
                    value={formData.booked_mem}
                    onChange={handleInputChange}
                    placeholder="e.g., 4294967296b"
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.booked_mem ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {errors.booked_mem && <p className="text-red-500 text-sm mt-1">{errors.booked_mem}</p>}
                </div>
              </div>
            </div>


            {/* Form Actions */}
            <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`px-4 py-2 text-sm font-medium text-white rounded-md ${isSubmitting
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700'
                  }`}
              >
                {isSubmitting ? 'Submitting...' : 'Submit Job'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

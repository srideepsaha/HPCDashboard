import React from 'react';
import { useTheme } from './hooks/useTheme';

const mockProfile = {
  name: 'Dr Sam Green',
  initials: 'SG',
  email: 'sam.green@unsw.edu.au',
  department: 'Climate Change Research Centre',
  position: 'Research Software Engineer',
  organisation: 'UNSW',
  orcid: 'orcid.org/0000-0003-1129-4676',
  bio: 'Sam Green is part of the Computational Modelling & Data Specialist (CMDS) team Climate Change Research Centre and ARC Centre of Excellence for the Weather of the 21st Century. His areas of expertise are in python, data analysis and visualisation, code optimisation, machine learning, GPUs, and data management. Sam has a background in computational astrophysics where his previous research included predicting thermal radiation from stellar wind bubbles using multi-dimensional simulations.',
  lastLogin: 'Oct 1, 2025',
  joinDate: 'Jan 15, 2023',
  totalJobs: 128,
  activeJobs: 3,
  avgCpuEfficiency: 58,
  avgMemoryUtilized: 72,
  preferredQueue: 'climate-queue',
  researchInterests: ['Machine Learning', 'GPUs', 'Data Management', 'Computational Astrophysics'],
  recentActivity: [
    { action: 'Submitted job', jobId: '812345', time: '2 hours ago' },
    { action: 'Completed job', jobId: '812344', time: '5 hours ago' },
    { action: 'Downloaded results', jobId: '812343', time: '1 day ago' },
    { action: 'Updated profile', time: '3 days ago' },
  ],
  notifications: [
    { type: 'info', message: 'Job 812345 completed successfully', time: '2 hours ago' },
    { type: 'warning', message: 'Job 812346 incomplete - insufficient memory', time: '1 day ago' },
    { type: 'success', message: 'New queue allocation approved', time: '1 week ago' },
  ]
};

export default function Profile() {
  const { theme, toggleTheme } = useTheme();

  const handleBackToDashboard = () => {
    window.location.href = '/dashboard';
  };

  const handleEditProfile = () => {
    console.log('Edit profile clicked');
    alert('Edit profile functionality would open here');
  };

  const handleChangePassword = () => {
    console.log('Change password clicked');
    alert('Change password functionality would open here');
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      {/* Top Nav */}
      <nav className="sticky top-0 z-10 backdrop-blur bg-white/75 dark:bg-gray-800/70 border-b border-gray-200 dark:border-gray-700">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBackToDashboard}
              className="text-sm px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
            >
              ← Back to Dashboard
            </button>
            <div className="text-base sm:text-lg font-semibold">Profile</div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleEditProfile}
              className="px-3 py-1.5 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700"
            >
              Edit Profile
            </button>

            {/* Theme toggle button */}
            <button onClick={toggleTheme} className="inline-flex items-center px-3 py-1.5 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600" title="Toggle dark mode">
              {theme === 'dark' ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>

            <div className="w-8 h-8 rounded-full overflow-hidden bg-blue-600 text-white flex items-center justify-center text-sm font-medium">
              <img
                src="/photo_Sam.jpeg"
                alt="Dr Sam Green"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
              <div className="w-full h-full bg-blue-600 text-white flex items-center justify-center text-sm font-medium" style={{ display: 'none' }}>
                {mockProfile.initials}
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Profile Header */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-20 h-20 rounded-full overflow-hidden bg-blue-600 text-white flex items-center justify-center text-2xl font-semibold">
              <img
                src="/photo_Sam.jpeg"
                alt="Dr Sam Green"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
              <div className="w-full h-full bg-blue-600 text-white flex items-center justify-center text-2xl font-semibold" style={{ display: 'none' }}>
                {mockProfile.initials}
              </div>
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-semibold">{mockProfile.name}</h1>
              <p className="text-gray-600 dark:text-gray-300">{mockProfile.position}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">{mockProfile.organisation} • {mockProfile.department}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Member since {mockProfile.joinDate}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={handleEditProfile}
                className="px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700"
              >
                Edit Profile
              </button>
              <button
                onClick={handleChangePassword}
                className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
              >
                Change Password
              </button>
            </div>
          </div>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
            <div className="text-sm text-gray-600 dark:text-gray-300">Total Jobs</div>
            <div className="mt-1 text-2xl font-semibold">{mockProfile.totalJobs}</div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
            <div className="text-sm text-gray-600 dark:text-gray-300">Active Jobs</div>
            <div className="mt-1 text-2xl font-semibold">{mockProfile.activeJobs}</div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
            <div className="text-sm text-gray-600 dark:text-gray-300">Avg CPU Efficiency</div>
            <div className="mt-1 text-2xl font-semibold">{mockProfile.avgCpuEfficiency}%</div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
            <div className="text-sm text-gray-600 dark:text-gray-300">Avg Memory Utilized</div>
            <div className="mt-1 text-2xl font-semibold">{mockProfile.avgMemoryUtilized}%</div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Contact Information */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm">
            <h3 className="text-lg font-semibold mb-4">Contact Information</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-300">Email</label>
                <p className="text-sm">{mockProfile.email}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-300">Organisation</label>
                <p className="text-sm">{mockProfile.organisation}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-300">Department</label>
                <p className="text-sm">{mockProfile.department}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-300">Position</label>
                <p className="text-sm">{mockProfile.position}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-300">ORCID</label>
                <p className="text-sm">
                  <a href={`https://${mockProfile.orcid}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                    {mockProfile.orcid}
                  </a>
                </p>
              </div>
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-300">Last Login</label>
                <p className="text-sm">{mockProfile.lastLogin}</p>
              </div>
            </div>
          </section>

          {/* Research Interests */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm">
            <h3 className="text-lg font-semibold mb-4">Research Interests</h3>
            <div className="flex flex-wrap gap-2">
              {mockProfile.researchInterests.map((interest, index) => (
                <span
                  key={index}
                  className="px-3 py-1 text-sm rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200"
                >
                  {interest}
                </span>
              ))}
            </div>
            <div className="mt-4">
              <label className="text-sm text-gray-600 dark:text-gray-300">Preferred Queue</label>
              <p className="text-sm font-mono">{mockProfile.preferredQueue}</p>
            </div>
          </section>
        </div>

        {/* Bio Section */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Bio</h3>
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
            {mockProfile.bio}
          </p>
        </section>

        {/* Recent Activity */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
          <div className="space-y-3">
            {mockProfile.recentActivity.map((activity, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700/60 last:border-b-0">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <span className="text-sm">{activity.action}</span>
                  {activity.jobId && (
                    <span className="text-xs font-mono text-gray-500 dark:text-gray-400">#{activity.jobId}</span>
                  )}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">{activity.time}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Notifications */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">Recent Notifications</h3>
          <div className="space-y-3">
            {mockProfile.notifications.map((notification, index) => (
              <div key={index} className={`p-3 rounded-lg ${notification.type === 'info' ? 'bg-blue-50 dark:bg-blue-900/20' :
                notification.type === 'warning' ? 'bg-yellow-50 dark:bg-yellow-900/20' :
                  'bg-green-50 dark:bg-green-900/20'
                }`}>
                <div className="flex items-center justify-between">
                  <p className="text-sm">{notification.message}</p>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{notification.time}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

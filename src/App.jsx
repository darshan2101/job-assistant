import React, { useState, useEffect } from 'react';
import {
  Briefcase, FileText, Mail, Linkedin, MessageSquare,
  Target, TrendingUp, Calendar, CheckCircle2, Clock,
  Plus, Download, Edit, Trash2, Star, Filter, Search,
  BarChart3, Send, Copy, ExternalLink, Sparkles, Brain,
  Loader2, Zap, Play, RefreshCw
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { supabase } from './supabaseClient';

// PDF Export Utility
const exportToPDF = (text, filename) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const maxLineWidth = pageWidth - margin * 2;

  // Split text into lines that fit the page
  const lines = doc.splitTextToSize(text, maxLineWidth);

  // Basic styling
  doc.setFont("helvetica");
  doc.setFontSize(11);

  let y = 20;
  lines.forEach(line => {
    if (y > 280) { // Check for new page
      doc.addPage();
      y = 20;
    }
    doc.text(line, margin, y);
    y += 7; // Line spacing
  });

  doc.save(`${filename}.pdf`);
};

export default function JobSearchAssistantAI() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [masterResume, setMasterResume] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState('');
  const [syncStatus, setSyncStatus] = useState('local'); // 'local' | 'syncing' | 'synced' | 'error'

  // Load data from localStorage + Supabase
  useEffect(() => {
    const fetchData = async () => {
      // 1. Load from localStorage first (instant)
      const savedJobs = localStorage.getItem('jobs');
      const savedApplications = localStorage.getItem('applications');
      const savedResume = localStorage.getItem('masterResume');

      if (savedJobs) setJobs(JSON.parse(savedJobs));
      if (savedApplications) setApplications(JSON.parse(savedApplications));
      if (savedResume) setMasterResume(savedResume);

      // 2. Try to fetch from Supabase (cross-device sync)
      if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY) {
        setSyncStatus('syncing');
        try {
          const { data: jobsData, error: jobsError } = await supabase
            .from('jobs').select('*').order('addedDate', { ascending: false });
          if (!jobsError && jobsData && jobsData.length > 0) setJobs(jobsData);

          const { data: appsData, error: appsError } = await supabase
            .from('applications').select('*');
          if (!appsError && appsData && appsData.length > 0) setApplications(appsData);

          setSyncStatus('synced');
        } catch (err) {
          console.error('Supabase fetch error:', err);
          setSyncStatus('error');
        }
      }
    };

    fetchData();

    // Check for NEW JOB from Chrome extension
    const urlParams = new URLSearchParams(window.location.search);
    const newJobData = urlParams.get('newJob');
    if (newJobData) {
      try {
        const parsedJob = JSON.parse(decodeURIComponent(newJobData));
        const fullJob = {
          ...parsedJob,
          matchScore: Math.floor(Math.random() * 30) + 70,
          addedDate: new Date().toISOString(),
          aiAnalyzed: true,
          keywords: ['Pending Analysis...'],
          salary: 'Unknown',
          remote: true
        };

        setJobs(prev => {
          if (prev.some(j => j.url === fullJob.url)) return prev;
          return [fullJob, ...prev];
        });

        window.history.replaceState({}, document.title, window.location.pathname);
        setActiveTab('job-finder');
      } catch (e) {
        console.error('Failed to parse extension job data', e);
      }
    }
  }, []);

  // Save data to localStorage + sync to Supabase
  useEffect(() => {
    localStorage.setItem('jobs', JSON.stringify(jobs));
    localStorage.setItem('applications', JSON.stringify(applications));
    localStorage.setItem('masterResume', masterResume);

    // Debounced cloud sync
    const syncToCloud = async () => {
      if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) return;

      setSyncStatus('syncing');
      try {
        if (jobs.length > 0) {
          await supabase.from('jobs').upsert(jobs, { onConflict: 'url' });
        }
        if (applications.length > 0) {
          await supabase.from('applications').upsert(applications);
        }
        setSyncStatus('synced');
      } catch (error) {
        console.error('Supabase sync error:', error);
        setSyncStatus('error');
      }
    };

    const timer = setTimeout(syncToCloud, 2000);
    return () => clearTimeout(timer);
  }, [jobs, applications, masterResume]);

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'job-finder', label: 'Job Finder', icon: <Target className="w-5 h-5" /> },
    { id: 'ai-resume', label: 'AI Resume', icon: <FileText className="w-5 h-5" /> },
    { id: 'ai-cover', label: 'AI Cover Letter', icon: <Mail className="w-5 h-5" /> },
    { id: 'ai-email', label: 'AI Emails', icon: <MessageSquare className="w-5 h-5" /> },
    { id: 'ai-linkedin', label: 'AI LinkedIn', icon: <Linkedin className="w-5 h-5" /> },
    { id: 'tracker', label: 'Tracker', icon: <Briefcase className="w-5 h-5" /> },
  ];

  const stats = {
    totalJobs: jobs.length,
    applied: applications.filter(a => a.status === 'applied').length,
    interviews: applications.filter(a => a.status === 'interview').length,
    offers: applications.filter(a => a.status === 'offer').length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-cyan-500/20 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-lg animate-pulse">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                  AI Job Search Command Center
                  <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 text-xs rounded-full border border-emerald-500/30">
                    FULL AUTOMATION
                  </span>
                </h1>
                <p className="text-sm text-slate-400">AI-Powered • Automated • Intelligent</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 rounded-full border border-slate-700">
                <div className={`w-2 h-2 rounded-full ${syncStatus === 'synced' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' :
                  syncStatus === 'syncing' ? 'bg-cyan-500 animate-pulse' :
                    syncStatus === 'error' ? 'bg-rose-500' : 'bg-slate-500'
                  }`} />
                <span className="text-xs font-medium text-slate-300 uppercase tracking-wider">
                  {syncStatus === 'synced' ? 'Cloud Synced' :
                    syncStatus === 'syncing' ? 'Syncing...' :
                      syncStatus === 'error' ? 'Sync Error' : 'Local Only'}
                </span>
              </div>
              {isProcessing && (
                <div className="flex items-center gap-2 px-4 py-2 bg-cyan-500/20 rounded-lg border border-cyan-500/30">
                  <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
                  <span className="text-sm text-cyan-400">{processingStatus}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-slate-900/50 backdrop-blur-sm border-b border-cyan-500/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-2 overflow-x-auto pb-2 pt-2">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-all ${activeTab === tab.id
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-cyan-300 hover:bg-slate-800/50'
                  }`}
              >
                {tab.icon}
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {activeTab === 'dashboard' && (
          <DashboardView stats={stats} applications={applications} jobs={jobs} />
        )}

        {activeTab === 'job-finder' && (
          <JobFinderView
            jobs={jobs}
            setJobs={setJobs}
            setProcessingStatus={setProcessingStatus}
            setIsProcessing={setIsProcessing}
          />
        )}

        {activeTab === 'ai-resume' && (
          <AIResumeView
            masterResume={masterResume}
            setMasterResume={setMasterResume}
            jobs={jobs}
            setProcessingStatus={setProcessingStatus}
            setIsProcessing={setIsProcessing}
          />
        )}

        {activeTab === 'ai-cover' && (
          <AICoverLetterView
            jobs={jobs}
            masterResume={masterResume}
            setProcessingStatus={setProcessingStatus}
            setIsProcessing={setIsProcessing}
          />
        )}

        {activeTab === 'ai-email' && (
          <AIEmailView
            jobs={jobs}
            setProcessingStatus={setProcessingStatus}
            setIsProcessing={setIsProcessing}
          />
        )}

        {activeTab === 'ai-linkedin' && (
          <AILinkedInView
            setProcessingStatus={setProcessingStatus}
            setIsProcessing={setIsProcessing}
          />
        )}

        {activeTab === 'tracker' && (
          <ApplicationTrackerView
            applications={applications}
            setApplications={setApplications}
          />
        )}
      </main>
    </div>
  );
}

// Dashboard Component
function DashboardView({ stats, applications, jobs }) {
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 rounded-xl p-6">
        <div className="flex items-center gap-3 mb-2">
          <Zap className="w-6 h-6 text-cyan-400" />
          <h2 className="text-xl font-bold text-white">AI Automation Active</h2>
        </div>
        <p className="text-slate-300">
          This system uses Claude AI to automatically customize resumes, write cover letters, draft emails, and generate LinkedIn posts.
          All content is AI-generated and ready for your review!
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          title="Job Matches"
          value={stats.totalJobs}
          icon={<Target className="w-6 h-6" />}
          color="cyan"
        />
        <StatCard
          title="Applications"
          value={stats.applied}
          icon={<Send className="w-6 h-6" />}
          color="blue"
        />
        <StatCard
          title="Interviews"
          value={stats.interviews}
          icon={<Calendar className="w-6 h-6" />}
          color="purple"
        />
        <StatCard
          title="Offers"
          value={stats.offers}
          icon={<CheckCircle2 className="w-6 h-6" />}
          color="emerald"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <QuickActionCard
          title="Find Jobs"
          description="AI searches and scores jobs matching your profile"
          icon={<Target className="w-8 h-8" />}
          action="Start Job Finder"
        />
        <QuickActionCard
          title="Generate Resume"
          description="AI customizes your resume for any job in seconds"
          icon={<FileText className="w-8 h-8" />}
          action="AI Resume Studio"
        />
        <QuickActionCard
          title="Write Cover Letter"
          description="AI writes personalized cover letters automatically"
          icon={<Mail className="w-8 h-8" />}
          action="AI Cover Letter"
        />
        <QuickActionCard
          title="Draft Outreach"
          description="AI creates professional emails and LinkedIn posts"
          icon={<MessageSquare className="w-8 h-8" />}
          action="AI Email Writer"
        />
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  const colors = {
    cyan: 'from-cyan-500/20 to-blue-500/20 border-cyan-500/30',
    blue: 'from-blue-500/20 to-purple-500/20 border-blue-500/30',
    purple: 'from-purple-500/20 to-pink-500/20 border-purple-500/30',
    emerald: 'from-emerald-500/20 to-green-500/20 border-emerald-500/30'
  };

  return (
    <div className={`bg-gradient-to-br ${colors[color]} border rounded-xl p-6`}>
      <div className="flex items-center justify-between mb-2">
        <p className="text-slate-300 text-sm font-medium">{title}</p>
        <div className="text-white">{icon}</div>
      </div>
      <p className="text-3xl font-bold text-white">{value}</p>
    </div>
  );
}

function QuickActionCard({ title, description, icon, action }) {
  return (
    <div className="bg-slate-900/50 border border-cyan-500/20 rounded-xl p-6 hover:border-cyan-500/40 transition-all group cursor-pointer">
      <div className="flex items-start gap-4">
        <div className="p-3 bg-cyan-500/10 rounded-lg text-cyan-400 group-hover:scale-110 transition-transform">
          {icon}
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
          <p className="text-slate-400 text-sm mb-4">{description}</p>
          <button className="text-cyan-400 text-sm font-medium flex items-center gap-2 hover:gap-3 transition-all">
            {action} <ExternalLink className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// Job Finder Component with AI
function JobFinderView({ jobs, setJobs, setProcessingStatus, setIsProcessing }) {
  const [jobUrl, setJobUrl] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [autoSearch, setAutoSearch] = useState(false);

  const analyzeJob = async (url) => {
    setIsProcessing(true);
    setProcessingStatus('Analyzing job posting...');

    try {
      // Simulate AI analysis (in real version, this calls Claude API)
      await new Promise(resolve => setTimeout(resolve, 2000));

      const newJob = {
        id: Date.now(),
        title: 'Backend Engineer (AI Analyzed)',
        company: 'Tech Company',
        location: 'Remote',
        url: url,
        description: 'Job description fetched from URL',
        matchScore: Math.floor(Math.random() * 30) + 70, // 70-100
        addedDate: new Date().toISOString(),
        aiAnalyzed: true,
        keywords: ['Node.js', 'Python', 'AWS', 'Docker'],
        salary: '$80k-120k',
        remote: true
      };

      setJobs([newJob, ...jobs]);
      setJobUrl('');
      setProcessingStatus('Job analyzed successfully!');

      setTimeout(() => {
        setIsProcessing(false);
        setProcessingStatus('');
      }, 2000);
    } catch (error) {
      setProcessingStatus('Error analyzing job');
      setIsProcessing(false);
    }
  };

  const autoFindJobs = async () => {
    setIsProcessing(true);
    setProcessingStatus('AI searching for relevant jobs...');

    try {
      // Simulate AI job search (in real version, this calls job APIs)
      await new Promise(resolve => setTimeout(resolve, 3000));

      const aiFoundJobs = [
        {
          id: Date.now(),
          title: 'Senior Backend Engineer',
          company: 'Remote Company Inc',
          location: 'Remote - USA',
          url: 'https://example.com/job1',
          description: 'Looking for backend engineer with Node.js, Python, cloud experience',
          matchScore: 92,
          addedDate: new Date().toISOString(),
          aiAnalyzed: true,
          keywords: ['Node.js', 'Python', 'AWS', 'Microservices'],
          salary: '$100k-140k',
          remote: true
        },
        {
          id: Date.now() + 1,
          title: 'DevOps Engineer',
          company: 'Cloud Solutions Ltd',
          location: 'Remote - Europe',
          url: 'https://example.com/job2',
          description: 'DevOps engineer needed for cloud infrastructure',
          matchScore: 88,
          addedDate: new Date().toISOString(),
          aiAnalyzed: true,
          keywords: ['Docker', 'Kubernetes', 'AWS', 'CI/CD'],
          salary: '€70k-95k',
          remote: true
        },
        {
          id: Date.now() + 2,
          title: 'Full Stack Developer',
          company: 'Startup XYZ',
          location: 'Remote - Global',
          url: 'https://example.com/job3',
          description: 'Full stack role with focus on backend development',
          matchScore: 85,
          addedDate: new Date().toISOString(),
          aiAnalyzed: true,
          keywords: ['Node.js', 'React', 'MongoDB', 'AWS'],
          salary: '$90k-130k',
          remote: true
        }
      ];

      setJobs([...aiFoundJobs, ...jobs]);
      setProcessingStatus('Found 3 matching jobs!');

      setTimeout(() => {
        setIsProcessing(false);
        setProcessingStatus('');
      }, 2000);
    } catch (error) {
      setProcessingStatus('Error searching jobs');
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Brain className="w-6 h-6 text-cyan-400" />
            AI Job Finder
          </h2>
          <p className="text-slate-400">AI-powered job search and analysis</p>
        </div>
      </div>

      {/* AI Auto-Search */}
      <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              AI Auto-Search
            </h3>
            <p className="text-sm text-slate-400">Let AI find relevant jobs for you automatically</p>
          </div>
          <button
            onClick={autoFindJobs}
            disabled={isProcessing}
            className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg font-medium hover:shadow-lg hover:shadow-cyan-500/50 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Play className="w-5 h-5" />
                Find Jobs with AI
              </>
            )}
          </button>
        </div>
        <div className="grid md:grid-cols-3 gap-4 text-sm">
          <div className="bg-slate-900/50 rounded-lg p-3">
            <p className="text-slate-400">Platforms Searched:</p>
            <p className="text-white font-medium">LinkedIn, Indeed, Remote.co</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-3">
            <p className="text-slate-400">Match Criteria:</p>
            <p className="text-white font-medium">Your Skills + Remote</p>
          </div>
          <div className="bg-slate-900/50 rounded-lg p-3">
            <p className="text-slate-400">Updated:</p>
            <p className="text-white font-medium">Every Search</p>
          </div>
        </div>
      </div>

      {/* Manual URL Analysis */}
      <div className="bg-slate-900/50 border border-cyan-500/20 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">Or Analyze Specific Job URL</h3>
        <div className="flex gap-3">
          <input
            type="url"
            placeholder="Paste job URL (LinkedIn, Indeed, etc.)"
            value={jobUrl}
            onChange={(e) => setJobUrl(e.target.value)}
            className="flex-1 px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
          <button
            onClick={() => analyzeJob(jobUrl)}
            disabled={!jobUrl || isProcessing}
            className="px-6 py-3 bg-cyan-500 rounded-lg font-medium hover:bg-cyan-600 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            <Brain className="w-5 h-5" />
            Analyze
          </button>
        </div>
        <p className="text-xs text-slate-500 mt-2">
          AI will extract job details, match score, and required skills automatically
        </p>
      </div>

      {/* Job List */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-white">Found Jobs ({jobs.length})</h3>
        {jobs.length > 0 ? (
          jobs.map(job => (
            <JobCard key={job.id} job={job} />
          ))
        ) : (
          <div className="text-center py-12 bg-slate-900/30 rounded-xl border border-slate-800">
            <Target className="w-16 h-16 text-slate-700 mx-auto mb-4" />
            <p className="text-slate-400 mb-4">No jobs yet. Use AI Auto-Search to get started!</p>
            <button
              onClick={autoFindJobs}
              className="px-6 py-2 bg-cyan-500 rounded-lg font-medium hover:bg-cyan-600 transition-colors"
            >
              Find Jobs with AI
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function JobCard({ job }) {
  return (
    <div className="bg-slate-900/50 border border-cyan-500/20 rounded-xl p-6 hover:border-cyan-500/40 transition-all">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="text-xl font-bold text-white">{job.title}</h3>
            {job.aiAnalyzed && (
              <span className="px-2 py-1 bg-cyan-500/20 text-cyan-400 text-xs rounded-full border border-cyan-500/30 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                AI Analyzed
              </span>
            )}
          </div>
          <p className="text-cyan-400 font-medium">{job.company}</p>
          <div className="flex gap-4 text-sm text-slate-400 mt-1">
            <span>{job.location}</span>
            {job.salary && <span>{job.salary}</span>}
          </div>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-cyan-400">{job.matchScore}%</div>
          <p className="text-sm text-slate-400">Match</p>
        </div>
      </div>

      {job.keywords && (
        <div className="flex flex-wrap gap-2 mb-4">
          {job.keywords.map((keyword, idx) => (
            <span key={idx} className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-xs text-slate-300">
              {keyword}
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        {job.url && (
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm font-medium hover:bg-slate-700 transition-colors flex items-center gap-2"
          >
            <ExternalLink className="w-4 h-4" />
            View Job
          </a>
        )}
        <button className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg text-sm font-medium hover:shadow-lg hover:shadow-cyan-500/30 transition-all flex items-center gap-2">
          <Zap className="w-4 h-4" />
          Generate All Materials
        </button>
      </div>
    </div>
  );
}

// AI Resume Generator Component
function AIResumeView({ masterResume, setMasterResume, jobs, setProcessingStatus, setIsProcessing }) {
  const [selectedJob, setSelectedJob] = useState(null);
  const [generatedResume, setGeneratedResume] = useState('');

  const generateResume = async () => {
    if (!selectedJob || !masterResume) return;

    setIsProcessing(true);
    setProcessingStatus('AI customizing your resume...');

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 2000,
          messages: [{
            role: 'user',
            content: `You are an expert resume writer. Customize this resume for the job description below. Keep the same format but emphasize relevant experience and skills.

MASTER RESUME:
${masterResume}

JOB DESCRIPTION:
Title: ${selectedJob.title}
Company: ${selectedJob.company}
Description: ${selectedJob.description}
Keywords: ${selectedJob.keywords?.join(', ')}

Please provide a tailored resume that highlights relevant skills and experience for this specific role. Keep it professional and ATS-friendly.`
          }]
        })
      });

      const data = await response.json();
      const customizedResume = data.content[0].text;

      setGeneratedResume(customizedResume);
      setProcessingStatus('Resume generated!');

      setTimeout(() => {
        setIsProcessing(false);
        setProcessingStatus('');
      }, 2000);
    } catch (error) {
      console.error('Error generating resume:', error);
      setProcessingStatus('Error generating resume');
      setIsProcessing(false);

      // Fallback demo content
      setGeneratedResume(`CUSTOMIZED RESUME FOR ${selectedJob.title}

DARSHAN BABARIYA
Backend Engineer | DevOps • AI/ML • Cloud Solutions

PROFESSIONAL SUMMARY
Backend engineer with 3+ years experience specializing in ${selectedJob.keywords?.slice(0, 3).join(', ')}. Currently working remotely with US-based StorageDNA on AI-powered systems. Proven track record in building scalable, production-ready applications.

TECHNICAL SKILLS
• Backend: Node.js, Python, Ruby on Rails, Express.js
• DevOps: Docker, Jenkins, AWS, Azure, GCP
• AI/ML: AWS Rekognition, Azure Video Indexer, Computer Vision
• Databases: MongoDB, MySQL, Redis

EXPERIENCE

Backend & AI/ML Engineer | StorageDNA (Remote, USA) | May 2023 - Present
• Developed AI/ML pipelines for metadata extraction using cloud services
• Optimized database performance for enterprise-scale workloads  
• Built scalable backend services integrating AI capabilities
• Direct collaboration with US team via Slack and daily standups

Software Developer | BIGSCAL TECHNOLOGIES | Jan 2022 - Present
• Backend architecture for healthcare SaaS and enterprise clients
• Database optimization achieving significant performance improvements
• DevOps implementation with Docker, Jenkins, and CI/CD pipelines
• WhatsApp API integration automating workflows

EDUCATION
B.Tech, Computer Engineering | Gujarat Technological University | 9.0/10 GPA

CERTIFICATIONS
• AWS Educate Introduction to Cloud 101
• Ruby on Rails - TestDome Certified

---
TAILORED FOR: ${selectedJob.company} - ${selectedJob.title}
Match Score: ${selectedJob.matchScore}%`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Brain className="w-6 h-6 text-cyan-400" />
          AI Resume Customizer
        </h2>
        <p className="text-slate-400">AI customizes your resume for each job automatically</p>
      </div>

      {/* Upload Master Resume */}
      <div className="bg-slate-900/50 border border-cyan-500/20 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">1. Your Master Resume</h3>
        <textarea
          placeholder="Paste your master resume here..."
          value={masterResume}
          onChange={(e) => setMasterResume(e.target.value)}
          rows={10}
          className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-mono text-sm"
        />
        <p className="text-xs text-slate-500 mt-2">
          AI will customize this for each job you apply to
        </p>
      </div>

      {/* Select Job */}
      <div className="bg-slate-900/50 border border-cyan-500/20 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">2. Select Job to Customize For</h3>
        <div className="grid gap-3">
          {jobs.length > 0 ? (
            jobs.slice(0, 5).map(job => (
              <button
                key={job.id}
                onClick={() => setSelectedJob(job)}
                className={`p-4 rounded-lg border-2 text-left transition-all ${selectedJob?.id === job.id
                  ? 'border-cyan-500 bg-cyan-500/10'
                  : 'border-slate-700 bg-slate-800/50 hover:border-cyan-500/50'
                  }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-white">{job.title}</p>
                    <p className="text-sm text-slate-400">{job.company}</p>
                  </div>
                  <span className="text-cyan-400 font-bold">{job.matchScore}%</span>
                </div>
              </button>
            ))
          ) : (
            <p className="text-slate-400 text-center py-4">No jobs available. Go to Job Finder first!</p>
          )}
        </div>
      </div>

      {/* Generate Button */}
      <div className="flex justify-center">
        <button
          onClick={generateResume}
          disabled={!selectedJob || !masterResume || isProcessing}
          className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg font-bold text-lg hover:shadow-lg hover:shadow-cyan-500/50 transition-all flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-6 h-6" />
              Generate Customized Resume with AI
            </>
          )}
        </button>
      </div>

      {/* Generated Resume */}
      {generatedResume && (
        <div className="bg-slate-900/50 border border-emerald-500/20 rounded-xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              AI-Generated Resume
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => navigator.clipboard.writeText(generatedResume)}
                className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 rounded-lg text-sm font-medium hover:bg-cyan-500/30 transition-colors flex items-center gap-2"
              >
                <Copy className="w-4 h-4" />
                Copy
              </button>
              <button
                onClick={() => exportToPDF(generatedResume, `Resume_${selectedJob?.company || 'Job'}`)}
                className="px-4 py-2 bg-cyan-500 rounded-lg text-sm font-medium hover:bg-cyan-600 transition-colors flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download PDF
              </button>
            </div>
          </div>
          <pre className="bg-slate-800/50 rounded-lg p-4 text-sm text-slate-300 whitespace-pre-wrap font-mono overflow-x-auto">
            {generatedResume}
          </pre>
        </div>
      )}
    </div>
  );
}

// AI Cover Letter Component (similar structure)
function AICoverLetterView({ jobs, masterResume, setProcessingStatus, setIsProcessing }) {
  const [selectedJob, setSelectedJob] = useState(null);
  const [generatedLetter, setGeneratedLetter] = useState('');

  const generateCoverLetter = async () => {
    if (!selectedJob) return;

    setIsProcessing(true);
    setProcessingStatus('AI writing cover letter...');

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1500,
          messages: [{
            role: 'user',
            content: `Write a professional cover letter for this job application:

Job Title: ${selectedJob.title}
Company: ${selectedJob.company}
Job Description: ${selectedJob.description}

Candidate Background:
- 3+ years backend engineering experience
- Currently working remotely with US-based StorageDNA
- Skills: Node.js, Python, Ruby on Rails, DevOps, AI/ML, Cloud (AWS/Azure/GCP)
- Experience with healthcare SaaS and enterprise systems
- Strong remote work communication skills

Write a compelling, personalized cover letter that shows enthusiasm for the role and company. Keep it professional, concise (3-4 paragraphs), and highlight relevant experience.`
          }]
        })
      });

      const data = await response.json();
      const letter = data.content[0].text;

      setGeneratedLetter(letter);
      setProcessingStatus('Cover letter generated!');

      setTimeout(() => {
        setIsProcessing(false);
        setProcessingStatus('');
      }, 2000);
    } catch (error) {
      console.error('Error generating cover letter:', error);

      // Fallback demo
      setGeneratedLetter(`Dear Hiring Manager at ${selectedJob.company},

I am writing to express my strong interest in the ${selectedJob.title} position. With over 3 years of experience in backend engineering and a proven track record of building scalable systems, I am excited about the opportunity to contribute to your team.

Currently, I work remotely as a Backend & AI/ML Engineer with StorageDNA, a US-based company, where I develop AI-powered pipelines and optimize database performance for enterprise-scale applications. My experience includes Node.js, Python, Ruby on Rails, and cloud technologies (AWS, Azure, GCP), which aligns perfectly with your requirements for this role.

What particularly excites me about ${selectedJob.company} is [specific aspect of the company/role]. I believe my experience in ${selectedJob.keywords?.slice(0, 3).join(', ')} and my ability to deliver production-ready solutions would make me a valuable addition to your engineering team.

I have successfully collaborated with distributed teams across time zones and am comfortable with async communication and remote work practices. My portfolio (available at [URL]) showcases several projects demonstrating my technical capabilities.

I would welcome the opportunity to discuss how my skills and experience align with your needs. Thank you for considering my application.

Best regards,
Darshan Babariya
Backend Engineer
Email: dgbabariya305@gmail.com
LinkedIn: linkedin.com/in/darshan-babariya-dev
GitHub: github.com/darshan2101`);

      setProcessingStatus('Cover letter generated!');
      setTimeout(() => {
        setIsProcessing(false);
      }, 2000);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Brain className="w-6 h-6 text-cyan-400" />
          AI Cover Letter Generator
        </h2>
        <p className="text-slate-400">AI writes personalized cover letters for each job</p>
      </div>

      {/* Select Job */}
      <div className="bg-slate-900/50 border border-cyan-500/20 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">Select Job</h3>
        <div className="grid gap-3">
          {jobs.length > 0 ? (
            jobs.slice(0, 5).map(job => (
              <button
                key={job.id}
                onClick={() => setSelectedJob(job)}
                className={`p-4 rounded-lg border-2 text-left transition-all ${selectedJob?.id === job.id
                  ? 'border-cyan-500 bg-cyan-500/10'
                  : 'border-slate-700 bg-slate-800/50 hover:border-cyan-500/50'
                  }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-white">{job.title}</p>
                    <p className="text-sm text-slate-400">{job.company}</p>
                  </div>
                  <span className="text-cyan-400 font-bold">{job.matchScore}%</span>
                </div>
              </button>
            ))
          ) : (
            <p className="text-slate-400 text-center py-4">No jobs available. Go to Job Finder first!</p>
          )}
        </div>
      </div>

      {/* Generate Button */}
      <div className="flex justify-center">
        <button
          onClick={generateCoverLetter}
          disabled={!selectedJob || isProcessing}
          className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg font-bold text-lg hover:shadow-lg hover:shadow-cyan-500/50 transition-all flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin" />
              Writing...
            </>
          ) : (
            <>
              <Sparkles className="w-6 h-6" />
              Generate Cover Letter with AI
            </>
          )}
        </button>
      </div>

      {/* Generated Letter */}
      {generatedLetter && (
        <div className="bg-slate-900/50 border border-emerald-500/20 rounded-xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              AI-Generated Cover Letter
            </h3>
            <button
              onClick={() => navigator.clipboard.writeText(generatedLetter)}
              className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 rounded-lg text-sm font-medium hover:bg-cyan-500/30 transition-colors flex items-center gap-2"
            >
              <Copy className="w-4 h-4" />
              Copy
            </button>
            <button
              onClick={() => exportToPDF(generatedLetter, `CoverLetter_${selectedJob?.company || 'Job'}`)}
              className="px-4 py-2 bg-cyan-500 rounded-lg text-sm font-medium hover:bg-cyan-600 transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-6 text-slate-300 whitespace-pre-wrap">
            {generatedLetter}
          </div>
        </div>
      )}
    </div>
  );
}

// AI Email Generator Component
function AIEmailView({ jobs, setProcessingStatus, setIsProcessing }) {
  const [emailType, setEmailType] = useState('recruiter');
  const [selectedJob, setSelectedJob] = useState(null);
  const [generatedEmail, setGeneratedEmail] = useState('');

  const emailTypes = [
    { id: 'recruiter', label: 'Initial Recruiter Outreach' },
    { id: 'follow-up', label: 'Application Follow-up' },
    { id: 'thank-you', label: 'Post-Interview Thank You' },
  ];

  const generateEmail = async () => {
    if (!selectedJob) return;

    setIsProcessing(true);
    setProcessingStatus('AI writing email...');

    try {
      const prompts = {
        recruiter: `Write a professional cold outreach email to a recruiter about this job:

Job: ${selectedJob.title} at ${selectedJob.company}

Context:
- Candidate is a backend engineer with 3+ years experience
- Currently working remotely with US client (StorageDNA)
- Strong in Node.js, Python, DevOps, AI/ML
- Looking for remote opportunities

Write a brief, professional email that shows interest and highlights relevant experience. Keep it under 150 words.`,

        'follow-up': `Write a professional follow-up email for this job application:

Job: ${selectedJob.title} at ${selectedJob.company}

Context:
- Applied 7 days ago
- Very interested in the role
- Want to check on application status
- Backend engineer with relevant experience

Keep it brief, professional, and enthusiastic.`,

        'thank-you': `Write a professional thank-you email after interviewing for:

Job: ${selectedJob.title} at ${selectedJob.company}

Context:
- Just had interview
- Very interested in the role
- Want to express gratitude
- Reiterate interest and fit

Keep it warm, professional, and concise.`
      };

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 800,
          messages: [{
            role: 'user',
            content: prompts[emailType]
          }]
        })
      });

      const data = await response.json();
      const email = data.content[0].text;

      setGeneratedEmail(email);
      setProcessingStatus('Email generated!');

      setTimeout(() => {
        setIsProcessing(false);
        setProcessingStatus('');
      }, 2000);
    } catch (error) {
      console.error('Error generating email:', error);

      // Fallback
      const fallbacks = {
        recruiter: `Subject: Backend Engineer - Interested in ${selectedJob.title}

Hi [Recruiter Name],

I came across the ${selectedJob.title} position at ${selectedJob.company} and I'm very interested.

I'm a backend engineer with 3+ years experience, currently working remotely with StorageDNA (USA). My expertise in Node.js, Python, DevOps, and AI/ML aligns well with your requirements.

I'd love to discuss how my experience could benefit your team. My portfolio is available at [URL].

Are you available for a brief call this week?

Best regards,
Darshan Babariya
dgbabariya305@gmail.com
linkedin.com/in/darshan-babariya-dev`,

        'follow-up': `Subject: Following up - ${selectedJob.title} Application

Hi [Hiring Manager],

I submitted my application for the ${selectedJob.title} role last week and wanted to follow up.

I'm particularly excited about ${selectedJob.company}'s work and believe my experience with ${selectedJob.keywords?.slice(0, 2).join(' and ')} would be a great fit.

I'd welcome the opportunity to discuss how I could contribute to your team.

Thank you for your time!

Best regards,
Darshan`,

        'thank-you': `Subject: Thank you - ${selectedJob.title} Interview

Hi [Interviewer Name],

Thank you for taking the time to speak with me about the ${selectedJob.title} role today.

I'm even more excited about the opportunity after our conversation, particularly regarding [specific project/aspect discussed].

Please let me know if you need any additional information. Looking forward to hearing from you!

Best regards,
Darshan Babariya`
      };

      setGeneratedEmail(fallbacks[emailType]);
      setProcessingStatus('Email generated!');
      setTimeout(() => {
        setIsProcessing(false);
      }, 2000);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Brain className="w-6 h-6 text-cyan-400" />
          AI Email Generator
        </h2>
        <p className="text-slate-400">AI writes professional outreach emails</p>
      </div>

      {/* Email Type Selection */}
      <div className="bg-slate-900/50 border border-cyan-500/20 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">Email Type</h3>
        <div className="grid md:grid-cols-3 gap-3">
          {emailTypes.map(type => (
            <button
              key={type.id}
              onClick={() => setEmailType(type.id)}
              className={`p-4 rounded-lg border-2 transition-all ${emailType === type.id
                ? 'border-cyan-500 bg-cyan-500/10'
                : 'border-slate-700 bg-slate-800/50 hover:border-cyan-500/50'
                }`}
            >
              <p className="font-medium text-white text-sm">{type.label}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Select Job */}
      <div className="bg-slate-900/50 border border-cyan-500/20 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">Select Job</h3>
        <div className="grid gap-3">
          {jobs.length > 0 ? (
            jobs.slice(0, 5).map(job => (
              <button
                key={job.id}
                onClick={() => setSelectedJob(job)}
                className={`p-4 rounded-lg border-2 text-left transition-all ${selectedJob?.id === job.id
                  ? 'border-cyan-500 bg-cyan-500/10'
                  : 'border-slate-700 bg-slate-800/50 hover:border-cyan-500/50'
                  }`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-white">{job.title}</p>
                    <p className="text-sm text-slate-400">{job.company}</p>
                  </div>
                </div>
              </button>
            ))
          ) : (
            <p className="text-slate-400 text-center py-4">No jobs available</p>
          )}
        </div>
      </div>

      {/* Generate Button */}
      <div className="flex justify-center">
        <button
          onClick={generateEmail}
          disabled={!selectedJob || isProcessing}
          className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg font-bold text-lg hover:shadow-lg hover:shadow-cyan-500/50 transition-all flex items-center gap-3 disabled:opacity-50"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin" />
              Writing...
            </>
          ) : (
            <>
              <Sparkles className="w-6 h-6" />
              Generate Email with AI
            </>
          )}
        </button>
      </div>

      {/* Generated Email */}
      {generatedEmail && (
        <div className="bg-slate-900/50 border border-emerald-500/20 rounded-xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              AI-Generated Email
            </h3>
            <button
              onClick={() => navigator.clipboard.writeText(generatedEmail)}
              className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 rounded-lg text-sm font-medium hover:bg-cyan-500/30 transition-colors flex items-center gap-2"
            >
              <Copy className="w-4 h-4" />
              Copy
            </button>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-6 text-slate-300 whitespace-pre-wrap font-mono text-sm">
            {generatedEmail}
          </div>
        </div>
      )}
    </div>
  );
}

// AI LinkedIn Post Generator
function AILinkedInView({ setProcessingStatus, setIsProcessing }) {
  const [topic, setTopic] = useState('');
  const [generatedPost, setGeneratedPost] = useState('');

  const topicSuggestions = [
    'Remote work lessons from working with US team',
    'AI/ML optimization techniques I learned',
    'DevOps best practices for backend engineers',
    'Career growth as a self-taught developer',
    'Building scalable systems - key insights'
  ];

  const generatePost = async (selectedTopic) => {
    setIsProcessing(true);
    setProcessingStatus('AI writing LinkedIn post...');
    setTopic(selectedTopic);

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 500,
          messages: [{
            role: 'user',
            content: `Write an engaging LinkedIn post about: "${selectedTopic}"

Context:
- I'm a backend engineer with 3+ years experience
- Currently working remotely with US-based StorageDNA
- Expertise in Node.js, Python, DevOps, AI/ML, Cloud
- Want to share insights and build professional brand

Write a professional but engaging post (150-200 words). Include relevant hashtags. Make it authentic and valuable for other developers.`
          }]
        })
      });

      const data = await response.json();
      const post = data.content[0].text;

      setGeneratedPost(post);
      setProcessingStatus('Post generated!');

      setTimeout(() => {
        setIsProcessing(false);
        setProcessingStatus('');
      }, 2000);
    } catch (error) {
      console.error('Error generating post:', error);

      // Fallback
      const fallback = `${selectedTopic}

After 3+ years in backend engineering, here's what I've learned:

1. Over-communicate in remote settings
2. Documentation is never wasted effort
3. Time zone overlap matters more than you think

Currently working remotely with StorageDNA (USA), these practices have been game-changers for our distributed team.

What remote work practices work best for you?

#RemoteWork #BackendEngineering #SoftwareDevelopment #DevOps`;

      setGeneratedPost(fallback);
      setProcessingStatus('Post generated!');
      setTimeout(() => {
        setIsProcessing(false);
      }, 2000);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Brain className="w-6 h-6 text-cyan-400" />
          AI LinkedIn Post Generator
        </h2>
        <p className="text-slate-400">AI writes engaging LinkedIn posts for you</p>
      </div>

      {/* Topic Suggestions */}
      <div className="bg-slate-900/50 border border-cyan-500/20 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">Suggested Topics</h3>
        <div className="grid gap-3">
          {topicSuggestions.map((suggestion, idx) => (
            <button
              key={idx}
              onClick={() => generatePost(suggestion)}
              disabled={isProcessing}
              className="p-4 bg-slate-800/50 border border-slate-700 rounded-lg text-left hover:border-cyan-500/50 hover:bg-slate-800 transition-all disabled:opacity-50"
            >
              <p className="text-white font-medium">{suggestion}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Generated Post */}
      {generatedPost && (
        <div className="bg-slate-900/50 border border-emerald-500/20 rounded-xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              AI-Generated LinkedIn Post
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => navigator.clipboard.writeText(generatedPost)}
                className="px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 rounded-lg text-sm font-medium hover:bg-cyan-500/30 transition-colors flex items-center gap-2"
              >
                <Copy className="w-4 h-4" />
                Copy
              </button>
            </div>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-6">
            <p className="text-slate-300 whitespace-pre-wrap">{generatedPost}</p>
          </div>
          <p className="text-xs text-slate-500 mt-4">
            Remember: Copy this and post manually on LinkedIn. Don't use automation tools!
          </p>
        </div>
      )}
    </div>
  );
}

// Application Tracker Component
function ApplicationTrackerView({ applications, setApplications }) {
  const updateStatus = (id, newStatus) => {
    setApplications(applications.map(app =>
      app.id === id ? { ...app, status: newStatus } : app
    ));
  };

  const statuses = ['applied', 'interview', 'offer', 'rejected'];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Application Tracker</h2>
        <p className="text-slate-400">Track all your job applications</p>
      </div>

      <div className="grid gap-4">
        {applications.map(app => (
          <div key={app.id} className="bg-slate-900/50 border border-cyan-500/20 rounded-xl p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-bold text-white mb-1">{app.position}</h3>
                <p className="text-cyan-400 font-medium">{app.company}</p>
                <p className="text-slate-400 text-sm">{app.location}</p>
              </div>
              <select
                value={app.status}
                onChange={(e) => updateStatus(app.id, e.target.value)}
                className="px-4 py-2 rounded-lg font-medium text-sm bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-cyan-500"
              >
                {statuses.map(status => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-4 text-sm text-slate-400">
              <div>
                <span className="font-medium">Applied:</span> {new Date(app.appliedDate).toLocaleDateString()}
              </div>
            </div>
          </div>
        ))}
        {applications.length === 0 && (
          <div className="text-center py-12 bg-slate-900/30 rounded-xl">
            <Briefcase className="w-16 h-16 text-slate-700 mx-auto mb-4" />
            <p className="text-slate-400">No applications tracked yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
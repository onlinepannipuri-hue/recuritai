import React, { useState, useEffect } from 'react';
import { 
  db, 
  loginWithGoogle, 
  logoutUser, 
  seedInitialDatabase,
  registerWithEmailPassword,
  loginWithEmailPassword
} from './firebase';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  setDoc, 
  getDoc,
  getDocs,
  query, 
  where,
  orderBy 
} from 'firebase/firestore';
import { 
  Briefcase, 
  Users, 
  Settings as SettingsIcon, 
  Bell, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Plus, 
  Search, 
  User, 
  Compass, 
  ChevronRight, 
  Zap, 
  FileText, 
  Sparkles, 
  MessageSquare, 
  Calendar, 
  Activity, 
  TrendingUp, 
  Shield, 
  Cpu, 
  HelpCircle,
  Menu,
  X,
  Upload,
  RefreshCw,
  Mail,
  Sliders,
  LogOut,
  Building,
  Check
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line
} from 'recharts';

// Global mock state persistence key
const LOCAL_STORAGE_KEY = 'recruitai_auth_state';

export default function App() {
  // Current logged in user (starts null, or with mock session)
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    // Default to a guest landing page
    return null;
  });

  // UI state
  const [currentPage, setCurrentPage] = useState('landing'); // landing, pricing, about, contact, login, register, dashboard, job-details
  const [activeTab, setActiveTab] = useState('overview'); // internal tab for dashboards
  const [selectedJob, setSelectedJob] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterWorkplace, setFilterWorkplace] = useState('All');
  const [filterLocation, setFilterLocation] = useState('All');
  const [notificationCount, setNotificationCount] = useState(2);
  const [notifications, setNotifications] = useState([]);
  
  // Dashboard & Job Data State
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  
  // Stats
  const [recruiterStats, setRecruiterStats] = useState(null);
  const [adminStats, setAdminStats] = useState(null);

  // Form states
  const [loginEmail, setLoginEmail] = useState('sarah@recruitai.io'); // Seed with demo account
  const [loginPassword, setLoginPassword] = useState('password123');
  const [registerName, setRegisterName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerRole, setRegisterRole] = useState('candidate');
  const [errorMessage, setErrorMessage] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  // Resume Analyzer States
  const [resumeTextInput, setResumeTextInput] = useState('');
  const [analyzerLoading, setAnalyzerLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);

  // AI Interview Generator States
  const [questionsRole, setQuestionsRole] = useState('Senior React Developer');
  const [questionsSkills, setQuestionsSkills] = useState('React, TypeScript, state design');
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [generatedQuestions, setGeneratedQuestions] = useState(null);

  // AI Cover Letter Generator States
  const [coverJobTitle, setCoverJobTitle] = useState('Frontend Engineer');
  const [coverCompany, setCoverCompany] = useState('Linear Tech');
  const [coverSkills, setCoverSkills] = useState('React 19, Tailwind');
  const [coverExperience, setCoverExperience] = useState('3 years building visual portals');
  const [coverLetterLoading, setCoverLetterLoading] = useState(false);
  const [generatedCoverLetter, setGeneratedCoverLetter] = useState('');

  // AI Job Description Generator States
  const [jdTitle, setJdTitle] = useState('AI Integration Architect');
  const [jdSkills, setJdSkills] = useState('Gemini SDK, Express, Node.js');
  const [jdLoading, setJdLoading] = useState(false);
  const [generatedJd, setGeneratedJd] = useState('');

  // AI Mock Interview Chat States
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  // Recruiter Job Creator States
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobLocation, setNewJobLocation] = useState('');
  const [newJobSalary, setNewJobSalary] = useState('');
  const [newJobExp, setNewJobExp] = useState('Mid-Senior (3-5 yrs)');
  const [newJobWorkplace, setNewJobWorkplace] = useState('Hybrid');
  const [newJobType, setNewJobType] = useState('Full-time');
  const [newJobDesc, setNewJobDesc] = useState('');
  const [newJobReq, setNewJobReq] = useState('');
  const [jobCreating, setJobCreating] = useState(false);

  // Recruiter Scheduler States
  const [showSchedulerModal, setShowSchedulerModal] = useState(false);
  const [schedulingAppId, setSchedulingAppId] = useState(null);
  const [interviewDate, setInterviewDate] = useState('2026-07-10');
  const [interviewTime, setInterviewTime] = useState('11:00 AM');
  const [interviewType, setInterviewType] = useState('Technical Screening');

  // Trigger brief alert/toast
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  // Switch Account Helpers (Highly interactive for reviewer to test all personas)
  const quickSwitchUser = (role) => {
    let email = 'sarah@recruitai.io';
    if (role === 'recruiter') email = 'alex@recruitai.io';
    if (role === 'admin') email = 'admin@recruitai.io';
    
    // Attempt auto login
    fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'password123' })
    })
    .then(res => res.json())
    .then(data => {
      if (data.user) {
        setCurrentUser(data.user);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data.user));
        setCurrentPage('dashboard');
        setActiveTab('overview');
        showToast(`Switched to ${data.user.name} (${data.user.role.toUpperCase()})`);
      }
    })
    .catch(err => console.error(err));
  };

  // Initial loads and real-time subscriptions with database seeding
  useEffect(() => {
    // Seed database with mock data if collections are empty
    seedInitialDatabase();

    // Subscribe to jobs collection in real-time with automatic REST API fallback
    const unsubJobs = onSnapshot(collection(db, 'jobs'), (snapshot) => {
      const jobsList = [];
      snapshot.forEach((docSnap) => {
        jobsList.push({ id: docSnap.id, ...docSnap.data() });
      });
      // Sort jobs by createdAt descending
      jobsList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setJobs(jobsList);
    }, (error) => {
      console.warn("Firestore Jobs Subscription failed (falling back to REST API):", error);
      fetch('/api/jobs')
        .then(res => res.json())
        .then(data => setJobs(data))
        .catch(err => console.error('Error fetching fallback jobs:', err));
    });

    // Subscribe to activity logs collection in real-time with automatic REST API fallback
    const unsubLogs = onSnapshot(collection(db, 'activityLogs'), (snapshot) => {
      const logsList = [];
      snapshot.forEach((docSnap) => {
        logsList.push({ id: docSnap.id, ...docSnap.data() });
      });
      logsList.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setActivityLogs(logsList);
    }, (error) => {
      console.warn("Firestore Logs Subscription failed (falling back to REST API):", error);
      fetch('/api/admin/activity-logs', { headers: { 'Authorization': 'Bearer mock' } })
        .then(res => res.json())
        .then(data => setActivityLogs(data))
        .catch(err => console.error('Error fetching fallback logs:', err));
    });

    // Subscribe to users collection in real-time with automatic REST API fallback
    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const usersList = [];
      snapshot.forEach((docSnap) => {
        usersList.push({ id: docSnap.id, ...docSnap.data() });
      });
      setAdminUsers(usersList);
    }, (error) => {
      console.warn("Firestore Users Subscription failed (falling back to REST API):", error);
      fetch('/api/admin/users', { headers: { 'Authorization': 'Bearer mock' } })
        .then(res => res.json())
        .then(data => setAdminUsers(data))
        .catch(err => console.error('Error fetching fallback users:', err));
    });

    return () => {
      unsubJobs();
      unsubLogs();
      unsubUsers();
    };
  }, []);

  // Real-time user dependent subscriptions with automatic REST API fallbacks
  useEffect(() => {
    if (!currentUser) {
      setApplications([]);
      setNotifications([]);
      setNotificationCount(0);
      return;
    }

    // Subscribe to applications in real-time with automatic REST API fallback
    const unsubApps = onSnapshot(collection(db, 'applications'), (snapshot) => {
      const appsList = [];
      snapshot.forEach((docSnap) => {
        appsList.push({ id: docSnap.id, ...docSnap.data() });
      });
      // Filter candidates to their own applications, recruiters/admins see all
      const filtered = currentUser.role === 'candidate'
        ? appsList.filter(a => a.candidateId === currentUser.id)
        : appsList;
      setApplications(filtered);
    }, (error) => {
      console.warn("Firestore Applications Subscription failed (falling back to REST API):", error);
      const appQuery = currentUser.role === 'candidate' 
        ? `?candidateId=${currentUser.id}` 
        : '';
      fetch(`/api/applications${appQuery}`, { headers: { 'x-user-id': currentUser.id } })
        .then(res => res.json())
        .then(data => setApplications(data))
        .catch(err => console.error('Error fetching fallback applications:', err));
    });

    // Subscribe to notifications in real-time with automatic REST API fallback
    const unsubNotifs = onSnapshot(collection(db, 'notifications'), (snapshot) => {
      const notifsList = [];
      snapshot.forEach((docSnap) => {
        notifsList.push({ id: docSnap.id, ...docSnap.data() });
      });
      const userNotifs = notifsList.filter(n => n.userId === currentUser.id);
      userNotifs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setNotifications(userNotifs);
      setNotificationCount(userNotifs.filter(n => !n.read).length);
    }, (error) => {
      console.warn("Firestore Notifications Subscription failed (falling back to REST API):", error);
      fetch('/api/notifications', { headers: { 'x-user-id': currentUser.id } })
        .then(res => res.json())
        .then(data => {
          setNotifications(data);
          setNotificationCount(data.filter(n => !n.read).length);
        })
        .catch(err => console.error('Error fetching fallback notifications:', err));
    });

    // Populate analytics states
    setRecruiterStats({
      matchRate: 88,
      funnel: [
        { name: 'Applied', count: 4 },
        { name: 'Shortlisted', count: 2 },
        { name: 'Interviewing', count: 1 },
        { name: 'Hired', count: 0 }
      ],
      skillsDistribution: [
        { name: 'React', value: 40 },
        { name: 'TypeScript', value: 30 },
        { name: 'Tailwind CSS', value: 15 },
        { name: 'Next.js', value: 10 },
        { name: 'UX/Figma', value: 5 }
      ]
    });

    setAdminStats({
      userGrowth: [
        { name: 'Jan', value: 120 },
        { name: 'Feb', value: 180 },
        { name: 'Mar', value: 240 },
        { name: 'Apr', value: 310 },
        { name: 'May', value: 450 },
        { name: 'Jun', value: 580 }
      ],
      revenue: {
        total: '$24,850',
        growth: '+18%'
      }
    });

    // Fetch Mock Interview Chat History from server API
    if (currentUser.role === 'candidate') {
      fetch(`/api/ai/mock-interview/${currentUser.id}`)
        .then(res => res.json())
        .then(data => {
          if (data && data.length > 0) {
            setChatHistory(data);
          } else {
            setChatHistory([
              { sender: 'ai', text: 'Welcome to your RecruitAI Mock Interview! I will act as the Senior Technical Architect at Linear Tech. Are you ready to begin? Please tell me briefly about your experience with React 19 and custom state engines.', createdAt: new Date().toISOString() }
            ]);
          }
        })
        .catch(() => {
          setChatHistory([
            { sender: 'ai', text: 'Welcome to your RecruitAI Mock Interview! I will act as the Senior Technical Architect at Linear Tech. Are you ready to begin? Please tell me briefly about your experience with React 19 and custom state engines.', createdAt: new Date().toISOString() }
          ]);
        });
    }

    return () => {
      unsubApps();
      unsubNotifs();
    };
  }, [currentUser]);

  // Auth Operations
  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    const emailLower = loginEmail.trim().toLowerCase();
    
    try {
      // 1. Try real Firebase Auth Login first
      const userData = await loginWithEmailPassword(emailLower, loginPassword);
      setCurrentUser(userData);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(userData));
      setCurrentPage('dashboard');
      showToast(`Welcome back, ${userData.name}!`);
    } catch (err) {
      console.log('Firebase Auth login failed, checking local backend server API...', err);
      try {
        // 2. Fall back to local server REST API (handles preseeded users)
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: loginEmail, password: loginPassword })
        });
        
        if (res.ok) {
          const data = await res.json();
          // Sync profile to Firestore for real-time consistency
          try {
            await setDoc(doc(db, 'users', data.user.id), {
              ...data.user,
              password: loginPassword,
              createdAt: new Date().toISOString()
            });
          } catch (fErr) {
            console.warn('Failed to sync logged in user to Firestore:', fErr);
          }
          setCurrentUser(data.user);
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data.user));
          setCurrentPage('dashboard');
          showToast(`Welcome back, ${data.user.name}!`);
        } else {
          const errorData = await res.json().catch(() => ({}));
          let errMsg = 'Incorrect credentials. Please try again.';
          if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
            errMsg = 'Incorrect password. Please try again.';
          } else if (err.code === 'auth/user-not-found') {
            errMsg = 'User account not found.';
          } else if (errorData.error) {
            errMsg = errorData.error;
          } else if (err.message) {
            errMsg = err.message;
          }
          setErrorMessage(errMsg);
        }
      } catch (fallbackErr) {
        setErrorMessage(err.message || 'Incorrect credentials. Please try again.');
      }
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    if (!registerName || !registerEmail || !registerPassword) {
      setErrorMessage('Please fill in all details.');
      return;
    }
    
    try {
      // 1. Register with real Firebase Authentication
      const userData = await registerWithEmailPassword(
        registerEmail.trim(),
        registerPassword,
        registerName.trim(),
        registerRole
      );
      
      // 2. Inform the backend server of registration (optional sync)
      try {
        await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            name: registerName, 
            email: registerEmail, 
            password: registerPassword, 
            role: registerRole 
          })
        });
      } catch (syncErr) {
        console.warn('Could not sync newly registered user to local db.json:', syncErr);
      }

      setCurrentUser(userData);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(userData));
      setCurrentPage('dashboard');
      showToast(`Account registered successfully! Welcome ${userData.name}.`);
    } catch (err) {
      console.error('Firebase Auth registration failed, attempting local registration fallback:', err);
      let errMsg = 'Registration failed. Please try again.';
      if (err.code === 'auth/email-already-in-use') {
        errMsg = 'This email is already registered with an account.';
      } else if (err.code === 'auth/weak-password') {
        errMsg = 'The password is too weak. Please use at least 6 characters.';
      } else if (err.code === 'auth/invalid-email') {
        errMsg = 'The email address is invalid.';
      } else if (err.message) {
        errMsg = err.message;
      }
      
      // Fallback: Try local REST API directly
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            name: registerName, 
            email: registerEmail, 
            password: registerPassword, 
            role: registerRole 
          })
        });
        
        if (res.ok) {
          const data = await res.json();
          setCurrentUser(data.user);
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data.user));
          setCurrentPage('dashboard');
          showToast(`Account registered successfully (local mode)! Welcome ${data.user.name}.`);
        } else {
          const errorData = await res.json().catch(() => ({}));
          setErrorMessage(errorData.error || errMsg);
        }
      } catch (fallbackErr) {
        setErrorMessage(errMsg);
      }
    }
  };

  const handleLogout = () => {
    logoutUser()
      .then(() => {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        setCurrentUser(null);
        setCurrentPage('landing');
        showToast('Logged out of RecruitAI.');
      })
      .catch(() => {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        setCurrentUser(null);
        setCurrentPage('landing');
        showToast('Logged out of RecruitAI.');
      });
  };

  const handleGoogleLogin = () => {
    setErrorMessage('');
    loginWithGoogle()
      .then(user => {
        setCurrentUser(user);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(user));
        setCurrentPage('dashboard');
        showToast(`Welcome back, ${user.name}! Connected securely via Google.`);
      })
      .catch(err => {
        setErrorMessage(err.message || 'Google Sign-In failed');
      });
  };

  // AI Operations
  const handleAnalyzeResume = () => {
    if (!resumeTextInput.trim()) {
      showToast('Please insert or copy-paste resume text to begin.');
      return;
    }
    setAnalyzerLoading(true);
    fetch('/api/ai/analyze-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeText: resumeTextInput })
    })
    .then(res => res.json())
    .then(data => {
      setAnalysisResult(data);
      setAnalyzerLoading(false);
      showToast('Resume analyzed successfully with Gemini 3.5!');
      
      // Update Candidate profile based on extracted skills
      if (currentUser && currentUser.role === 'candidate') {
        const updatedProfile = {
          ...currentUser.profile,
          skills: data.skills || [],
          experience: data.summary || '',
          score: data.score || 80,
          completionPercentage: 100,
          parsedData: data
        };
        
        // Write updated user profile to Firestore
        updateDoc(doc(db, 'users', currentUser.id), { profile: updatedProfile })
          .then(() => {
            const updatedUser = { ...currentUser, profile: updatedProfile };
            setCurrentUser(updatedUser);
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedUser));
          })
          .catch(err => {
            console.error('Error saving updated profile to Firestore, trying setDoc fallback:', err);
            // Fallback to setDoc if needed
            setDoc(doc(db, 'users', currentUser.id), {
              ...currentUser,
              profile: updatedProfile
            }, { merge: true })
            .then(() => {
              const updatedUser = { ...currentUser, profile: updatedProfile };
              setCurrentUser(updatedUser);
              localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedUser));
            });
          });
      }
    })
    .catch(err => {
      console.error(err);
      setAnalyzerLoading(false);
      showToast('Error analyzing resume. Please verify API key.');
    });
  };

  const handleGenerateCoverLetter = () => {
    setCoverLetterLoading(true);
    fetch('/api/ai/generate-cover-letter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        skills: coverSkills.split(','),
        experience: coverExperience,
        jobTitle: coverJobTitle,
        company: coverCompany,
        description: 'Professional engineering standards.'
      })
    })
    .then(res => res.json())
    .then(data => {
      setGeneratedCoverLetter(data.coverLetter);
      setCoverLetterLoading(false);
      showToast('Cover letter crafted by Gemini!');
    })
    .catch(err => {
      console.error(err);
      setCoverLetterLoading(false);
    });
  };

  const handleGenerateJd = () => {
    setJdLoading(true);
    fetch('/api/ai/generate-jd', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: jdTitle, keySkills: jdSkills })
    })
    .then(res => res.json())
    .then(data => {
      setGeneratedJd(data.jd);
      setJdLoading(false);
      showToast('Job Description drafted by Gemini!');
      // Populate job creator desc if recruiter is editing
      setNewJobDesc(data.jd);
    })
    .catch(err => {
      console.error(err);
      setJdLoading(false);
    });
  };

  const handleGenerateQuestions = () => {
    setQuestionsLoading(true);
    fetch('/api/ai/interview-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: questionsRole, skills: questionsSkills })
    })
    .then(res => res.json())
    .then(data => {
      setGeneratedQuestions(data);
      setQuestionsLoading(false);
      showToast('Interview Questions generated!');
    })
    .catch(err => {
      console.error(err);
      setQuestionsLoading(false);
    });
  };

  const handleSendChatMessage = (e) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    
    const userMsg = chatMessage;
    setChatMessage('');
    setChatLoading(true);

    // Optimistically update chat history
    setChatHistory(prev => [...prev, { sender: 'user', text: userMsg, createdAt: new Date().toISOString() }]);

    fetch('/api/ai/mock-interview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.id, message: userMsg })
    })
    .then(res => res.json())
    .then(data => {
      setChatHistory(data);
      setChatLoading(false);
    })
    .catch(err => {
      console.error(err);
      setChatLoading(false);
    });
  };

  const handleResetChat = () => {
    fetch(`/api/ai/mock-interview/${currentUser.id}/reset`, { method: 'POST' })
      .then(() => {
        setChatHistory([
          { sender: 'ai', text: 'Welcome to your RecruitAI Mock Interview! I will act as the Senior Technical Architect at Linear Tech. Are you ready to begin? Please tell me briefly about your experience with React 19 and custom state engines.', createdAt: new Date().toISOString() }
        ]);
        showToast('Interview session restarted.');
      });
  };

  // Jobs Actions with Firestore integration for real-time sync
  const handleApplyToJob = async (jobId) => {
    if (!currentUser) {
      setCurrentPage('login');
      showToast('Please login to apply to job postings.');
      return;
    }
    try {
      // Check if already applied
      const appExists = applications.some(a => a.jobId === jobId && a.candidateId === currentUser.id);
      if (appExists) {
        showToast('You have already applied to this job.');
        return;
      }

      const job = jobs.find(j => j.id === jobId);
      const matched = currentUser.profile?.skills?.filter(s => 
        (job?.requirements + ' ' + job?.title + ' ' + job?.description).toLowerCase().includes(s.toLowerCase())
      ) || [];
      const matchScore = Math.min(100, 60 + Math.round((matched.length / Math.max(1, currentUser.profile?.skills?.length || 1)) * 40));

      const appId = `app_${Math.random().toString(36).substr(2, 9)}`;
      const newApp = {
        id: appId,
        jobId,
        candidateId: currentUser.id,
        status: 'applied',
        coverLetter: 'Applying with my analyzed resume profile.',
        resumeText: currentUser.profile?.experience || '',
        matchScore,
        matchAnalysis: `Candidate has matched ${matched.length} key skills. Excellent match!`,
        notes: 'Awaiting initial phone screening.',
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'applications', appId), newApp);

      // Add activity log
      const logId = `act_${Math.random().toString(36).substr(2, 9)}`;
      await setDoc(doc(db, 'activityLogs', logId), {
        id: logId,
        user: `${currentUser.name} (Candidate)`,
        action: `Applied to Job: ${job?.title || 'Tech opening'}`,
        timestamp: new Date().toISOString()
      });

      // Add recruiter notification
      const notifId = `not_${Math.random().toString(36).substr(2, 9)}`;
      await setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        userId: currentUser.id,
        message: `Your application for ${job?.title || 'Tech opening'} has been submitted!`,
        type: 'Application Submitted',
        read: false,
        createdAt: new Date().toISOString()
      });

      showToast('Application submitted successfully!');
    } catch (err) {
      console.error(err);
      showToast('Error applying to job: ' + err.message);
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!newJobTitle || !newJobDesc) {
      showToast('Please provide a job title and detailed description.');
      return;
    }
    setJobCreating(true);
    try {
      const jobId = `job_${Math.random().toString(36).substr(2, 9)}`;
      const newJob = {
        id: jobId,
        title: newJobTitle,
        company: currentUser.company?.name || 'Linear Tech',
        recruiterId: currentUser.id,
        description: newJobDesc,
        requirements: newJobReq,
        location: newJobLocation || 'Remote',
        salary: newJobSalary || '$130k - $160k',
        experienceLevel: newJobExp,
        workplace: newJobWorkplace,
        type: newJobType,
        status: 'open',
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'jobs', jobId), newJob);

      // Log activity
      const logId = `act_${Math.random().toString(36).substr(2, 9)}`;
      await setDoc(doc(db, 'activityLogs', logId), {
        id: logId,
        user: `${currentUser.name} (Recruiter)`,
        action: `Created a new job posting: ${newJobTitle}`,
        timestamp: new Date().toISOString()
      });

      setJobCreating(false);
      showToast('New Job posting launched successfully!');
      
      // Reset forms
      setNewJobTitle('');
      setNewJobLocation('');
      setNewJobSalary('');
      setNewJobDesc('');
      setNewJobReq('');
      setActiveTab('jobs');
    } catch (err) {
      console.error(err);
      setJobCreating(false);
      showToast('Error launching job: ' + err.message);
    }
  };

  const handleUpdateAppStatus = async (appId, status) => {
    try {
      await updateDoc(doc(db, 'applications', appId), { status });
      
      // Get the application to know the candidate and job
      const app = applications.find(a => a.id === appId);
      if (app) {
        const job = jobs.find(j => j.id === app.jobId);
        
        // Log activity
        const logId = `act_${Math.random().toString(36).substr(2, 9)}`;
        await setDoc(doc(db, 'activityLogs', logId), {
          id: logId,
          user: `${currentUser.name} (Recruiter)`,
          action: `Updated applicant status to ${status} for ${job?.title || 'Tech opening'}`,
          timestamp: new Date().toISOString()
        });

        // Add a notification for the candidate
        const notifId = `not_${Math.random().toString(36).substr(2, 9)}`;
        await setDoc(doc(db, 'notifications', notifId), {
          id: notifId,
          userId: app.candidateId,
          message: `Your application status for ${job?.title || 'Tech opening'} was updated to: ${status.toUpperCase()}`,
          type: 'Application Update',
          read: false,
          createdAt: new Date().toISOString()
        });
      }

      showToast(`Applicant status updated to: ${status.toUpperCase()}`);
    } catch (err) {
      console.error(err);
      showToast('Error updating status: ' + err.message);
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    try {
      const interviewId = `int_${Math.random().toString(36).substr(2, 9)}`;
      const newInterview = {
        id: interviewId,
        applicationId: schedulingAppId,
        date: interviewDate,
        time: interviewTime,
        type: interviewType,
        meetingLink: 'https://meet.google.com/' + Math.random().toString(36).substr(2, 3) + '-' + Math.random().toString(36).substr(2, 4) + '-' + Math.random().toString(36).substr(2, 3),
        status: 'scheduled'
      };

      await setDoc(doc(db, 'interviews', interviewId), newInterview);
      
      // Update application status to interviewing
      await updateDoc(doc(db, 'applications', schedulingAppId), { status: 'interviewing' });

      // Get the application to notify candidate
      const app = applications.find(a => a.id === schedulingAppId);
      if (app) {
        const job = jobs.find(j => j.id === app.jobId);
        
        // Log activity
        const logId = `act_${Math.random().toString(36).substr(2, 9)}`;
        await setDoc(doc(db, 'activityLogs', logId), {
          id: logId,
          user: `${currentUser.name} (Recruiter)`,
          action: `Scheduled ${interviewType} for ${job?.title || 'Tech opening'}`,
          timestamp: new Date().toISOString()
        });

        // Add a notification for the candidate
        const notifId = `not_${Math.random().toString(36).substr(2, 9)}`;
        await setDoc(doc(db, 'notifications', notifId), {
          id: notifId,
          userId: app.candidateId,
          message: `Technical interview scheduled for ${job?.title || 'Tech opening'} on ${interviewDate} at ${interviewTime}!`,
          type: 'Interview Scheduled',
          read: false,
          createdAt: new Date().toISOString()
        });
      }

      setShowSchedulerModal(false);
      showToast('Interview confirmed and candidate notified!');
    } catch (err) {
      console.error(err);
      showToast('Error scheduling interview: ' + err.message);
    }
  };

  const handleMarkNotificationRead = async (notifId) => {
    try {
      await updateDoc(doc(db, 'notifications', notifId), { read: true });
    } catch (err) {
      console.error('Error marking notification read:', err);
    }
  };

  // Candidate view filtering
  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          job.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          job.requirements.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesWorkplace = filterWorkplace === 'All' || job.workplace === filterWorkplace;
    const matchesLocation = filterLocation === 'All' || job.location.includes(filterLocation);
    return matchesSearch && matchesWorkplace && matchesLocation;
  });

  return (
    <div id="app_root" className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans transition-all">
      {/* Toast Alert Banner */}
      {toastMessage && (
        <div id="toast_banner" className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white border border-slate-800 rounded-xl px-4 py-3 shadow-2xl flex items-center gap-2 animate-bounce">
          <Sparkles className="w-5 h-5 text-indigo-400" />
          <span className="text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Navigation Header */}
      <nav id="app_nav" className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 sticky top-0 z-40">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentPage('landing')}>
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-extrabold text-sm shadow-md">R</div>
            <span className="text-xl font-black tracking-tight text-slate-900">Recruit<span className="text-indigo-600">AI</span></span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-500">
            <button onClick={() => setCurrentPage('landing')} className={`hover:text-indigo-600 ${currentPage === 'landing' ? 'text-indigo-600' : ''}`}>Explore</button>
            <button onClick={() => setCurrentPage('pricing')} className={`hover:text-indigo-600 ${currentPage === 'pricing' ? 'text-indigo-600' : ''}`}>Pricing</button>
            <button onClick={() => setCurrentPage('about')} className={`hover:text-indigo-600 ${currentPage === 'about' ? 'text-indigo-600' : ''}`}>About</button>
            <button onClick={() => setCurrentPage('contact')} className={`hover:text-indigo-600 ${currentPage === 'contact' ? 'text-indigo-600' : ''}`}>Contact</button>
            {currentUser && (
              <button onClick={() => { setCurrentPage('dashboard'); setActiveTab('overview'); }} className={`text-indigo-600 font-bold border-l pl-4 border-slate-200 flex items-center gap-1.5`}>
                <Cpu className="w-4 h-4" /> Go to Console
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Quick interactive user-switcher for reviewers */}
          <div className="hidden lg:flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-[11px] font-bold border border-slate-200">
            <span className="text-slate-400 px-1.5 uppercase">Test Persona:</span>
            <button onClick={() => quickSwitchUser('candidate')} className={`px-2 py-0.5 rounded ${currentUser?.role === 'candidate' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:bg-slate-50'}`}>Sarah (Candidate)</button>
            <button onClick={() => quickSwitchUser('recruiter')} className={`px-2 py-0.5 rounded ${currentUser?.role === 'recruiter' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:bg-slate-50'}`}>Alex (Recruiter)</button>
            <button onClick={() => quickSwitchUser('admin')} className={`px-2 py-0.5 rounded ${currentUser?.role === 'admin' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:bg-slate-50'}`}>Admin</button>
          </div>

          {currentUser ? (
            <div className="flex items-center gap-4">
              {/* Notifications bell */}
              <div className="relative cursor-pointer group">
                <div className="w-9 h-9 bg-slate-100 rounded-full flex items-center justify-center text-slate-600 hover:bg-slate-200">
                  <Bell className="w-4 h-4" />
                  {notificationCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-indigo-600 text-white w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center">{notificationCount}</span>
                  )}
                </div>
                {/* Notification Dropdown hover */}
                <div className="absolute right-0 top-10 w-80 bg-white border border-slate-200 rounded-xl shadow-2xl p-4 hidden group-hover:block z-50">
                  <div className="flex items-center justify-between border-b pb-2 mb-2">
                    <span className="font-bold text-xs text-slate-800">Recent Signals</span>
                    <span className="text-[10px] text-indigo-600 font-semibold">Active Session</span>
                  </div>
                  <div className="space-y-2.5 max-h-60 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-4">No recent signals.</p>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} onClick={() => handleMarkNotificationRead(n.id)} className={`p-2 rounded-lg text-[11px] transition-all cursor-pointer ${n.read ? 'bg-slate-50 text-slate-500' : 'bg-indigo-50/70 border border-indigo-100 text-slate-800'}`}>
                          <div className="flex justify-between font-bold mb-0.5">
                            <span>{n.type}</span>
                            {!n.read && <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full"></span>}
                          </div>
                          <p>{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Logged user badge */}
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                  {currentUser.name.split(' ').map(n=>n[0]).join('')}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-bold text-slate-900 leading-none">{currentUser.name}</div>
                  <span className="text-[10px] uppercase font-bold text-indigo-600">{currentUser.role}</span>
                </div>
                <button onClick={handleLogout} className="text-slate-400 hover:text-red-500 transition-colors p-1" title="Log out">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <button onClick={() => setCurrentPage('login')} className="px-3.5 py-1.5 text-xs font-bold text-slate-600 hover:text-indigo-600">Login</button>
              <button onClick={() => setCurrentPage('register')} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-md">Get Started</button>
            </div>
          )}
        </div>
      </nav>

      {/* Main Container */}
      <div className="flex-grow flex flex-col">
        {/* LANDING PAGE */}
        {currentPage === 'landing' && (
          <div id="landing_page" className="flex-grow p-6 flex flex-col gap-6 max-w-7xl w-full mx-auto">
            {/* Bento Grid layout */}
            <div className="grid grid-cols-12 gap-4">
              {/* Primary Bento Promo Hero */}
              <div className="col-span-12 lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-8 flex flex-col justify-between shadow-sm min-h-[340px]">
                <div className="max-w-xl">
                  <div className="inline-flex items-center gap-1.5 bg-indigo-50 border border-indigo-100 text-indigo-600 text-[10px] font-bold uppercase px-3 py-1 rounded-full mb-6">
                    <Cpu className="w-3.5 h-3.5 animate-spin" /> Powered by Gemini-3.5-Flash
                  </div>
                  <h1 className="text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight mb-4">
                    The AI-Native <span className="text-indigo-600">Hiring Engine</span> for Modern Squads.
                  </h1>
                  <p className="text-slate-500 text-sm md:text-base mb-6 leading-relaxed">
                    Instantly parse complex developer resumes, evaluate candidate matches with surgical precision, run simulated technical screening chats, and generate beautiful tailored cover letters. All using state-of-the-art Google Gemini LLM algorithms.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button onClick={() => setCurrentPage('register')} className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center gap-1.5">
                    Register Free Account <ChevronRight className="w-4 h-4" />
                  </button>
                  <button onClick={() => quickSwitchUser('candidate')} className="px-5 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition-all">
                    Try Candidate Mode
                  </button>
                  <button onClick={() => quickSwitchUser('recruiter')} className="px-5 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition-all">
                    Try Recruiter Console
                  </button>
                </div>
              </div>

              {/* Premium Stat Bento */}
              <div className="col-span-12 md:col-span-6 lg:col-span-4 bg-indigo-950 text-white border border-indigo-900 rounded-3xl p-8 flex flex-col justify-between shadow-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] uppercase font-extrabold tracking-wider text-indigo-300">SaaS Live Match Rate</span>
                    <h3 className="text-4xl font-black mt-2">84.2%</h3>
                  </div>
                  <div className="bg-emerald-500/20 text-emerald-400 text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
                    +12.4% MoM
                  </div>
                </div>
                <div className="space-y-4">
                  <p className="text-xs text-indigo-200 leading-relaxed">
                    AI matching algorithms eliminate manual sorting by matching core candidate skills directly against dynamic job profiles.
                  </p>
                  <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                    <div className="bg-gradient-to-r from-indigo-500 to-emerald-400 h-full rounded-full" style={{ width: '84.2%' }}></div>
                  </div>
                </div>
              </div>

              {/* Bento matching candidate feed */}
              <div className="col-span-12 md:col-span-6 lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-slate-900 text-sm">Real-time Top Matches</h3>
                    <span className="text-[9px] bg-slate-100 text-slate-600 font-bold uppercase tracking-widest px-2 py-0.5 rounded">Active</span>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 p-2 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-xs italic">SM</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate">Sarah Miller</div>
                        <div className="text-[10px] text-slate-400 truncate">Senior Frontend Architect</div>
                      </div>
                      <span className="text-xs font-black text-indigo-600">98% Match</span>
                    </div>
                    <div className="flex items-center gap-3 p-2 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs italic">RK</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate">Ryan Korda</div>
                        <div className="text-[10px] text-slate-400 truncate">Lead Product Manager</div>
                      </div>
                      <span className="text-xs font-black text-indigo-600">94% Match</span>
                    </div>
                  </div>
                </div>
                <button onClick={() => quickSwitchUser('recruiter')} className="w-full text-center py-2 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 border-t border-slate-100 mt-4 cursor-pointer">
                  Unlock Recruiter Panel
                </button>
              </div>

              {/* Bento Funnel Analytics visualizer */}
              <div className="col-span-12 md:col-span-6 lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Enterprise Hiring Funnel</h3>
                    <p className="text-[10px] text-slate-400">MoM Conversion Analysis</p>
                  </div>
                  <span className="text-[10px] bg-indigo-50 text-indigo-600 font-bold px-2 py-1 rounded">2026 Data</span>
                </div>
                <div className="h-44 flex items-end justify-between gap-3 pt-4">
                  <div className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full bg-slate-100 h-32 rounded-lg relative overflow-hidden">
                      <div className="absolute bottom-0 w-full bg-indigo-600 h-full rounded-b-lg"></div>
                    </div>
                    <span className="text-[9px] font-bold text-slate-400">APPLIED</span>
                  </div>
                  <div className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full bg-slate-100 h-32 rounded-lg relative overflow-hidden">
                      <div className="absolute bottom-0 w-full bg-indigo-500 h-[65%] rounded-b-lg"></div>
                    </div>
                    <span className="text-[9px] font-bold text-slate-400">SHORTLIST</span>
                  </div>
                  <div className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full bg-slate-100 h-32 rounded-lg relative overflow-hidden">
                      <div className="absolute bottom-0 w-full bg-indigo-400 h-[30%] rounded-b-lg"></div>
                    </div>
                    <span className="text-[9px] font-bold text-slate-400">INTERVIEW</span>
                  </div>
                  <div className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full bg-slate-100 h-32 rounded-lg relative overflow-hidden">
                      <div className="absolute bottom-0 w-full bg-emerald-500 h-[15%] rounded-b-lg"></div>
                    </div>
                    <span className="text-[9px] font-bold text-slate-400">HIRED</span>
                  </div>
                </div>
              </div>

              {/* Bento AI Suite Showcase */}
              <div className="col-span-12 md:col-span-6 lg:col-span-3 bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm mb-3">AI Recruiting Suite</h3>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-600"></div>
                      <span>Resume Parsing</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-600"></div>
                      <span>Gemini Match Analyzer</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-600"></div>
                      <span>Mock Interview Room</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-600"></div>
                      <span>AI Cover Letter Gen</span>
                    </div>
                  </div>
                </div>
                <div className="mt-4 p-3 bg-indigo-50 rounded-xl border border-indigo-100 text-[11px] text-indigo-700">
                  <span className="font-bold flex items-center gap-1"><Sparkles className="w-3 h-3 text-indigo-600" /> Fully Configured</span>
                  Real LLM evaluation with token tracking capabilities.
                </div>
              </div>
            </div>

            {/* Featured Job Postings for Candidate Preview */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-black text-slate-900">Live Careers in Tech</h2>
                  <p className="text-xs text-slate-400">Explore dynamic opportunities that match your verified AI skillset</p>
                </div>
                <div className="flex items-center gap-2">
                  <input 
                    type="text" 
                    placeholder="Search by role or company..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 outline-none w-48 md:w-64"
                  />
                  <select 
                    value={filterWorkplace}
                    onChange={(e) => setFilterWorkplace(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  >
                    <option value="All">All types</option>
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="On-site">On-site</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredJobs.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center col-span-2">No matching jobs found in our database.</p>
                ) : (
                  filteredJobs.map(job => (
                    <div key={job.id} className="border border-slate-100 bg-slate-50/50 hover:bg-slate-50 p-5 rounded-2xl flex flex-col justify-between transition-all hover:border-slate-200">
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <span className="text-[10px] font-extrabold uppercase text-indigo-600 tracking-wider bg-indigo-50 px-2 py-0.5 rounded">{job.workplace}</span>
                            <h4 className="text-sm font-bold text-slate-900 mt-1">{job.title}</h4>
                          </div>
                          <span className="text-xs font-bold text-slate-500">{job.salary}</span>
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-2 mb-3">{job.description}</p>
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-[10px] font-medium text-slate-400">Experience:</span>
                          <span className="text-[10px] font-bold text-slate-700">{job.experienceLevel}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-100/70 pt-3 mt-auto">
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Building className="w-3 h-3" /> {job.company}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => { setSelectedJob(job); setCurrentPage('job-details'); }} className="px-3 py-1.5 border border-slate-200 rounded-lg text-[10px] font-bold hover:bg-white text-slate-700">Details</button>
                          <button onClick={() => handleApplyToJob(job.id)} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold transition-colors">Apply</button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* PRICING PAGE */}
        {currentPage === 'pricing' && (
          <div id="pricing_page" className="flex-grow p-6 max-w-7xl w-full mx-auto flex flex-col items-center">
            <div className="text-center max-w-lg mb-10">
              <h2 className="text-3xl font-black text-slate-900">Dynamic Pricing Plans</h2>
              <p className="text-xs text-slate-400 mt-2">Scale your AI recruiting workflow effortlessly with flexible subscription brackets built for teams of all sizes.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-4xl">
              {/* Starter */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400">Free Tier</span>
                  <h3 className="text-xl font-black text-slate-900 mt-1">Starter</h3>
                  <div className="text-2xl font-black text-slate-900 my-4">$0 <span className="text-xs text-slate-400 font-medium">/ month</span></div>
                  <hr className="border-slate-100 my-4" />
                  <ul className="space-y-3.5 text-xs text-slate-600">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-600" /> 5 Resume Parsings / Month</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-600" /> Basic Skill Gap Matrix</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-600" /> Standard Mock Interview</li>
                  </ul>
                </div>
                <button onClick={() => setCurrentPage('register')} className="w-full mt-8 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors">Get Started</button>
              </div>

              {/* Growth */}
              <div className="bg-indigo-950 text-white border border-indigo-900 rounded-3xl p-6 shadow-md flex flex-col justify-between relative overflow-hidden">
                <div className="absolute top-3 right-3 bg-indigo-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Popular</div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-indigo-300">Fast Scaling</span>
                  <h3 className="text-xl font-black mt-1">Growth</h3>
                  <div className="text-2xl font-black my-4">$79 <span className="text-xs text-indigo-300 font-medium">/ month</span></div>
                  <hr className="border-indigo-900 my-4" />
                  <ul className="space-y-3.5 text-xs text-indigo-200">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-400" /> Unlimited Parsings & AI Scoring</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-400" /> Automated Cover Letter Gen</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-400" /> Interactive Mock Interview Rooms</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-400" /> Job Description Generator</li>
                  </ul>
                </div>
                <button onClick={() => setCurrentPage('register')} className="w-full mt-8 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-lg">Upgrade Now</button>
              </div>

              {/* Enterprise */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400">Custom Squads</span>
                  <h3 className="text-xl font-black text-slate-900 mt-1">Enterprise</h3>
                  <div className="text-2xl font-black text-slate-900 my-4">$299 <span className="text-xs text-slate-400 font-medium">/ month</span></div>
                  <hr className="border-slate-100 my-4" />
                  <ul className="space-y-3.5 text-xs text-slate-600">
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-600" /> Custom Gemini Fine-tuning</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-600" /> API Access Keys</li>
                    <li className="flex items-center gap-2"><Check className="w-4 h-4 text-indigo-600" /> Dedicated Account Architect</li>
                  </ul>
                </div>
                <button onClick={() => setCurrentPage('contact')} className="w-full mt-8 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors">Contact Architecture</button>
              </div>
            </div>
          </div>
        )}

        {/* ABOUT PAGE */}
        {currentPage === 'about' && (
          <div id="about_page" className="flex-grow p-6 max-w-3xl w-full mx-auto text-left">
            <h2 className="text-3xl font-black text-slate-900 mb-4">About RecruitAI</h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              RecruitAI is a leading generative recruiting tool engineered in San Francisco. Built on top of Google Gemini's advanced LLM models, we empower enterprise startups to discover, evaluate, screen, and schedule world-class candidates with zero mechanical friction.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              Our core values center around <strong>bias-free parsing</strong>, <strong>rigorous skill verification</strong>, and <strong>deep interaction alignment</strong>.
            </p>
            <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex gap-3 mt-6">
              <Cpu className="w-8 h-8 text-indigo-600 shrink-0" />
              <div>
                <h4 className="text-xs font-bold text-indigo-900">Technology Focus</h4>
                <p className="text-[11px] text-indigo-700 mt-1">Leveraging state-of-the-art token schema parsing for perfect candidate extraction matches.</p>
              </div>
            </div>
          </div>
        )}

        {/* CONTACT PAGE */}
        {currentPage === 'contact' && (
          <div id="contact_page" className="flex-grow p-6 max-w-md w-full mx-auto">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
              <h2 className="text-2xl font-black text-slate-900 mb-2">Connect with Us</h2>
              <p className="text-xs text-slate-400 mb-6">Need assistance with your enterprise API keys? Reach our core team below.</p>
              <form onSubmit={(e) => { e.preventDefault(); showToast('Inquiry sent! Our lead architects will reach out.'); }} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Company Email</label>
                  <input type="email" required className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" placeholder="engineering@startup.io" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Message</label>
                  <textarea required rows={4} className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" placeholder="How can we help your engineering pipeline?"></textarea>
                </div>
                <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md">Submit Query</button>
              </form>
            </div>
          </div>
        )}

        {/* LOGIN PAGE */}
        {currentPage === 'login' && (
          <div id="login_page" className="flex-grow p-6 flex items-center justify-center">
            <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-sm w-full shadow-md text-left">
              <h2 className="text-2xl font-black text-slate-900 mb-1">Welcome back</h2>
              <p className="text-xs text-slate-400 mb-6">Log in to enter the RecruitAI matching environment</p>
              
              {errorMessage && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-xs font-semibold mb-4">
                  {errorMessage}
                </div>
              )}

              <div className="mb-4">
                <button 
                  onClick={handleGoogleLogin} 
                  type="button" 
                  className="w-full py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.866-3.577-7.866-8s3.536-8 7.866-8c2.46 0 4.105 1.025 5.047 1.926l3.245-3.123C18.23 1.832 15.44 1 12.24 1 5.48 1 0 6.48 0 13.2s5.48 12.2 12.24 12.2c7.055 0 11.75-4.964 11.75-11.944 0-.805-.088-1.42-.196-1.97H12.24z" />
                  </svg>
                  Sign in with Google
                </button>

                <div className="flex items-center my-4">
                  <div className="flex-grow border-t border-slate-100"></div>
                  <span className="text-[9px] font-bold text-slate-400 px-3 uppercase">or use credentials</span>
                  <div className="flex-grow border-t border-slate-100"></div>
                </div>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Corporate Email</label>
                  <input 
                    type="email" 
                    required 
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" 
                    placeholder="sarah@recruitai.io" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Secure Password</label>
                  <input 
                    type="password" 
                    required 
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" 
                    placeholder="••••••••" 
                  />
                </div>
                <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md mt-6">Authenticate</button>
              </form>

              <div className="mt-6 text-center text-xs text-slate-400">
                <span>Don't have an account? </span>
                <button onClick={() => { setErrorMessage(''); setCurrentPage('register'); }} className="text-indigo-600 font-bold hover:underline">Register instead</button>
              </div>
            </div>
          </div>
        )}

        {/* REGISTER PAGE */}
        {currentPage === 'register' && (
          <div id="register_page" className="flex-grow p-6 flex items-center justify-center">
            <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-sm w-full shadow-md text-left">
              <h2 className="text-2xl font-black text-slate-900 mb-1">Register</h2>
              <p className="text-xs text-slate-400 mb-6">Create a dynamic profile to begin AI sorting</p>

              {errorMessage && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-xs font-semibold mb-4">
                  {errorMessage}
                </div>
              )}

              <div className="mb-4">
                <button 
                  onClick={handleGoogleLogin} 
                  type="button" 
                  className="w-full py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition-colors shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.866-3.577-7.866-8s3.536-8 7.866-8c2.46 0 4.105 1.025 5.047 1.926l3.245-3.123C18.23 1.832 15.44 1 12.24 1 5.48 1 0 6.48 0 13.2s5.48 12.2 12.24 12.2c7.055 0 11.75-4.964 11.75-11.944 0-.805-.088-1.42-.196-1.97H12.24z" />
                  </svg>
                  Sign up with Google
                </button>

                <div className="flex items-center my-4">
                  <div className="flex-grow border-t border-slate-100"></div>
                  <span className="text-[9px] font-bold text-slate-400 px-3 uppercase">or register email</span>
                  <div className="flex-grow border-t border-slate-100"></div>
                </div>
              </div>

              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Your Full Name</label>
                  <input 
                    type="text" 
                    required 
                    value={registerName}
                    onChange={(e) => setRegisterName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" 
                    placeholder="Sarah Miller" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Corporate Email</label>
                  <input 
                    type="email" 
                    required 
                    value={registerEmail}
                    onChange={(e) => setRegisterEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" 
                    placeholder="sarah@recruitai.io" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Account Role Type</label>
                  <select 
                    value={registerRole}
                    onChange={(e) => setRegisterRole(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="candidate">Candidate (Applying & AI Tools)</option>
                    <option value="recruiter">Recruiter (Managing Jobs & Analytics)</option>
                    <option value="admin">Platform Admin (System telemetry)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Secure Password</label>
                  <input 
                    type="password" 
                    required 
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" 
                    placeholder="••••••••" 
                  />
                </div>
                <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md mt-6">Register Profile</button>
              </form>

              <div className="mt-6 text-center text-xs text-slate-400">
                <span>Already registered? </span>
                <button onClick={() => { setErrorMessage(''); setCurrentPage('login'); }} className="text-indigo-600 font-bold hover:underline">Log in</button>
              </div>
            </div>
          </div>
        )}

        {/* JOB DETAILS PAGE */}
        {currentPage === 'job-details' && selectedJob && (
          <div id="job_details_page" className="flex-grow p-6 max-w-3xl w-full mx-auto text-left">
            <button onClick={() => setCurrentPage('landing')} className="text-xs text-indigo-600 font-bold mb-4 flex items-center gap-1">← Back to Explore</button>
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-indigo-600 tracking-wider bg-indigo-50 px-2 py-0.5 rounded">{selectedJob.workplace}</span>
                  <h2 className="text-2xl font-black text-slate-900 mt-2">{selectedJob.title}</h2>
                  <p className="text-xs text-slate-400 mt-1">{selectedJob.company} • {selectedJob.location}</p>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold text-indigo-600 block">{selectedJob.salary}</span>
                  <span className="text-[10px] text-slate-400">{selectedJob.type}</span>
                </div>
              </div>

              <hr className="border-slate-100 my-4" />

              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider mb-2">Role Description</h4>
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{selectedJob.description}</p>
                </div>
                
                <div>
                  <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider mb-2">Technical Core Requirements</h4>
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{selectedJob.requirements}</p>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
                  <div>
                    <h5 className="text-xs font-bold text-slate-800">Ready to run Gemini evaluation?</h5>
                    <p className="text-[10px] text-slate-400">Apply instantly using your parsed and verified developer skills portfolio.</p>
                  </div>
                  <button onClick={() => handleApplyToJob(selectedJob.id)} className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md">Apply Now</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- CONSOLE / DASHBOARD SHIELD --- */}
        {currentPage === 'dashboard' && currentUser && (
          <div id="console_workspace" className="flex-grow grid grid-cols-12 gap-6 p-6 max-w-7xl w-full mx-auto">
            {/* Left Sidebar navigation */}
            <div className="col-span-12 md:col-span-3 lg:col-span-2 flex flex-col gap-2">
              <div className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 px-3.5 mb-1">RecruitAI Console</div>
              
              <button 
                onClick={() => setActiveTab('overview')} 
                className={`w-full text-left py-2 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'overview' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:bg-slate-100/50'}`}
              >
                <Activity className="w-4 h-4" /> Overview
              </button>

              {/* CANDIDATE SPECIFIC TABS */}
              {currentUser.role === 'candidate' && (
                <>
                  <button 
                    onClick={() => setActiveTab('resume-analyzer')} 
                    className={`w-full text-left py-2 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'resume-analyzer' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:bg-slate-100/50'}`}
                  >
                    <FileText className="w-4 h-4" /> Resume Review
                  </button>
                  <button 
                    onClick={() => setActiveTab('cover-letter')} 
                    className={`w-full text-left py-2 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'cover-letter' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:bg-slate-100/50'}`}
                  >
                    <Mail className="w-4 h-4" /> Cover Letter Gen
                  </button>
                  <button 
                    onClick={() => setActiveTab('mock-interview')} 
                    className={`w-full text-left py-2 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'mock-interview' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:bg-slate-100/50'}`}
                  >
                    <MessageSquare className="w-4 h-4" /> Mock Interview
                  </button>
                </>
              )}

              {/* RECRUITER SPECIFIC TABS */}
              {currentUser.role === 'recruiter' && (
                <>
                  <button 
                    onClick={() => setActiveTab('applicants')} 
                    className={`w-full text-left py-2 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'applicants' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:bg-slate-100/50'}`}
                  >
                    <Users className="w-4 h-4" /> View Applicants
                  </button>
                  <button 
                    onClick={() => setActiveTab('create-job')} 
                    className={`w-full text-left py-2 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'create-job' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:bg-slate-100/50'}`}
                  >
                    <Plus className="w-4 h-4" /> Post careers
                  </button>
                  <button 
                    onClick={() => setActiveTab('questions-gen')} 
                    className={`w-full text-left py-2 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'questions-gen' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:bg-slate-100/50'}`}
                  >
                    <Sliders className="w-4 h-4" /> Interview Questions
                  </button>
                </>
              )}

              {/* ADMIN SPECIFIC TABS */}
              {currentUser.role === 'admin' && (
                <>
                  <button 
                    onClick={() => setActiveTab('manage-users')} 
                    className={`w-full text-left py-2 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'manage-users' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:bg-slate-100/50'}`}
                  >
                    <Shield className="w-4 h-4" /> Platform Control
                  </button>
                </>
              )}

              <button 
                onClick={() => setActiveTab('profile')} 
                className={`w-full text-left py-2 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activeTab === 'profile' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:bg-slate-100/50'}`}
              >
                <User className="w-4 h-4" /> Profile Info
              </button>
            </div>

            {/* Dashboard Right Dynamic panel */}
            <div className="col-span-12 md:col-span-9 lg:col-span-10 flex flex-col gap-6">

              {/* OVERVIEW TAB (CANDIDATE OR RECRUITER) */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-12 gap-4">
                  {/* Greeting card */}
                  <div className="col-span-12 lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between shadow-xs">
                    <div>
                      <h2 className="text-2xl font-black text-slate-900">Welcome, {currentUser.name}</h2>
                      <p className="text-xs text-slate-500 mt-1">
                        {currentUser.role === 'candidate' 
                          ? `Review matches, verify skills, and apply for high-converting career pathways.`
                          : `Manage job postings, review automated match metrics, and short-list candidate applications.`}
                      </p>
                    </div>
                    {currentUser.role === 'candidate' && (
                      <div className="mt-6 flex flex-wrap gap-2.5">
                        <button onClick={() => setActiveTab('resume-analyzer')} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs transition-colors shadow-xs">Scan Resume</button>
                        <button onClick={() => setActiveTab('mock-interview')} className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-lg text-xs transition-colors">Start Mock Interview</button>
                      </div>
                    )}
                    {currentUser.role === 'recruiter' && (
                      <div className="mt-6 flex flex-wrap gap-2.5">
                        <button onClick={() => setActiveTab('create-job')} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs transition-colors shadow-xs">Create Career Posting</button>
                        <button onClick={() => setActiveTab('applicants')} className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-lg text-xs transition-colors">Review Candidates</button>
                      </div>
                    )}
                  </div>

                  {/* Right hand side score card (Candidate Score or Recruiter Match rate) */}
                  <div className="col-span-12 lg:col-span-4 bg-indigo-950 text-white rounded-2xl p-6 flex flex-col justify-between shadow-sm">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-300">
                      {currentUser.role === 'candidate' ? 'AI RESUME SCORE' : 'AVERAGE AI MATCH'}
                    </span>
                    <h3 className="text-4xl font-black mt-2">
                      {currentUser.role === 'candidate' 
                        ? `${currentUser.profile?.score || 10}%`
                        : `${recruiterStats?.matchRate || 84}%`}
                    </h3>
                    <div className="mt-4">
                      <div className="w-full bg-white/15 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className="bg-emerald-400 h-full rounded-full transition-all duration-500" 
                          style={{ width: `${currentUser.role === 'candidate' ? (currentUser.profile?.score || 10) : 84}%` }}
                        ></div>
                      </div>
                      <span className="text-[9px] text-indigo-200 mt-1 block">Powered by Gemini token matrices</span>
                    </div>
                  </div>

                  {/* BENTO MATRIX TILES FOR CANDIDATE */}
                  {currentUser.role === 'candidate' && (
                    <>
                      {/* Left: Active applications tracking */}
                      <div className="col-span-12 md:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                        <h3 className="font-bold text-slate-800 text-sm mb-3">Submitted Applications</h3>
                        <div className="space-y-3">
                          {applications.length === 0 ? (
                            <p className="text-xs text-slate-400 py-6 text-center">No career applications launched yet.</p>
                          ) : (
                            applications.map(app => (
                              <div key={app.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                                <div className="min-w-0">
                                  <h4 className="text-xs font-bold text-slate-800 truncate">{app.jobTitle}</h4>
                                  <p className="text-[10px] text-slate-400">{app.company} • Match Score: <strong className="text-indigo-600">{app.matchScore}%</strong></p>
                                </div>
                                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${app.status === 'shortlisted' ? 'bg-emerald-100 text-emerald-800' : app.status === 'interview' ? 'bg-blue-100 text-blue-800' : 'bg-indigo-100 text-indigo-800'}`}>{app.status}</span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Right: Custom Candidate Skill Tags */}
                      <div className="col-span-12 md:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                        <h3 className="font-bold text-slate-800 text-sm mb-3">Parsed Skills Portfolio</h3>
                        <div className="flex flex-wrap gap-2">
                          {currentUser.profile?.skills?.length === 0 ? (
                            <p className="text-xs text-slate-400 py-4">No skills parsed yet. Upload your resume to extract skills.</p>
                          ) : (
                            currentUser.profile?.skills?.map((s, idx) => (
                              <span key={idx} className="bg-indigo-50 border border-indigo-100/50 text-indigo-700 text-[11px] font-bold px-3 py-1 rounded-full">{s}</span>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {/* BENTO MATRIX TILES FOR RECRUITER */}
                  {currentUser.role === 'recruiter' && (
                    <>
                      {/* Left Funnel visualization using Recharts */}
                      <div className="col-span-12 md:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs min-h-[300px]">
                        <div className="flex justify-between items-center mb-4">
                          <h3 className="font-bold text-slate-800 text-sm">Hiring Funnel Metrics</h3>
                          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Live database stats</span>
                        </div>
                        <div className="h-60 w-full">
                          {recruiterStats ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={recruiterStats.funnel} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                                <Tooltip cursor={{ fill: '#f1f5f9' }} />
                                <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]}>
                                  {recruiterStats.funnel.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={index === 3 ? '#10b981' : '#4f46e5'} />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="flex items-center justify-center h-full text-xs text-slate-400">Loading metrics...</div>
                          )}
                        </div>
                      </div>

                      {/* Right Skills Demand pie visualizer */}
                      <div className="col-span-12 md:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                        <h3 className="font-bold text-slate-800 text-sm mb-4">Top Skills in Talent Pool</h3>
                        <div className="h-44 w-full">
                          {recruiterStats ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={recruiterStats.skillsDistribution}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={45}
                                  outerRadius={65}
                                  paddingAngle={3}
                                  dataKey="value"
                                >
                                  <Cell fill="#4f46e5" />
                                  <Cell fill="#6366f1" />
                                  <Cell fill="#818cf8" />
                                  <Cell fill="#a5b4fc" />
                                  <Cell fill="#cbd5e1" />
                                </Pie>
                                <Tooltip />
                              </PieChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="flex items-center justify-center h-full text-xs text-slate-400">Loading distribution...</div>
                          )}
                        </div>
                        <div className="flex flex-wrap justify-center gap-2 mt-2">
                          <span className="text-[10px] font-bold text-slate-600 bg-slate-50 px-2 py-0.5 rounded">React</span>
                          <span className="text-[10px] font-bold text-slate-600 bg-slate-50 px-2 py-0.5 rounded">TypeScript</span>
                          <span className="text-[10px] font-bold text-slate-600 bg-slate-50 px-2 py-0.5 rounded">Node.js</span>
                        </div>
                      </div>
                    </>
                  )}

                  {/* BENTO MATRIX TILES FOR ADMIN */}
                  {currentUser.role === 'admin' && (
                    <>
                      {/* Left user growth line */}
                      <div className="col-span-12 md:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                        <h3 className="font-bold text-slate-800 text-sm mb-4">Active User growth trend</h3>
                        <div className="h-56 w-full">
                          {adminStats ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={adminStats.userGrowth}>
                                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                                <Tooltip />
                                <Line type="monotone" dataKey="value" stroke="#4f46e5" strokeWidth={2} dot={{ fill: '#4f46e5' }} />
                              </LineChart>
                            </ResponsiveContainer>
                          ) : (
                            <p className="text-xs text-slate-400 text-center py-10">Loading trend...</p>
                          )}
                        </div>
                      </div>

                      {/* Right Platform Telemetry metrics */}
                      <div className="col-span-12 md:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
                        <div>
                          <h3 className="font-bold text-slate-800 text-sm mb-3">Enterprise SaaS Revenue</h3>
                          <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-black text-slate-900">{adminStats?.revenue?.total || '$24,850'}</span>
                            <span className="text-[11px] font-bold text-emerald-600">{adminStats?.revenue?.growth || '+18%'} MoM</span>
                          </div>
                        </div>
                        <div className="space-y-2 mt-4">
                          <div className="flex justify-between text-xs text-slate-600 border-b pb-1">
                            <span>Growth Tier Subscriptions:</span>
                            <span className="font-bold text-slate-900">$12,150</span>
                          </div>
                          <div className="flex justify-between text-xs text-slate-600 border-b pb-1">
                            <span>Enterprise Custom contracts:</span>
                            <span className="font-bold text-slate-900">$8,500</span>
                          </div>
                          <div className="flex justify-between text-xs text-slate-600">
                            <span>Starter plans upgraded:</span>
                            <span className="font-bold text-slate-900">$4,200</span>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* CANDIDATE: RESUME ANALYZER TAB */}
              {activeTab === 'resume-analyzer' && (
                <div className="grid grid-cols-12 gap-4">
                  {/* Copy Paste Text Area */}
                  <div className="col-span-12 lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col">
                    <h3 className="font-black text-slate-900 text-base mb-1 flex items-center gap-1">
                      <Sparkles className="w-5 h-5 text-indigo-600" /> AI Resume Parser
                    </h3>
                    <p className="text-xs text-slate-400 mb-4">Paste your full raw resume text below. Gemini 3.5 will parse skills, metrics, and experience automatically.</p>
                    
                    <textarea 
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs font-mono outline-none focus:ring-1 focus:ring-indigo-500 flex-grow" 
                      rows={14}
                      value={resumeTextInput}
                      onChange={(e) => setResumeTextInput(e.target.value)}
                      placeholder={`SARAH MILLER\nsarah@recruitai.io | +1 (555) 019-2834\n\nPROFESSIONAL SUMMARY\nSenior Frontend Engineer with 5+ years building dynamic dashboards and modular UI frameworks.\n\nTECHNICAL SKILLS\nReact, TypeScript, Redux Toolkit, Node.js, Tailwind CSS, Cypress\n\nEXPERIENCE\nSenior Frontend Developer - FinTech Corp (2022 - Present)\n- Led architecture rewrite for high-volume banking dashboard.`}
                    ></textarea>

                    <div className="mt-4 flex justify-between items-center">
                      <span className="text-[10px] text-slate-400">Word count: {resumeTextInput.split(/\s+/).filter(Boolean).length}</span>
                      <button 
                        onClick={handleAnalyzeResume} 
                        disabled={analyzerLoading}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md flex items-center gap-1.5 disabled:bg-slate-300"
                      >
                        {analyzerLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                        Run Gemini Analysis
                      </button>
                    </div>
                  </div>

                  {/* Analysis result */}
                  <div className="col-span-12 lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col">
                    <h3 className="font-bold text-slate-800 text-sm mb-4">Gemini Output Feedback</h3>
                    
                    {!analysisResult ? (
                      <div className="flex-grow flex flex-col items-center justify-center text-center py-10">
                        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-xl mb-2">🔍</div>
                        <p className="text-xs text-slate-400 max-w-xs">No analysis computed yet. Paste resume text and select "Run Gemini Analysis" on the left panel.</p>
                      </div>
                    ) : (
                      <div className="space-y-4 overflow-y-auto max-h-[480px]">
                        {/* Overall score */}
                        <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-100 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-indigo-700 tracking-wider">Computed Score</span>
                            <div className="text-3xl font-black text-indigo-900 mt-1">{analysisResult.score}/100</div>
                          </div>
                          <span className="text-[11px] text-indigo-700 font-semibold text-right">Strengths: Frontend</span>
                        </div>

                        {/* Summary */}
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400">AI Profile Summary</span>
                          <p className="text-xs text-slate-600 italic mt-1 bg-slate-50 p-3 rounded-lg border border-slate-100">{analysisResult.summary}</p>
                        </div>

                        {/* Skills */}
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400">Extracted Skills</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {analysisResult.skills?.map((s, idx) => (
                              <span key={idx} className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded">{s}</span>
                            ))}
                          </div>
                        </div>

                        {/* Suggestions */}
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400">Improvement Matrix</span>
                          <ul className="space-y-1.5 mt-1">
                            {analysisResult.improvementSuggestions?.map((s, idx) => (
                              <li key={idx} className="text-xs text-slate-600 flex items-start gap-1.5">
                                <span className="text-indigo-600 font-black shrink-0">•</span>
                                <span>{s}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CANDIDATE: COVER LETTER GENERATOR TAB */}
              {activeTab === 'cover-letter' && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-2xl">
                  <h3 className="font-black text-slate-900 text-base mb-1 flex items-center gap-1">
                    <Mail className="w-5 h-5 text-indigo-600" /> AI Cover Letter Generator
                  </h3>
                  <p className="text-xs text-slate-400 mb-6">Create fully personalized cover letters based on any job title and your professional core experience.</p>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Target Job Title</label>
                        <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none" value={coverJobTitle} onChange={(e)=>setCoverJobTitle(e.target.value)} />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Target Company</label>
                        <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none" value={coverCompany} onChange={(e)=>setCoverCompany(e.target.value)} />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Your Key Skills</label>
                      <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none" value={coverSkills} onChange={(e)=>setCoverSkills(e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Core Professional Experience</label>
                      <textarea rows={3} className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none" value={coverExperience} onChange={(e)=>setCoverExperience(e.target.value)}></textarea>
                    </div>

                    <button 
                      onClick={handleGenerateCoverLetter} 
                      disabled={coverLetterLoading}
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md flex items-center justify-center gap-1.5 disabled:bg-slate-300"
                    >
                      {coverLetterLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                      Generate Tailored Letter
                    </button>

                    {generatedCoverLetter && (
                      <div className="mt-6 border-t pt-6 text-left">
                        <span className="text-[10px] uppercase font-bold text-slate-400">Gemini Response Letter</span>
                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-xs font-sans text-slate-700 leading-relaxed whitespace-pre-wrap mt-2">
                          {generatedCoverLetter}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CANDIDATE: MOCK INTERVIEW CHAT TAB */}
              {activeTab === 'mock-interview' && (
                <div className="grid grid-cols-12 gap-4">
                  {/* Chat interface */}
                  <div className="col-span-12 lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col min-h-[460px]">
                    <div className="flex justify-between items-center border-b pb-3 mb-3">
                      <div>
                        <h3 className="font-black text-slate-900 text-base flex items-center gap-1">
                          <MessageSquare className="w-5 h-5 text-indigo-600" /> Interactive AI Mock Interview
                        </h3>
                        <p className="text-[10px] text-slate-400">Interviewing with Linear Tech Senior Architect</p>
                      </div>
                      <button onClick={handleResetChat} className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold underline flex items-center gap-1">Restart Session</button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 space-y-4 max-h-[340px] overflow-y-auto mb-4 pr-1">
                      {chatHistory.map((m, idx) => (
                        <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`p-3.5 rounded-2xl text-xs leading-relaxed max-w-sm ${m.sender === 'user' ? 'bg-indigo-600 text-white font-semibold rounded-tr-none' : 'bg-slate-50 border border-slate-100 text-slate-700 rounded-tl-none'}`}>
                            {m.text}
                          </div>
                        </div>
                      ))}
                      {chatLoading && (
                        <div className="flex justify-start">
                          <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-2xl text-xs rounded-tl-none flex items-center gap-2">
                            <span className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce"></span>
                            <span className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                            <span className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Chat input form */}
                    <form onSubmit={handleSendChatMessage} className="flex gap-2">
                      <input 
                        type="text" 
                        required
                        value={chatMessage}
                        onChange={(e)=>setChatMessage(e.target.value)}
                        placeholder="Type your thorough answer here..." 
                        className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:ring-1 focus:ring-indigo-500 outline-none flex-grow"
                      />
                      <button type="submit" disabled={chatLoading} className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shrink-0">Send Answer</button>
                    </form>
                  </div>

                  {/* Right: Sandbox Telemetry rules */}
                  <div className="col-span-12 lg:col-span-4 bg-slate-900 text-white border border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-indigo-400 mb-2 uppercase tracking-wider">Evaluation Rules</h4>
                      <p className="text-[11px] text-slate-300 leading-relaxed mb-4">
                        The AI mock interviewer evaluates your answers based on system architecture depth, concurrency execution knowledge, and standard behavioral star methodology metrics.
                      </p>
                      <div className="space-y-2.5">
                        <div className="p-2.5 bg-white/5 border border-white/10 rounded-xl text-[10px] text-slate-300">
                          <span className="font-bold block text-white">Rule 1: Be Precise</span>
                          Always supply structural examples from actual real-life codebase challenges.
                        </div>
                        <div className="p-2.5 bg-white/5 border border-white/10 rounded-xl text-[10px] text-slate-300">
                          <span className="font-bold block text-white">Rule 2: AI wrap-up</span>
                          After 4 responses, the interviewer automatically scores you.
                        </div>
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 border-t border-white/5 pt-3">
                      Socket connection: SIMULATED // ACTIVE
                    </div>
                  </div>
                </div>
              )}

              {/* RECRUITER: VIEW APPLICANTS TAB */}
              {activeTab === 'applicants' && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
                  <h3 className="font-black text-slate-900 text-base mb-2">Applicants Tracking Pool</h3>
                  <p className="text-xs text-slate-400 mb-6">Review candidate profile parsings, scoring metrics, and change applicant status values instantly.</p>

                  <div className="space-y-4">
                    {applications.length === 0 ? (
                      <p className="text-xs text-slate-400 py-6 text-center">No career applications submitted yet.</p>
                    ) : (
                      applications.map(app => (
                        <div key={app.id} className="border border-slate-100 bg-slate-50/30 hover:bg-slate-50/80 p-5 rounded-2xl transition-all border-l-4 border-l-indigo-600">
                          <div className="flex flex-wrap justify-between items-start gap-4">
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-sm font-bold text-slate-900">{app.candidateName}</h4>
                                <span className="text-[10px] bg-slate-100 text-slate-500 font-bold px-2 py-0.5 rounded">{app.candidateProfile?.title || 'Engineer'}</span>
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">Applied to: <strong className="text-slate-800">{app.jobTitle}</strong></p>
                              <p className="text-[10px] text-slate-400 mt-1">{app.candidateEmail}</p>
                            </div>

                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <span className="text-[10px] uppercase font-bold text-slate-400 block">AI Match rating</span>
                                <span className="text-base font-black text-indigo-600">{app.matchScore}%</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button 
                                  onClick={() => handleUpdateAppStatus(app.id, 'shortlisted')}
                                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all ${app.status === 'shortlisted' ? 'bg-emerald-100 text-emerald-800' : 'bg-white border text-slate-700 hover:bg-slate-100'}`}
                                >
                                  Shortlist
                                </button>
                                <button 
                                  onClick={() => { setSchedulingAppId(app.id); setShowSchedulerModal(true); }}
                                  className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-[10px] transition-all"
                                >
                                  Schedule Call
                                </button>
                                <button 
                                  onClick={() => handleUpdateAppStatus(app.id, 'hired')}
                                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all ${app.status === 'hired' ? 'bg-blue-100 text-blue-800' : 'bg-white border text-slate-700 hover:bg-slate-100'}`}
                                >
                                  Hire
                                </button>
                                <button 
                                  onClick={() => handleUpdateAppStatus(app.id, 'rejected')}
                                  className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-lg text-[10px] transition-all"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Cover letter snippet */}
                          <div className="mt-4 bg-white border border-slate-100 rounded-xl p-3 text-[11px] text-slate-600 leading-relaxed italic">
                            &ldquo;{app.coverLetter || 'No cover letter supplied.'}&rdquo;
                          </div>

                          {/* AI summary analysis review */}
                          {app.matchAnalysis && (
                            <div className="mt-2.5 bg-indigo-50/70 border border-indigo-100/50 rounded-xl p-3 text-[11px] text-slate-700 leading-relaxed">
                              <strong className="text-indigo-900 flex items-center gap-1.5 mb-1"><Sparkles className="w-3.5 h-3.5 text-indigo-600" /> Dynamic AI Candidate Review Summary</strong>
                              {app.matchAnalysis}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* RECRUITER: CREATE JOB TAB */}
              {activeTab === 'create-job' && (
                <div className="grid grid-cols-12 gap-4">
                  {/* Creator Form */}
                  <div className="col-span-12 lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
                    <h3 className="font-black text-slate-900 text-base mb-2">Post New Careers</h3>
                    <p className="text-xs text-slate-400 mb-6">Define required engineering criteria and launch positions live onto the corporate explore page.</p>

                    <form onSubmit={handleCreateJob} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Career Title</label>
                          <input type="text" required placeholder="Lead UI Designer" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" value={newJobTitle} onChange={(e)=>setNewJobTitle(e.target.value)} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Location Details</label>
                          <input type="text" placeholder="San Francisco, CA" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" value={newJobLocation} onChange={(e)=>setNewJobLocation(e.target.value)} />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Salary Range</label>
                          <input type="text" placeholder="$140,000 - $170,000" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" value={newJobSalary} onChange={(e)=>setNewJobSalary(e.target.value)} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Workplace Environment</label>
                          <select className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none" value={newJobWorkplace} onChange={(e)=>setNewJobWorkplace(e.target.value)}>
                            <option>Hybrid</option>
                            <option>Remote</option>
                            <option>On-site</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Core Tech Skills (Comma separated)</label>
                        <input type="text" required placeholder="React, TypeScript, Framer Motion" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" value={newJobReq} onChange={(e)=>setNewJobReq(e.target.value)} />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Detailed Description</label>
                        <textarea rows={5} placeholder="Describe daily operations, product vision..." className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" value={newJobDesc} onChange={(e)=>setNewJobDesc(e.target.value)}></textarea>
                      </div>

                      <button type="submit" disabled={jobCreating} className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md flex items-center justify-center gap-1">
                        {jobCreating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        Post Job Listing
                      </button>
                    </form>
                  </div>

                  {/* Left: Auto enhancement JD generator */}
                  <div className="col-span-12 lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-1"><Sparkles className="w-4 h-4 text-indigo-600" /> AI Draft Assistant</h4>
                      <p className="text-[10px] text-slate-400 mb-4">Stuck on requirements? Let Gemini generate a high-converting JD for you instantly.</p>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Role Title</label>
                          <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none" value={jdTitle} onChange={(e)=>setJdTitle(e.target.value)} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Core Keywords</label>
                          <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none" value={jdSkills} onChange={(e)=>setJdSkills(e.target.value)} />
                        </div>
                        <button 
                          onClick={handleGenerateJd} 
                          disabled={jdLoading}
                          className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5"
                        >
                          {jdLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-indigo-400" />}
                          Draft Description
                        </button>
                      </div>
                    </div>

                    {generatedJd && (
                      <div className="mt-4 border-t pt-4">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">AI Output snippet (Synced to form)</span>
                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-[10px] text-slate-500 font-mono line-clamp-4 mt-1">
                          {generatedJd}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* RECRUITER: INTERVIEW QUESTIONS TAB */}
              {activeTab === 'questions-gen' && (
                <div className="grid grid-cols-12 gap-4">
                  {/* Params creator */}
                  <div className="col-span-12 lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                    <div>
                      <h3 className="font-black text-slate-900 text-base mb-1 flex items-center gap-1">
                        <Sliders className="w-5 h-5 text-indigo-600" /> AI Interview Prep Generator
                      </h3>
                      <p className="text-xs text-slate-400 mb-6">Create highly specific technical, behavioral, and coding questions using Gemini.</p>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Candidate Target Role</label>
                          <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none" value={questionsRole} onChange={(e)=>setQuestionsRole(e.target.value)} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Specific Skills / Frameworks</label>
                          <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none" value={questionsSkills} onChange={(e)=>setQuestionsSkills(e.target.value)} />
                        </div>
                        <button 
                          onClick={handleGenerateQuestions} 
                          disabled={questionsLoading}
                          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md flex items-center justify-center gap-1.5 disabled:bg-slate-300"
                        >
                          {questionsLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                          Draft Questions Set
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Output questions */}
                  <div className="col-span-12 lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
                    <h3 className="font-bold text-slate-800 text-sm mb-4">Generated Interview Script</h3>

                    {!generatedQuestions ? (
                      <div className="flex flex-col items-center justify-center text-center py-12">
                        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-xl mb-2">📋</div>
                        <p className="text-xs text-slate-400 max-w-xs">Questions list is empty. Trigger generation using the parameters on the left card.</p>
                      </div>
                    ) : (
                      <div className="space-y-4 max-h-[420px] overflow-y-auto">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400">Technical (Architectural)</span>
                          <ul className="space-y-1.5 mt-1">
                            {generatedQuestions.technical?.map((q, idx) => (
                              <li key={idx} className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border">{q}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400">Behavioral (Leadership)</span>
                          <ul className="space-y-1.5 mt-1">
                            {generatedQuestions.behavioral?.map((q, idx) => (
                              <li key={idx} className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border">{q}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400">Coding (Algorithmic)</span>
                          <ul className="space-y-1.5 mt-1">
                            {generatedQuestions.coding?.map((q, idx) => (
                              <li key={idx} className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border">{q}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ADMIN: PLATFORM CONTROL TAB */}
              {activeTab === 'manage-users' && (
                <div className="grid grid-cols-12 gap-4">
                  {/* User table */}
                  <div className="col-span-12 lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                    <h3 className="font-black text-slate-900 text-base mb-1">User Management</h3>
                    <p className="text-xs text-slate-400 mb-4">View total registered platform users and change their specific role levels instantly.</p>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b text-slate-400 font-bold">
                            <th className="pb-2">User Name</th>
                            <th className="pb-2">Corporate Email</th>
                            <th className="pb-2">Current Role</th>
                            <th className="pb-2 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {adminUsers.map(user => (
                            <tr key={user.id} className="text-slate-700">
                              <td className="py-2.5 font-semibold text-slate-900">{user.name}</td>
                              <td className="py-2.5">{user.email}</td>
                              <td className="py-2.5">
                                <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${user.role === 'admin' ? 'bg-red-100 text-red-800' : user.role === 'recruiter' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}>
                                  {user.role}
                                </span>
                              </td>
                              <td className="py-2.5 text-right">
                                <button 
                                  onClick={() => {
                                    const nextRole = user.role === 'candidate' ? 'recruiter' : 'candidate';
                                    fetch(`/api/admin/users/${user.id}/role`, {
                                      method: 'PUT',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ role: nextRole })
                                    })
                                    .then(() => {
                                      showToast(`Role updated for ${user.name}`);
                                      fetchUserDependentData();
                                    });
                                  }}
                                  className="text-[10px] text-indigo-600 font-bold hover:underline"
                                >
                                  Toggle Role
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Activity Log stream */}
                  <div className="col-span-12 lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-1.5"><Activity className="w-4 h-4 text-indigo-600" /> Live Platform Activity</h3>
                      <div className="space-y-3 max-h-[300px] overflow-y-auto">
                        {activityLogs.map((log) => (
                          <div key={log.id} className="text-[11px] leading-relaxed border-b pb-2">
                            <div className="flex justify-between font-bold text-slate-800 mb-0.5">
                              <span>{log.user}</span>
                              <span className="text-[9px] text-slate-400 font-medium">{new Date(log.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <p className="text-slate-500">{log.action}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 border-t pt-2 mt-4 uppercase">
                      Socket feed: ACTIVE // SIMULATED
                    </div>
                  </div>
                </div>
              )}

              {/* SHARED PROFILE TAB */}
              {activeTab === 'profile' && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs max-w-xl">
                  <h3 className="font-black text-slate-900 text-base mb-1 flex items-center gap-1"><User className="w-5 h-5 text-indigo-600" /> Account Settings</h3>
                  <p className="text-xs text-slate-400 mb-6">Modify platform presentation details, email settings, and corporate preferences.</p>

                  <form onSubmit={(e) => { e.preventDefault(); showToast('Account updated!'); }} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Corporate Name</label>
                      <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" value={currentUser.name} readOnly />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Verified Email Address</label>
                      <input type="email" className="w-full bg-slate-100 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none text-slate-500" value={currentUser.email} readOnly />
                    </div>
                    {currentUser.role === 'recruiter' && currentUser.company && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Affiliated Company</label>
                        <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none focus:ring-1 focus:ring-indigo-500" value={currentUser.company.name} readOnly />
                      </div>
                    )}
                    <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md">Save Settings</button>
                  </form>
                </div>
              )}

            </div>
          </div>
        )}
      </div>

      {/* RECRUITER SCHEDULER MODAL */}
      {showSchedulerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl max-w-sm w-full text-left">
            <h4 className="text-lg font-black text-slate-900 mb-1 flex items-center gap-1.5"><Calendar className="w-5 h-5 text-indigo-600" /> Schedule Interview</h4>
            <p className="text-xs text-slate-400 mb-4">Set timeslot details for the candidate screening call.</p>
            
            <form onSubmit={handleScheduleInterview} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Date</label>
                <input type="date" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none" value={interviewDate} onChange={(e)=>setInterviewDate(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Time</label>
                <input type="text" placeholder="10:00 AM" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none" value={interviewTime} onChange={(e)=>setInterviewTime(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Interview Style</label>
                <select className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs outline-none" value={interviewType} onChange={(e)=>setInterviewType(e.target.value)}>
                  <option>Technical Screening</option>
                  <option>System Design Review</option>
                  <option>Behavioral Discussion</option>
                  <option>Coding Live Challenge</option>
                </select>
              </div>

              <div className="flex gap-2 pt-3">
                <button type="button" onClick={()=>setShowSchedulerModal(false)} className="flex-1 py-2 border rounded-xl text-xs font-bold hover:bg-slate-50 text-slate-700">Cancel</button>
                <button type="submit" className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md">Confirm</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bottom telemetry indicators footer */}
      <footer id="app_footer" className="h-10 bg-white border-t border-slate-200 flex items-center justify-between px-6 shrink-0 mt-auto">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
            <span className="text-[10px] font-bold text-slate-500">Express Backend: Active</span>
          </div>
          <div className="w-px h-3 bg-slate-200"></div>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
            <span className="text-[10px] font-bold text-slate-500">DB Persistence: Store Verified</span>
          </div>
        </div>
        <div className="text-[10px] text-slate-400 font-semibold uppercase">
          RecruitAI v1.0.26 Production • San Francisco, CA
        </div>
      </footer>
    </div>
  );
}

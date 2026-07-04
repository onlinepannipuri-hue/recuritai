import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Gemini SDK with custom user agent for tracking
let ai = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("WARNING: GEMINI_API_KEY is not defined. AI features will run in sandbox fallback mode.");
}

// Lowdb style local database file
const DB_FILE = path.resolve(__dirname, 'db.json');

// Helper to read database
function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    // Initial Seed Data for premium experience out-of-the-box
    const initialData = {
      users: [
        {
          id: 'usr_cand_1',
          name: 'Sarah Miller',
          email: 'sarah@recruitai.io',
          password: 'password123',
          role: 'candidate',
          profile: {
            title: 'Senior Frontend Engineer',
            skills: ['React', 'TypeScript', 'Tailwind CSS', 'Redux Toolkit', 'Next.js'],
            experience: '5 Years of Frontend experience at FinTech Corp building dashboard systems.',
            education: 'B.S. Computer Science, UC Berkeley',
            score: 85,
            parsedData: {
              name: 'Sarah Miller',
              email: 'sarah@recruitai.io',
              phone: '+1 (555) 019-2834',
              skills: ['React', 'TypeScript', 'Tailwind CSS', 'Redux Toolkit', 'Next.js'],
              experience: ['Senior Frontend Engineer at FinTech Corp (2022-2026)', 'Software Engineer at DevStudio (2021-2022)'],
              education: ['B.S. Computer Science, UC Berkeley'],
              projects: ['Bento UI Component Library', 'Realtime Stock Ticker Dashboard'],
              certifications: ['AWS Certified Cloud Practitioner']
            },
            completionPercentage: 90
          }
        },
        {
          id: 'usr_rec_1',
          name: 'Alex Mercer',
          email: 'alex@recruitai.io',
          password: 'password123',
          role: 'recruiter',
          company: {
            name: 'Linear Tech',
            description: 'AI-first issue tracking and productivity software for engineering teams.',
            logo: 'LT'
          }
        },
        {
          id: 'usr_admin_1',
          name: 'Chief Admin',
          email: 'admin@recruitai.io',
          password: 'password123',
          role: 'admin'
        }
      ],
      jobs: [
        {
          id: 'job_1',
          title: 'Senior Staff Frontend Developer',
          company: 'Linear Tech',
          recruiterId: 'usr_rec_1',
          description: 'We are looking for a Senior Staff Frontend Developer to lead our client interface engineering efforts, optimize page rendering, and architect high-performance React layouts.',
          requirements: 'Deep knowledge of React 19, Tailwind CSS, Framer Motion, and Client-side state managers.',
          location: 'San Francisco, CA',
          experienceLevel: 'Senior (5-8 yrs)',
          salary: '$160,000 - $195,000',
          type: 'Full-time',
          workplace: 'Hybrid',
          status: 'open',
          createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: 'job_2',
          title: 'AI Product Manager',
          company: 'Linear Tech',
          recruiterId: 'usr_rec_1',
          description: 'Seeking an AI Product Manager to drive integrations with LLM models, coordinate product releases, and manage feedback telemetry.',
          requirements: 'Strong understanding of prompt engineering, LLM interfaces, and agile release cycles.',
          location: 'Remote',
          experienceLevel: 'Mid-Senior (3-5 yrs)',
          salary: '$140,000 - $175,000',
          type: 'Full-time',
          workplace: 'Remote',
          status: 'open',
          createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      applications: [
        {
          id: 'app_1',
          jobId: 'job_1',
          candidateId: 'usr_cand_1',
          status: 'shortlisted',
          coverLetter: 'I am highly excited to apply for the Senior Staff Frontend role! My skills align perfectly.',
          matchScore: 98,
          matchAnalysis: 'Sarah demonstrates exceptionally strong mastery of React and modern frontend layout design. Her FinTech background suggests high leadership potential. Skill gap is backend-oriented but frontend skills are masterclass.',
          notes: 'Great portfolio. Scheduled screening call.',
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
        }
      ],
      interviews: [
        {
          id: 'int_1',
          applicationId: 'app_1',
          date: '2026-07-10',
          time: '10:00 AM',
          type: 'Technical Screening',
          meetingLink: 'https://meet.google.com/abc-defg-hij',
          status: 'scheduled'
        }
      ],
      notifications: [
        {
          id: 'not_1',
          userId: 'usr_cand_1',
          message: 'Your application for Senior Staff Frontend Developer has been Shortlisted! Interview scheduled.',
          type: 'Interview Scheduled',
          read: false,
          createdAt: new Date().toISOString()
        },
        {
          id: 'not_2',
          userId: 'usr_rec_1',
          message: 'New application received from Sarah Miller for Senior Staff Frontend Developer.',
          type: 'Application Submitted',
          read: false,
          createdAt: new Date().toISOString()
        }
      ],
      chats: [
        {
          id: 'usr_cand_1',
          messages: [
            { sender: 'ai', text: 'Welcome to your RecruitAI Mock Interview! I will act as the Senior Technical Architect at Linear Tech. Are you ready to begin? Please tell me briefly about your experience with React 19 and custom state engines.', createdAt: new Date().toISOString() }
          ]
        }
      ],
      activityLogs: [
        { id: 'act_1', user: 'Alex Mercer (Recruiter)', action: 'Shortlisted Sarah Miller for Senior Staff Frontend Developer', timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString() },
        { id: 'act_2', user: 'Sarah Miller (Candidate)', action: 'Uploaded Resume & updated profile skills', timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString() },
        { id: 'act_3', user: 'Alex Mercer (Recruiter)', action: 'Created new job posting: AI Product Manager', timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString() }
      ]
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
}

// Helper to write database
function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Log all requests
  app.use((req, res, next) => {
    console.log(`[HTTP] ${req.method} ${req.url}`);
    next();
  });

  // Ensure DB exists
  readDB();

  // --- API ROUTING ---

  // AUTH: Login
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const db = readDB();
    const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    res.json({
      token: 'mock-jwt-token-recruitai',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        profile: user.profile || null,
        company: user.company || null
      }
    });
  });

  // AUTH: Register
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, role } = req.body;
    const db = readDB();

    if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const newUser = {
      id: `usr_${Math.random().toString(36).substr(2, 9)}`,
      name,
      email,
      password,
      role,
      profile: role === 'candidate' ? {
        title: 'New Software Professional',
        skills: [],
        experience: '',
        education: '',
        score: 0,
        completionPercentage: 10,
        parsedData: {}
      } : null,
      company: role === 'recruiter' ? {
        name: 'New Company Inc.',
        description: 'Building the future.',
        logo: 'NC'
      } : null
    };

    db.users.push(newUser);
    
    // Add activity log
    db.activityLogs.unshift({
      id: `act_${Math.random().toString(36).substr(2, 9)}`,
      user: `${name} (${role})`,
      action: 'Registered a new account on RecruitAI',
      timestamp: new Date().toISOString()
    });

    writeDB(db);

    res.json({
      token: 'mock-jwt-token-recruitai',
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        profile: newUser.profile,
        company: newUser.company
      }
    });
  });

  // AUTH: Get Profile
  app.get('/api/auth/me', (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    // For our simplified demo applet we can trust the userId header or use candidate/recruiter default ID
    const userId = req.headers['x-user-id'] || 'usr_cand_1';
    const db = readDB();
    const user = db.users.find(u => u.id === userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  });

  // AUTH: Update Profile
  app.put('/api/auth/update-profile', (req, res) => {
    const userId = req.headers['x-user-id'] || 'usr_cand_1';
    const { profile, company, name } = req.body;
    const db = readDB();
    const userIndex = db.users.findIndex(u => u.id === userId);

    if (userIndex === -1) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (name) db.users[userIndex].name = name;
    if (profile) {
      db.users[userIndex].profile = {
        ...db.users[userIndex].profile,
        ...profile
      };
    }
    if (company) {
      db.users[userIndex].company = {
        ...db.users[userIndex].company,
        ...company
      };
    }

    db.activityLogs.unshift({
      id: `act_${Math.random().toString(36).substr(2, 9)}`,
      user: `${db.users[userIndex].name} (${db.users[userIndex].role})`,
      action: 'Updated profile information',
      timestamp: new Date().toISOString()
    });

    writeDB(db);
    res.json(db.users[userIndex]);
  });

  // JOBS: Get list of jobs
  app.get('/api/jobs', (req, res) => {
    const db = readDB();
    res.json(db.jobs);
  });

  // JOBS: Create a job
  app.post('/api/jobs', (req, res) => {
    const recruiterId = req.headers['x-user-id'] || 'usr_rec_1';
    const { title, company, description, requirements, location, salary, experienceLevel, workplace, type } = req.body;
    const db = readDB();

    const newJob = {
      id: `job_${Math.random().toString(36).substr(2, 9)}`,
      title,
      company: company || 'My Company',
      recruiterId,
      description,
      requirements,
      location,
      salary,
      experienceLevel,
      workplace: workplace || 'On-site',
      type: type || 'Full-time',
      status: 'open',
      createdAt: new Date().toISOString()
    };

    db.jobs.unshift(newJob);

    db.activityLogs.unshift({
      id: `act_${Math.random().toString(36).substr(2, 9)}`,
      user: `${company || 'Recruiter'}`,
      action: `Created a new job posting: ${title}`,
      timestamp: new Date().toISOString()
    });

    writeDB(db);
    res.json(newJob);
  });

  // JOBS: Close / Edit / Delete Job
  app.put('/api/jobs/:id', (req, res) => {
    const jobId = req.params.id;
    const updates = req.body;
    const db = readDB();
    const index = db.jobs.findIndex(j => j.id === jobId);

    if (index === -1) {
      return res.status(404).json({ error: 'Job not found' });
    }

    db.jobs[index] = { ...db.jobs[index], ...updates };
    writeDB(db);
    res.json(db.jobs[index]);
  });

  app.delete('/api/jobs/:id', (req, res) => {
    const jobId = req.params.id;
    const db = readDB();
    db.jobs = db.jobs.filter(j => j.id !== jobId);
    writeDB(db);
    res.json({ success: true });
  });

  // APPLICATIONS: Get candidate history or recruiter list
  app.get('/api/applications', (req, res) => {
    const db = readDB();
    const { candidateId, recruiterId, jobId } = req.query;

    let results = db.applications;

    if (candidateId) {
      results = results.filter(a => a.candidateId === candidateId);
    }

    if (jobId) {
      results = results.filter(a => a.jobId === jobId);
    }

    // Attach user profiles & jobs to candidates
    const detailedApplications = results.map(app => {
      const candidate = db.users.find(u => u.id === app.candidateId);
      const job = db.jobs.find(j => j.id === app.jobId);
      return {
        ...app,
        candidateName: candidate ? candidate.name : 'Unknown Candidate',
        candidateEmail: candidate ? candidate.email : '',
        candidateProfile: candidate ? candidate.profile : null,
        jobTitle: job ? job.title : 'Deleted Job',
        company: job ? job.company : 'Deleted Company'
      };
    });

    res.json(detailedApplications);
  });

  // APPLICATIONS: Apply to a job
  app.post('/api/applications', (req, res) => {
    const candidateId = req.headers['x-user-id'] || 'usr_cand_1';
    const { jobId, coverLetter, resumeText } = req.body;
    const db = readDB();

    if (db.applications.some(a => a.jobId === jobId && a.candidateId === candidateId)) {
      return res.status(400).json({ error: 'You have already applied to this job.' });
    }

    const job = db.jobs.find(j => j.id === jobId);
    const candidate = db.users.find(u => u.id === candidateId);

    // Calculate simulated match score based on shared keywords or AI if active
    let matchScore = 75;
    let matchAnalysis = 'The candidate demonstrates matching background. Skills parsed successfully.';

    if (candidate && candidate.profile && candidate.profile.skills && job) {
      const jobWords = (job.requirements + ' ' + job.title + ' ' + job.description).toLowerCase();
      const matched = candidate.profile.skills.filter(s => jobWords.includes(s.toLowerCase()));
      matchScore = Math.min(100, 60 + Math.round((matched.length / Math.max(1, candidate.profile.skills.length)) * 40));
    }

    const newApp = {
      id: `app_${Math.random().toString(36).substr(2, 9)}`,
      jobId,
      candidateId,
      status: 'applied',
      coverLetter: coverLetter || '',
      resumeText: resumeText || (candidate?.profile?.experience || ''),
      matchScore,
      matchAnalysis,
      notes: '',
      createdAt: new Date().toISOString()
    };

    db.applications.unshift(newApp);

    // Create notifications for both
    db.notifications.unshift({
      id: `not_${Math.random().toString(36).substr(2, 9)}`,
      userId: candidateId,
      message: `You successfully applied to ${job ? job.title : 'Job'} at ${job ? job.company : 'Company'}!`,
      type: 'Application Submitted',
      read: false,
      createdAt: new Date().toISOString()
    });

    if (job) {
      db.notifications.unshift({
        id: `not_${Math.random().toString(36).substr(2, 9)}`,
        userId: job.recruiterId,
        message: `New applicant (${candidate ? candidate.name : 'Candidate'}) applied for ${job.title}.`,
        type: 'Application Submitted',
        read: false,
        createdAt: new Date().toISOString()
      });
    }

    db.activityLogs.unshift({
      id: `act_${Math.random().toString(36).substr(2, 9)}`,
      user: `${candidate ? candidate.name : 'Candidate'}`,
      action: `Applied for ${job ? job.title : 'Job'}`,
      timestamp: new Date().toISOString()
    });

    writeDB(db);
    res.json(newApp);
  });

  // APPLICATIONS: Update application status (Shortlist, Hire, Reject, Note update)
  app.put('/api/applications/:id', (req, res) => {
    const appId = req.params.id;
    const { status, notes } = req.body;
    const db = readDB();
    const index = db.applications.findIndex(a => a.id === appId);

    if (index === -1) {
      return res.status(404).json({ error: 'Application not found' });
    }

    const oldStatus = db.applications[index].status;
    if (status) db.applications[index].status = status;
    if (notes !== undefined) db.applications[index].notes = notes;

    const candidateId = db.applications[index].candidateId;
    const job = db.jobs.find(j => j.id === db.applications[index].jobId);

    // If shortlisted / hired, notify the candidate
    if (status && status !== oldStatus) {
      db.notifications.unshift({
        id: `not_${Math.random().toString(36).substr(2, 9)}`,
        userId: candidateId,
        message: `Your application status for ${job ? job.title : 'Job'} has been updated to: ${status.toUpperCase()}!`,
        type: status === 'shortlisted' ? 'Interview Scheduled' : 'Offer Sent',
        read: false,
        createdAt: new Date().toISOString()
      });

      db.activityLogs.unshift({
        id: `act_${Math.random().toString(36).substr(2, 9)}`,
        user: 'Recruiter',
        action: `Updated application status for Candidate to ${status}`,
        timestamp: new Date().toISOString()
      });
    }

    writeDB(db);
    res.json(db.applications[index]);
  });

  // INTERVIEWS: Scheduler API
  app.get('/api/interviews', (req, res) => {
    const db = readDB();
    res.json(db.interviews);
  });

  app.post('/api/interviews', (req, res) => {
    const { applicationId, date, time, type, meetingLink } = req.body;
    const db = readDB();

    const newInterview = {
      id: `int_${Math.random().toString(36).substr(2, 9)}`,
      applicationId,
      date,
      time,
      type,
      meetingLink: meetingLink || 'https://meet.google.com/join-demo-room',
      status: 'scheduled'
    };

    db.interviews.unshift(newInterview);

    // Update application status to interview
    const appIdx = db.applications.findIndex(a => a.id === applicationId);
    if (appIdx !== -1) {
      db.applications[appIdx].status = 'interview';
      const candidateId = db.applications[appIdx].candidateId;
      const job = db.jobs.find(j => j.id === db.applications[appIdx].jobId);

      db.notifications.unshift({
        id: `not_${Math.random().toString(36).substr(2, 9)}`,
        userId: candidateId,
        message: `A brand-new ${type} interview has been scheduled on ${date} at ${time}. Join Link: ${newInterview.meetingLink}`,
        type: 'Interview Scheduled',
        read: false,
        createdAt: new Date().toISOString()
      });
    }

    writeDB(db);
    res.json(newInterview);
  });

  // NOTIFICATIONS: Get list & mark read
  app.get('/api/notifications', (req, res) => {
    const userId = req.headers['x-user-id'] || 'usr_cand_1';
    const db = readDB();
    const list = db.notifications.filter(n => n.userId === userId);
    res.json(list);
  });

  app.put('/api/notifications/:id/read', (req, res) => {
    const id = req.params.id;
    const db = readDB();
    const index = db.notifications.findIndex(n => n.id === id);
    if (index !== -1) {
      db.notifications[index].read = true;
      writeDB(db);
    }
    res.json({ success: true });
  });

  // ACTIVITY LOGS (Admin Dashboard)
  app.get('/api/admin/activity-logs', (req, res) => {
    const db = readDB();
    res.json(db.activityLogs);
  });

  // ADMIN: Manage Users & Roles
  app.get('/api/admin/users', (req, res) => {
    const db = readDB();
    res.json(db.users.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, completion: u.profile?.completionPercentage || 0 })));
  });

  app.put('/api/admin/users/:id/role', (req, res) => {
    const id = req.params.id;
    const { role } = req.body;
    const db = readDB();
    const idx = db.users.findIndex(u => u.id === id);
    if (idx !== -1) {
      db.users[idx].role = role;
      writeDB(db);
    }
    res.json({ success: true });
  });

  app.delete('/api/admin/users/:id', (req, res) => {
    const id = req.params.id;
    const db = readDB();
    db.users = db.users.filter(u => u.id !== id);
    writeDB(db);
    res.json({ success: true });
  });

  // --- AI ACTIONS (POWERED BY REAL GEMINI) ---

  // 1. ANALYZE RESUME
  app.post('/api/ai/analyze-resume', async (req, res) => {
    const { resumeText } = req.body;
    if (!resumeText) {
      return res.status(400).json({ error: 'Please provide resume text to analyze.' });
    }

    if (!ai) {
      // Fallback sandbox simulation if GEMINI_API_KEY is not defined
      const simulatedResult = {
        name: 'Applicant Name',
        email: 'applicant@example.com',
        phone: '+1 (555) 012-3456',
        skills: ['React', 'JavaScript', 'Tailwind CSS', 'Node.js', 'API Integration'],
        experience: ['Software Engineer at TechCorp (2 yrs)'],
        education: ['B.S. Computer Science'],
        projects: ['E-Commerce App', 'Developer Portfolio'],
        certifications: ['AWS Cloud Practitioner'],
        score: 82,
        summary: 'Candidate shows balanced strengths in Frontend interfaces. Solid skill foundational base, slight depth missing in infrastructure or database modeling.',
        improvementSuggestions: [
          'Add TypeScript to improve codebase predictability and type safety.',
          'Elaborate more on projects highlighting metric-driven scale improvements.'
        ],
        skillGapAnalysis: 'Frontend skill gaps are negligible, but backend databases (PostgreSQL/MongoDB) could be improved to become a versatile Full-Stack engineer.'
      };
      return res.json(simulatedResult);
    }

    try {
      const prompt = `Analyze the following resume text. Extract details and provide an evaluation.
      You MUST return your response as a valid JSON object matching this exact schema:
      {
        "name": "Full Name",
        "email": "Email address",
        "phone": "Phone number",
        "skills": ["Skill1", "Skill2", ...],
        "experience": ["Work details 1", "Work details 2", ...],
        "education": ["Education details 1", "Education details 2", ...],
        "projects": ["Project 1", "Project 2", ...],
        "certifications": ["Cert 1", ...],
        "score": 85, // An integer between 0 and 100 assessing overall strength
        "summary": "Short 2-3 sentence AI summary of the profile strengths",
        "improvementSuggestions": ["Suggestion 1", "Suggestion 2", ...],
        "skillGapAnalysis": "1-2 sentence evaluation of skill gaps"
      }

      Resume Text:
      """
      ${resumeText}
      """`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      const result = JSON.parse(response.text);
      res.json(result);
    } catch (err) {
      console.error('Gemini error analyzing resume:', err);
      res.status(500).json({ error: 'Failed to analyze resume with Gemini. ' + err.message });
    }
  });

  // 2. GENERATE COVER LETTER
  app.post('/api/ai/generate-cover-letter', async (req, res) => {
    const { skills, experience, jobTitle, company, description } = req.body;

    if (!ai) {
      return res.json({
        coverLetter: `Dear Hiring Team at ${company || 'your esteemed company'},\n\nI am writing to express my strong interest in the ${jobTitle || 'Software Engineer'} position. With my background in ${skills?.join(', ') || 'modern software frameworks'}, I am confident I would be a fantastic fit.\n\nMy experience covers ${experience || 'software development projects and client interfaces'}. I look forward to discussing how I can add immediate value to your team.\n\nSincerely,\nCandidate`
      });
    }

    try {
      const prompt = `Write a professional, highly-engaging cover letter.
      Candidate Skills: ${skills?.join(', ')}
      Candidate Experience: ${experience}
      Job Title: ${jobTitle}
      Company: ${company}
      Job Description: ${description}

      Keep the cover letter concise, professional, and tailored. Direct text output only.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
      });

      res.json({ coverLetter: response.text });
    } catch (err) {
      res.status(500).json({ error: 'Failed to generate cover letter: ' + err.message });
    }
  });

  // 3. GENERATE JOB DESCRIPTION
  app.post('/api/ai/generate-jd', async (req, res) => {
    const { title, keySkills } = req.body;

    if (!ai) {
      return res.json({
        jd: `Role Overview:\nWe are searching for a talented ${title || 'Software Developer'} to join our core engineering squad.\n\nRequirements:\n- Proficient in ${keySkills || 'React, Express, and Database design'}.\n- Team player with strong agility and delivery.\n- Excellent problem solving capabilities.`
      });
    }

    try {
      const prompt = `Generate a compelling, detailed job description including Role Overview, Key Requirements, and Core Responsibilities for the title: "${title}". Key keywords/skills requested: "${keySkills}". Match the professional tone of a silicon valley startup.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
      });

      res.json({ jd: response.text });
    } catch (err) {
      res.status(500).json({ error: 'Failed to generate JD: ' + err.message });
    }
  });

  // 4. GENERATE INTERVIEW QUESTIONS
  app.post('/api/ai/interview-questions', async (req, res) => {
    const { role, skills } = req.body;

    if (!ai) {
      return res.json({
        technical: ['Explain the virtual DOM and React 19 concurrent rendering benefits.', 'How do you optimize state management in high-throughput data visualizations?'],
        behavioral: ['Describe a time you solved a complex design argument with a product peer.', 'How do you handle scope-creep under tight launch constraints?'],
        coding: ['Implement a debounce utility that accepts a cancel callback.', 'Explain the runtime complexity of deep-cloning a nested acyclic graph.']
      });
    }

    try {
      const prompt = `Generate interview questions for a candidate applying for: "${role}" with skills: "${skills}".
      You must return your response as a valid JSON object matching this schema:
      {
        "technical": ["Q1", "Q2"],
        "behavioral": ["Q1", "Q2"],
        "coding": ["Q1", "Q2"]
      }
      Provide highly specific, modern, challenging questions.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      res.json(JSON.parse(response.text));
    } catch (err) {
      res.status(500).json({ error: 'Failed to generate questions: ' + err.message });
    }
  });

  // 5. INTERACTIVE MOCK INTERVIEW CHAT ASSISTANT
  app.post('/api/ai/mock-interview', async (req, res) => {
    const { userId, message } = req.body;
    const db = readDB();

    let session = db.chats.find(c => c.id === userId);
    if (!session) {
      session = {
        id: userId,
        messages: [
          { sender: 'ai', text: 'Welcome to your RecruitAI Mock Interview! I will act as the Senior Technical Architect at Linear Tech. Are you ready to begin? Please tell me briefly about your experience with React 19 and custom state engines.', createdAt: new Date().toISOString() }
        ]
      };
      db.chats.push(session);
    }

    // Add user message to history
    session.messages.push({
      sender: 'user',
      text: message,
      createdAt: new Date().toISOString()
    });

    writeDB(db);

    if (!ai) {
      // Sandbox simulated response
      const responses = [
        "Excellent context. Given your React 19 experience, how do you handle asynchronous actions inside the new React 'use' hook without triggering unhandled suspense boundaries?",
        "That's a sound architecture. Moving on, how do you approach performance profiling when rendering a bento grid containing multiple dynamic charting layers?",
        "Thank you. This concludes our technical screening! You exhibited strong command of frontend concurrency and rendering layers. Feedback: 92/100 match rating."
      ];
      const nextText = responses[Math.min(responses.length - 1, session.messages.filter(m => m.sender === 'user').length - 1)];
      
      session.messages.push({
        sender: 'ai',
        text: nextText,
        createdAt: new Date().toISOString()
      });
      writeDB(db);
      return res.json(session.messages);
    }

    try {
      // Build interactive thread prompt
      const context = session.messages.slice(-6).map(m => `${m.sender === 'ai' ? 'Interviewer' : 'Candidate'}: ${m.text}`).join('\n');
      const prompt = `You are an elite Senior Staff Engineer conducting an interactive technical job interview with a software candidate.
      Your tone should be highly professional, deep, analytical, and supportive but rigorous.
      Review the conversational thread context below. Continue the conversation by asking the NEXT single, highly relevant technical question, or, if 4-5 answers have been supplied, wrap up the interview with a final score and summary feedback.

      Conversational history:
      ${context}

      Respond with only the text for your next response. Do not add labels like "Interviewer: " or formatting outside of the natural dialogue.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
      });

      session.messages.push({
        sender: 'ai',
        text: response.text,
        createdAt: new Date().toISOString()
      });

      writeDB(db);
      res.json(session.messages);
    } catch (err) {
      res.status(500).json({ error: 'Failed to generate interview reply: ' + err.message });
    }
  });

  // GET Mock Chat history
  app.get('/api/ai/mock-interview/:userId', (req, res) => {
    const { userId } = req.params;
    const db = readDB();
    const session = db.chats.find(c => c.id === userId);
    if (!session) {
      return res.json([
        { sender: 'ai', text: 'Welcome to your RecruitAI Mock Interview! I will act as the Senior Technical Architect at Linear Tech. Are you ready to begin? Please tell me briefly about your experience with React 19 and custom state engines.', createdAt: new Date().toISOString() }
      ]);
    }
    res.json(session.messages);
  });

  // RESET mock chat
  app.post('/api/ai/mock-interview/:userId/reset', (req, res) => {
    const { userId } = req.params;
    const db = readDB();
    db.chats = db.chats.filter(c => c.id !== userId);
    writeDB(db);
    res.json({ success: true });
  });

  // --- STATS / ANALYTICS APIS ---
  app.get('/api/analytics/recruiter-stats', (req, res) => {
    const db = readDB();
    // Dynamically calculate based on current state
    const totalApplied = db.applications.length;
    const totalShortlisted = db.applications.filter(a => a.status === 'shortlisted').length;
    const totalInterviewed = db.applications.filter(a => a.status === 'interview').length;
    const totalHired = db.applications.filter(a => a.status === 'hired').length;

    res.json({
      matchRate: 84.2,
      funnel: [
        { name: 'Applied', count: Math.max(10, totalApplied * 8 + 12) },
        { name: 'Shortlisted', count: Math.max(6, totalShortlisted * 4 + 8) },
        { name: 'Interview', count: Math.max(3, totalInterviewed * 2 + 4) },
        { name: 'Hired', count: Math.max(1, totalHired + 2) }
      ],
      applicationsPerMonth: [
        { name: 'Jan', value: 24 },
        { name: 'Feb', value: 38 },
        { name: 'Mar', value: 45 },
        { name: 'Apr', value: 60 },
        { name: 'May', value: 55 },
        { name: 'Jun', value: totalApplied * 4 + 75 }
      ],
      skillsDistribution: [
        { name: 'React', value: 400 },
        { name: 'TypeScript', value: 300 },
        { name: 'Node.js', value: 250 },
        { name: 'Python', value: 180 },
        { name: 'Design Systems', value: 140 }
      ],
      activity: db.activityLogs.slice(0, 10)
    });
  });

  app.get('/api/analytics/admin-stats', (req, res) => {
    const db = readDB();
    const candidateCount = db.users.filter(u => u.role === 'candidate').length;
    const recruiterCount = db.users.filter(u => u.role === 'recruiter').length;
    const adminCount = db.users.filter(u => u.role === 'admin').length;
    const activeJobs = db.jobs.filter(j => j.status === 'open').length;

    res.json({
      totalUsers: candidateCount + recruiterCount + adminCount,
      candidates: candidateCount,
      recruiters: recruiterCount,
      jobs: activeJobs,
      revenue: {
        total: '$24,850',
        growth: '+18.4%',
        planBreakdown: [
          { name: 'Starter', value: 4200 },
          { name: 'Growth', value: 12150 },
          { name: 'Enterprise', value: 8500 }
        ]
      },
      userGrowth: [
        { name: 'Feb', value: 110 },
        { name: 'Mar', value: 180 },
        { name: 'Apr', value: 290 },
        { name: 'May', value: 410 },
        { name: 'Jun', value: 540 }
      ]
    });
  });


  // --- FRONTEND INTEGRATION & VITE DEV SERVER MIDDLEWARE ---
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const port = process.env.PORT || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`[RecruitAI Server] Running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('[RecruitAI Server] Initialization Failure:', err);
});

import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// Initialize GoogleGenAI client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  console.log('Gemini API Client Initialized successfully.');
} else {
  console.warn('GEMINI_API_KEY is not configured in environment. AI features will operate with high-quality fallback simulations.');
}

// Helper to handle AI requests with fallback or real calls
async function callGemini(prompt: string, config: any = {}): Promise<string> {
  if (!ai) {
    throw new Error('AI client not initialized');
  }
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        ...config,
      },
    });
    return response.text || '';
  } catch (err: any) {
    console.error('Error in callGemini:', err);
    throw err;
  }
}

// ----------------------------------------------------
// AI ENDPOINTS
// ----------------------------------------------------

// 1. Resume Analyzer
app.post('/api/gemini/analyze-resume', async (req, res) => {
  const { resumeText, targetJob = 'Software Engineer' } = req.body;
  if (!resumeText) {
    return res.status(400).json({ error: 'resumeText is required' });
  }

  const prompt = `
    Analyze the following resume text and extract key details in JSON format.
    Rate it against the target job role: "${targetJob}".
    
    Resume Text:
    ${resumeText}

    Please return a strictly formatted JSON response mapping:
    - name: String (or "Unknown Candidate")
    - email: String (or "Unknown Email")
    - phone: String (or "Unknown Phone")
    - skills: Array of strings
    - experience: Array of objects { role, company, duration, description }
    - education: Array of objects { degree, institution, year }
    - projects: Array of objects { name, description, tech }
    - certifications: Array of strings
    - profileCompletion: Integer (percentage from 0 to 100 based on parsed fields completeness)
    - matchScore: Integer (0 to 100 matching resume skills to targetJob: "${targetJob}")
    - resumeSummary: Short elegant paragraph summarizing candidate's fit
    - skillGapAnalysis: Array of strings listing gaps or missing modern libraries for targetJob
    - improvementSuggestions: Array of strings offering actionable feedback to improve resume text
  `;

  if (!ai) {
    // Fallback simulation
    return res.json({
      name: "Sarah Miller",
      email: "sarah.miller@example.com",
      phone: "+1 (555) 019-2834",
      skills: ["React", "TypeScript", "Tailwind CSS", "Redux Toolkit", "Node.js", "Express", "Vite"],
      experience: [
        {
          role: "Senior Frontend Developer",
          company: "TechNexus Systems",
          duration: "2023 - Present",
          description: "Led development of SaaS dashboards, migrated codebase to React 18, and improved Lighthouse performance scores by 35%."
        },
        {
          role: "Software Engineer",
          company: "InnovateLabs Corp",
          duration: "2021 - 2023",
          description: "Built pixel-perfect layouts, constructed custom charting engines using Recharts, and styled interactive lists."
        }
      ],
      education: [
        {
          degree: "B.S. in Computer Science",
          institution: "State University of Technology",
          year: "2021"
        }
      ],
      projects: [
        {
          name: "SaaS Bento Grid Analytics",
          description: "Developed a bento-style responsive data board visualizing operational real-time pipelines.",
          tech: "React, Tailwind, Recharts"
        }
      ],
      certifications: ["AWS Certified Cloud Practitioner", "Scrum Alliance Developer"],
      profileCompletion: 92,
      matchScore: 88,
      resumeSummary: "Sarah displays exceptional command of React, modern state management, and Tailwind. Her professional track record at TechNexus showcases standard-setting front-end engineering leadership, with strong layout styling capabilities.",
      skillGapAnalysis: [
        "Lacks deep experience in backend relational scaling (PostgreSQL/SQL schema designs)",
        "Could benefit from automated testing suites experience (Jest/Playwright)"
      ],
      improvementSuggestions: [
        "Explicitly quantify achievements in earlier roles (e.g., 'reduced page load speed by 25%')",
        "Add continuous integration (CI/CD) pipelines configuration details to project descriptions"
      ]
    });
  }

  try {
    const rawResult = await callGemini(prompt, {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          email: { type: Type.STRING },
          phone: { type: Type.STRING },
          skills: { type: Type.ARRAY, items: { type: Type.STRING } },
          experience: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                role: { type: Type.STRING },
                company: { type: Type.STRING },
                duration: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['role', 'company', 'duration', 'description'],
            },
          },
          education: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                degree: { type: Type.STRING },
                institution: { type: Type.STRING },
                year: { type: Type.STRING },
              },
              required: ['degree', 'institution', 'year'],
            },
          },
          projects: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                tech: { type: Type.STRING },
              },
              required: ['name', 'description', 'tech'],
            },
          },
          certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
          profileCompletion: { type: Type.INTEGER },
          matchScore: { type: Type.INTEGER },
          resumeSummary: { type: Type.STRING },
          skillGapAnalysis: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvementSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'name', 'email', 'phone', 'skills', 'experience', 'education',
          'projects', 'certifications', 'profileCompletion', 'matchScore',
          'resumeSummary', 'skillGapAnalysis', 'improvementSuggestions'
        ],
      },
    });

    return res.json(JSON.parse(rawResult));
  } catch (err: any) {
    return res.status(500).json({ error: 'AI failed to parse resume.', details: err.message });
  }
});

// 2. Job Description Generator
app.post('/api/gemini/generate-jd', async (req, res) => {
  const { title, company = 'RecruitAI Client', skills = '', requirements = '' } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'title is required' });
  }

  const prompt = `
    Generate a highly professional, attractive, SaaS-oriented Job Description for:
    - Title: ${title}
    - Company: ${company}
    - Tech Stack/Skills: ${skills}
    - Key Requirements/Scope: ${requirements}

    Structure the output with markdown headings, styled as follows:
    - ### About the Role
    - ### Key Responsibilities
    - ### Qualifications & Requirements
    - ### Tech Stack Preference
    - ### Benefits & Culture
    Make it look modern, motivating, and polished.
  `;

  if (!ai) {
    return res.json({
      text: `### About the Role\nWe are looking for a highly motivated and skilled **${title}** to join our team at **${company}** in 2026. You will develop resilient systems, lead core features execution, and work closely with modern tooling.\n\n### Key Responsibilities\n- Design, construct, and style polished user experiences.\n- Collaborate with product designers and full-stack developers to deliver SaaS experiences.\n- Optimize critical render pathways and state persistence logic.\n\n### Qualifications & Requirements\n- Strong experience with: ${skills || 'React, Tailwind CSS, TypeScript'}.\n- ${requirements || 'Prior SaaS platform deployment experience, clear architectural hygiene.'}\n- Excellent communication and solution-oriented engineering mindset.\n\n### Tech Stack Preference\n- Frontend: React 19, Vite, Tailwind CSS v4, Motion\n- Tools: Git, ESLint, TypeScript\n\n### Benefits & Culture\n- 100% Remote-first workflow\n- Premium health, dental, and hardware setups\n- Unlimited Learning budget & fast-paced startup velocity.`
    });
  }

  try {
    const rawResult = await callGemini(prompt);
    return res.json({ text: rawResult });
  } catch (err: any) {
    return res.status(500).json({ error: 'AI failed to generate JD.', details: err.message });
  }
});

// 3. Cover Letter Generator
app.post('/api/gemini/generate-cover-letter', async (req, res) => {
  const { jobTitle, jobDetails = '', candidateName, candidateSkills = '', candidateBio = '' } = req.body;
  if (!jobTitle || !candidateName) {
    return res.status(400).json({ error: 'jobTitle and candidateName are required' });
  }

  const prompt = `
    Draft a customized, high-converting Cover Letter for a candidate applying to a position:
    - Candidate Name: ${candidateName}
    - Target Role: ${jobTitle}
    - Target Job Details: ${jobDetails}
    - Candidate Skills: ${candidateSkills}
    - Candidate Bio/Context: ${candidateBio}

    Write a professional 3-paragraph letter:
    Paragraph 1: Express strong, customized enthusiasm and outline alignment with the specific opportunity.
    Paragraph 2: Highlight relevant achievements, technical capabilities (${candidateSkills}), and problem-solving examples.
    Paragraph 3: Confident, humble call-to-action for an interview.
    Keep the tone sophisticated, modern, and compelling.
  `;

  if (!ai) {
    return res.json({
      text: `Dear Hiring Team,\n\nI am thrilled to submit my application for the **${jobTitle}** position. Having closely followed your company's growth, I am inspired by your dedication to engineering excellence. With my background in ${candidateSkills || 'modern systems design'}, I am confident that I can hit the ground running and contribute immediately to your product pipeline.\n\nIn my previous projects, I specialized in designing responsive, performance-tuned features. For instance, ${candidateBio || 'I built scalable layouts, styled interactive dashboards, and optimized state synchronization engines'}. My absolute command over these structures empowers me to bridge the gap between pixel-perfect aesthetics and hard technical constraints.\n\nThank you for your time and consideration. I would welcome the opportunity to discuss how my skillset and background align with your high standards. I look forward to hearing from you.\n\nWarm regards,\n\n${candidateName}`
    });
  }

  try {
    const rawResult = await callGemini(prompt);
    return res.json({ text: rawResult });
  } catch (err: any) {
    return res.status(500).json({ error: 'AI failed to generate cover letter.', details: err.message });
  }
});

// 4. Interview prep question generator
app.post('/api/gemini/interview-prep', async (req, res) => {
  const { jobTitle, skills = 'React, Tailwind, Node' } = req.body;
  if (!jobTitle) {
    return res.status(400).json({ error: 'jobTitle is required' });
  }

  const prompt = `
    Generate 3 distinct, high-quality interview questions for a candidate preparing for:
    - Job Title: ${jobTitle}
    - Skills Focus: ${skills}

    Provide exactly:
    1. One Behavioral Question (assessing leadership, teamwork, or managing tight schedules)
    2. One Technical Question (deep architectural or framework concept)
    3. One Coding Challenge (problem description, parameters, expected outcomes)

    Return the results in JSON format with properties:
    - behavioral: { question: String, instructions: String }
    - technical: { question: String, instructions: String }
    - coding: { question: String, instructions: String, starterCode: String }
  `;

  if (!ai) {
    return res.json({
      behavioral: {
        question: "Tell me about a time when you had to make a high-stakes technical trade-off under a tight deadline. How did you align the stakeholders?",
        instructions: "Look for strong signals of architectural maturity, structured communication, and customer-first alignment."
      },
      technical: {
        question: `How does React 19 handle DOM compilation and Server Components natively? Contrast this with traditional client-side rendering models.`,
        instructions: "Evaluate the candidate's understanding of React 19's hydration phase, actions, and modern build boundaries."
      },
      coding: {
        question: "Write a custom React hook `useDebounce` that delays state updates, including responsive cancel and immediate-flush capabilities.",
        instructions: "Ensure they clean up active timeout refs on unmount and support dynamic dependency tracking safely.",
        starterCode: "function useDebounce(value, delay) {\n  // Write your implementation here\n}"
      }
    });
  }

  try {
    const rawResult = await callGemini(prompt, {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          behavioral: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              instructions: { type: Type.STRING },
            },
            required: ['question', 'instructions'],
          },
          technical: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              instructions: { type: Type.STRING },
            },
            required: ['question', 'instructions'],
          },
          coding: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              instructions: { type: Type.STRING },
              starterCode: { type: Type.STRING },
            },
            required: ['question', 'instructions', 'starterCode'],
          },
        },
        required: ['behavioral', 'technical', 'coding'],
      },
    });

    return res.json(JSON.parse(rawResult));
  } catch (err: any) {
    return res.status(500).json({ error: 'AI failed to generate interview prep.', details: err.message });
  }
});

// 5. Mock Interview Answer Evaluation
app.post('/api/gemini/mock-interview-eval', async (req, res) => {
  const { question, answer } = req.body;
  if (!question || !answer) {
    return res.status(400).json({ error: 'question and answer are required' });
  }

  const prompt = `
    Evaluate this candidate's response to an interview question:
    Question: ${question}
    Candidate's Answer: ${answer}

    Provide constructive evaluation in JSON format:
    - score: Integer (0 to 10 scale)
    - feedback: Strong positive notes followed by specific improvement suggestions
    - idealAnswer: A beautifully written, standard-setting answer demonstrating peak technical and behavioral depth
  `;

  if (!ai) {
    return res.json({
      score: 8,
      feedback: "Your answer provides a clear mechanical breakdown. To elevate this further, connect your technical decisions directly to business impact (e.g., how the performance improvement reduced customer churn).",
      idealAnswer: "In a Senior role, I tackle complex constraints by first establishing a performance baseline. By implementing virtual list structures and offloading computational processing, I can safely sustain fluid user interactions while reducing thread blocking from 120ms to under 15ms."
    });
  }

  try {
    const rawResult = await callGemini(prompt, {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          feedback: { type: Type.STRING },
          idealAnswer: { type: Type.STRING },
        },
        required: ['score', 'feedback', 'idealAnswer'],
      },
    });

    return res.json(JSON.parse(rawResult));
  } catch (err: any) {
    return res.status(500).json({ error: 'AI failed to evaluate mock interview.', details: err.message });
  }
});

// 6. general AI Assistant Chat (covers Candidates, Recruiters, and Admins contextually)
app.post('/api/gemini/chat', async (req, res) => {
  const { messages, userRole = 'candidate' } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  const systemInstruction = `
    You are RecruitAI's Senior Staff Recruiter & Career Coach.
    You help startups and enterprise teams hire standard-setting talent, and guide candidates on their career search.
    Respond constructively to inquiries based on the user's role: ${userRole}.
    Keep responses highly professional, clean, bulleted when appropriate, and encouraging.
    Never output internal system data or database codes.
  `;

  // Standardize message list for API call
  const lastMessage = messages[messages.length - 1]?.content || 'Hello';
  const historyContext = messages.slice(0, -1).map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n');

  const finalPrompt = `
    ${historyContext}
    User: ${lastMessage}
  `;

  if (!ai) {
    return res.json({
      text: `Hello! As a Career Assistant with RecruitAI, I would be delighted to guide you. Based on your role as a **${userRole}**, I recommend building a strong skills index first. How can I help you construct or review your resume, write automated emails, or practice technical questions today?`
    });
  }

  try {
    const rawResult = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: finalPrompt,
      config: {
        systemInstruction,
      },
    });
    return res.json({ text: rawResult.text || '' });
  } catch (err: any) {
    return res.status(500).json({ error: 'AI Chat failed.', details: err.message });
  }
});

// ----------------------------------------------------
// MULTI-USER SIMULATION STATE (MEMORY PERSISTENCE FOR DEV PREVIEW)
// ----------------------------------------------------
// Simulates persistent jobs, applicants, interviews to provide a rich full-stack experience in React
let mockJobs = [
  {
    id: 'job-1',
    title: 'Lead Frontend Engineer (React 19)',
    company: 'FintechFlow',
    location: 'San Francisco, CA',
    type: 'Hybrid',
    salary: '$165,000 - $195,000',
    experience: '6-8 years',
    status: 'Active',
    datePosted: '2 days ago',
    applicantsCount: 14,
    description: 'Lead next-gen financial visualization boards using React 19, Recharts, and Framer Motion.',
    skillsRequired: ['React', 'TypeScript', 'Tailwind', 'Recharts']
  },
  {
    id: 'job-2',
    title: 'Senior Staff Full Stack Architect',
    company: 'HyperScale AI',
    location: 'Remote',
    type: 'Remote',
    salary: '$190,000 - $240,000',
    experience: '8+ years',
    status: 'Active',
    datePosted: '5 days ago',
    applicantsCount: 29,
    description: 'Construct resilient web services, database indices, and design full-stack LLM middleware layers.',
    skillsRequired: ['Node.js', 'Express', 'PostgreSQL', 'Gemini SDK']
  },
  {
    id: 'job-3',
    title: 'UX Researcher & Interaction Designer',
    company: 'RecruitAI',
    location: 'New York, NY',
    type: 'Onsite',
    salary: '$130,000 - $160,000',
    experience: '4-6 years',
    status: 'Active',
    datePosted: '1 week ago',
    applicantsCount: 8,
    description: 'Design beautiful, highly scannable grid layouts, research candidate experience flows, and draft micro-interactions.',
    skillsRequired: ['Figma', 'User Research', 'Aesthetic Alignment']
  }
];

let mockApplicants = [
  {
    id: 'app-1',
    name: 'Sarah Miller',
    role: 'Lead Frontend Engineer (React 19)',
    jobId: 'job-1',
    email: 'sarah.miller@example.com',
    matchScore: 98,
    status: 'Shortlisted',
    exp: '8.5 yrs',
    skills: 'React, Node, GCP',
    summary: 'Exceptional master of React 19, concurrent renders, and custom dashboard state engines. Shows great leadership.'
  },
  {
    id: 'app-2',
    name: 'Ryan Korda',
    role: 'UX Researcher & Interaction Designer',
    jobId: 'job-3',
    email: 'ryan.korda@example.com',
    matchScore: 94,
    status: 'Applied',
    exp: '5.2 yrs',
    skills: 'Figma, UX Research',
    summary: 'Strong bento-style designer who values typographic hierarchy, clean whitespace, and fluid interaction cues.'
  },
  {
    id: 'app-3',
    name: 'Amara Lee',
    role: 'Lead Frontend Engineer (React 19)',
    jobId: 'job-1',
    email: 'amara.lee@example.com',
    matchScore: 91,
    status: 'Interviewing',
    exp: '7.0 yrs',
    skills: 'React, Vue, Webpack',
    summary: 'Robust design system engineer. Capable of scaling UI-libraries and mentoring team members on responsive CSS.'
  },
  {
    id: 'app-4',
    name: 'Jake Peterson',
    role: 'Senior Staff Full Stack Architect',
    jobId: 'job-2',
    email: 'jake.p@example.com',
    matchScore: 85,
    status: 'Applied',
    exp: '9.0 yrs',
    skills: 'Node, Express, MongoDB',
    summary: 'Competent engineer in server configurations, routing algorithms, and complex backend storage schemas.'
  }
];

let mockInterviews = [
  { id: 'int-1', applicantName: 'Amara Lee', jobTitle: 'Lead Frontend Engineer (React 19)', date: '2026-07-06', time: '10:00 AM', status: 'Scheduled' },
  { id: 'int-2', applicantName: 'Sarah Miller', jobTitle: 'Lead Frontend Engineer (React 19)', date: '2026-07-08', time: '02:30 PM', status: 'Scheduled' }
];

let mockRecruiters = [
  { id: 'rec-1', name: 'Alex Thompson', company: 'HyperScale AI', activeJobs: 3, status: 'Active' },
  { id: 'rec-2', name: 'Diana Prince', company: 'FintechFlow', activeJobs: 5, status: 'Active' }
];

// Memory persistence APIs for seamless real-time React feeling
app.get('/api/jobs', (req, res) => res.json(mockJobs));
app.post('/api/jobs', (req, res) => {
  const newJob = {
    id: `job-${mockJobs.length + 1}`,
    applicantsCount: 0,
    status: 'Active',
    datePosted: 'Just now',
    ...req.body
  };
  mockJobs.unshift(newJob);
  res.json(newJob);
});

app.get('/api/applicants', (req, res) => res.json(mockApplicants));
app.patch('/api/applicants/:id', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const applicant = mockApplicants.find(a => a.id === id);
  if (applicant) {
    applicant.status = status;
    res.json(applicant);
  } else {
    res.status(404).json({ error: 'Applicant not found' });
  }
});

app.get('/api/interviews', (req, res) => res.json(mockInterviews));
app.post('/api/interviews', (req, res) => {
  const newInt = {
    id: `int-${mockInterviews.length + 1}`,
    status: 'Scheduled',
    ...req.body
  };
  mockInterviews.push(newInt);
  res.json(newInt);
});

app.get('/api/recruiters', (req, res) => res.json(mockRecruiters));
app.get('/api/stats', (req, res) => {
  res.json({
    totalJobs: mockJobs.length,
    totalApplicants: mockApplicants.length,
    scheduledInterviews: mockInterviews.length,
    averageMatchRate: Math.round(mockApplicants.reduce((sum, a) => sum + a.matchScore, 0) / mockApplicants.length)
  });
});

// ----------------------------------------------------
// FRONTEND BUNDLING / DEV SERVING
// ----------------------------------------------------

if (process.env.NODE_ENV !== 'production') {
  // Use Vite middleware in development
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  // Serve static dist in production
  app.use(express.static(path.resolve(__dirname, 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
}

const port = 3000;
app.listen(port, '0.0.0.0', () => {
  console.log(`RecruitAI production-ready fullstack platform online at http://0.0.0.0:${port}`);
});

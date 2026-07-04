import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  getDocs, 
  addDoc, 
  setDoc, 
  doc, 
  getDoc,
  query, 
  where, 
  onSnapshot,
  updateDoc,
  orderBy,
  serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || 'default');
const googleProvider = new GoogleAuthProvider();

// Register with email and password using Firebase Authentication
export const registerWithEmailPassword = async (email, password, name, role) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    const userRef = doc(db, 'users', user.uid);
    const profile = role === 'candidate' ? {
      title: 'New Software Professional',
      skills: [],
      experience: '',
      education: '',
      score: 0,
      completionPercentage: 10,
      parsedData: {}
    } : null;

    const company = role === 'recruiter' ? {
      name: 'New Company Inc.',
      description: 'Building the future.',
      logo: 'NC'
    } : null;

    const userData = {
      id: user.uid,
      name,
      email,
      role,
      profile,
      company,
      createdAt: new Date().toISOString()
    };

    await setDoc(userRef, userData);
    return userData;
  } catch (error) {
    console.error("Firebase Auth Registration Error: ", error);
    throw error;
  }
};

// Login with email and password using Firebase Authentication
export const loginWithEmailPassword = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      return { id: user.uid, ...userSnap.data() };
    }
    
    // Fallback if auth profile was not written to Firestore
    const userData = {
      id: user.uid,
      name: user.displayName || email.split('@')[0],
      email: email,
      role: 'candidate',
      profile: {
        title: 'Software Engineer',
        skills: ['React', 'JavaScript'],
        experience: '',
        education: '',
        score: 50,
        completionPercentage: 20,
        parsedData: {}
      },
      createdAt: new Date().toISOString()
    };
    await setDoc(userRef, userData);
    return userData;
  } catch (error) {
    console.error("Firebase Auth Login Error: ", error);
    throw error;
  }
};

// Google login
export const loginWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    
    // Check if user document exists in Firestore, if not create one
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    
    let role = 'candidate'; // Default role is candidate for new signups
    let profile = {
      title: 'Full Stack Engineer',
      skills: ['React', 'JavaScript', 'Tailwind CSS'],
      experience: 'Experienced developer ready for new opportunities.',
      education: 'Self-taught / Degree',
      score: 75,
      completionPercentage: 50,
      parsedData: {
        name: user.displayName,
        email: user.email,
        skills: ['React', 'JavaScript', 'Tailwind CSS']
      }
    };
    
    if (userSnap.exists()) {
      role = userSnap.data().role || 'candidate';
      profile = userSnap.data().profile || profile;
    } else {
      // Create user document for Google Login
      await setDoc(userRef, {
        id: user.uid,
        name: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
        role: role,
        profile: profile,
        createdAt: new Date().toISOString()
      });
    }
    
    return {
      id: user.uid,
      name: user.displayName,
      email: user.email,
      photoURL: user.photoURL,
      role: role,
      profile: profile
    };
  } catch (error) {
    console.error("Google Sign-In Error: ", error);
    throw error;
  }
};

// Logout
export const logoutUser = async () => {
  await signOut(auth);
};

// Database Seeding to Firestore if empty, ensuring premium out-of-the-box experience
export const seedInitialDatabase = async () => {
  try {
    const jobsSnap = await getDocs(collection(db, 'jobs'));
    if (jobsSnap.empty) {
      console.log('Seeding initial data into Firestore...');
      
      // Default initial jobs
      const initialJobs = [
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
        },
        {
          id: 'job_3',
          title: 'Full Stack Engineer (Vite + Node)',
          company: 'RecruitAI Solutions',
          recruiterId: 'usr_rec_1',
          description: 'Join us to scale our automated candidate matching systems and real-time review interfaces. You will work extensively with Google Gemini and cloud databases.',
          requirements: 'Solid full-stack credentials in React, Node.js, Express, and cloud hosting.',
          location: 'Austin, TX',
          experienceLevel: 'Mid-Level (2-4 yrs)',
          salary: '$120,000 - $150,000',
          type: 'Full-time',
          workplace: 'On-site',
          status: 'open',
          createdAt: new Date().toISOString()
        }
      ];

      for (const job of initialJobs) {
        await setDoc(doc(db, 'jobs', job.id), job);
      }

      // Initial applications
      const initialApps = [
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
      ];

      for (const app of initialApps) {
        await setDoc(doc(db, 'applications', app.id), app);
      }

      // Initial interviews
      const initialInterviews = [
        {
          id: 'int_1',
          applicationId: 'app_1',
          date: '2026-07-10',
          time: '10:00 AM',
          type: 'Technical Screening',
          meetingLink: 'https://meet.google.com/abc-defg-hij',
          status: 'scheduled'
        }
      ];

      for (const interview of initialInterviews) {
        await setDoc(doc(db, 'interviews', interview.id), interview);
      }

      // Initial notifications
      const initialNotifications = [
        {
          id: 'not_1',
          userId: 'usr_cand_1',
          message: 'Your application for Senior Staff Frontend Developer has been Shortlisted! Interview scheduled.',
          type: 'Interview Scheduled',
          read: false,
          createdAt: new Date().toISOString()
        }
      ];

      for (const notification of initialNotifications) {
        await setDoc(doc(db, 'notifications', notification.id), notification);
      }

      // Seed core personas as Firestore users
      const initialUsers = [
        {
          id: 'usr_cand_1',
          name: 'Sarah Miller',
          email: 'sarah@recruitai.io',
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
          role: 'admin'
        }
      ];

      for (const u of initialUsers) {
        await setDoc(doc(db, 'users', u.id), u);
      }

      // Initial logs
      const initialLogs = [
        {
          id: 'log_1',
          user: 'Alex Mercer',
          action: 'Created Job Opening: Senior Staff Frontend Developer',
          timestamp: new Date().toISOString()
        },
        {
          id: 'log_2',
          user: 'Sarah Miller',
          action: 'Applied to Job: Senior Staff Frontend Developer',
          timestamp: new Date().toISOString()
        }
      ];

      for (const log of initialLogs) {
        await setDoc(doc(db, 'activityLogs', log.id), log);
      }

      console.log('Seeding initial data into Firestore completed!');
    }
  } catch (error) {
    console.error('Error seeding initial data:', error);
  }
};

export { app, auth, db, googleProvider };

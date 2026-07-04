# RecruitAI Security Specification

## Data Invariants
1. **User Accounts**: A user profile can only be created or modified by the authenticated user whose `uid` matches the document's ID (`request.auth.uid == userId`).
2. **Job Listings**: Only recruiters and admins can create, update, or delete job listings. Candidates can only read open job listings.
3. **Applications**: Candidates can only create applications for themselves, and only if they are logged in and have a candidate role. Candidates can only read their own applications. Recruiters can read all applications.
4. **Interviews**: Only recruiters and admins can schedule or update interviews. Candidates can only read scheduled interviews for their own applications.
5. **Notifications**: Users can only read and update (e.g., mark as read) notifications sent specifically to them (`resource.data.userId == request.auth.uid`).
6. **Activity Logs**: Only admins can read activity logs.

## The "Dirty Dozen" Malicious Payloads
Here are 12 specific payloads designed to breach identity, integrity, or state boundaries, and which are blocked by our fortress rules:

1. **Identity Spoofing (Users)**: Attempting to create or update another user's profile document.
2. **Self-Assigned Admin Role**: Attempting to register or upgrade a profile directly to `role: 'admin'`.
3. **Unauthorized Job Posting**: Attempting to create a job listing as an unauthenticated user or as a candidate.
4. **Malicious Job Deletion**: Attempting to delete a job listing as a candidate.
5. **Ghost Application**: Attempting to create a job application on behalf of a different user.
6. **Forged Application Score**: A candidate submitting an application with an artificially injected perfect `matchScore` of `100`.
7. **Application Status Hijacking**: A candidate trying to transition their application status from `'applied'` to `'shortlisted'` or `'hired'`.
8. **Malicious Interview Scheduling**: A candidate scheduling or rescheduling their own interview without recruiter approval.
9. **Notification Hijacking**: An authenticated user attempting to read another user's notifications.
10. **Malicious Log Tampering**: Attempting to write or overwrite system-generated activity logs.
11. **Denial of Wallet ID Poisoning**: Trying to create a document with a 1.5KB string containing junk characters as the document ID.
12. **PII Data Leak**: Attempting to query the entire `users` collection to scrape email addresses of candidates.

## Test Cases for Security Verification
All of the "Dirty Dozen" payloads above will trigger `PERMISSION_DENIED` under our production rules.

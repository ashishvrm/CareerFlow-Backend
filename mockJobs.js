// No time to scrape live jobs from linkedin or anythign - Tedious work to do, its mocked here:
function loadMockJobs() {
  const now = Date.now();
  return [
    {
      jobId: "mock_001",
      title: "Frontend Engineer (React/TypeScript)",
      company: "Pinecone Labs",
      location: "Remote",
      jd_text:
        "We need a frontend engineer with React, TypeScript, testing, accessibility, and performance skills. Nice: Node APIs.",
      url: "https://example.com/jobs/1",
      posted_at: now - 86400000,
    },
    {
      jobId: "mock_002",
      title: "Engineering Manager - Web",
      company: "Aurora Platforms",
      location: "Bengaluru",
      jd_text:
        "Lead a web team. Experience mentoring 6-8 engineers, React, Node, observability, delivery. Bonus: SEO experience.",
      url: "https://example.com/jobs/2",
      posted_at: now - 2 * 86400000,
    },
    {
      jobId: "mock_003",
      title: "Senior Frontend Architect",
      company: "Northwind Digital",
      location: "Remote",
      jd_text:
        "Own frontend architecture: React 18, SSR, TypeScript. Collaborate with design and product. Lead by example.",
      url: "https://example.com/jobs/3",
      posted_at: now - 3 * 86400000,
    },
    {
      jobId: "mock_004",
      title: "Full Stack Engineer (Node + React)",
      company: "BrightSeed",
      location: "Delhi NCR",
      jd_text:
        "Build features across Node/Express APIs and React UI. Testing and CI/CD required. Cloud experience preferred.",
      url: "https://example.com/jobs/4",
      posted_at: now - 4 * 86400000,
    },
    {
      jobId: "mock_005",
      title: "Lead UI Engineer",
      company: "VectorWorks",
      location: "Remote",
      jd_text:
        "Lead UI development, mentor engineers, ensure accessibility, ship fast. React/TS a must; Node nice-to-have.",
      url: "https://example.com/jobs/5",
      posted_at: now - 5 * 86400000,
    },
  ];
}

module.exports = { loadMockJobs };
/**
 * The 3D film: one LifeHerba booking followed down a five-storey building.
 * Titles are set in Redound, which has no digits or commas: keep both in the body.
 * Every claim here comes from content/experience.ts and content/projects.ts.
 */
export type FilmShot = {
  id: string;
  /** Floor number on the lift panel. The wide shots at each end have none. */
  floor?: number;
  label: string;
  title: string;
  body: string;
};

export const filmShots: FilmShot[] = [
  {
    id: "intro",
    label: "Outside",
    title: "LifeHerba from app to server",
    body: "I'm the lead developer on this telehealth platform. Scroll to go through each part of it.",
  },
  {
    id: "interface",
    floor: 5,
    label: "App",
    title: "Mobile app and admin console",
    body: "Patients book consultations, order medicines and reserve wellness centres. Staff use a React admin console.",
  },
  {
    id: "api",
    floor: 4,
    label: "API",
    title: "API and payments",
    body: "A NestJS API with 288 REST endpoints. Payments go through Razorpay and are confirmed by verified webhooks.",
  },
  {
    id: "calls",
    floor: 3,
    label: "Calls",
    title: "Video consultations",
    body: "Self-hosted WebRTC calls between patient and doctor, over Socket.IO and Redis.",
  },
  {
    id: "cloud",
    floor: 2,
    label: "Servers",
    title: "Docker on AWS",
    body: "The containers run on EC2. The database is on RDS.",
  },
  {
    id: "operations",
    floor: 1,
    label: "Monitoring",
    title: "TechOps at Paytm",
    body: "I was a TechOps intern in August and September 2026, working on system monitoring and technical support.",
  },
  {
    id: "outro",
    label: "Whole building",
    title: "More projects",
    body: "LifeHerba is one of five live sites I've worked on.",
  },
];

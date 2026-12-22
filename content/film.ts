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
    title: "Follow one booking through the building",
    body: "Someone books a consultation on LifeHerba. Scroll to see what I built to handle it, floor by floor.",
  },
  {
    id: "interface",
    floor: 5,
    label: "Interface",
    title: "It starts on a screen",
    body: "Consultations, wellness centres and a pharmacy in one place. I lead development on the mobile app and the React admin console.",
  },
  {
    id: "api",
    floor: 4,
    label: "API",
    title: "The right endpoint picks it up",
    body: "The wall has 288 slots, one for each REST endpoint in the NestJS API. Razorpay takes the payment and a verified webhook confirms it.",
  },
  {
    id: "calls",
    floor: 3,
    label: "Calls",
    title: "The video call connects",
    body: "Calls run on WebRTC that I host myself, with Socket.IO and Redis behind them.",
  },
  {
    id: "cloud",
    floor: 2,
    label: "Cloud",
    title: "All of it runs in Docker on AWS",
    body: "The containers live on EC2 and the database on RDS.",
  },
  {
    id: "operations",
    floor: 1,
    label: "Operations",
    title: "Then somebody has to watch it",
    body: "I trained on that side at Paytm as a TechOps intern: system monitoring, technical operations and support.",
  },
  {
    id: "outro",
    label: "Whole building",
    title: "I build it and I run it",
    body: "Drag the building to look around, or pick a floor to go back in.",
  },
];

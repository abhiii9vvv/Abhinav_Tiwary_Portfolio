import { profile } from "@/content/profile";
import { experience } from "@/content/experience";
import { featuredProjects } from "@/content/projects";
import { achievements, certifications, education } from "@/content/achievements";
import { stackLayers } from "@/content/skills";

/**
 * Tivi's set questions. Answers are built from the same content files the
 * pages use, so they never drift from what the site says.
 */

export type TiviLink = { label: string; href: string } | { label: string; copy: string };
export type TiviAnswer = { id: string; q: string; a: string; links?: TiviLink[] };

const list = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const current = experience.find((e) => e.current);
const past = experience.filter((e) => !e.current);
const skill = (label: string) => stackLayers.find((g) => g.label === label)?.items ?? [];

export const TIVI_GREETING = `Hi, I'm Tivi! I can tell you about ${profile.firstName}. Pick a question.`;

export const TIVI_QA: TiviAnswer[] = [
  {
    id: "who",
    q: `Who is ${profile.firstName}?`,
    a: `${profile.name} is a ${profile.role.toLowerCase()} based in ${profile.location}. ${profile.headline.replace(/^Full-stack and cloud engineer who /, "He ")}`,
    links: [{ label: "About him", href: "/about" }],
  },
  {
    id: "now",
    q: "What is he working on now?",
    a: current
      ? `He is the ${current.role} at ${current.org}. ${current.highlight ? `So far: ${current.highlight}.` : ""}`
      : profile.subheadline,
    links: [{ label: "See the project", href: "/work" }],
  },
  {
    id: "built",
    q: "What has he built?",
    a: `Highlights: ${list(featuredProjects.slice(0, 4).map((p) => p.name))}. Each one is live or in production.`,
    links: [{ label: "All projects", href: "/work" }],
  },
  {
    id: "worked",
    q: "Where has he worked?",
    a: `${list(past.map((e) => `${e.role} at ${e.org}`))}.`,
    links: [{ label: "Experience", href: "/experience" }],
  },
  {
    id: "stack",
    q: "What's his tech stack?",
    a: `Frontend: ${list(skill("Frontend").slice(0, 3))}. Backend: ${list(skill("Backend").slice(0, 3))}. Data: ${list(
      skill("Data").slice(0, 3),
    )}. Cloud: ${list(skill("Cloud & infra").slice(0, 4))}, all on Linux.`,
    links: [{ label: "Full stack", href: "/skills" }],
  },
  {
    id: "awards",
    q: "Any awards or certificates?",
    a: `${achievements[0].title}: ${achievements[0].detail}. He was also first to finish the AWS Agentic AI Workshop. Certificates include ${list(
      certifications.slice(0, 2).map((c) => c.name),
    )}.`,
    links: [{ label: "Recognition", href: "/achievements" }],
  },
  {
    id: "study",
    q: "Where did he study?",
    a: `${education.degree} at ${education.institution}, ${education.location} (${education.period}).`,
    links: [{ label: "Education", href: "/education" }],
  },
  {
    id: "contact",
    q: "How do I contact him?",
    a: `Email is fastest: ${profile.email}. He's also on LinkedIn and GitHub.`,
    links: [
      { label: "Copy email", copy: profile.email },
      { label: "LinkedIn", href: profile.linkedin },
    ],
  },
];

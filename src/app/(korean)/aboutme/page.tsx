"use client";
import Link from "next/link";
import SlideLayout from "@/components/common/SlideLayout";
import IntroSlide from "@/components/pt/slides/Intro";
import KeyAchievementsSlide from "@/components/pt/slides/KeyAchievements";
import TeamProjectsSlide from "@/components/pt/slides/TeamProjects";
import PersonalProjectsSlide from "@/components/pt/slides/PersonalProjects";
import ExperiencePT from "@/components/pt/Experience";
import SkillsPT from "@/components/pt/Skills";
import ProjectsPT from "@/components/pt/Projects";
import EducationPT from "@/components/pt/Education";

export default function PTPage() {
  const slides = [
    <IntroSlide key="intro" />,
    <ExperiencePT key="experience" />,
    <KeyAchievementsSlide key="achievements" />,
    <SkillsPT key="skills" />,
    <PersonalProjectsSlide key="personal-projects" />,
    <TeamProjectsSlide key="team-projects" />,
    <ProjectsPT key="projects" />,
    <EducationPT key="education" />,
  ];

  // 우측 상단에 표시할 링크 그룹
  const aboutmeLinks = (
    <div className="flex gap-3">
      <Link
        href="/aboutme/promleeblog"
        className="rounded-lg bg-gray-100 px-4 py-2 text-gray-700 transition hover:bg-gray-500 hover:text-white"
      >
        Promleeblog
      </Link>
      <Link
        href="/aboutme/map2zero"
        className="rounded-lg bg-green-100 px-4 py-2 text-green-700 transition hover:bg-green-500 hover:text-white"
      >
        Map2Zero
      </Link>
      <a
        href="/download/jjiggo.pdf"
        className="rounded-lg bg-purple-100 px-4 py-2 text-purple-700 transition hover:bg-purple-500 hover:text-white"
        target="_blank"
        rel="noopener noreferrer"
      >
        찍고머니
      </a>
    </div>
  );

  return (
    <SlideLayout
      slides={slides}
      homeLink={{
        href: "/",
        label: "홈으로",
      }}
      brandElement={aboutmeLinks}
    />
  );
}

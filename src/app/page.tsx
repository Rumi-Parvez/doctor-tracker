"use client";

import { useQuery } from "@tanstack/react-query";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";
import { HeroSection } from "@/components/home/hero-section";
import { ServicesSection } from "@/components/home/services-section";
import { TeamSection } from "@/components/home/team-section";
import { HighlightsSection } from "@/components/home/highlights-section";
import { ArticlesSection } from "@/components/home/articles-section";
import { CtaSection } from "@/components/home/cta-section";
import { apiFetch } from "@/lib/api";
import type { Article, Doctor } from "@/types";

export default function HomePage() {
  const { data: doctorsResponse, isLoading: doctorsLoading } = useQuery({
    queryKey: ["doctors", "featured"],
    queryFn: () => apiFetch<Doctor[]>("/doctors", { query: { limit: 4 } }),
  });

  const { data: articlesResponse, isLoading: articlesLoading } = useQuery({
    queryKey: ["articles", "featured"],
    queryFn: () => apiFetch<Article[]>("/articles", { query: { limit: 3 } }),
  });

  const doctors = doctorsResponse?.data || [];
  const articles = articlesResponse?.data || [];
  const doctorCount = doctorsResponse?.meta?.total ?? doctors.length;
  const articleCount = articlesResponse?.meta?.total ?? articles.length;

  return (
    <div className="min-h-screen bg-white">
      <PublicNavbar />
      <HeroSection featuredDoctor={doctors[0]} doctorCount={doctorCount} articleCount={articleCount} />
      <ServicesSection spotlightDoctor={doctors[1] || doctors[0]} />
      <TeamSection doctors={doctors} loading={doctorsLoading} />
      <HighlightsSection />
      <ArticlesSection articles={articles} loading={articlesLoading} />
      <CtaSection />
      <PublicFooter />
    </div>
  );
}

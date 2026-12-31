import type { MetadataRoute } from "next";
import { ACADEMIES } from "@/lib/data/academies";
import { CATALOG_COURSES } from "@/lib/data/catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://toanleacademy.vn";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/gioi-thieu`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/khoa-hoc`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/dang-nhap`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/dang-ky`, changeFrequency: "monthly", priority: 0.6 },
  ];

  const academyRoutes: MetadataRoute.Sitemap = ACADEMIES.map((a) => ({
    url: `${baseUrl}/hoc-vien/${a.slug}`,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const courseRoutes: MetadataRoute.Sitemap = CATALOG_COURSES.map((c) => ({
    url: `${baseUrl}/khoa-hoc/${c.slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...academyRoutes, ...courseRoutes];
}

import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://www.nixtla.io";

  const disallow = ["/api/", "/private/", "/admin/", "/dashboard/"];

  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      // Explicit Googlebot rule: SEMrush's crawler identifies as Googlebot/2.1
      // and requires a dedicated entry to pass site audits.
      { userAgent: "Googlebot", allow: "/", disallow },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

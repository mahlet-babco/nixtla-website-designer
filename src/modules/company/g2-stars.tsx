"use client";

import Script from "next/script";
import { cn } from "@/shared/lib/utils";

interface G2StarsProps {
  className?: string;
}

export function G2Stars({ className }: G2StarsProps) {
  return (
    <div className={cn("inline-block", className)}>
      <a
        href="https://www.g2.com/products/nixtla/reviews?utm_source=review-widget"
        title="Read reviews of Nixtla on G2"
        target="_blank"
        rel="noopener noreferrer"
      >
        <img
          className="max-w-[120px] md:max-w-[200px] w-full"
          alt="Read Nixtla reviews on G2"
          src="https://www.g2.com/products/nixtla/widgets/stars?color=white&type=read"
        />
      </a>
      <Script id="g2-stars-schema" strategy="lazyOnload">
        {`
          (function(a,b,c,d){window.fetch("https://www.g2.com/products/nixtla/rating_schema.json").then(e=>e.json()).then(f=>{c=a.createElement(b);c.type="application/ld+json";c.text=JSON.stringify(f);d=a.getElementsByTagName(b)[0];d.parentNode.insertBefore(c,d);});})(document,"script");
        `}
      </Script>
    </div>
  );
}

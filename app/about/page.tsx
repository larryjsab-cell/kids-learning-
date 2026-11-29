import type { Metadata } from "next";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ChecklistCard } from "@/components/ui/ChecklistCard";
import { Photo } from "@/components/ui/Photo";
import { RelatedPages } from "@/components/ui/RelatedPages";
import { buttonClasses } from "@/components/ui/Button";
import { featuredProduct, productPath, siteConfig } from "@/lib/content";
import about from "@/content/about.json";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: { absolute: about.meta.title },
  description: about.meta.description,
  alternates: { canonical: "/about" },
  openGraph: { title: about.meta.title, description: about.meta.description, url: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "About", path: "/about" }])} />
      <Section tone="alt" labelledBy="about-title">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 id="about-title" className="ruled text-display font-extrabold text-primary sm:text-display-lg">
              {about.heading}
            </h1>
            <p className="mt-6 max-w-prose text-lead">{about.intro}</p>
          </div>
          <Photo
            id="about"
            ratio="4/5"
            priority
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="rotate-1 rounded-xl border-2 border-ink shadow-lift lg:col-span-5"
          />
        </div>
      </Section>

      <Section labelledBy="principles-title">
        <div className="grid gap-12 lg:grid-cols-12">
          <SectionHeading id="principles-title" title={about.principlesHeading} className="lg:col-span-5" />
          <ChecklistCard items={about.principles} className="lg:col-span-7" />
        </div>
      </Section>

      <Section tone="alt" labelledBy="audience-title">
        <SectionHeading id="audience-title" title={about.audienceHeading} />
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {about.audience.map((line) => (
            <li key={line} className="rounded-lg border-2 border-ink bg-surface p-6 text-lead shadow-sticker-sm">
              {line}
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="deep" labelledBy="contact-title">
        <SectionHeading id="contact-title" title={about.contactHeading} intro={about.contactBody} />
        <a href={`mailto:${siteConfig.email}`} className={buttonClasses("accent", "mt-8")}>
          Email {siteConfig.email}
        </a>
      </Section>

      <RelatedPages
        links={[
          { href: productPath(featuredProduct.slug), title: `Meet ${featuredProduct.shortTitle}`, body: "Our 90-page letters, numbers and shapes workbook for ages 3–6." },
          { href: "/shop", title: "Browse the shop", body: "Every book as an instant printable PDF." },
          { href: "/#free-sample", title: "Get free sample pages", body: "5 pages to print and try tonight." },
        ]}
      />
    </>
  );
}

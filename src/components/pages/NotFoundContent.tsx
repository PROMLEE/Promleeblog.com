import Link from "next/link";
import {
  NOT_FOUND_COPY,
  NOT_FOUND_LINKS,
  NOT_FOUND_STYLES,
  type NotFoundVariant,
} from "@/lib/i18n/notFound";

type Props = {
  variant?: NotFoundVariant;
};

export default function NotFoundContent({ variant = "ko" }: Props) {
  const copy = NOT_FOUND_COPY[variant];
  return (
    <>
      <style>{NOT_FOUND_STYLES}</style>
      <section className="notfound-page">
        <div>
          <p className="notfound-status">{copy.status}</p>
          <h1 className="notfound-title">{copy.heading}</h1>
        </div>
        <div className="notfound-desc">
          {copy.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <nav aria-label="404 navigation" className="notfound-nav">
          {NOT_FOUND_LINKS.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
      </section>
    </>
  );
}

import type { Faq } from "@/lib/faq";
import { ChevronDownIcon } from "./icons";

/** Questions as native disclosures, divided by hairlines: each opens in place, with no script. */
export default function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="border-t border-line">
      {faqs.map((faq) => (
        <details key={faq.question} className="group border-b border-line">
          <summary className="flex min-h-16 list-none items-center justify-between gap-6 py-4 text-lg font-semibold text-ink transition-colors duration-150 hover:text-amber-text [&::-webkit-details-marker]:hidden">
            {faq.question}
            <ChevronDownIcon className="size-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <p className="max-w-2xl pb-6 text-[17px] leading-relaxed text-pretty text-muted">
            {faq.answer}
          </p>
        </details>
      ))}
    </div>
  );
}

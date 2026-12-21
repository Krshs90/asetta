import { useState } from "react";
import { Button } from "@/components/Button";
import Container from "@/components/Container";
import Layout from "@/components/Layout";
import TextLink from "@/components/TextLink";
import { CheckIcon, SpinnerIcon } from "@/components/icons";
import type { ContactFormPayload } from "@/lib/contact";
import { CONTACT_EMAIL } from "@/lib/site";
import { breadcrumbs } from "@/lib/structuredData";
import { trackContactFormSubmission } from "@/utils/analytics";

const EMPTY_FORM: ContactFormPayload = {
  name: "",
  email: "",
  message: "",
  website: "",
};

type Status = { type: "idle" | "loading" } | { type: "success" | "error"; message: string };

type FieldName = "name" | "email" | "message";
type FieldErrors = Partial<Record<FieldName, string>>;

/** The same shape of address the route accepts; anything else is caught before sending. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(form: ContactFormPayload): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.name.trim()) errors.name = "Enter your name.";
  if (!form.email.trim()) errors.email = "Enter your email address.";
  else if (!EMAIL_PATTERN.test(form.email.trim()))
    errors.email = "Enter an address like you@school.edu.";
  if (!form.message.trim()) errors.message = "Write a message.";
  return errors;
}

/** Filled, borderless fields, as on the platform: they lift to white with a thin ring on focus. */
const inputClasses =
  "w-full rounded-control bg-fill px-3.5 py-2.5 text-ink placeholder:text-muted transition-colors duration-150 focus:bg-page focus:outline-1 focus:outline-ring aria-invalid:bg-page aria-invalid:outline-1 aria-invalid:outline-destructive-text";

/** Label above its control, and the field's error under it. */
function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-semibold text-ink">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[15px] font-medium text-destructive-text">
          {error}
        </p>
      )}
    </div>
  );
}

function SuccessPanel({ message, onReset }: { message: string; onReset: () => void }) {
  return (
    <div className="rounded-panel bg-surface p-10 text-center">
      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-page">
        <CheckIcon className="size-6 text-success-text" />
      </div>
      <h2 className="text-xl font-semibold text-ink">Message sent</h2>
      <p className="mt-2 text-base text-muted">{message}</p>
      <Button size="lg" className="mt-6" onClick={onReset}>
        Send another message
      </Button>
    </div>
  );
}

function ContactForm() {
  const [formData, setFormData] = useState<ContactFormPayload>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>({ type: "idle" });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = validate(formData);
    setErrors(found);
    const first = (Object.keys(found) as FieldName[])[0];
    if (first) {
      e.currentTarget.querySelector<HTMLElement>(`#${first}`)?.focus();
      return;
    }
    setStatus({ type: "loading" });

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
      }

      setStatus({ type: "success", message: "We'll get back to you soon." });
      setFormData(EMPTY_FORM);
      trackContactFormSubmission(true);
    } catch (error) {
      setStatus({
        type: "error",
        message: error instanceof Error ? error.message : "Failed to send message",
      });
      trackContactFormSubmission(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // A field's error clears as soon as it is being fixed
    if (name in errors) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const fieldProps = (name: FieldName) => ({
    id: name,
    name,
    value: formData[name],
    onChange: handleChange,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    className: inputClasses,
  });

  if (status.type === "success") {
    return <SuccessPanel message={status.message} onReset={() => setStatus({ type: "idle" })} />;
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Honeypot: hidden with CSS, so people and autofill never see it, while a bot that
          reads the HTML fills it. The API drops anything that arrives with it filled. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Leave this field empty</label>
        <input
          id="website"
          type="text"
          name="website"
          value={formData.website}
          onChange={handleChange}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Field id="name" label="Name" error={errors.name}>
          <input type="text" autoComplete="name" placeholder="Your name" {...fieldProps("name")} />
        </Field>
        <Field id="email" label="Email" error={errors.email}>
          <input
            type="email"
            autoComplete="email"
            placeholder="you@school.edu"
            {...fieldProps("email")}
          />
        </Field>
      </div>

      <Field id="message" label="Message" error={errors.message}>
        <textarea
          rows={6}
          placeholder="What can we help with?"
          {...fieldProps("message")}
          className={`${inputClasses} resize-none`}
        />
      </Field>

      <p className="text-[15px] leading-relaxed text-muted">
        We&apos;ll only use your address to reply to this message.
      </p>

      {status.type === "error" && (
        <div role="alert" className="rounded-card bg-fill p-4 font-medium text-destructive-text">
          {status.message}
        </div>
      )}

      <Button type="submit" size="lg" disabled={status.type === "loading"} className="w-full">
        {status.type === "loading" ? (
          <span className="flex items-center justify-center gap-3">
            <SpinnerIcon className="size-5 animate-spin text-white" />
            Sending...
          </span>
        ) : (
          "Send message"
        )}
      </Button>
    </form>
  );
}

export default function Contact() {
  return (
    <Layout
      title="Contact | Asetta"
      description="Get in touch with the Asetta team: questions about your account, the course outline upload, or anything else. We read every message."
      path="/contact"
      jsonLd={[breadcrumbs("Contact", "/contact")]}
    >
      <Container className="pt-16 pb-24 md:pt-24 md:pb-32">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-20">
          <div>
            <h1 className="text-[clamp(2.5rem,1.7rem+3vw,4rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance text-ink">
              We&apos;re here to help.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-pretty text-muted md:text-xl">
              Questions about Asetta or need help getting started? Send us a message.
            </p>
            <p className="mt-8 text-[17px] text-muted">
              Prefer email? <TextLink href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</TextLink>
            </p>
            <p className="mt-3 text-[17px] text-muted">
              Quick answers are in the <TextLink href="/faq">FAQ</TextLink>.
            </p>
          </div>

          <ContactForm />
        </div>
      </Container>
    </Layout>
  );
}

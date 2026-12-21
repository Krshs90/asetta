import Head from "next/head";
import { ReactNode } from "react";
import Logo from "../ui/Logo";
import ThemeToggle from "../ui/ThemeToggle";

interface AuthShellProps {
  title: string;
  description: string;
  heading: string;
  subheading: string;
  children: ReactNode;
}

/**
 * Split-panel auth layout. The brand panel is a tonal band (`secondary`) that
 * follows the active theme; the two columns separate by tone shift, not
 * borders (Asetta surface language, standards.md). Its line sits low, so the
 * form is the only thing at eye height.
 */
const AuthShell = ({ title, description, heading, subheading, children }: AuthShellProps) => (
  <div className="flex min-h-screen bg-background">
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
    </Head>

    <aside className="hidden w-[44%] flex-col justify-between bg-secondary p-12 lg:flex xl:p-16">
      <Logo />
      <div>
        <p className="max-w-lg text-hero text-balance text-foreground">
          {/* A block per sentence, so a narrow panel balances each one instead of leaving "need."
              alone on a line */}
          <span className="block">Know what&apos;s due.</span>
          <span className="block">Know what you need.</span>
        </p>
        <p className="mt-6 max-w-sm text-body text-muted-foreground">
          Every course, deadline, and grade in one calm place. Free for students.
        </p>
      </div>
    </aside>

    <main className="relative flex flex-1 flex-col items-center justify-center px-6 py-16 sm:px-8">
      <div className="w-full max-w-sm">
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>
        <div className="mb-8 lg:mb-10">
          <h1 className="text-title text-foreground">{heading}</h1>
          <p className="mt-3 text-muted-foreground">{subheading}</p>
        </div>
        {children}
      </div>
      {/* After the form in reading order, so the keyboard and a screen reader reach the form first */}
      <ThemeToggle className="absolute right-4 top-4 text-muted-foreground" />
    </main>
  </div>
);

export default AuthShell;

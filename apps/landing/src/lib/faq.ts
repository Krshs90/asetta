// The questions students ask before they sign up. The FAQ page lists them and marks them up for
// search (FAQPage structured data), so the answers stay plain text.

export interface Faq {
  question: string;
  answer: string;
}

export interface FaqGroup {
  heading: string;
  faqs: Faq[];
}

export const FAQ_GROUPS: FaqGroup[] = [
  {
    heading: "The basics",
    faqs: [
      {
        question: "What is Asetta?",
        answer:
          "Asetta is a planner for university and college students. You upload your course outlines, it pulls out every assessment with its due date and weight, and then it keeps track of what's due, your marks, and what you need on the rest of each course.",
      },
      {
        question: "Is Asetta free?",
        answer: "Yes. Asetta is free for students, and there is no paid plan to upgrade to.",
      },
      {
        question: "Is Asetta open source?",
        answer:
          "Yes. The code is public on GitHub under the AGPL-3.0 license, so anyone can read it, report a problem or help improve it. There's a link at the bottom of every page.",
      },
      {
        question: "Who can use it?",
        answer:
          "Any post-secondary student, at any school in any country, who is 13 or older. You sign up with an email address or a Google account.",
      },
      {
        question: "Do I need to install an app?",
        answer:
          "No. Asetta runs in your browser on a laptop, a tablet or a phone, so there is nothing to install. Your courses are the same on every device you sign in on.",
      },
    ],
  },
  {
    heading: "Course outlines",
    faqs: [
      {
        question: "How does the course outline upload work?",
        answer:
          "Drop the outline's PDF into Asetta. Google's Gemini AI reads it and finds each assessment with its due date, time and weight, and Asetta adds them to the course for you to check.",
      },
      {
        question: "What if it reads something wrong?",
        answer:
          'Every name, date, time and weight it finds can be changed, right in the list. When a date is missing, written as TBA, or could be read two ways, the assessment is flagged with "Check the due date" instead of being guessed.',
      },
      {
        question: "Do you keep my course outline?",
        answer:
          "No. The file is read to find the assessments and then deleted; only the assessments it found are kept in your account.",
      },
      {
        question: "Can I add assessments by hand?",
        answer:
          "Yes. Add one at a time from the Add page, or click any day in the calendar to add something due that day.",
      },
    ],
  },
  {
    heading: "Grades and deadlines",
    faqs: [
      {
        question: "How does Asetta work out my grade?",
        answer:
          "Your current grade is the weighted average of the assessments you have a mark for. Set a target for the course and Asetta shows the average you need on everything still to come to reach it.",
      },
      {
        question: "Does it send reminders?",
        answer:
          "Yes, by email if you turn them on: at about 9:30 AM in your time zone, from 1 to 30 days before something is due, whichever you choose.",
      },
      {
        question: "Can I see my deadlines in Google Calendar or Outlook?",
        answer:
          "Yes. Export the semester's calendar file and add it to Google Calendar, Outlook or Apple Calendar.",
      },
      {
        question: "Can I keep more than one semester?",
        answer:
          "Yes. Each semester keeps its own courses, assessments and grades, and past semesters stay there when a new one starts.",
      },
    ],
  },
  {
    heading: "Your account and data",
    faqs: [
      {
        question: "Where is my data stored?",
        answer:
          "With Google Firebase and Google Cloud, whose servers may be outside Canada, including in the United States. The privacy policy has the details.",
      },
      {
        question: "How do I delete my account?",
        answer:
          "In Settings, under Account, choose Delete account. You confirm it's you, and your semesters, courses, marks, notes and reminders are deleted at once, along with the account. It can't be undone.",
      },
    ],
  },
];

export const ALL_FAQS = FAQ_GROUPS.flatMap((group) => group.faqs);

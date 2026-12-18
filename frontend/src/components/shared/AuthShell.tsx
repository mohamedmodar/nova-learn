import React from 'react';
import LearningMap from './LearningMap';
import { Wordmark } from '../Layout';

interface AuthShellProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

/** Split layout for sign-in and sign-up: a still learning map beside the form. */
const AuthShell: React.FC<AuthShellProps> = ({ title, description, children }) => (
  <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
    <aside className="bg-ink relative isolate hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
      <div className="absolute inset-0 -z-10 opacity-90">
        <LearningMap still density={180} />
      </div>
      <Wordmark tone="light" />
      <div className="max-w-md">
        <p className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-fog xl:text-5xl">
          Tell us where you want to go. We'll map the courses that get you there.
        </p>
        <p className="mt-5 text-gray-300">
          NovaLearn compares your goals and skills with thousands of courses and keeps the closest ones in front of you.
        </p>
      </div>
    </aside>

    <main className="flex items-center justify-center px-5 py-12 sm:px-8">
      <div className="w-full max-w-md">
        <div className="mb-10 lg:hidden">
          <Wordmark />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 md:text-4xl">{title}</h1>
        <p className="mt-2 text-gray-600">{description}</p>
        <div className="mt-8">{children}</div>
      </div>
    </main>
  </div>
);

export default AuthShell;

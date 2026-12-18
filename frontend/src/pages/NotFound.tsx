import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import LearningMap from "@/components/shared/LearningMap";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="bg-ink relative isolate flex min-h-screen items-center overflow-hidden px-6">
      <div className="absolute inset-0 -z-10 opacity-50">
        <LearningMap still density={160} />
      </div>
      <div className="mx-auto w-full max-w-xl">
        <p className="font-display text-7xl font-extrabold tracking-tight text-nova md:text-8xl">404</p>
        <h1 className="mt-4 text-3xl font-bold text-fog md:text-4xl">This page isn't on the map</h1>
        <p className="mt-3 text-gray-300">
          The address <span className="break-all font-semibold text-fog">{location.pathname}</span> doesn't match any
          page. Head back home to see your picks.
        </p>
        <Button asChild size="lg" className="mt-8 rounded-full bg-nova px-6 text-ink hover:bg-nova-soft">
          <Link to="/">Return to Home</Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;

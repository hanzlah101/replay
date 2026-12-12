import { useAuth, useClerk } from "@clerk/react";
import { RouterProvider } from "@tanstack/react-router";
import { useEffect } from "react";

import { router } from "@/router";

export const App = () => {
  const clerk = useClerk();
  const { isSignedIn } = useAuth();

  // Route guards read `clerk.isSignedIn` live; rerun them when the session
  // changes outside a navigation, such as signing out or a session expiring.
  useEffect(() => {
    if (isSignedIn !== undefined) {
      void router.invalidate();
    }
  }, [isSignedIn]);

  return <RouterProvider router={router} context={{ auth: clerk }} />;
};

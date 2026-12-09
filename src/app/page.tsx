import { IntakeScreen } from "@/components/intake/IntakeScreen";

/**
 * Welcome and input screen of the kiosk (handoff « variante B »). The kiosk opens this address (T21).
 * The page itself stays a server component: only IntakeScreen runs in the browser.
 */
export default function Home() {
  return <IntakeScreen />;
}

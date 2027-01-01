import { App } from "@/components/App";
import { aiConfig } from "@/lib/ai";

export const dynamic = "force-dynamic";

export default function Page() {
  const config = aiConfig();
  return <App aiHost={config ? new URL(config.base).hostname : null} />;
}

import { type ExampleModule } from "@shared/lifeExamples";
import ClearSectionExamplesButton from "@/components/ClearSectionExamplesButton";
import { trpc } from "@/lib/trpc";

export default function ExampleLibrary({ module }: { module: ExampleModule }) {
  const utils = trpc.useUtils();
  const refresh = () => { void utils.planning.list.invalidate(); void utils.projects.list.invalidate(); };
  return <div className="direct-example-actions"><ClearSectionExamplesButton module={module} onCleared={refresh} /></div>;
}

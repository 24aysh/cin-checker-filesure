import { Checker } from "@/components/checker";
import { CinAnatomy } from "@/components/cin-anatomy";
import { GradientField } from "@/components/gradient-field";
import { LlpinNote } from "@/components/llpin-note";

export default function Home() {
  return (
    <main className="relative isolate m-[10px] overflow-clip sm:m-4">
      <GradientField />
      <Checker />
      <CinAnatomy />
      <LlpinNote />
    </main>
  );
}

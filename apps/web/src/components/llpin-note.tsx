import { Reveal } from "@/components/reveal";

export function LlpinNote() {
  return (
    <section
      id="llpin"
      className="mx-auto grid max-w-6xl scroll-mt-4 items-center gap-10 px-5 py-24 sm:px-8 sm:py-32 md:grid-cols-2 md:gap-16"
    >
      <Reveal className="flex justify-center gap-(--neck) [--neck:0.875rem]">
        <span className="flex h-24 items-center chip corners-[1.25rem] px-5 font-mono text-3xl font-medium sm:text-4xl">
          AAA
        </span>
        <span className="neck-left flex h-24 items-center chip corners-[1.25rem] px-5 font-mono text-3xl font-medium sm:text-4xl">
          1234
        </span>
      </Reveal>
      <Reveal fade>
        <h2 className="text-3xl leading-tight font-medium tracking-[-0.025em] sm:text-4xl">
          An LLPIN says much less
        </h2>
        <p className="mt-4 max-w-prose leading-relaxed text-foreground/80 sm:text-lg">
          Three letters, a hyphen and four digits, like AAA-1234. It tells you the entity is a
          limited liability partnership and nothing more: the state and year are kept in the
          register, not in the number.
        </p>
      </Reveal>
    </section>
  );
}

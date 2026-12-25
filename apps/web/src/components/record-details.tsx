import type { RegisterRecord } from "@cin-checker/shared";

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "UTC" });

/** Everything the register says about one company or LLP. Leaves out what it does not say. */
export function RecordDetails({ record }: { record: RegisterRecord }) {
  const money = (amount: number | null) => (amount === null ? null : rupees.format(amount));
  const rows: [string, string | null][] = [
    ["Registered on", record.incorporated && date.format(new Date(record.incorporated))],
    ["Registrar", record.registrar],
    ["Class", record.companyClass],
    ["Category", record.category],
    ["Industry", record.industry],
    ["Authorised capital", money(record.authorizedCapital)],
    ["Paid-up capital", money(record.paidUpCapital)],
    ["Registered office", record.address],
  ];

  return (
    <dl className="grid max-w-4xl gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map(
        ([name, value]) =>
          value && (
            <div key={name} className={name === "Registered office" ? "sm:col-span-full" : ""}>
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="wrap-break-word">{value}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

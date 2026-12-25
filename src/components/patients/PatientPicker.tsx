import { useState } from "react";
import { Check, ChevronsUpDown } from "@/components/ui/icons";

import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDoctorPatients, type DoctorPatient } from "@/hooks/useDoctorPatients";
import { cn } from "@/lib/utils";

interface PatientPickerProps {
  /** Selected patient UUID (`patients.id`), or null for none. */
  value?: string | null;
  onSelect: (patient: DoctorPatient) => void;
  className?: string;
}

/**
 * Searchable list of the signed-in doctor's own patients.
 *
 * There is no free-text ID field on purpose: typed ids let a doctor reach for
 * someone who isn't theirs, or pass the P001 code where a UUID is needed.
 */
export function PatientPicker({ value, onSelect, className }: PatientPickerProps) {
  const [open, setOpen] = useState(false);
  const { patients, isLoading, error } = useDoctorPatients();
  const selected = patients.find((patient) => patient.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={selected ? `Patient: ${selected.name}` : "Choose a patient"}
          disabled={isLoading}
          className={cn("w-full justify-between border-transparent bg-card md:w-72", className)}
        >
          <span className="truncate">{isLoading ? "Loading patients" : selected?.name ?? "Choose a patient"}</span>
          <ChevronsUpDown className="opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] min-w-64 overflow-hidden rounded-2xl p-0" align="end">
        <Command filter={(item, search) => (item.toLowerCase().includes(search.toLowerCase()) ? 1 : 0)}>
          <CommandInput placeholder="Name or patient ID" />
          <CommandList>
            <CommandEmpty>{error ? "Your patients didn't load." : "No patient by that name."}</CommandEmpty>
            <CommandGroup>
              {patients.map((patient) => (
                <CommandItem
                  key={patient.id}
                  value={`${patient.name} ${patient.code} ${patient.email}`}
                  className="min-h-11"
                  onSelect={() => {
                    onSelect(patient);
                    setOpen(false);
                  }}
                >
                  <span className="min-w-0 flex-1 truncate font-semibold">{patient.name}</span>
                  <span className="ml-3 text-caption1 text-foreground-secondary">{patient.code.length < 12 ? patient.code : ""}</span>
                  <Check className={cn("ml-2 h-4 w-4", patient.id !== value && "invisible")} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export default PatientPicker;

"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";

interface RecordPickerProps<TRecord extends { _id: string }> {
  /** `id` of the text input, for the field's label. */
  id: string;
  records: TRecord[];
  /** `_id` of the chosen record, or an empty string. */
  value: string;
  onChange: (id: string) => void;
  getLabel: (record: TRecord) => string;
  placeholder: string;
  /** Shown when the search matches nothing. */
  emptyText: string;
  invalid?: boolean;
  describedBy?: string;
}

/** A searchable list of stored records (patients, dentists) that holds the chosen record's id. */
export function RecordPicker<TRecord extends { _id: string }>({
  id,
  records,
  value,
  onChange,
  getLabel,
  placeholder,
  emptyText,
  invalid = false,
  describedBy,
}: RecordPickerProps<TRecord>) {
  const selected = records.find((record) => record._id === value) ?? null;

  return (
    <Combobox
      items={records}
      value={selected}
      onValueChange={(record: TRecord | null) => onChange(record?._id ?? "")}
      itemToStringLabel={getLabel}
      isItemEqualToValue={(record, other) => record._id === other._id}
    >
      <ComboboxInput
        id={id}
        placeholder={placeholder}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        showClear
        className="w-full"
      />
      <ComboboxContent>
        <ComboboxEmpty>{emptyText}</ComboboxEmpty>
        <ComboboxList>
          {(record: TRecord) => (
            <ComboboxItem key={record._id} value={record}>
              {getLabel(record)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

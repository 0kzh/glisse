import { Combobox } from "glisse";
import { useState } from "react";

const cities = ["Amsterdam", "Berlin", "Copenhagen", "Dublin", "Helsinki", "Lisbon", "London", "Madrid", "Oslo", "Paris", "Prague", "Rome", "Stockholm", "Vienna", "Zurich"];

export default function Example() {
  const [city, setCity] = useState<string | null>("Lisbon");
  return (
    <Combobox
      aria-label="City"
      placeholder="Choose a city"
      items={cities.map((name) => ({ value: name, disabled: name === "Oslo" }))}
      value={city}
      onValueChange={setCity}
      style={{ maxWidth: 260 }}
    />
  );
}

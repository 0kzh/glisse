import { Input } from "glisse";
import { useState } from "react";

export default function Example() {
  const [name, setName] = useState("");
  return <Input aria-label="Name" placeholder="Name" value={name} onValueChange={setName} style={{ width: 240 }} />;
}
